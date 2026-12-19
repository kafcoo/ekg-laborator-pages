// Usage: node scripts/validate-units.mjs . <key> [<key> ...]
// Checks unit data files against src/study/units/README.md.
import { pathToFileURL } from "node:url";
import { join } from "node:path";

const [repo, ...keys] = process.argv.slice(2);
const allowedTags = /<\/?(b|i|sub|sup)>/g;
let failed = 0;
const fail = (key, msg) => { failed++; console.log(`✗ ${key}: ${msg}`); };

for (const key of keys) {
  const { default: u } = await import(pathToFileURL(join(repo, "src/study/units", `${key}.js`)).href + `?t=${Date.now()}`);
  if (!Array.isArray(u.topics) || u.topics.some(n => !Number.isInteger(n) || n < 1 || n > 14)) fail(key, "topics must be integers 1–14");
  if (!(u.chapter === null || (Number.isInteger(u.chapter) && u.chapter >= 1 && u.chapter <= 14))) fail(key, "chapter must be 1–14 or null");
  for (const lang of ["cs", "en"]) {
    const x = u[lang];
    if (!x) { fail(key, `${lang} missing`); continue; }
    for (const f of ["summary", "why", "basics"]) if (typeof x[f] !== "string" || !x[f].trim()) fail(key, `${lang}.${f} empty`);
    if (x.summary?.length > 130) fail(key, `${lang}.summary longer than 130 chars`);
    if (!Array.isArray(x.goals) || x.goals.length < 3 || x.goals.length > 5) fail(key, `${lang}.goals must have 3–5 items`);
    if (!Array.isArray(x.terms) || x.terms.length < 6 || x.terms.length > 10 || x.terms.some(t => !Array.isArray(t) || t.length !== 2)) fail(key, `${lang}.terms must be 6–10 [cs, en] pairs`);
    if (!Array.isArray(x.tasks) || x.tasks.length < 2 || x.tasks.length > 4 || x.tasks.some(t => !t.do || !t.answer)) fail(key, `${lang}.tasks must be 2–4 {do, answer}`);
    if (u.sim && (!x.sim?.do || !x.sim?.answer)) fail(key, `${lang}.sim needs {do, answer} when sim is set`);
    if (!u.sim && x.sim) fail(key, `${lang}.sim set without top-level sim`);
    const lab = x.lab || {};
    for (const f of ["name", "moodle", "watch"]) if (!lab[f]) fail(key, `${lang}.lab.${f} empty`);
    if (!("notebook" in lab)) fail(key, `${lang}.lab.notebook missing (use null)`);
    if (!Array.isArray(x.check) || x.check.length !== 4) fail(key, `${lang}.check must have exactly 4 questions (one per practice test A–D)`);
    else x.check.forEach((c, i) => {
      if (!c.q || !c.why || !Array.isArray(c.options) || c.options.length < 3 || c.options.length > 4) fail(key, `${lang}.check[${i}] needs q, why, 3–4 options`);
      if (!Number.isInteger(c.correct) || c.correct < 0 || c.correct >= (c.options?.length || 0)) fail(key, `${lang}.check[${i}].correct out of range`);
    });
    const text = JSON.stringify(x).replace(allowedTags, "");
    if (/<[a-z\/]/i.test(text)) fail(key, `${lang} contains HTML other than <b>, <i>, <sub>, <sup>`);
  }
  if (u.cs && u.en) {
    for (const f of ["goals", "terms", "tasks", "check"]) if (u.cs[f]?.length !== u.en[f]?.length) fail(key, `cs/en ${f} counts differ`);
    u.cs.check?.forEach((c, i) => { if (u.en.check?.[i] && c.correct !== u.en.check[i].correct) fail(key, `check[${i}] correct index differs between cs and en`); });
    if (JSON.stringify(u.cs.terms) !== JSON.stringify(u.en.terms)) fail(key, "terms must be identical [cs, en] pairs in both languages");
  }
  if (u.sim) {
    const { simSlugs, simTabs } = await import(pathToFileURL(join(repo, "src/sim/links.js")).href);
    if (!simSlugs.includes(u.sim.scenario)) fail(key, `sim.scenario "${u.sim.scenario}" unknown`);
    if (!simTabs.includes(u.sim.tab)) fail(key, `sim.tab "${u.sim.tab}" unknown`);
  }
  if (!failed) console.log(`✓ ${key}`);
}
process.exitCode = failed ? 1 : 0;
