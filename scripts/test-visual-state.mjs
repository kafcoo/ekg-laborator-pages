import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { defaults, preset } from "../src/sim/model.js";
import { run } from "../src/sim/engine.js";
import {
  pathProgress,
  forwardVolume,
  valveOpen,
} from "../src/sim/visualState.js";

const src = JSON.parse(
  await readFile(new URL("../assets/sim/sources.json", import.meta.url)),
);
const sample = (n) =>
  run(src, [{ t: 0, c: { ...defaults, ...preset[n] } }], 0, 6200);
const w = sample(4);
const av = (r, t) => pathProgress(r, t).av;
for (const t of [160, 1036, 1912, 3496]) {
  assert.equal(av(w, t - 30), null);
  assert.equal(av(w, t - 28), 0);
  assert.equal(av(w, t - 14), 0.5);
  assert.equal(av(w, t), 1);
  assert.equal(av(w, t + 2), null);
}
assert.equal(av(w, 980), null);
assert.equal(av(w, 2648), null);
assert.equal(av(sample(5), 1814), null);
assert.equal(av(sample(12), 2298), null);
for (const i of [6, 15, 17, 18, 19]) {
  const frame = sample(i);
  for (const e of frame.ev) assert.equal(av(frame, e.t - 14), null);
}
const r = sample(0);
assert.equal(pathProgress(r, 42, r.ev[0]).atrial, 42 / 85);
assert.equal(pathProgress(r, 196, null, r.ev[1]).ventricular, 36 / 70);
assert.equal(
  pathProgress(r, 196, null, { t: 160, kind: "pvc" }).ventricular,
  null,
);
const curve = [0, 5, 0.001, 12, 0, 8, 2];
assert.deepEqual(curve.map(valveOpen), [
  false,
  true,
  true,
  true,
  false,
  true,
  true,
]);
assert.equal(forwardVolume(curve, 1), 0);
assert.equal(forwardVolume(curve, 2), 0.01);
assert(Math.abs(forwardVolume(curve, 3) - 0.010002) < 1e-12);
assert.equal(forwardVolume(curve, 4), 0);
assert.equal(forwardVolume(curve, 6), 0.016);
assert(r.data[33][294] > 0 && r.data[33][294] < 1);
for (let n = 0; n < preset.length; n++) {
  const f = sample(n);
  for (const ch of [33, 34, 35, 36]) {
    const values = f.data[ch];
    let amount = 0;
    values.forEach((v, i) => {
      if (v === 0) amount = 0;
      assert(Math.abs(forwardVolume(values, i) - amount) < 1e-8);
      amount += v * 0.002;
    });
  }
  for (const e of f.ev.filter((e) => e.avFrom != null)) {
    assert(f.ev.some((p) => p.kind === "p" && p.t === e.avFrom));
    assert.equal(av(f, e.t - 14), 0.5);
  }
}
console.log(
  "AV timing, blocked impulses and integrated valve flows OK for all 24 scenarios",
);
