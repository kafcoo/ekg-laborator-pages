import { matrix } from "./circulation-cases.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "../src/sim/engine.js";
import { defaults, preset } from "../src/sim/model.js";
import { runCoupled } from "../src/sim/coupled.js";
import { paint, hemoRanges } from "../src/sim/plots.js";
import { indexCycles } from "../src/sim/cycle.js";

const src = JSON.parse(readFileSync(new URL("../assets/sim/sources.json",import.meta.url)));
const simulate = c => run(src,[{t:0,c:{...defaults,...c}}],0,8200);
const baseline = simulate({});
const channels = [1,30,31,28,26,36,35,30,29];
const names = ["ecg","left","left","atrial","volume","flow","flow","left","right"];
let points=0, markers=0, draws=0;
globalThis.devicePixelRatio=1;
function verify(frames,time,ct=false) {
  const scale=hemoRanges(frames);
  const gain=ct ? Math.ceil(Math.max(...frames.flatMap(r=>Array.from(r.data[1],Math.abs)))*12)/10 : 1.5;
  const w=draws%2?277:841,h=ct?440:455;
  const span=ct?3000:1500;
  const start=ct?0:Math.min(frames[0].end-span,Math.max(-200,time-.57*span));
  const arcs=[],lines=[];
  let path=[];
  const noop=()=>{};
  const ctx={setTransform:noop,fillRect:noop,save:noop,restore:noop,clip:noop,rect:noop,fillText:noop,
    fill:noop,measureText:s=>({width:s.length*7}),setLineDash:noop,moveTo:noop,
    beginPath(){path=[];},lineTo(x,y){path.push([x,y]);},stroke(){if(path.length>1) lines.push(path);},
    arc(x,y){arcs.push([x,y]);}};
  const canvas={clientWidth:w,clientHeight:h,getContext:()=>ctx};
  let seek;
  paint(canvas,frames,time,{tab:"hemo",span,relative:ct,gain,seek:t=>{seek=t;}});
  assert.equal(arcs.length,9*frames.length);
  assert.equal(lines.length,arcs.length);
  for(const [j,key] of channels.entries()){
    const W=w*(j<7?.59:.4), H=j<7?h/7-2:h/2-(j===7?2:0);
    const y=j<7?h*j/7:j===7?0:h/2;
    const hi=j===0 && ct?gain:scale[names[j]],lo=j===0?-hi:0;
    for(const [b,r] of frames.entries()){
      const n=j*frames.length+b;
      function check([px,py],i) {
        const x=j<7?W*(i*2-start)/span:w*.6+5+r.data[j===7?26:25][i]*(W-10)/scale.volume;
        const v=lo+(y+H-9-py)*(hi-lo)/(H-31);
        assert(Math.abs(px-x)<1e-6 && Math.abs(v-r.data[key][i])<1e-6, "Channel "+key+" at "+i*2);
        assert(py>=y+21 && py<=y+H,"Outside plot "+key+" at "+i*2);
      }
      check(arcs[n],time/2);
      markers++;
      const first=Math.max(0,Math.ceil(start/2));
      assert.equal(lines[n].length,Math.floor((start+span)/2)-first+1);
      lines[n].forEach((p,i)=>check(p,first+i));
      points+=lines[n].length;
    }
  }
  canvas.onclick({offsetX:w*.8,offsetY:h*.2});
  assert.equal(seek,undefined,"PV plane cannot silently change time");
  canvas.onclick({offsetX:w*.59*.5,offsetY:h*.2});
  assert.equal(seek,start+span*.5);
  draws++;
}
const strong=simulate({mass:200,sigma:60});
assert(Math.max(...strong.data[1])>3);
assert(hemoRanges([baseline,strong]).ecg>Math.max(...strong.data[1]),"Lead II overflow");
assert.equal(hemoRanges([baseline]).ecg,1.5);
for(const c of [...preset,...matrix.map(([,c])=>c),{extra:2,lesion:2,coupling:35},
  {hr:35},{mass:200,sigma:60},{mass:200,sigma:60,swap:1}]) {
  const r=simulate(c);
  const times=new Set([0,1668,1900,2418,8200]);
  for(const chamber of indexCycles(r)){
    const cycle=chamber.find(a=>a.status==="complete");
    if(cycle)for(const t of [...cycle.boundaries,cycle.peakTime])times.add(t);
  }
  for(const time of times)verify([baseline,r],time);
}
const ct=runCoupled(),pvc=runCoupled({protocol:"pvc",coupling:370});
for(const t of [0,1020,1330,1390,2998,3000])verify([ct,pvc],t,true);
console.log({draws,points,markers});
