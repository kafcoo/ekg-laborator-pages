import { reader } from "./study/reader.js";
import { t, language, setLanguage } from "./shared/i18n.js";
import { canvas, colors, details, fmt, legend, plot, select, clearPlots, redrawPlots } from "./shared/plot.js";
import { atlas, normalCycle, sample, sinus } from "./labs/rhythms.js";
import { mountRhythmDetective } from "./labs/rhythm-detective.js";
import { mountLadderDraw } from "./labs/ladder-draw.js";
import { anatomy, leadNotes, acquisition, curriculum } from "./study/lessons.js";
import { study, studyOrigin, tr } from "./study/study.js";
import { anatomyExplorer, mountAnatomyExplorer } from "./labs/heart.js";
import { conductionMap, conductionGuide, mountConduction } from "./labs/conduction.js";
import { mountFlow } from "./labs/flow.js";
import { mountAxisDetective } from "./labs/axis-detective.js";
import { mountElectrodes } from "./labs/electrodes.js";
import { mountAcquisition } from "./labs/acquisition.js";
import { renderAtlasPair } from "./labs/atlas-comparison.js";
import { filterLab, qrsLab, hrvLab, opticalLab } from "./labs/labs.js";
import { unitTop, unitBottom } from "./study/unit-frame.js";
import { startPage } from "./study/start.js";
import { mountSampling } from "./labs/sampling.js";
import { mountChestMap } from "./labs/chest-map.js";
import { practiceTests } from "./study/practice.js";
import { atlasToSim, simLink } from "./sim/links.js";

const $ = id => document.getElementById(id);
const view = $("view");
document.documentElement.lang = language;
for (const element of document.querySelectorAll("[data-i18n]")) {
  element.textContent = t(element.textContent);
}
for (const element of document.querySelectorAll("[data-i18n-label]")) {
  element.setAttribute("aria-label", t(element.getAttribute("aria-label")));
}
const description = document.querySelector('meta[name="description"]');
description.content = t(description.content);
const languageSelect = $("language-select");
languageSelect.value = language;
languageSelect.onchange = () => setLanguage(languageSelect.value);
languageSelect.hidden = false;
const themeToggle = $("theme-toggle");
const theme = document.documentElement.dataset;
const updateThemeToggle = () => {
  const dark = theme.theme === "dark";
  themeToggle.textContent = dark ? t("Světlý režim") : t("Tmavý režim");
  document.querySelector('meta[name="theme-color"]').content = dark ? "#17181c" : "#f7f4f5";
};
themeToggle.onclick = () => {
  theme.theme = theme.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("ekg-theme", theme.theme); } catch {}
  updateThemeToggle();
  redrawPlots();
};
updateThemeToggle();
themeToggle.hidden = false;
const card = (title, body) => `<section class="card"><h2>${title}</h2>${body}</section>`;
const noteCards = notes => `<div class="details-grid">${notes.map(([title, text]) => details(title, text)).join("")}</div>`;
const source = text => t`<p class="source">Podklady · ${text}</p>`;
const hero = (title, intro) => `<header class="hero"><h1>${title}</h1><p>${intro}</p></header>`;
const option = (id, text) => `<button type="button" id="${id}">${text}</button>`;

const pages = {
  start: [tr("Start","Start"), "◎", tr("Průvodce předmětem MPC-DVK: co se v něm naučíš, v jakém pořadí a jak laboratoř používat na cvičení i před zkouškou.","A guide to the MPC-DVK course: what you will learn, in which order, and how to use the lab in seminars and before the exam."), target => startPage(target, pages)],
  vedeni: [t("Převodní systém"), "⌁", t("Sleduj cestu vzruchu srdcem a jeho stopu ve svodu II. Přehraj jeden srdeční cyklus nebo jej projdi krok po kroku."), conduction],
  simulator: [tr("3D laboratoř","3D laboratory"), "◇", "", simulator],
  skripta: [tr("Skripta","Study guide"), "▥", "", reader],
  zkouska: [t("Otázky ke zkoušce"), "▤", t("Zkus nejdřív odpovědět vlastními slovy. Pak rozbal vzorovou odpověď nebo si téma projdi v navazující lekci."), study],
  atlas: [tr("Arytmie a laddergram","Arrhythmias and laddergram"), "≋", t("Vyber libovolné dva rytmy. Porovnej jejich vlny na společné ose a pak si odkryj intervaly, mechanismus a rozlišovací znaky."), rhythmAtlas],
  anatomie: [t("Anatomie a oběh"), "♡", t("Projdi cestu krve oběma polovinami srdce a sleduj, které chlopně se během cyklu otevírají."), anatomyPage],
  svody: [t("Svody a elektrická osa"), "⊕", t("Otoč elektrickým vektorem a porovnej projekce téhož stahu v šesti končetinových svodech."), leadPage],
  snimani: [t("Snímání EKG"), "⊢", t("Sleduj signál od kontaktu elektrody s kůží přes zesílení a filtraci až po digitální vzorek."), acquisitionPage],
  filtrace: [t("Filtrace a šum"), "≋", t("Na stejném úseku porovnej původní EKG a filtrovaný průběh. V detailu zkontroluj zachování QRS i úseku ST."), filterLab],
  detekce: [t("Detekce QRS"), "⌖", t("Porovnej značky dvou detektorů a projdi, jak z EKG vznikne kandidát na QRS a lokalizovaná R značka."), qrsLab],
  hrv: [t("Variabilita rytmu"), "∿", t("Přejdi od značek R přes intervaly RR a kontrolu kvality až k tachogramu, grafům a ukazatelům HRV."), hrvLab],
  optika: [tr("Akční potenciál a optické mapování","Action potential and optical mapping"), "⊞", t("Vyber pixel v záznamu izolovaného srdce a porovnej jeho jas v čase s odvozenou mapou aktivace."), opticalLab],
  test: [t("Procvičování"), "✓", tr("Čtyři testy A–D s otázkami ze všech jednotek a neanotovaný proužek na rozpoznání rytmu.","Four tests A–D with questions from every unit, and an unlabelled strip for rhythm recognition."), quiz],
  zdroje: [t("Osnova a zdroje"), "▤", t("Najdi lekci k jednotlivým bodům zkoušky, podklady a stav doplnění."), sourcesPage],
  hra: [t("Hra EKG Surfers"), "▶", t("Uteč policajtovi a Mitral Wolfovi a odpovídej na otázky ze všech lekcí. Ovládání: šipky a mezerník, na mobilu swipe."), gamePage],
};

