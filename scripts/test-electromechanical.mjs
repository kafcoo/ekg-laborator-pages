import { matrix, mobitz, pvc } from "./circulation-cases.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { indexCycles } from "../src/sim/cycle.js";
import {
  channels, run, systolicScale, ventricularDrive,
} from "../src/sim/engine.js";
import { defaults, leftDelay, rightDelay, sinusPeriod, step } from "../src/sim/model.js";

const source = JSON.parse(
  await readFile(new URL("../assets/sim/sources.json", import.meta.url)),
);
const chambers = [
  { key: "LV", inlet: "MV", outlet: "AV", rest: 0.072, active: 2.86, delay: leftDelay, side: 1 },
  { key: "RV", inlet: "TV", outlet: "PV", rest: 0.046, active: 0.437, delay: rightDelay, side: 0 },
];
const timeline = (settings) => [{ t: 0, c: { ...defaults, ...settings } }];
const frame = (settings, end = 8200) => run(source, timeline(settings), 0, end);
const signal = (r, channel) => r.data[channels.indexOf(channel)];
const index = (r, t) => (t - r.start) / step;
const vents = (r) => r.ev.filter((e) => ["v", "pvc", "vt"].includes(e.kind));
const close = (measured, expected, tolerance, at) => assert(
  Math.abs(measured - expected) < tolerance, `${at}: ${measured} ≠ ${expected}`,
);

function verifyAtria(r) {
  const p = r.ev.filter((e) => e.kind === "p");
  const atria = [["RA", 0.105, 0.15], ["LA", 0.165, 0.16]].map(([key, rest, active]) => ({
    key, rest, active, volume: signal(r, key + " ml"), pressure: signal(r, key + " mmHg"),
  }));
  let next = 0;
  for (let t = 0; t <= r.end; t += step) {
    while (p[next]?.t <= t) next++;
    const age = t - (p[next - 1]?.t ?? -Infinity) - 50;
    const drive = age > 0 && age < 204 ? Math.sin(Math.PI * age / 204) ** 2 : 0;
    for (const { key, rest, active, volume, pressure } of atria) {
      const i = index(r, t);
      const expected = (rest + active * drive) * (volume[i] - 6);
      close(pressure[i], expected, 0.00001, `${key} ${t} ms`);
    }
  }
}

function verifyVentricle(r, c, chamber, cycles) {
  const { key, inlet, outlet, rest, active, delay, side } = chamber;
  const input = signal(r, inlet + " ml/s");
  const output = signal(r, outlet + " ml/s");
  const volume = signal(r, key + " ml");
  const pressure = signal(r, key + " mmHg");
  const pulses = vents(r).map((beat) => {
    const lag = beat.kind === "v" ? delay(c) : side === c.focus ? 0 : 68;
    return { start: beat.t + lag + 24, scale: systolicScale(beat.cycle), gain: 1 + (beat.bonus ?? 0) / 100 };
  });
  const openingTimes = new Set();
  let next = 0;
  for (let i = 0; i < volume.length; i++) {
    const t = r.start + i * step;
    while (pulses[next]?.start <= t) next++;
    const pulse = pulses[next - 1];
    const drive = pulse ? pulse.gain * ventricularDrive(t - pulse.start, pulse.scale) : 0;
    close(pressure[i], (rest + active * drive * c.force / 100) * (volume[i] - 10), 0.00008, `${key} ${t} ms`);
    assert(input[i] >= 0 && output[i] >= 0, `${key} ${t} ms`);
    if (i > 0 && output[i] > 0 && output[i - 1] === 0) {
      assert(drive > 0, `${key} ${t} ms: otevření výtokové chlopně bez aktivace`);
      openingTimes.add(t);
    }
    if (i + 1 < volume.length) {
      close(volume[i + 1] - volume[i], (input[i] - output[i]) * step / 1000, 0.00004, `${key} ${t} ms`);
    }
  }
  for (const cycle of cycles) {
    if (cycle.status !== "complete") continue;
    const [closed, opens, shuts, filling, end] = cycle.boundaries.map((t) => index(r, t));
    assert(openingTimes.has(cycle.boundaries[1]));
    assert.equal(cycle.start, cycle.boundaries[0]);
    assert.equal(cycle.end, cycle.boundaries[4]);
    assert(input[closed - 1] > 0);
    for (const [from, to, fillingOpen, ejectionOpen] of [
      [closed, opens, false, false], [opens, shuts, false, true],
      [shuts, filling, false, false], [filling, end, true, false],
    ]) {
      assert(from < to);
      for (let i = from; i < to; i++) {
        assert.equal(input[i] > 0, fillingOpen);
        assert.equal(output[i] > 0, ejectionOpen);
      }
    }
    assert.equal(input[end], 0);
    assert.equal(cycle.edv, volume[closed]);
    assert.equal(cycle.esv, volume[shuts]);
    const ejected = output.slice(opens, shuts).reduce((sum, q) => sum + q * step / 1000, 0);
    close(cycle.sv, ejected, 0.0001, `${key} ${cycle.start} ms: SV`);
  }
  assert(openingTimes.size > 0, `${key}: v okně chybí ejekce`);
  return openingTimes.size;
}

