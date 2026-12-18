import { matrix as circulationCases } from "./circulation-cases.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { channels, run } from "../src/sim/engine.js";
import {
  check, conflict, conflictReason, defaults, limits, sinusPeriod, step, timingCautions,
} from "../src/sim/model.js";
import { validate } from "../src/sim/library.js";

const sources = JSON.parse(
  await readFile(new URL("../assets/sim/sources.json", import.meta.url)),
);
const end = 8200;
const config = (settings) => ({ ...defaults, ...settings });
const eventLog = (settings) => [{ t: 0, c: config(settings) }];
const save = (log) => ({ version: 1, time: log.at(-1).t, max: end, logs: [log] });
const family = new Set(["p", "v", "vt", "pvc", "af", "vf"]);
const ventricular = (e) => ["v", "vt", "pvc"].includes(e.kind);
const signal = (r, channel) => r.data[channels.indexOf(channel)];
const rr = (events) => events.slice(1).map((e, i) => e.t - events[i].t);
const volumes = ["RA ml", "LA ml", "RV ml", "LV ml"];
const flows = ["TV ml/s", "MV ml/s", "PV ml/s", "AV ml/s"];
const initialTotal = 1361;

function verifyFrame(r) {
  const count = (r.end - r.start) / step + 1;
  assert.equal(r.data.length, channels.length);
  for (const [i, row] of r.data.entries()) {
    assert.equal(row.length, count, channels[i]);
    assert(row.every(Number.isFinite), channels[i]);
  }
  for (const key of volumes) assert(signal(r, key).every((v) => v > 0), key);
  for (const key of flows) assert(signal(r, key).every((v) => v >= 0), key);
  assert(Math.abs(r.total - initialTotal) < 1e-8, `total volume ${r.total}`);

  for (const [chamber, inlet, outlet] of [[2, 0, 2], [3, 1, 3]]) {
    const v = signal(r, volumes[chamber]);
    const qIn = signal(r, flows[inlet]);
    const qOut = signal(r, flows[outlet]);
    for (let i = 0; i + 1 < count; i++) {
      const expected = step * (qIn[i] - qOut[i]) / 1000;
      assert(Math.abs(v[i + 1] - v[i] - expected) < 0.00004, volumes[chamber]);
    }
  }

  const seen = new Set();
  for (const [i, e] of r.ev.entries()) {
    assert(e.t >= r.start - 720 && e.t <= r.end && e.t % step === 0);
    assert(e.t >= (r.ev[i - 1]?.t ?? 0));
    assert(family.has(e.kind));
    assert(e.idx >= 0 && e.idx < r.log.length && r.log[e.idx].t <= e.t);
    const key = e.kind + "/" + e.t;
    assert(!seen.has(key), key);
    seen.add(key);
    if (!ventricular(e)) continue;
    assert(Number.isFinite(e.recovery) && e.recovery > 0);
    if (e.interval !== null) assert(e.interval >= r.log[e.idx].c.erp);
    if (e.avFrom == null) continue;
    assert.equal(e.kind, "v");
    assert(e.avFrom < e.t && e.avFrom % step === 0);
    if (e.avFrom >= r.start - 720) assert(seen.has("p/" + e.avFrom));
  }
}

function sameActivation(a, b) {
  assert.deepEqual(a.ev.map(({ t, kind }) => [t, kind]), b.ev.map(({ t, kind }) => [t, kind]));
}

function changedLead(a, b, channel) {
  assert(signal(a, channel).some((value, i) => Math.abs(value - signal(b, channel)[i]) > 1e-3), channel);
}

