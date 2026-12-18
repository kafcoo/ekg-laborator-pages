import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { channels, run } from "../src/sim/engine.js";
import { cases, defaults, preset, step } from "../src/sim/model.js";
import { records } from "../src/sim/ludbData.js";
import { groups } from "../src/sim/ptbData.js";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { csv: { type: "string" } },
});
assert(positionals.length <= 1 && !(values.csv && positionals.length),
  "Usage: node scripts/test-ecg-audit.mjs [--csv] [path]");
const csvPath = values.csv ?? positionals[0];
const names = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"];
assert.deepEqual(channels.slice(0, 12), names);
assert.equal(step, 2);
const sources = JSON.parse(readFileSync(new URL("../assets/sim/sources.json", import.meta.url)));
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const extrema = (xs) => {
  const max = Math.max(...xs);
  const min = Math.min(...xs);
  return { max, min, peak: max >= -min ? max : min };
};
function median(xs) {
  const sorted = [...xs].sort((a, b) => a - b);
  return (sorted[Math.floor((xs.length - 1) / 2)] + sorted[Math.floor(xs.length / 2)]) / 2;
}

function lobes(xs, threshold) {
  const runs = [];
  let previous = 0;
  xs.forEach((value, i) => {
    const sign = Math.abs(value) >= threshold ? Math.sign(value) : 0;
    if (sign && sign !== previous) runs.push({ sign, peak: value, start: i, end: i });
    if (sign) {
      const current = runs.at(-1);
      current.end = i;
      if (Math.abs(value) > Math.abs(current.peak)) current.peak = value;
    }
    previous = sign;
  });
  return runs.filter(({ start, end }) => end > start);
}
const signs = (runs) => runs.map(({ sign }) => sign > 0 ? "+" : "-").join("") || "0";

function audit(name) {
  const config = preset[cases.indexOf(name)];
  assert(config, name);
  const result = run(sources, [{ t: 0, c: { ...defaults, ...config } }], 0, 4200);
  const beats = result.ev.filter(({ kind }) => kind === "v");
  const { t: v, avFrom: p } = beats[2];
  const window = (lead, start, end) => [...lead.slice(start / step, end / step + 1)];
  assert.equal(beats[3].t - v, 834);
  assert.equal(v - p, 160);
  const ecg = result.data.slice(0, 12).map((lead) => {
    const baseline = median(window(lead, p - 90, p - 30));
    return lead.map((x) => x - baseline);
  });
  assert(ecg.every((lead) => lead.every(Number.isFinite)));
  const points = Array.from({ length: 101 }, (_, i) => v - 4 + i * step);
  const widths = [0.02, 0.03, 0.05].map((threshold) => {
    const crossings = points.filter((t) => ecg.some((lead) => Math.abs(lead[t / step]) >= threshold));
    const gap = crossings.findIndex((t, i) => i > 0 && t - crossings[i - 1] > 16);
    const active = gap < 0 ? crossings : crossings.slice(0, gap);
    assert(active.length > 1 && active.at(-1) < points.at(-1), name);
    return { start: active[0], end: active.at(-1), width: active.at(-1) - active[0] };
  });
  const { start, end } = widths[1];
  const rows = ecg.map((lead, i) => {
    const atrial = window(lead, p, v - 16);
    const qrs = window(lead, start, end);
    const runs = lobes(qrs, Math.max(0.015, 0.05 * Math.abs(extrema(qrs).peak)));
    const upward = runs.filter(({ sign }) => sign > 0);
    const firstR = runs.indexOf(upward[0]);
    const q = firstR > 0 ? Math.min(...runs.slice(0, firstR).map(({ peak }) => peak)) : null;
    const r = upward[0]?.peak ?? null;
    const s = firstR >= 0 ? Math.min(0, ...runs.slice(firstR + 1)
      .filter(({ sign }) => sign < 0).map(({ peak }) => peak)) : null;
    const t = window(lead, end + 100, v + 480);
    const tPeak = extrema(t).peak;
    const tPeakIndex = t.indexOf(tPeak);
    const halfHeight = (x) => Math.sign(tPeak) * x >= Math.abs(tPeak) / 2;
    const left = t.findIndex(halfHeight);
    const right = t.findLastIndex(halfHeight);
    return {
      lead: names[i],
      p: extrema(atrial).peak,
      pSigns: signs(lobes(atrial, 0.015)),
      qrsSigns: signs(runs),
      qrsPeak: extrema(qrs).peak,
      qrsArea: sum(qrs) * step,
      q,
      r,
      rAdditional: upward[1]?.peak ?? null,
      s,
      latePeak: extrema(window(lead, end - 50, end)).peak,
      endPeak: runs.at(-1)?.peak ?? 0,
      endWidth: runs.length ? (runs.at(-1).end - runs.at(-1).start) * step : 0,
      st: lead[(end + 60) / step],
      t: tPeak,
      tSigns: signs(lobes(t, 0.015)),
      tHalfRise_ms: (tPeakIndex - left) * step,
      tHalfFall_ms: (right - tPeakIndex) * step,
    };
  });
  const [i, ii, iii, avr, avl, avf] = ecg;
  for (let t = p - 90; t <= v + 480; t += step) {
    const j = t / step;
    const checks = [ii[j] - i[j] - iii[j], avr[j] + (i[j] + ii[j]) / 2,
      avl[j] - i[j] + ii[j] / 2, avf[j] - ii[j] + i[j] / 2];
    assert(checks.every((residual) => Math.abs(residual) < 1e-5), `${name} at ${t} ms`);
  }
  const axis = Math.atan2(2 * rows[5].qrsArea / Math.sqrt(3), rows[0].qrsArea) * 180 / Math.PI;
  return { name, rows, widths, axis, onset: start - v, offset: end - v };
}

