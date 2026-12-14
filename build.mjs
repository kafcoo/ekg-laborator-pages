import { cp, mkdir } from "node:fs/promises";

const files = [
  "index.html", "ekg-surfers.html", "style.css", "app.js", "analysis.js", "conduction.js", "flow.js", "flow.css", "electrodes.js", "electrodes.css", "acquisition.js", "acquisition.css",
  "labs.js", "lessons.js", "exam.js", "guide.js", "visual.js", "visual.css", "study.js", "i18n.js", "english.js", "heart.js", "atlas-notes.js", "atlas-comparison.js", "plot.js", "rhythms.js", "assets", "data",
];
await mkdir(new URL("./dist/", import.meta.url), { recursive: true });
for (const file of files) {
  await cp(new URL(file, import.meta.url), new URL("dist/" + file, import.meta.url), { recursive: true });
}
