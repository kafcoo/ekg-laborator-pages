import { language } from "../shared/i18n.js";
import { guide } from "./guide.js";
import { examTopics } from "./exam.js";
import { chapters } from "./chapters/index.js";

const tr = (cs,en) => language === "cs" ? cs : en;
const names = [
  ["Anatomie srdce","Heart anatomy"], ["Chlopně a oběh","Valves and circulation"],
  ["Koronární oběh","Coronary circulation"], ["Převodní systém","Conduction system"],
  ["Akční potenciál a optika","Action potentials and optics"], ["EKG svody","ECG leads"],
  ["Elektrická osa","Cardiac axis"], ["Snímání a rušení","Acquisition and noise"],
  ["Zesilovač a DRL","Amplifier and DRL"], ["Elektrody","Electrodes"],
  ["Vzorkování a komprese","Sampling and compression"], ["Filtrace","Filtering"],
  ["Arytmologie","Arrhythmias"], ["Variabilita rytmu","Heart rate variability"]
];
const number = i => String(i+1).padStart(2,"0");
const positions = new Map();

export function reader(root, route, origin) {
  const i = guide.findIndex((_,k)=>String(k+1) === route);
  const current = i < 0 ? 0 : i;
  const n = current+1;
  const item = examTopics[current];
  const chapter = chapters.get(guide[current].id)[language];
  const group = (start,title) => `<h2>${title}</h2>${guide.slice(start,start+7).map((_,k)=>{
    const j = start+k;
    const label = `<span>${number(j)}</span> ${tr(...names[j])}`;
    return `<a href="#skripta/${j+1}" ${current===j?'aria-current="page"':""}>${label}</a>`;
  }).join("")}`;
  const adjacent = direction => {
    const j = current+direction;
    return guide[j] ? `<a rel="${direction<0?"prev":"next"}" href="#skripta/${j+1}">${direction<0?"← ":""}${tr(...names[j])}${direction>0?" →":""}</a>` : "";
  };
  root.innerHTML = `<div class="reader">
    <details class="contents"><summary>${tr("Obsah skript","Contents")} · ${chapters.size}/${guide.length}</summary>
      ${group(0,tr("I · Anatomie a fyziologie srdce","I · Heart anatomy and physiology"))}
      ${group(7,tr("II · Snímání a analýza srdeční činnosti","II · Acquisition and analysis of cardiac activity"))}
    </details>
    <article class="chapter">
      <div class="chapter-no">${tr("Kapitola","Chapter")} ${number(current)} / ${guide.length}</div>
      <h1>${chapter.title}</h1>
      <p class="chapter-question">${item[language].question}</p>
      ${chapter.body}
      <div class="controls"><a class="action" href="#zkouska/${n}/skripta">${tr("Procvičit otázku","Practise question")} ${n}</a>
      <a class="action" href="#${item.lesson}/${n}/skripta">${tr("Otevřít laboratoř","Open lab")} →</a></div>
      <div class="chapter-links">${adjacent(-1)}${adjacent(1)}</div>
    </article></div>`;
  const menu = root.querySelector(".contents");
  const wide = matchMedia("(min-width: 1100px)");
  const resize = () => { menu.open = wide.matches; };
  resize();
  wide.addEventListener("change",resize);
  menu.querySelector("[aria-current]").onclick = () => { if(!wide.matches) menu.open=false; };
  const key = language+guide[current].id;
  const folds = [...root.querySelectorAll("details")];
  root.onclick = event => {
    if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if(!event.target.closest('a[href$="/skripta"]')) return;
    positions.set(key,{ y:scrollY, open:folds.map(el=>el.open), wide:wide.matches });
    history.replaceState(null,"","#skripta/"+n+"/return");
  };
  const saved = positions.get(key);
  if(origin==="return" && saved) {
    folds.forEach((el,k)=>{
      if(el!==menu || saved.wide===wide.matches) el.open=saved.open[k];
    });
    requestAnimationFrame(()=>{ if(root.isConnected) scrollTo(0,saved.y); });
  }
  return () => wide.removeEventListener("change",resize);
}
