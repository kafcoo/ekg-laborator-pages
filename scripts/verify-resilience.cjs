const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createReadStream } = require("node:fs");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const { createInterface } = require("node:readline");
const { launchWebKit } = require("./launch-webkit.cjs");

const hour = process.argv.includes("--hour");
// Set in main(): the built site (dist/) served over HTTP; the simulator lives at #simulator.
let target;
const selector = (id) => "#s-" + id;
const get = (page, id) => page.locator(selector(id));
const ready = (page) => page.waitForFunction(() =>
  document.querySelector("#s-status")?.textContent.endsWith("2 ms"));
const clock = (page, time) => page.waitForFunction(
  (label) => document.querySelector("#s-clock")?.value === label,
  (time / 1000).toFixed(3) + " s",
);
const download = (page, id) => Promise.all([
  page.waitForEvent("download", { timeout: 120000 }),
  get(page, id).click(),
]).then(([file]) => file.path());
const upload = async (page, payload) => {
  await get(page, "tablibrary").click();
  await get(page, "import").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(payload)),
  });
};
const readState = async (page) => {
  await get(page, "tablibrary").click();
  return JSON.parse(await fs.readFile(await download(page, "json")));
};

async function watch(page) {
  await page.addInitScript(() => {
    const Native = window.Worker;
    const hw = window.WebGL2RenderingContext.prototype.getExtension;
    window.stats = { active: 0, peak: 0, jobs: [], contexts: 0, released: 0 };
    window.WebGL2RenderingContext.prototype.getExtension = function (key) {
      const ext = hw.call(this, key);
      if (key === "WEBGL_lose_context" && ext && !ext.tracked) {
        ext.tracked = true;
        window.stats.contexts++;
        const lose = ext.loseContext.bind(ext);
        ext.loseContext = () => {
          window.stats.released++;
          return lose();
        };
      }
      return ext;
    };
    window.Worker = class extends Native {
      constructor(...args) {
        if (window.failCreation) throw Error("Injected worker startup error");
        super(...args);
        window.stats.peak = Math.max(window.stats.peak, ++window.stats.active);
      }
      terminate() {
        window.stats.active--;
        super.terminate();
      }
      postMessage(job) {
        window.stats.jobs.push({
          id: job.id, fast: job.preview, csv: job.csv,
          hr: job.logs.at(-1).at(-1).c.hr,
        });
        if (window.failRun) {
          window.failRun = false;
          setTimeout(() => this.dispatchEvent(new Event("error")), 0);
          return;
        }
        super.postMessage(job);
      }
    };
  });
}
async function overlap(page) {
  await page.goto(target + "?lang=en#simulator");
  await ready(page);
  await get(page, "expert").check();
  await page.evaluate(() => {
    const slider = document.querySelector("#s-hr");
    for (let hr = 75; hr <= 114; hr++) {
      slider.value = hr;
      slider.dispatchEvent(new Event("input"));
    }
    slider.dispatchEvent(new Event("change"));
    if (!document.querySelector("#s-shot").disabled)
      throw Error("PNG available during pending calculation");
  });
  await ready(page);
  assert.equal(await get(page, "hr").inputValue(), "114");
  const jobs = await page.evaluate(() => window.stats.jobs);
  assert.deepEqual(jobs.slice(1).map(({ fast, hr }) => [fast, hr]), [
    [true, 75], [false, 114],
  ]);
  assert.equal(jobs.at(-1).id - jobs.at(-2).id, 40);

  await page.evaluate(() => {
    window.failRun = true;
    document.querySelector("#s-next").click();
    const slider = document.querySelector("#s-hr");
    slider.value = 116;
    slider.dispatchEvent(new Event("change"));
  });
  await page.waitForFunction(() =>
    document.querySelector("#s-status").textContent === "Computation failed");
  assert(await get(page, "shot").isDisabled());
  assert.equal(await page.evaluate(() => window.stats.active), 0);
  await get(page, "play").click();
  await ready(page);
  await get(page, "play").click();
  assert.equal(await page.evaluate(() => window.stats.active), 1);
  assert.equal(await get(page, "hr").inputValue(), "116");

  const snapshot = await page.evaluate(() => {
    const time = document.querySelector("#s-time");
    time.value = 100;
    time.dispatchEvent(new Event("input"));
    const canvas = CanvasRenderingContext2D.prototype;
    const original = canvas.fillText;
    let title, printClock;
    canvas.fillText = function (text, ...params) {
      if (text.startsWith("DVK ·")) title = text;
      original.call(this, text, ...params);
    };
    window.print = () => { printClock = document.querySelector("#s-clock").value; };
    try {
      document.querySelector("#s-shot").click();
      document.querySelector("#s-print").click();
    } finally {
      canvas.fillText = original;
    }
    return { title, printClock };
  });
  assert.match(snapshot.title, /0\.100 s$/);
  assert.equal(snapshot.printClock, "0.100 s");
  await page.emulateMedia({ media: "print" });
  assert(await get(page, "tabheart").isHidden());
  assert(await get(page, "plot").isVisible());
  assert(await get(page, "print").isHidden());
  await page.emulateMedia({ media: "screen" });
  console.log("40 previews, final calculation, worker error/retry and immediate PNG/print OK");
}

