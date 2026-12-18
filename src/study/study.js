import { chapters } from "./chapters/index.js";
import { language, t } from "../shared/i18n.js";
import { examTopics } from "./exam.js";
import { guide } from "./guide.js";
import { visual, mountVisuals } from "./visual.js";

export const tr = (cs,en) => language === "en" ? en : cs;
const labels = [tr("Neprobráno","Unseen"),tr("Zopakovat","Repeat"),tr("Váhám","Unsure"),tr("Umím","Know it")];
const key = "dvk-study-v1";
let marks = {}, saved;
// Chapter of the study guide the exam page was opened from, kept across a lab visit.
export const studyOrigin = () => saved?.chapter ?? null;
try {
  const data = JSON.parse(localStorage.getItem(key));
  for (const {id} of guide) if ([1,2,3].includes(data?.[id])) marks[id] = data[id];
} catch {}
const indices = guide.map((_,i)=>i);
const status = i => marks[guide[i].id] || 0;
const fold = (label,body) => `<details><summary>${label}</summary>${body}</details>`;
const p = s => `<p>${s}</p>`;
function topic(i, single) {
  const n = i+1, item = examTopics[i], {question,answer} = item[language];
  const [hint,oral,memo,trap,extra,solution] = guide[i][language];
  const title = `<span class="q-num">${String(n).padStart(2,"0")}</span>${question}`;
  const content = `<div class="q-body">
    <div class="controls"><a href="#zkouska/${n}">${tr("Odkaz na otázku","Question link")} ↗</a></div>
    ${fold(tr("Nápověda","Hint"),p(hint))}
    ${fold(tr("Ústní odpověď · 30–60 s","Oral answer · 30–60 s"),p(oral)+`<p class="callout">${memo}</p>`)}
    ${visual(n)}
    ${fold(tr("Podrobné vysvětlení","Full explanation"),answer.map(p).join("")+`<p class="source">${t(item.reference)}</p>${chapters.has(guide[i].id) ? `<a href="#skripta/${n}">${tr("Přečíst kapitolu ve skriptech","Open study guide")} →</a>` : ""}`)}
    ${fold(tr("Na co si dát pozor","Common pitfall"),p(trap))}
    ${fold(tr("Doplňující otázka","Follow-up question"),p(extra)+fold(tr("Řešení","Solution"),p(solution)))}
    <div class="controls q-actions"><a class="action" href="#${item.lesson}/${n}" data-lab="${n}">${tr("Vyzkoušet v laboratoři","Try in the lab")} →</a></div>
    <div class="controls ratings" role="group" aria-label="${tr("Sebehodnocení","Self-assessment")}">${labels.slice(1).map((s,k)=>`<button data-mark="${k+1}">${s}</button>`).join("")}</div></div>`;
  return single ? `<section class="card" data-q="${i}"><h2>${title}</h2>${content}</section>` :
    `<details data-q="${i}"><summary>${title} <small class="q-state"></small></summary>${content}</details>`;
}
export function study(root, route) {
  const back = route === "return" && saved;
  if (back) {
    root.replaceWith(back.root);
    requestAnimationFrame(()=>scrollTo(0,back.y));
    return back.stop;
  }
  let filter = "all", deck = [], pos = 0;
  let timer, start, elapsed = 0;
  const $ = sel => root.querySelector(sel);
  const list = () => indices.filter(i=>filter==="all" || (filter==="weak" ? [1,2].includes(status(i)) : status(i)===Number(filter)));
  function stop() {
    if(timer) {
      elapsed=Date.now()-start;
      $("#q-time").textContent=tr("Pokračovat","Resume");
    }
    clearInterval(timer);
    timer=null;
  }
  function update() {
    const counts = labels.map((_,k)=>indices.filter(i=>status(i)===k).length);
    $(".q-progress").innerHTML = labels.map((label,k)=>`<span data-level="${k}">${label} <b>${counts[k]}</b></span>`).join("");
    $(".q-bar").innerHTML = counts.map((c,k)=>`<i data-level="${k}" style="width:${100*c/guide.length}%"></i>`).join("");
    root.querySelectorAll("[data-q]").forEach(el=>{
      const level = status(+el.dataset.q), badge = el.querySelector(".q-state");
      if (badge) { badge.textContent=labels[level]; badge.dataset.level=level; }
      el.querySelectorAll("[data-mark]").forEach(b=>b.setAttribute("aria-pressed", +b.dataset.mark===level));
    });
  }
  function persist() {
    try { localStorage.setItem(key,JSON.stringify(marks)); }
    catch { $(".q-warning").hidden=false; }
    update();
  }
  function draw() {
    stop(); elapsed=0;
    const ids = list(), single = deck.length>0;
    const groups = [[tr("Anatomie a fyziologie srdce","Heart anatomy and physiology"),ids.filter(i=>i<7)],
      [tr("Snímání a analýza srdeční činnosti","Cardiac acquisition and analysis"),ids.filter(i=>i>=7)]];
    root.innerHTML = `<div class="stack exam-topics"><section class="card">
      <div class="q-progress" aria-live="polite"></div><div class="q-bar"></div>
      <div class="controls"><label>${tr("Výběr","Filter")} <select id="q-filter">
      ${[["all",tr("Všechny otázky","All questions")],["weak",tr("Slabá místa","Weak spots")],...labels.map((s,i)=>[String(i),s])].map(([v,s])=>`<option value="${v}" ${v===filter?"selected":""}>${s}</option>`).join("")}</select></label>
      <button class="primary" id="shuffle" ${ids.length?"":"disabled"}>${tr("Losovat","Shuffle")}</button>
      <button id="sequence" ${ids.length?"":"disabled"}>${tr("Postupně","In order")}</button>
      <button id="q-reset">${tr("Smazat hodnocení","Clear ratings")}</button></div>
      <p class="q-warning" hidden>${tr("Postup zůstane jen v paměti této stránky.","Progress is only held in memory.")}</p>
      ${single?`<div class="controls"><button id="all-q">☷ ${tr("Seznam","List")}</button>
      <button id="q-prev" ${pos?"":"disabled"}>← ${tr("Zpět","Back")}</button><strong>${pos+1} / ${deck.length}</strong>
      <button id="q-next">${pos===deck.length-1?tr("Dokončit","Finish"):tr("Další →","Next →")}</button>
      <button id="q-time">▷ ${tr("Stopky","Timer")}</button><output id="seconds">0 s</output></div>`:""}</section>
      ${single?topic(deck[pos],true):groups.filter(([,a])=>a.length).map(([name,a])=>`<section class="card"><h2>${name}</h2>${a.map(i=>topic(i,false)).join("")}</section>`).join("")||p(tr("Výběr je prázdný. Zkus jiný filtr.","No matches. Try another filter."))}
      <p class="source"><a href="https://docs.google.com/document/d/1lTwFdSu3awtTty969v8Q8Wis-IYoMk_smw9c7_-wT5E/mobilebasic">MPA-DVK – exam topics</a></p></div>`;
    update();
    mountVisuals(root);
    $("#q-filter").onchange = e=>{filter=e.target.value; deck=[]; draw();};
    $("#q-reset").onclick = ()=>{
      if(confirm(tr("Smazat všechna hodnocení otázek?","Clear all question ratings?"))) {marks={};persist();filter="all";deck=[];draw();}
    };
    function begin(random) {
      deck=list(); pos=0;
      if(random) for(let j=deck.length-1;j>0;j--){
        const k=Math.floor(Math.random()*(j+1));
        [deck[j],deck[k]]=[deck[k],deck[j]];
      }
      draw();
    }
    $("#shuffle").onclick=()=>begin(true);
    $("#sequence").onclick=()=>begin(false);
    if(single){
      $("#all-q").onclick=()=>{deck=[];draw();};
      $("#q-prev").onclick=()=>{pos--;draw();};
      $("#q-next").onclick=()=>{if(++pos===deck.length) deck=[];draw();};
      $("#q-time").onclick=e=>{
        if(timer){clearInterval(timer); timer=null; elapsed=Date.now()-start;}
        else {start=Date.now()-elapsed;timer=setInterval(()=>$("#seconds").value=Math.floor((Date.now()-start)/1000)+" s",250);}
        e.currentTarget.textContent=timer?tr("Pauza","Pause"):tr("Pokračovat","Resume");
      };
    }
    root.querySelectorAll("[data-mark]").forEach(b=>b.onclick=()=>{
      const i=+b.closest("[data-q]").dataset.q;
      marks[guide[i].id]=status(i)===+b.dataset.mark?0:+b.dataset.mark;
      persist();
      if(!single && filter!=="all" && !list().includes(i)) draw();
      for(const id of ["#shuffle","#sequence"]) $(id).disabled=!list().length;
    });
    root.querySelectorAll("[data-lab]").forEach(a=>a.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
      const [, from, via] = location.hash.slice(1).split("/");
      saved={root,stop,y:scrollY,chapter: via==="skripta" ? from : studyOrigin()};
      history.replaceState(null,"","#zkouska/return");
    });
  }
  draw();
  if(indices.includes(Number(route)-1)){
    const card=$('[data-q="'+(Number(route)-1)+'"]');
    card.open=true;
    requestAnimationFrame(()=>card.scrollIntoView({block:"start"}));
  }
  return stop;
}
