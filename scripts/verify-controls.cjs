const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const http = require("node:http");
const { createReadStream } = require("node:fs");
const { launchWebKit } = require("./launch-webkit.cjs");

// Set in the runner: the built site (dist/) served over HTTP; the simulator lives at #simulator.
let target;
const open = (lang) => target + "?lang=" + lang + "#simulator";
const views = {
  heart: ["Srdce", "Heart", "world"],
  ecg: ["12 svodů", "12 leads", "plot"],
  torso: ["Hrudník", "Torso", "pads"],
  hemo: ["Oběh", "Flow", "cyclePanel"],
  vector: ["VCG", "VCG", "plot"],
  compare: ["A/B", "A/B", "viewB"],
  ptb: ["QRS · PTB-XL", "QRS · PTB-XL", "ptb"],
  loop: ["Reentry", "Reentry", "loop"],
  volume: ["Komory CT", "Ventricles CT", "volume"],
  ct: ["CT · okruh", "CT · circuit", "ct"],
  library: ["Knihovna", "Library", "files"],
};
const labs = ["ptb", "loop", "volume", "ct"];

async function audit(browser, lang, width) {
  const hasTouch = width === 320;
  const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const el = (s) => page.locator("#s-" + s);
  const names = lang === "cs"
    ? { views: "Pohledy simulátoru", expert: "Expertní režim", play: "Přehrát", pause: "Pozastavit", plot: "Elektrokardiogram" }
    : { views: "Simulator views", expert: "Expert mode", play: "Play", pause: "Pause", plot: "Electrocardiogram" };
  const timeIs = (t) => page.waitForFunction(
    (t) => document.querySelector("#s-clock")?.value === (t / 1000).toFixed(3) + " s"
      && document.querySelector("#s-time")?.getAttribute("aria-valuetext") === t + " ms",
    t,
  );
  const keyboard = async (id, key = "Enter") => {
    await el(id).focus();
    await page.keyboard.press(key);
  };
  const tab = async (id) => {
    // Advanced tabs sit behind the "For advanced users" button (phase C5).
    if (await el("tab" + id).isHidden()) {
      if (hasTouch) await el("more").tap();
      else await keyboard("more");
    }
    if (hasTouch) await el("tab" + id).tap();
    else await keyboard("tab" + id);
    assert.deepEqual(await page.locator(".sTabs [aria-pressed=true]").evaluateAll(
      (items) => items.map((item) => item.id),
    ), ["s-tab" + id]);
  };
  const focusIs = async (id) => {
    assert.equal(await page.evaluate(() => document.activeElement.id), "s-" + id);
  };

  try {
    await page.goto(open(lang));
    await timeIs(210);
    assert.equal(await page.getAttribute("html", "lang"), lang);
    const options = await el("case").locator("option").allTextContents();
    assert.equal(new Set(options).size,25);
    assert.deepEqual([1,2,13,14,16,20,21].map(i=>options[i]),lang==="cs"
      ? ["Bradykardie","Tachykardie","Bigeminie","Trigeminie","Flutter síní","Ischemie","Infarktová jizva"]
      : ["Bradycardia","Tachycardia","Bigeminy","Trigeminy","Atrial flutter","Ischaemia","Infarct scar"]);
    assert.match(await el("note").textContent(), lang==="cs"?/Spusť přehrávání/:/Press ▶/);
    // Seven basic views and the "For advanced users" button; four more behind it.
    assert.equal(await page.getByRole("group", { name: names.views }).getByRole("button").count(), 8);
    assert.equal(await el("start").isVisible(), true);
    assert.equal(await page.getByRole("checkbox", { name: names.expert }).count(), 1);
    assert.equal(await page.getByRole("button", { name: names.play, exact: true }).count(), 1);
    assert.equal(await el("advanced").isHidden(), true);

    await keyboard("expert", "Space");
    assert.equal(await el("advanced").isVisible(), true);
    await focusIs("expert");
    const defaultForce = await el("force").inputValue();
    const defaultRate = Number(await el("hr").inputValue());
    const defaultAv = Number(await el("av").inputValue());
    await tab("compare");
    await keyboard("time", "ArrowRight");
    await timeIs(212);
    await keyboard("hr", "ArrowRight");
    const rateB = defaultRate + 1;
    await keyboard("av", "ArrowRight");
    const avB = defaultAv + 1;
    assert.equal(await el("hr").inputValue(), String(rateB));
    await keyboard("expert", "Space");
    assert.equal(await el("advanced").isHidden(), true);
    await keyboard("expert", "Space");
    assert.equal(await el("advanced").isVisible(), true);
    assert.equal(await el("av").inputValue(), String(avB));
    assert.equal(await el("hr").inputValue(), String(rateB));

    for (const [id, [cs, en, view]] of Object.entries(views)) {
      const expected = lang === "cs" ? cs : en;
      const isLab = labs.includes(id);
      await tab(id);
      assert.equal((await el("tab" + id).textContent()).trim(), expected);
      assert.equal(await el("tab" + id).getAttribute("aria-controls"), "s-" + (isLab ? id : "board"));
      assert.equal(await el(isLab ? id : "board").getAttribute("aria-labelledby"), "s-tab" + id);
      assert.equal(await el(view).isVisible(), true, id + " view");
      assert.equal(await el("board").isHidden(), isLab);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true,
        width + "px " + lang + " " + id + " overflow");
    }

    const downloadEvent = page.waitForEvent("download");
    await el("json").click();
    const download = await downloadEvent;
    const run = JSON.parse(await fs.readFile(await download.path(), "utf8"));
    assert.deepEqual(run.logs.map((log) => log.at(-1).c.hr), [defaultRate, rateB]);
    assert.deepEqual(run.logs.map((log) => log.at(-1).c.av), [defaultAv, avB]);
    assert.deepEqual(run.logs.map((log) => log.at(-1).t), [0, 212]);
    assert.equal(run.time, 212);

    await tab("heart");
    await timeIs(212);
    assert.equal(await el("force").inputValue(), defaultForce);
    assert.equal(await el("plot").getAttribute("aria-label"), names.plot + " · A / B");
    await keyboard("slice");
    await keyboard("solid");
    assert.equal(await el("sliceBar").isHidden(), true);
    await focusIs("slice");
    await keyboard("stream");
    await keyboard("flowSlice");
    assert.equal(await el("sliceBar").isVisible(), true);
    await focusIs("depth");
    await keyboard("play");
    assert.equal(await el("play").getAttribute("aria-label"), names.pause);
    await tab("ptb");
    assert.equal(await el("play").getAttribute("aria-label"), names.play);
    await tab("compare");
    const stoppedAt = await el("time").inputValue();
    await keyboard("time", "ArrowRight");
    const finalTime = Number(stoppedAt) + 2;
    await timeIs(finalTime);
    const stored = await page.evaluate(async (t) => {
      const db = await new Promise((resolve, reject) => {
        const open = indexedDB.open("dvk-cardiac-workbench", 1);
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      try {
        for (let attempt = 0; attempt < 30; attempt++) {
          const run = await new Promise((resolve, reject) => {
            const read = db.transaction("records").objectStore("records").get("@last");
            read.onsuccess = () => resolve(read.result);
            read.onerror = () => reject(read.error);
          });
          if (run?.time === t && run?.logs.length === 2) return true;
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
        return false;
      } finally {
        db.close();
      }
    }, finalTime);
    assert.equal(stored, true, "latest seek was not saved to IndexedDB");
    await page.reload();
    await timeIs(finalTime);
    assert.equal(await el("tabcompare").getAttribute("aria-pressed"), "true");
    assert.equal(await el("hr").inputValue(), String(rateB));
    assert.deepEqual(errors, []);
    console.log(`${width} px ${lang}: 11 views, ${hasTouch ? "simulated tap and keyboard" : "keyboard"}, expert toggle, focus, A/B JSON and reload`);
  } finally {
    await page.close();
  }
}

async function auditTiming(browser, lang, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width === 320 });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // "Back to A" asks before discarding run B (UX-023): accept it, as a student would.
  page.on("dialog", (dialog) => dialog.accept());
  const el = (id) => page.locator("#s-" + id);
  const cs = lang === "cs";
  const av = el("av");
  const timing = el("avTiming");
  const seek = async (ms) => {
    await el("time").fill(String(ms));
    await page.waitForFunction((ms) => document.querySelector("#s-clock")?.value ===
      (ms / 1000).toFixed(3) + " s", ms);
  };
  const avIs = async (value, disabled, detail) => {
    assert.equal(await av.inputValue(), String(value));
    assert.equal(await av.isDisabled(), disabled);
    assert(await timing.isVisible());
    assert.match(await timing.textContent(), detail);
  };
  try {
    await page.goto(open(lang));
    await el("reset").click();
    await el("case").selectOption("13");
    await el("evidencePanel").locator("summary").click();
    const card = await el("evidence").innerText();
    assert.match(card, /V–V[^.]*484[^.]*1184/);
    assert.match(card, cs ? /V5[^.]*528[^.]*1140/ : /528[^.]*1140[^.]*in V5/);
    assert.match(card, cs ? /II[^.]*506[^.]*1162/ : /506[^.]*1162[^.]*in II/);
    assert.match(card, cs ? /R–R se na křivce měří/ : /measure R–R between R peaks/);
    for (const [preset, measurement] of [
      ["11", /V–V[^.]*484[^.]*834/],
      ["12", /V–V[^.]*484[^.]*1184/],
      ["14", /V–V[^.]*834[^.]*484[^.]*1184/],
    ]) {
      await el("case").selectOption(preset);
      assert.match(await el("evidence").innerText(), measurement);
    }
    await el("case").selectOption("13");
    await el("evidencePanel").locator("summary").click();
    await el("tabecg").click();
    const summary = el("inspector").locator("summary");
    if (await el("inspector").getAttribute("open") === null) await summary.click();
    await el("leadPick").selectOption({ label: "V5" });
    for (const [start, end, ms] of [[210, 738, "528"], [738, 1878, "1140"], [210, 1878, "834"]]) {
      await seek(start);
      await el("anchor").click();
      await seek(end);
      await el("rrCount").selectOption(ms === "834" ? "2" : "1");
      await page.waitForFunction((expected) =>
        document.querySelector("#s-rrResult")?.textContent.includes(expected + ".0 ms"), ms);
      assert.match(await el("rrResult").textContent(), cs ? /Ruční odhad R–R/ : /Manual R–R estimate/);
    }

    await el("reset").click();
    await el("expert").focus();
    await page.keyboard.press("Space");
    assert.equal(await av.getAttribute("aria-describedby"), "s-avTiming s-avHint");
    await av.focus();
    await page.keyboard.press("ArrowRight");
    await avIs(161, false, /161 ms.*162 ms/);
    await av.fill("300");
    await seek(400);
    await el("wpw").selectOption("1");
    await avIs(300, true, /WPW.*95 ms.*96 ms.*300 ms/);
    assert.equal(await el("wpw").getAttribute("aria-describedby"), "s-avTiming");
    await el("wpw").focus();
    await av.focus();
    await page.keyboard.press("ArrowLeft");
    await avIs(300, true, /WPW.*95 ms.*96 ms.*300 ms/);
    await seek(800);
    await el("wpw").selectOption("0");
    await avIs(300, false, /300 ms.*300 ms/);
    await seek(400);
    await avIs(300, true, /WPW.*95 ms.*96 ms/);
    await seek(398);
    await avIs(300, false, /300 ms.*300 ms/);
    await seek(798);
    await avIs(300, true, /WPW.*95 ms.*96 ms/);
    await seek(800);
    await avIs(300, false, /300 ms.*300 ms/);

    await seek(400);
    await el("tablibrary").click();
    assert.match(await el("files").innerText(), cs ? /AV ml\/s je průtok aortální chlopní/ : /AV ml\/s is flow through the aortic valve/);
    const transfer = page.waitForEvent("download");
    await el("json").click();
    const exported = await transfer;
    const run = JSON.parse(await fs.readFile(await exported.path(), "utf8"));
    assert.deepEqual(run.logs[0].map(({ t, c }) => [t, c.av, c.wpw]), [
      [0, 300, 0], [400, 300, 1], [800, 300, 0],
    ]);
    assert.equal(run.time, 400);
    // Import both the exact exported experiment and a compatible older v1 file.
    for (const legacy of [false, true]) {
      const experiment = structuredClone(run);
      if (legacy)
        for (const { c } of experiment.logs[0]) {
          delete c.pulmonaryZ;
          delete c.pesp;
        }
      await el("reset").click();
      await el("tablibrary").click();
      await el("import").setInputFiles({
        name: "av.json", mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(experiment)),
      });
      await page.waitForFunction(() => document.querySelector("#s-clock")?.value === "0.400 s");
      await avIs(300, true, /WPW.*95 ms.*96 ms/);
      await seek(800);
      await avIs(300, false, /300 ms.*300 ms/);
    }
    await el("avMode").selectOption("3");
    await avIs(300, true, /1350 ms.*300 ms/);
    await el("avMode").selectOption("0");
    await avIs(300, false, /300 ms.*300 ms/);
    for (const [rh, disabled, detail] of [
      ["3", true, cs ? /Komorový rytmus/ : /ventricular rhythm/],
      ["4", true, cs ? /Komorový rytmus/ : /ventricular rhythm/],
      ["1", false, cs ? /vnitřní časování/ : /internal timing/],
      ["2", false, cs ? /každé druhé/ : /every other/],
    ]) {
      await el("rh").selectOption(rh);
      await avIs(300, disabled, detail);
    }
    await el("rh").selectOption("0");
    await el("avMode").selectOption("1");
    await avIs(300, false, /Wenckebach.*42.*84/);

    await el("reset").click();
    await el("case").selectOption("19");
    await avIs(95, true, /WPW.*95 ms.*96 ms/);
    await el("wpw").selectOption("0");
    await avIs(95, false, /95 ms.*96 ms/);
    await el("reset").click();
    await el("tabhemo").click();
    await seek(1200);
    const vInterval = el("cycle").locator(".cy-load").first();
    await vInterval.waitFor();
    assert.match(await vInterval.textContent(), cs ? /Předchozí V–V 834 ms/ : /Preceding V–V 834 ms/);
    if (await el("tabptb").isHidden()) await el("more").click();
    await el("tabptb").click();
    assert.match(await el("ptb").locator(".ptbTools span").textContent(),
      cs ? /medián odstupu QRS/ : /median QRS spacing/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    const ready = () => page.waitForFunction(() =>
      document.querySelector("#s-status")?.textContent.includes("2 ms"));
    const caution = el("caution");
    const hasMessage = text => page.waitForFunction(text =>
      document.querySelector("#s-caution")?.textContent.includes(text), text);
    await el("tabheart").click();
    await el("reset").click();
    await seek(0);
    await el("case").selectOption("5");
    await el("hr").fill("180");
    await el("erp").fill("380");
    await ready();
    await seek(668);
    await hasMessage("P 668 ms");
    assert.match(await caution.textContent(), /P 334 ms → 494 ms.*334 ms < ERP 380 ms/);
    assert.match(await caution.textContent(), cs ? /pravidla AV/ : /AV rule/);
    await seek(492);
    assert.doesNotMatch(await caution.textContent(),/P 334 ms|P 668 ms/);
    await el("reset").click();
    await seek(0);
    await el("case").selectOption("5");
    await el("hr").fill("180");
    await el("erp").fill("334");
    await ready();
    await seek(668);
    await hasMessage("P 668 ms");
    assert.doesNotMatch(await caution.textContent(),/ERP|refractory|Refrakterita/);
    await el("reset").click();
    await seek(0);
    await el("case").selectOption("13");
    await ready();
    await seek(994);
    await hasMessage("834 ms → 994 ms");
    assert.match(await caution.textContent(), cs ? /potlačena po PVC/ : /suppressed after PVC/);

    for (const t of [100,160,162]) {
      await el("reset").click();
      await ready();
      // Editing the past must fork B, leaving A in sinus.
      await seek(1200);
      await seek(t);
      await el("avMode").selectOption("2");
      await ready();
      await seek(400);
      await hasMessage("B · " + t + " ms");
      const message = await caution.textContent();
      assert.match(message,cs ? /Restart časování/ : /Timing restart/);
      assert.doesNotMatch(message,/A ·/);
      if (t===162) assert.match(message,/P 162 ms → 322 ms.*162 ms < ERP 240 ms/);
      else assert.match(message,cs ? /P 0 ms.*zrušen/ : /P 0 ms.*cancelled/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),true);
      await seek(t-2);
      assert.equal(await caution.textContent(),"");
      await seek(400);
      assert.equal(await caution.textContent(),message);
      await el("tablibrary").click();
      const event = page.waitForEvent("download");
      await el("json").click();
      const bytes = await fs.readFile(await (await event).path());
      const saved = JSON.parse(bytes);
      assert.deepEqual(saved.logs.map(log=>log.map(e=>[e.t,e.c.avMode])), [[[0,0]],[[0,0],[t,2]]]);
      assert.equal(saved.time,400);
      await el("reset").click();
      await el("tablibrary").click();
      await el("import").setInputFiles({name:"restart.json",mimeType:"application/json",buffer:bytes});
      await hasMessage("B · " + t + " ms");
      assert.equal(await caution.textContent(),message);
      await el("tabcompare").click();
      await el("fork").click();
      await ready();
      assert.equal(await el("avMode").inputValue(),"0");
      assert.equal(await caution.textContent(),"");
    }
    console.log(width, lang, "AV vs ERP vs PVC, three rhythm restarts, A/B rewind and JSON OK");
    assert.deepEqual(errors, []);
    console.log(`${width} px ${lang}: V–V vs manual V5 cursor, AV controls, replay and v1 JSON`);
  } finally {
    await page.close();
  }
}

(async () => {
  const dist = path.resolve(__dirname, "../dist");
  const types = { ".js": "application/javascript", ".html": "text/html",
    ".css": "text/css", ".json": "application/json" };
  const server = http.createServer((req, res) => {
    const name = new URL(req.url, "http://localhost").pathname;
    const file = path.join(dist, name === "/" ? "index.html" : name);
    const stream = createReadStream(file);
    stream.on("error", () => { res.statusCode = 404; res.end(); });
    res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    stream.pipe(res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  target = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await launchWebKit();
  try {
    for (const [lang, width] of [["cs", 1366], ["en", 1366], ["cs", 320], ["en", 320]]) {
      await audit(browser, lang, width);
      await auditTiming(browser, lang, width);
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
