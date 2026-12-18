// Exercise the simulator's controls on a disposable WebKit context.
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { launchWebKit } = require("./launch-webkit.cjs");

const target = pathToFileURL(path.resolve(process.argv[2] || "DVK-3D.html")).href;
const settings = [
  ["RBBB + Mobitz II", 7, { avMode: 2 }],
  ["LBBB + ischemie", 8, { lesion: 1 }],
  ["LVH + LAFB", 22, { fasc: 1 }],
  ["AF + RBBB", 15, { r: 0 }],
  ["PVC + jizva", 12, { lesion: 2 }],
  ["Brady + PAC", 1, { extra: 1 }],
  ["Tachy + dlouhá ERP", 2, { hr: 180, erp: 380 }],
];

async function audit(browser, lang, width) {
  const page = await browser.newPage({ viewport: { width, height: 850 } });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const el = (key) => page.locator("#s-" + key);
  const computed = () => page.waitForFunction(
    () => document.querySelector("#s-status")?.textContent.includes("2 ms"),
  );
  const set = async (key, value) => {
    const field = el(key);
    if ((await field.getAttribute("type")) === "range") {
      await field.evaluate((input, value) => {
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }, value);
    } else await field.selectOption(String(value));
  };
  await page.goto(target + "#" + lang);
  await computed();
  await el("expert").check();
  for (const [name, preset, changes] of settings) {
    await set("case", preset);
    await computed();
    for (const [key, value] of Object.entries(changes)) {
      await set(key, value);
      await computed();
      assert.equal(await el(key).inputValue(), String(value), name);
    }
    assert.equal(await el("case").inputValue(), "-1", name);
    assert(await el("proof").isHidden(), name);
    assert.equal(await el("warn").textContent(), "", name);
    assert.match(await el("evidence").textContent(), /Upravený pokus|Modified experiment/, name);
  }
  assert.match(await el("caution").textContent(), /Refrakterita|refractory period/);
  assert(await el("caution").isVisible());
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await set("erp", 150);
  await computed();
  assert.equal(await el("caution").textContent(), "");
  await set("extra", 2);
  await set("coupling", 35);
  await computed();
  assert.match(await el("caution").textContent(), /extrasystola|ectopic beat/);
  await set("case", 15);
  await computed();
  await set("extra", 2);
  assert.match(await el("warn").textContent(), /nelze kombinovat s extrasystolami|cannot be combined with ectopic beats/);
  assert.equal(await el("extra").inputValue(), "0");
  assert.equal(await el("case").inputValue(), "15");
  await set("case", 7);
  await computed();
  await set("l", 0);
  assert.match(await el("warn").textContent(), /Obě raménka|Both bundle branches/);
  assert.equal(await el("l").inputValue(), "100");
  assert.equal(await el("case").inputValue(), "7");
  await el("tablibrary").click();
  await el("import").setInputFiles({
    name: "conflict.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      time: 0,
      max: 0,
      logs: [[{ t: 0, c: { ...((await import("../src/sim/model.js")).defaults), r: 0, l: 0 } }]],
    })),
  });
  await page.waitForFunction(
    () => /Neplatný soubor DVK|Invalid DVK file/.test(document.querySelector("#s-warn").textContent),
  );
  assert.equal(await el("case").inputValue(), "7");
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`✓ ${lang} ${width} px: sedm kombinací, upozornění ERP, odmítnutí konfliktu a importu`);
}

(async () => {
  const browser = await launchWebKit();
  try {
    await audit(browser, "cs", 390);
    await audit(browser, "en", 1366);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
