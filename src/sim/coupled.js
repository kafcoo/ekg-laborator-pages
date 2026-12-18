import { volumeGraph as graph, simulateVolume } from "./volume.js";
import { ctShape } from "./ctSignal.js";
import { step, field, project, defaults, electrodes } from "./model.js";
import {
  channels,
  circuit,
  ventricularDrive,
  systolicScale,
  driveWidth,
} from "./engine.js";

// Each local activation drives both the electrical gradient and a delayed
// contractile pulse. The 0D circuit uses independent volume averages per chamber.
export const avOffset = 160;
const cache = new Map();
const degree = new Uint16Array(graph.points.length);
for (const [a, b] of graph.edges) {
  degree[a]++;
  degree[b]++;
}
const size = graph.stats.tags;
const totalSize = size[34].volumeMm3 + size[35].volumeMm3;
const tissueWeight = (i) =>
  (graph.weights[i] * size[graph.tags[i]].volumeMm3) / totalSize;
export function edgeMoment(a, b) {
  const p = graph.points[a],
    q = graph.points[b];
  const factor =
    (tissueWeight(a) / degree[a] + tissueWeight(b) / degree[b]) /
    Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  return {
    source: [graph.tags[a], ...p.map((x, j) => (x + q[j]) / 2)],
    vector: p.map((x, j) => (q[j] - x) * factor),
  };
}
function sensitivities(projection) {
  if (cache.has(projection)) return cache.get(projection);
  const coefficients = graph.points.map(() => new Float64Array(12));
  for (const [a, b] of graph.edges) {
    const { source, vector } = edgeMoment(a, b);
    const potentials = project(
      electrodes.map((p) => field(p, source, vector, projection)),
    );
    for (let k = 0; k < 12; k++) {
      coefficients[a][k] += potentials[k];
      coefficients[b][k] -= potentials[k];
    }
  }
  cache.set(projection, coefficients);
  return coefficients;
}
// Common display scale only. No conversion to a clinical voltage.
export const relativeGain = 20;
export function volumeLeads(network, projection = 0) {
  const n = 1 + Math.floor((network.duration + avOffset) / step);
  const signals = Array.from({ length: 12 }, () => new Float64Array(n));
  const coeff = sensitivities(projection);
  for (const [node, history] of network.histories.entries()) {
    const erp = network.erp[node],
      w = coeff[node];
    for (const activation of history) {
      const start = activation + avOffset;
      const stop = Math.min(n, Math.ceil((start + erp) / step));
      for (let i = Math.ceil(start / step); i < stop; i++) {
        const u = ctShape(i * step - start, erp) * relativeGain;
        for (let k = 0; k < 12; k++) signals[k][i] += u * w[k];
      }
    }
  }
  return signals;
}
const pulse = (age, width) =>
  age > 0 && age < width ? Math.sin((Math.PI * age) / width) ** 2 : 0;
export function driveFromVolume(network, delay = 28, period = network.period ?? 800) {
  const scale = systolicScale(period);
  // CT event times are integer hundredths of a millisecond. Share the
  // waveform samples across all nodes instead of evaluating millions of powers.
  const table = new Float64Array(Math.ceil(driveWidth * scale * 100) + 1);
  for (let i = 0; i < table.length; i++)
    table[i] = ventricularDrive(i / 100, scale);
  const n = 1 + Math.floor((network.duration + avOffset) / step);
  const drive = [new Float64Array(n), new Float64Array(n)];
  for (const [id, history] of network.histories.entries()) {
    const chamber = drive[graph.tags[id] - 34];
    for (let j = 0; j < history.length; j++) {
      const start = history[j] + avOffset + delay;
      const end = Math.min(
        n,
        Math.ceil((start + driveWidth * scale) / step),
        Math.ceil(((history[j + 1] ?? Infinity) + avOffset + delay) / step),
      );
      const startTick = Math.round(start * 100);
      for (let i = Math.ceil(start / step); i < end; i++)
        chamber[i] += graph.weights[id] * table[i * step * 100 - startTick];
    }
  }
  return drive;
}
export function coupleNetwork(
  network,
  { period = network.period ?? 800, projection = 0, force = 100, pulmonaryZ = 0, mechanicalDelay = 28 } = {},
) {
  if (!Number.isFinite(period) || period < 100 || period > 4000)
    throw new RangeError("Invalid coupling period");
  if (!Number.isInteger(pulmonaryZ) || pulmonaryZ < 0 || pulmonaryZ > 30)
    throw new RangeError("Invalid pulmonary impedance");
  const end = network.duration + avOffset,
    n = 1 + Math.floor(end / step);
  const c = { ...defaults, projection, hr: 60000 / period, force, pulmonaryZ };
  const data = channels.map(() => new Float32Array(n));
  const charges = volumeLeads(network, projection);
  charges.forEach((v, k) => data[k].set(v));
  const drive = driveFromVolume(network, mechanicalDelay, period);
  const h = circuit(),
    ev = [];
  for (let t = 0; t <= end; t += period) ev.push({ t, idx: 0, kind: "p" });
  for (const b of network.events)
    if (b.captured)
      ev.push({
        t: avOffset + b.first,
        kind: b.kind === "pvc" ? "pvc" : "v",
        idx: 0,
        recovery: network.erp[0],
      });
  ev.sort((a, b) => a.t - b.t);
  let maxDrift = 0;
  for (let i = 0; i < n; i++) {
    const t = i * step;
    for (let j = 0; j < 4; j++) data[23 + j][i] = h.v[j];
    h.drive(c, pulse((t % period) - 50, 204), drive[0][i], drive[1][i]);
    for (let j = 0; j < 6; j++) data[27 + j][i] = h.p[j];
    for (let j = 0; j < 4; j++) data[33 + j][i] = h.q[j];
    maxDrift = Math.max(
      maxDrift,
      Math.abs(h.v.reduce((a, b) => a + b, 0) - 1361),
    );
  }
  return {
    start: 0,
    end,
    data,
    ev,
    log: [{ t: 0, c }],
    drive,
    network,
    maxDrift,
    volume: {
      history: network.histories,
      erp: network.erp,
      surface: graph.surfaceNodes,
      offset: avOffset,
    },
  };
}
export function runCoupled(config = {}) {
  const { duration = 3000, period, ...options } = config;
  return coupleNetwork(
    simulateVolume({ ...options, period, duration: duration - avOffset }),
    options,
  );
}
