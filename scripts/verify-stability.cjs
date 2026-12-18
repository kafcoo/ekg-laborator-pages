// Run on a disposable WebKit context. The tests never touch personal experiments.
const { launchWebKit } = require("./launch-webkit.cjs");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const target = path.resolve(process.argv[2] || "DVK-3D.html");
async function audit(browser, width, lang) {
  const p = await browser.newPage({ viewport: { width, height: 820 } });
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  p.setDefaultTimeout(10000);
  const current = () =>
    p.waitForFunction(() =>
      document.querySelector("#s-status")?.textContent.includes("2 ms"),
    );
  const tab = async (k) => {
    await p.click("#s-tab" + k);
    await p.waitForFunction(
      (k) =>
        document.querySelector("#s-tab" + k).ariaPressed === "true" ||
        document.querySelector("#s-tab" + k).getAttribute("aria-pressed") ===
          "true",
      k,
    );
  };
  const clock = (t) =>
    p.waitForFunction(
      (x) =>
        document.querySelector("#s-clock").value ===
        (x / 1000).toFixed(3) + " s",
      t,
    );
  const toggle = async (k) => p.locator("#s-" + k).evaluate((el) => el.click());
  const load = async (payload) =>
    p.locator("#s-import").setInputFiles({
      name: "trial.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(payload)),
    });
  await p.goto(pathToFileURL(target).href + "?lang=en#" + lang);
  await current();
  assert.equal(await p.getAttribute("html", "lang"), lang);
  assert.deepEqual(
    await p.evaluate(() =>
      Array.from(document.querySelectorAll(".sSide label"))
        .filter(
          (el) =>
            el.clientWidth &&
            el.scrollWidth > el.clientWidth + 3 &&
            el.querySelector('input[type="range"]'),
        )
        .map((el) => el.innerText),
    ),
    [],
  );
  const actual = await p.locator("#sim").evaluate((el) => el.clientWidth);
  assert(
    actual >= Math.min(width * 0.93, 1409),
    width + "px → " + actual + "px",
  );
  for (const k of [
    "heart",
    "ecg",
    "torso",
    "hemo",
    "vector",
    "compare",
    "ptb",
    "loop",
    "volume",
    "ct",
    "library",
  ]) {
    await tab(k);
    if (k === "ecg") await toggle("extended");
    if (k === "volume") {
      assert.equal(
        await p
          .locator("#s-volGraph")
          .evaluate((el) => getComputedStyle(el).touchAction),
        "pan-y",
      );
      await p.selectOption("#s-volPlot", "hemo");
      await p.waitForTimeout(100);
      const targetTime = await p.locator("#s-volGraph").evaluate((el) => {
        const x = Math.round(el.clientWidth * 0.3);
        el.onclick({ offsetX: x, offsetY: Math.round(el.clientHeight * 0.65) });
        return 2 * Math.round((1500 * x) / (el.clientWidth * 0.59));
      });
      assert.equal(+(await p.inputValue("#s-volTime")), targetTime);
    }
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      width + " " + k + " overflow",
    );
  }
  console.log(width, lang, actual, "px, 11 tabs OK");
  if ([320, 1440].includes(width)) {
    await p.click("#s-reset");
    await current();
    await tab("heart");
    await p.click("#s-tissue");
    await p.locator(".sCallouts text:visible").first().waitFor();
    assert(
      await p.locator(".sCallouts text:visible").evaluateAll((labels) =>
        labels.every((el) => {
          const view = el.ownerSVGElement.getBoundingClientRect(),
            box = el.getBoundingClientRect();
          return box.left >= view.left - 1 && box.right <= view.right + 1;
        }),
      ),
    );
    await p.click("#s-stream");
    await p.locator("#s-time").evaluate((el) => {
      el.value = "588";
      el.dispatchEvent(new Event("input"));
    });
    await clock(588);
    assert.equal(
      await p.innerText("#s-flowRead>div:nth-child(1) b"),
      "<1 ml/s",
    );
    const heartImage = () => p.locator("#s-a").evaluate((c) => c.toDataURL());
    const setTime = async (t) => {
      await p.locator("#s-time").evaluate((el, n) => {
        el.value = n;
        el.dispatchEvent(new Event("input"));
      }, t);
      await clock(t);
    };
    await setTime(182);
    const filled = await heartImage();
    await setTime(460);
    assert(filled !== (await heartImage()));
    await setTime(182);
    assert(
      filled === (await heartImage()),
      "non-reproducible blood / geometry at 182 ms",
    );
    await p.click("#s-reset");
    await current();
    await p.selectOption("#s-case", "21");
    await current();
    await p.check("#s-diseaseMap");
    await toggle("flow");
    assert(!(await p.isChecked("#s-diseaseMap")));
    assert(!(await p.isVisible("#s-diseaseLegend")));
    await p.check("#s-diseaseMap");
    await toggle("activity");
    assert(!(await p.isChecked("#s-diseaseMap")));
    for (const n of [1, 6, 11]) await toggle("ch" + n);
    assert(await p.isChecked("#s-ch1"));
    await p.check("#s-expert");
    await p.click("#s-tissue");
    await p.check("#s-place");
    await p.click("#s-a");
    await current();
    assert.equal(await p.inputValue("#s-extra"), "2");
    console.log(width, "3D rewind and moving PVC pick OK");
    await p.click("#s-reset");
    await current();
    assert(!(await p.isChecked("#s-place")));
    await tab("library");
    await p.selectOption("#s-history", "30000");
    const { defaults, preset } = await import("../src/sim/model.js");
    const sample = {
      version: 1,
      max: 40000,
      time: 7776,
      logs: [0, 7].map((i) => [{ t: 0, c: { ...defaults, ...preset[i] } }]),
    };
    await load({ ...sample, logs: [[null]] });
    await p.waitForFunction(() =>
      /Neplatný|Invalid/.test(document.querySelector("#s-warn").textContent),
    );
    assert.equal(await p.inputValue("#s-time"), "0");
    await load(sample);
    await clock(sample.time);
    await current();
    assert.equal(await p.inputValue("#s-history"), "300000");
    assert.equal(await p.inputValue("#s-time"), String(sample.time));
    await tab("library");
    await p.check("#s-long");
    assert(await p.isDisabled("#s-history"));
    await p.uncheck("#s-long");
    await p.selectOption("#s-history", "30000");
    await current();
    await clock(10000);
    assert.equal(await p.inputValue("#s-time"), "10000");
    await p.fill("#s-name", "Test B");
    await p.click("#s-save");
    await p.waitForFunction(
      () => document.querySelector("#s-list").value === "run:Test B",
    );
    await p.fill("#s-name", "Test A");
    await p.click("#s-save");
    await p.waitForFunction(
      () => document.querySelector("#s-list").value === "run:Test A",
    );
    await p.selectOption("#s-list", "run:Test B");
    await tab("heart");
    await tab("library");
    await p.waitForTimeout(120);
    assert.equal(await p.inputValue("#s-list"), "run:Test B");
    await p.click("#s-load");
    await current();
    await clock(10000);
    await tab("library");
    assert.equal(await p.inputValue("#s-name"), "Test B");
    await p.waitForTimeout(130);
    const [file, title] = await Promise.all([
      p.waitForEvent("download"),
      p.evaluate(() => {
        const proto = CanvasRenderingContext2D.prototype,
          original = proto.fillText;
        let label = "";
        try {
          proto.fillText = function (text, ...args) {
            if (text.startsWith("DVK ·")) label = text;
            original.call(this, text, ...args);
          };
          document.querySelector("#s-png").click();
        } finally {
          proto.fillText = original;
        }
        return label;
      }),
    ]);
    assert.match(title, /A · Sinus \/ B · RBBB/);
    assert((await fs.stat(await file.path())).size > 500);
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#s-csv"),
    ]);
    const lines = (await fs.readFile(await download.path(), "utf8"))
      .trimEnd()
      .split("\n");
    assert.equal(lines.length, 30003);
    assert(lines.every((line) => line.split(",").length === 39));
    assert(lines[1].startsWith("A,10000,"));
    assert(lines[15001].startsWith("A,40000,"));
    assert(lines[15002].startsWith("B,10000,"));
    assert(lines[30002].startsWith("B,40000,"));
    assert(await p.isEnabled("#s-csv"));
    await p.evaluate(() => {
      // Simulate a worker reporting an export failure.
      const native = window.Worker;
      try {
        window.Worker = class {
          terminate() {}
          postMessage() {
            this.onmessage({ data: { error: "synthetic test" } });
          }
        };
        document.querySelector("#s-csv").click();
      } finally {
        window.Worker = native;
      }
    });
    assert(await p.isEnabled("#s-csv"));
    assert(/CSV/.test(await p.innerText("#s-warn")));
    console.log(
      width,
      "layers, history, import, save/load, PNG and CSV OK",
      title,
    );
  }
  assert.deepEqual(errors, []);
  await p.close();
}
(async () => {
  const browser = await launchWebKit();
  try {
    for (const [width, lang] of [
      [320, "cs"],
      [1440, "en"],
      [390, "en"],
      [768, "cs"],
      [1024, "en"],
    ])
      await audit(browser, width, lang);
  } finally {
    await browser.close();
  }
})();
