import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { channels, run } from "../src/sim/engine.js";
import { cases, defaults, dipoles, preset, step } from "../src/sim/model.js";
import { checks } from "../src/sim/checks.js";
import {
  diseaseAt,
  hypertrophyAt,
  recoveryShiftAt,
} from "../src/sim/disease.js";

const sources = JSON.parse(
  await readFile(new URL("../assets/sim/sources.json", import.meta.url)),
);
const end = 6200;
const records = Object.fromEntries(
  cases.map((name, i) => [
    name,
    run(sources, [{ t: 0, c: { ...defaults, ...preset[i] } }], 0, end),
  ]),
);
assert.equal(Object.keys(records).length, preset.length);
assert.equal(checks.length, preset.length);
assert(checks.every((pair) => pair.length === 2 && pair.every(Boolean)));

const atrial = (r) => r.ev.filter((e) => e.kind === "p");
const ventricular = (r) =>
  r.ev.filter((e) => ["v", "vt", "pvc"].includes(e.kind));
const intervals = (events) => events.slice(1).map((e, i) => e.t - events[i].t);
const values = (r, lead, start, end) =>
  r.data[channels.indexOf(lead)].subarray(start / step, end / step + 1);
// Cursor exercise for these presets only. The positive maximum in this
// fixed window is not a general R-wave detector.
function checkPeakTimes(r, events, expected) {
  for (const [lead, times] of Object.entries(expected)) {
    assert.equal(events.length, times.length);
    const peaks = events.map(({ t }) => {
      const window = values(r, lead, t, t + 140);
      return t + step * window.indexOf(Math.max(...window));
    });
    peaks.forEach((time, i) => near(time, times[i], step));
    peaks.slice(1).forEach((time, i) =>
      near(time - peaks[i], times[i + 1] - times[i], step),
    );
  }
}
const value = (r, lead, t) => values(r, lead, t, t)[0];
const peak = (r, lead, start, end) => Math.max(...values(r, lead, start, end));
const trough = (r, lead, start, end) =>
  Math.min(...values(r, lead, start, end));
const firstV = (r) => ventricular(r)[0].t;
const near = (actual, expected, tolerance = 0.00055) =>
  assert(Math.abs(actual - expected) <= tolerance, `${actual} ≈ ${expected}`);
const regular = (events, interval) => {
  assert(events.length >= 4);
  assert(intervals(events).every((ms) => ms === interval));
};
// Only fixed, AV-linked runs. Complete the candidate window, including
// the right endpoint, without borrowing an earlier P's ventricular event.
const delays = (r) => {
  assert.equal(r.log.length, 1);
  const c = r.log[0].c;
  assert(!c.rh && !c.wpw && c.avMode !== 3 && !c.extra);
  const byP = new Map();
  for (const e of ventricular(r)) {
    assert(e.avFrom != null && !byP.has(e.avFrom) && e.t > e.avFrom);
    byP.set(e.avFrom, e.t - e.avFrom);
  }
  const p = atrial(r);
  assert.equal(p.filter(e => byP.has(e.t)).length, byP.size);
  const base = Math.ceil(c.av / step) * step;
  return p.filter((e,i) => {
    const increment = c.avMode === 1 && i % 4 < 3 ? (i % 4) * 42 : 0;
    return e.t + base + increment <= r.end;
  }).map(e => byP.get(e.t) ?? null);
};

// Fixed model comparison, with no attempt to detect clinical QRS boundaries.
function width(r, t = firstV(r)) {
  const leads = r.data.slice(0, 12);
  const above = (ms) => leads.some((lead) => Math.abs(lead[ms / step]) > 0.03);
  let onset = t;
  while (onset < t + 200 && !above(onset)) onset += step;
  assert(onset < t + 200, "No complex over 0.03 mV");
  let offset = onset;
  while (offset + step <= t + 200 && above(offset + step)) offset += step;
  return offset - onset;
}

function areaAxis(r) {
  const t = firstV(r);
  const sum = (lead) => values(r, lead, t, t + 180).reduce((a, b) => a + b, 0);
  return Math.round((180 / Math.PI) * Math.atan2(sum("aVF"), sum("I")));
}

// A single below-threshold sample splits the two runs, even if the
// second run is larger. Include a negative peak and a switch of lead.
const fixture = { data: channels.map(() => Array(101).fill(0)) };
fixture.data[0][0] = 0.03;
fixture.data[0][1] = -0.031;
fixture.data[11][2] = 0.04;
fixture.data[2][4] = 0.2;
fixture.data[2][5] = 0.2;
assert.equal(width(fixture,0),2);
const axisFixture = { ev: [{kind:"v",t:0}], data: channels.map(() => new Float64Array(101)) };
axisFixture.data[0][0] = -1;
axisFixture.data[5][90] = 1;
axisFixture.data[5][91] = -3;
assert.equal(areaAxis(axisFixture),135);

