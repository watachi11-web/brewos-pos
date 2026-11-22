// Explicit isolated-staging test: creates ONE synthetic sale after identity checks.
// No production endpoint or google.script.run override. The exact candidate stays private.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const {chromium}=require(process.env.BREWOS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'../..'),source=fs.readFileSync(process.env.QA_CANDIDATE,'utf8');
const endpoint=fs.readFileSync(root+'/staging/api.js','utf8').match(/const API_BASE = '([^']+)'/)[1];
const production=fs.readFileSync(root+'/api.js','utf8').match(/const API_BASE = '([^']+)'/)[1];assert.notEqual(endpoint,production);
const out=process.env.BREWOS_STAGE_PROOF||'/tmp/brewos-mobile-staging';fs.mkdirSync(out,{recursive:true});
async function read(action,params={}){const u=new URL(endpoint);u.searchParams.set('action',action);for(const[k,v]of Object.entries(params))u.searchParams.set(k,v);const r=await fetch(u,{signal:AbortSignal.timeout(60000)}),j=await r.json();assert(j.success,j.error);return j.data;}
(async()=>{const ping=await read('ping');assert.equal(ping.environment,'staging');assert.equal(ping.fixture,'synthetic-v1');assert.equal(ping.atomic_sales,true);assert.equal(ping.recipe_release,'2a0e10a901712ff79912aecb23de636d64fc48c6c76c9a6bd43c98331c6a7a6b');
 const html=source.split(production).join(endpoint);assert(!html.includes(production));const browser=await chromium.launch({channel:'chrome',headless:true});let receiptId=null;const proof={startedAt:new Date().toISOString(),candidate:crypto.createHash('sha256').update(source).digest('hex'),ping,requests:[],status:'started'};
 try{const ctx=await browser.newContext({viewport:{width:390,height:844}});let loseNextSubmit=true;
 await ctx.route('**/*',async route=>{const req=route.request(),url=req.url();if(url==='https://mobile-staging.test/')return route.fulfill({body:html,contentType:'text/html'});
  if(url.startsWith(endpoint)){if(req.method()==='POST'){const body=JSON.parse(req.postData());assert(['submit_order','get_sale_status'].includes(body.action));proof.requests.push({action:body.action,receiptId:body.receipt_id});if(body.action==='submit_order'&&loseNextSubmit){loseNextSubmit=false;receiptId=body.receipt_id;const res=await route.fetch();const result=await res.json();proof.lostAcknowledgement={receiptId,response:result};fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify(proof,null,2));assert(result.success);return route.abort('failed');}}return route.continue();}
  if(new URL(url).hostname==='script.googleusercontent.com'&&req.method()==='GET')return route.continue();return route.abort();
 });const page=await ctx.newPage();await page.goto('https://mobile-staging.test/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>mobileMenuReady,{},{timeout:90000});
 await page.evaluate(()=>{const p=PRODUCTS.find(p=>!p.modifierGroups.length);if(!p)throw Error('No simple staging product');changeProductQty(p.id,1);document.getElementById('custName').value='QA MOBILE TRANSPORT '+new Date().toISOString();});
 await ctx.setOffline(true);await page.evaluate(()=>confirmOrder());assert.equal(await page.evaluate(()=>!!mobileSalePending()),false);assert.equal(await page.evaluate(()=>Object.keys(cart).length),1);proof.offlineBeforeSubmit='basket preserved, no journal or sale write';await ctx.setOffline(false);
 await page.evaluate(()=>confirmOrder());assert.equal(await page.evaluate(()=>!!mobileSalePending()),true);assert.equal(await page.evaluate(()=>Object.keys(cart).length),1);await page.evaluate(()=>recoverMobileSale());assert.equal(await page.evaluate(()=>!!mobileSalePending()),false);assert.equal(await page.evaluate(()=>Object.keys(cart).length),0);
 const orders=await read('get_orders_sheet',{limit:5000});assert(Array.isArray(orders));assert.equal(orders.filter(o=>o.order_id===receiptId).length,1);proof.receiptId=receiptId;proof.matchingOrders=1;proof.status='passed';proof.finishedAt=new Date().toISOString();await page.screenshot({path:path.join(out,'recovered.png')});console.log({status:proof.status,receiptId,matchingOrders:1});
 }catch(e){proof.status='failed';proof.error=e.message;throw e;}finally{fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(proof,null,2));await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
