import assert from "node:assert/strict";
import {
  ctGraph as g,
  simulateCtNetwork,
  ctActivationAt,
} from "../src/sim/ctNetwork.js";
import { ctShape, ctSignals, ctStep } from "../src/sim/ctSignal.js";
import { electrodes, field, project } from "../src/sim/model.js";
// Compare node accumulation with direct, edge-by-edge summation of electrode potentials.
function direct(r, t, mode) {
  const volt = electrodes.map(() => 0);
  const state = g.points.map((_, i) =>
    ctShape(t - ctActivationAt(r, i, t), r.erp[i]),
  );
  const cuts = new Set(g.gateEdges.map(([a, b]) => a + "-" + b));
  for (const [k, [a, b]] of g.edges.entries()) {
    if (r.cut != null && t >= r.cut && cuts.has(a + "-" + b)) continue;
    const diff = state[a] - state[b];
    if (!diff) continue;
    const mid = [35, ...g.points[a].map((x, i) => (x + g.points[b][i]) / 2)];
    const vector = g.points[b].map(
      (x, i) => (diff * (x - g.points[a][i])) / g.lengths[k],
    );
    for (const [j, p] of electrodes.entries())
      volt[j] += field(p, mid, vector, mode) / g.edges.length;
  }
  return project(volt).slice(0, 12);
}
const induced = simulateCtNetwork({ s2: 190 }),
  cut = simulateCtNetwork({ s2: 190, cut: 700 });
for (const r of [induced, cut, simulateCtNetwork()]) {
  const a = ctSignals(r),
    b = ctSignals(r, 1);
  assert.deepEqual(a.slice(0, 6), b.slice(0, 6));
  assert.notDeepEqual(a[7], b[7]);
  for (const [mode, traces] of [a, b].entries()) {
    assert.equal(traces.length, 12);
    for (const d of traces)
      assert(d.length === 801 && d.every(Number.isFinite) && d[0] === 0);
    for (const t of [8, 190, 228, 576, 698, 700, 738, 960, 1398, 1600]) {
      const expected = direct(r, t, mode);
      traces.forEach((d, k) =>
        assert(Math.abs(d[t / ctStep] - expected[k]) < 1e-12),
      );
    }
    for (let i = 0; i < 801; i++) {
      assert(Math.abs(traces[0][i] + traces[2][i] - traces[1][i]) < 1e-12);
      assert(Math.abs(traces[3][i] + traces[4][i] + traces[5][i]) < 1e-12);
    }
  }
}
const a = ctSignals(induced),
  b = ctSignals(cut);
for (let k = 0; k < 12; k++) {
  assert.deepEqual(a[k].slice(0, 350), b[k].slice(0, 350));
  assert(b[k].slice(500).every((v) => v === 0));
  assert(a[k].slice(500).some((v) => Math.abs(v) > 1e-6));
}
console.log(
  "CT traces: direct edge sums, 12 leads, two fields, three protocols, pre-cut identity and post-cut silence OK",
);
