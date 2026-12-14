const { launchWebKit } = require("./launch-webkit.cjs");
const fs=require('node:fs'), assert=require('node:assert/strict');
const {join}=require('node:path');
const dist=join(__dirname,'../dist');
const server=require('node:http').createServer((req,res)=>{
 let path=req.url.split('?')[0];if(path==='/')path='/index.html';
 if(!/^\/[a-zA-Z0-9._/-]+$/.test(path)||path.includes('..'))return res.writeHead(404).end();
 const file=join(dist,path);
 if(!fs.existsSync(file))return res.writeHead(404).end();
 res.setHeader('content-type',({'js':'text/javascript','css':'text/css','html':'text/html','svg':'image/svg+xml','json':'application/json'})[path.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(file).pipe(res)
});
server.listen(0,'127.0.0.1',async()=>{
let browser;
try {
browser=await launchWebKit();
const url='http://127.0.0.1:'+server.address().port+'/';
const errors=[];
for(const [width,lang] of [[360,'cs'],[768,'en'],[1440,'cs'],[360,'en'],[768,'cs'],[1440,'en']]){
 const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===360,reducedMotion:'reduce'});
 page.setDefaultTimeout(4500);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(url+'?lang='+lang+'#zkouska');
 await page.waitForSelector('[data-q]');
 const check=async label=>{
  let overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  if(overflow>1) errors.push([width,lang,label,overflow]);
 };
 assert.equal(await page.locator('[data-q]').count(),14);
 await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
 await check('questions');
 await page.click('#theme-toggle');
 await check('theme');
 const bad=await page.evaluate(()=>{
  const failed=[];
  for(const demo of document.querySelectorAll('[data-ev]')){
   const select=demo.querySelector('select');
   for(const el of demo.querySelectorAll('button,option')){
    if(select){select.value=el.value;select.dispatchEvent(new Event('change'))}else el.click();
    demo.querySelectorAll('details').forEach(d=>d.open=true);
    if(document.documentElement.scrollWidth>innerWidth+1 || /NaN|undefined|Infinity/.test(demo.innerHTML))failed.push([demo.dataset.ev,el.textContent]);
   }
  }
  return failed;
 });
 if(bad.length)errors.push([width,lang,bad]);
 if(width===360 && lang==='cs'){
   for(let n=1;n<=14;n++){
     await page.click('[data-lab="'+n+'"]');
     await page.waitForSelector('#restart');
     await page.waitForTimeout(100);
     await page.click('a[href="#zkouska/return"]');
     await page.waitForSelector('[data-ev="'+n+'"][open]');
   }
 }
 if(width===360 && lang==='cs'){
  if(process.env.DVK_SCREENSHOTS) await page.screenshot({path:require('node:path').join(process.env.DVK_SCREENSHOTS,'list.png')});
  if(process.env.DVK_SCREENSHOTS) for(let i=0;i<14;i++){
   const visual=page.locator('[data-q="'+i+'"] .q-body > details').nth(2);
   await visual.screenshot({path:require('node:path').join(process.env.DVK_SCREENSHOTS,'q'+i+'.png')});
  }
 }
 if(width===360)await page.tap('#shuffle');else await page.click('#shuffle');
 const seen=new Set();
 for(let i=0;i<14;i++){
  seen.add(await page.getAttribute('[data-q]','data-q'));
  if(!i){await page.click('#q-time');await page.click('[data-mark="1"]');}
  await page.click('#q-next');
 }
 assert.equal(seen.size,14);
 await page.selectOption('#q-filter','weak');
 assert.equal(await page.locator('[data-q]').count(),1);
 await page.click('#sequence');await page.click('[data-lab]');
 await page.click('a[href="#zkouska/return"]');
 await page.waitForSelector('#q-next');
 assert.equal(await page.getAttribute('[data-q]','data-q'),[...seen][0]);
 await page.goto(url+'?lang='+lang+'#zkouska/7');
 await page.waitForSelector('[data-q="6"][open]');
 for(const name of ['vedeni','anatomie','svody','snimani','atlas','filtrace','detekce','hrv','optika','test','zdroje']){
  await page.click('#nav a[href="#'+name+'"]');
  await page.waitForSelector('#nav a[aria-current][href="#'+name+'"]');
  await page.waitForTimeout(100);
  await check(name);
  if(name==='test'){
   await page.evaluate(()=>document.querySelectorAll('fieldset').forEach(f=>f.querySelector('input').click()));
   await page.click('#quiz-form button');
   assert.ok(await page.textContent('#quiz-score'));
  }
  if(name==='anatomie'){
   for(const [phase,active] of ['0134','03','0235','03'].entries()){
     await page.selectOption('#valves',String(phase));
     assert.equal(await page.locator('[data-flow-route][data-active]').evaluateAll(els=>els.map(e=>e.dataset.flowRoute).join('')),active);
     assert.equal(await page.locator('[data-flow-valve][data-open]').count(),phase%2===0?2:0);
   }
   await page.click('.flow-route-picker summary');
   await page.click('[data-flow-pick="4"]');
   assert.equal(await page.inputValue('#valves'),'0');
   assert.equal(await page.locator('[data-flow-route][data-active]').count(),1);
   await page.click('[data-flow-play]');
   await page.waitForFunction(()=>Number(document.querySelector('#flow-position').value)>0);
   await page.click('[data-flow-play]');
   await page.uncheck('[data-flow-labels]');
   assert.ok(await page.locator('.flow-labels').isHidden());
  }
  if(name==='svody'){
   await page.selectOption('#electrode-system','AHA');
   await page.selectOption('#electrode-lead','III');
   assert.equal(await page.inputValue('#lead-active'),'III');
   await page.selectOption('#electrode-lead','V5');
   assert.equal(await page.locator('.electrode-pin-linked').count(),4);
   await page.click('.electrode-practice-toggle');
   for(let i=0;i<10;i++){
    const code=(await page.textContent('.electrode-prompt')).match(/\b(RA|RL|LA|LL|V[1-6])\b/)[0];
    await page.click('[data-electrode="'+code+'"]');
    await page.click('.electrode-next');
   }
   assert.match(await page.textContent('.electrode-prompt'),/10 .*10/);
   await page.click('.electrode-practice-toggle');
  }
  if(name==='snimani'){
   for(const preset of ['common','electrodes','virtual','standard'])await page.click('[data-acq-experiment="'+preset+'"]');
   await page.uncheck('#acq-sim-drl');
   assert.equal(await page.textContent('#acq-sim-loop-body'),'30 mV');
   await page.check('#acq-sim-drl');
   assert.equal(await page.textContent('#acq-sim-loop-body'),'3 mV');
   await page.selectOption('#acq-sim-window','qrs');
   await page.locator('#acq-sim-body').press('Enter');
   assert.match(await page.textContent('#acq-sim-output + .plot-readout'),/Δ/);
  }
  if(name==='vedeni'){
   for(let i=0;i<9;i++){
    await page.click('[data-wire="'+i+'"]');
    assert.equal(await page.locator('[data-node].lit').count(),1);
    assert.doesNotMatch(await page.textContent('#wire-info'),/M\d{2,}|undefined/);
   }
   await page.uncheck('#show-pathway');
   assert.ok(await page.locator('#wire-paths').isHidden());
   await page.click('[data-wire="5"]');
   assert.equal(await page.inputValue('#clock'),'284');
   await page.click('#play');
   await page.waitForFunction(()=>Number(document.querySelector('#clock').value)>300);

   await page.click('#next');await page.click('#restart');
   assert.equal(await page.inputValue('#clock'),'0');
  }
  if(name==='atlas'){
   await page.click('#reveal + button');await page.click('#reveal + button');
   if(width===360) {
    const wide=await page.evaluate(()=>{
     const field=document.querySelector('#case'), oversized=[];
     for(const option of field.options){
      field.value=option.value;
      field.dispatchEvent(new Event('change'));
      if(document.documentElement.scrollWidth>innerWidth+1) oversized.push(option.value);
     }
     return oversized;
    });
    if(wide.length)errors.push([lang,'atlas',wide]);
   }
   await page.click('#ladder-toggle');
   const canvas=page.locator('#case-0');
   await canvas.press('Enter');await canvas.press('ArrowRight');await canvas.press('Enter');
   assert.match(await page.textContent('#ref-0 + .plot-readout'),/Δ/);
  }
  if(name==='detekce'){
   await page.waitForSelector('#qrs-in[data-reading]');
   await page.locator('#qrs-tolerance').press('Home');
   assert.match(await page.textContent('#qrs-metrics'),/±0 ms/);
   await page.click('#qrs-default');
   assert.match(await page.textContent('#qrs-metrics'),/±100 ms/);
   await page.evaluate(()=>document.querySelectorAll('#qrs-jumps button').forEach(b=>b.click()));
  }
  if(name==='filtrace'){await page.selectOption('#filter-mode','causal');await page.waitForSelector('#filter-difference[data-reading]');}
  if(name==='hrv'){await page.check('#miss-r');await page.selectOption('#hrv-source','long');await page.selectOption('#hrv-chart','spectrum');}
  if(name==='optika'){await page.waitForSelector('#opt-trace:visible');await page.click('#opt-trace');}
  await check(name+'-after');
 }
 await page.click('#nav a[href="#zkouska"]');
 await page.selectOption('#language-select',lang==='cs'?'en':'cs');
 await page.waitForSelector('html[lang="'+(lang==='cs'?'en':'cs')+'"] [data-q]');
 await page.selectOption('#q-filter','weak');
 assert.equal(await page.locator('[data-q]').count(),1);
 page.once('dialog',d=>d.accept());
 await page.click('#q-reset');
 await page.waitForSelector('[data-q="13"]');
 assert.equal(await page.locator('[data-q]').count(),14);
 console.log(width,lang,errors);
 await page.close();
}
assert.deepEqual(errors,[]);
} catch (error) {
 console.error(error);
 process.exitCode = 1;
} finally {
 try {
  await browser?.close();
 } finally {
  server.close();
 }
}
});
