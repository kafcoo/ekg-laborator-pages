import { once } from "node:events";
import { readFile } from "node:fs/promises";
import * as T from "../src/sim/three.js";

const sourceFile = new URL("../src/sim/flow3d.js", import.meta.url);
const source = await readFile(process.argv[2] || sourceFile, "utf8");
// Preserve the original IDs for rest and the two uniform states. Remaining
// states use bit order RA, LA, RV, LV, with a set bit meaning expansion.
const strains = [null, Array(4).fill(-.2), Array(4).fill(.08)];
for (let mask = 1; mask < 15; mask++) {
  strains.push(Array.from({ length: 4 }, (_, j) => mask & (1 << j) ? .08 : -.2));
}
const flow = [1, 250, 650];
const modes = [[0, 0]];
for (const spread of [.6, 1]) {
  for (let k = 0; k < 24; k++) modes.push([k * Math.PI / 12, spread]);
}
async function writeRows(rows) {
  if (!process.stdout.write(rows.map(row => row.join(",")).join("\n") + "\n")) {
    await once(process.stdout, "drain");
  }
}
const sample = { f: 0, angle: 0, spread: 0, q: 0, phase: 0, results: null };
globalThis.lumenSample = sample;
// Keep placement and valve logic. Substitute the particle coordinates with
// deterministic samples and skip display-mesh updates and GPU instance writes.
let instrumented = source.replaceAll(/from "(\.\/[^"]+)"/g,
  (_, url) => `from "${new URL(url, sourceFile)}"`);
for (const [before, after] of [
  ["export function createFlow", "const sample = globalThis.lumenSample;\nexport function createFlow"],
  ["const q = val(33 + j);", "const q = sample.q;"],
  ["columnMotion[j](strain)", "void 0"],
  ["poolMotion[j](strain);", ""],
  ["k < pts.length", "sample.q === 0 && k < pts.length"],
  ["const a = t * 0.003 + k * 3.61;", "const a = sample.phase;"],
  ["for (let k = 0; k < 90; k++)", "for (let k = 0; k < 1; k++)"],
  [/const f = .*?;/, "const f = sample.f;"],
  [/const angle = .*?;/, "const angle = sample.angle;"],
  ["const spread = Math.sqrt((k * 0.7561) % 1);", "const spread = sample.spread;"],
  ["(1.2 + 0.22 * Math.sin(k * 1.34))", "1.42"],
  ["size = passiveSize(matrix.position, size, bright ? index : -1);", `
    // For the background, retain even the parts masked near the valves.
    if (bright) size = passiveSize(matrix.position, size, index);
    const { x, y, z } = matrix.position;
    sample.results.push([bright ? sample.f * 2 : id / 3, index, x, y, z, size]);
    return;`],
]) {
  const replacement = instrumented.replace(before, after);
  if (replacement === instrumented) throw new Error(`Runtime capture failed at ${before}`);
  instrumented = replacement;
}
const { createFlow } = await import("data:text/javascript;base64," + Buffer.from(instrumented).toString("base64"));
const draw = createFlow(new T.Group(), {}, new T.Plane());
const state = { start: 0, data: Array.from({ length: 37 }, () => [0]) };
const opts = {flow: true, motion: true, vessels: true, pulmonary: true};
for (const [s, strain] of strains.entries()) {
  for (const q of flow) {
    const report = [];
    sample.q = q;
    for (let i = 0; i <= 240; i++) {
      sample.f = Math.min(119.999999, i / 2);
      for (const [angle, spread] of modes) {
        sample.angle = angle;
        sample.spread = spread;
        sample.results = [];
        draw(state, 0, opts, strain);
        if (sample.results.length !== 4) throw new Error("Missing path in capture");
        for (const [, ...row] of sample.results) report.push([s, q, i, spread, ...row]);
      }
    }
    await writeRows(report);
  }
  const report = [];
  sample.q = 0;
  let poolCount;
  for (let k = 0; k < 80; k++) {
    sample.phase = k * Math.PI / 8;
    sample.results = [];
    draw(state, 0, opts, strain);
    poolCount ??= sample.results.length;
    if (!poolCount || sample.results.length !== poolCount) throw new Error("Missing pool samples");
    for (const row of sample.results) report.push([s, 0, row[0], 0, ...row.slice(1)]);
  }
  await writeRows(report);
}