for (const [name, settings] of matrix) {
  try {
    const r = frame(settings);
    const cycles = indexCycles(r);
    verifyAtria(r);
    const openings = chambers.map((chamber, i) => verifyVentricle(r, r.log[0].c, chamber, cycles[i]));
    const complete = cycles.map((row) => row.filter((c) => c.status === "complete").length);
    console.log(`✓ ${name} · zahájené ejekce LK/PK ${openings.join("/")} · úplné cykly ${complete.join("/")}`);
  } catch (error) {
    throw new Error(name, { cause: error });
  }
}

const blocked = frame(mobitz);
const thirdP = blocked.ev.filter((beat) => beat.kind === "p")[2];
const followingV = vents(blocked).find((beat) => beat.t > thirdP.t);
assert.equal(thirdP.t, 1668);
assert.equal(followingV.t, 2662);
assert.equal(followingV.interval, 1668);
assert(!vents(blocked).some((beat) => beat.avFrom === thirdP.t));
const pIndex = index(blocked, thirdP.t);
assert(Math.max(...signal(blocked, "II").slice(pIndex, pIndex + 50)) > 0.06);
const blockedCycles = indexCycles(blocked);
for (const [j, { inlet, outlet }] of chambers.entries()) {
  const input = signal(blocked, inlet + " ml/s");
  const output = signal(blocked, outlet + " ml/s");
  const followingIndex = index(blocked, followingV.t);
  assert(output.slice(pIndex, followingIndex).every((q) => q === 0));
  const stop = input.findIndex((q, i) => i > pIndex && q === 0 && input[i - 1] > 0);
  const resume = input.findIndex((q, i) => i > stop && q > 0);
  assert(stop > pIndex && resume > stop && resume < followingIndex);
  const cycle = blockedCycles[j].findLast((c) => c.start <= thirdP.t);
  assert.equal(cycle?.status, "irregular");
  assert.equal(cycle.reason, "split");
  console.log(`✓ Nepřevedená P · ${inlet} bez průtoku ${stop * step}–${resume * step} ms`);
}

const scar = frame(pvc);
const unscarred = frame({ extra: 2 });
const normal = frame({});
const firstPVC = vents(scar).find((beat) => beat.kind === "pvc");
const pvcIndex = index(scar, firstPVC.t);
assert(signal(scar, "V5").slice(pvcIndex, pvcIndex + 60).some(
  (v, i) => Math.abs(v - signal(unscarred, "V5")[pvcIndex + i]) > 0.001,
));
assert.deepEqual(scar.data.slice(channels.indexOf("RA ml")), unscarred.data.slice(channels.indexOf("RA ml")));
const beats = vents(scar);
const ordinal = beats.indexOf(firstPVC);
assert.equal(beats[ordinal + 1].t - beats[ordinal - 1].t, 2 * sinusPeriod(defaults));
for (const [j, { key }] of chambers.entries()) {
  const cycles = indexCycles(scar)[j].filter((c) => c.status === "complete");
  const before = cycles.findLast((c) => c.boundaries[1] < firstPVC.t);
  const premature = cycles.find((c) => c.start > firstPVC.t);
  assert(premature && before && premature.sv < before.sv);
  console.log(`✓ PVC + jizva · ${key} ejekce ${premature.boundaries[1]} ms · SV ${before.sv.toFixed(2)} → ${premature.sv.toFixed(2)} ml`);
}

