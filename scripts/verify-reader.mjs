import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chapters } from "../src/study/chapters/index.js";
import { guide } from "../src/study/guide.js";
import launcher from "./launch-webkit.cjs";

const { launchWebKit } = launcher;
const base = "http://dvk-reader.test";
const build = resolve("dist");
const screenshotDir = process.env.DVK_SCREENSHOTS;
const examText = process.env.DVK_EXAM_TEXT;
const expectedQuestions = examText && (await readFile(examText,"utf8")).split("●").slice(1).map(block =>
  block.split(/\n(?:Second thematic area:|\[2\])/)[0].replace(/\s+/g," ").trim());

assert.equal(guide.length, 14);
assert.deepEqual([...chapters.keys()], guide.map(({id}) => id));
if (expectedQuestions) assert.equal(expectedQuestions.length, guide.length);
if (screenshotDir) await mkdir(screenshotDir, { recursive: true });

const counts = { views: 0, screenshots: 0, switches: 0, adjacent: 0, crossLinks: 0, labs: 0, exams: 0 };
const issues = new Set();
const numericNotes = [];
const rows = [];
const browser = await launchWebKit();
try {
  for (const [width, height] of [[1440,900], [390,844], [320,740]]) {
    const context = await browser.newContext({
      viewport: { width, height }, isMobile: width < 400, hasTouch: width < 400, reducedMotion: "reduce",
    });
    try {
      await context.route(base + "/**", route => {
        const path = new URL(route.request().url()).pathname;
        return route.fulfill({ path: resolve(build, "." + (path === "/" ? "/index.html" : decodeURIComponent(path))) });
      });
      const page = await context.newPage();
      page.setDefaultTimeout(7500);
      page.on("pageerror", e => issues.add(e.message));
      page.on("response", r => { if (r.status() >= 400) issues.add(r.status() + " " + r.url()); });
      page.on("requestfailed", r => {
        if (r.url().startsWith(base) && !r.failure()?.errorText.includes("cancel")) {
          issues.add(r.url() + " " + r.failure()?.errorText);
        }
      });
      const article = page.locator(".chapter");
      const contents = page.locator(".contents");
      const waitForChapter = async (n, lang) => {
        const expected = chapters.get(guide[n - 1].id)[lang].title;
        await page.waitForFunction(({n,lang,expected}) =>
          document.documentElement.lang === lang &&
          document.querySelector(".contents [aria-current]")?.hash === "#skripta/" + n &&
          document.querySelector(".chapter h1")?.textContent === expected,
        { n, lang, expected });
      };
      const open = async (n, lang) => {
        await page.goto(base + "/?lang=" + lang + "#skripta/" + n);
        await waitForChapter(n, lang);
      };

      for (let n = 1; n <= 14; n++) {
        const snapshots = {};
        for (const lang of ["cs", "en"]) {
          await open(n, lang);
          for (const theme of ["light", "dark"]) {
            if (await page.locator("html").getAttribute("data-theme") !== theme) await page.locator("#theme-toggle").click();
            const label = [n, lang, width, theme].join(" ");
            const result = await article.evaluate(el => {
              const metrics = [...el.querySelectorAll("figure svg")].map(svg => {
                const { x, y, width, height } = svg.viewBox.baseVal;
                const visible = svg.getBoundingClientRect().width > 0;
                const outside = [...svg.querySelectorAll("text")].filter(t => {
                  const local = t.getBBox();
                  const matrix = svg.getCTM().inverse().multiply(t.getCTM());
                  const points = [new DOMPoint(local.x, local.y), new DOMPoint(local.x + local.width, local.y + local.height)]
                    .map(p => p.matrixTransform(matrix));
                  return points.some(p => p.x < x - 1 || p.x > x + width + 1 || p.y < y - 1 || p.y > y + height + 1);
                }).map(t => t.textContent);
                return { visible, outside, label: svg.getAttribute("aria-label") };
              });
              return {
                overflow: document.documentElement.scrollWidth - innerWidth,
                tables: [...el.querySelectorAll(".table-wrap")].map(t => t.scrollWidth - t.clientWidth),
                metrics,
              };
            });
            assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
            if (result.overflow > 1 || result.tables.some(value => value > 1)) issues.add("Overflow " + label);
            for (const { outside, visible, label: name } of result.metrics) {
              if (!visible || !name || outside.length) issues.add("SVG " + label + " " + JSON.stringify(outside));
            }
            counts.views++;
            if (screenshotDir && lang === "en" && (width !== 320 || [2,6,9,12,13,14].includes(n))) {
              const visuals = article.locator("figure, .table-wrap");
              for (let i = 0; i < await visuals.count(); i++) {
                const filename = [width, theme, String(n).padStart(2,"0"), i+1].join("-") + ".png";
                await visuals.nth(i).screenshot({path: resolve(screenshotDir, filename), animations: "disabled"});
                counts.screenshots++;
              }
            }
          }
          if (width !== 1440) continue;
          snapshots[lang] = await page.evaluate(() => {
            const article = document.querySelector(".chapter");
            const find = (selector, root=article) => [...root.querySelectorAll(selector)];
            const norm = text => text.replace(/\s+/g," ").trim();
            const shape = element => {
              const children = [...element.children].filter(child =>
                ["thead", "tbody", "tfoot", "tr", "th", "td"].includes(child.localName));
              return element.localName + (children.length ? "(" + children.map(shape).join(",") + ")" : "");
            };
            const text = el => {
              const clone = el.cloneNode(true);
              clone.querySelectorAll("br").forEach(br => br.replaceWith(" "));
              clone.querySelectorAll("tspan[dy]").forEach(span => span.before(" "));
              clone.querySelectorAll("svg").forEach(svg => svg.replaceWith(...[...svg.querySelectorAll("text")]
                .map(label => document.createTextNode(label.textContent + " "))));
              return norm(clone.textContent);
            };
            const digits = (value, lang) => {
              const normalised = lang === "cs"
                ? value.replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g, "$1").replace(/(\d),(?=\d)/g, "$1.")
                : value.replace(/(\d),(?=\d{3}\b)/g, "$1");
              return normalised.match(/\d+(?:\.\d+)?/g)?.map(Number).sort((a,b)=>a-b) ?? [];
            };
            const locale = document.documentElement.lang;
            const body = find("h2, p, figcaption, th, td, li, svg text");
            const authored = body.filter(el => !el.closest(".chapter-question, details, .references"));
            const lines = body.map(el => text(el));
            const graphics = find("svg").map(svg => ({
              paths: find("path, line, circle, rect, polyline, ellipse", svg).map(el => el.outerHTML),
              axes: find("text", svg).length,
              caption: !!svg.closest("figure")?.querySelector("figcaption"),
            }));
            const menu = document.querySelector(".contents");
            return {
              sections: find("h2").map(text),
              groupSizes: find("h2",menu).map(heading => {
                let count = 0;
                while ((heading = heading.nextElementSibling)?.matches("a")) count++;
                return count;
              }),
              outline: find("section ol li").map(text),
              question: text(article.querySelector("details p")),
              questionLabel: text(article.querySelector("details summary")),
              links: find("a").map(a => a.getAttribute("href")),
              tableShapes: find("table").map(shape),
              formulas: find(".equation").map(text),
              graphics,
              numbers: digits(authored.map(text).join("\n"),locale),
              words: lines.join(" ").match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0,
              languageText: [
                ...lines, ...find("summary, h1, a",article).map(text), ...find("summary, h2, a",menu).map(text),
                ...find("[aria-label], [title], [alt]").flatMap(el => ["aria-label","title","alt"].map(a=>el.getAttribute(a) ?? "")),
              ],
            };
          });
        }
        if (width !== 1440) continue;
        const { cs, en } = snapshots;
        assert.deepEqual(cs.groupSizes, [7,7]);
        assert.deepEqual(en.groupSizes, [7,7]);
        for (const key of ["links","tableShapes","graphics"]) assert.deepEqual(en[key], cs[key], n + " " + key);
        for (const key of ["sections","outline","formulas"]) assert.equal(en[key].length, cs[key].length, n + " " + key);
        const minutes = value => value.reduce((total, item) => {
          const number = item.match(/^(\d)(½)? min/);
          assert.ok(number, item);
          return total + Number(number[1]) + (number[2] ? 0.5 : 0);
        }, 0);
        assert.equal(minutes(cs.outline), 7);
        assert.equal(minutes(en.outline), 7);
        const operatorsAndDigits = formula => formula.replace(/[^=+−/·()₀-₉⁰-⁹∥⇌→\d]/g, "");
        assert.deepEqual(en.formulas.map(operatorsAndDigits), cs.formulas.map(operatorsAndDigits));
        assert.equal(en.questionLabel, "Full exam question");
        assert.equal(en.question, cs.question);
        if (expectedQuestions) assert.equal(en.question, expectedQuestions[n - 1]);
        const allowed = /(?:Šum v EKG|Arytmologie|Thörel|Purkyň|Poincaré)/g;
        const czech = /[áčďéěíňóřšťúůýž]|\b(?:pro|svod|svody|cas|krok|prevod|Elektrody|do tachogramu|Kontakt|frekvence|brum|filtrace|zdroje|perfuze|ano|ne)\b/i;
        for (const line of en.languageText) {
          if (czech.test(line.replace(allowed,""))) issues.add("Possible Czech text " + n + " " + line);
        }
        const difference = (from, to) => from.filter(value => {
          const index = to.indexOf(value);
          if (index < 0) return true;
          to.splice(index, 1);
          return false;
        });
        const fromCs = difference(cs.numbers, [...en.numbers]);
        const fromEn = difference(en.numbers, [...cs.numbers]);
        if (fromCs.length || fromEn.length) numericNotes.push({n,cs:fromCs,en:fromEn});
        rows.push({ n, id: guide[n - 1].id, cs: cs.words, en: en.words,
          sections: en.sections.length, figures: en.graphics.length, tables: en.tableShapes.length, formulas: en.formulas.length });
      }

      if (width !== 320) {
        for (const lang of ["en","cs"]) {
          for (let n = 1; n <= 14; n++) {
            await open(n,lang);
            const other = lang === "en" ? "cs" : "en";
            await page.selectOption("#language-select",other);
            await waitForChapter(n,other);
            assert.equal(new URL(page.url()).searchParams.get("lang"),other);
            counts.switches++;
            if (width !== 1440) continue;
            await open(n,lang);
            if (!await contents.evaluate(el => el.open)) await contents.locator("summary").click();
            await contents.locator('[aria-current="page"]').click();
            for (const neighbor of [n-1,n+1].filter(i => i >= 1 && i <= 14)) {
              await article.locator('.chapter-links a[href="#skripta/' + neighbor + '"]').click();
              await waitForChapter(neighbor,lang);
              await open(n,lang);
              counts.adjacent++;
            }
            const links = await article.locator('a[href^="#"]').evaluateAll(list => [...new Set(list.map(a => a.hash))]);
            const link = hash => article.locator('a[href="' + hash + '"]').first();
            const crossLinks = await article.locator(':scope > p a[href^="#skripta/"]').evaluateAll(list =>
              [...new Set(list.map(a => a.hash))]);
            for (const hash of crossLinks) {
              await link(hash).click();
              await waitForChapter(Number(hash.split("/")[1]),lang);
              await open(n,lang);
              counts.crossLinks++;
            }
            for (const hash of links.filter(h => h.endsWith("/skripta") && !h.startsWith("#zkouska"))) {
              await article.locator("details summary").click();
              await link(hash).scrollIntoViewIfNeeded();
              const y = await page.evaluate(() => scrollY);
              await link(hash).click();
              await page.waitForFunction(hash => location.hash === hash && !!document.querySelector("#module > :first-child"), hash);
              await page.locator(".reader-back").click();
              await waitForChapter(n,lang);
              assert.equal(await article.locator("details").evaluate(el => el.open), true);
              await page.waitForFunction(y => Math.abs(scrollY - y) < 30, y);
              await article.locator("details summary").click();
              counts.labs++;
            }
            await link("#zkouska/" + n + "/skripta").click();
            const card = page.locator('[data-q="' + (n-1) + '"]');
            await card.locator("summary").filter({hasText: lang === "en" ? "Full explanation" : "Podrobné vysvětlení"}).click();
            await card.locator('a[href="#skripta/' + n + '"]').click();
            await waitForChapter(n,lang);
            counts.exams++;
          }
        }
        await page.goto(base + "/?lang=en#zkouska");
        await page.locator("#shuffle").click();
        const seen = new Set();
        for (let i = 0; i < 14; i++) {
          seen.add(await page.locator("[data-q]").getAttribute("data-q"));
          if (i === 0) {
            await page.locator("#q-time").click();
            await page.locator('[data-mark="1"]').click();
          }
          await page.locator("#q-next").click();
        }
        assert.equal(seen.size,14);
        await page.selectOption("#q-filter","weak");
        assert.equal(await page.locator("[data-q]").count(),1);
        await page.locator("#sequence").click();
        await page.locator('#nav a[href="#test"]').click();
        await page.evaluate(() => document.querySelectorAll("fieldset").forEach(f => f.querySelector("input").click()));
        await page.locator("#quiz-form button").click();
        assert.ok(await page.locator("#quiz-score").textContent());
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ counts, rows, numericNotes, issues: [...issues] }, null, 2));
assert.equal(issues.size, 0, "Review the reported reader issues");