const combinationCases = [
  ["RBBB + Mobitz II", { r: 0, avMode: 2 }, (r) => {
    const p = r.ev.filter((e) => e.kind === "p");
    const v = r.ev.filter(ventricular);
    assert.deepEqual(v.map((e) => e.avFrom), p.filter((e, i) => i % 3 !== 2 && e.t + 160 <= r.end).map((e) => e.t));
    assert(v.every((e) => e.t - e.avFrom === 160));
    const dropped = p[2].t / step;
    assert(Math.max(...signal(r, "II").slice(dropped + 15, dropped + 50)) > 0.06);
    assert(signal(r, "AV ml/s").slice(dropped, dropped + 300).every((q) => q === 0));
    changedLead(r, run(sources, eventLog({ avMode: 2 }), 0, r.end), "V1");
  }],
  ["LBBB + ischemie", { l: 0, lesion: 1 }, (r) => {
    const isolated = run(sources, eventLog({ l: 0 }), 0, r.end);
    sameActivation(r, isolated);
    changedLead(r, isolated, "II");
    changedLead(r, run(sources, eventLog({ lesion: 1 }), 0, r.end), "V6");
  }],
  ["LVH + LAFB", { mass: 160, fasc: 1 }, (r) => {
    const isolated = run(sources, eventLog({ fasc: 1 }), 0, r.end);
    sameActivation(r, isolated);
    changedLead(r, isolated, "V5");
    changedLead(r, run(sources, eventLog({ mass: 160 }), 0, r.end), "aVF");
  }],
  ["AF + RBBB", { rh: 1, r: 0 }, (r) => {
    const v = r.ev.filter(ventricular);
    assert(v.length >= 5 && new Set(rr(v)).size > 2);
    assert(r.ev.every((e) => e.kind === "v" || e.kind === "af"));
    assert(v.every((e) => e.avFrom === null));
    const isolated = run(sources, eventLog({ rh: 1 }), 0, r.end);
    sameActivation(r, isolated);
    changedLead(r, isolated, "V1");
  }],
  ["PVC + jizva", { extra: 2, lesion: 2 }, (r) => {
    const isolated = run(sources, eventLog({ extra: 2 }), 0, r.end);
    sameActivation(r, isolated);
    const first = r.ev.find((e) => e.kind === "pvc");
    assert(first);
    const t = first.t / step;
    assert(signal(r, "V5").slice(t, t + 60).some(
      (v, i) => Math.abs(v - signal(isolated, "V5")[t + i]) > 1e-3,
    ));
    const v = r.ev.filter(ventricular);
    const k = v.indexOf(first);
    assert.equal(v[k + 1].t - v[k - 1].t, 2 * sinusPeriod(defaults));
  }],
  ["Brady + PAC", { hr: 46, extra: 1 }, (r) => {
    const p = r.ev.filter((e) => e.kind === "p");
    const ectopic = p.find((e) => e.ectopic);
    assert(ectopic);
    const k = p.indexOf(ectopic);
    const period = sinusPeriod(config({ hr: 46 }));
    assert(ectopic.t - p[k - 1].t < period);
    assert.equal(p[k + 1].t - ectopic.t, period);
    assert(r.ev.some((e) => e.avFrom === ectopic.t && e.t === ectopic.t + 160));
  }],
  ["Tachy + dlouhá ERP", { hr: 180, erp: 380 }, (r) => {
    const period = sinusPeriod(config({ hr: 180 }));
    assert(rr(r.ev.filter(ventricular)).every((interval) => interval === 2 * period));
    assert(rr(r.ev.filter((e) => e.kind === "p")).every((interval) => interval === period));
    assert.deepEqual(timingCautions(r.log[0].c), ["rateErp"]);
  }],
];

const timingCases = [
  ["nejkratší PVC v ERP", { extra: 2, every: 2, coupling: 35, hr: 180, erp: 150 }, (r) => {
    assert(r.ev.every((e) => e.kind !== "pvc"));
    assert.deepEqual(timingCautions(r.log[0].c), ["pvcErp"]);
  }],
  ["dlouhé AV s rychlým sinem", { hr: 180, av: 350, erp: 150 }, (r) => {
    assert(r.ev.filter(ventricular).every((e) => e.t - e.avFrom === 350));
  }],
  ["VT s vysokou ERP", { rh: 3, erp: 380 }, (r) => {
    assert(rr(r.ev.filter(ventricular)).every((x) => x === 680));
    assert.deepEqual(timingCautions(r.log[0].c), ["rateErp"]);
  }],
];

