import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import {
  circuit,
  run,
  ventricularDrive,
  systolicScale,
} from "../src/sim/engine.js";
import { defaults, preset, cases, step } from "../src/sim/model.js";
import { indexCycles, chamberCycle } from "../src/sim/cycle.js";
import { runCoupled } from "../src/sim/coupled.js";
const src = JSON.parse(
  await readFile(new URL("../assets/sim/sources.json", import.meta.url)),
);
const log = (i) => [{ t: 0, c: { ...defaults, ...preset[i] } }];
const close = (a, b, tol) =>
  assert(Math.abs(a - b) < tol, `${a} vs ${b}, tolerance ${tol}`);
const sum = (values) => values.reduce((a, b) => a + b, 0);
const samples = [];
const header =
  "model,scenario,start_ms,end_ms,peak_AV_ml_s,peak_PV_ml_s,peak_MV_ml_s,peak_TV_ml_s,peak_LV_mmHg,peak_RV_mmHg,Ao_min_mmHg,Ao_max_mmHg,PA_mean_mmHg,PA_min_mmHg,PA_max_mmHg,RA_mean_mmHg,LA_mean_mmHg,LV_cycles,RV_cycles,LV_ejected_ml,RV_ejected_ml";
function audit(f, mode, name) {
  const d = f.data,
    cycles = indexCycles(f),
    n = d[0].length;
  const max = (k) => Math.max(...d[k]),
    min = (k) => Math.min(...d[k]),
    mean = (k) => sum(d[k]) / n;
  const net = (k) => (sum(d[k].subarray(0, n - 1)) * step) / 1000;
  assert(d.slice(23).every((a) => a.every(Number.isFinite)));
  assert(d.slice(23, 27).every((a) => a.every((x) => x > 0)));
  assert(d.slice(33).every((a) => a.every((x) => x >= 0)));
  for (let j = 0; j < 2; j++) {
    const k = 25 + j;
    // Flux through both valves and volume change must balance at each sample.
    for (let i = 1; i < n; i++)
      close(
        d[k][i] - d[k][i - 1],
        ((d[33 + j][i - 1] - d[35 + j][i - 1]) * step) / 1000,
        0.000035,
      );
    close(d[k][n - 1] - d[k][0], net(33 + j) - net(35 + j), 0.0001);
    for (const beat of cycles[1 - j].filter((x) => x.status === "complete")) {
      const [a, b] = beat.boundaries
        .slice(1, 3)
        .map((t) => (t - f.start) / step);
      const flow = d[35 + j].subarray(a, b);
      close((sum(flow) * step) / 1000, beat.sv, 0.0001);
      assert.equal(Math.max(...flow), beat.peak);
      assert.equal(d[35 + j][(beat.peakTime - f.start) / step], beat.peak);
      // N16: CO is a mean over >= 3 s of consecutive cycles, or null.
      assert(beat.co === null || (beat.co > 1 && beat.co < 15), "CO " + beat.co);
    }
  }
  samples.push([
    mode,
    name,
    f.start,
    f.end,
    max(36),
    max(35),
    max(34),
    max(33),
    max(30),
    max(29),
    min(31),
    max(31),
    mean(32),
    min(32),
    max(32),
    mean(27),
    mean(28),
    ...cycles.map((a) => a.filter((b) => b.status === "complete").length),
    net(36),
    net(35),
  ]);
}
for (let i = 0; i < preset.length; i++) {
  const frame = run(src, log(i), 0, 6200);
  audit(frame, "main", cases[i]);
  if (i === 6) assert.equal(chamberCycle(frame, 1, 400).reason, "split");
  if (i === 19) assert.equal(chamberCycle(frame, 1, 1200).reason, "noGap");
  if (i === 18) assert.equal(chamberCycle(frame, 0, 1200).status, "vf");
  if (cases[i] === "Bigeminy" || cases[i] === "PVC") {
    // N16: uneven rhythms give a mean output below sinus, equal for both ventricles.
    const [lv, rv] = indexCycles(frame).map((list) => list.filter((x) => x.co != null).at(-1));
    assert(lv.co > 3 && lv.co < 5.2, cases[i] + " LV CO " + lv.co);
    close(lv.co, rv.co, 0.5);
  }
  if (i === 0) {
    const [lv, rv] = indexCycles(frame).map((list) => list[0]);
    assert.deepEqual(lv.boundaries, [190, 228, 524, 612, 1024]);
    assert.deepEqual(rv.boundaries, [198, 214, 528, 588, 1032]);
    close(lv.peak, 378.80, 0.05);
    close(rv.peak, 374.45, 0.05);
    close(lv.sv, 73.34, 0.05);
    close(lv.ef, 59.4, 0.1);
    close(lv.co, 5.28, 0.01); // window extends forward at the start of a recording
    const steady = indexCycles(frame).map((list) => list.filter((x) => x.co != null).at(-1));
    close(steady[0].co, 5.28, 0.01);
    close(steady[1].co, 5.28, 0.05);
    close(lv.sv, rv.sv, 0.01);
    // No invented cycle when a recorded window ends during ejection.
    for (const end of [248, 524, 614, 1024])
      assert.notEqual(
        chamberCycle(run(src, log(0), 0, end), 0, 210).status,
        "complete",
      );
  }
}
for (const protocol of ["sinus", "pvc", "lbbb", "rbbb"])
  audit(runCoupled({ protocol }), "CT", protocol);
