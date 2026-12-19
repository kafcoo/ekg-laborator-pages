import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { channels, run } from "../src/sim/engine.js";
import { inspectLead } from "../src/sim/inspect.js";
import {
  cases,
  defaults,
  dipoles,
  leads,
  phase,
  preset,
  step,
  template,
  wave,
} from "../src/sim/model.js";
import { localActivation, pathProgress } from "../src/sim/visualState.js";

const sources = JSON.parse(
  await readFile(new URL("../assets/sim/sources.json", import.meta.url)),
);
const config = (name) => ({ ...defaults, ...preset[cases.indexOf(name)] });
const frame = (c, end = 6200, src = sources) => run(src, [{ t: 0, c }], 0, end);
const ventricular = (r) =>
  r.ev.filter((e) => ["v", "vt", "pvc"].includes(e.kind));
const value = (r, lead, t) =>
  r.data[channels.indexOf(lead)][(t - r.start) / step];
const near = (a, b, label, tolerance = 1e-6) =>
  assert(Math.abs(a - b) <= tolerance, `${label}: ${a} vs ${b}`);
const localAt = (r, events, point, t) => {
  const [tag, x, y, z, , travel, septum] = point;
  return localActivation(events, r.log, t, tag, x, y, z, travel, septum, {});
};
const qrsSpan = (r, t) => {
  const above = (ms) =>
    leads.slice(0, 12).some((lead) => Math.abs(value(r, lead, ms)) > 0.03);
  let on = t;
  while (on < t + 200 && !above(on)) on += step;
  assert(on < t + 200, "First ventricular complex must cross the threshold");
  let off = on;
  while (off < t + 200 && above(off + step)) off += step;
  return off - on;
};

for (const [hr, rr, rep] of [
  [35, 1716, 349],
  [46, 1306, 304],
  [72, 834, 243],
  [122, 492, 187],
  [180, 334, 185],
]) {
  const r = frame({ ...defaults, hr });
  const beats = ventricular(r);
  assert(beats.length >= 4);
  for (const [i, beat] of beats.entries()) {
    assert.equal(beat.interval, i ? rr : null);
    assert.equal(beat.t - beat.avFrom, 160);
    assert.equal(beat.recovery, rep);
  }
  assert.equal(qrsSpan(r, beats[0].t), 84);
}
console.log(
  "HR 35/46/72/122/180: RR and recovery change; PR and QRS proxy stay fixed",
);

for (const name of [
  "Sinus",
  "RBBB",
  "LBBB",
  "Ischemia",
  "Infarct",
  "VT",
  "PVC",
]) {
  const c = config(name);
  const r = frame(c);
  const event = ventricular(r).find(
    (e) => e.kind === (name === "PVC" ? "pvc" : name === "VT" ? "vt" : "v"),
  );
  assert(event, name);
  for (const point of sources.filter((s) => s[0] >= 30)) {
    const [activation, recovery] = dipoles([point], c, event.kind);
    const arrival = event.t + activation.d;
    const rep = event.recovery + recovery.recoveryShift;
    assert.equal(localAt(r, [event], point, arrival - 0.001).config, null);
    near(localAt(r, [event], point, arrival + 0.001).age, 0.001, name);
    const state = localAt(r, [event], point, arrival + rep);
    near(state.age, state.recovery, name);
    near(
      wave(recovery, activation.d + rep, c, event.kind, 0, event.recovery),
      0.118,
      name,
    );
  }
}
// Isolate an actual source so projection and other regions cannot shift the
// measured peak. Use the same source with zero recovery delay as the baseline
// around the expected recovery, where the early recovery component has faded.
const point = sources.find((s) => s[0] === 35 && s[1] > 45 && s[2] < -18);
const leadII = channels.indexOf("II");
for (const hr of [46, 72, 180]) {
  const c = { ...defaults, hr, lesion: 1 };
  const r = frame(c, 500, [point]);
  const event = ventricular(r)[0];
  const [activation, recovery] = dipoles([point], c, "v");
  const center =
    event.t + activation.d + event.recovery + recovery.recoveryShift;
  const full = template([point], c, "v", false, 0, event.recovery);
  const withoutRecovery = template([point], c, "v", false, 0, 0);
  const nearest = step * Math.round(center / step);
  const before =
    value(r, "II", nearest - 12) -
    withoutRecovery[(nearest - 12 - event.t) / step][leadII];
  const peak =
    value(r, "II", nearest) -
    withoutRecovery[(nearest - event.t) / step][leadII];
  const after =
    value(r, "II", nearest + 12) -
    withoutRecovery[(nearest + 12 - event.t) / step][leadII];
  assert(Math.abs(peak) > Math.abs(before) && Math.abs(peak) > Math.abs(after));
  near(
    value(r, "II", nearest),
    full[(nearest - event.t) / step][leadII],
    "Isolated ECG",
  );
}
console.log(
  "ECG source and 3D local state share activation/recovery timing at all ventricular source positions",
);

const rapid = frame({
  ...defaults,
  hr: 180,
  erp: 150,
  extra: 2,
  every: 2,
  coupling: 50,
  vel: 60,
});
const [native, early] = ventricular(rapid);
assert.equal(early.interval, 168);
assert.equal(early.kind, "pvc");
const overlapPoint = sources.find(
  (s) => s[0] === 34 && s[1] === 15.05 && s[2] === 40.37,
);
const ageBeforePVC = localAt(rapid, [native, early], overlapPoint, 406);
assert(
  ageBeforePVC.age > ageBeforePVC.recovery - 43 &&
    ageBeforePVC.age < ageBeforePVC.recovery,
);
near(
  ageBeforePVC.age,
  localAt(rapid, [native], overlapPoint, 406).age,
  "Previous beat preserved",
);
// The slower PVC spread (N8) reaches this point at about 455 ms, not 430 ms.
assert(localAt(rapid, [native, early], overlapPoint, 456).age < 2);

