// Fixed comparison sample. See select-ptb.py and SIMULATOR.md. No parameter fitting.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { run } from "../src/sim/engine.js";
import { leads, defaults, preset } from "../src/sim/model.js";
const root = process.argv[2];
if (!root) throw Error("node scripts/ptb.mjs /path/to/ptb [output.js]");
const hashes = new Map(
  readFileSync(join(root, "SHA256SUMS.txt"), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((x) => x.split(/\s+/).reverse()),
);
function read(file) {
  let data = readFileSync(join(root, file));
  assert.equal(
    createHash("sha256").update(data).digest("hex"),
    hashes.get(file),
    file,
  );
  return data;
}
read("ptbxl_database.csv");
const sources = JSON.parse(
  readFileSync(new URL("../assets/sim/sources.json", import.meta.url)),
);
const dev = JSON.parse(readFileSync(join(root, "sample.json")));
const control = JSON.parse(readFileSync(join(root, "holdout.json")));
const fresh = JSON.parse(readFileSync(join(root, "fresh.json")));
assert.equal(
  new Set([...dev, ...control, ...fresh].map((r) => r.path)).size,
  152,
);

const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
function quantile(a, p = 0.5) {
  const x = Array.from(a).sort((a, b) => a - b),
    k = p * (x.length - 1);
  return x[Math.floor(k)] + (k % 1) * (x[Math.ceil(k)] - x[Math.floor(k)]);
}
const mid = (a) => quantile(a);
function measured(path) {
  assert(/^records500\/\d{5}\/\d{5}_hr$/.test(path));
  const header = read(path + ".hea")
    .toString()
    .trim()
    .split(/\r?\n/);
  assert(header[0].endsWith(" 12 500 5000"));
  const dat = read(path + ".dat");
  assert.equal(dat.length, 120000);
  return seq(12, (k) => {
    const parts = header[k + 1].split(/\s+/);
    assert.equal(parts[1], "16");
    assert.equal(parts.at(-1), leads[k].toUpperCase());
    assert.equal(parts[2], "1000.0(0)/mV");
    return seq(5000, (i) => dat.readInt16LE(24 * i + 2 * k) / 1000);
  });
}
// One fiducial for all 12 leads: maximum multilead slope over 12 ms.
// All beats, including the simulation, go through the identical detector.
function extract(ecg, center) {
  const energy = seq(ecg[0].length, (i) =>
    i < 3 || i + 3 >= ecg[0].length
      ? 0
      : ecg.reduce((s, x) => s + (x[i + 3] - x[i - 3]) ** 2, 0),
  );
  const threshold = quantile(energy, 0.995) * 0.22;
  const peaks = [];
  for (let i = 1; i < energy.length - 1; i++) {
    if (
      energy[i] < threshold ||
      energy[i] <= energy[i - 1] ||
      energy[i] < energy[i + 1]
    )
      continue;
    if (peaks.length && i - peaks.at(-1) < 160) {
      if (energy[i] > energy[peaks.at(-1)]) peaks[peaks.length - 1] = i;
    } else peaks.push(i);
  }
  const times = peaks.filter((i) => i >= 120 && i + 120 < energy.length);
  const aligned = times.map((p) => {
    if (!center) return p;
    let mass = 0,
      moment = 0;
    for (let j = p - 45; j <= p + 45; j++) {
      mass += energy[j];
      moment += energy[j] * j;
    }
    return Math.round(moment / mass);
  });
  assert(times.length >= 4);
  const intervals = times.slice(1).map((p, i) => (p - times[i]) * 2);
  const rr = mid(intervals);
  const waves = ecg.map((x) => {
    const beats = aligned.map((p) => {
      const baseline = mid(x.slice(p - 64, p - 48));
      return seq(141, (i) => x[p - 70 + i] - baseline);
    });
    return seq(141, (i) => mid(beats.map((b) => b[i])));
  });
  return {
    n: times.length,
    rr,
    waves,
    range: [Math.min(...intervals), Math.max(...intervals)],
  };
}
function stats(w) {
  const qrs = w.slice(20, 126);
  const positive = Math.max(...qrs),
    negative = Math.min(...qrs);
  return Math.round(1000 * (positive - negative));
}
function compare(x, y) {
  const a = x.slice(20, 126),
    b = y.slice(20, 126);
  const mean = (v) => v.reduce((s, n) => s + n, 0) / v.length;
  const ma = mean(a),
    mb = mean(b);
  const rho =
    mean(a.map((x, i) => (x - ma) * (b[i] - mb))) /
    Math.sqrt(
      mean(a.map((x) => (x - ma) ** 2)) * mean(b.map((x) => (x - mb) ** 2)),
    );
  return Math.round(1000 * rho);
}
const groups = [];
for (const sample of [0, 1, 2])
  for (const projection of [0, 1, 2])
    for (const center of [false, true])
      for (const [code, idx] of [
        ["NORM", 0],
        ["CRBBB", 7],
        ["CLBBB", 8],
      ]) {
        const selected = [dev, control, fresh][sample].filter(
          (s) => s.code === code,
        );
        assert.equal(
          selected.length,
          [24, 12, code === "CRBBB" ? 4 : 20][sample],
        );
        const rows = selected.map(({ path }) => {
          const d = extract(measured(path), center),
            rr2 = 2 * Math.round(d.rr / 2);
          assert(rr2 >= 334 && rr2 <= 1714, path + " " + rr2);
          const sim = run(
            sources,
            [
              {
                t: 0,
                c: { ...defaults, ...preset[idx], projection, hr: 60000 / rr2 },
              },
            ],
            0,
            10000,
          );
          const m = extract(sim.data.slice(0, 12), center);
          assert(Math.abs(d.rr - m.rr) <= 3, path + " RR discrepancy");
          if (d.range[0] < d.rr * 0.7 || d.range[1] > d.rr * 1.35)
            console.log("RR range flag", path, d.rr, d.range);
          return { id: +path.split("/").at(-1).slice(0, 5), d, m };
        });
        const byLead = seq(12, (k) => {
          const values = (key) => rows.map((r) => stats(r[key].waves[k]));
          const amps = values("d"),
            ampsM = values("m");
          const wave = (key, q) =>
            seq(141, (i) =>
              Math.round(
                1000 *
                  quantile(
                    rows.map((r) => r[key].waves[k][i]),
                    q,
                  ),
              ),
            );
          return {
            observed: wave("d", 0.5),
            low: wave("d", 0.25),
            high: wave("d", 0.75),
            model: wave("m", 0.5),
            measuredAmp: Math.round(mid(amps)),
            modelAmp: Math.round(mid(ampsM)),
            mae: Math.round(mid(amps.map((v, i) => Math.abs(v - ampsM[i])))),
            r: Math.round(
              mid(rows.map((r) => compare(r.d.waves[k], r.m.waves[k]))),
            ),
          };
        });
        const group = {
          code,
          idx,
          center,
          projection,
          holdout: sample !== 0,
          sample,
          ids: rows.map((r) => r.id),
          beats: rows.reduce((s, r) => s + r.d.n, 0),
          rr: mid(rows.map((r) => r.d.rr)),
          byLead,
        };
        groups.push(group);
        console.log(
          code,
          ["dev", "check", "fresh"][sample],
          group.projection,
          group.beats,
          group.rr,
          "r",
          byLead.map((x) => x.r).join(" "),
          "error µV",
          byLead.map((x) => x.mae).join(" "),
        );
      }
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
if (process.argv[3])
  writeFileSync(
    process.argv[3],
    "// Derived group statistics in µV. Wagner et al., PhysioNet PTB-XL 1.0.3, CC BY 4.0. See SIMULATOR.md.\nexport const groups=" +
      JSON.stringify(groups) +
      ";\nexport const sourceHash=" +
      JSON.stringify(hash.digest("hex")) +
      ";\n",
  );
