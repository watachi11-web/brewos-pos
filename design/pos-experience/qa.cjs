// Optional browser QA: NODE_PATH=/path/to/playwright/node_modules node design/pos-experience/qa.cjs
// Uses a loopback server and isolated browser context. Does not open production URLs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const output = process.env.BREW_QA_OUTPUT;
const allowed = new Set(['preview.html','prototype.css','prototype.js','icons.svg']);
const server = http.createServer((req,res) => {
  const name = req.url.slice(1);
  if (!allowed.has(name)) { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type',name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : name.endsWith('.svg') ? 'image/svg+xml' : 'text/html');
  res.end(fs.readFileSync(path.join(__dirname,name)));
});
(async () => {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${server.address().port}`;
  const browser=await chromium.launch({headless:true,...(process.env.BREW_CHROME_PATH ? {executablePath:process.env.BREW_CHROME_PATH} : {})});
  const errors=[], foreign=[];
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    if(!route.request().url().startsWith(origin+'/')) { foreign.push(route.request().url()); return route.abort(); }
    return route.continue();
  });
  const expectText=async(selector,pattern)=>{
    await page.waitForFunction(({selector,source})=>new RegExp(source).test(document.querySelector(selector).innerText),{selector,source:pattern.source});
    assert.match(await page.locator(selector).innerText(),pattern);
  };
  const screenshot=async name=>{if(output){fs.mkdirSync(output,{recursive:true});await page.waitForTimeout(200);await page.screenshot({path:path.join(output,name+'.png'),fullPage:false});}};
  try {
    await page.goto(origin+'/preview.html');
    assert.deepEqual(await page.locator('body').evaluate(el=>{
      const css=getComputedStyle(el);return ['--forest','--cream','--accent'].map(key=>css.getPropertyValue(key).trim());
    }),['#143D2B','#F7E9D6','#F26C21'],'confirmed current shop palette');
    assert.equal(await page.locator('.product').count(),12);
    assert.equal(await page.locator('#checkout-open').isDisabled(),true);
    assert.equal(await page.locator('[data-product=demo-berry]').isDisabled(),true);
    await screenshot('desktop-empty');
    // Every category has a fixture; filter and search intersect without losing the basket.
    for (const cat of ['sandwich','salad','noodles','drinks','signature','iced','toast','snacks','break']) {
      await page.locator(`[data-category=${cat}]`).click();
      assert.ok(await page.locator('.product').count()>0);
      assert.equal(await page.locator('[aria-pressed=true]').count(),1);
    }
    await page.locator('[data-category=all]').click();
    await page.locator('#search').fill('ลาเต้'); assert.equal(await page.locator('.product').count(),1);
    await page.locator('#search').fill('no-match'); await expectText('#products',/ไม่พบเมนู/);
    await page.locator('#reset-filter').click();
    await page.locator('#search').fill('95'); assert.equal(await page.locator('.product').count(),1);
    await page.locator('#clear-search').click();
    await page.locator('[data-product=demo-latte]').focus(); await page.keyboard.press('Enter');
    await page.locator('#modifier-form button[type=submit]').click();
    assert.equal(await page.locator('#modifier-dialog').isVisible(),true,'required sweetness must block submission');
    await page.locator('[name=sweetness][value=less]').check(); await page.locator('[name=milk][value=oat]').check();
    await page.locator('#modifier-form button[type=submit]').click();
    await expectText('#grand-total',/95\.00/);
    await page.locator('[data-product=demo-sandwich]').click();
    await page.locator('[data-key="demo-sandwich:"][data-delta="1"]').click();
    await expectText('#grand-total',/285\.00/);
    await page.locator('[data-key="demo-sandwich:"][data-delta="-1"]').click();
    await expectText('#grand-total',/190\.00/);
    await page.locator('.cart-bottom summary').click();
    await page.locator('#order-note').fill('แยกน้ำแข็ง');
    await page.locator('#discount-open').click(); await page.locator('#discount-type').selectOption('pct');
    await page.locator('#discount-value').fill('10'); await page.locator('#discount-reason').fill('ตัวอย่าง');
    await page.locator('#discount-form button[type=submit]').click(); await expectText('#grand-total',/171\.00/);
    await screenshot('desktop-cart');
    await page.locator('#order-note').fill('แยกน้ำแข็ง <script>test</script>');
    await page.locator('#checkout-open').click();
    await expectText('#checkout-note',/<script>test<\/script>/);
    assert.equal(await page.locator('#checkout-note script').count(),0);
    await page.keyboard.press('Escape');
    await page.locator('#order-note').fill('แยกน้ำแข็ง');
    await page.locator('#checkout-open').click();
    await page.locator('#cash-received').fill('100'); assert.equal(await page.locator('#submit-payment').isDisabled(),true);
    await page.locator('#cash-received').fill('200'); await expectText('#cash-change',/29\.00/);
    // Native modal traps keyboard focus and Escape returns to the initiating control.
    for(let i=0;i<20;i++) { await page.keyboard.press('Tab'); assert.ok(await page.evaluate(()=>document.activeElement.closest('#checkout-dialog')!==null)); }
    await screenshot('desktop-checkout'); await page.keyboard.press('Escape');
    assert.equal(await page.locator('#checkout-dialog').isVisible(),false);
    assert.equal(await page.locator('#checkout-open').evaluate(el=>el===document.activeElement),true);
    // Failure retains cart and allows a new attempt; unresolved outcome freezes edits.
    await page.locator('.review-tools summary').click(); await page.locator('#checkout-outcome').selectOption('failure');
    await page.locator('#checkout-open').click(); await page.locator('#exact-cash').click(); await page.locator('#submit-payment').click();
    assert.equal(await page.locator('#submit-payment').isDisabled(),true);
    await page.waitForFunction(()=>document.getElementById('payment-status').dataset.state==='failure');
    await expectText('#cart-count',/2/); await page.keyboard.press('Escape');
    await page.locator('#checkout-outcome').selectOption('pending'); await page.locator('#checkout-open').click();
    await page.locator('[name=payment][value=qr]').check(); assert.equal(await page.locator('#cash-fields').isVisible(),false);
    await page.locator('#submit-payment').click(); await page.waitForFunction(()=>document.getElementById('payment-status').dataset.state==='pending');
    await screenshot('pending-checkout'); await page.keyboard.press('Escape');
    assert.equal(await page.locator('#clear-cart').isDisabled(),true);
    assert.equal(await page.locator('[data-product=demo-sandwich]').isDisabled(),true);
    await expectText('#checkout-open',/ตรวจผลบิลค้าง/); await page.locator('#checkout-open').click();
    await page.locator('#recover-payment').click(); await page.waitForFunction(()=>document.getElementById('payment-status').dataset.state==='success');
    await page.locator('#new-order').click(); await expectText('#cart-count',/^0$/);
    // Amount discount clamps to subtotal; decrement to zero removes line; cancel clear preserves it.
    await page.locator('[data-product=demo-cookie]').click(); await page.locator('#discount-open').click();
    await page.locator('#discount-type').selectOption('amt'); await page.locator('#discount-value').fill('100');
    await page.locator('#discount-form button[type=submit]').click(); await expectText('#grand-total',/^฿0\.00$/);
    await page.locator('#clear-cart').click(); await page.locator('#clear-dialog [data-close]').first().click(); await expectText('#cart-count',/^1$/);
    await page.locator('[data-key="demo-cookie:"][data-delta="-1"]').click(); assert.equal(await page.locator('#checkout-open').isDisabled(),true);
    await page.locator('[data-product=demo-sandwich]').click(); await page.locator('#clear-cart').click(); await page.locator('#confirm-clear').click();
    for(const state of ['loading','error','empty']) {
      await page.locator('#catalog-state').selectOption(state); assert.equal(await page.locator('.product').count(),0);
      if(state==='error') { await page.locator('#retry-menu').click(); assert.equal(await page.locator('.product').count(),12); }
    }
    await page.locator('#catalog-state').selectOption('ready');
    // Card/transfer and normal success are explicitly demo-only.
    for(const payment of ['card','transfer','cash']) {
      await page.locator('#checkout-outcome').selectOption('success'); await page.locator('[data-product=demo-sandwich]').click();
      await page.locator('#checkout-open').click(); await page.locator(`[name=payment][value=${payment}]`).check();
      if(payment==='cash')await page.locator('#exact-cash').click();
      await page.locator('#submit-payment').click(); await page.waitForFunction(()=>document.getElementById('payment-status').dataset.state==='success');
      await page.locator('#new-order').click();
    }
    // Responsive layout, long bilingual names, target size, and narrow checkout.
    for(const width of [320,390,768,1024,1440]) {
      await page.setViewportSize({width,height:900});
      await page.evaluate(()=>scrollTo(0,0));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow at ${width}`);
      const small=await page.locator('button:visible').evaluateAll(buttons=>buttons.filter(b=>b.getBoundingClientRect().height<44).map(b=>b.textContent));
      assert.deepEqual(small,[],`touch height at ${width}`);
      await screenshot(`layout-${width}`);
    }
    await page.setViewportSize({width:390,height:844}); await page.locator('[data-product=demo-long]').click();
    await page.locator('#mobile-cart').click(); await page.locator('#checkout-open').click();
    await page.locator('#cash-received').fill('200'); await screenshot('mobile-checkout');
    assert.ok(await page.evaluate(()=>{const d=document.querySelector('dialog[open]');return d.scrollWidth<=d.clientWidth;}));
    await page.keyboard.press('Escape'); await page.setViewportSize({width:320,height:568}); await page.locator('#cart-panel').scrollIntoViewIfNeeded(); await screenshot('mobile-cart');
    assert.deepEqual(errors,[]); assert.deepEqual(foreign,[]);
    assert.equal(await page.evaluate(()=>localStorage.length),0);
    console.log(JSON.stringify({result:'PASS',browser:await browser.version(),widths:[320,390,768,1024,1440],pageErrors:errors,externalRequests:foreign,localStorageEntries:0},null,2));
  } finally { await browser.close(); server.close(); }
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
