import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { defaults, preset, cases, check } from "../src/sim/model.js";
import { run, circuit } from "../src/sim/engine.js";
import { indexCycles } from "../src/sim/cycle.js";
import { runCoupled } from "../src/sim/coupled.js";
const src = JSON.parse(await readFile(new URL("../assets/sim/sources.json", import.meta.url)));
const log = (i, params = {}) => [{ t: 0, c: { ...defaults, ...preset[i], ...params } }];
const trial = (i, params) => run(src, log(i, params), 0, 6200);
const close = (x,y,tol) => assert(Math.abs(x-y)<tol, x+" vs "+y);
const rows = [];
function report(label, frame) {
  const d = frame.data;
  const [lv,rv] = indexCycles(frame);
  for (const [k, list] of [lv,rv].entries()) {
    for (const c of list.filter(x=>x.status==="complete")) {
      const flow = d[36-k], pressure = d[31+k];
      const i = c.boundaries[1]/2;
      if (c.decay) {
        const a = i-1-c.decay.duration/2;
        assert(flow[a-1]>0 && flow[i]>0);
        assert(flow.slice(a,i).every(x=>x===0));
        assert.equal(pressure[a], c.decay.from);
        assert.equal(pressure[i-1], c.decay.to);
      }
      rows.push([label,k?"RV":"LV",c.start,c.rr,c.decay?.duration,c.decay?.from,
        c.decay?.to,c.openingPressure,c.peak,c.sv,c.bonus]);
    }
  }
  return [lv,rv];
}
// Legacy v1 experiments may omit both controls. Reject explicit malformed values.
const old = { ...defaults };
delete old.pulmonaryZ;
delete old.pesp;
assert(check(old));
for (const [key, max] of [["pesp",20],["pulmonaryZ",30]])
  for (const value of [-1,0.2,null,max+1,"10"])
    assert(!check({...old,[key]:value}));
const baseline = trial(0);
assert.deepEqual(run(src,[{t:0,c:old}],0,6200).data,baseline.data);
assert.equal(report("Sinus",baseline)[0][0].decay,null);
assert.equal(indexCycles(run(src,log(0),800,3600))[0][0].decay,null);
for (const i of [1,4,5,6,12]) report(cases[i],trial(i));
for (const key of ["res","compliance"]) {
  const values = [75,100,125].map(value=>{
    const f = trial(5,{[key]:value});
    const c = report(key+value,f)[0].find(c=>c.rr===1668);
    assert(c.decay.from>c.decay.to);
    console.log(key,value,c.decay);
    return c.decay.to / c.decay.from;
  });
  assert(values[0]<values[1] && values[1]<values[2]);
}
// Repeat the first Mobitz II pause with a fixed 834 ms drive scale.
// Reconstruct the reservoir trajectory using independently sampled venous pressure.
function pause(dt) {
  const h = circuit(dt);
  let a = -1e5, v = a, last = 0, start, p0, pv, pred, prev, end;
  for (let t=0;t<3100;t+=dt) {
    if (t%834===0) a=t;
    if (t%834===160 && t!==1828) v=t;
    h.advance(defaults,t,a,v,v,834);
    if (t<1100) continue;
    if (!h.q[3] && last) {
      start=t;
      pred=p0=h.p[4];
      pv=h.p[6];
    }
    if (start && h.q[3]) break;
    if (start) {
      close(pred,h.p[4],1e-8);
      pred -= (pred-h.p[6])*dt/1000/1.04/1.28;
      prev=h.p[4];
      end=t;
    }
    last=h.q[3];
  }
  const estimate=pv+(p0-pv)*Math.exp(-(end-start)/1000/(1.04*1.28));
  console.log("pause",dt,start,end,p0,prev,pv,estimate);
  close(prev,estimate,0.5);
  return prev;
}
close(pause(2),pause(0.5),0.4);
// Check pulmonary root vs reservoir and boundedness across 60 beats.
function lung(z,dt) {
  const c={...defaults,pulmonaryZ:z}, h=circuit(dt);
  const zp=z/1333.22;
  let peak=0,sv=0,min=Infinity,max=0,mean=0;
  for(let t=0;t<60*834;t+=dt) {
    const a=t-t%834,v=a+160;
    const pc=h.v[5]/4.3, ven=h.v[7]/16;
    h.advance(c,t,a,v,v);
    close(h.p[5],pc+zp*h.q[2],1e-9);
    close(h.q[5],(pc-ven)/(0.058-zp),1e-9);
    close(h.v.reduce((s,x)=>s+x,0),1361,1e-7);
    assert(h.v.every(x=>x>0));
    if(t<59*834) continue;
    peak=Math.max(peak,h.q[2]);
    sv+=h.q[2]*dt/1000;
    min=Math.min(min,h.p[5]);
    max=Math.max(max,h.p[5]);
    mean+=h.p[5]*dt/834;
  }
  console.log("lung",z,dt,peak,sv,min,max,mean);
  return peak;
}
let last=Infinity;
for(const z of [0,10,20,30]) {
  const peak=lung(z,2);
  assert(peak<last);
  last=peak;
  close(peak,lung(z,0.5),2);
  report("Z"+z,trial(0,{pulmonaryZ:z}));
  const ct=runCoupled({pulmonaryZ:z});
  report("CT-Z"+z,ct);
  assert(ct.maxDrift<1e-7);
}
assert.throws(()=>runCoupled({pulmonaryZ:31}),RangeError);
const ref=trial(12), exp=trial(12,{pesp:15});
assert.deepEqual(exp.data.slice(0,23),ref.data.slice(0,23));
assert.deepEqual(exp.ev.map(({bonus,...e})=>e),ref.ev);
assert.deepEqual(exp.ev.filter(e=>e.bonus).map(e=>[e.t,e.bonus]),[[3496,15],[4330,7.5]]);
for(let k=23;k<37;k++)
  assert.deepEqual(exp.data[k].slice(0,1761),ref.data[k].slice(0,1761));
const [boost]=report("PVC+15",exp);
assert(boost[4].sv>indexCycles(ref)[0][4].sv);
assert.equal(boost[4].bonus,15);
assert.equal(boost[5].bonus,7.5);
for(const i of [0,4,5,6,11,17,18])
  assert.deepEqual(trial(i,{pesp:20}).data,trial(i).data);
const cache={}, timeline=log(12,{pesp:20,every:7});
const full=run(src,timeline,0,8000,false,cache);
assert(full.ev.some(e=>e.kind==="pvc" && e.t<5000));
assert.deepEqual(run(src,timeline,5000,8000,false,cache).data,
  full.data.map(x=>x.slice(2500)));
if(process.argv[2]) await writeFile(process.argv[2],
  "scenario,side,start_ms,RR_ms,closed_span_ms,P_start_mmHg,P_last_closed_mmHg,P_open_mmHg,peak_ml_s,SV_ml,PESP_pct\n"+
  rows.map(row=>row.map(x=>typeof x==="number"?+x.toFixed(4):x).join(",")).join("\n")+"\n");

// Combined edge cases, including interrupted trains, extreme loads and PVCs.
for(const hr of [35,72,180])
  for(const force of [50,150])
    for(const res of [55,165])
      for(const compliance of [60,160]) {
        const f=trial(13,{hr,force,res,compliance,pesp:20,pulmonaryZ:30});
        assert(f.data.slice(23).every(col=>col.every(Number.isFinite)));
        assert(f.data.slice(23,27).every(col=>col.every(x=>x>0)));
        assert(f.data.slice(33).every(col=>col.every(x=>x>=0)));
      }
