import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { run } from "../src/sim/engine.js";
import { defaults, leads, step } from "../src/sim/model.js";

const src = JSON.parse(
  await readFile(new URL("../assets/sim/sources.json", import.meta.url)),
);
const scenarios = [
  ["Sinus", {}],
  ["RBBB", { r: 0 }],
  ["LBBB", { l: 0 }],
  ["AF", { rh: 1 }],
  ["Flutter", { rh: 2 }],
  ["VF", { rh: 4 }],
  ["PVC + lesion", { extra: 2, every: 2, lesion: 1 }],
  [
    "RBBB + V1 shift",
    { r: 0, pos: defaults.pos.map((p, i) => (i === 4 ? [18, -5, 92] : p)) },
  ],
  ["5 min replay after RBBB switch", { r: 0 }, 295000, 305000],
];
const iterations = Number(process.argv[2] ?? 9);
assert(
  Number.isSafeInteger(iterations) && iterations > 0,
  "Pass a positive iteration count.",
);
const digest = createHash("sha256");
const round = (x) => Number(x.toFixed(3));

function median(values) {
  const sorted = values.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function peakTime(trace, start, stop) {
  let index = start;
  for (let i = start + 1; i < stop; i++)
    if (Math.abs(trace[i]) > Math.abs(trace[index])) index = i;
  return { time: index * step, amplitude: Math.abs(trace[index]) };
}

function qrsSpan(data, start, stop) {
  const above = [];
  const standardLeads = data.slice(0, 12);
  for (let i = start; i < stop; i++)
    if (standardLeads.some((trace) => Math.abs(trace[i]) > 0.03)) above.push(i);
  return above.length ? (above.at(-1) - above[0]) * step : null;
}

function accuracy(full, preview) {
  assert.deepEqual(preview.ev, full.ev);
  assert.deepEqual(
    preview.data.slice(leads.length + 3),
    full.data.slice(leads.length + 3),
  );
  assert.equal(preview.total, full.total);
  assert(full.data.every((trace) => trace.every(Number.isFinite)));
  assert(preview.data.every((trace) => trace.every(Number.isFinite)));

  let error = 0;
  let energy = 0;
  let max = { delta: 0, lead: null, time: null };
  const perLead = leads.slice(0, 12).map((lead, k) => {
    const reference = full.data[k];
    const fast = preview.data[k];
    let squared = 0;
    for (let i = 0; i < reference.length; i++) {
      const delta = Math.abs(fast[i] - reference[i]);
      squared += delta ** 2;
      energy += reference[i] ** 2;
      if (delta > max.delta) max = { delta, lead, time: full.start + i * step };
    }
    error += squared;
    return round(Math.sqrt(squared / reference.length));
  });

  // One model QRS window per ventricular event, capped at the next event.
  const beats = full.ev.filter(({ kind }) => ["v", "vt", "pvc"].includes(kind));
  const peakShifts = [];
  const spanShifts = [];
  let qrsSpanMismatches = 0;
  for (const [j, beat] of beats.entries()) {
    const limit = Math.min(full.end, beats[j + 1]?.t ?? full.end);
    if (beat.t < full.start || beat.t + 170 > limit) continue;
    const start = (beat.t - full.start) / step;
    const stop = start + 170 / step;
    const fullSpan = qrsSpan(full.data, start, stop);
    const previewSpan = qrsSpan(preview.data, start, stop);
    if (fullSpan !== null && previewSpan !== null)
      spanShifts.push(Math.abs(fullSpan - previewSpan));
    else if (fullSpan !== previewSpan) qrsSpanMismatches++;
    for (let k = 0; k < perLead.length; k++) {
      const a = peakTime(full.data[k], start, stop);
      if (a.amplitude < 0.15) continue;
      const b = peakTime(preview.data[k], start, stop);
      peakShifts.push(Math.abs(b.time - a.time));
    }
  }

  return {
    rmsMv: round(Math.sqrt(error / (12 * full.data[0].length))),
    normalizedRmsPct: round(100 * Math.sqrt(error / energy)),
    maxMv: round(max.delta),
    maxLead: max.lead,
    maxTimeMs: max.time,
    medianQrsPeakShiftMs: peakShifts.length ? median(peakShifts) : null,
    maxQrsPeakShiftMs: peakShifts.length ? Math.max(...peakShifts) : null,
    qrsSpanMismatches,
    maxQrsSpanShiftMs: spanShifts.length ? Math.max(...spanShifts) : null,
    leadRmsMv: Object.fromEntries(
      leads.slice(0, 12).map((lead, i) => [lead, perLead[i]]),
    ),
  };
}

const results = [];
for (const [name, settings, startMs = 0, endMs = 6000] of scenarios) {
  const intervention = startMs ? 1200 : 0;
  const log = [{ t: intervention, c: { ...defaults, ...settings } }];
  if (intervention) log.unshift({ t: 0, c: defaults });
  const calculate = (preview) => run(src, log, startMs, endMs, preview);
  const full = calculate(false);
  const preview = calculate(true);
  for (const trace of full.data)
    digest.update(
      Buffer.from(trace.buffer, trace.byteOffset, trace.byteLength),
    );
  digest.update(JSON.stringify(full.ev));
  const metrics = accuracy(full, preview);
  const fullMs = [];
  const previewMs = [];
  // Alternate execution order to limit systematic first-run bias.
  for (let i = 0; i < iterations; i++) {
    for (const mode of [i % 2 !== 0, i % 2 === 0]) {
      const start = performance.now();
      calculate(mode);
      (mode ? previewMs : fullMs).push(performance.now() - start);
    }
  }

  results.push({
    scenario: name,
    startMs,
    endMs,
    fullMs: round(median(fullMs)),
    previewMs: round(median(previewMs)),
    speedup: round(median(fullMs) / median(previewMs)),
    ...metrics,
  });
}
console.log(
  JSON.stringify(
    {
      node: process.version,
      architecture: process.arch,
      iterations,
      sourceCount: src.length,
      fullSha256: digest.digest("hex"),
      results,
    },
    null,
    2,
  ),
);
