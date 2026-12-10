const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.QA_OUTPUT||'outputs/pos-accessibility';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});const results=[];try{
for(const width of [320,390,1280]){
 const p=await b.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='preview.test'){const f=path.join(process.cwd(),u.pathname);return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.css')?'text/css':f.endsWith('.js')?'text/javascript':'text/html'});}if(u.hostname!=='script.google.com')return r.abort();assert.equal(r.request().method(),'GET');const a=u.searchParams.get('action');return r.fulfill({json:{success:true,data:a==='get_menu_data'?{categories:[],products:['สูตรต้นตำรับ','สูตรเผ็ดพิเศษ'].map((suffix,i)=>({product_id:'QA'+i,name:'แซนวิชชื่อคล้ายกันยาวมากเพื่อทดสอบการอ่านส่วนท้าย '+suffix,base_price:50,modifier_groups:[{group_id:'sauce',name:'ซอส',required:true,options:[{option_id:'normal',name:'ซอสปกติ'},{option_id:'extra',name:'เพิ่มซอสพิเศษ',price_delta:5}]}]}))}:a==='ping'?{atomic_sales:true,customer_linking:true}:[]}});});
 await p.goto('https://preview.test/pos.html');await p.locator('.mc').first().waitFor();
 assert.equal(await p.getByRole('spinbutton',{name:'รับเงิน (บาท)',exact:true}).count(),1);
 assert.equal(await p.getByRole('textbox',{name:'ค้นหาเมนู',exact:true}).count(),1);
 assert.equal(await p.getByRole('textbox',{name:'ชื่อลูกค้า (ไม่บังคับ)',exact:true}).count(),1);
 assert.equal(await p.locator('.pay-btn[aria-pressed="true"]').count(),1);
 for(let i=0;i<4;i++){await p.locator('.pay-btn').nth(i).click();assert.equal(await p.locator('.pay-btn[aria-pressed="true"]').count(),1);assert.equal(await p.locator('.pay-btn').nth(i).getAttribute('aria-pressed'),'true');}
 await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('F6');assert.equal(await p.locator('.pay-btn').first().getAttribute('aria-pressed'),'true');
 // Real product button opens the existing modifier flow. No synthetic checkout implementation.
 await p.locator('.mc').first().click();await p.locator('#modifierModal .mbtn-orange').click();await p.waitForTimeout(60);
 const radio=p.locator('#modifierModal input').first();assert.equal(await radio.getAttribute('aria-invalid'),'true');assert.equal(await radio.getAttribute('aria-describedby'),'modifierModalAlert');
 assert.match(await p.locator('#modifierModalAlert').textContent(),/กรุณาเลือก/);assert.equal(await p.locator('#modifierModalAlert').evaluate(e=>!!e.closest('[inert]')),false);assert.equal(await p.locator('#posAlert').textContent(),'');
 await radio.check();assert.equal(await radio.getAttribute('aria-invalid'),null);await p.locator('#modifierModal .mbtn-orange').click();
 assert.equal(await p.locator('.mc').first().evaluate(e=>e===document.activeElement),true);
 await p.locator('#recvInput').fill('0');await p.locator('#btnPay').click();await p.waitForTimeout(60);
 assert.equal(await p.locator('#recvInput').getAttribute('aria-describedby'),'posAlert');assert.match(await p.locator('#posAlert').textContent(),/รับเงินไม่ครบ/);
 await p.locator('#recvInput').fill('60');assert.equal(await p.locator('#recvInput').getAttribute('aria-invalid'),null);assert.equal(await p.locator('#recvInput').evaluate(e=>e===document.activeElement),true);
 await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('F2');
 assert.equal(await p.getByRole('spinbutton',{name:'ลดกี่ % ?',exact:true}).count(),1);await p.locator('#dTypeAmt').click();assert.equal(await p.getByRole('spinbutton',{name:'ลดกี่บาท?',exact:true}).count(),1);assert.equal(await p.locator('#dTypeAmt').getAttribute('aria-pressed'),'true');assert.equal(await p.locator('#dTypePct').getAttribute('aria-pressed'),'false');
 assert.equal(await p.getByRole('textbox',{name:'เหตุผล (ไม่บังคับ)',exact:true}).count(),1);
 await p.locator('#discInput').fill('-1');await p.locator('#discModal .mbtn-ok').click();await p.waitForTimeout(60);assert.equal(await p.locator('#discInput').getAttribute('aria-describedby'),'discModalAlert');assert.match(await p.locator('#discModalAlert').textContent(),/ถูกต้อง/);
 await p.locator('#discInput').fill('10');assert.equal(await p.locator('#discInput').getAttribute('aria-invalid'),null);
 // Exercise both ends of the focus trap in each dialog and Escape return.
 await p.keyboard.press('Escape');
 for(const [id,key] of [['discModal','F2'],['noteModal','F3'],['memberModal','F4'],['otherModal','F5']]){
 await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press(key);
 const controls=p.locator('#'+id+' button:visible, #'+id+' input:visible, #'+id+' textarea:visible');
 const close=p.locator('#'+id+' .modal-x');assert.match(await close.getAttribute('aria-label'),/^ปิดหน้าต่าง/);
 await controls.first().focus();await p.keyboard.press('Shift+Tab');assert.equal(await controls.last().evaluate(e=>e===document.activeElement),true);
 await p.keyboard.press('Tab');assert.equal(await controls.first().evaluate(e=>e===document.activeElement),true);
 await p.keyboard.press('Escape');assert.equal(await p.locator('.modal-bg.open').count(),0);assert.equal(await p.evaluate(()=>!!document.activeElement.closest('[inert]')),false);
 }
 // CSS zoom is a layout stress simulation, not physical Safari/Firefox/browser zoom certification.
 await p.evaluate(()=>document.documentElement.style.zoom='2');
 let zoomReflow=null;
 if(width<=390){
   zoomReflow=await p.evaluate(()=>{
     const panel=document.querySelector('.cp').getBoundingClientRect();
     const buttons=[...document.querySelectorAll('.sc-btn')].map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,clipped:e.scrollWidth>e.clientWidth+1};});
     const cards=[...document.querySelectorAll('.mc')].map(e=>e.getBoundingClientRect().width);
     const grid=document.querySelector('.menu-grid'),style=getComputedStyle(grid);const availableCardWidth=(grid.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight))*2;
     return {panel:{left:panel.left,right:panel.right},buttons,cards,availableCardWidth,viewport:innerWidth};
   });
   assert(zoomReflow.buttons.every(r=>r.left>=zoomReflow.panel.left-1&&r.right<=zoomReflow.panel.right+1&&!r.clipped),'zoomed action buttons must fit panel');
   assert(zoomReflow.buttons.every(r=>r.right<=width+1),'zoomed actions must fit viewport');
   assert(zoomReflow.cards.every(w=>w>=Math.min(260,zoomReflow.availableCardWidth)-1),'zoomed cards must reflow instead of becoming narrow columns');
   await p.locator('.sc-btn').last().click();await p.locator('#otherModal.open').waitFor();await p.keyboard.press('Escape');
   assert.equal(await p.locator('.sc-btn').last().evaluate(e=>e===document.activeElement),true);
 }
 await p.waitForTimeout(2300);await p.screenshot({path:path.join(out,'css-zoom-200-'+width+'.png'),fullPage:true});
 assert.deepEqual(errors,[]);results.push({width,accessibleNames:true,selectionStates:true,fieldErrors:true,modalLiveRegions:true,keyboardTrap:true,focusReturn:true,cssZoomSimulation:200,zoomReflow,pageErrors:errors});await p.close();
}
fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({synthetic:true,noLiveSales:true,results,limitations:['CSS zoom simulation only; native browser zoom unverified','VoiceOver/NVDA and physical browsers not tested','Not full WCAG acceptance']},null,2));console.log('Accessibility checks passed at 320, 390, 1280px');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
