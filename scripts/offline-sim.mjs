// Bundle the simulator as a portable single-page teaching aid, including CT surfaces and license notices.
import { readFile, writeFile, readdir } from "node:fs/promises";
const read = (path, enc = "utf8") =>
  readFile(new URL("../" + path, import.meta.url), enc);
const files = {};
for (const n of await readdir(new URL("../assets/sim/", import.meta.url))) {
  files[n] = await read("assets/sim/" + n, "base64");
}
const modules = {};
for (const name of [
  "three",
  "fieldB",
  "fieldC",
  "disease",
  "model",
  "inspect",
  "library",
  "engine",
  "reference",
  "ludbData",
  "cohort",
  "cycle",
  "plots",
  "visualState",
  "mechanics",
  "flow3d",
  "sections",
  "scene",
  "csv",
  "worker",
  "checks",
  "evidence",
  "reentry",
  "loopLab",
  "ptbData",
  "ptb",
  "ctGraph",
  "ctNetwork",
  "ctSignal",
  "ctLab",
  "volumeData",
  "volume",
  "coupled",
  "volumeLab",
  "ui",
]) {
  let js = await read("src/sim/" + name + ".js");
  if (name === "scene")
    js = js.replace(
      /const url\s*=\s*new URL[\s\S]*?const meta\s*=/,
      "const get=async name=>new Response(Uint8Array.from(atob(globalThis.ctFiles[name]),c=>c.charCodeAt(0)));const meta=",
    );
  if (name === "worker")
    js = js.replace(
      /const sources\s*=[\s\S]*?self.onmessage\s*=/,
      "const sources=Promise.resolve(" +
        (await read("assets/sim/sources.json")) +
        ");self.onmessage=",
    );
  if (name === "ui")
    js = js
      .replace(
        /new URL\(\s*['"]\.\/worker.js['"],\s*import.meta.url\s*\)/g,
        "globalThis.simWorker",
      )
      .replace(
        /import\s*\{\s*language\s*\}\s*from\s*['"]..\/shared\/i18n.js['"]/,
        "const language=document.documentElement.lang;",
      )
      .replaceAll(
        "#vedeni",
        "https://kafcoo.github.io/ekg-laborator-pages/#vedeni",
      );
  modules[name] = js;
}
modules.worker = [modules.fieldB, modules.fieldC, modules.disease, modules.model, modules.engine, modules.csv, modules.worker]
  .join("\n")
  .replace(/import\s*\{[^}]*\}\s*from\s*['"][^'"]+['"];?/g, "")
  .replace(/export /g, "");
modules.ui = modules.ui.replace(
  /new Worker\(globalThis.simWorker,\s*\{[^}]*\}\)/g,
  "new Worker(globalThis.simWorker)",
);
const html = `<!DOCTYPE html><html lang="cs" data-theme="dark"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DVK · 3D ECG Lab</title>
<style>${await read("styles/style.css")}\n${await read("styles/sim.css")}body{padding:10px 3vw}#sim{max-width:1410px;margin:auto}#locale{display:block;margin-left:auto}#sim .sHead #locale{margin:0 0 0 auto}</style>
<button id="locale">English</button><div id="sim">CT · …</div>
<!-- ${await read("src/sim/LICENSE-three.txt")} -->
<script type="module">
const locale=document.querySelector('#locale')
const en=location.hash==='#en'||(location.hash!=='#cs'&&new URLSearchParams(location.search).get('lang')==='en')
document.documentElement.lang=en?'en':'cs'
locale.textContent=en?'Česky':'English'
locale.onclick=()=>{location.hash=en?'cs':'en';location.reload()}
globalThis.dvkReference=${JSON.stringify(JSON.parse(await read("data/filter.json")).hp.slice(0, 10000))}
globalThis.ctFiles=${JSON.stringify(files)}
const modules=${JSON.stringify(modules).replaceAll("<", "\\u003c")}
const addresses={}
for(const [name,source] of Object.entries(modules)){
const raw=source.replace(/from\\s*['"]\\.\\/(\\w+)\\.js['"]/g,(_,dep)=>'from "'+addresses[dep]+'"')
addresses[name]=URL.createObjectURL(new Blob([raw],{type:'text/javascript'}))
}
globalThis.simWorker=addresses.worker
try{
const ui=await import(addresses.ui)
await ui.mount(document.querySelector('#sim'),'',new AbortController().signal)
document.querySelector('#sim .sHead').append(locale)
}catch(e){console.error(e);document.querySelector('#sim').textContent=(en?'WebGL 2 browser required. ':'Otevři v prohlížeči s WebGL 2. ')+e.message}
</script></html>`;
await writeFile(process.argv[2] || "DVK-3D.html", html);
