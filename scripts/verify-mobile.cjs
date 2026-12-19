const assert = require("node:assert/strict");
const path = require("node:path");
const http = require("node:http");
const { createReadStream } = require("node:fs");
const { launchWebKit } = require("./launch-webkit.cjs");

// Set in the runner: the built site (dist/) served over HTTP; the simulator lives at #simulator.
let target;
const layouts = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 667, height: 375 },
];
const tabs = [
  "heart", "ecg", "torso", "hemo", "vector", "compare",
  "ptb", "loop", "volume", "ct", "library",
];

async function layoutIssues(page, viewport) {
  return page.evaluate(({ width }) => {
    const issues = [];
    if (document.documentElement.scrollWidth > width + 1 || innerWidth > width + 1)
      issues.push("horizontal document overflow");
    for (const element of document.querySelectorAll(
      "#sim :is(button,select,summary,label,.cy-phases span,.sViewport > b)",
    )) {
      if (!element.getClientRects().length || !element.clientWidth) continue;
      const rect = element.getBoundingClientRect();
      if (rect.left < -1 || rect.right > width + 1 ||
          element.scrollWidth > element.clientWidth + 2) {
        issues.push(
          (element.id || element.localName) + " " + element.textContent.trim().slice(0, 60),
        );
      }
    }
    for (const element of document.querySelectorAll(
      "#sim :is(.sTabs,.sRail,.sCam,#s-modes,#s-sliceBar,#s-actionsFlow,#s-paperBar,.dvLab) :is(button,select), #sim #s-flowRead button",
    )) {
      if (!element.getClientRects().length) continue;
      const { width, height } = element.getBoundingClientRect();
      if (height < 44 || width < 40)
        issues.push((element.id || element.localName) + " compact touch target");
    }
    const ctTrace = document.querySelector("#sim .ctFull");
    if (ctTrace?.getClientRects().length) {
      const viewBox = ctTrace.viewBox.baseVal;
      for (const label of ctTrace.querySelectorAll("text")) {
        const { x, y, width, height } = label.getBBox();
        if (x < viewBox.x - 1 || x + width > viewBox.x + viewBox.width + 1 ||
            y < viewBox.y - 1 || y + height > viewBox.y + viewBox.height + 1)
          issues.push("CT axis · " + label.textContent);
      }
    }
    return issues;
  }, viewport);
}

async function audit(browser, lang, viewport) {
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true });
  const errors = [];
  const problems = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(10000);
  const el = (key) => page.locator("#s-" + key);
  const tap = (key) => el(key).tap();
  try {
    await page.goto(target + "?lang=" + lang + "#simulator");
    await page.waitForFunction(
      () => document.querySelector("#s-status")?.textContent.includes("2 ms"),
    );
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    // + "Advanced" toggle and the hidden "Start here" re-open button
    assert.equal(await page.locator("#sim .sTabs button").count(), tabs.length + 2);
    await page.evaluate(() => {
      document.querySelector("#s-expert").addEventListener("touchstart", (event) => {
        if (event.isTrusted) event.currentTarget.dataset.touchTest = "received";
      }, { once: true });
    });
    await tap("expert");
    assert.equal(await el("expert").getAttribute("data-touch-test"), "received");
    assert(await el("advanced").isVisible());

    for (const tab of tabs) {
      if (await el("tab" + tab).isHidden()) await tap("more");
      await tap("tab" + tab);
      assert.equal(await page.locator("#sim").getAttribute("data-tab"), tab);
      assert.equal(await page.locator("#sim .sTabs [aria-pressed=true]").count(), 1);
      assert.equal(await el("tab" + tab).getAttribute("aria-pressed"), "true");
      if (tab === "heart") {
        await tap("tissue");
        if ((await el("nameToggle").getAttribute("aria-pressed")) === "false")
          await tap("nameToggle");
        await el("world").locator(".sCallouts text:visible").first().waitFor();
        await tap("right");
        await tap("slice");
        await tap("cutBlood");
        assert(await el("flowRead").isVisible());
        await el("flowRead").locator("button").first().tap();
      }
      if (tab === "ecg") {
        await tap("inspector > summary");
        await el("extended").evaluate((control) => {
          control.closest("details").open = true;
        });
        await tap("extended");
        assert(await page.locator("#sim.extended").count());
        await el("plot").tap({ position: { x: 65, y: 120 } });
        assert.equal(await el("plot").evaluate((c) => getComputedStyle(c).touchAction), "pan-y");
      }
      if (tab === "torso") {
        assert(await el("pin").isVisible());
        await tap("bspm");
      }
      if (tab === "hemo") await el("cycle").locator(".cy-peak").first().tap();
      if (tab === "compare") assert(await el("viewB").isVisible());
      if (tab === "ptb") await el("ptb").locator("[data-lead]").last().tap();
      if (tab === "loop") await el("loop").locator("[data-begin]").tap();
      if (tab === "volume") await tap("volHome");
      if (tab === "ct") await el("ct").locator("[data-detail]").tap();
      if (tab === "library") await el("name").fill("A".repeat(80));
      const findings = await layoutIssues(page, viewport);
      if (findings.length) problems.push(tab + " · " + [...new Set(findings)].join(", "));
    }

    await tap("tabheart");
    await el("tabecg").focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("#sim").getAttribute("data-tab"), "ecg");
    assert.equal(await page.evaluate(() => document.activeElement.id), "s-tabecg");
    assert.deepEqual(errors, []);
    return problems;
  } finally {
    await page.close();
  }
}

(async () => {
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
  target = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await launchWebKit();
  const failures = [];
  try {
    for (const lang of ["cs", "en"]) {
      for (const viewport of layouts) {
        const name = `${lang} ${viewport.width}×${viewport.height}`;
        const problems = await audit(browser, lang, viewport);
        if (problems.length) failures.push(name + "\n  " + problems.join("\n  "));
        else console.log(`✓ ${name} · ${tabs.length} záložek, dotyková emulace a klávesnice`);
      }
    }
    assert.equal(failures.length, 0, failures.join("\n"));
  } finally {
    await browser.close();
    server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
