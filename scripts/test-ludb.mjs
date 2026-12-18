import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { records } from "../src/sim/ludbData.js";
import { cohortStats, curveError } from "../src/sim/cohort.js";
import { defaults } from "../src/sim/model.js";
import { run } from "../src/sim/engine.js";
const src = JSON.parse(
  readFileSync(new URL("../assets/sim/sources.json", import.meta.url)),
);
assert.equal(records.length, 15);
assert.equal(
  records.reduce((n, r) => n + r.n, 0),
  115,
);
assert.deepEqual(cohortStats(records.slice(0, 10)), {
  before: 59,
  after: 10,
  worse: 0,
});
assert.deepEqual(cohortStats(records.slice(10)), {
  before: 34,
  after: 28,
  worse: 2,
});
const median = (arr) =>
  arr.slice().sort((a, b) => a - b)[Math.floor(arr.length / 2)];
for (const row of records) {
  assert(Math.abs(row.rr2 - row.rr) <= 1);
  const sim = run(
    src,
    [{ t: 0, c: { ...defaults, hr: 60000 / row.rr2 } }],
    0,
    6000,
  );
  const start = sim.ev.filter((e) => e.kind === "v")[2].t / 2;
  const ii = sim.data[1];
  const r =
    start +
    ii
      .slice(start, start + 56)
      .indexOf(Math.max(...ii.slice(start, start + 56)));
  const t = ii.slice(r + 70, r + 181);
  assert.equal(2 * (70 + t.indexOf(Math.max(...t))), row.modelRT);
  for (const [k, signal] of sim.data.slice(0, 12).entries()) {
    const base = median(Array.from(signal.slice(r - 38, r - 25)));
    const expected = Array.from(
      signal.slice(r - 125, r + 221),
      (v) => Math.round((v - base) * 1000) || 0,
    );
    assert.deepEqual(
      row.model[k],
      expected,
      "Stale model in LUDB record " + row.id + ", lead " + k,
    );
    for (const mode of ["model", "old", "observed"]) {
      assert.equal(row[mode][k].length, 346);
      assert(row[mode][k].every(Number.isInteger));
      assert(Number.isFinite(curveError(row, k, mode)));
    }
  }
}
for (const mode of ["old", "model"]) {
  const rmse = records
    .slice(10)
    .map((row) =>
      Math.sqrt(
        row.observed.reduce(
          (sum, _, k) => sum + curveError(row, k, mode) ** 2,
          0,
        ) / 12,
      ),
    );
  console.log(
    "Control median RMSE (mV), 12 leads",
    mode,
    median(rmse).toFixed(4),
  );
}
console.log("15 LUDB records, 115 beats, 180 model waveforms matched");
