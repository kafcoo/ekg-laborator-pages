import { csvParts } from "./csv.js";
import { run } from "./engine.js";
const histories = [{}, {}];
const sources = fetch(
  new URL("../../assets/sim/sources.json", import.meta.url),
).then((r) => r.json());
self.onmessage = async ({ data: { id, logs, start, end, preview, csv } }) => {
  try {
    const src = await sources;
    if (csv) {
      for (const part of csvParts(src, logs, start, end)) {
        self.postMessage(part, [part.bytes.buffer]);
      }
      return;
    }
    const results = logs.map((log, i) =>
      run(src, log, start, end, preview, histories[i]),
    );
    self.postMessage(
      { id, results, preview },
      results.flatMap((r) => r.data.map((d) => d.buffer)),
    );
  } catch (e) {
    self.postMessage({ id, error: String(e) });
  }
};
