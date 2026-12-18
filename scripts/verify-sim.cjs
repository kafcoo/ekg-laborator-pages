const assert = require("node:assert/strict"),
  { launchWebKit } = require("./launch-webkit.cjs"),
  { createServer } = require("node:http"),
  { readFile } = require("node:fs/promises"),
  path = require("node:path");
const root = path.resolve(__dirname, "../dist");
const server = createServer(async (req, res) => {
  try {
    const name =
      new URL(req.url, "http://localhost").pathname.slice("/lab/".length) ||
      "index.html";
    const file = path.resolve(root, name);
    if (!file.startsWith(root + path.sep)) throw Error();
    const buf = await readFile(file);
    res
      .writeHead(200, {
        "Content-Type":
          {
            ".js": "text/javascript",
            ".html": "text/html;charset=utf-8",
            ".css": "text/css",
            ".json": "application/json",
          }[path.extname(file)] || "application/octet-stream",
      })
      .end(buf);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(0, "127.0.0.1", async () => {
  let b;
  try {
    b = await launchWebKit();
    for (const width of [1366, 390]) {
      const page = await b.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.setDefaultTimeout(7500);
      page.on("pageerror", (e) => {
        errors.push(e.message);
        console.log(String(e), e.stack);
      });
      page.on("console", (m) => {
        if (m.type() === "error") console.log(m.text());
      });
      const url =
        "http://127.0.0.1:" +
        server.address().port +
        "/lab/?lang=" +
        (width === 390 ? "en" : "cs") +
        "#simulator";
      const wait = async () => {
        await page.waitForFunction(() =>
          document.querySelector("#s-status")?.textContent.includes("2 ms"),
        );
        await page.waitForTimeout(240);
      };
      await page.goto(url);
      await wait();
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/sim" + width + ".png",
        });
      console.log(width, await page.locator("#s-caption").innerText());
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      const frame = async () => {
        await page.waitForTimeout(140);
        return page.locator("#s-a").evaluate((canvas) => canvas.toDataURL());
      };
      const fixedTime = await page.innerText("#s-clock");
      await page.click("#s-reference summary");
      await page.waitForSelector("#s-reference .refValues table");
      const finding = await page.innerText("#s-reference .refFinding");
      assert(finding.includes("+6 ms"), finding);
      await page.click('#s-reference [data-rate="0"]');
      assert(
        (await page.innerText("#s-reference .refFinding")).includes("-22 ms"),
      );
      await page.click('#s-reference [data-peak="r"]');
      assert((await page.innerText("#s-reference output")).startsWith("0 ms"));
      assert.equal(await page.innerText("#s-clock"), fixedTime);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await page.click("#s-reference summary");
      await page.click("#s-cohort > summary");
      await page.waitForSelector("#s-cohort svg");
      assert((await page.innerText(".coRT")).includes("-2 ms"));
      await page.click('[data-version="old"]');
      assert((await page.innerText(".coRT")).includes("+56 ms"));
      await page.selectOption("[data-record]", "12");
      await page.click('[data-version="model"]');
      assert((await page.innerText(".coRT")).includes("-45 ms"));
      await page.click(".coErrors summary");
      await page.click('[data-error="8"]');
      assert.equal(await page.inputValue("[data-channel]"), "8");
      assert.equal(await page.innerText("#s-clock"), fixedTime);
      await page.click("#s-cohort > summary");
      await page.click("#s-tabhemo");
      const peak = page.locator("#s-cycle .cy-peak").first();
      await peak.waitFor();
      assert.match(await peak.innerText(), /378[,.]8 ml\/s/);
      const peakTime = Number(await peak.getAttribute("data-time"));
      await peak.click();
      await page.waitForFunction(
        (t) =>
          document.querySelector("#s-clock").value ===
          (t / 1000).toFixed(3) + " s",
        peakTime,
      );
      assert.match(await page.innerText("#s-metrics"), /CO 5[,.]3 l\/min/);
      const phase = page.locator('#s-cycle button[data-phase="1"]').first();
      await phase.waitFor();
      const onset = Number(await phase.getAttribute("data-time"));
      await phase.click();
      await page.waitForFunction(
        (t) =>
          document
            .querySelector("#s-clock")
            .textContent.includes((t / 1000).toFixed(3)),
        onset,
      );
      await page.click("#s-tabheart");
      await page.click("#s-reset");
      await wait();
      const resetTime = await page.innerText("#s-clock");
      await page.click("#s-tabecg");
      await page.waitForTimeout(170);
      const span = async () => parseFloat(await page.innerText("#s-window"));
      const seconds25 = await span();
      await page.selectOption("#s-paper", "50");
      await page.waitForFunction(() =>
        document.querySelector("#s-scale").textContent.startsWith("50 mm/s"),
      );
      assert(Math.abs(2 * (await span()) - seconds25) <= 1);
      await page.selectOption("#s-sensitivity", "5");
      await page.waitForFunction(() =>
        document.querySelector("#s-scale").textContent.endsWith("5 mm/mV"),
      );
      assert.equal(await page.innerText("#s-clock"), resetTime);
      await page.selectOption("#s-sensitivity", "10");
      await page.selectOption("#s-paper", "25");
      await page.click("#s-tabheart");
      await page.locator("#s-plot").click({ position: { x: 52, y: 205 } });
      await page.waitForSelector("#s-parts section");
      assert.equal(await page.inputValue("#s-leadPick"), "6");
      assert.equal(await page.locator(".sContribution").count(), 4);
      await page.selectOption("#s-leadPick", "3");
      await page.waitForFunction(() =>
        document.querySelector("#s-parts").textContent.includes("aVR"),
      );
      await page.click("#s-inspector summary");
      await page.click("#s-reset");
      await wait();
      await page.click("#s-tissue");
      await page.locator(".sCallouts text:visible").first().waitFor();
      const anatomy = await frame();
      await page.uncheck("#s-pulmonary");
      assert.notEqual(anatomy === (await frame()), true);
      await page.click("#s-slice");
      const slices = new Set();
      for (const plane of ["z", "x", "y"]) {
        await page.selectOption("#s-plane", plane);
        slices.add(await frame());
      }
      assert.equal(slices.size, 3);
      assert(
        await page
          .locator("#s-a")
          .evaluate(
            (c) => c.getContext("webgl2").getContextAttributes().stencil,
          ),
      );
      await page.click("#s-cutBlood");
      assert(await page.isVisible("#s-flowRead"));
      await page.click("#s-cutBlood");
      assert(!(await page.isVisible("#s-flowRead")));
      await page.click("#s-stream");
      const jumpToStart = async () => {
        await page.locator("#s-time").evaluate((el) => {
          el.value = "210";
          el.dispatchEvent(new Event("input"));
        });
        await page.waitForFunction(() =>
          document.querySelector("#s-clock").value === "0.210 s");
      };
      for (const [j, ms] of [638, 646, 276, 340].entries()) {
        await jumpToStart();
        const cell = page.locator("#s-flowRead > div").nth(j);
        await cell.locator("button").click();
        await page.waitForFunction((ms) =>
          document.querySelector("#s-clock").value ===
            (ms / 1000).toFixed(3) + " s", ms);
        assert(Number(await cell.locator(".sOrifice").getAttribute("r")) > 0);
        assert(await cell.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      }
      await jumpToStart();
      assert.equal(await page.locator('#s-flowRead .sOrifice[r="0"]').count(), 4);
      await page.click("#s-eject");
      await page.waitForFunction(() =>
        document
          .querySelector("#s-flowRead>div:nth-child(4)")
          .classList.contains("open"),
      );
      await page.click("#s-flowSlice");
      const ejection = await frame();
      await page.click("#s-fill");
      await page.waitForFunction(() =>
        document
          .querySelector("#s-flowRead>div:nth-child(2)")
          .classList.contains("open"),
      );
      assert.notEqual(ejection === (await frame()), true);
      if (process.env.SHOTS)
        await page.locator("#s-world").screenshot({
          path: process.env.SHOTS + "/section" + width + ".png",
        });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await page.click("#s-electric");
      await page.click("#s-reset");
      await wait();
      console.log(
        width,
        "3 planes, artery toggle, filling/ejection and flow section OK",
      );
      await page.click("#s-block");
      await wait();
      assert.match(await page.innerText("#s-aName"), /RBBB/);
      const pausedAt = await page.innerText("#s-clock");
      await page.click("#s-play");
      await page.waitForTimeout(360);
      await page.click("#s-play");
      assert.notEqual(await page.innerText("#s-clock"), pausedAt);
      await page.click("#s-next");
      await page.click("#s-fork");
      await wait();
      await page.click("#s-sinus");
      await wait();
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/ab" + width + ".png",
        });
      await page.click("#s-jump");
      await page.waitForTimeout(250);
      await page.click("#s-tabtorso");
      await page.check("#s-bspm");
      await page.waitForTimeout(500);
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/body" + width + ".png",
        });
      const before = await page.innerText("#s-xyz");
      await page.locator("#s-a").click();
      await wait();
      assert.notEqual(await page.innerText("#s-xyz"), before);
      await page.check("#s-expert");
      await page.evaluate(() => {
        const el = document.querySelector("#s-vel");
        for (const val of [87, 105, 117]) {
          el.value = val;
          el.dispatchEvent(new Event("input"));
        }
        el.dispatchEvent(new Event("change"));
      });
      await wait();
      assert.equal(await page.inputValue("#s-vel"), "117");
      for (const view of ["ecg", "hemo", "vector", "library"])
        await page.click("#s-tab" + view);
      for (const id of ["json", "csv", "png"]) {
        const [dl] = await Promise.all([
          page.waitForEvent("download"),
          page.click("#s-" + id),
        ]);
        const bytes = await readFile(await dl.path());
        assert(bytes.length > 100);
        if (id === "json") {
          const snap = JSON.parse(bytes);
          assert.equal(snap.logs.length, 2);
          assert.equal(snap.logs[1].at(-1).c.vel, 117);
        }
        if (id === "csv") assert(bytes.toString().includes("B,0,"));
      }
      await page.fill("#s-name", "trial");
      await page.click("#s-save");
      await page.waitForFunction(
        () => document.querySelector("#s-list").options.length === 1,
      );
      await page.click("#s-load");
      await wait();
      await page.selectOption("#language-select", width === 390 ? "cs" : "en");
      await page.waitForFunction(
        () =>
          document.documentElement.lang === (innerWidth === 390 ? "cs" : "en"),
      );
      await wait();
      assert.equal(await page.inputValue("#s-vel"), "117");
      await page.click('#nav a[href="#vedeni"]');
      await page.waitForSelector("#conduction-map");
      await page.click('#nav a[href="#simulator"]');
      await wait();
      assert.deepEqual(errors, []);
      await page.close();
    }
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await b?.close();
    server.close();
  }
});
