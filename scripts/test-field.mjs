import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { run } from "../src/sim/engine.js";
import { inspectLead } from "../src/sim/inspect.js";
import { check, defaults, preset } from "../src/sim/model.js";
const src = JSON.parse(
  readFileSync(new URL("../assets/sim/sources.json", import.meta.url)),
);
assert(!check({ ...defaults, projection: 3 }));
assert(check(defaults));
for (const [i, p] of preset.entries()) {
  const log = [{ t: 0, c: { ...defaults, ...p } }],
    alt = [{ t: 0, c: { ...defaults, ...p, projection: 1 } }];
  const a = run(src, log, 0, 6500),
    b = run(src, alt, 0, 6500);
  const c = run(
    src,
    [{ t: 0, c: { ...defaults, ...p, projection: 2 } }],
    0,
    6500,
  );
  assert.deepEqual(c.ev, b.ev);
  assert.deepEqual(c.data.slice(0, 9), b.data.slice(0, 9));
  assert.deepEqual(c.data.slice(20), b.data.slice(20));
  assert.notDeepEqual(c.data[11], b.data[11]);
  assert.deepEqual(a.ev, b.ev);
  assert.deepEqual(a.data.slice(0, 6), b.data.slice(0, 6));
  assert.deepEqual(a.data.slice(20), b.data.slice(20));
  assert.notDeepEqual(a.data[7], b.data[7]);
  for (const k of [1, 6, 7, 9, 10, 11, 19]) {
    for (const time of [180, 210, 270, 2190, 2202, 2312, 2356]) {
      const d = inspectLead(src, b, time, k);
      const lateral = inspectLead(src, c, time, k);
      assert(Math.abs(lateral.p - lateral.q - lateral.voltage) < 1e-5);
      assert(Math.abs(d.p - d.q - d.voltage) < 1e-5, "lead decomposition " + i);
    }
  }
  if ([0, 7, 11, 12].includes(i)) {
    const changes = [...log, { t: 2200, c: alt[0].c }];
    const history = {};
    const r = run(src, changes, 0, 6500, false, history);
    assert.deepEqual(r.data[7].slice(0, 1100), a.data[7].slice(0, 1100));
    assert.deepEqual(r.data[7].slice(1100), b.data[7].slice(1100));
    const slice = run(src, changes, 5200, 6500, false, history);
    assert.deepEqual(
      slice.data,
      r.data.map((d) => d.slice(2600)),
    );
  }
}
console.log(
  "All 24 presets: fields A/B/C event, limb, vector and hemodynamic identity; live lead inspection and checkpoint replay passed",
);
