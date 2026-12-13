const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.QA_OUTPUT||'outputs/checkout-receipt';
fs.mkdirSync(out,{recursive:true});
const products=['แซนวิชไก่','ลาเต้เย็น'].map((name,i)=>({
  name,product_id:'QA'+i,base_price:i?70:85.25,
  modifier_groups:[{group_id:'milk',name:'ตัวเลือก',required:true,options:[
    {option_id:'regular',name:'สูตรปกติ'},{option_id:'oat',name:'นมโอ๊ต',price_delta:5}]}]
}));
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const results=[];
 try{
 for(const [width,height] of [[320,568],[390,850],[768,850],[1280,850]]){
  const ctx=await browser.newContext({viewport:{width,height}});
  let mode='ok',verified=false,posts=[],errors=[],release;
  await ctx.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.hostname==='preview.test'){
      const file=path.join(process.cwd(),url.pathname);
      return route.fulfill({body:fs.readFileSync(file),contentType:file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':'text/html'});
    }
    if(url.hostname!=='script.google.com')return route.abort();
    const body=req.method()==='POST'?JSON.parse(req.postData()):null;
    const action=body?.action||url.searchParams.get('action');
    let data=[];
    if(action==='get_menu_data')data={categories:[],products};
    if(action==='get_customers')data=[{customer_id:'C2',full_name:'Member B',phone:'002'}];
    if(action==='ping')data={atomic_sales:true,customer_linking:true};
    if(action==='submit_order'){
      posts.push(body);
      if(mode==='delay')await new Promise(resolve=>{release=resolve});
      if(mode==='lost')return route.abort();
      data=mode==='reject'?{success:false,result_unknown:false,do_not_retry:false,code:'QA_REJECT'}:
        {success:true,order_id:body.receipt_id,idempotent:verified};
    }
    if(action==='get_sale_status')data={success:true,order_id:posts.at(-1).receipt_id,verified};
    return route.fulfill({json:{success:true,data}});
  });
  if(width===390){
    const scenarios=[];
    for(const scenario of ['normal','owner-recovery','other-recovery','rejected']){
      const a=await ctx.newPage(), b=await ctx.newPage();
      for(const tab of [a,b]){
        tab.setDefaultTimeout(6000);
        tab.on('pageerror',e=>errors.push(e.message));
        await tab.goto('https://preview.test/pos.html');
        await tab.locator('.mc').nth(tab===a?0:1).click();
        await tab.locator('#modifierModal input[value="'+(tab===a?'regular':'oat')+'"]').check();
        await tab.click('#modifierModal .mbtn-orange');
        await tab.fill('#recvInput',tab===a?'500':'100');
      }
      const read=tab=>tab.evaluate(()=>JSON.parse(JSON.stringify({
        cart,selectedMember,orderNote,discType,discValue,discReasonTxt,payMethod,
        total:getGrand(),recv:document.querySelector('#recvInput').value
      })));
      assert.equal((await read(b)).total,75);
      await b.locator('.sc-btn').nth(2).click();
      await b.fill('#mSearch','Member');await b.click('#mResults button');
      await b.click('.btn-note');await b.fill('#noteInput','B only');await b.click('#noteModal .mbtn-ok');
      if(scenario!=='owner-recovery'){
        await b.locator('.sc-btn').first().click();await b.click('#dTypeAmt');
        await b.fill('#discInput','5');await b.fill('#discReason','B discount');await b.click('#discModal .mbtn-ok');
      }
      const originalA=await read(a),originalB=await read(b);
      const recover=scenario.endsWith('recovery');
      mode=recover?'lost':scenario==='normal'?'delay':'reject';
      await a.click('#btnPay');
      if(mode==='delay'){
        await b.waitForFunction(()=>document.querySelector('#btnPay').disabled);
        assert.deepEqual(await read(b),originalB);
        while(!release)await a.waitForTimeout(10);
        release();release=null;
      }
      await a.waitForFunction(()=>!saleBusy);
      const operator=scenario==='other-recovery'?b:a;
      if(recover){
        await b.waitForFunction(()=>document.querySelector('#btnPay').disabled);
        assert(await a.isEnabled('#saleRecover'));
        assert(await a.evaluate(()=>['.lp','.cp','.rp-body'].every(s=>document.querySelector(s).inert)));
        assert(!await b.locator('.lp').evaluate(el=>el.inert));
        const plus=a.locator('.cs-btn[data-qty-delta="1"]').first();
        await plus.evaluate(el=>el.scrollIntoView({block:'center'}));
        const box=await plus.boundingBox();
        await a.mouse.click(box.x+box.width/2,box.y+box.height/2);
        for(const key of ['F2','F3','F4','F5','F7','Enter'])await a.keyboard.press(key);
        assert.equal(await a.locator('.modal-bg.open').count(),0);
        assert.deepEqual(await read(a),originalA);
        await operator.click('#saleRecover');await operator.waitForFunction(()=>!saleBusy);
        assert.equal(posts.length,1);
        assert(await a.locator('.lp').evaluate(el=>el.inert));
        verified=true;mode='ok';
        await operator.click('#saleRecover');
        await operator.waitForSelector('#successModal.open');
        assert.deepEqual(posts[1],posts[0]);
        assert.match(await operator.innerText('#rcptBox'),/85[.]25/);
        if(operator===b)assert.equal(await b.innerText('#receiptClose'),'กลับไปบิลปัจจุบัน');
      }
      if(scenario!=='rejected'){
        await operator.click('#receiptClose');
        await a.waitForFunction(()=>Object.keys(cart).length===0);
      }else assert.deepEqual(await read(a),originalA);
      await b.waitForFunction(()=>!document.querySelector('#btnPay').disabled);
      assert.deepEqual(await read(b),originalB);
      assert.equal(posts.length,recover?2:1);
      for(const tab of [a,b])assert(!await tab.locator('.lp').evaluate(el=>el.inert));
      await a.locator('.mc').first().click();await a.waitForSelector('#modifierModal.open');
      scenarios.push({scenario,operator:operator===a?'A':'B',preservedB:true,totalB:originalB.total,
        tenderB:originalB.recv,posts:posts.length,matchedRecovery:recover,ownerUnlocked:true});
      await a.close();await b.close();
      posts=[];verified=false;mode='ok';
    }
    fs.writeFileSync(path.join(out,'tabs.json'),JSON.stringify({synthetic:true,scenarios},null,2));
    console.log('Independent carts passed');
  }
  const p=await ctx.newPage();
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('https://preview.test/pos.html');
  const print=async receipt=>{
    await p.emulateMedia({media:'print'});
    const text=await p.innerText('body');
    if(receipt){
      assert(text.includes(receipt),text);
      assert.equal(text.trim(),(await p.innerText('#rcptBox')).trim());
    }else assert.equal(text.trim(),'ไม่มีใบเสร็จที่ยืนยันสำหรับพิมพ์ในหน้านี้');
    await p.emulateMedia({media:'screen'});
    if(receipt){
      await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
      assert(await p.locator('#successModal').evaluate(e=>e.contains(document.activeElement)));
    }
    return text;
  };
  async function add(n,opt){
    await p.locator('.mc').nth(n).click();
    await p.locator('#modifierModal input[value="'+opt+'"]').check();
    await p.click('#modifierModal .mbtn-orange');
  }
  async function note(value){
    await p.click('.btn-note');await p.fill('#noteInput',value);await p.click('#noteModal .mbtn-ok');
  }
  const snapshot=()=>p.evaluate(()=>JSON.stringify({cart,selectedMember,orderNote,discType,discValue,discReasonTxt,payMethod,grand:getGrand(),recv:document.querySelector('#recvInput').value}));
  await add(0,'regular');await note('Note A');
  await p.click('#quickCash button:first-child');
  assert.equal(await p.inputValue('#recvInput'),'85.25');
  await p.fill('#recvInput','80');assert.equal(await p.innerText('#changeMain'),'฿5.25');
  await p.click('#quickCash button:nth-child(3)');
  assert.equal(await p.innerText('#changeMain'),'฿414.75');
  await print(false);
  await p.waitForTimeout(200);await p.locator('.rp').screenshot({path:path.join(out,'payment-'+width+'.png')});
  mode='delay';await p.click('#btnPay');await p.waitForFunction(()=>!!localStorage.getItem(BrewSaleClient.KEY));
  assert(await p.isDisabled('#btnPay'));assert(await p.locator('.lp').evaluate(e=>e.inert));
  await p.keyboard.press('Enter');await print(false);assert.equal(posts.length,1);release();
  await p.waitForSelector('#successModal.open');
  const id=posts[0].receipt_id;
  assert.equal(await p.evaluate(()=>document.activeElement.id),'successModalTitle');
  await p.keyboard.press('Shift+Tab');
  assert(await p.locator('#successModal .mbtn-ok').evaluate(e=>e===document.activeElement));
  await p.keyboard.press('Tab');
  assert(await p.locator('#receiptClose').evaluate(e=>e===document.activeElement));
  const first=await print(id);assert.match(first,/414.75/);assert.match(first,/Note A/);
  await p.locator('#successModal .modal').evaluate(e=>e.scrollTop=0);
  await p.locator('#successModal .modal').screenshot({path:path.join(out,'receipt-'+width+'.png')});
  await p.click('#receiptClose');
  await p.waitForFunction(()=>document.querySelector('#loadingBar').style.width==='0px'||document.querySelector('#loadingBar').style.width==='0%');
  await add(1,'oat');await add(0,'regular');
  await p.locator('.cs-btn[data-qty-delta="1"]').first().click();
  await p.locator('.sc-btn').nth(2).click();await p.fill('#mSearch','Member');
  await p.click('#mResults button');
  await p.locator('.sc-btn').first().click();await p.click('#dTypeAmt');
  await p.fill('#discInput','15');await p.fill('#discReason','QA-B');await p.click('#discModal .mbtn-ok');
  await note('Note B');await p.fill('#recvInput','1000');
  const before=await snapshot();
  assert.equal(JSON.parse(before).selectedMember.customer_id,'C2');
  assert.equal(JSON.parse(before).grand,220.25);
  for(const how of ['button','Escape']){
    await p.locator('.sc-btn').last().click();await p.click('[onclick="reprintLast()"]');
    const copy=await print(id);assert.match(copy,/สำเนา/);assert.match(copy,/414.75/);assert.doesNotMatch(copy,/Note B|1000/);
    if(how==='button')await p.click('#receiptClose');else await p.keyboard.press('Escape');
    assert.equal(await snapshot(),before);assert(await p.locator('.sc-btn').last().evaluate(e=>e===document.activeElement));
    await print(false);
  }
  mode='reject';await p.click('#btnPay');await p.waitForFunction(()=>!saleBusy);
  assert.equal(await snapshot(),before);await print(false);
  mode='lost';await p.click('#btnPay');await p.waitForFunction(()=>!saleBusy&&!!getSaleClient().pending());
  await print(false);const original=posts.at(-1);
  await p.locator('#toastEl.show').waitFor({state:'hidden'});
  await p.locator('.rp-foot').screenshot({path:path.join(out,'pending-'+width+'.png')});
  const tab=await ctx.newPage();await tab.goto(p.url());assert(await tab.isDisabled('#btnPay'));
  await p.reload();assert(await p.isDisabled('#btnPay'));await print(false);
  await p.click('#saleRecover');await p.waitForFunction(()=>!saleBusy);assert.equal(posts.length,3);await print(false);
  verified=true;mode='ok';await p.click('#saleRecover');await p.waitForSelector('#successModal.open');
  assert.equal(posts.length,4);assert.deepEqual(posts.at(-1),original);
  const recovered=await print(original.receipt_id);
  for(const value of ['Note B','นมโอ๊ต','779.75','15.00'])assert(recovered.includes(value),recovered);
  await tab.waitForFunction(()=>!document.querySelector('#btnPay').disabled);await tab.close();
  await p.click('#receiptClose');verified=false;
  for(const [i,method] of ['qr','card','transfer'].entries()){
    await add(1,'regular');await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('F'+(7+i));
    assert(await p.isVisible('#paymentHint'));assert(await p.isHidden('#cashPanel'));
    if(!i){await p.waitForTimeout(200);await p.locator('.rp').screenshot({path:path.join(out,'qr-'+width+'.png')});}
    await p.click('#btnPay');await p.waitForSelector('#successModal.open');
    assert.equal(posts.at(-1).payment_method,method);
    assert.doesNotMatch(await print(posts.at(-1).receipt_id),/เงินทอน|รับเงิน\s*฿/);
    await p.click('#receiptClose');
  }
  assert.deepEqual(errors,[]);
  results.push({width,height,methods:['cash','qr','card','transfer'],change:414.75,recoveredChange:779.75,
    copyPreservedEditableCart:true,printStates:['edit','busy','confirmed','copy','failed','pending','unverified','recovered'],pendingReloadAndTab:true,errors});
  await ctx.close();console.log(width,'passed');
 }
 fs.writeFileSync(path.join(out,'checkout.json'),JSON.stringify({synthetic:true,results},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
