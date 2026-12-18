import assert from "node:assert/strict";
import {
  REENTRY_DEFAULTS,
  REENTRY_GEOMETRY,
  REENTRY_LIMITS,
  sampleReentry,
  simulateReentry,
} from "../src/sim/reentry.js";

const geometry = REENTRY_GEOMETRY;
const probe = geometry.cells[geometry.probeCellId];
const cellAt = (column, lane = probe.lane) => column * geometry.lanes + lane;
const control = simulateReentry({ protocol: "control" });
assert.deepEqual(control.metrics.returnTimesMs, []);
assert.ok(control.activationTimesMs.every((history) => history.length === 1));
assert.equal(control.activationTimesMs[probe.id][0], 0);
assert.ok(
  control.activationTimesMs[cellAt(0, 0)][0] > 0,
  "Point stimulus spreads radially",
);
assert.equal(control.metrics.collisionMs, 240);
assert.equal(
  control.events.find(({ type }) => type === "collision").column,
  30,
);
assert.ok(sampleReentry(control, 600).states.every((state) => state === 0));

const induced = simulateReentry();
assert.equal(induced.metrics.initialBlockMs, 238);
const earlyBlock = induced.events.find(
  ({ type }) => type === "refractory-block",
);
assert.equal(earlyBlock.fromColumn, 0);
assert.equal(earlyBlock.column, 1);
assert.deepEqual(
  induced.activationTimesMs[cellAt(1)],
  [8, 702, 1182, 1662, 2142],
);
assert.deepEqual(
  induced.activationTimesMs[cellAt(59)],
  [8, 238, 718, 1198, 1678, 2158],
);
assert.deepEqual(induced.metrics.returnTimesMs, [710, 1190, 1670, 2150]);
assert.deepEqual(induced.activationTimesMs[probe.id], [
  0,
  230,
  ...induced.metrics.returnTimesMs,
]);
assert.deepEqual(
  induced,
  simulateReentry(REENTRY_DEFAULTS),
  "Time history is deterministic",
);
assert.equal(induced.metrics.lapTimeMs, 480);
assert.equal(induced.metrics.wavelengthMm, 100);
assert.equal(induced.metrics.terminationMs, null);
assert.equal(sampleReentry(induced, 238).states[cellAt(1)], 2);
assert.equal(sampleReentry(induced, 238).states[cellAt(59)], 1);
assert.equal(sampleReentry(induced, 710).lastActivationMs[probe.id], 710);
assert.equal(sampleReentry(induced, 709.99).lastActivationMs[probe.id], 230);
assert.equal(sampleReentry(induced, 200).states[probe.id], 0);
assert.equal(sampleReentry(induced, -1).timeMs, 0);
assert.equal(sampleReentry(induced, Infinity).timeMs, 0);
assert.equal(sampleReentry(induced, 9000).timeMs, REENTRY_DEFAULTS.durationMs);

const cut = simulateReentry({ protocol: "terminate" });
assert.deepEqual(cut.metrics.returnTimesMs, [710]);
assert.equal(cut.metrics.firstCutHitMs, 854);
assert.equal(cut.metrics.terminationMs, 878.6);
assert.ok(cut.metrics.lastActivationMs < cut.metrics.terminationMs);
const cutCells = geometry.cells.filter(
  ({ column }) => column === geometry.blockColumn,
);
assert.ok(
  cutCells.every(({ id }) =>
    cut.activationTimesMs[id].every((timeMs) => timeMs < cut.config.blockMs),
  ),
);
assert.ok(
  cutCells.every(
    ({ id }) => sampleReentry(cut, cut.config.blockMs).states[id] === 3,
  ),
);
assert.ok(
  sampleReentry(cut, 1600).states.every((state) => state === 0 || state === 3),
);
const partialCut = simulateReentry({ protocol: "terminate", durationMs: 854 });
assert.equal(partialCut.metrics.firstCutHitMs, 854);
assert.equal(
  partialCut.metrics.terminationMs,
  null,
  "Outer fronts are still in flight",
);

const tooEarly = simulateReentry({ couplingMs: 190 });
assert.ok(
  tooEarly.events.some(
    ({ type, wave }) => type === "stimulus-blocked" && wave === "S2",
  ),
);
assert.deepEqual(tooEarly.activationTimesMs, control.activationTimesMs);
const tooLate = simulateReentry({ couplingMs: 300 });
assert.ok(
  tooLate.events.some(
    ({ type, wave }) => type === "collision" && wave === "S2",
  ),
);
assert.equal(tooLate.metrics.firstReturnMs, null);
const tooShort = simulateReentry({
  erpMs: 245,
  speedMps: 1.25,
  couplingMs: 270,
});
assert.ok(tooShort.metrics.wavelengthMm > geometry.circumferenceMm);
assert.equal(tooShort.metrics.firstReturnMs, null);
assert.ok(
  tooShort.events.some(
    ({ type, wave, column, timeMs }) =>
      type === "refractory-block" &&
      wave === "S2" &&
      column === 0 &&
      timeMs === 462,
  ),
);

const noTime = simulateReentry({ durationMs: -2, speedMps: 5 });
assert.equal(noTime.config.durationMs, REENTRY_LIMITS.durationMs.min);
assert.equal(noTime.config.speedMps, REENTRY_LIMITS.speedMps.max);
assert.equal(noTime.metrics.lastActivationMs, 0);

for (const result of [control, induced, cut, tooEarly, tooLate, tooShort]) {
  result.activationTimesMs.forEach((history, id) => {
    assert.ok(
      history.every(
        (ms, index) =>
          index === 0 ||
          ms - history[index - 1] + 1e-8 >= result.localErpMs[id],
      ),
    );
  });
}
console.log(
  "Reentry: prostorové šíření, kolize, časování S1–S2, návraty a ukončení ověřeny.",
);

// Reproduce the default sweep and check the extremes of the short coupling range.
const repeated = [];
for (let couplingMs = 90; couplingMs <= 650; couplingMs += 5) {
  const result = simulateReentry({ couplingMs });
  const blocked = result.events.some(
    (e) => e.type === "stimulus-blocked" && e.wave === "S2",
  );
  assert.equal(blocked, couplingMs < 200);
  if (result.metrics.completedLaps >= 2) repeated.push(couplingMs);
}
assert.deepEqual(
  repeated,
  Array.from({ length: 13 }, (_, i) => 200 + 5 * i),
);
console.log(
  "113 S1-S2 trials passed: repeated returns for 200–260 ms in the default circuit",
);
