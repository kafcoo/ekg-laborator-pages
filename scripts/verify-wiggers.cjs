const assert = require("node:assert/strict");
const {launchWebKit} = require("./launch-webkit.cjs");
const http=require("node:http");
const {createReadStream}=require("node:fs");
const path = require("node:path");
const fs = require("node:fs");
(async()=>{
  const {defaults}=await import("../src/sim/model.js");
  const {run}=await import("../src/sim/engine.js");
  const {indexCycles,cycleAt}=await import("../src/sim/cycle.js");
  const {runCoupled}=await import("../src/sim/coupled.js");
  const src=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../assets/sim/sources.json")));
  const dist=path.resolve("dist");
  const server=http.createServer((req,res)=>{
    const name=new URL(req.url,"http://localhost").pathname;
    const file=path.join(dist,name==="/"?"index.html":name);
    const types={".js":"application/javascript",".html":"text/html",".css":"text/css",".json":"application/json"};
    const stream=createReadStream(file);
    stream.on("error",()=>{res.statusCode=404;res.end();});
    res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");
    stream.pipe(res);
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const base="http://127.0.0.1:"+server.address().port+"/";
  const b=await launchWebKit();
  try {
    for(const [width,lang] of [[1366,"cs"],[390,"en"]]) {
      const p=await b.newPage({viewport:{width,height:960}});
      const errors=[];
      p.on("pageerror",e=>errors.push(e.message));
      p.setDefaultTimeout(12000);
      await p.addInitScript(()=>{
        const proto=CanvasRenderingContext2D.prototype;
        const arc=proto.arc,fill=proto.fillRect,text=proto.fillText;
        proto.fillRect=function(...args){
          if(args[0]===0 && args[1]===0 && args[2]===this.canvas.clientWidth){
            this.canvas.markers=[];this.canvas.labels=[];
          }
          return fill.apply(this,args);
        };
        proto.arc=function(x,y,r,...args){
          if(r===3)this.canvas.markers?.push([x,y]);
          return arc.call(this,x,y,r,...args);
        };
        proto.fillText=function(s,...args){
          this.canvas.labels?.push(s);
          return text.call(this,s,...args);
        };
      });
      const el=id=>p.locator("#s-"+id);
      await p.goto(base+"?lang="+lang+"#simulator");
      const ready=()=>p.waitForFunction(()=>document.querySelector("#s-status")?.textContent.includes("2 ms"));
      await ready();
      let frames,cycles,checks=0;
      async function load(a,b){
        const logs=[a,b].map(c=>[{t:0,c:{...defaults,...c}}]);
        frames=logs.map(log=>run(src,log,0,15800));
        cycles=frames.map(indexCycles);
        if(await el("tablibrary").isHidden())await el("more").click();
        await el("tablibrary").click();
        await el("import").setInputFiles({name:"s4.json",mimeType:"application/json",
          buffer:Buffer.from(JSON.stringify({version:1,time:1000,max:5000,logs}))});
        await el("world").waitFor({state:"visible"});
        await ready();
        await el("tabhemo").click();
        await el("cycle").locator(".cy-panel:visible").nth(3).waitFor();
      }
      async function check(t,ct=false){
        await el(ct?"volTime":"time").evaluate((s,t)=>{
          s.value=t;s.dispatchEvent(new Event("input",{bubbles:true}));
        },t);
        await p.waitForFunction(({t,ct})=>
          ct?document.querySelector("#s-volClock").textContent===t+" ms":
            document.querySelector("#s-clock").value===(t/1000).toFixed(3)+" s",{t,ct});
        const data=await el(ct?"volGraph":"plot").evaluate(canvas=>({
          dots:canvas.markers,labels:canvas.labels,w:canvas.clientWidth,h:canvas.clientHeight,
        }));
        assert.equal(data.dots.length,18);
        assert(!data.labels.includes("↕"),"clipped in "+data.labels.join(" "));
        for(const [j,[x,y]] of data.dots.entries()){
          const row=Math.floor(j/2);
          assert(Number.isFinite(x+y));
          if(row<7) {
            assert(y>data.h*row/7+18 && y<data.h*(row+1)/7);
            assert(Math.abs(x-data.dots[0][0])<1e-5);
          } else assert(x>data.w*.6 && x<data.w);
        }
        const panels=await el(ct?"volCycle":"cycle").locator(".cy-panel:visible").evaluateAll(ps=>ps.map(p=>({
          times:[...p.querySelectorAll("button[data-time]")].map(b=>+b.dataset.time),
          phase:p.querySelector("[aria-current=true]")?.dataset.phase,
          message:p.querySelector(".cy-empty")?.textContent,
          previous:/Previous|Předchozí/.test(p.querySelector(".cy-interval")?.textContent)
        })));
        assert.equal(panels.length,4);
        for(const [n,panel] of panels.entries()){
          const j=n>>1, c=cycleAt(frames[j],cycles[j][n%2],t);
          if(c.status==="complete"){
            assert.deepEqual(panel.times,[...c.boundaries.slice(0,4),c.peakTime]);
            assert.equal(panel.previous,t>=c.end);
            assert.equal(panel.phase,t>=c.end?undefined:String(c.boundaries.findLastIndex(k=>k<=t)));
          }else{
            assert.equal(panel.times.length,0);
            assert(panel.message);
            if(c.reason==="overlap")assert.match(panel.message,/překrývají|briefly overlap/);
            if(c.reason==="split")assert.match(panel.message,/přerušilo|stopped and resumed/);
          }
        }
        checks++;
        return data;
      }
      await load({r:0,avMode:2},{extra:2,lesion:2});
      for(const t of [1668,1866,1900,2104,2312,2418,2466,2530,2662,2686]) await check(t);
      const panel=el("cycle").locator(".cy-panel").nth(2);
      const peak=panel.locator(".cy-peak");
      await peak.focus();
      await check(3526);
      assert(await peak.evaluate(n=>document.activeElement===n),"focus lost on next cycle");
      const time=Number(await peak.getAttribute("data-time"));
      await p.keyboard.press("Enter");
      await p.waitForFunction(t=>document.querySelector("#s-clock").value===(t/1000).toFixed(3)+" s",time);
      await load({mass:200,sigma:60},{extra:2,lesion:2,coupling:35});
      for(const t of [190,1866,2142,2144,2146,2192,2312]){
        const data=await check(t);
        assert.match(data.labels.find(s=>s.startsWith("II ·")),/±[3-9]/);
      }
      if(process.env.SHOTS)await el("plot").screenshot({path:path.join(process.env.SHOTS,"wiggers-"+width+".png")});
      if (await el("tabvolume").isHidden()) await el("more").click();
      await el("tabvolume").click();
      await el("volProtocol").selectOption("pvc");
      await el("volRef").check();
      await el("volPlot").selectOption("hemo");
      frames=[runCoupled(),runCoupled({protocol:"pvc",coupling:370})];
      cycles=frames.map(indexCycles);
      for(const t of [0,1020,1330,1390,2998,3000])await check(t,true);
      assert.deepEqual(errors,[]);
      console.log(width,lang,checks,"A/B cursor checks, 4 chambers, Wiggers and PV, peak keyboard jump OK");
      await p.close();
    }
  }finally{await b.close();server.close();}
})().catch(e=>{console.error(e.stack.slice(0,1500));process.exitCode=1;});
