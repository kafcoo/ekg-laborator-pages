import assert from "node:assert/strict";
import {
  avOffset,
  runCoupled,
  coupleNetwork,
  edgeMoment,
  relativeGain,
} from "../src/sim/coupled.js";
import { volumeGraph as graph, volumeActivationAt } from "../src/sim/volume.js";
import { field, project, electrodes, step } from "../src/sim/model.js";
import { ctShape } from "../src/sim/ctSignal.js";
import { indexCycles } from "../src/sim/cycle.js";

const close = (a, b, tol = 1e-6) =>
  assert(Math.abs(a - b) < tol, `${a} vs ${b}`);
const normal = runCoupled();
assert.equal(normal.ev.find((e) => e.kind === "v").t, avOffset);
assert(indexCycles(normal).every((list) => list.length >= 2));
const pvc = runCoupled({ protocol: "pvc" });
const blocked = runCoupled({ protocol: "pvc", coupling: 70 });
assert.deepEqual(normal.data, blocked.data);
assert(!blocked.network.events[2].captured);
assert(pvc.network.events[2].captured);
for (const [k, v] of normal.data.entries()) {
  const before = (avOffset + 800 + 370) / step;
  assert.deepEqual(v.slice(0, before), pvc.data[k].slice(0, before));
}
for (const r of [
  normal,
  pvc,
  runCoupled({ protocol: "lbbb" }),
  runCoupled({ protocol: "rbbb" }),
]) {
  assert(r.maxDrift < 1e-8);
  assert(r.data.every((v) => v.length === 1501 && v.every(Number.isFinite)));
  assert(r.data.slice(23, 27).every((v) => Math.min(...v) > 0));
  assert(
    r.data.slice(33).every((v) => Math.min(...v) >= 0 && Math.max(...v) > 0),
  );
  assert(
    r.drive.every((v) => Math.min(...v) >= 0 && Math.max(...v) <= 1.000001),
  );
  for (let i = 0; i < 1501; i++)
    close(r.data[0][i] + r.data[2][i], r.data[1][i]);
  if (r !== normal) {
    assert.notDeepEqual(r.data[6], normal.data[6]);
    assert.notDeepEqual(r.data[30], normal.data[30]);
  }
  console.log(r.network.protocol, r.maxDrift);
}
const late = coupleNetwork(normal.network, { mechanicalDelay: 50 });
assert.deepEqual(late.data.slice(0, 12), normal.data.slice(0, 12));
assert.notDeepEqual(late.data[30], normal.data[30]);
for (let k = 0; k < 2; k++)
  late.drive[k]
    .slice(11)
    .forEach((v, i) => close(v, normal.drive[k][i], 1e-12));
const b = coupleNetwork(pvc.network, { projection: 1 }),
  c = coupleNetwork(pvc.network, { projection: 2 });
assert.deepEqual(b.data.slice(0, 9), c.data.slice(0, 9));
assert.notDeepEqual(b.data[10], c.data[10]);
assert.deepEqual(b.data.slice(23), pvc.data.slice(23));
// Independent sum over edge gradients at a sample inside the ectopic beat.
const t = 1480,
  expected = new Float64Array(12),
  drive = [0, 0];
const states = graph.points.map((_, i) => {
  const age = t - avOffset - volumeActivationAt(pvc.network, i, t - avOffset);
  // The next electrical arrival replaces the previous contraction only
  // once its mechanical delay has elapsed.
  const at = t - avOffset - 28;
  const ms =
    (at - volumeActivationAt(pvc.network, i, at)) / (800 / 834) ** 0.55;
  if (ms > 0 && ms < 446) {
    const y =
      ms < 326
        ? (0.228 * (ms < 52 ? Math.sin((Math.PI * ms) / 104) ** 2 : 1)) /
          (0.228 + 0.772 * (1 - Math.max(0, ms - 36) / 290) ** 2.26)
        : Math.cos((Math.PI * (ms - 326)) / 240) ** 2;
    drive[graph.tags[i] - 34] += graph.weights[i] * y;
  }
  return ctShape(age, pvc.network.erp[i]);
});
for (const [a, d] of graph.edges) {
  const { source, vector } = edgeMoment(a, d);
  const w = project(electrodes.map((p) => field(p, source, vector, 2)));
  for (let k = 0; k < 12; k++)
    expected[k] += relativeGain * w[k] * (states[a] - states[d]);
}
expected.forEach((v, k) => close(c.data[k][t / step], v));
drive.forEach((v, k) => close(c.drive[k][t / step], v));
console.log("CT → 12 leads and 0D coupling OK");

// Recoupling a previously simulated network must preserve its pacing clock.
const custom = runCoupled({ period: 934 });
assert.deepEqual(coupleNetwork(custom.network).data, custom.data);
assert.equal(indexCycles(custom)[0][1].rr, 934);
assert.throws(() => coupleNetwork(custom.network, { period: 0 }), RangeError);
