import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { channels, run } from "../src/sim/engine.js";
import { defaults, timingCautions } from "../src/sim/model.js";
import { pathProgress } from "../src/sim/visualState.js";

const src = JSON.parse(readFileSync(new URL("../assets/sim/sources.json", import.meta.url)));
const simulate = (c, end = 4200, edits = []) =>
  run(src, [{ t: 0, c: { ...defaults, ...c } }, ...edits.map(([t, patch]) =>
    ({ t, c: { ...defaults, ...c, ...patch } }))], 0, end);
const beats = r => r.ev.filter(e => ["v", "pvc", "vt"].includes(e.kind));
const times = r => beats(r).map(e => e.t);
const causes = r => r.skipped.map(e => [e.from, e.t, e.reason]);
const fast = { hr: 180, avMode: 2, av: 160 };
for (const erp of [334, 335, 380]) {
  const r = simulate({ ...fast, erp });
  const blocked = erp > 334;
  assert.deepEqual(timingCautions(r.log[0].c), blocked ? ["rateErp"] : []);
  assert.deepEqual(times(r), blocked ? [160,1162,2164,3166,4168] :
    [160,494,1162,1496,2164,2498,3166,3500,4168]);
  assert.deepEqual(r.ev.filter(e => e.kind === "p").map(e => e.t),
    Array.from({length: 13}, (_, i) => i * 334));
  assert.deepEqual(causes(r), [0,1002,2004,3006].flatMap(t => [
    ...(blocked ? [[t+334,t+494,"erp"]] : []), [t+668,t+668,"av"],
  ]));
  assert.deepEqual(beats(r).map(e => e.avFrom), times(r).map(t => t - 160));
  assert.deepEqual(beats(r).slice(1).map(e => e.interval),
    blocked ? Array(4).fill(1002) : Array(4).fill([334,668]).flat());
  assert.equal(pathProgress(r, 480).av, blocked ? null : 0.5);
}
// Changing the ERP without changing the decision must leave even pressures,
// volumes, valve flows and the recovery history identical.
const sameOutput = (a, b) => {
  assert.deepEqual(a.ev, b.ev);
  assert.deepEqual(a.data, b.data);
};
sameOutput(simulate({...fast, erp:335}), simulate({...fast, erp:380}));
for (const erp of [334,335,376,377,380]) {
  const r = simulate({...fast, avMode:1, erp}, 1500);
  assert.deepEqual(times(r), erp > 376 ? [160,912,1496] : [160,536,912,1496]);
  assert.deepEqual(causes(r), [...(erp > 376 ? [[334,536,"erp"]] : []), [1002,1002,"av"]]);
  assert.deepEqual(timingCautions(r.log[0].c), erp > 376 ? ["rateErp"] : []);
}
const escape = simulate({avMode:3, av:350, erp:380});
assert.deepEqual(times(escape), [0,1350,2700,4050]);
assert(beats(escape).every(e => e.avFrom === null));
assert.deepEqual(causes(escape), [0,834,1668,2502,3336,4170].map(t=>[t,t,"av"]));

const short = {every:2, coupling:35, erp:380};
const pac = simulate({...short, extra:1}, 1300);
assert.deepEqual(times(pac), [160,1286]);
assert.deepEqual(causes(pac), [[292,452,"erp"]]);
assert.equal(pac.skipped[0].kind,"pac");
assert.equal(beats(pac)[1].avFrom,1126); // PAC still restarted the sinus clock
const rejected = simulate({...short, extra:2, pesp:20});
assert.equal(rejected.skipped[0].kind,"pvc");
assert.deepEqual(causes(rejected)[0], [null,452,"erp"]);
sameOutput(rejected, simulate({erp:380, pesp:20}));
const pvc = simulate({extra:2,every:2,pesp:20}, 1900);
assert.deepEqual(times(pvc), [160,644,1828]);
assert.deepEqual(causes(pvc), [[834,994,"postPVC"]]);
assert.equal(beats(pvc)[2].bonus,20);
assert.equal(beats(pvc)[2].interval,1184);
// AV rejection takes precedence when a PVC would also suppress that P.
const both = simulate({extra:2,every:3,avMode:2}, 2800);
assert.deepEqual(causes(both), [[1668,1668,"av"]]);
assert.deepEqual(times(both), [160,994,1478,2662]);
// AV delay is sampled when enqueuing, ERP when attempting V, even on the same tick.
assert.deepEqual(times(simulate({},1300,[[100,{av:350}]])), [160,1184]);
assert.deepEqual(times(simulate(fast,600,[[494,{erp:335}]])), [160]);
assert.deepEqual(times(simulate(fast,600,[[496,{erp:335}]])), [160,494]);
assert.deepEqual(times(simulate({...fast,erp:380},600,[[494,{erp:334}]])), [160,494]);
console.log("AV, ERP, PAC/PVC, mechanical channels and event priority OK");

