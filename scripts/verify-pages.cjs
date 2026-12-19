const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");
const { createServer } = require("node:http");
const { dirname, extname, join, resolve, sep } = require("node:path");
const { chromium } = require("playwright");
const { launchWebKit } = require("./launch-webkit.cjs");

const dist = resolve(__dirname, "../dist");
const source = resolve(__dirname, "..");
const sourceDirs = new Set(["src", "styles", "assets", "data", "games"]);
const pages = new URL("https://kafcoo.github.io/ekg-laborator-pages/");
// Lab modules that carry the unit frame (src/study/units/index.js).
const unitRoutes = ["anatomie", "vedeni", "optika", "svody", "snimani", "filtrace", "detekce", "hrv", "atlas"];
const gamePath = "games/ekg-surfers.html";
const threeRoot = resolve(dirname(require.resolve("three")), "..");
const threeCDN = new URL("https://cdn.jsdelivr.net/npm/three@0.170.0/");
const contentTypes = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".i16": "application/octet-stream",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

async function serveApp(request, response, smoke) {
  try {
    const { pathname } = new URL(request.url, pages);
    if (!pathname.startsWith(pages.pathname)) {
      response.writeHead(404).end();
      return;
    }
    const relative = decodeURIComponent(pathname.slice(pages.pathname.length)) || "index.html";
    const root = smoke ? source : dist;
    const file = resolve(root, relative);
    if (!file.startsWith(root + sep) ||
        (smoke && relative !== "index.html" && !sourceDirs.has(file.slice(root.length + 1).split(sep)[0]))) {
      response.writeHead(404).end();
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": contentTypes[extname(file)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
}

async function checkLinks(page, base, routes) {
  const links = await page.locator("a[href], link[rel=stylesheet][href], script[src], iframe[src], img[src], svg image[href]")
    .evaluateAll(elements => elements.map(element => ({
      url: new URL(element.getAttribute("href") ?? element.getAttribute("src"), document.baseURI).href,
      anchor: element.localName === "a",
    })));
  const seen = new Set();
  for (const { url, anchor } of links) {
    if (seen.has(url)) continue;
    seen.add(url);
    const target = new URL(url);
    if (target.origin === pages.origin && target.pathname.startsWith(pages.pathname)) {
      target.host = base.host;
      target.protocol = base.protocol;
    }
    if (target.origin !== base.origin) continue;

    const fragment = decodeURIComponent(target.hash.slice(1));
    target.hash = "";
    if (anchor && fragment && [base.pathname, base.pathname + "index.html"].includes(target.pathname)) {
      const [route, detail, view] = fragment.split("/");
      assert.ok(routes.includes(route) || await page.evaluate(id => Boolean(document.getElementById(id)), fragment),
        `${page.url()}: unknown destination #${fragment}`);
      if (route === "simulator" && detail) {
        // Scenario links into the 3D lab: #simulator/<scenario>/<tab>.
        const { simSlugs, simTabs } = await import("../src/sim/links.js");
        assert.ok(simSlugs.includes(detail), `Unknown 3D scenario in #${fragment}`);
        assert.ok(!view || simTabs.includes(view), `Unknown 3D tab in #${fragment}`);
      } else if (detail && detail !== "return") {
        assert.match(detail, /^\d+$/, `Invalid lesson link #${fragment}`);
      }
    }
    const response = await page.request.get(target.href);
    assert.ok(response.ok(), `${page.url()} → ${target.href}: HTTP ${response.status()}`);
  }
}

async function options(page, selector) {
  return page.locator(selector + " option").evaluateAll(items => items.map(item => item.value));
}

async function checkLessons(page, base, lang) {
  await page.setViewportSize({ width: lang === "cs" ? 390 : 1366, height: 900 });
  await page.goto(new URL(`?lang=${lang}#vedeni`, base).href);
  await page.locator("#nav a[aria-current=page]").waitFor();
  const routes = await page.locator("#nav a").evaluateAll(anchors => anchors.map(anchor => anchor.hash.slice(1)));
  assert.ok(routes.includes("hra") && routes.includes("zkouska"), "Missing game or exam navigation");

  for (const route of routes) {
    await page.locator(`#nav a[href="#${route}"]`).click();
    await page.locator(`#nav a[aria-current=page][href="#${route}"]`).waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    assert.ok((await page.locator("#module").innerHTML()).trim(), `Empty lesson #${route}`);

    if (unitRoutes.includes(route)) {
      assert.equal(await page.locator(".unit-intro").count(), 1, `Missing unit intro #${route}`);
      const targets = await page.locator(".unit-next a").evaluateAll(anchors => anchors.map(anchor => anchor.hash.slice(1).split("/")[0]));
      assert.ok(targets.length >= 1, `Missing next-step link #${route}`);
      for (const target of targets) assert.ok(routes.includes(target), `Unit #${route} links to unknown #${target}`);
    }

    if (route === "test") {
      const tests = page.locator("[data-test]");
      assert.equal(await tests.count(), 4, "Practice needs tests A–D");
      for (let index = 0; index < 4; index++) {
        await tests.nth(index).click();
        const sets = page.locator("#practice-questions fieldset");
        assert.equal(await sets.count(), unitRoutes.length + 3, `Test ${index} needs one question per unit plus 3 review questions`);
        await sets.first().locator("input").first().check();
        assert.ok(await page.locator("#practice-questions .unit-feedback").first().isVisible(), `No feedback in test ${index}`);
        assert.ok((await page.locator("#practice-score").textContent()).trim(), `No score in test ${index}`);
      }
    }

    if (route === "zkouska") {
      const questions = await page.locator("[data-q]").count();
      assert.ok(questions > 0, "No exam questions rendered");
      for (let index = 0; index < questions; index++) {
        const question = page.locator(`[data-q="${index}"]`);
        await question.evaluate(element => {
          element.open = true;
          element.querySelector("[data-ev]").open = true;
        });
      }
      await page.locator("[data-ev-content] > *").first().waitFor();
      const jumps = await page.locator("[data-lab]").evaluateAll(anchors =>
        anchors.map(anchor => anchor.getAttribute("href")));
      assert.equal(jumps.length, questions);
      for (const [index, hash] of jumps.entries()) {
        assert.equal(hash.split("/")[1], String(index + 1), `Wrong exercise in ${hash}`);
      }
    }
    if (route === "atlas") {
      await page.locator("#reveal + button").click();
    }
    if (route === "filtrace") {
      await page.locator("#filter-difference[data-reading]").waitFor();
    }
    if (route === "detekce") {
      for (const source of await options(page, "#qrs-source")) {
        await page.selectOption("#qrs-source", source);
        await page.locator("#qrs-ready").waitFor();
      }
    }
    if (route === "hrv") {
      for (const source of await options(page, "#hrv-source")) {
        await page.selectOption("#hrv-source", source);
        await page.locator("#hrv-ready").waitFor();
      }
    }
    if (route === "optika") {
      await page.locator("#opt-trace:visible").waitFor();
    }
    if (route === "hra") {
      const game = page.frameLocator('iframe[title="EKG Surfers"]');
      await game.locator("#menu [data-act=play]").waitFor();
      assert.equal(await page.locator(".game-note a").evaluate(anchor => anchor.href), new URL(gamePath, base).href);
    }
    await checkLinks(page, base, routes);
  }
  console.log(`${lang}: verified ${routes.length} navigation sections`);
  return routes;
}

async function checkMistakeLinks(page, game, base, routes, embedded) {
  await game.locator("#menu [data-act=play]").waitFor();
  const topics = await game.evaluate(async embeddedMode => {
    const bank = JSON.parse(document.getElementById("ekg-questions").textContent);
    const assets = Object.values(JSON.parse(document.getElementById("ekg-assets").textContent));
    await Promise.all(assets.map(src => {
      const image = new Image();
      image.src = src;
      return image.decode();
    }));
    const { renderMistakes } = await import("./review.js");
    const topicMap = Object.fromEntries(bank.topics.map(topic => [topic.id, topic]));
    const report = document.createElement("section");
    report.id = "test-mistake-report";
    report.style = "position: fixed; inset: 0; z-index: 9999; overflow: auto; background: white";
    report.innerHTML = renderMistakes([...bank.mc, ...bank.yn].map(question => ({
      topic: question.topic,
      text: question.q,
      correct: question.a?.[0] ?? (question.y ? "ANO" : "NE"),
      exp: question.exp,
    })), topicMap, embeddedMode);
    document.body.append(report);
    return [...bank.mc, ...bank.yn].map(question => question.topic);
  }, embedded);
  assert.ok(topics.length, "Empty EKG Surfers question bank");

  const links = game.locator("#test-mistake-report a");
  const actual = await links.evaluateAll(anchors => anchors.map(anchor => [anchor.href, anchor.target]));
  assert.equal(actual.length, topics.length);
  for (const [index, topic] of topics.entries()) {
    assert.ok(routes.includes(topic), `Game question links to unknown lesson #${topic}`);
    const url = new URL("#" + topic, base).href;
    assert.deepEqual(actual[index], [url, embedded ? "_top" : "_blank"], `Game link to #${topic}`);
  }

  const firstLesson = new URL("#" + topics[0], base).href;
  if (embedded) {
    await links.first().click();
    await page.waitForURL(firstLesson);
    await page.locator(`#nav a[aria-current=page][href="#${topics[0]}"]`).waitFor();
  } else {
    const [popup] = await Promise.all([page.waitForEvent("popup"), links.first().click()]);
    await popup.waitForURL(firstLesson);
    await popup.locator(`#nav a[aria-current=page][href="#${topics[0]}"]`).waitFor();
    await popup.close();
  }
  console.log(`EKG Surfers (${embedded ? "embedded" : "standalone"}): verified ${topics.length} review links`);
}

async function run(base) {
  const useWebKit = process.env.PAGES_TEST_BROWSER === "webkit";
  const browser = useWebKit ? await launchWebKit() : await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const errors = [];
  const loaded = new Set();
  let context;
  try {
    context = await browser.newContext();
    context.setDefaultTimeout(15000);
    // Exercise the real game with its pinned Three.js files. External sites and fonts
    // are outside the internal link check and cannot make deployment flaky.
    await context.route("https://**/*", async route => {
      const url = route.request().url();
      if (url.startsWith(threeCDN.href)) {
        const relative = new URL(url).pathname.slice(threeCDN.pathname.length);
        const file = resolve(threeRoot, relative);
        assert.ok(file.startsWith(threeRoot + sep));
        await route.fulfill({ path: file, contentType: "text/javascript", headers: { "Access-Control-Allow-Origin": "*" } });
      } else {
        await route.abort();
      }
    });
    context.on("response", response => {
      const url = new URL(response.url());
      if (url.origin !== base.origin) return;
      if (response.ok()) loaded.add(url.pathname);
      else if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${url.href}`);
    });
    context.on("requestfailed", request => {
      const error = request.failure()?.errorText;
      if (request.url().startsWith(base.origin + "/") && !/abort|cancel/i.test(error || "")) {
        errors.push(`${error}: ${request.url()}`);
      }
    });
    context.on("page", page => page.on("pageerror", error => errors.push(`${page.url()}: ${error.message}`)));

    for (const lang of ["cs", "en"]) {
      const page = await context.newPage();
      const routes = await checkLessons(page, base, lang);
      if (lang === "cs") {
        const frame = await (await page.locator('iframe[title="EKG Surfers"]').elementHandle()).contentFrame();
        await checkMistakeLinks(page, frame, base, routes, true);
        await page.goto(new URL(gamePath, base).href);
        await checkMistakeLinks(page, page.mainFrame(), base, routes, false);
      }
      await page.close();
    }

    for (const file of ["assets/heart-cutaway.svg", gamePath, "data/filter.json", "data/rr.json", "data/optical.i16",
      ...["clean", "drift", "emg", "mains", "noisy", "synth"].map(source => `data/qrs-${source}.json`)]) {
      assert.ok(loaded.has(new URL(file, base).pathname), `Required resource was not loaded: ${file}`);
    }
    assert.deepEqual(errors, [], "Browser errors while checking the Pages build");
  } catch (error) {
    if (errors.length) console.error(errors.join("\n"));
    throw error;
  } finally {
    try {
      await context?.close();
    } finally {
      await browser.close();
    }
  }
}

async function smokeWebKit(base) {
  const browser = await launchWebKit();
  try {
    for (const [name, width, height] of [["desktop", 1366, 900], ["mobile", 390, 844]]) {
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: name === "mobile",
        reducedMotion: "reduce",
      });
      try {
        await context.route("https://**/*", route => route.abort());
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        const url = new URL("?lang=cs#vedeni", base);
        const response = await page.goto(url.href, { timeout: 10000 });
        assert.ok(response?.ok(), `HTTP error loading ${url}`);
        await page.locator('#nav a[aria-current="page"][href="#vedeni"]').waitFor({ timeout: 5000 });
        assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight]), [width, height]);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 1, `${name}: horizontal overflow of ${overflow}px`);
        const themeBefore = await page.locator("html").getAttribute("data-theme");
        const toggle = page.locator("#theme-toggle");
        if (name === "mobile") await toggle.tap({ timeout: 5000 });
        else await toggle.click({ timeout: 5000 });
        assert.equal(await page.locator("html").getAttribute("data-theme"), themeBefore === "dark" ? "light" : "dark");
        const directory = process.env.DVK_SCREENSHOTS;
        const screenshot = await page.screenshot({ timeout: 5000, path: directory && join(directory, `webkit-${name}.png`) });
        assert.equal(screenshot.subarray(1, 4).toString(), "PNG");
        assert.deepEqual(errors, [], "Script errors in the EKG app");
        console.log(`WebKit ${browser.version()} headless · ${name} ${width}×${height} · interaction and PNG OK`);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  assert.equal(browser.isConnected(), false);
  console.log("WebKit browser and contexts closed");
}

async function main() {
  const smoke = process.argv.includes("--webkit-smoke");
  const server = createServer((request, response) => serveApp(request, response, smoke));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  try {
    const base = new URL(`http://127.0.0.1:${server.address().port}${pages.pathname}`);
    if (smoke) await smokeWebKit(base);
    else await run(base);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