const low = Object.fromEntries(
  Object.entries(limits).filter(([key]) => !["r", "l"].includes(key)).map(([key, range]) => [key, range[0]]),
);
const mixed = {
  hr: 35, av: 350, l: 0, vel: 140, erp: 380,
  extra: 2, every: 2, coupling: 85, focus: 1, lesion: 2,
  mass: 200, rmass: 200, force: 150, pulmonaryZ: 30, pesp: 20,
  res: 165, compliance: 60, sigma: 160, swap: 3,
};
const matrix = [...combinationCases, ...timingCases,
  ["minimum průběžných parametrů + RBBB", { ...low, r: 0 }],
  ["brady, LBBB a PVC s jizvou na mezích", mixed],
  ["vysoká frekvence, nízký odpor a vysoká poddajnost", { hr: 180, erp: 150, res: 55, compliance: 160 }],
  ["projekce B + RBBB a Mobitz II", { projection: 1, r: 0, avMode: 2 }],
  ["projekce C + LBBB a ischemie", { projection: 2, l: 0, lesion: 1 }],
];

assert.deepEqual(matrix.map(([name, c]) => [name, c]), circulationCases, "S3/S4 cases diverged");
for (const [name, settings, verify] of matrix) {
  const log = eventLog(settings);
  assert(check(log[0].c) && !conflict(log[0].c) && validate(save(log)), name);
  try {
    const frame = run(sources, log, 0, end);
    verifyFrame(frame);
    verify?.(frame);
    const repeated = run(sources, log, 0, end);
    assert.deepEqual(repeated.ev, frame.ev);
    assert.deepEqual(repeated.data, frame.data);
    console.log(`✓ ${name} (V: ${frame.ev.filter(ventricular).length})`);
  } catch (error) {
    throw new Error(name, { cause: error });
  }
}

for (const [reason, settings] of [
  ["bundles", { r: 0, l: 0 }],
  ["rhythmEctopy", { rh: 1, extra: 2 }],
  ["wpwAv", { wpw: 1, avMode: 1 }],
  ["rhythmAv", { rh: 2, avMode: 2 }],
  ["leftFascicle", { l: 0, fasc: 1 }],
  ["rhythmWpw", { rh: 3, wpw: 1 }],
]) {
  const log = eventLog(settings);
  assert(check(log[0].c));
  assert.equal(conflictReason(log[0].c), reason);
  assert(conflict(log[0].c) && !validate(save(log)), reason);
}
for (const [key, [min, max]] of Object.entries(limits)) {
  for (const value of [min - 1, max + 1]) {
    const log = eventLog({ [key]: value });
    assert(!check(log[0].c) && !validate(save(log)), key);
  }
}

const transitions = [
  ...eventLog({ rh: 1, r: 0 }),
  { t: 5240, c: config({ hr: 46, extra: 1 }) },
  { t: 8020, c: config({ l: 0, lesion: 1 }) },
  { t: 11000, c: config({ extra: 2, lesion: 2 }) },
];
const history = {};
const from = 10400;
const through = 13600;
run(sources, transitions, 0, through, false, history);
const edited = [...transitions.slice(0, -1), { t: 11000, c: config({ r: 0, avMode: 2 }) }];
const cached = run(sources, edited, from, through, false, history);
const uncached = run(sources, edited, from, through);
verifyFrame(cached);
assert.deepEqual(cached.ev, uncached.ev);
assert.deepEqual(cached.data, uncached.data);
console.log(`${matrix.length} kombinací, 6 odmítnutých konfliktů, ${Object.keys(limits).length * 2} hodnot mimo rozsah, shoda po změně historie.`);