async function library(browser, page, url) {
  const { defaults, preset } = await import("../src/sim/model.js");
  const legacy = { ...defaults };
  delete legacy.pesp;
  delete legacy.pulmonaryZ;
  const sample = {
    version: 1,
    max: hour ? 3600000 : 300000,
    time: hour ? 3594246 : 294246,
    logs: [[{ t: 0, c: legacy }], [
      { t: 0, c: legacy },
      { t: 180000, c: { ...legacy, ...preset[7] } },
    ]],
  };
  await upload(page, sample);
  await ready(page);
  await clock(page, sample.time);
  const normalized = await readState(page);
  assert.deepEqual(normalized.logs, sample.logs.map((log) => log.map(
    ({ t, c }) => ({ t, c: { ...c, pesp: 0, pulmonaryZ: 0 } }),
  )));
  for (let i = 0; i < 3; i++) {
    await page.reload();
    await ready(page);
    await clock(page, sample.time);
    assert.deepEqual(await readState(page), normalized);
  }
  await get(page, "name").fill("S67 legacy");
  await get(page, "save").click();
  await page.waitForFunction(() => document.querySelector("#s-list").value === "run:S67 legacy");
  await get(page, "reset").click();
  await ready(page);
  await get(page, "tablibrary").click();
  await get(page, "load").click();
  await ready(page);
  await clock(page, sample.time);
  assert.deepEqual(await readState(page), normalized);

  const other = await browser.newPage();
  try {
    await other.goto(url + "/?lang=en#simulator");
    await ready(other);
    await upload(other, normalized);
    await ready(other);
    await clock(other, sample.time);
    assert.deepEqual(await readState(other), normalized);
  } finally {
    await other.close();
  }
  console.log("Legacy v1, 3 reloads, named restore, offline ↔ HTTP JSON and A/B timestamps OK");

  if (hour) await get(page, "long").check();
  else await get(page, "history").selectOption("300000");
  await ready(page);
  await page.evaluate(() => {
    window.failCreation = true;
    document.querySelector("#s-csv").click();
    window.failCreation = false;
  });
  assert.match(await get(page, "warn").textContent(), /CSV/);
  assert(await get(page, "csv").isEnabled());
  // Interruption on pagehide should terminate the in-flight export.
  await page.evaluate(() => {
    document.querySelector("#s-csv").click();
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
  });
  assert.equal(await page.evaluate(() => window.stats.active), 1);
  assert(await get(page, "csv").isEnabled());
  const peak = { rss: 0 };
  const measure = () => {
    const rss = execFileSync("/bin/ps", ["-axo", "rss,comm"], { encoding: "utf8" })
      .split("\n")
      .filter((line) => /WebKitWebProcess|WebKit\.WebContent/.test(line))
      .reduce((sum, line) => sum + Number(line.trim().split(/\s+/)[0]), 0);
    peak.rss = Math.max(peak.rss, rss);
    return rss;
  };
  const before = measure();
  const timer = setInterval(measure, 1000);
  let file;
  try {
    file = await download(page, "csv");
  } finally {
    clearInterval(timer);
  }
  console.log("CSV process RSS sum in KiB, before/peak/after:", before, peak.rss, measure());
  const size = (await fs.stat(file)).size;
  const { channels, run } = await import("../src/sim/engine.js");
  const src = JSON.parse(await fs.readFile("assets/sim/sources.json"));
  const expectedTimes = [0, 180000, sample.time, sample.max];
  const expectedRows = normalized.logs.map((log, branch) => new Map(
    expectedTimes.map((time) => [
      time, [branch ? "B" : "A", time, ...run(src, log, time, time)
        .data.map((d) => d[0].toFixed(4))].join(","),
    ]),
  ));
  const lines = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
  let row = -1;
  for await (const line of lines) {
    if (row === -1) assert.equal(line, ["branch", "time_ms", ...channels].join(","));
    else {
      const count = sample.max / 2 + 1;
      const branch = Number(row >= count);
      const time = (row % count) * 2;
      if (!line.startsWith((branch ? "B," : "A,") + time + ",") ||
          /NaN|Infinity|undefined/.test(line)) throw Error("Invalid CSV row " + row);
      if (expectedRows[branch].has(time))
        assert.equal(line, expectedRows[branch].get(time));
    }
    row++;
  }
  assert.equal(row, sample.max + 2);
  assert.equal(await page.evaluate(() => window.stats.active), 1);
  console.log("CSV interrupted/retried, time_ms, 8 numeric rows,", row, "rows,", size, "bytes");
}

