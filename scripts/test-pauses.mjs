import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { cases, defaults, preset, step } from "../src/sim/model.js";
import { run, circuit, ventricularDrive, systolicScale } from "../src/sim/engine.js";
import { runCoupled } from "../src/sim/coupled.js";
import { volumeGraph } from "../src/sim/volume.js";
const src = JSON.parse(await readFile(new URL("../assets/sim/sources.json", import.meta.url)));
const main = (i, end, extra = {}) =>
  run(src, [{ t: 0, c: { ...defaults, ...preset[i], ...extra } }], 0, end);
const close = (x, y, tol) => assert(Math.abs(x - y) < tol, x + " vs " + y);
const rows = [];
// Integrate each contiguous outflow even if later filling is split.
// Do not infer a complete four-phase cycle from a complete ejection.
function measure(label, f) {
  const d = f.data, av = d[36], list = [];
  const events = f.ev.filter(e => ["v", "pvc", "vt"].includes(e.kind));
  for (let i = 1; i < av.length; i++) {
    if (av[i - 1] || !av[i]) continue;
    let j = i, peak = i, ml = 0, inflow = 0;
    while (j < av.length && av[j]) {
      ml += av[j] * step / 1000;
      inflow += d[34][j] * step / 1000;
      if (av[j] > av[peak]) peak = j;
      j++;
    }
    if (j === av.length) break;
    close(d[26][i] - d[26][j], ml - inflow, 0.0001);
    const k = events.findLastIndex(e => e.t <= i * step);
    assert(k >= 0);
    const v = events[k].t;
    const r = {
      scenario: label, beat: list.length + 1, V_ms: v,
      RR_ms: k ? v - events[k - 1].t : "",
      open_ms: i * step, LV_at_open_ml: d[26][i], Ao_at_open_mmHg: d[31][i],
      peak_ms: peak * step, peak_ml_s: av[peak],
      duration_ms: (j - i) * step, ejected_ml: ml,
    };
    list.push(r);
    rows.push(r);
    i = j;
  }
  return list;
}
for (const i of [1, 4, 5, 6, 12, 13]) {
  const r = measure(cases[i], main(i, 6200));
  const high = r.reduce((a, b) => a.peak_ml_s > b.peak_ml_s ? a : b);
  console.log(cases[i], high.RR_ms, high.peak_ml_s.toFixed(2));
  if (i === 4 || i === 5 || i === 12) {
    const post = r.find(b => b.RR_ms > 1100);
    assert(post.LV_at_open_ml > r[0].LV_at_open_ml);
    assert(post.Ao_at_open_mmHg < r[0].Ao_at_open_mmHg);
    assert(post.ejected_ml > r[0].ejected_ml);
    assert(post.peak_ml_s > r[0].peak_ml_s);
    // Regression bound for these presets only, not a medical cutoff.
    assert(high.peak_ml_s < 700);
  }
}
// An early PVC must not erase the still active ventricular contraction.
const early = main(12, 3000, { coupling: 35 });
const normal = main(0, 3000);
const pvc = early.ev.find(e => e.kind === "pvc").t;
for (let k = 23; k <= 36; k++)
  assert.deepEqual(early.data[k].slice(0, (pvc + 24) / step),
    normal.data[k].slice(0, (pvc + 24) / step));
assert.notEqual(early.data[29][(pvc + 24) / step], normal.data[29][(pvc + 24) / step]);

// Check both sides of Zc independently for the first 3 s.
const h = circuit();
for (let t = 0; t < 3000; t += step) {
  const a = t - t % 834, v = t % 834 < 160 ? a - 674 : a + 160;
  const reservoir = h.v[4] / 1.28;
  const venous = h.v[6] / 90;
  h.advance(defaults, t, a, v, v);
  close(h.p[4], reservoir + 0.04 * h.q[3], 1e-9);
  close(h.q[4], (reservoir - venous) / 1.04, 1e-9);
}

// Compare 60 identical 800 ms periods. Repeat a network waveform only
// after confirming that two consecutive sinus drives are identical.
const period = 800, count = 60, n = period / step;
const ct = runCoupled({ mechanicalDelay: 28 });
const mean = [0, 0];
for (const [i, times] of ct.network.histories.entries())
  mean[volumeGraph.tags[i] - 34] += volumeGraph.weights[i] * times[0];
