// Runs without access to the raw database. For full reproduction use scripts/ptb.mjs.
import { strict as assert } from "node:assert";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { groups, sourceHash } from "../src/sim/ptbData.js";
import { leads } from "../src/sim/model.js";
const hash = createHash("sha256");
for (const file of [
  "src/sim/model.js",
  "src/sim/engine.js",
  "assets/sim/sources.json",
  "scripts/ptb.mjs",
  "scripts/select-ptb.py",
  "scripts/select-holdout.py",
  "src/sim/fieldB.js",
  "src/sim/fieldC.js",
  "src/sim/disease.js",
  "scripts/select-fresh.py",
])
  hash.update(readFileSync(new URL("../" + file, import.meta.url)));
assert.equal(
  hash.digest("hex"),
  sourceHash,
  "PTB-XL snapshot needs regeneration",
);
assert.equal(groups.length, 54);
assert.equal(
  new Set(
    groups.filter((g) => !g.projection && !g.center).flatMap((g) => g.ids),
  ).size,
  152,
);
const lines = [
  "sample,field,group,alignment,lead,records,beats,median_rr_ms,observed_peak_to_peak_mV,model_peak_to_peak_mV,median_absolute_error_mV,median_pearson_r",
];
groups.forEach((g, i) => {
  assert.equal(g.center, i % 6 >= 3);
  assert.equal(g.code, ["NORM", "CRBBB", "CLBBB"][i % 3]);
  assert.equal(g.sample, Math.floor(i / 18));
  assert.equal(g.holdout, g.sample !== 0);
  assert.equal(g.projection, Math.floor(i / 6) % 3);
  assert.equal(g.ids.length, [24, 12, g.code === "CRBBB" ? 4 : 20][g.sample]);
  const ref = groups[g.sample * 18 + (i % 3)];
  assert.deepEqual(g.ids, ref.ids);
  assert.equal(g.beats, ref.beats);
  if (g.sample === 0) assert.equal(g.beats, [280, 263, 269][i % 3]);
  if (g.sample === 1) assert.equal(g.beats, [129, 129, 128][i % 3]);
  if (g.sample === 2) assert(g.beats >= 4 * g.ids.length);
  assert.equal(g.byLead.length, 12);
  g.byLead.forEach((v, k) => {
    for (const curve of [v.model, v.observed, v.low, v.high]) {
      assert.equal(curve.length, 141);
      assert(curve.every(Number.isInteger));
    }
    assert(
      v.low.every((x, j) => x <= v.observed[j] && v.observed[j] <= v.high[j]),
    );
    assert(
      Number.isInteger(v.r) &&
        Math.abs(v.r) <= 1000 &&
        v.mae >= 0 &&
        v.measuredAmp > 0 &&
        v.modelAmp > 0,
    );
    lines.push(
      [
        ["development", "holdout", "fresh"][g.sample],
        "ABC"[g.projection],
        g.code,
        g.center ? "centroid" : "maximum",
        leads[k],
        g.ids.length,
        g.beats,
        g.rr,
        v.measuredAmp / 1000,
        v.modelAmp / 1000,
        v.mae / 1000,
        v.r / 1000,
      ].join(","),
    );
  });
});
assert.deepEqual([groups[2].byLead[7].r, groups[5].byLead[7].r], [150, 829]);
if (process.argv[2]) writeFileSync(process.argv[2], lines.join("\n") + "\n");
console.log(
  "PTB-XL: 152 records, three fields, three samples, 2 alignments × 3 groups × 12 leads passed",
);