const scenarios = ["Sinus", "RBBB", "LBBB"].map(audit);
const [sinus, rbbb, lbbb] = scenarios;
const lead = (scenario, name) => scenario.rows[names.indexOf(name)];
// Model regression checks. Reference comparisons below are descriptive.
for (const scenario of scenarios) {
  const { name, widths, rows } = scenario;
  assert(Math.abs(widths[1].width - { Sinus: 84, RBBB: 136, LBBB: 150 }[name]) <= 6, name);
  assert(lead(scenario, "II").p > 0.07 && lead(scenario, "aVR").p < -0.02, name);
  assert(rows.filter(({ qrsSigns }) => qrsSigns !== "0").length === 12, name);
}
assert(sinus.axis > 55 && sinus.axis < 85);
assert(lead(sinus, "II").t > 0.15 && lead(sinus, "aVR").t < -0.08);
assert(sinus.rows.every(({ st }) => Math.abs(st) < 0.08));
const chest = sinus.rows.slice(6);
assert(chest.slice(1, 5).every(({ r }, index) => r > chest[index].r));
assert(chest[5].r < chest[4].r);
assert.equal(lead(rbbb, "V1").qrsSigns, "+-+");
assert(lead(rbbb, "I").endPeak < 0 && lead(rbbb, "V6").endPeak < 0);
assert(lead(lbbb, "V1").latePeak < 0 && lead(lbbb, "V6").latePeak > 0);

function ludbWindow(curve, start, end) {
  return curve.slice((start + 250) / 2, (end + 250) / 2 + 1).map((uv) => uv / 1000);
}
const control = records.slice(10);
const ludb = names.map((name, i) => {
  const row = { lead: name };
  for (const [wave, start, end] of [["p", -220, -100], ["t", 140, 400]]) {
    const paired = control.map(({ model, observed }) => [model, observed].map(
      (curves) => extrema(ludbWindow(curves[i], start, end)).peak));
    row[`${wave}_model_mV`] = median(paired.map(([m]) => m));
    row[`${wave}_observed_mV`] = median(paired.map(([, o]) => o));
    row[`${wave}_median_absolute_error_mV`] = median(paired.map(([m, o]) => Math.abs(m - o)));
    row[`${wave}_polarity_agreement_of_5`] = paired.filter(([m, o]) => Math.sign(m) === Math.sign(o)).length;
  }
  return row;
});
const ptb = groups.filter(({ sample, projection }) => sample === 2 && projection === 0)
  .flatMap(({ code, center, ids, byLead }) => byLead.map((values, i) => ({
    code,
    alignment: center ? "centroid" : "maximum",
    lead: names[i],
    records: ids.length,
    model_pkpk_mV: values.modelAmp / 1000,
    observed_pkpk_mV: values.measuredAmp / 1000,
    median_pearson_r: values.r / 1000,
  })));
assert.equal(control.length, 5);
assert.equal(ptb.length, 72);

const rounded = (row) => Object.fromEntries(Object.entries(row)
  .map(([key, value]) => [key, typeof value === "number" ? Number(value.toFixed(3)) : value]));
const measurements = scenarios.flatMap(({ name, rows, widths, axis, onset, offset }) =>
  rows.map((row) => rounded({ scenario: name, ...row, onset_ms: onset, offset_ms: offset,
    width_20uV_ms: widths[0].width, width_30uV_ms: widths[1].width,
    width_50uV_ms: widths[2].width, axis_deg: axis })));
for (const [label, rows] of [["Model (mV, ms)", measurements],
  ["LUDB, 5 control records", ludb.map(rounded)], ["PTB-XL, fresh subset, field A", ptb]]) {
  console.log(label);
  console.table(rows);
}
if (csvPath) {
  const columns = ["dataset", ...new Set([...measurements, ...ludb, ...ptb].flatMap(Object.keys))];
  const rows = [["model", measurements], ["LUDB", ludb.map(rounded)], ["PTB-XL", ptb]]
    .flatMap(([dataset, items]) => items.map((item) => ({ dataset, ...item })));
  const cell = (value) => value == null ? "" : `"${String(value).replaceAll('"', '""')}"`;
  writeFileSync(csvPath, [columns.join(","),
    ...rows.map((row) => columns.map((column) => cell(row[column])).join(","))].join("\n") + "\n");
}
console.log("ECG numeric regression passed for Sinus, RBBB and LBBB. Reference comparisons are descriptive.");
