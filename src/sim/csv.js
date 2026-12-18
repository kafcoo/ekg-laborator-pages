import { channels, run } from "./engine.js";
import { step } from "./model.js";

// Process a single branch and bounded time window at once. Both endpoints
// of run() are inclusive, so the next block begins one sample after "to".
export function* csvParts(src, logs, start, end) {
  const blockMs = 30000;
  const encoder = new TextEncoder();
  const total = logs.length * ((end - start) / step + 1);
  let rows = 0;
  for (const [branch, log] of logs.entries()) {
    const history = {};
    for (let from = start; from <= end; from += blockMs) {
      const to = Math.min(end, from + blockMs - step);
      const { data } = run(src, log, from, to, false, history);
      const lines = rows ? [] : ["branch,time_ms," + channels.join(",")];
      for (let i = 0; i < data[0].length; i++) {
        lines.push(
          (branch ? "B," : "A,") +
            (from + i * step) +
            "," +
            data.map((column) => column[i].toFixed(4)).join(","),
        );
      }
      rows += data[0].length;
      yield { bytes: encoder.encode(lines.join("\n") + "\n"), rows, total };
    }
  }
}
