import { anatomicalSurface, anatomicalIndex } from "../src/sim/scene.js";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Vector3, BufferGeometry, BufferAttribute } from "../src/sim/three.js";
import {
  strain,
  deformation,
  bindMotion,
  movePoint,
  valves,
  opening,
  leaflet,
} from "../src/sim/mechanics.js";
import { localActivation } from "../src/sim/visualState.js";
import { defaults, preset, delay } from "../src/sim/model.js";
import { hemoRanges } from "../src/sim/plots.js";
import { run } from "../src/sim/engine.js";
const read = (n) => readFile(new URL("../assets/sim/" + n, import.meta.url));
const src = JSON.parse(await read("sources.json"));
const simulate = (c) => run(src, [{ t: 0, c: { ...defaults, ...c } }], 0, 3200);
const sinus = simulate({});
const state = (t) => strain((k) => sinus.data[k][t / 2], true);
const limits = Array.from({ length: 16 }, (_, i) =>
  [0, 1, 2, 3].map((j) => (i & (1 << j) ? 0.08 : -0.2)),
);
assert.equal(
  strain(() => 0, false),
  null,
);
for (const [j, [centre, normal, r, count]] of valves.entries()) {
  const axis = new Vector3(...normal).normalize();
  const tangent = new Vector3(1, 0, 0).cross(axis).normalize();
  for (let i = 0; i < 36; i++) {
    const point = tangent
      .clone()
      .applyAxisAngle(axis, (i * Math.PI) / 18)
      .multiplyScalar(r)
      .add(new Vector3(...centre));
    for (const s of limits)
      assert(movePoint(point.clone(), s).distanceTo(point) < 1e-8);
  }
  assert.equal(opening(0, j), 0);
  assert(
    opening(55, j) < opening(250, j) &&
      opening(250, j) < opening(1100, j) &&
      opening(1100, j) < 1,
  );
  for (const q of [0, 5, 55, 500, 1500]) {
    const o = opening(q, j);
    for (let m = 0; m <= 6; m++) {
      const a = new Vector3(...leaflet(r, count, m / 6, Math.PI / count, o));
      const b = new Vector3(
        ...leaflet(r, count, m / 6, -Math.PI / count, o),
      ).applyAxisAngle(new Vector3(0, 0, 1), (2 * Math.PI) / count);
      assert(a.distanceTo(b) < 1e-8);
    }
    assert(Math.abs(leaflet(r, count, 0, 0, o)[0] - r) < 1e-8);
    if (!q) assert.equal(leaflet(r, count, 1, 0, o)[0], 0);
  }
}
const a = new Vector3(),
  b = new Vector3(),
  c = new Vector3(),
  before = new Vector3(),
  after = new Vector3();
function face(v, idx, k, normal) {
  a.fromArray(v, 3 * idx[k]);
  b.fromArray(v, 3 * idx[k + 1]);
  c.fromArray(v, 3 * idx[k + 2]);
  return normal.crossVectors(b.sub(a), c.sub(a));
}
let count = 0;
for (const [tag, [n, m]] of Object.entries(
  JSON.parse(await read("mesh.json")),
)) {
  if (tag === "2") continue;
  const bin = await read(tag + ".bin");
  const raw = new Float32Array(bin.buffer, bin.byteOffset, n * 3),
    original = new Uint32Array(bin.buffer, bin.byteOffset + 12 * n, 3 * m);
  const x = anatomicalSurface(+tag, raw, original);
  const f = anatomicalIndex(+tag, original);
  const apply = deformation(x),
    y = x.slice(),
    z = x.slice();
  apply(y, state(182));
  apply(z, state(460));
  let avg = 0,
    peak = 0;
  for (let i = 0; i < x.length; i += 3) {
    const d = a.fromArray(y, i).distanceTo(b.fromArray(z, i));
    avg += d / n;
    peak = Math.max(peak, d);
    assert(movePoint(c.fromArray(x, i), state(460)).distanceTo(b) < 0.00002);
  }
  console.log(tag, "mean/max shift (mm)", avg.toFixed(2), peak.toFixed(2));
  assert(peak > 0 && peak < 12);
  let flipped = 0;
  for (const s of [...limits, state(182), state(460)]) {
    apply(y, s);
    for (let k = 0; k < f.length; k += 3) {
      face(x, f, k, before);
      face(y, f, k, after);
      if (before.lengthSq() > 1e-10 && before.dot(after) <= 0) flipped++;
      count++;
    }
  }
  assert.equal(flipped, 0, "face reversal on " + tag);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(x.slice(), 3));
  g.setIndex(new BufferAttribute(f, 1));
  g.computeVertexNormals();
  const update = bindMotion(g);
  update(state(460));
  update(state(182));
  update(state(460));
  assert.deepEqual(g.attributes.position.array, z);
  assert(g.attributes.normal.array.every(Number.isFinite));
  const rendered = g.attributes.normal.array.slice();
  g.computeVertexNormals();
  for (let i = 0; i < rendered.length; i += 3) {
    const dot = a
      .fromArray(rendered, i)
      .dot(b.fromArray(g.attributes.normal.array, i));
    if (a.lengthSq() > 0.5 && b.lengthSq() > 0.5) assert(dot > 0.9999);
  }
  update(null);
  assert.deepEqual(g.attributes.position.array, x);
}
console.log(count, "face checks");
const early = simulate({ extra: 2, every: 2, coupling: 35 });
const pvc = early.ev.find((e) => e.kind === "pvc");
const events = early.ev.filter((e) => e.kind !== "p" && e.t <= pvc.t);
const local = (t) =>
  localActivation(events, early.log, t, 35, 52, -20, 20, 0.85, 0.85, {});
const prior = local(pvc.t - 2);
assert(prior.age > 0 && prior.age < prior.recovery + 50);
assert.equal(local(pvc.t).age, prior.age + 2);
const arrival =
  pvc.t + delay(35, 52, -20, 20, early.log[0].c, "pvc", 0.85, 0.85);
assert(Math.abs(local(Math.ceil(arrival)).age) < 1);
console.log("PVC", pvc.t, "previous age", prior.age, "new arrival", arrival);
for (const p of preset) {
  const other = simulate(p),
    frames = [sinus, other],
    ranges = hemoRanges(frames);
  for (const r of frames)
    for (const [k, name] of [
      [35, "flow"],
      [36, "flow"],
      [30, "left"],
      [31, "left"],
      [29, "right"],
      [25, "volume"],
      [26, "volume"],
      [28, "atrial"],
    ]) {
      assert(Math.max(...r.data[k]) < ranges[name]);
    }
}
console.log("All 24 presets covered by common A/B circulation scales");
