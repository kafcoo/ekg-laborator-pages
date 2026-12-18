import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { run } from "../src/sim/engine.js";
import {
  preset,
  defaults,
  check,
  conflict,
  project,
  delay,
} from "../src/sim/model.js";
import { validate } from "../src/sim/library.js";
const read = (n) => readFile(new URL("../assets/sim/" + n, import.meta.url));
const src = JSON.parse(await read("sources.json"));
for (const [k, [n, m]] of Object.entries(JSON.parse(await read("mesh.json")))) {
  const b = await read(k + ".bin");
  assert.equal(b.length, (n + m) * 12);
  assert(
    new Uint32Array(b.buffer, b.byteOffset + n * 12, m * 3).every((i) => i < n),
  );
  if (+k > 20) {
    const d = await read(k + ".times");
    assert.equal(d.length, n * 8);
    assert(
      new Float32Array(d.buffer, d.byteOffset, n * 2).every(
        (t) => t >= 0 && t <= 1,
      ),
    );
  }
}
const log = (c) => [{ t: 0, c: { ...defaults, ...c } }];
const beat = (c) => run(src, log(c), 0, 6000);
const base = beat({}),
  block = beat({ r: 0 });
for (const p of preset) {
  const c = { ...defaults, ...p };
  assert(check(c) && !conflict(c));
  const r = beat(c);
  assert(Math.abs(r.total - 1361) < 1e-6);
  for (const a of r.data) assert(a.every(Number.isFinite));
  for (const a of r.data.slice(23, 27)) assert(a.every((v) => v > 0));
  for (let i = 0; i < r.data[0].length; i++) {
    const [I, II, III, a, b, f] = r.data.map((d) => d[i]);
    assert(Math.abs(I + III - II) < 1e-5 && Math.abs(a + b + f) < 1e-5);
  }
}
const delta = (a) => project(a),
  p = defaults.pos.map((_, i) => i);
assert.deepEqual(delta(p), delta(p.map((x) => x + 5)));
const value = (r, k, t) => r.data[k][t / 2];
assert(value(base, 6, 180) > 0 && value(base, 6, 210) < 0);
assert(
  value(block, 6, 170) > 0 &&
    value(block, 6, 210) < 0 &&
    value(block, 6, 270) > 0.15,
);
for (const k of [0, 11])
  assert(value(block, k, 270) < -0.04 && Math.abs(value(base, k, 270)) < 0.02);
for (const s of src.filter((s) => s[0] === 34)) {
  const when = (r) =>
    delay(...s.slice(0, 4), { ...defaults, r }, "v", ...s.slice(5));
  assert(when(0) > when(100));
}
const mob = beat({ avMode: 2 });
assert(mob.ev.some((e) => e.t === 1668 && e.kind === "p"));
assert(!mob.ev.some((e) => e.kind === "v" && e.t > 1668 && e.t < 2400));
assert(mob.data[36].slice(834, 1200).every((q) => q === 0));
const pos = structuredClone(defaults.pos);
pos[4] = [18, -5, 92];
const moved = beat({ pos });
assert.notDeepEqual(base.data[6], moved.data[6]);
for (let i = 0; i < base.data.length; i++)
  if (i !== 6) assert.deepEqual(base.data[i], moved.data[i]);
const logB = [...log({}), { t: 1200, c: { ...defaults, r: 0 } }];
const branch = run(src, logB, 0, 6000);
for (const [i, d] of base.data.entries())
  assert.deepEqual(d.slice(0, 600), branch.data[i].slice(0, 600));
assert.notDeepEqual(branch.data[6], base.data[6]);
const saved = { version: 1, max: 6000, time: 1200, logs: [log({}), logB] };
assert(validate(saved) && !validate({ ...saved, time: -2 }));
assert.equal(validate({ ...saved, logs: [[null]] }), false);
assert(conflict({ ...defaults, r: 0, l: 0 }));
const replay = run(src, JSON.parse(JSON.stringify(logB)), 2000, 6000);
for (const [i, d] of branch.data.entries())
  assert.deepEqual(replay.data[i], d.slice(1000));