// The intervention is processed before a queue entry due at the same time.
for (const [t, expected, from] of [
  [100, [260,1094,2762,3596], [100,934,2602,3436]],
  [160, [320,1154,2822,3656], [160,994,2662,3496]],
  [162, [160,1156,2824,3658], [0,996,2664,3498]],
]) {
  const r = simulate({},4200,[[t,{avMode:2}]]);
  assert.deepEqual(r.resets,[t]);
  assert.deepEqual(times(r),expected);
  assert.deepEqual(beats(r).map(e => e.avFrom),from);
  assert.deepEqual(r.ev.filter(e=>e.kind==="p").map(e=>e.t),
    [0,t,t+834,t+1668,t+2502,t+3336]);
  assert.deepEqual(causes(r),[t<=160 ? [0,t,"reset"] : [162,322,"erp"],[t+1668,t+1668,"av"]]);
  const original = simulate({},4200);
  r.data.forEach((xs,i) => assert.deepEqual(xs.slice(0,t/2),original.data[i].slice(0,t/2)));
  assert.equal(pathProgress(r,150).av, t<=160 ? null : 18/28);
  if (t===162) {
    // A new P immediately replaces the atrial pulse. Recover ventricular
    // elastance from P/(V-10), so changed filling cannot mask lost drive.
    const at = (frame, name, ms) => frame.data[channels.indexOf(name)][ms/2];
    assert.notEqual(at(r,"RA mmHg",162),at(original,"RA mmHg",162));
    for (const side of ["RV","LV"]) {
      const elastance = (frame, ms) =>
        at(frame, side+" mmHg", ms)/(at(frame,side+" ml",ms)-10);
      for (let ms=162;ms<=610;ms+=2)
        assert(Math.abs(elastance(r,ms)-elastance(original,ms))<1e-6);
      assert(elastance(r,280)>3*elastance(r,184));
    }
    assert(Math.max(...r.data.at(-1).slice(114,263))>300);
  }
  const history = {};
  const replay = JSON.parse(JSON.stringify(r.log));
  run(src, original.log, 0, 13000, false, history);
  const extended = run(src, replay, 0, 13000, false, history);
  assert.deepEqual(extended, run(src,r.log,0,13000));
  assert.deepEqual(run(src,replay,5500,12800,false,history),run(src,replay,5500,12800));
  assert.deepEqual(run(src,replay,0,4200,false,history),r);
  assert.deepEqual(run(src,original.log,0,4200,false,history),original);
}
assert.deepEqual(simulate({},500,[[100,{rh:2}]]).resets,[100]);
assert.deepEqual(simulate({},500,[[100,{av:350}]]).resets,[]);
assert.deepEqual(times(simulate({},500,[[162,{avMode:2,erp:162}]])),[160,322]);
console.log("Rhythm boundaries, replay, snapshot invalidation and AV path OK");

// A cancellation can straddle the snapshot itself. P at 5004 is already
// queued before the intervention; the same restart must replay on rewind.
const changed = [{t:0,c:defaults},{t:5164,c:{...defaults,avMode:2}}];
const cache = {};
run(src,changed,0,12000,false,cache);
const replay = run(src,changed,5100,9000,false,cache);
assert.deepEqual(replay,run(src,changed,5100,9000));
assert.deepEqual(replay.resets,[5164]);
assert.deepEqual(causes(replay)[0],[5004,5164,"reset"]);
assert.deepEqual(run(src,changed,0,12000,true).skipped,
  run(src,changed,0,12000).skipped);