for (const hr of [72,150,171,172,173,180]) {
  for (const avMode of [0,1,2]) {
    const c = {...defaults, hr, avMode, av:350};
    const r = run(sources,[{t:0,c}],0,4200);
    const group = [[350],[350,392,434,null],[350,350,null]][avMode];
    assert.deepEqual(delays(r).slice(0,4),Array.from({length:4},(_,i)=>group[i%group.length]));
  }
}
for (const stop of [348,350]) {
  const r = run(sources,[{t:0,c:{...defaults,av:350}}],0,stop);
  assert.deepEqual(delays(r),stop===350 ? [350] : []);
}
const sinus = records.Sinus;
const verify = {
  Sinus(r) {
    regular(ventricular(r), 834);
    assert(delays(r).every((ms) => ms === 160));
    assert.equal(width(r), 84);
    near(peak(r, "II", 30, 100), 0.099);
    const chest = ["V1", "V2", "V3", "V4", "V5", "V6"].map((lead) =>
      peak(r, lead, 160, 260),
    );
    chest.forEach((v, i) =>
      near(v, [0.124, 0.164, 0.27, 0.677, 0.874, 0.67][i]),
    );
  },
  Brady(r) {
    regular(ventricular(r), 1306);
    assert(delays(r).every((ms) => ms === 160));
    assert.equal(ventricular(r)[0].recovery, 304);
    assert.equal(width(r), 84);
  },
  Tachy(r) {
    regular(ventricular(r), 492);
    assert(delays(r).every((ms) => ms === 160));
    assert.equal(ventricular(r)[0].recovery, 187);
    assert.equal(width(r), 84);
  },
  "AV I"(r) {
    regular(ventricular(r), 834);
    assert(delays(r).every((ms) => ms === 260));
    assert.equal(atrial(r).length, ventricular(r).length);
    near(peak(r, "II", 30, 100), 0.099);
    near(peak(r, "II", 260, 360), 1.031);
  },
  "AV II · Wenckebach"(r) {
    assert.deepEqual(delays(r), [160, 202, 244, null, 160, 202, 244, null]);
    assert.deepEqual(intervals(ventricular(r)), [876, 876, 1584, 876, 876]);
    assert.equal(peak(r, "AV ml/s", 2502, 3300), 0);
    assert(peak(r, "II", 2532, 2602) > 0.08);
  },
  "AV II · Mobitz II"(r) {
    assert.deepEqual(delays(r), [160, 160, null, 160, 160, null, 160, 160]);
    assert.deepEqual(intervals(ventricular(r)), [834, 1668, 834, 1668, 834]);
    assert.equal(peak(r, "AV ml/s", 1668, 2400), 0);
    assert(peak(r, "II", 1698, 1768) > 0.08);
  },
  "AV III"(r) {
    regular(atrial(r), 834);
    regular(ventricular(r), 1350);
    assert(ventricular(r).every(e => e.avFrom === null));
    const v = ventricular(r);
    const phase = v.map(({ t }) => t - atrial(r).findLast((p) => p.t <= t).t);
    assert.deepEqual(phase, [0, 516, 198, 714, 396]);
  },
  RBBB(r) {
    assert.equal(width(r), 136);
    assert(value(r, "V1", 170) > 0 && value(r, "V1", 210) < 0);
    near(peak(r, "V1", 256, 300), 0.249);
    near(trough(r, "I", 256, 300), -0.091);
    near(trough(r, "V6", 256, 300), -0.065);
  },
  LBBB(r) {
    assert.equal(width(r), 150);
    near(trough(r, "V1", 256, 300), -0.366);
    near(peak(r, "V6", 256, 300), 0.467);
  },
  LAFB(r) {
    assert.equal(areaAxis(r), -55);
    assert.equal(width(r), 110);
  },
  LPFB(r) {
    assert.equal(areaAxis(sinus), 68);
    assert.equal(areaAxis(r), 117);
    assert.equal(width(r), 108);
  },
  PAC(r) {
    const v = ventricular(r);
    const p = atrial(r);
    assert.deepEqual(
      p.slice(2, 5).map((e) => [e.t, !!e.ectopic]),
      [
        [1668, false],
        [2152, true],
        [2986, false],
      ],
    );
    assert.deepEqual(
      v.slice(2, 5).map((e) => [e.t, e.kind, e.interval]),
      [
        [1828, "v", 834],
        [2312, "v", 484],
        [3146, "v", 834],
      ],
    );
    assert.equal(v[3].avFrom, 2152);
    assert.equal(v[3].interval + v[4].interval, 1318);
    checkPeakTimes(r, v.slice(2, 5), {
      II: [1874, 2358, 3192],
      V5: [1878, 2362, 3196],
    });
    near(value(r, "II", 2202) - value(sinus, "II", 2202), -0.1);
    assert.equal(width(r, 2312), 86);
  },
  PVC(r) {
    const v = ventricular(r);
    assert.deepEqual(atrial(r), atrial(sinus));
    assert.deepEqual(
      v.slice(2, 5).map((e) => [e.t, e.kind, e.interval]),
      [
        [1828, "v", 834],
        [2312, "pvc", 484],
        [3496, "v", 1184],
      ],
    );
    assert.equal(v[3].avFrom, null);
    assert.equal(v[3].interval + v[4].interval, 2 * 834);
    checkPeakTimes(r, v.slice(2, 5), {
      II: [1874, 2380, 3542],
      V5: [1878, 2406, 3546],
    });
    assert.equal(width(r, 2312), 140);
    near(trough(r, "V1", 2312, 2462), -0.868);
  },
  Bigeminy(r) {
    ectopy(r, 2, [484, 1184], 644);
    const v = ventricular(r).slice(0, 4);
    assert.deepEqual(v.map(({ t }) => t), [160, 644, 1828, 2312]);
    assert.equal(v[2].t - v[0].t, 1668);
    checkPeakTimes(r, v, {
      II: [206, 712, 1874, 2380],
      V5: [210, 738, 1878, 2406],
    });
  },
  Trigeminy(r) {
    ectopy(r, 3, [834, 484, 1184], 1478);
    checkPeakTimes(r, ventricular(r).slice(0, 4), {
      II: [206, 1040, 1546, 2708],
      V5: [210, 1044, 1572, 2712],
    });
  },
  AF(r) {
    assert.equal(atrial(r).length, 0);
    assert(ventricular(r).every(e => e.avFrom === null));
    assert.deepEqual(
      intervals(ventricular(r)),
      [678, 822, 952, 798, 488, 920, 588, 462],
    );
    assert(trough(r, "II", 30, 100) < -0.01);
    assert(peak(r, "II", 30, 100) < 0);
    assert.equal(width(r), 86);
  },
  Flutter(r) {
    regular(atrial(r), 200);
    regular(ventricular(r), 400);
    assert(ventricular(r).every(e => e.t - e.avFrom === 160));
    assert(ventricular(r).every((e) => e.t % 400 === 160));
    near(peak(r, "II", 30, 100), 0.116);
    near(trough(r, "II", 30, 100), -0.040);
  },
  VT(r) {
    const v = ventricular(r);
    regular(v, 340);
    assert(v.every((e) => e.kind === "vt"));
    assert.equal(width(r), 128);
    near(trough(r, "V1", 0, 180), -1.034);
  },
  VF(r) {
    assert.equal(ventricular(r).length + atrial(r).length, 0);
    assert(r.ev.every((e) => e.kind === "vf" && e.recovery === undefined));
    regular(r.ev, 600);
    const ii = values(r, "II", 0, end);
    const largestJump = Math.max(
      ...ii.slice(1).map((sample, i) => Math.abs(sample - ii[i])),
    );
    assert(largestJump < 0.2);
    near(trough(r, "II", 0, end), -0.769);
    near(peak(r, "II", 0, end), 0.785);
    assert(peak(r, "AV ml/s", 1000, end) < 12);
    const reference = peak(sinus, "AV ml/s", 1000, end);
    assert(reference > 350 && reference < 525);
  },
  WPW(r) {
    assert(ventricular(r).every(e => e.avFrom === null));
    assert.deepEqual(ventricular(r).map(e => e.t),
      atrial(r).map(e => e.t + 96).filter(t => t <= r.end));
    assert.equal(width(r), 122);
    // Initial lead II upstroke, 18 ms after its own V event.
    near(value(r, "II", 114), 0.188);
    near(value(sinus, "II", 178), 0.337);
  },
  Ischemia(r) {
    const s = firstV(r) + 150;
    near(value(r, "II", s), -0.179);
    near(value(r, "V5", s), -0.149);
    near(value(r, "aVR", s), 0.116);
    near(value(sinus, "II", s), 0.008);
    near(value(sinus, "V5", s), 0.005);
    assert(values(r, "II", s - 30, s + 30).every((v) => v < -0.08));
    assert(values(r, "V5", s - 30, s + 30).every((v) => v < -0.06));
  },
  Infarct(r) {
    const t = firstV(r);
    near(peak(r, "V5", t, t + 100), 0.367);
    near(peak(sinus, "V5", t, t + 100), 0.874);
    near(peak(r, "V5", t + 204, t + 340), 0.14);
    near(peak(sinus, "V5", t + 204, t + 340), 0.264);
  },
  LVH(r) {
    near(peak(r, "V5", 160, 260), 1.392);
    near(trough(r, "V1", 160, 260), -0.703);
    near(trough(sinus, "V1", 160, 260), -0.378);
  },
  RVH(r) {
    near(peak(r, "V1", 160, 260), 1.027);
    near(trough(r, "V1", 160, 260), -0.055);
    assert(peak(r, "V1", 160, 260) > 5 * -trough(r, "V1", 160, 260), "R/S in V1 > 1");
    assert.equal(areaAxis(r), 97);
  },
};

