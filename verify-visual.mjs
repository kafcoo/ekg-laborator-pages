import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
globalThis.location = { href: `https://example.test/?lang=${process.argv[2]}` };
const { visual, mountVisuals } = await import(pathToFileURL(resolve("visual.js")));
const assertRender = (demo, index, body) => {
  assert.ok(body.length > 100, `demo ${demo} option ${index} is empty`);
  assert.doesNotMatch(body, /\bNaN\b|\bInfinity\b|\bundefined\b/, `demo ${demo} option ${index} contains invalid values`);
};
let rendered = 0;
for (let demo = 1; demo <= 14; demo++) {
  const HTML = visual(demo);
  assert.match(HTML, new RegExp(`data-ev="${demo}"`));
  assert.match(HTML, process.argv[2] === "en" ? /Interactive chart or diagram/ : /Interaktivní graf nebo schéma/);
  const buttons = Array.from(HTML.matchAll(/data-ev-option="\d+"/g), () => ({
    event: {},
    addEventListener(name, callback) { this.event[name] = callback; },
    setAttribute(name, value) { this[name] = value; }
  }));
  const selector = HTML.includes("data-ev-select") && {
    value: 0,
    event: {},
    addEventListener(name, callback) { this.event[name] = callback; },
  };
  const dom = {
    dataset: { ev: String(demo) },
    open: false,
    event: {},
    addEventListener(name, callback) { this.event[name] = callback; },
    querySelectorAll: () => buttons,
    querySelector: name => ({ "[data-ev-content]": body, "[data-ev-status]": status, "[data-ev-select]": selector || null })[name],
  };
  const body = {};
  const status = {};
  mountVisuals({ querySelectorAll: () => [dom] });
  assert.equal(body.innerHTML, undefined);
  dom.open = true;
  dom.event.toggle();
  assertRender(demo, 0, body.innerHTML);
  if (selector) {
    for (let i = 0; i < 13; i++) {
      selector.value = String(i);
      selector.event.change();
      assertRender(demo, i, body.innerHTML);
      rendered += 1;
    }
  } else {
    buttons.forEach((button, i) => {
      button.event.click();
      assertRender(demo, i, body.innerHTML);
      assert.equal(button["aria-pressed"], "true");
      assert.ok(status.textContent);
      rendered += 1;
    });
  }
}
console.log(`${process.argv[2]}: ${rendered} variant renders passed`);