for (const period of [334, 400, 834, 1716]) {
  const scale = systolicScale(period);
  for (let t = 0; t <= 600; t++)
    assert(ventricularDrive(t, scale) >= 0 && ventricularDrive(t, scale) <= 1);
}
// Identical stimulus schedule at all integration steps isolates numerical error.
function train(dt, params = defaults, beats = 60) {
  const h = circuit(dt),
    rr = Math.ceil(60000 / params.hr / 2) * 2;
  let a = -1e5,
    v = a,
    rows,
    drift = 0,
    minimum = Infinity;
  for (let j = 0; j < beats; j++) {
    rows = [0, 0, 0, 0, 0, 0, 0, Infinity, 0, 0];
    for (let t = j * rr; t < (j + 1) * rr; t += dt) {
      if (t % rr === 0) a = t;
      if (t % rr === 160) v = t;
      h.advance(params, t, a, v, v, rr);
      drift = Math.max(drift, Math.abs(sum(h.v) - 1361));
      minimum = Math.min(minimum, ...h.v);
      for (let k = 0; k < 2; k++) {
        const q = h.q[3 - k];
        rows[k] = Math.max(rows[k], q);
        rows[k + 2] += (q * dt) / 1000;
        if (q > 0) rows[k + 4] += dt;
      }
      rows[6] = Math.max(rows[6], h.p[4]);
      rows[7] = Math.min(rows[7], h.p[4]);
      rows[8] += (h.p[5] * dt) / rr;
      rows[9] = Math.max(rows[9], h.p[2]);
    }
  }
  assert(drift < 1e-7 && minimum > 0);
  return rows;
}
const coarse = train(2);
for (const dt of [1, 0.5]) {
  const fine = train(dt);
  coarse.forEach((v, k) =>
    close(v, fine[k], [3, 3, 0.2, 0.2, 3, 3, 0.5, 0.5, 0.5, 0.5][k]),
  );
  console.log(
    "beat 60, dt",
    dt,
    fine.map((x) => +x.toFixed(3)),
  );
}
close(coarse[2], coarse[3], 0.01);
for (const control of ["force", "res", "compliance"]) {
  const low = train(2, { ...defaults, [control]: 75 });
  const high = train(2, { ...defaults, [control]: 125 });
  if (control === "force") assert(low[2] < coarse[2] && coarse[2] < high[2]);
  if (control === "res")
    assert(low[6] < coarse[6] && coarse[6] < high[6] && low[2] > high[2]);
  if (control === "compliance")
    assert(
      low[6] - low[7] > coarse[6] - coarse[7] &&
        coarse[6] - coarse[7] > high[6] - high[7],
    );
}
// Resume with non-zero valve flow and verify all circulation channels.
const cache = {};
const timeline = [
  ...log(0),
  { t: 4500, c: { ...defaults, force: 120 } },
  { t: 12500, c: { ...defaults, res: 130 } },
];
const full = run(src, timeline, 0, 18000, false, cache);
const replay = run(src, timeline, 10000, 18000, false, cache);
assert.deepEqual(
  replay.data.slice(23),
  full.data.slice(23).map((col) => col.slice(5000)),
);

for (const hr of [35, 72, 180])
  for (const force of [50, 150])
    for (const res of [55, 165])
      for (const compliance of [60, 160])
        train(2, { ...defaults, hr, force, res, compliance }, 35);
console.log(
  "24 presets, four CT protocols, three steps and 24 parameter combinations OK",
);
if (process.argv[2])
  await writeFile(
    process.argv[2],
    header +
      "\n" +
      samples
        .map((a) =>
          a.map((x) => (typeof x === "number" ? +x.toFixed(4) : x)).join(","),
        )
        .join("\n") +
      "\n",
  );
