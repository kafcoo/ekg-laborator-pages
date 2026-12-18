import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { channels, run, circuit } from "../src/sim/engine.js";
import { defaults, step } from "../src/sim/model.js";
import { indexCycles, cycleAt } from "../src/sim/cycle.js";

const src = JSON.parse(
  await readFile(new URL("../assets/sim/sources.json", import.meta.url)),
);
const log = (config = {}) => [{ t: 0, c: { ...defaults, ...config } }];
const baseline = run(src, log(), 0, 4000);
const rightDelay = run(src, log({ r: 0 }), 0, 4000);
const [left, right] = indexCycles(baseline);
const [delayedLeft, delayedRight] = indexCycles(rightDelay);

function verifyTransitions(frame, cycle, inlet, outlet, chamber) {
  assert.equal(cycle.status, "complete");
  const [closure, eject, endEject, fill, end] = cycle.boundaries;
  const read = (channel, t) =>
    frame.data[channels.indexOf(channel)][(t - frame.start) / step];
  for (const [valve, t, open] of [
    [inlet, closure, false],
    [outlet, eject, true],
    [outlet, endEject, false],
    [inlet, fill, true],
    [inlet, end, false],
  ]) {
    assert.equal(read(valve + " ml/s", t) > 0, open);
    assert.equal(read(valve + " ml/s", t - step) > 0, !open);
  }
  assert.equal(cycle.edv, read(chamber + " ml", closure));
  assert.equal(cycle.esv, read(chamber + " ml", endEject));
  assert(cycle.edv > cycle.esv && cycle.esv > 0);
  assert.equal(cycle.sv, cycle.edv - cycle.esv);
  assert.equal(cycle.ef, (cycle.sv / cycle.edv) * 100);
  assert(
    cycle.boundaries.every((t, i) => i === 0 || t > cycle.boundaries[i - 1]),
  );
}

verifyTransitions(baseline, cycleAt(baseline, left, 210), "MV", "AV", "LV");
verifyTransitions(baseline, cycleAt(baseline, right, 210), "TV", "PV", "RV");
verifyTransitions(
  rightDelay,
  cycleAt(rightDelay, delayedRight, 210),
  "TV",
  "PV",
  "RV",
);
// Delayed RV ejection can affect the next filling through the lung veins.
const baseTimes = cycleAt(baseline, left, 210).boundaries;
const lateTimes = cycleAt(rightDelay, delayedLeft, 210).boundaries;
assert.deepEqual(baseTimes.slice(0, 4), lateTimes.slice(0, 4));
assert(Math.abs(baseTimes[4] - lateTimes[4]) <= step);
assert(
  cycleAt(rightDelay, delayedRight, 210).boundaries[1] >
    cycleAt(baseline, right, 210).boundaries[1],
);
assert.equal(cycleAt(baseline, left, 0).status, "incomplete");

const cropped = run(src, log(), 1040, 2000);
const [croppedLeft] = indexCycles(cropped);
assert.equal(cycleAt(cropped, croppedLeft, 1112).status, "incomplete");

const trailing = run(src, log(), 0, 1110);
const [trailingLeft] = indexCycles(trailing);
assert.equal(trailingLeft.at(-1).status, "incomplete");
assert.equal(cycleAt(trailing, trailingLeft, 1090).status, "complete");

const flutter = run(src, log({ rh: 2 }), 0, 4000);
const [flutterLeft] = indexCycles(flutter);
assert.equal(cycleAt(flutter, flutterLeft, 950).status, "complete");

const vf = run(
  src,
  [...log(), { t: 1600, c: { ...defaults, rh: 4 } }],
  0,
  4000,
);
for (const row of indexCycles(vf)) {
  assert.equal(cycleAt(vf, row, 1600).status, "vf");
  assert.equal(cycleAt(vf, row, 2700).status, "vf");
  assert(
    row.every((cycle) => cycle.status !== "complete" || cycle.end <= 1600),
  );
}

console.log("Cardiac cycle checks passed");

// Validate phase order and the full volume balance over each completed beat.
for (const [cycles, valve] of [
  [left, "AV"],
  [right, "PV"],
]) {
  for (const c of cycles.filter((x) => x.status === "complete")) {
    const beat = baseline.ev.findLast(
      (e) => e.kind === "v" && e.t <= c.boundaries[1],
    );
    assert(beat && c.start > beat.t && c.start < c.boundaries[1]);
    const out = baseline.data[channels.indexOf(valve + " ml/s")];
    const integral = out
      .slice(c.boundaries[1] / step, c.boundaries[2] / step)
      .reduce((a, b) => a + (b * step) / 1000, 0);
    assert(Math.abs(integral - c.sv) < 0.0001);
  }
}
// Same 2 ms event schedule in both solvers, independent of the integration step.
const coarse = circuit(2),
  fine = circuit(1);
let atr = -1e5,
  vent = -1e5,
  maxV = 0,
  maxP = 0;
for (let t = 0; t < 30000; t += 2) {
  if (t % 834 === 0) atr = t;
  if (t % 834 === 160) vent = t;
  coarse.advance(defaults, t, atr, vent, vent);
  fine.advance(defaults, t, atr, vent, vent);
  for (let j = 0; j < 8; j++)
    maxP = Math.max(maxP, Math.abs(coarse.p[j] - fine.p[j]));
  fine.advance(defaults, t + 1, atr, vent, vent);
  for (let j = 0; j < 8; j++)
    maxV = Math.max(maxV, Math.abs(coarse.v[j] - fine.v[j]));
  for (const h of [fine, coarse])
    assert(Math.abs(h.v.reduce((a, b) => a + b, 0) - 1361) < 1e-6);
}
console.log("30 s step comparison max differences (ml, mmHg)", maxV, maxP);
assert(maxV < 2 && maxP < 3);
const dropped = run(src, log({ avMode: 2 }), 0, 4000);
assert.equal(
  cycleAt(dropped, indexCycles(dropped)[0], 1700).status,
  "irregular",
);
const post = cycleAt(dropped, indexCycles(dropped)[0], 2744);
assert.equal(post.rr, 1668);
assert.equal(post.openingPressure, dropped.data[31][post.boundaries[1] / step]);
assert.equal(left[0].rr, null);
assert.equal(left[1].rr, 834);
