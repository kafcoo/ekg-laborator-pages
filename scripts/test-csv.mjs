import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { csvParts } from "../src/sim/csv.js";
import { channels, run } from "../src/sim/engine.js";
import { defaults, preset } from "../src/sim/model.js";

const src = JSON.parse(
  await readFile(new URL("../assets/sim/sources.json", import.meta.url)),
);
const entry = (t, i) => ({ t, c: { ...defaults, ...preset[i] } });
const logs = [
  [entry(0, 0), entry(30000, 7), entry(60000, 12)],
  [entry(0, 12), entry(30000, 8), entry(55000, 1)],
];
for (const [start, end] of [
  [0, 0],
  [0, 60000],
  [1104, 31422],
]) {
  const rows = Array.from(csvParts(src, logs, start, end));
  assert.equal(rows.at(-1).rows, rows.at(-1).total);
  const csv = Buffer.concat(rows.map((p) => p.bytes))
    .toString("utf8")
    .trimEnd()
    .split("\n");
  assert.equal(csv[0], "branch,time_ms," + channels.join(","));
  let n = 1;
  for (const [k, log] of logs.entries()) {
    const full = run(src, log, start, end);
    for (let i = 0; i < full.data[0].length; i++) {
      const expected = [
        k ? "B" : "A",
        start + i * 2,
        ...full.data.map((d) => d[i].toFixed(4)),
      ].join(",");
      assert.equal(csv[n++], expected);
    }
  }
  assert.equal(csv.length, n);
  console.log("CSV", start, end, n - 1, "rows match full simulation");
}

if (process.argv.includes("--hour")) {
  const longLogs = [0, 7].map((i) => [
    { t: 0, c: { ...defaults, ...preset[i] } },
  ]);
  let blocks = 0,
    totalBytes = 0,
    rows = 0;
  for (const part of csvParts(src, longLogs, 0, 3600000)) {
    const text = Buffer.from(part.bytes.buffer).toString();
    const count = text.split("\n").length - 1 - (blocks === 0 ? 1 : 0);
    assert.equal(rows + count, part.rows);
    const which = rows >= 1800001 ? "B" : "A";
    const ms = (rows % 1800001) * 2;
    assert(
      text.startsWith(
        (blocks ? "" : text.slice(0, text.indexOf("\n") + 1)) +
          which +
          "," +
          ms +
          ",",
      ),
    );
    assert(!/NaN|Infinity|undefined/.test(text));
    blocks++;
    rows += count;
    totalBytes += part.bytes.byteLength;
  }
  assert.equal(rows, 3600002);
  console.log({
    blocks,
    totalBytes,
    rows,
    maxRSS: process.resourceUsage().maxRSS,
  });
}
