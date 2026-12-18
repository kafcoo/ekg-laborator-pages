const assert = require("node:assert/strict");
const {launchWebKit} = require("./launch-webkit.cjs");
const {pathToFileURL} = require("node:url");
const path = require("node:path");
(async()=>{
  const b=await launchWebKit();
  try {
    const p=await b.newPage({viewport:{width:1366,height:980}});
    p.setDefaultTimeout(15000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    // Inject probes into the portable file's module blobs in this test page only.
    await p.addInitScript(()=>{
      window.framesSeen=[];
      const Native=Blob;
      window.Blob=class extends Native {
        constructor(parts=[],opts) {
          if(opts?.type==="text/javascript" && typeof parts[0]==="string"){
            const js=parts[0]
             .replace("renderer.render(scene, camera);",
                "renderer.render(scene, camera); window.drawn={id:canvas.id,t,i,r,at:performance.now()};")
             .replace('g.strokeStyle = color;', 'if(color==="#ff9977")window.restartX=x; if(color==="#ffe899a8")window.cursorX=x; g.strokeStyle = color;')
             .replace('if (xkey === null) line(X(time), y + 18, X(time), y + H, "#ffe899a8");',
              `if (xkey === null) {
                 window.cursorX=null;
                 line(X(time), y + 18, X(time), y + H, "#ffe899a8");
                 if(hits.length===1) window.onCursor(canvas,rs,time,hits[0],window.cursorX);
               }`);
            parts=[js,...parts.slice(1)];
          }
          super(parts,opts);
        }
      };
      window.onCursor=(canvas,rs,t,box,x)=>{
        const ct=canvas.id==="s-volGraph";
        if(!window.tracing || window.tracing!==canvas.id) return;
        const d=window.drawn, r=rs.at(-1), now=performance.now();
        const expected=box.x+box.W*(t-box.start)/(box.end-box.start);
        if (!ct && t===400 && r.resets?.includes(162)) {
          window.restartCheck={
            aligned: Math.abs(window.restartX-(box.x+box.W*(162-box.start)/(box.end-box.start)))<1e-6,
            ejected: r.data.at(-1)[(t-r.start)/2]>0,
            retained: r.ev.some(e=>e.t===160 && e.kind==="v" && e.avFrom===0),
            rejected: r.skipped.some(e=>e.t===322 && e.from===162 && e.reason==="erp"),
          };
        }
        queueMicrotask(()=>{
          const control=document.getElementById(ct?"s-volTime":"s-time");
          const clock=document.getElementById(ct?"s-volClock":"s-clock");
          const shown=ct?parseInt(clock.textContent):Math.round(parseFloat(clock.value)*1000);
          const ok=d && d.id===(ct?"s-volHeart":"s-a") && d.t===t && d.r===r &&
            d.i*2+r.start===t && +control.value===t && shown===t &&
            Number.isFinite(x) && Math.abs(x-expected)<1e-6 && d.at<=now;
          framesSeen.push({t,shown,slider:+control.value,scene:d?.t,x,expected,now,ok});
        });
      };
    });
    await p.goto(pathToFileURL(path.resolve(process.argv[2])).href+"#cs");
    await p.waitForFunction(()=>document.querySelector("#s-status")?.textContent.includes("2 ms"));
    for(const ct of [false,true]){
      if(ct) {
        await p.click("#s-tabvolume");
        await p.selectOption("#s-volPlot","ecg");
        await p.selectOption("#s-volProtocol","pvc");
        await p.check("#s-volRef");
      } else await p.selectOption("#s-speed",{label:"2×"});
      const canvas=ct?"#s-volHeart":"#s-a";
      const slide=ct?"#s-volTime":"#s-time";
      const play=ct?"#s-volPlay":"#s-play";
      await p.evaluate(id=>{window.framesSeen=[];window.tracing=id;},ct?"s-volGraph":"s-plot");
      const seek=async t=>{
        await p.locator(slide).evaluate((el,time)=>{
          window.framesSeen=[]; el.value=time;el.dispatchEvent(new Event("input",{bubbles:true}));
        },t);
        await p.waitForFunction(t=>window.framesSeen.at(-1)?.t===t,t);
        assert.equal(await p.evaluate(()=>window.framesSeen.at(-1).ok),true);
        return p.locator(canvas).evaluate(el=>el.toDataURL());
      };
      const a=await seek(1010), other=await seek(1200), again=await seek(1010);
      assert(a.length>1000 && a!==other && a===again,"WebGL rewind mismatch "+canvas);
      await p.evaluate(id=>{
        window.framesSeen=[];
        document.querySelector(id).click();
        let n=0;
        function busy(){
          const end=performance.now()+44;
          while(performance.now()<end){}
          if(++n<10)requestAnimationFrame(busy);
        }
        requestAnimationFrame(busy);
      },play);
      await p.waitForFunction(()=>window.framesSeen.length>=14);
      const rows=await p.evaluate(id=>{
        document.querySelector(id).click();window.tracing=null;return window.framesSeen;
      },play);
      const bad=rows.filter((r,i)=>!r.ok || i && r.t<rows[i-1].t);
      assert.deepEqual(bad.slice(0,2),[]);
      assert(new Set(rows.map(r=>r.t)).size>=10);
      console.log(canvas,rows.length,"frames from",rows[0].t,"to",rows.at(-1).t,"ms, max frame interval",
        Math.round(Math.max(...rows.slice(1).map((r,i)=>r.now-rows[i].now))),"ms; rewind identical");
    }
    await p.click("#s-tabheart");
    await p.click("#s-reset");
    await p.check("#s-expert");
    await p.fill("#s-time","162");
    await p.selectOption("#s-avMode","2");
    await p.waitForFunction(()=>document.querySelector("#s-caution").textContent.includes("162 ms"));
    await p.evaluate(()=>{window.tracing="s-plot";window.framesSeen=[];window.restartX=null;});
    await p.fill("#s-time","400");
    await p.waitForFunction(()=>window.framesSeen.at(-1)?.t===400 && window.restartCheck);
    assert.deepEqual(await p.evaluate(()=>({...window.restartCheck,sync:window.framesSeen.at(-1).ok})),
      {aligned:true,ejected:true,retained:true,rejected:true,sync:true});
    console.log("Restart at 162 ms: plot marker, 3D frame, AV response and flow OK");
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(e=>{console.error(e.message.slice(0,1000));process.exitCode=1;});
