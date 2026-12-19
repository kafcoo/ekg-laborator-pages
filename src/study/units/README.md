# Unit data schema

One file per lab module (`<route key>.js`), default export:

```js
export default {
  topics: [4],          // exam topic numbers 1–14 this unit serves ([] if none, e.g. detekce)
  chapter: 4,           // study-guide chapter to read next (1–14) or null
  sim: { scenario: "rbbb", tab: "ecg" }, // optional: "In 3D" task, slugs in src/sim/links.js
  cs: { ... },          // Czech
  en: { ... },          // English, same structure and same order of items
};
```

Language object (plain text; `<b>`, `<i>`, `<sub>`, `<sup>` allowed, no other HTML):

| Field | Content |
|---|---|
| `summary` | One line for the start page (max ~110 characters). |
| `why` | 1–2 sentences: where this unit sits in the chain heart → leads → acquisition → filtering → detection → HRV → arrhythmias, and why it matters. |
| `goals` | 3–5 learning goals, each starting with a verb ("Vysvětlíš…", "You can explain…"). |
| `basics` | 3–5 sentences for a student with no biomedical background. |
| `terms` | 6–10 pairs `[czech, english]` — always Czech first, in both language objects. |
| `tasks` | 2–4 guided steps on the EXISTING controls of the module: `{ do: "Set … and watch …", answer: "…" }`. A practice card added to the module (Phase B) gets one extra task. |
| `sim` | Optional, only with top-level `sim`: `{ do, answer }` for the “In 3D” task with a button that opens the 3D lab on that scenario and tab. |
| `lab` | `{ name, moodle, notebook, watch }`: Moodle lab title; what students do there; notebook file name or `null`; what to notice. |
| `check` | Exactly 4 questions: `{ q, options: [3–4 strings], correct: index, why }`. Question i goes to practice test A, B, C, D (Procvičování), not into the unit page. |
