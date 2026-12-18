import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "../src/sim/engine.js";
import { defaults, cases, preset, step, dipoles, wave, template } from "../src/sim/model.js";

const src = JSON.parse(readFileSync(new URL("../assets/sim/sources.json", import.meta.url)));
const config = name => ({...defaults, ...preset[cases.indexOf(name)]});
const simulate = (c, end) => run(src, [{t:0,c}], 0, end);
const flutter = config("Flutter");
const f = simulate(flutter,6200);
const atria = dipoles(src,flutter,"p");
const maxDelta = xs => Math.max(...xs.slice(1).map((x,i)=>Math.abs(x-xs[i])));
const jump = Math.max(...atria.map(s=>maxDelta(Array.from({length:361},(_,i)=>wave(s,(i-1)*step,flutter,"p")))));
const leadJump = maxDelta(f.data[1]);
const atrialJump = maxDelta(template(src,flutter,"p",false).map(row=>row[1]));
console.error({jump,leadJump,atrialJump});
assert(jump < .3 && atrialJump < .02, "Flutter discontinuity");
for (const s of atria) {
  for (const t of [0,s.d-40,s.d]) {
    const around = [-1,0,1].map(n=>wave(s,t+n*1e-6,flutter,"p"));
    assert(maxDelta(around)<1e-5);
  }
}
for (const [kind,interval] of [["p",200],["v",400]]) {
  const events=f.ev.filter(e=>e.kind===kind);
  assert(events.length>10 && events.slice(1).every((e,i)=>e.t-events[i].t===interval));
}
// Sensitivity analysis on isolated ventricular contributions. No clinical delineation.
// Historical CSV label RR_ms denotes the regular V–V in this experiment.
// An internal gap (e.g. low ST) does not end the isolated QT envelope.
function bounds(envelope, threshold) {
  const above = x => x >= threshold/1000;
  return [envelope.findIndex(above), envelope.findLastIndex(above)];
}
assert.deepEqual(bounds([0,.02,.03,0,.04,.02,0],20), [1,5]);
console.log("scenario,hr,RR_ms,threshold_uV,onset_ms,last_ms,QT_ms,QTcB_ms,QTcF_ms,next_P_ms");
for (const name of ["Sinus","RBBB","LBBB"]) {
  const series=[];
  for(const hr of [46,60,72,100,122]) {
    const c={...config(name),hr};
    const r=simulate(c,7200);
    const beats=r.ev.filter(e=>e.kind==="v");
    const e=beats[3], rr=e.t-beats[2].t;
    assert.equal(beats[4].t-e.t,rr);
    const nextP=beats[4].avFrom-e.t;
    const v=template(src,c,"v",false,0,e.recovery);
    const envelope=v.map(row=>Math.max(...row.slice(0,12).map(Math.abs)));
    let previous=Infinity;
    for(const threshold of [10,20,30]) {
      const [start,end]=bounds(envelope,threshold);
      assert(start>=0 && start<30 && end<v.length-1 && end*step>e.recovery);
      const qt=(end-start)*step;
      assert(qt<=previous && qt<rr);
      previous=qt;
      if(threshold===20) series.push(qt);
      const b=qt/Math.sqrt(rr/1000), fr=qt/Math.cbrt(rr/1000);
      assert(Number.isFinite(b+fr));
      if(name==="Sinus" && hr===72 && threshold===20) {
        // Published S2 reference, including a non-unit correction interval.
        assert.deepEqual([rr,start*step,end*step,qt,b.toFixed(1),fr.toFixed(1)],
          [834,4,372,368,"403.0","391.0"]);
        const full = v.map((_,i)=>Math.max(...r.data.slice(0,12).map(row=>Math.abs(row[e.t/step+i]))));
        assert.notDeepEqual(bounds(full,threshold),[start,end]); // includes next P
      }
      if(hr===60) assert(b===qt && fr===qt);
      console.log([name,hr,rr,threshold,start*step,end*step,qt,b.toFixed(1),fr.toFixed(1),nextP].join(","));
    }
  }
  assert(series.slice(1).every((x,i)=>x<=series[i]));
}