function simulator(target, route, view) {
  const life = new AbortController();
  const fail = tr("Model se nepodařilo načíst. Otevři 2D mapu.","Model unavailable. Open the 2D map.");
  target.innerHTML = '<div id="sim"><p role="status">'+tr("Načítám CT síť…","Loading CT mesh…")+'</p></div>';
  import("./sim/ui.js").then(({mount})=>{
    if (!life.signal.aborted) return mount(target.firstChild,route,life.signal,view);
  }).catch(error=>{
    if(life.signal.aborted)return;
    life.abort();
    console.error(error);
    target.innerHTML = '<a href="#vedeni">'+fail+'</a>';
  });
  return () => life.abort();
}

function gamePage(target) {
  target.innerHTML = '<div class="game-frame"><iframe src="games/ekg-surfers.html" title="EKG Surfers" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe></div>' +
    '<p class="game-note"><a href="games/ekg-surfers.html" target="_blank" rel="noopener">Otevřít hru na celou obrazovku</a></p>';
  const frame = target.querySelector("iframe");
  frame.addEventListener("load", () => frame.focus());
}

// Sidebar follows the course and the two halves of the exam topics.
// Keep "hra" last: verify-pages.cjs ends its walk on the game page.
const navGroups = [
  [tr("Úvod","Introduction"), ["start"]],
  [tr("Část 1 · Srdce a jeho elektrická aktivita","Part 1 · The heart and its electrical activity"), ["anatomie","vedeni","optika","svody"]],
  [tr("Část 2 · Snímání a analýza EKG","Part 2 · ECG acquisition and analysis"), ["snimani","filtrace","detekce","hrv","atlas"]],
  [tr("3D laboratoř (beta)","3D lab (beta)"), ["simulator"]],
  [tr("Studium a zkouška","Study and exam"), ["test","skripta","zkouska","zdroje","hra"]],
];
const grouped = new Set(navGroups.flatMap(([, keys]) => keys));
const rest = Object.keys(pages).filter(key => !grouped.has(key));
if (rest.length) navGroups.push([tr("Další","More"), rest]);
const navLink = key => `<a href="#${key}"><span class="nav-icon" aria-hidden="true">${pages[key][1]}</span>${pages[key][0]}</a>`;
$("nav").innerHTML = navGroups.map(([label, keys]) =>
  `<p class="nav-group">${label}</p>` + keys.filter(key => pages[key]).map(navLink).join("")).join("");