function ectopy(r, period, expectedIntervals, first) {
  const v = ventricular(r);
  assert(v.length >= period * 2);
  assert.equal(v.find((e) => e.kind === "pvc").t, first);
  v.forEach((e, i) => {
    assert.equal(e.kind, (i + 1) % period === 0 ? "pvc" : "v");
    if (i > 0) assert.equal(e.interval, expectedIntervals[(i - 1) % period]);
  });
  assert.equal(width(r, first), 140);
}

assert.deepEqual(Object.keys(verify), cases);
for (const name of cases) {
  const r = records[name];
  assert(
    r.data.every((lead) => lead.every(Number.isFinite)),
    name,
  );
  try {
    verify[name](r);
  } catch (error) {
    throw new Error(`${name}: ${error.message}`, { cause: error });
  }
  console.log(`✓ ${name}`);
}
const cfg = (name) => ({ ...defaults, ...preset[cases.indexOf(name)] });
const withAv = (name, av) => run(sources, [{ t: 0, c: { ...cfg(name), av } }], 0, end);
for (const name of ["WPW", "AV III", "VT", "VF"]) {
  const short = withAv(name, 95);
  const long = withAv(name, 300);
  assert.deepEqual(short.ev, long.ev, name + " events must ignore the AV setting");
  assert.deepEqual(short.data, long.data, name + " samples must ignore the AV setting");
}
for (const name of ["Sinus", "AF", "Flutter", "AV II · Wenckebach"]) {
  const reference = records[name];
  const odd = withAv(name, 161);
  const rounded = withAv(name, 162);
  assert.equal(firstV(odd), 162, name);
  assert.deepEqual(odd.ev, rounded.ev, name);
  assert.deepEqual(odd.data, rounded.data, name);
  assert.notDeepEqual(odd.data[channels.indexOf("II")], reference.data[channels.indexOf("II")], name);
}
console.log("AV timing: fixed WPW, independent AV III/VT/VF, and 161 → 162 ms for scheduled conduction.");
const core = [35, 52, -22, -1, 0.2];
const border = [35, 29, -22, -1, 0.2];
const remote = [35, 8, 8, -1, 0.2];
const right = [34, 52, -22, -1, 0.2];
const scalar = (f, src, c) => f(...src.slice(0, 4), c);
const ischemia = cfg("Ischemia");
const infarct = cfg("Infarct");
assert.equal(scalar(diseaseAt, core, infarct), 1);
assert(
  scalar(diseaseAt, border, infarct) > 0 &&
    scalar(diseaseAt, border, infarct) < 1,
);
assert.equal(scalar(diseaseAt, remote, infarct), 0);
assert.equal(scalar(diseaseAt, right, infarct), 0);
assert(scalar(recoveryShiftAt, core, ischemia) < 0);
assert(scalar(recoveryShiftAt, border, infarct) > 0);
assert.deepEqual(
  dipoles([remote, right], infarct, "v"),
  dipoles([remote, right], defaults, "v"),
);
assert(dipoles([core], infarct, "v").every((s) => Math.hypot(...s.v) === 0));
assert(
  dipoles([border], infarct, "v")[0].d > dipoles([border], defaults, "v")[0].d,
);
assert(dipoles([core], ischemia, "v").some((s) => s.injuryCurrent));
assert(
  scalar(hypertrophyAt, core, cfg("LVH")) >
    scalar(hypertrophyAt, remote, cfg("LVH")),
);
assert(
  hypertrophyAt(34, -22, 0, 34, cfg("RVH")) >
    hypertrophyAt(34, 16, 0, 4, cfg("RVH")),
);
console.log(
  `${cases.length} preset regressions passed (2 ms grid; full model).`,
);
