const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { launchWebKit } = require("./launch-webkit.cjs");

const seconds = Number(process.argv[3] || 20);
assert(Number.isSafeInteger(seconds) && seconds >= 10);
const target = pathToFileURL(path.resolve(process.argv[2] || "DVK-3D.html")).href;
const rss = () => execFileSync("/bin/ps", ["-axo", "rss,comm"], { encoding: "utf8" })
  .split("\n")
  .filter((line) => /WebKitWebProcess|WebKit\.WebContent/.test(line))
  .map((line) => Number(line.trim().split(/\s+/)[0]))
  .reduce((a, b) => a + b, 0);
const audit = async (browser) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const Native = window.Worker;
    const measurements = window.measurements = { jobs: [], frames: [], worker: 0 };
    window.Worker = class extends Native {
      constructor(...params) {
        super(...params);
        measurements.worker++;
      }
      postMessage(job) {
        const start = performance.now();
        this.addEventListener("message", () =>
          measurements.jobs.push(performance.now() - start), { once: true });
        super.postMessage(job);
      }
    };
  });
  const status = () => page.waitForFunction(() =>
    document.querySelector("#s-status")?.textContent.endsWith("2 ms"));
  await page.goto(target + "?lang=en");
  await status();
  await page.click("#s-tabcompare");
  await status();
  await page.evaluate(() => {
    const clock = document.querySelector("#s-clock");
    const values = window.measurements;
    values.last = clock.value;
    const raf = window.requestAnimationFrame.bind(window);
    let last = performance.now();
    function sample(now) {
      if (clock.value !== values.last) {
        values.frames.push(now - last);
        values.last = clock.value;
        last = now;
      }
      raf(sample);
    }
    raf(sample);
  });
  await page.click("#s-play");
  const started = Date.now();
  const interval = seconds > 60 ? 30000 : 10000;
  for (let remaining = seconds * 1000; remaining > 0; remaining -= interval) {
    await new Promise((resolve) => setTimeout(resolve, Math.min(interval, remaining)));
    const m = await page.evaluate(() => {
      const { jobs, frames, worker } = window.measurements;
      return { jobs: jobs.splice(0), frames: frames.splice(0), worker,
        time: document.querySelector("#s-clock").value };
    });
    function summary(samples) {
      const sorted = samples.sort((a, b) => a - b);
      const percentile = (p) => Math.round(sorted[Math.ceil(sorted.length * p) - 1] * 10) / 10;
      return sorted.length ? [sorted.length, percentile(.5), percentile(.95), percentile(1)] : [];
    }
    assert.equal(m.worker, 1);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ wallSec: (Date.now() - started) / 1000,
      workerMs: summary(m.jobs), renderMs: summary(m.frames), worker: m.worker,
      time: m.time, allWebContentRssKiB: rss() }));
    if (m.time === "3600.000 s" && remaining > interval) {
      // The application ends each run at one simulated hour.
      await page.click("#s-reset");
      await status();
      await page.click("#s-tabcompare");
      await status();
      await page.click("#s-play");
    }
  }

  // Inject a 60 s timestamp gap on a single frame, without sleeping the Mac.
  if ((await page.getAttribute("#s-play", "aria-label")) === "Play")
    await page.click("#s-play");
  const jump = await page.evaluate(() => new Promise((resolve) => {
    const original = window.requestAnimationFrame;
    const clock = document.querySelector("#s-clock");
    const before = parseFloat(clock.value);
    window.requestAnimationFrame = (cb) =>
      original.call(window, (ms) => cb(ms + 60000));
    setTimeout(() => resolve({
      first: window.measurements.firstAfterGap,
      advance: parseFloat(clock.value) - before,
    }), 400);
    const observer = new MutationObserver(() => {
      const advance = parseFloat(clock.value) - before;
      if (advance > 0) {
        window.measurements.firstAfterGap = advance;
        observer.disconnect();
      }
    });
    observer.observe(clock, { subtree: true, childList: true, characterData: true });
  }));
  assert(jump.first > 0 && jump.first <= 0.15, JSON.stringify(jump));
  assert(jump.advance > jump.first && jump.advance < 1, JSON.stringify(jump));
  console.log("Injected 60 s frame gap, model advance in seconds:", jump);
  await page.close();
};
(async () => {
  const browser = await launchWebKit();
  try {
    await audit(browser);
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