let leave;
function render(reset = false) {
  const [hash, route, origin] = location.hash.slice(1).split("/");
  if (hash === "obsah") { history.replaceState(null, "", location.pathname + location.search); return render(reset); }
  const key = Object.hasOwn(pages, hash) ? hash : "start";
  leave?.();
  clearPlots();
  const [title, , intro, setup] = pages[key];
  $("section-name").textContent = title;
  document.title = t`${title} · EKG laboratoř`;
  document.querySelectorAll("#nav a").forEach(link => {
    if (link.hash === "#" + key) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  view.innerHTML = (["skripta","simulator"].includes(key) ? "" : hero(title, intro)) + unitTop(key) + '<div id="module"></div>' + unitBottom(key, pages);
  const target = $("module");
  const chapter = origin === "skripta" ? route : key === "zkouska" && route === "return" ? studyOrigin() : null;
  if (/^([1-9]|1[0-4])$/.test(chapter ?? "")) {
    target.insertAdjacentHTML("beforebegin", `<a class="reader-back" href="#skripta/${chapter}/return">← ${tr("Zpět do skript","Back to study guide")} · ${chapter}</a>`);
  }
  if (!["start","skripta","zkouska","test","zdroje","hra","simulator"].includes(key)) {
    const n = Number(route);
    const back = origin !== "skripta" && n >= 1 && n <= 14 && Number.isInteger(n) ?
      `<a href="#zkouska/return">← ${tr("Zpět na otázku","Back to question")} ${n}</a>` : "";
    target.insertAdjacentHTML("beforebegin", `<div class="controls">${back}
      <button id="restart">${tr("Obnovit pokus","Reset experiment")}</button></div>`);
    $("restart").onclick = () => render(true);
  }
  const cleanup = setup(target,route,origin);
  if (route && key !== "simulator" && key !== "skripta" && key !== "zkouska" && !reset) Promise.resolve(cleanup).then(()=>{
    if (!target.isConnected) return;
    const set = (id,value) => {
      const field = $(id);
      if (!field) return;
      field.value = value;
      field.dispatchEvent(new Event(field.type==="range"?"input":"change"));
    };
    switch (+route) {
      case 2: set("valves",2); $("blood-flow").scrollIntoView(); break;
      case 3: target.querySelector(".details-grid")?.scrollIntoView(); break;
      case 4: set("clock",300); break;
      case 5: set("image-mode","delta"); break;
      case 6: set("lead-active","aVF"); if (origin !== "skripta") $("lead-electrodes")?.scrollIntoView(); break;
      case 7: set("axis",-20); break;
      case 8: set("filter-section","mains"); break;
      case 9: $("acq-2")?.click(); break;
      case 10: $("acq-1")?.click(); break;
      case 11: $("acq-5")?.click(); break;
      case 12: set("filter-section","drift"); break;
      case 13: set("case","pvc"); set("compare-case","mobitz1"); $("ladder-toggle")?.click(); break;
      case 14: set("hrv-source","long"); set("hrv-chart","poincare"); break;
    }
  });
  leave = typeof cleanup === "function" ? cleanup : null;
}
window.addEventListener("hashchange", () => {
  if (location.hash === "#obsah") return;
  render();
  window.scrollTo(0, 0);
  $("obsah").focus({ preventScroll: true });
});

const phases = [
  [0, t("SA uzel"), t("SA uzel vytváří vzruch. Samostatnou vlnu uzlu na povrchovém EKG nevidíme.")],
  [.12, t("Vlna P"), t("Vzruch aktivuje pravou i levou síň. Jejich depolarizace vytváří vlnu P.")],
  [.211, t("Převod přes AV uzel"), t("Převod se zpomaluje. PQ měříme od začátku P do začátku QRS a zahrnuje také aktivaci síní.")],
  [.257, t("Hisův svazek"), t("Vzruch pokračuje Hisovým svazkem. Jeho vlastní aktivita se ve svodu II samostatně neprojeví.")],
  [.280, t("Komplex QRS"), t("Raménka a fascikly rozvedou vzruch. Začíná depolarizace komor, která tvoří QRS.")],
  [.329, t("Purkyňova síť"), t("Purkyňova síť rychle aktivuje další oblasti komor. Repolarizace síní bývá v QRS překrytá.")],
  [.37, t("Úsek ST"), t("Komory jsou z větší části depolarizované. Rozdíl potenciálů v tomto svodu je malý.")],
  [.452, t("Vlna T"), t("Komorový myokard se repolarizuje a vzniká vlna T.")],
];

function conduction(target) {
  target.innerHTML = t`<div class="stack"><div class="grid wire-layout">
    <section class="card"><div class="card-head"><h2>Mapa vedení</h2><span class="tag">Schéma</span></div>
    ${conductionMap()}
    <div class="wire-scrub"><label for="wire-time">${tr("Posunout vzruch","Move through the cycle")} <output id="wire-ms"></output></label>
    <input type="range" min="0" max="850" step="1" value="0" id="wire-time"></div>
    <div class="controls tissue-controls">
      <label><input type="checkbox" id="show-tissue" checked> Svalovina</label>
      <label><input type="checkbox" id="show-pathway" checked> Převodní dráhy</label>
    </div>
    ${legend([["var(--wave-front)",t("Čelo aktivace")],["var(--wave-active)",t("Depolarizovaná svalovina")],["var(--wave-recovery)",t("Repolarizace")]])}
    <p class="source">Tečky představují oblasti svaloviny a barva jejich elektrický stav. Mechanický stah na aktivaci navazuje. Časování i rozložení vlny jsou schematické.</p>
    <p class="source"><a href="https://pubmed.ncbi.nlm.nih.gov/5482907/">Aktivace lidského srdce · Durrer a kol.</a></p></section>
    <section class="card"><div class="card-head"><h2>Jeden sinusový cyklus</h2><span class="tag">Svod II</span></div>
    ${canvas("cycle", t("Syntetické EKG se synchronizovaným časovým kurzorem"), "tall")}
    <div class="legend">Syntetický průběh · PQ 160 ms · QRS 90 ms</div>
    <div class="controls">${option("play", t("Přehrát cyklus"))}${option("prev", t("Předchozí"))}${option("next", t("Další krok"))}
    ${select("cycle-speed", t("Tempo"), [["10",t("10× pomaleji")],["20",t("20× pomaleji")],["50",tr("50× pomaleji","50× slower")]])}</div>
    <label for="clock">Čas v cyklu <output id="clock-value"></output></label><input id="clock" type="range" min="0" max="850" value="0" aria-label="Čas v cyklu v milisekundách">
    ${conductionGuide()}</section></div>
    <section class="card"><div class="card-head"><h2>Co se právě děje</h2><span id="phase-label" class="tag"></span></div>
    <p id="phase-copy" class="callout" aria-live="polite"></p>
    <div class="phase-buttons">${phases.map(([, name], i) => option("phase-" + i, name)).join("")}</div>
    ${source(t("Heart anatomy, sn. 43–54 · Zápočet, s. 1"))}</section>
    <div class="grid">${card(t("Změny rytmu"), t('<p>Porovnej sinusový rytmus s komorovou extrasystolou a postupnou AV blokádou.</p><a class="action" href="#atlas">Otevřít atlas</a>'))}${card(t("Krevní oběh"), t('<p>Projdi mechanický cyklus, tok krve a chlopně na samostatné vrstvě.</p><a class="action" href="#anatomie">Otevřít anatomii</a>'))}</div></div>`;

  const drawConduction = mountConduction(target, ms=>move(ms));
  const signal = sample(normalCycle, "II", 0, .85);
  let time = 0, frame, phase = -1, playing = false;
  $("play").className = "primary";
  const update = () => {
    let nextPhase = phases.findLastIndex(([start]) => time >= Math.round(start * 1000));
    if (time >= 640) nextPhase = 0;
    if (nextPhase !== phase) {
      phase = nextPhase;
      $("phase-label").textContent = time >= 640 ? t("Mezi cykly") : phases[phase][1];
      $("phase-copy").textContent = time >= 640 ? t("Repolarizace v modelu skončila. Izolinie trvá do další síňové aktivace.") : phases[phase][2];
      phases.forEach((_, i) => $("phase-" + i).setAttribute("aria-pressed", String(i === phase && time < 640)));
    }
    drawConduction(time);
    $("wire-time").value = time;
    $("wire-ms").value = fmt(time,0)+" ms";
    $("clock").value = time;
    $("clock").setAttribute("aria-valuetext", fmt(time, 0) + " ms");
    $("clock-value").value = "· " + fmt(time, 0) + " ms";
    $("prev").disabled = time === 0;
    $("next").disabled = time >= 640;
    plot($("cycle"), { series: [{ values: signal, step: .002 }], x: [0, .85], y: [-.4, 1.25], paper: true,
      events: [{ time: time / 1000, dash: false, color: colors.gold },
        { time: .15, label: "P", color: colors.accent, labelOnly: true },
        { time: .285, label: "QRS", color: colors.blue, labelOnly: true },
        { time: .52, label: "T", color: colors.alternate, labelOnly: true }],
      bands: [{ from: .12, to: .21, color: "var(--chart-accent-band)" }, { from: .28, to: .37, color: "var(--chart-blue-band)" }, { from: .452, to: .64, color: "var(--chart-alt-band)" }] });
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    playing = false;
    $("play").textContent = t("Přehrát cyklus");
  };
  const move = ms => { stop(); time = ms; phase = -1; update(); };
  $("wire-time").oninput = $("clock").oninput = e => move(Number(e.target.value));
  $("prev").onclick = () => move(Math.round((phases.findLast(([t]) => Math.round(t * 1000) < time)?.[0] ?? 0) * 1000));
  $("next").onclick = () => move(Math.round((phases.find(([t]) => Math.round(t * 1000) > time)?.[0] ?? .64) * 1000));
  phases.forEach(([t], i) => $("phase-" + i).onclick = () => move(Math.round(t * 1000)));
  $("play").onclick = () => {
    if (playing) { stop(); return; }
    if (time >= 850) { time = 0; phase = -1; }
    playing = true;
    $("play").textContent = t("Pozastavit");
    let previous = performance.now(), progress = time;
    const animate = now => {
      progress += (now - previous) / Number($("cycle-speed").value);
      previous = now;
      time = Math.min(850, Math.round(progress));
      update();
      if (time === 850) stop();
      else frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
  };
  update();
  return stop;
}

function anatomyPage(target) {
  target.innerHTML = `<div class="stack">${anatomyExplorer()}<div id="blood-flow"></div><div id="chest-map"></div>
    ${card(t("Anatomie a fyziologie"), noteCards(anatomy))}</div>`;
  mountAnatomyExplorer(target);
  mountChestMap($("chest-map"));
  return mountFlow($("blood-flow"));
}

function rhythmAtlas(target) {
  const groups = Object.groupBy(Object.entries(atlas), ([, item]) => item.group);
  const options = Object.entries(groups).map(([group, items]) =>
    `<optgroup label="${group}">${items.map(([key, {name}]) => `<option value="${key}">${name}</option>`).join("")}</optgroup>`).join("");
  target.innerHTML = t`<div class="stack"><section class="card">
    <div class="grid atlas-selectors">
      <label for="case">První rytmus<select id="case">${options}</select></label>
      <label for="compare-case">Druhý rytmus<select id="compare-case">${options}</select></label>
    </div>
    <div class="controls">${option("reveal", t("Zobrazit vysvětlení"))}
    ${option("swap-rhythms", t("Prohodit rytmy"))}${option("ladder-toggle", t("Otevřít žebříček"))}${option("ladder-draw-jump", tr("Nakresli si sám ↓","Draw your own ↓"))}<a class="action" id="atlas-3d" href="#simulator">${tr("Tento rytmus ve 3D","This rhythm in 3D")} →</a></div>
    <p class="muted" id="atlas-origin"></p><div id="strips" class="stack"></div></section>
    <section class="card" id="rhythm-explanation" hidden></section>
    <section class="card" id="ladder-panel" hidden><h2>Žebříčkový diagram</h2><p id="ladder-rhythm" class="muted"></p>
    <div class="controls">${option("ladder-back", t("Předchozí vrstva"))}${option("ladder-next", t("Další vrstva"))}</div>
    <p id="ladder-copy" aria-live="polite"></p>${canvas("ladder", t("Žebříček se síňovou, převodní a komorovou úrovní"), "short")}
    ${legend([[colors.accent,t("Pozorovaná P a QRS")], [colors.gold,t("Odvozený převod nebo místo bloku")], [colors.blue,t("Modelový impulz SA uzlu")]])}</section>
    <div id="ladder-draw"></div><div id="rhythm-detective"></div></div>`;
  $("reveal").className = "primary";
  $("case").value = "mobitz1";
  $("compare-case").value = "mobitz2";
  let scene = atlas.mobitz1, revealed = false, ladderOn = false, level = 0, detective;
  function drawPair() {
    clearPlots();
    renderAtlasPair(target, $("case").value, $("compare-case").value, revealed);
    // Offer the 3D lab only for rhythms its model can show, and not while guessing.
    const sim = atlasToSim[$("case").value];
    $("atlas-3d").hidden = !sim || guessing;
    if (sim) $("atlas-3d").href = simLink(sim, "ecg");
    detective?.redraw();
    $("reveal").textContent = revealed ? t("Skrýt vysvětlení") : t("Zobrazit vysvětlení");
  }
  const blind = document.createElement("button");
  blind.textContent = tr("Hádat rytmus","Guess the rhythm");
  $("reveal").after(blind);
  let guessing = false;
  blind.onclick = () => {
    guessing = !guessing;
    blind.textContent = guessing ? tr("Odkrýt názvy","Reveal names") : tr("Hádat rytmus","Guess the rhythm");
    for (const el of target.querySelectorAll(".atlas-selectors,#swap-rhythms,#ladder-toggle,#ladder-draw-jump,#reveal,#atlas-3d")) el.hidden = guessing;
    if (guessing) {
      revealed = ladderOn = false;
      const keys = Object.keys(atlas).filter(k=>k!=="sinus");
      $("case").value = keys[Math.floor(Math.random()*keys.length)];
      $("compare-case").value = "sinus";
      $("case").onchange();
      target.querySelectorAll(".atlas-trace").forEach(panel=>{
        const heading = panel.querySelector("h3");
        const label = (panel.querySelector("canvas").id.startsWith("case-")?"A":"B") + " · " + heading.textContent.split(" · ").at(-1);
        heading.textContent = label;
        panel.querySelector("canvas").setAttribute("aria-label",label);
      });
    } else { revealed=true; drawPair(); }
  };
  const ladder = () => {
    $("ladder-panel").hidden = !ladderOn;
    $("ladder-toggle").textContent = ladderOn ? t("Skrýt žebříček") : t("Otevřít žebříček");
    if (!ladderOn) return;
    $("ladder-rhythm").textContent = t`První rytmus · ${scene.name}`;
    const { p, q } = scene.events;
    const tracks = [];
    const labels = ["P", "QRS", t("Obě řady s odvozeným vedením")];
    $("ladder-copy").textContent = [
      t("Začni na úrovni síní. Každou viditelnou P přenes ve stejném čase do horní řady."),
      t("Přidej QRS ve spodní řadě. U výpadku nech odpovídající místo prázdné."),
      t("Spoj události, které k sobě v tomto modelu patří. Přerušená čára a kříž označují odvozený výpadek, modrá modelový SA impulz.")
    ][level];
    $("ladder-copy").setAttribute("aria-label", labels[level] + ". " + $("ladder-copy").textContent);
    const track = (times, values, color, dots = false, dashed = false) => tracks.push({ times, values, color, dots, dashed });
    const mark = (time, row) => track([time, time], [row - .12, row + .12], colors.accent);
    p.forEach(({ t }) => mark(t, 2));
    if (level >= 1) q.forEach(({ t }) => mark(t, 0));
    const cross = (t, y, color) => {
      track([t - .035, t + .035], [y - .105, y + .105], color);
      track([t - .035, t + .035], [y + .105, y - .105], color);
    };
    if (level >= 2) {
      q.filter(event => event.p != null).forEach(event => track([event.p, event.t], [2, 0], colors.gold, false, true));
      const key = $("case").value;
      if (["mobitz1", "mobitz2", "av2to1", "av3", "high"].includes(key)) {
        p.filter(({ t }) => !q.some(event => event.p === t)).forEach(({ t }) => {
          const end = t + (key === "mobitz1" ? .23 : .12);
          track([t, end], [2, 1], colors.gold, false, true);
          cross(end, 1, colors.gold);
        });
      }
      if (scene.sa) {
        const delay = key === "sa1" ? .13 : .07;
        const origins = {
          sa2a: [{ time: .13, p: .31 }, { time: .93, p: 1.24 }, { time: 1.73, p: 2.12 }, { time: 2.53 },
            { time: 3.33, p: 3.68 }, { time: 4.13, p: 4.61 }, { time: 4.93, p: 5.49 }],
          sa2b: [...p.map(event => ({ time: event.t - delay, p: event.t })), { time: 2.82 }],
          sa3: sinus(7).p.map(event => ({ time: event.t - delay })),
        }[key] ?? p.map(event => ({ time: event.t - delay, p: event.t }));
        origins.forEach(event => {
          track([event.time, event.p ?? event.time + .07], [2.67, event.p == null ? 2.38 : 2], colors.blue, false, true);
          if (event.p == null) cross(event.time + .07, 2.38, colors.blue);
        });
      }
      if (key === "junction") track([1.97, 2.073], [1, 2], colors.gold, false, true);
      if (key === "pvcReset") track([1.90, 2.05, 2.20], [0, 1, 2], colors.gold, false, true);
      if (["pvc", "interpolated", "bigeminy", "pvcReset", "endDiastolic", "ronT", "pvcCouplet", "av3"].includes(key)) {
        q.filter(event => event.p == null).forEach(({t}) => track([t], [.32], colors.gold, true));
      }
    }
    $("ladder-back").disabled = level === 0;
    $("ladder-next").disabled = level === 2;
    plot($("ladder"), { series: tracks, x: [0, scene.duration], y: [-.28, 2.98], yLabel: t("Úroveň"), yNames: {0: t("Komory"), 1: t("Převod"), 2: t("Síně"), 2.67: t("SA uzel")} });
  };
  $("case").onchange = () => {
    scene = atlas[$("case").value];
    level = 0;
    drawPair();
    ladder();
  };
  $("compare-case").onchange = () => { drawPair(); ladder(); };
  $("swap-rhythms").onclick = () => {
    const first = $("case").value;
    $("case").value = $("compare-case").value;
    $("compare-case").value = first;
    $("case").onchange();
  };
  $("reveal").onclick = () => { revealed = !revealed; drawPair(); ladder(); };
  $("ladder-toggle").onclick = () => { ladderOn = !ladderOn; ladder(); };
  $("ladder-draw-jump").onclick = () => $("ladder-draw").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  $("ladder-next").onclick = () => { level++; ladder(); };
  $("ladder-back").onclick = () => { level--; ladder(); };
  detective = mountRhythmDetective($("rhythm-detective"), { open: key => {
    if (guessing) blind.onclick();
    $("case").value = key;
    $("compare-case").value = "sinus";
    $("case").onchange();
    $("case").scrollIntoView({ block: "center" });
  } });
  mountLadderDraw($("ladder-draw"));
  drawPair();
}

function leadPage(target) {
  const directions = { I: 0, II: 60, III: 120, aVR: -150, aVL: -30, aVF: 90, "−aVR": 30 };
  const order = { regular: ["I", "II", "III", "aVR", "aVL", "aVF"], cabrera: ["aVL", "I", "−aVR", "II", "aVF", "III"] };
  const degrees = angle => angle * Math.PI / 180;
  const radial = (angle, distance) => [180 + Math.cos(degrees(angle)) * distance, 156 + Math.sin(degrees(angle)) * distance];
  const loop = Array.from({length: 97}, (_, i) => {
    const angle = i / 96 * 2 * Math.PI;
    return [(.5 - .5 * Math.cos(angle)) * 100, Math.sin(angle) * 22 * (.5 - .5 * Math.cos(angle))];
  });
  target.innerHTML = `<div class="stack"><div class="grid feature">
    ${card(t("Šestiosý systém"), t`<svg class="map" viewBox="0 0 360 312" role="img" aria-label="Šest končetinových os, okamžitý vektor a jeho výuková smyčka">
      <circle cx="180" cy="156" r="114" fill="var(--plot)" stroke="var(--map-stroke)"/>
      <g id="lead-axes"></g><path id="vcg-loop" fill="none" stroke="${colors.blue}" stroke-width="2"/><path id="mean-axis" fill="none" stroke="${colors.accent}" stroke-width="3"/><circle id="axis-end" r="4" fill="${colors.accent}"/>
    </svg>` + t('<label for="axis">Elektrická osa <output id="angle-value"></output></label><input id="axis" type="range" min="-180" max="180" value="60"><p id="axis-hint" class="callout" aria-live="polite"></p>') + legend([[colors.accent, t("Výsledný směr")], [colors.blue, t("Schematická smyčka QRS")]]))}
    ${card(t("Projekce téhož modelového stahu"), '<div class="controls">' + select("lead-order", t("Řazení"), [["regular",t("Standardní")],["cabrera","Cabrera"]]) + select("lead-active", t("Zobrazený svod"), []) + '</div>' + canvas("projection", t("Modelová projekce QRS")) + '<div id="lead-values" class="table-wrap"></div>')}
    </div><div id="axis-detective"></div><div id="lead-electrodes"></div>${card(t("Jak vzniká dvanáct svodů"), noteCards(leadNotes) + source(t('Lead systems, sn. 2–46 · Zápočet, s. 1 · <a href="https://doi.org/10.1016/j.jacc.2007.01.024">AHA, technologie EKG a Cabrera</a>')))}</div>`;
  const update = () => {
    const theta = +$("axis").value;
    const leads = order[$("lead-order").value];
    const selected = $("lead-active").value;
    const end = radial(theta, 103);
    const axisText = theta >= -30 && theta <= 90 ? t("orientační běžné rozmezí") :
      theta > 90 && theta < 180 ? t("pravá odchylka") : theta >= -90 && theta < -30 ? t("levá odchylka") : t("extrémní osa");
    $("angle-value").value = fmt(theta, 0) + "°";
    $("axis-hint").textContent = t`${fmt(theta, 0)}° · ${axisText}. Pro odhad sleduj znaménka projekcí I, aVF a II.`;
    $("axis-end").setAttribute("cx", end[0]); $("axis-end").setAttribute("cy", end[1]);
    $("mean-axis").setAttribute("d", `M180 156 L${end.join(" ")}`);
    $("lead-axes").innerHTML = leads.map(name => {
      const angle = directions[name];
      const far = radial(angle, 114), label = radial(angle, 132), near = radial(angle + 180, 114);
      const active = name === selected ? colors.gold : "var(--map-stroke)";
      return `<line x1="${near[0]}" y1="${near[1]}" x2="${far[0]}" y2="${far[1]}" stroke="${active}" stroke-width="1"/><text x="${label[0]}" y="${label[1] + 4}" text-anchor="middle">${name}</text>`;
    }).join("");
    const projected = loop.map(([x, y]) => [
      Math.cos(degrees(theta)) * x - Math.sin(degrees(theta)) * y,
      Math.sin(degrees(theta)) * x + Math.cos(degrees(theta)) * y,
    ]);
    $("vcg-loop").setAttribute("d", projected.map(([x, y], i) => `${i ? "L" : "M"}${180+x} ${156+y}`).join(" "));
    const angle = degrees(directions[selected]);
    const curve = projected.map(([x,y]) => (x * Math.cos(angle) + y * Math.sin(angle)) / 100);
    const signal = [...Array(30).fill(0), ...curve, ...Array(30).fill(0)];
    plot($("projection"), { series: [{ values: signal, step: .001 }], x: [0, .156], y: [-1.15,1.15], paper: true });
    $("lead-values").innerHTML = t`<table><thead><tr><th>Svod</th><th>Kladná osa</th><th>Projekce směru</th></tr></thead><tbody>${leads.map(name => {
      const direction = directions[name], value = Math.cos(degrees(theta - direction));
      return `<tr><td>${name}</td><td>${direction}°</td><td>${fmt(Math.abs(value) < .005 ? 0 : value, 2)} mV</td></tr>`;
    }).join("")}</tbody></table>`;
  };
  const reorder = () => {
    const old = $("lead-active").value, leads = order[$("lead-order").value];
    $("lead-active").innerHTML = leads.map(name => `<option>${name}</option>`).join("");
    $("lead-active").value = leads.includes(old) ? old : "II";
    update();
  };
  $("axis").oninput = update;
  $("lead-order").onchange = reorder;
  $("lead-active").onchange = update;
  reorder();
  mountAxisDetective($("axis-detective"));
  return mountElectrodes($("lead-electrodes"));
}

function acquisitionPage(target) {
  const steps = [t("Elektroda"), t("Rozhraní"), t("Zesilovač"), "DRL", t("Filtr a převodník"), t("Nadvzorkování"), t("Komprese")];
  target.innerHTML = `<div class="stack">
    ${card(t("Snímací řetězec"), '<div class="controls" id="acq-steps">' + steps.map((name, i) => option("acq-" + i, name)).join("") + '</div><div id="acq-copy" class="callout" aria-live="polite"></div>' + source(t("ECG acquisition HW, s. 2–68 · Zápočet, s. 2")))}
    <div id="acquisition-lab"></div><div id="sampling-lab"></div><div class="grid">
    ${card(t("Souhlasný a rozdílový signál"), t('<label for="cmrr">Potlačení CMRR <output id="cmrr-value"></output></label><input id="cmrr" type="range" min="20" max="100" step="10" value="60">') + canvas("amp", t("Rozdílová složka EKG s příměsí souhlasného signálu")) + '<p id="amp-copy" class="source"></p>')}
    ${card(t("Softwarová akvizice"), t('<p class="callout">Výklad nadvzorkování a komprese v této části vychází ze zadání zkouškových okruhů a externích technických podkladů (Analog Devices AN-2003 a AHA).</p>') + noteCards(acquisition.slice(5)) + source(t('<a href="https://www.analog.com/en/resources/app-notes/an-2003.html">Analog Devices AN-2003</a> · <a href="https://doi.org/10.1016/j.jacc.2007.01.024">AHA, technologie EKG</a>')))}
    </div></div>`;
  const step = n => {
    const [name, text] = acquisition[n];
    $("acq-copy").innerHTML = `<strong>${name}</strong><p>${text}</p>`;
    steps.forEach((_, i) => $("acq-" + i).setAttribute("aria-pressed", String(n === i)));
  };
  steps.forEach((_, i) => $("acq-" + i).onclick = () => step(i));
  const update = () => {
    const cmrr = Number($("cmrr").value);
    const residue = 120 * 10 ** (-cmrr / 20);
    const clean = sample(normalCycle, "II", 0, .85, 1000);
    const output = clean.map((v, i) => v + residue * Math.sin(2 * Math.PI * 50 * i / 1000));
    $("cmrr-value").value = cmrr + " dB";
    $("amp-copy").textContent = t`Model vztažený na vstup. Ze souhlasného brumu 120 mV zbývá ${fmt(residue, 4)} mV. Červená křivka ukazuje čistou diferenciální složku, fialová výstup s reziduem.`;
    plot($("amp"), { series: [{ values: output, step: .001, color: colors.alternate }, { values: clean, step: .001 }], x: [0, .85], y: [-1.5, 1.8] });
  };
  $("cmrr").oninput = update;
  step(0);
  update();
  mountSampling($("sampling-lab"));
  return mountAcquisition($("acquisition-lab"));
}

function quiz(target) {
  const sampleQuiz = [atlas.pvc, atlas.mobitz1, atlas.pac];
  target.innerHTML = `<div class="stack">
    ${card(t("Neanotovaný proužek"), '<div class="controls">' + select("quiz-strip", t("Ukázka"), [["0","A"],["1","B"],["2","C"]]) + option("strip-answer", t("Odkrýt řešení")) + '</div>' +
    t('<p class="muted">Syntetický svod II. Najdi odchylku v rytmu a vysvětli, jak vznikla.</p>') + canvas("blind", t("Neanotovaný výukový proužek")) + '<p id="strip-result" class="callout" hidden aria-live="polite"></p>')}
    ${card(tr("Testy A–D", "Tests A–D"), '<div id="practice"></div>' + source(t("Exam Topics, s. 1–2 · Zápočet, s. 5")))}</div>`;
  practiceTests($("practice"), pages);
  const update = reveal => {
    const scene = sampleQuiz[Number($("quiz-strip").value)];
    $("strip-result").hidden = !reveal;
    $("strip-result").textContent = reveal ? `${scene.name}. ${scene.change} ${scene.why}` : "";
    plot($("blind"), { series: [{ values: sample(scene.events, "II", 0, scene.duration), step: .002 }],
      x: [0, scene.duration], y: [-1.25, 1.35], paper: true,
      events: reveal ? (scene.eventsMark ?? [[scene.focus, t("Studovaný stah")]]).map(([time,label],i) => ({ time,label,lane:i })) : [] });
  };
  $("quiz-strip").onchange = () => update(false);
  $("strip-answer").onclick = () => update($("strip-result").hidden);
  update(false);
}

function sourcesPage(target) {
  target.innerHTML = `<div class="stack">${card(t("Obě strany zkouškových okruhů"), t`<div class="table-wrap"><table>
    <thead><tr><th>Bod osnovy</th><th>Lekce</th><th>Opora v materiálech</th></tr></thead><tbody>
    ${curriculum.map(([subject, key, reference]) => `<tr><td>${subject}</td><td><a href="#${key}">${pages[key][0]}</a></td><td>${reference}</td></tr>`).join("")}
    </tbody></table></div>` + source(t("MPA-DVK – Exam Topics, s. 1–2 a MPC-DVK – Zápis k zápočtu, s. 1–5")))}
    ${card(t("Doplňující zdroje a mezery"), t`<p>Výklad nadvzorkování, komprese a části o Cabrerově řazení vychází ze zkouškových okruhů, zápisu k zápočtu a níže uvedených externích technických zdrojů.</p>
    <ul><li><a href="https://www.analog.com/en/resources/app-notes/an-2003.html">Analog Devices AN-2003 · nadvzorkování v ADC</a></li>
    <li><a href="https://doi.org/10.1016/j.jacc.2007.01.024">AHA · technologie, komprese a zobrazení EKG</a></li>
    <li><a href="https://pubmed.ncbi.nlm.nih.gov/3997178/">Pan a Tompkins · původní detektor</a></li>
    <li><a href="https://doi.org/10.1161/01.cir.93.5.1043">Task Force · metody a jednotky HRV</a></li>
    <li><a href="https://doi.org/10.1161/CIR.0000000000000628">ACC/AHA/HRS · klasifikace AV převodu včetně poměru 2:1</a></li></ul>`
    + t('<p>Naměřené EKG nemá referenční R anotace. U videa izolovaného srdce chybí podložená snímková frekvence a u souboru RR podrobný popis záznamu. Laboratoře tyto meze uvádějí vedle dat.</p>'))}</div>`;
}

// Skip link: move focus to the content without replacing the module route (#obsah would blank the page on reload).
document.querySelector(".skip")?.addEventListener("click", event => {
  event.preventDefault();
  $("obsah").focus();
});
render();