function verifySignalSum(r, preview, include = () => true) {
  const templates = new Map(
    r.ev.map((event) => {
      const kind = event.ectopic ? "pac" : event.kind;
      const offset = ["af", "vf"].includes(kind) ? event.t % 4200 : 0;
      return [
        event,
        template(
          sources,
          r.log[event.idx].c,
          kind,
          preview,
          offset,
          event.recovery,
        ),
      ];
    }),
  );
  for (let t = r.start; t <= r.end; t += step) {
    for (const [j, lead] of leads.entries()) {
      let expected = 0;
      for (const [event, rows] of templates) {
        const row = rows[(t - event.t) / step];
        if (row && include(event, t)) expected = Math.fround(expected + row[j]);
      }
      near(value(r, lead, t), expected, `${lead} at ${t} ms`);
    }
  }
}

verifySignalSum(rapid, false);
for (const name of ["AF", "Flutter", "VT", "VF"]) {
  const c = config(name);
  const r = frame(c, 5200);
  const beats = ventricular(r);
  const intervals = beats.slice(1).map((e) => e.interval);
  if (name === "AF") {
    assert(intervals.length >= 5 && new Set(intervals).size > 4);
    assert(
      Math.max(...beats.map((e) => e.recovery)) -
        Math.min(...beats.map((e) => e.recovery)) <=
        2,
    );
    assert(beats.every((e) => pathProgress(r, e.t - 14).av === null));
  } else if (name === "Flutter") {
    assert(intervals.length > 10 && intervals.every((rr) => rr === 400));
    const atrial = r.ev.filter((e) => e.kind === "p");
    assert.equal(atrial[0].t, 0);
    assert(atrial.length > 20 && atrial.every((e, i) => e.t === i * 200));
  } else if (name === "VT") {
    assert(intervals.length > 10 && intervals.every((rr) => rr === 340));
  } else {
    assert.equal(beats.length, 0);
  }
  verifySignalSum(r, false);
  if (name === "AF" || name === "VF") {
    const kind = name.toLowerCase();
    const point = sources.find((s) => (kind === "af" ? s[0] < 30 : s[0] >= 30));
    const [, x, y, z] = point;
    const blocks = r.ev.filter((e) => e.kind === kind);
    const source = dipoles([point], c, kind)[0];
    for (const block of blocks.slice(1)) {
      for (const t of [block.t - step, block.t, block.t + step]) {
        const state = localAt(r, blocks, point, t);
        const blockStart = t < block.t ? block.t - 600 : block.t;
        near(state.age, 90 * phase(x, y, z, t) + 25, name);
        near(
          wave(source, t - blockStart, c, kind, blockStart % 4200),
          0.66 * phase(x, y, z, t),
          name,
        );
      }
    }
  }
}
verifySignalSum(run(sources, rapid.log, 1000, 1600, true), true);
console.log(
  "Rapid PVC, AF, flutter, VT and VF: additive ECG, local arrival and steady phase seams checked",
);

for (const name of ["AF", "VF"]) {
  const c = config(name);
  const kind = name.toLowerCase();
  const log = [
    { t: 0, c },
    { t: 100, c: defaults },
    { t: 200, c },
  ];
  const switched = run(sources, log, 0, 900);
  const blocks = switched.ev.filter((e) => e.kind === kind);
  assert.deepEqual(
    blocks.map((e) => e.t),
    [0, 200, 800],
  );
  assert.equal(blocks[0].until, 100, `${name} must end at the rhythm change`);
  const point = sources.find((s) => (kind === "af" ? s[0] < 30 : s[0] >= 30));
  assert.equal(localAt(switched, [blocks[0]], point, 98).config, c);
  assert.equal(localAt(switched, [blocks[0]], point, 100).config, null);
  assert.equal(localAt(switched, blocks, point, 198).config, null);
  assert.equal(localAt(switched, blocks, point, 200).config, c);
  verifySignalSum(
    switched,
    false,
    (event, t) => event !== blocks[0] || t < 100,
  );
  for (const t of [98, 100, 102, 198, 200, 202, 536, 598, 600, 602, 798, 800]) {
    for (const [k, lead] of leads.entries()) {
      const { contributions, p, q, voltage } = inspectLead(
        sources,
        switched,
        t,
        k,
      );
      near(
        contributions.reduce((sum, contribution) => sum + contribution, 0),
        voltage,
        `${name} inspector sum for ${lead} at ${t} ms`,
      );
      near(
        p - q,
        voltage,
        `${name} electrode difference for ${lead} at ${t} ms`,
      );
    }
  }
  const history = {};
  const steadyLog = [{ t: 0, c }];
  const edit = [...steadyLog, { t: 5100, c: defaults }, { t: 5200, c }];
  const steady = run(sources, steadyLog, 5050, 5500, false, history);
  const cached = run(sources, edit, 5050, 5500, false, history);
  const fresh = run(sources, edit, 5050, 5500);
  assert.deepEqual(cached.ev, fresh.ev);
  assert.deepEqual(cached.data, fresh.data);
  assert.equal(steady.ev.find((e) => e.t === 4800).until, undefined);
  assert.deepEqual(run(sources, steadyLog, 5050, 5500, false, history), steady);
}
console.log(
  "AF and VF switches: exclusive cutoff, ECG and inspector agreement, 3D state and cached replay",
);
