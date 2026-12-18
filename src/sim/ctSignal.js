// A linear, relative source model on the CT strip, not a whole-heart ECG.
// For an edge a→b, the dipole is (u_a-u_b) times its unit tangent.
// Collect coefficients at nodes once, including a separate set for the cut.
import { ctGraph as g } from "./ctNetwork.js";
import { field, project, electrodes } from "./model.js";
const cache = new Map();
export const ctStep = 2;
export function ctShape(age, erp) {
  if (age <= 0 || age >= erp) return 0;
  const u = Math.min(1, age / 8, (erp - age) / Math.min(55, erp * 0.5));
  return u * u * (3 - 2 * u);
}
function weights(projection) {
  if (cache.has(projection)) return cache.get(projection);
  const make = () => g.points.map(() => new Float64Array(12));
  const all = make(),
    gated = make(),
    cut = new Set(
      g.gateEdges.map(
        ([a, b]) => Math.min(a, b) * g.points.length + Math.max(a, b),
      ),
    );
  for (const [i, [a, b]] of g.edges.entries()) {
    const x = g.points[a],
      y = g.points[b],
      src = [35, ...x.map((v, k) => (v + y[k]) / 2)],
      v = x.map((n, k) => (y[k] - n) / g.lengths[i]);
    const coeff = project(electrodes.map((p) => field(p, src, v, projection)));
    const gate = cut.has(Math.min(a, b) * g.points.length + Math.max(a, b));
    for (let k = 0; k < 12; k++) {
      const scale = coeff[k] / g.edges.length;
      all[a][k] += scale;
      all[b][k] -= scale;
      if (gate) {
        gated[a][k] += scale;
        gated[b][k] -= scale;
      }
    }
  }
  const coeff = { all, gated };
  cache.set(projection, coeff);
  return coeff;
}
export function ctSignals(result, projection = 0) {
  const { all, gated } = weights(projection);
  const n = Math.floor(result.duration / ctStep) + 1;
  const traces = Array.from({ length: 12 }, () => new Float64Array(n));
  const firstCut = result.cut == null ? n : Math.ceil(result.cut / ctStep);
  for (const [node, history] of result.histories.entries()) {
    const erp = result.erp[node],
      w = all[node],
      off = gated[node];
    for (const start of history) {
      const end = Math.min(n, Math.ceil((start + erp) / ctStep));
      for (let i = Math.ceil(start / ctStep); i < end; i++) {
        const u = ctShape(i * ctStep - start, erp);
        for (let k = 0; k < 12; k++)
          traces[k][i] += u * (i < firstCut ? w[k] : w[k] - off[k]);
      }
    }
  }
  return traces;
}