// Shorter coupling preempts a still-active contraction only at the
// scheduled mechanical onset, separately for RV and LV.
const early = frame({ ...pvc, coupling: 35 });
const earlyPVC = vents(early).find((beat) => beat.kind === "pvc");
for (const { key, side } of chambers) {
  const before = signal(normal, key + " mmHg");
  const withPVC = signal(early, key + " mmHg");
  const onset = index(early, earlyPVC.t + (side === defaults.focus ? 24 : 92));
  const normalVolume = signal(normal, key + " ml");
  const earlyVolume = signal(early, key + " ml");
  const changeInElastance = (i) =>
    withPVC[i] / (earlyVolume[i] - 10) - before[i] / (normalVolume[i] - 10);
  // Pressure can already differ through flow from the opposite chamber.
  for (let i = 0; i < onset; i++) close(changeInElastance(i), 0, 0.000001, key);
  assert(Math.abs(changeInElastance(onset)) > 0.01, key);
}
const tv = signal(early, "TV ml/s");
const pv = signal(early, "PV ml/s");
const bothOpen = index(early, 2144);
assert(tv[bothOpen - 1] === 0 && pv[bothOpen - 1] > 0);
assert(tv[bothOpen] > 0 && pv[bothOpen] > 0);
assert(tv[bothOpen + 1] > 0 && pv[bothOpen + 1] === 0);
const rv = indexCycles(early)[1];
const beforeOverlap = rv.findLast(c => c.start <= 2142);
assert.equal(beforeOverlap?.status, "irregular");
assert.equal(rv.findLast(c => c.start <= 2144), beforeOverlap, "One continuous pulmonary outflow");
assert.equal(beforeOverlap.reason, "overlap");
assert.equal(rv.length, pv.filter((v, i) => v > 0 && !(pv[i-1] > 0)).length);
assert.equal(rv.findLast((c) => c.start <= 2730)?.status, "irregular");
console.log("✓ PVC 35 % · při ukončování první ejekce jsou obě pravé chlopně 2 ms otevřené");

for (const hr of [35, 72, 180]) {
  const log = timeline({ hr });
  const cache = {};
  const r = run(source, log, 0, 30000, false, cache);
  const cropped = run(source, log, 24000, r.end, false, cache);
  assert.deepEqual(cropped.data, r.data.map((row) => row.slice(index(r, cropped.start))));
  const period = sinusPeriod(log[0].c);
  const ventricular = vents(r);
  assert(ventricular.slice(1).every((beat, i) => beat.t - ventricular[i].t === period));
  for (const [j, cycles] of indexCycles(r).entries()) {
    const { key } = chambers[j];
    const complete = cycles.filter((c) => c.status === "complete");
    const initial = complete[0], late = complete.at(-1), preceding = complete.at(-2);
    assert(initial.start < 250 && late.start > 25000);
    close(late.sv, preceding.sv, 0.1, `${key} ${hr}/min: SV na konci okna`);
    if (hr === 35) assert(late.sv > initial.sv + 20);
    if (hr === 72) close(late.sv, initial.sv, 0.1, `${key} ${hr}/min: SV od startu`);
    if (hr === 180) assert(late.sv < initial.sv - 20);
    console.log(`✓ ${hr}/min · ${key} první → poslední úplný cyklus · EDV ${initial.edv.toFixed(2)} → ${late.edv.toFixed(2)} ml · SV ${initial.sv.toFixed(2)} → ${late.sv.toFixed(2)} ml · vrchol ${initial.peak.toFixed(2)} → ${late.peak.toFixed(2)} ml/s`);
  }
}
