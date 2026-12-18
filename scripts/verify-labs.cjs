const { launchWebKit } = require("./launch-webkit.cjs"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url"),
  path = require("node:path");
(async () => {
  const b = await launchWebKit();
  try {
    for (const width of [1366, 390]) {
      const p = await b.newPage({ viewport: { width, height: 980 } }),
        errors = [];
      p.on("pageerror", (m) => {
        errors.push(m.message);
        console.log(m.message);
      });
      p.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 170));
      });
      await p.goto(
        pathToFileURL(path.resolve(process.argv[2] || "DVK-3D.html")).href +
          (width < 500 ? "#en" : "#cs"),
      );
      p.setDefaultTimeout(5800);
      const wait = async () =>
        p.waitForFunction(
          () =>
            document.querySelector("#s-status")?.textContent.includes("2 ms"),
          null,
          { timeout: 8500 },
        );
      const shot = async (id, name) => {
        if (process.env.SHOTS)
          await p.locator(id).screenshot({
            path: path.join(process.env.SHOTS, name + width + ".png"),
          });
      };
      const checkWidth = async () =>
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      await wait();
      const time = await p.innerText("#s-clock");
      const panels = () =>
        p.evaluate(() =>
          ["s-layers", "s-pads"].map((id) => document.getElementById(id).open),
        );
      const originalPanels = await panels();
      await p.click("#s-tabtorso");
      assert.deepEqual(await panels(), [false, true]);
      await p.click("#s-tabvector");
      assert.deepEqual(await panels(), originalPanels);
      assert(await p.isChecked("#s-vector"));
      await p.click("#s-tabheart");
      assert(!(await p.isChecked("#s-vector")));
      await p.check("#s-vector");
      await p.click("#s-tabvector");
      await p.click("#s-tabheart");
      assert(await p.isChecked("#s-vector"));
      await p.uncheck("#s-vector");
      await p.click("#s-tabptb");
      await p.click('#s-ptb [data-group="2"]');
      await p.click('#s-ptb [data-lead="7"]');
      const stats = () => p.innerText(".ptbPlot .loopNumbers");
      console.log(width, await stats());
      assert(/0[,.]150/.test(await stats()));
      await p.selectOption("#s-ptb select", "1");
      assert(/0[,.]829/.test(await stats()));
      await p.locator(".ptbPlot svg").click({ position: { x: 120, y: 62 } });
      await p.locator("#s-ptb input").evaluate((el) => {
        el.value = "0";
        el.dispatchEvent(new Event("input"));
      });
      await p.click('#s-ptb [data-set="1"]');
      await p.click('#s-ptb [data-field="1"]');
      await p.selectOption("#s-ptb select", "0");
      assert(/1[,.]388/.test(await stats()));
      assert(/2[,.]919/.test(await stats()));
      await p.click('#s-ptb [data-set="2"]');
      await p.click('#s-ptb [data-field="2"]');
      await p.click('#s-ptb [data-lead="10"]');
      assert(/0[,.]585/.test(await p.innerText(".ptbCompare .picked")));
      await shot("#s-ptb", "ptb");
      await checkWidth();
      await p.click("#s-tabloop");
      await p.waitForSelector("path[data-cell]");
      assert.equal(await p.locator("path[data-cell]").count(), 300);
      await p.click('[data-at="710"]');
      assert.equal(await p.textContent(".loopCount"), "1");
      await p.click('[data-at="1190"]');
      assert.equal(await p.textContent(".loopCount"), "2");
      await p.click('[data-mode="control"]');
      assert.equal(await p.locator('[data-at="710"]').count(), 0);
      await p.click('[data-mode="terminate"]');
      await p.click('[data-at="854"]');
      await p.click("#s-loop [data-reset]");
      await p.selectOption("[data-probe]", "1");
      await p.selectOption("[data-lane]", "4");
      await p.click("[data-sweep]");
      await p.waitForSelector('[data-outcome="3"]');
      assert((await p.innerText('[data-outcome="3"]')).includes("200–260"));
      await p.click('[data-outcome="0"]');
      assert.equal(await p.locator('[data-at="710"]').count(), 0);
      await p.click('[data-outcome="3"]');
      assert.equal(await p.locator('[data-at="710"]').count(), 1);
      await p.selectOption("[data-lane]", "2");
      await p.click("[data-run]");
      await p.waitForTimeout(300);
      await p.click("[data-run]");
      assert(Number(await p.inputValue("#s-loop [data-time]")) > 290);
      await p.click('[data-at="710"]');
      await shot("#s-loop", "loop");
      await checkWidth();
      await p.locator('[data-key="couplingMs"]').evaluate((input) => {
        input.value = "190";
        input.dispatchEvent(new Event("input"));
      });
      assert.equal(await p.locator('[data-at="710"]').count(), 0);
      await p.click("#s-tabct");
      await p.waitForSelector("#s-ct [data-jump]");
      assert.equal(await p.locator("#s-ct [data-jump]").count(), 5);
      await p.locator("#s-ct [data-jump]").nth(2).click();
      assert.equal(await p.inputValue("#s-ct [data-time]"), "576");
      await shot("#s-ct", "ctlab");
      await checkWidth();
      await p.click("#s-ct [data-detail]");
      await p.click('#s-ct [data-k="7"]');
      await p.click('#s-ct [data-mode="2"]');
      assert.equal(await p.locator("#s-ct [data-jump]").count(), 4);
      await p.selectOption("#s-ct select", "1");
      await p.locator(".ctFull").click({ position: { x: 105, y: 42 } });
      await shot("#s-ct", "ctdetail");
      await p.click('#s-ct [data-mode="0"]');
      assert.equal(await p.locator("#s-ct [data-jump]").count(), 1);
      const [dl] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#s-ct [data-csv]"),
      ]);
      const rows = require("node:fs")
        .readFileSync(await dl.path(), "utf8")
        .trim()
        .split("\n");
      assert.equal(rows.length, 802);
      assert(rows.every((row) => row.split(",").length === 13));
      await p.click("#s-tabvolume");
      await p.selectOption("#s-volProtocol", "pvc");
      await p.selectOption("#s-volCoupling", "70");
      assert(/bez odezvy|blocked/.test(await p.innerText("#s-volEvents")));
      assert.equal(await p.innerText("#s-volClock"), "1030 ms");
      await p.selectOption("#s-volCoupling", "370");
      assert.equal(await p.innerText("#s-volClock"), "1390 ms");
      await p.locator("#s-volTime").evaluate((slider) => {
        slider.value = "1536";
        slider.dispatchEvent(new Event("input"));
      });
      await p.check("#s-volRef");
      await p.selectOption("#s-volField", "2");
      await p.selectOption("#s-volDelay", "50");
      await p.selectOption("#s-volErp", "300");
      assert.equal(await p.innerText("#s-volClock"), "1536 ms");
      await p.selectOption("#s-volDelay", "28");
      await p.selectOption("#s-volErp", "240");
      await p.locator("#s-volEvents button").filter({ hasText: "PVC" }).click();
      assert.equal(await p.innerText("#s-volClock"), "1390 ms");
      await p.click("#s-volHeart");
      assert(/#\d+/.test(await p.innerText("#s-volSite")));
      await shot("#s-volume", "volume");
      await checkWidth();
      await p.selectOption("#s-volPlot", "ecg");
      await checkWidth();
      await p.selectOption("#s-volPlot", "hemo");
      // Feed ten 36 ms frames. Rounding each interval would advance 100 ms
      // instead of 90 ms. Intercept only synchronous calls inside this probe.
      const probe = await p.evaluate(() => {
        const play = document.querySelector("#s-volPlay");
        const graph = document.querySelector("#s-volGraph").getContext("2d");
        const original = window.requestAnimationFrame;
        let next;
        const boxes = [];
        try {
          window.requestAnimationFrame = (fn) => {
            next = fn;
            return 0;
          };
          play.click();
          const start = performance.now();
          for (let n = 1; n <= 10; n++) next(start + n * 36);
          play.click();
          const fill = graph.fillText;
          graph.fillText = function (text, x, y) {
            boxes.push({ text, x, y, end: x + this.measureText(text).width });
            fill.call(this, text, x, y);
          };
          document
            .querySelector("#s-volPlot")
            .dispatchEvent(new Event("change"));
          const overlaps = boxes.filter((a, i) =>
            boxes
              .slice(i + 1)
              .some(
                (b) => Math.abs(a.y - b.y) < 3 && a.end > b.x && a.x < b.end,
              ),
          );
          return {
            time: +document.querySelector("#s-volTime").value,
            overlaps,
            labels: boxes.length,
          };
        } finally {
          window.requestAnimationFrame = original;
          delete graph.fillText;
        }
      });
      assert(Math.abs(probe.time - 1480) <= 2);
      assert(probe.labels >= 9);
      assert.deepEqual(probe.overlaps, []);
      console.log(width, "CT clock and graph labels OK", probe.time);
      const surface = () =>
        p.locator("#s-volHeart").evaluate((el) => el.toDataURL());
      await p.click("#s-volHome");
      const outside = await surface();
      await p.check("#s-volCut");
      const cut = await surface();
      assert(cut !== outside);
      await p.click("#s-volHome");
      assert(cut === (await surface()));
      await p.uncheck("#s-volCut");
      assert(outside === (await surface()));
      await p.check("#s-volCut");
      await p.click("#s-volHeart");
      assert(/#\d+/.test(await p.innerText("#s-volSite")));
      await p.check("#s-volFlow");
      await shot("#s-volume", "ct-section");
      await p.click("#s-volPlay");
      await p.waitForFunction(
        () => +document.getElementById("s-volTime").value > 1520,
      );
      await p.click("#s-volPlay");
      const paused = await p.inputValue("#s-volTime");
      await p.click("#s-tabheart");
      await p.click("#s-tabvolume");
      assert.equal(await p.inputValue("#s-volTime"), paused);
      const [trial] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#s-volCsv"),
      ]);
      const samples = require("node:fs")
        .readFileSync(await trial.path(), "utf8")
        .trim()
        .split("\n");
      assert.equal(samples.length, 1502);
      assert(samples.every((r) => r.split(",").length === 29));
      await p.click("#s-tabheart");
      assert.equal(await p.innerText("#s-clock"), time);
      await p.selectOption("#s-projection", "1");
      await wait();
      await p.waitForFunction(
        () => document.querySelector("#s-aName").textContent.includes(" B"),
        null,
        { timeout: 4000 },
      );
      await p.click("#s-reset");
      await wait();

      await p.click("#s-evidencePanel summary");
      await p.waitForSelector("#s-evidence a");
      for (let i = 0; i < 24; i++) {
        await p.selectOption("#s-case", String(i));
        await wait();
        const selected = await p.locator("#s-case option:checked").textContent();
        assert.equal(await p.inputValue("#s-case"), String(i));
        await p.waitForFunction(label => document.querySelector("#s-aName").textContent.includes(label), selected);
        if (i === 21) {
          await p.check("#s-diseaseMap");
          await p.waitForSelector("#s-diseaseLegend");
          await shot("#s-world", "scar");
          await p.click("#s-electric");
          assert(!(await p.isChecked("#s-diseaseMap")));
        }
        assert.equal(await p.locator("#s-evidence a").count(), 1);
        assert((await p.innerText("#s-evidence")).length > 130);
      }
      await p.selectOption("#s-case", "7");
      await wait();
      await shot("#s-evidencePanel", "card");
      await p.locator("#s-hr").evaluate((input) => {
        input.value = "83";
        input.dispatchEvent(new Event("input"));
        input.dispatchEvent(new Event("change"));
      });
      await wait();
      assert.equal(await p.locator("#s-evidence a").count(), 0);
      await checkWidth();
      await p.click("#s-reset");
      await wait();
      await p.selectOption("#s-case", "21");
      await wait();
      await p.click("#s-fork");
      await wait();
      await p.click("#s-sinus");
      await wait();
      await p.check("#s-diseaseMap");
      assert(await p.isVisible("#s-diseaseLegend"));
      await p.click("#s-tabheart");
      assert(!(await p.isVisible("#s-diseaseOpt")));
      await p.click("#s-tabcompare");
      assert(await p.isVisible("#s-diseaseLegend"));
      await p.click("#s-reset");
      await wait();
      assert(!(await p.isChecked("#s-diseaseMap")));
      console.log(width, "A/B map, panels, VCG and CT pause OK");
      for (const [name, expected] of [
        ["PAC-PVC", "PVC"],
        ["Pole-LBBB", "LBBB"],
        ["Pole-BC", "RBBB"],
        ["Ischemie-Jizva", width < 500 ? "Infarct scar" : "Infarktová jizva"],
      ]) {
        const file = path.join(
          path.dirname(path.resolve(process.argv[2] || "DVK-3D.html")),
          name + ".json",
        );
        if (!require("node:fs").existsSync(file)) continue;
        await p.click("#s-tablibrary");
        await p.locator("#s-import").setInputFiles(file);
        await p.waitForSelector("#s-tabheart[aria-pressed=true]");
        await p.click("#s-tabcompare");
        await p.waitForFunction(
          (x) => document.querySelector("#s-bName").textContent.includes(x),
          expected,
          { timeout: 4000 },
        );
        if (name === "Pole-BC")
          assert.equal(await p.inputValue("#s-projection"), "2");
        if (name === "Pole-LBBB")
          assert.equal(await p.inputValue("#s-projection"), "1");
        await wait();
        console.log(
          name,
          await p.innerText("#s-clock"),
          await p.innerText("#s-bName"),
        );
      }
      assert.deepEqual(errors, []);
      console.log(width, "PTB-XL, reentry, 24 cards and custom config OK");
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
