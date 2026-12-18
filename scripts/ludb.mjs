// LUDB 1.0.1 (Kalyakulina et al., PhysioNet, ODC-By 1.0). Run with extracted directory.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import assert from "node:assert/strict";
import { run } from "../src/sim/engine.js";
import { defaults, leads } from "../src/sim/model.js";
const root = process.argv[2];
if (!root)
  throw Error("node scripts/ludb.mjs /path/to/extracted-ludb [output.js]");
const src = JSON.parse(
  readFileSync(new URL("../assets/sim/sources.json", import.meta.url)),
);
const hashes = new Map(
  readFileSync(join(root, "SHA256SUMS.txt"), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((x) => x.split(/\s+/).reverse()),
);
function read(file) {
  const b = readFileSync(join(root, file));
  assert.equal(
    createHash("sha256").update(b).digest("hex"),
    hashes.get(file),
    file,
  );
  return b;
}
const median = (a) => {
  assert(a.length);
  const b = a.slice().sort((x, y) => x - y);
  return (b[Math.floor((b.length - 1) / 2)] + b[Math.floor(b.length / 2)]) / 2;
};
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const peak = (arr, l, r) => {
  let p = l;
  for (let i = l + 1; i <= r; i++) if (arr[i] > arr[p]) p = i;
  return p;
};
const rows = [];
for (let id = 1; id <= 200; id++) {
  const name = "data/" + id + ".";
  const header = read(name + "hea")
    .toString()
    .trim()
    .split(/\r?\n/)
    .map((x) => x.trim());
  const tags = header.slice(header.indexOf("#<diagnoses>:") + 1);
  if (
    tags.join("|") !==
    "#Rhythm: Sinus rhythm.|#Electric axis of the heart: normal."
  )
    continue;
  assert.equal(header[0], id + " 12 500 5000");
  const data = read(name + "dat"),
    ann = read(name + "ii");
  assert.equal(data.length, 120000);
  const ecg = seq(12, (k) => {
    const parts = header[1 + k].split(/\s+/);
    assert.equal(parts[1], "16");
    assert.equal(parts.at(-1), leads[k].toLowerCase());
    const [, gain, zero] = parts[2].match(/^(\d+)\((-?\d+)\)\/mV$/);
    return seq(
      5000,
      (i) => (data.readInt16LE(2 * (12 * i + k)) - Number(zero)) / Number(gain),
    );
  });
  const R = [],
    T = [];
  let tick = 0;
  for (let j = 0; j < ann.length; j += 2) {
    const pair = ann.readUInt16LE(j),
      code = pair >> 10;
    if (!pair) break;
    assert([39, 40, 1, 24, 27].includes(code));
    tick += pair & 1023;
    if (code === 1) R.push(peak(ecg[1], tick - 12, tick + 12));
    if (code === 27) T.push(tick);
  }
  const rr = 2 * median(R.slice(1).map((x, i) => x - R[i]));
  const pairs = R.map((r) => [r, T.find((t) => t > r && t - r < 250)]).filter(
    ([r, t]) => t != null && r >= 125 && r + 220 < 5000,
  );
  assert(pairs.length >= 4 && rr > 500 && rr < 1400);
  const rr2 = 2 * Math.round(rr / 2);
  const log = [{ t: 0, c: { ...defaults, hr: 60000 / rr2 } }];
  const sim = run(src, log, 0, 6000);
  const prior = run(src, log, 0, 6000, false, null, (cycle) =>
    Math.round(
      Math.max(185, Math.min(355, 298 * Math.sqrt((cycle * 72) / 60000))),
    ),
  );
  const q = sim.ev.filter((e) => e.kind === "v")[2].t / 2;
  const r = peak(sim.data[1], q, q + 55);
  assert.equal(sim.ev.filter((e) => e.kind === "v")[3].t / 2 - q, rr2 / 2);
  // All channels share a lead II anchor and preserve calibrated voltages.
  function cut(x, r) {
    const base = median(Array.from(x.slice(r - 38, r - 25)));
    return seq(346, (i) => x[r - 125 + i] - base);
  }
  const observed = ecg.map((x) => {
    const beats = pairs.map(([r]) => cut(x, r));
    return seq(346, (i) => median(beats.map((b) => b[i])));
  });
  const model = seq(12, (i) => cut(sim.data[i], r));
  const old = seq(12, (i) => cut(prior.data[i], r));
  const oldRT = 2 * (peak(old[1], 195, 305) - 125);
  const measuredRT = median(pairs.map(([r, t]) => 2 * (t - r)));
  const modelRT = 2 * (peak(model[1], 195, 305) - 125);
  const round = (x) => Math.round(x * 1000);
  const encode = (a) => a.map((channel) => channel.map(round));
  rows.push({
    id,
    rr,
    rr2,
    n: pairs.length,
    measuredRT,
    modelRT,
    oldRT,
    old: encode(old),
    observed: encode(observed),
    model: encode(model),
  });
}
assert.equal(rows.length, 15);
const adjustment = median(
  rows
    .slice(0, 10)
    .map((r) => (r.oldRT - r.measuredRT) / Math.sqrt((r.rr2 * 72) / 60000)),
);
console.log(
  "Calibration",
  adjustment,
  "coefficient",
  Math.round(298 - adjustment),
);
for (const [group, list] of [
  ["first10", rows.slice(0, 10)],
  ["last5", rows.slice(10)],
  ["all", rows],
]) {
  const differences = list.map((r) => r.modelRT - r.measuredRT);
  console.log(
    group,
    "beats",
    list.reduce((v, r) => v + r.n, 0),
    "RT errors",
    differences.join(","),
    "bias",
    median(differences),
    "median absolute error",
    median(differences.map(Math.abs)),
  );
}
if (process.argv[3])
  writeFileSync(
    process.argv[3],
    "// Derived median beats, microvolts. LUDB 1.0.1, Kalyakulina et al., PhysioNet. ODC-By 1.0. See SIMULATOR.md.\nexport const records=" +
      JSON.stringify(rows) +
      ";\n",
  );