async function lifecycle(browser, url) {
  const page = await browser.newPage();
  await watch(page);
  await page.goto(url + "/#vedeni");
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    for (let i = 0; i < 8; i++) {
      await page.evaluate(() => { location.hash = "simulator"; });
      await ready(page);
      await get(page, "tabcompare").click();
      await ready(page);
      if (await get(page, "tabvolume").isHidden()) await get(page, "more").click();
      for (const id of ["tabvolume", "tabct"]) await get(page, id).click();
      await page.evaluate(() => { location.hash = "vedeni"; });
      await get(page, "tabct").waitFor({ state: "detached" });
      const { active, contexts, released } = await page.evaluate(() => window.stats);
      assert.equal(active, 0);
      assert.equal(contexts, released);
    }
    const stats = await page.evaluate(() => window.stats);
    assert.equal(stats.contexts, 32);
    assert.deepEqual(errors, []);
    console.log("WebGL mount/unmount:", stats.contexts, "contexts;", stats.released,
      "lost on teardown; no active workers");
  } finally {
    await page.close();
  }
}

async function main() {
  const dist = path.resolve("dist");
  const server = http.createServer((req, res) => {
    const name = new URL(req.url, "http://localhost").pathname;
    const file = path.join(dist, name === "/" ? "index.html" : name);
    const types = { ".js": "application/javascript", ".html": "text/html",
      ".css": "text/css", ".json": "application/json" };
    const stream = createReadStream(file);
    stream.on("error", () => { res.statusCode = 404; res.end(); });
    res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    stream.pipe(res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  target = url + "/";
  let browser;
  try {
    browser = await launchWebKit();
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await watch(page);
    await overlap(page);
    await library(browser, page, url);
    assert.deepEqual(errors, []);
    await page.close();
    await lifecycle(browser, url);
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