for (const preview of [true, false]) {
  const t = performance.now();
  const past = run(src, logB, 295000, 305000, preview);
  assert(Math.abs(past.total - 1361) < 1e-5);
  console.log("5 min replay (ms)", {
    preview,
    time: Math.round(performance.now() - t),
  });
}
console.log(
  src.length,
  "sources;",
  preset.length,
  "presets; geometry, identities, activation, RBBB, AV II, volume, V1 isolation and replay passed",
);
for (const every of [2, 3]) {
  const events = beat({ extra: 2, every }).ev.filter((e) => e.kind !== "p");
  assert(events.length > 6);
  events.forEach((e, i) =>
    assert.equal(e.kind, (i + 1) % every === 0 ? "pvc" : "v"),
  );
}
const premature = (r) => r.ev.filter((e) => e.ectopic || e.kind === "pvc");
const normalV = (r) => r.ev.filter((e) => e.kind === "v").map((e) => e.t);
const blockedPAC = beat({ hr: 120, extra: 1, every: 2, coupling: 35 });
assert.deepEqual(
  blockedPAC.ev.slice(0, 4).map((e) => [e.t, e.kind, !!e.ectopic]),
  [
    [0, "p", false],
    [160, "v", false],
    [176, "p", true],
    [676, "p", false],
  ],
);
assert(!normalV(blockedPAC).includes(336));
const rejectedPVC = beat({ hr: 120, extra: 2, every: 2, coupling: 35 });
assert.equal(premature(rejectedPVC).length, 0);
assert.deepEqual(normalV(rejectedPVC), normalV(beat({ hr: 120 })));
const latePVC = beat({ extra: 2, every: 2, av: 350, coupling: 85 });
assert.equal(premature(latePVC)[0].t, 1060);
assert(latePVC.ev.some((e) => e.kind === "p" && e.t === 834));
assert.deepEqual(normalV(latePVC).slice(0, 3), [350, 2018, 3686]);
for (const avMode of [1, 2, 3]) {
  const pac = beat({ extra: 1, avMode });
  const pvc = beat({ extra: 2, avMode });
  const reference = beat({ avMode });
  assert(premature(pac).length > 0 && premature(pvc).length > 0);
  assert.deepEqual(
    pvc.ev.filter((e) => e.kind === "p"),
    reference.ev.filter((e) => e.kind === "p"),
  );
  for (const r of [pac, pvc]) {
    const vs = r.ev.filter((e) => ["v", "pvc"].includes(e.kind));
    vs.slice(1).forEach((e, i) => {
      assert.equal(e.interval, e.t - vs[i].t);
      assert(e.interval >= defaults.erp);
    });
  }
  if (avMode === 3) {
    assert.deepEqual(normalV(pac), normalV(reference));
    assert.deepEqual(normalV(pvc), normalV(reference));
  }
}
for (const rh of [1, 4]) {
  const full = beat({ rh }),
    slice = run(src, log({ rh }), 2000, 6000);
  assert.deepEqual(full.data[1].slice(1000), slice.data[1]);
}
// Fixed threshold for the two model traces. This is not a clinical QRS detector.
function duration(record) {
  const times = Array.from({ length: 94 }, (_, i) => 160 + i * 2).filter((t) =>
    record.data.slice(0, 12).some((d) => Math.abs(d[t / 2]) > 0.03),
  );
  // Stop before a later T wave crosses the threshold again.
  const gap = times.findIndex((t, i) => i > 0 && t - times[i - 1] > 2);
  assert.equal(times[0], 166);
  return times[gap < 0 ? times.length - 1 : gap - 1] - times[0];
}
assert.equal(duration(base), 84);
assert.equal(duration(block), 136);
assert(value(base, 1, 50) > 0 && value(base, 3, 50) < 0);
assert.deepEqual(
  base.ev.slice(0, 2).map((e) => [e.t, e.kind]),
  [
    [0, "p"],
    [160, "v"],
  ],
);
assert.deepEqual(
  mob.ev
    .filter((e) => e.kind === "v")
    .slice(0, 3)
    .map((e) => e.t),
  [160, 994, 2662],
);
console.log(
  "First QRS width by 0.03 mV threshold:",
  duration(base),
  duration(block),
);
const history = {};
for (const changes of [
  [...log({ rh: 1 })],
  [...log({ rh: 1 }), { t: 5400, c: { ...defaults, hr: 86 } }],
  logB,
  log({ extra: 1 }),
  log({ extra: 2, every: 2 }),
  [...log({ extra: 1 }), { t: 11302, c: { ...defaults, extra: 2 } }],
]) {
  run(src, changes, 0, 16000, true, history);
  const restored = run(src, changes, 12340, 18200, false, history);
  const ref = run(src, changes, 12340, 18200);
  assert.deepEqual(restored.data, ref.data);
  assert.deepEqual(restored.ev, ref.ev);
}
console.log("Checkpoint replay and invalidation passed");
// These checks apply to our default teaching example, not to every ECG.
const peak = (lead, from, to) =>
  Math.max(...base.data[lead].slice(from / 2, to / 2));