for (const signal of ct.drive)
  assert.deepEqual(signal.slice(0, n), signal.slice(n, 2 * n));
const reference = main(0, count * period, { hr: 75 });
const ref = measure("main75", reference);
function replay(label, delays) {
  const h = circuit(), data = reference.data.map(() => new Float32Array(count * n));
  const scale = systolicScale(period);
  for (let i = 0; i < n * count; i++) {
    const t = (i % n) * step, u = t - 50;
    const atr = u > 0 && u < 204 ? Math.sin(Math.PI * u / 204) ** 2 : 0;
    const drive = delays
      ? delays.map(delay => ventricularDrive(t - 160 - delay, scale))
      : ct.drive.map(signal => signal[i % n]);
    data[26][i] = h.v[3];
    h.drive(defaults, atr, ...drive);
    data[31][i] = h.p[4];
    data[34][i] = h.q[1];
    data[36][i] = h.q[3];
  }
  const r = measure(label, { data, ev: reference.ev });
  assert.equal(r.length, count);
  close(r.at(-1).peak_ml_s, r.at(-2).peak_ml_s, 0.01);
  if (!delays)
    for (const k of [26, 31, 34, 36])
      assert.deepEqual(data[k].slice(0, ct.data[k].length), ct.data[k]);
  console.log(label, r[0].peak_ml_s.toFixed(2), r.at(-1).peak_ml_s.toFixed(2));
  return r;
}
assert.deepEqual(replay("sync24", [24, 24]).map(b => b.peak_ml_s), ref.map(b => b.peak_ml_s));
replay("sync28", [28, 28]);
replay("mean28", mean.map(x => x + 28));
console.log("Mean RV/LV activation from V (ms)", mean);
replay("CT28", null);
// Controlled state substitutions 46 ms after the third V in Mobitz II.
// Both LV valves are closed. Offset the volume in the systemic veins.
// This is a local sensitivity experiment, not a physiological intervention.
function beforeOpening(dt, target) {
  const h = circuit(dt);
  let a = -1e5, v = -1e5;
  for (let t = 0; t < target + 46; t += dt) {
    if (t % 834 === 0) a = t;
    if (t % 834 === 160 && t !== 1828) v = t;
    h.advance(defaults, t, a, v, v, 834);
  }
  assert.equal(h.q[1] + h.q[3], 0);
  return h;
}
function perturb(dt, restoreLV, restoreAo) {
  const h = beforeOpening(dt, 2662), base = beforeOpening(dt, 994);
  for (const k of [3, 4]) {
    if (k === 3 ? restoreLV : restoreAo) {
      h.v[6] += h.v[k] - base.v[k];
      h.v[k] = base.v[k];
    }
  }
  let peak = 0, ejected = 0;
  for (let t = 46; t < 480; t += dt) {
    h.advance(defaults, t, -160, 0, 0, 834);
    peak = Math.max(peak, h.q[3]);
    ejected += h.q[3] * dt / 1000;
  }
  close(h.v.reduce((s, v) => s + v, 0), 1361, 1e-7);
  return { peak, ejected };
}
const results = [];
for (const lv of [false, true])
  for (const ao of [false, true]) {
    const coarse = perturb(2, lv, ao), fine = perturb(0.5, lv, ao);
    console.log("restore LV/Ao", lv, ao, coarse, fine);
    close(coarse.peak, fine.peak, 6);
    close(coarse.ejected, fine.ejected, 0.4);
    results.push(coarse.peak);
  }
assert(results[0] > results[1] && results[0] > results[2]);
assert(results[1] > results[3] && results[2] > results[3]);

// V at 4960 ms, LV mechanical onset at 5070 ms in LBBB.
// A 5000 ms checkpoint must carry both the active and the pending pulse.
const cache = {}, timeline = [{ t: 0, c: { ...defaults, hr: 75, l: 0 } }];
const full = run(src, timeline, 0, 6800, false, cache);
const resumed = run(src, timeline, 5000, 6800, false, cache);
assert.deepEqual(resumed.data.slice(23), full.data.slice(23).map(col => col.slice(2500)));

if (process.argv[2]) await writeFile(process.argv[2],
  [Object.keys(rows[0]).join(","), ...rows.map(row =>
    Object.values(row).map(x => typeof x === "number" ? +x.toFixed(4) : x).join(",")
  )].join("\n") + "\n");

