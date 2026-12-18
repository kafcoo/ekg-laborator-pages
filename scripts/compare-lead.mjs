import {readFile,writeFile} from "node:fs/promises"
import {measured,compare} from "../src/sim/reference.js"
import assert from "node:assert/strict"
const sources=JSON.parse(await readFile(new URL("../assets/sim/sources.json",import.meta.url)))
const reference=measured(JSON.parse(await readFile(new URL("../data/filter.json",import.meta.url))).hp)
const original=compare(sources,reference,false)
const fitted=compare(sources,reference)
assert(Math.abs(fitted.simRR-reference.rr)<=1)
assert.equal(original.simRR,834)
assert(fitted.b.wave.every((v,i)=>reference.lower[i]<=v&&v<=reference.upper[i]))
for(const r of [original,fitted]){
 console.log('Sinus',r.a.beats.length,'beats · RR',r.simRR,'ms · S/R',r.sa.s.toFixed(3),'T/R',r.sa.t.toFixed(3),'· r',r.corr.toFixed(3))
}
const {a,b,sa,sb,rr,simRR,corr,fs,refFs,before}=fitted
console.log('Reference II',b.beats.length,'beats · RR',rr,'ms · S/R',sb.s.toFixed(3),'T/R',sb.t.toFixed(3))
if (process.argv[2]) {
  const X = (t) => 92 + (t + 240) * 1.3,
    Y = (v) => 384 - v * 216;
  const trace = (wave, rate, color, dash) =>
    '<path fill="none" stroke="' +
    color +
    '" stroke-width="2.7" stroke-linejoin="round" stroke-dasharray="' +
    dash +
    '" d="' +
    Array.from({ length: 341 }, (_, i) => {
      const t = i * 2 - 240;
      return (
        (i ? "L" : "M") +
        X(t).toFixed(1) +
        " " +
        Y(wave[((before + t) * rate) / 1000]).toFixed(2)
      );
    }).join(" ") +
    '"/>';
  const parts = [];
  for (let ms = -200; ms <= 400; ms += 100)
    parts.push(
      `<path d="M${X(ms)} 137V520" stroke="#30455b"/><text x="${X(ms)}" y="546" text-anchor="middle">${ms}</text>`,
    );
  for (let n = -0.5; n <= 1; n += 0.25)
    parts.push(
      `<path d="M92 ${Y(n)}H976" stroke="${n === 0 ? "#6a859b" : "#30455b"}"/><text x="78" y="${Y(n) + 5}" text-anchor="end">${n.toFixed(2).replace(".", ",")}</text>`,
    );
  await writeFile(
    process.argv[2],
    `<svg xmlns="http://www.w3.org/2000/svg" width="1060" height="640" viewBox="0 0 1060 640">
 <rect width="1060" height="640" rx="18" fill="#101b29"/>
 <g font-family="system-ui,sans-serif" fill="#edf5ff"><text x="48" y="50" font-size="26" font-weight="700">Svod II · porovnání mediánových tepů</text>
 <text x="48" y="85" fill="#73e8ce">━━ Simulace · ${a.beats.length} tepů · RR ${simRR} ms</text>
 <text x="490" y="85" fill="#ffb881">┄┄ Školní záznam · ${b.beats.length} tepů · RR ${rr} ms</text>
 <g fill="#b3c5d8" font-size="14"><text x="92" y="124">Napětí vůči vrcholu R</text>${parts.join("")}
 <text x="976" y="577" text-anchor="end">Čas od vrcholu R (ms)</text>
 <text x="48" y="614">Každý tep je zarovnaný na R a přepočtený na R = 1. Frekvence modelu je přizpůsobena záznamu.</text></g>
 ${trace(b.wave, refFs, "#ffb881", "7 4")}${trace(a.wave, fs, "#73e8ce", "none")}</g></svg>`,
  );
}