const chest = [6, 7, 8, 9, 10, 11].map((k) => peak(k, 160, 262));
for (let k = 1; k < 5; k++) assert(chest[k] > chest[k - 1]);
assert(chest[5] < chest[4]);
assert(Math.abs(Math.min(...base.data[8].slice(80, 131))) > chest[2]);
assert(Math.abs(Math.min(...base.data[9].slice(80, 131))) < chest[3]);
assert(peak(1, 370, 610) > 0.2 && peak(1, 370, 610) < peak(1, 160, 262));
assert(Math.min(...base.data[1].slice(110, 135)) < -0.2);
assert(Math.min(...block.data[6].slice(185, 300)) < -0.07);
console.log(
  "Sinus R peaks V1–V6 (mV)",
  chest.map((n) => n.toFixed(2)),
);

import { inspectLead } from "../src/sim/inspect.js";
for (const r of [
  base,
  block,
  branch,
  moved,
  beat({ swap: 1 }),
  beat({ swap: 3 }),
  beat({ rh: 1 }),
  beat({ rh: 4 }),
]) {
  for (const time of [50, 208, 270, 500, 1640, 2212]) {
    for (let k = 0; k < 20; k++) {
      const s = inspectLead(src, r, time, k);
      assert(Math.abs(s.p - s.q - s.voltage) < 1e-5);
      assert(
        Math.abs(s.contributions.reduce((x, y) => x + y, 0) - s.voltage) < 1e-5,
      );
    }
  }
}
console.log("960 cursor decompositions agree with rendered leads");

// Same current ventricular rate, different history. Use the same onsets after 5 s.
const rateStep = [...log({ hr: 60 }), { t: 5000, c: { ...defaults, hr: 120 } }];
const memory = {};
const fast = run(src, log({ hr: 120 }), 0, 17000);
const accelerating = run(src, rateStep, 0, 17000, false, memory);
const ventricular = (r) => r.ev.filter((e) => e.kind === "v");
const after = ventricular(accelerating).filter((e) => e.t >= 5160);
assert.equal(after[0].interval, 1000);
assert.equal(after[1].interval, 500);
assert(after[0].recovery > after.at(-1).recovery);
assert(after.at(-1).recovery > ventricular(fast).at(-1).recovery);
assert.equal(ventricular(mob)[2].interval, 1668);
assert(ventricular(mob)[2].cycle > ventricular(mob)[1].cycle);
assert(beat({ rh: 4 }).ev.every((e) => e.recovery === undefined));
const resumed = run(src, rateStep, 15100, 17000, false, memory);
assert.deepEqual(
  resumed.data,
  accelerating.data.map((row) => row.slice(7550)),
);
for (const event of after) {
  const t = event.t + 2 * Math.round(event.recovery / 2) + 40;
  if (t > 17000) continue;
  const s = inspectLead(src, accelerating, t, 1);
  assert(Math.abs(s.p - s.q - s.voltage) < 1e-5);
}
console.log(
  "Rate memory, AV drop, VF, template reuse and checkpoint passed",
  after.at(-1).recovery,
);
