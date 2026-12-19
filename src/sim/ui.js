import { valves as valveGeometry, opening, tipRatio } from "./mechanics.js";
import { valveOpen } from "./visualState.js";
import { mountVolumeLab } from "./volumeLab.js";
import { mountCtLab } from "./ctLab.js";
import { mountEvidence } from "./evidence.js";
import { mountLoop } from "./loopLab.js";
import { mountPtb } from "./ptb.js";
import { chamberCycle, mountCycle } from "./cycle.js";
import { mountCohort } from "./cohort.js";
import { attachReference } from "./reference.js";
import { mountInspector } from "./inspect.js";
import { language } from "../shared/i18n.js";
import { simSlugs, simTabs, advancedTabs } from "./links.js";
import {
  defaults,
  preset,
  cases,
  configAt,
  check,
  conflict,
  conflictReason,
  timingCautions,
  escapePeriod,
  step,
  limits,
  clamp,
  sites,
  leads,
  electrodes,
} from "./model.js";
import { geometry, stage } from "./scene.js";
import { paint } from "./plots.js";
import { record, download, validate } from "./library.js";
const tr = (a, b) => (language === "en" ? b : a);
const conflictText = {
  bundles: ["Obě raménka jsou plně blokována.", "Both bundle branches are fully blocked."],
  rhythmEctopy: ["Zvolený rytmus nelze kombinovat s extrasystolami.", "The selected rhythm cannot be combined with ectopic beats."],
  wpwAv: ["Preexcitaci WPW nelze kombinovat s AV blokádou.", "WPW pre-excitation cannot be combined with AV block."],
  rhythmAv: ["Zvolený rytmus má vlastní pravidla AV převodu.", "The selected rhythm uses its own AV conduction rules."],
  leftFascicle: ["Při úplné blokádě levého raménka nelze nastavit blok jeho fasciklu.", "Fascicular block is unavailable when the left bundle branch is fully blocked."],
  rhythmWpw: ["Zvolený rytmus nelze kombinovat s preexcitací WPW.", "The selected rhythm cannot be combined with WPW pre-excitation."],
};
const cautionText = {
  rateErp: [
    "Refrakterita je delší než plánovaný interval. Některé plánované aktivace komor mohou vypadnout.",
    "The refractory period exceeds the scheduled interval. Some scheduled ventricular activations may be skipped.",
  ],
  pvcErp: [
    "Při stálém nastavení může komorová extrasystola připadnout do refrakterity.",
    "With fixed settings, a ventricular ectopic beat may fall within the refractory period.",
  ],
};
// Keep preset identifiers and numeric option values stable for saved runs.
const scenarioNames = cases.map(name => ({
  Brady: tr("Bradykardie", "Bradycardia"),
  Tachy: tr("Tachykardie", "Tachycardia"),
  Bigeminy: tr("Bigeminie", "Bigeminy"),
  Trigeminy: tr("Trigeminie", "Trigeminy"),
  Flutter: tr("Flutter síní", "Atrial flutter"),
  Ischemia: tr("Ischemie", "Ischaemia"),
  Infarct: tr("Infarktová jizva", "Infarct scar"),
  AF: tr("AF · fibrilace síní", "AF · atrial fibrillation"),
  VF: tr("VF · fibrilace komor", "VF · ventricular fibrillation"),
  VT: tr("VT · komorová tachykardie", "VT · ventricular tachycardia"),
})[name] ?? name);
const opts = (a) =>
  a.map((x, i) => '<option value="' + i + '">' + x + "</option>").join("");
const toggle = (k, label) =>
  '<label><input id="s-' + k + '" type="checkbox"> ' + label + "</label>";
const choice = (k, label, a) =>
  "<label>" +
  label +
  ' <select id="s-' +
  k +
  '">' +
  opts(a) +
  "</select></label>";
const sliders = {
  hr: [tr("Frekvence SA", "SA rate"), "bpm"],
  av: [tr("Nastavené AV zpoždění", "AV delay setting"), "ms"],
  r: [tr("Pravé raménko", "Right branch"), "%"],
  l: [tr("Levé raménko", "Left branch"), "%"],
  vel: [tr("Vedení myokardem", "Myocardial speed"), "%"],
  erp: [tr("Refrakterní doba komor", "Ventricular refractory period"), "ms"],
  every: [tr("Každý n-tý stah", "Every nth beat"), "×"],
  coupling: [tr("Vazba extrasystoly", "Ectopic coupling"), "%"],
  mass: [tr("Hmotnost LK", "LV mass"), "%"],
  rmass: [tr("Hmotnost PK", "RV mass"), "%"],
  force: [tr("Kontraktilita", "Contractility"), "%"],
  pulmonaryZ: [tr("Impedance plicnice", "Pulmonary Zc"), "dyn·s/cm⁵"],
  pesp: [tr("Potenciace po PVC", "Post-PVC potentiation"), "%"],
  res: [tr("Systémový odpor", "Systemic resistance"), "%"],
  compliance: [tr("Poddajnost aorty", "Aortic compliance"), "%"],
  sigma: [tr("Vodivost trupu", "Torso conductivity"), "%"],
};
const hints = {
  hr: tr(
    "Určuje odstup impulzů v sinusovém rytmu.",
    "Sets sinus impulse spacing.",
  ),
  av: tr(
    "Změna platí pro nově naplánované převody. Modelový odstup P → V se určuje z událostí. PR na EKG měř od začátku P do začátku QRS.",
    "Edits apply to newly scheduled conduction. Model P → V timing uses event timestamps. On the ECG, measure PR from P onset to QRS onset.",
  ),
  r: tr(
    "Nula simuluje blok pravého raménka.",
    "Zero models a blocked right branch.",
  ),
  l: tr(
    "Nula simuluje blok levého raménka.",
    "Zero models a blocked left branch.",
  ),
  vel: tr(
    "Vyšší rychlost zkrátí šíření po komorách.",
    "Faster speed shortens ventricular spread.",
  ),
  erp: tr(
    "Minimální odstup dvou komorových aktivací mimo VF.",
    "Minimum spacing between ventricular events outside VF.",
  ),
  every: tr(
    "PAC počítá sinusové impulzy, PVC přijaté komorové stahy.",
    "PAC counts sinus impulses, PVC counts accepted ventricular beats.",
  ),
  coupling: tr(
    "Odstup PAC od síňové aktivace nebo PVC od komorové aktivace v procentech základního cyklu.",
    "PAC from atrial activation or PVC from ventricular activation as a fraction of the underlying cycle.",
  ),
  mass: tr("Váha dipólů levé komory.", "Left ventricular dipole weight."),
  rmass: tr("Váha dipólů pravé komory.", "Right ventricular dipole weight."),
  force: tr(
    "Mění systolickou elastanci obou komor.",
    "Changes systolic elastance of both ventricles.",
  ),
  pulmonaryZ: tr(
    "Část plicního odporu u vstupu do plicnice. Zkus 20 a porovnej s nulou.",
    "Proximal part of pulmonary resistance. Compare 20 with zero.",
  ),
  pesp: tr(
    "Pokus po PVC. První další běžný stah zvýší aktivní elastanci obou komor o zvolené procento, druhý o polovinu.",
    "Experiment after a PVC. Boost active elastance of both ventricles by this percentage on the next native beat and by half on the second.",
  ),
  res: tr(
    "Odpor mezi aortou a systémovými žilami.",
    "Resistance between aorta and systemic veins.",
  ),
  compliance: tr(
    "Vztah mezi objemem a tlakem v aortě.",
    "Aortic volume to pressure relation.",
  ),
  sigma: tr(
    "Mění měřítko potenciálů v homogenním prostředí.",
    "Scales potentials in a uniform conductor.",
  ),
};
const picks = {
  rh: [tr("Rytmus", "Rhythm"), [0, 15, 16, 17, 18].map(i => scenarioNames[i])],
  avMode: [tr("Režim AV převodu", "AV conduction mode"), ["1:1", "Wenckebach", "Mobitz II", "III"]],
  extra: [tr("Extrasystoly", "Ectopic beats"), ["—", "PAC", "PVC"]],
  fasc: [tr("Fascikl", "Fascicle"), ["—", "LAFB", "LPFB"]],
  lesion: [
    tr("Ložisko LK", "LV region"),
    ["—", tr("Ischemie", "Ischaemia"), tr("Infarktová jizva", "Infarct scar")],
  ],
  focus: [tr("Původ PVC", "PVC origin"), ["RV", "LV"]],
  wpw: ["WPW", ["—", "WPW"]],
  swap: [
    tr("Záměna kabelů", "Swap cables"),
    ["—", "RA ↔ LA", "RA ↔ LL", "V1 ↔ V2"],
  ],
};
const slide = (k) => {
  const [a, b] = limits[k];
  const description = k === "av" ? ` aria-label="${sliders.av[0]}" aria-describedby="s-avTiming s-avHint"` : "";
  return `<label class="sSlide">${sliders[k][0]} <output id="s-${k}Val"></output><input type="range" min="${a}" max="${b}" id="s-${k}"${description}><small>${a}–${b} ${sliders[k][1]} · ${tr("výchozí", "default")} ${defaults[k]}</small><small class="sHint"${k === "av" ? ' id="s-avHint"' : ""}>${hints[k]}</small></label>`;
};
const onTimeGrid = (ms) => Math.ceil(ms / step) * step;
function missedResponse(e) {
  const name = e.kind === "pac" ? "PAC" : "P";
  const source = e.from != null ? name + " " + e.from + " ms" :
    e.kind === "pvc" ? "PVC" : tr("Podnět", "Stimulus");
  if (e.reason === "av")
    return source + tr(" bez převodu podle pravidla AV.", " blocked by the AV rule.");
  if (e.reason === "reset")
    return source + tr(" · čekající převod zrušen při restartu.", " · pending conduction cancelled at restart.");
  const at = source + " → " + e.t + " ms";
  if (e.reason === "postPVC")
    return at + tr(" · odpověď potlačena po PVC.", " · response suppressed after PVC.");
  return at + tr(" · odmítnuto, odstup ", " · rejected, interval ") +
    e.interval + " ms < ERP " + e.erp + " ms.";
}
function avTiming(c) {
  const saved = tr(
    `Uložené AV zpoždění ${c.av} ms se zde nepoužívá.`,
    `The saved AV delay of ${c.av} ms is inactive in this mode.`,
  );
  if (c.wpw) {
    // engine.js schedules WPW with a fixed delay, irrespective of c.av.
    const wpwDelay = 95;
    return tr(
      `WPW plánuje nové převody s pevnou preexcitací ${wpwDelay} ms, na časové mřížce ${onTimeGrid(wpwDelay)} ms. `,
      `WPW schedules new conduction with fixed pre-excitation of ${wpwDelay} ms, or ${onTimeGrid(wpwDelay)} ms on the time grid. `,
    ) + saved;
  }
  if (c.avMode === 3)
    return tr(
      `AV blokáda III. stupně má nezávislý náhradní rytmus z AV junkce (úzký QRS) s periodou ${escapePeriod} ms (asi ${Math.round(60000 / escapePeriod)}/min). `,
      `Third-degree AV block has an independent junctional escape rhythm (narrow QRS) with a ${escapePeriod} ms period (about ${Math.round(60000 / escapePeriod)}/min). `,
    ) + saved;
  if (c.rh >= 3)
    return tr(
      "Komorový rytmus se řídí vlastním časováním. ",
      "This ventricular rhythm uses its own timing. ",
    ) + saved;

  const setup = tr(
    `Nastavení ${c.av} ms → základní zpoždění ${onTimeGrid(c.av)} ms na mřížce po ${step} ms.`,
    `Setting ${c.av} ms → base delay ${onTimeGrid(c.av)} ms on the ${step} ms grid.`,
  );
  if (c.avMode === 1)
    return setup + tr(
      " U Wenckebacha se k základu u druhého a třetího kandidáta ve skupině přičte 42 a 84 ms.",
      " In Wenckebach, 42 and 84 ms are added to the base delay for the second and third candidates in each group.",
    );
  if (c.rh === 1)
    return setup + tr(
      " U fibrilace síní jde o vnitřní časování. Model nevykresluje jednotlivé P.",
      " In atrial fibrillation, this is internal timing. The model displays no discrete P waves.",
    );
  if (c.rh === 2)
    return setup + tr(
      " U flutteru model plánuje převod po každé druhé síňové události.",
      " In flutter, the model schedules conduction on every other atrial event.",
    );
  return setup;
}
const tabs = {
  heart: tr("Srdce", "Heart"),
  ecg: tr("12 svodů", "12 leads"),
  torso: tr("Hrudník", "Torso"),
  hemo: tr("Oběh", "Flow"),
  vector: "VCG",
  compare: "A/B",
  ptb: tr("QRS · PTB-XL", "QRS · PTB-XL"),
  loop: "Reentry",
  volume: tr("Komory CT", "Ventricles CT"),
  ct: tr("CT · okruh", "CT · circuit"),
  library: tr("Knihovna", "Library"),
};
const separateTabs = new Set(["volume", "loop", "ptb", "ct"]);
const tabButton = ([k, v]) =>
  `<button id="s-tab${k}" aria-controls="s-${separateTabs.has(k) ? k : "board"}">${v}</button>`;
const layerNames = {
  activity: tr("Aktivace", "Activation"),
  wires: tr("Dráhy", "Pathways"),
  motion: tr("Stahy", "Contraction"),
  vessels: tr("Cévy", "Vessels"),
  flow: tr("Průtok", "Flow"),
  vector: tr("Vektor", "Vector"),
  coronary: tr("Koronární mapa", "Coronary map"),
};
const structures = {
  10: [tr("Horní dutá žíla", "Superior vena cava"), "SVC"],
  12: [tr("Plicnice", "Pulmonary artery"), "PA"],
  13: [tr("Aorta", "Aorta"), "Ao"],
  21: [tr("Levá síň", "Left atrium"), "LA"],
  23: [tr("Pravá síň", "Right atrium"), "RA"],
  34: [tr("Pravá komora", "Right ventricle"), "RV"],
  35: [tr("Levá komora", "Left ventricle"), "LV"],
};
const initial = () => ({
  version: 1,
  time: 210,
  max: 210,
  logs: [[{ t: 0, c: defaults }]],
});
// Preserve v1 files, links and IndexedDB records written before these controls.
function withExperiments(state) {
  for (const log of state.logs)
    for (const { c } of log) {
      c.pulmonaryZ ??= 0;
      c.pesp ??= 0;
    }
  return state;
}
const round = (t) => 2 * Math.round(t / 2);
export async function mount(root, route, signal, view) {
  const $ = (k) => root.querySelector("#s-" + k);
  const model = await geometry(signal);
  if (signal.aborted) return;
  let state = initial(),
    layout = {};
  let prevSaved = null;
  try {
    const saved = await record("@last");
    if (saved && validate(saved)) state = prevSaved = withExperiments(saved);
    layout = (await record("@layout")) || {};
  } catch {}
  let badLink = false,
    linkHold = null;
  if (route?.startsWith("v1-"))
    try {
      const c = JSON.parse(
        atob(route.slice(3).replaceAll("-", "+").replaceAll("_", "/")),
      );
      if (!check(c) || conflict(c)) throw Error();
      state = initial();
      state.logs[0][0].c = { pulmonaryZ: 0, pesp: 0, ...c };
      linkHold = { json: JSON.stringify(state.logs), prev: prevSaved };
    } catch {
      badLink = true;
    }
  else if (simSlugs.includes(route)) {
    // A readable scenario link from the guide (#simulator/rbbb/ecg). Like a
    // shared link, it must not overwrite the autosave until the user edits.
    state = initial();
    state.logs[0][0].c = { ...defaults, ...preset[simSlugs.indexOf(route)] };
    linkHold = { json: JSON.stringify(state.logs), prev: prevSaved };
  }
  if (signal.aborted) return;
  const o = {
    tab: "heart",
    yaw: -0.22,
    pitch: 0.06,
    zoom: 1,
    cut: 220,
    axis: "z",
    pulmonary: true,
    fullVessels: false,
    solo: 0,
    activity: true,
    wires: true,
    flow: false,
    motion: false,
    vector: false,
    coronary: false,
    vessels: true,
    pin: 4,
    bspm: false,
    extended: false,
    opacity: 1,
    span: 1500,
    gain: 1.55,
    selected: [1, 6, 11],
    torso: false,
    seek,
  };
  const lab = tr("Elektrofyziologie", "Electrophysiology");
  root.innerHTML = `
 <div class="sHead"><div><small>KCL TORSO 3　/　CT</small><h1>${lab}</h1></div><div><span class="sBadge">${tr("Experimentální model", "Experimental model")}</span><div id="s-status" role="status"></div></div></div>
 <div class="sTabs" role="group" aria-label="${tr("Pohledy simulátoru", "Simulator views")}">${Object.entries(tabs)
   .filter(([k]) => !advancedTabs.has(k))
   .map(tabButton)
   .join("")}<button id="s-more" class="sMore" aria-expanded="false" aria-controls="s-advTabs">${tr("Pro pokročilé", "Advanced")} ▾</button><button id="s-startShow" class="sMore" aria-controls="s-start" hidden>${tr("Začni tady", "Start here")}</button>
 <span id="s-advTabs" class="sAdvTabs" role="group" aria-label="${tr("Pokročilé pohledy", "Advanced views")}" hidden><small>${tr("Nad rámec přednášek, pro zvídavé:", "Beyond the lectures, for the curious:")}</small>${Object.entries(tabs)
   .filter(([k]) => advancedTabs.has(k))
   .map(tabButton)
   .join("")}</span></div>
 <section id="s-start" class="sStart" aria-labelledby="s-startTitle">
 <div class="sStrip"><h2 id="s-startTitle">${tr("Začni tady", "Start here")}</h2><button id="s-startHide">${tr("Skrýt", "Hide")}</button></div>
 <p>${tr("Co se tu naučíš: jak šíření vzruchu srdcem vytváří 12 svodů EKG a co se na nich změní, když se vedení někde zablokuje. Ve 2D jednotkách jsi viděl každou část zvlášť, tady běží srdce, svody i oběh ve stejném okamžiku.", "What you will learn here: how the impulse spreading through the heart creates the 12-lead ECG, and what changes when conduction is blocked somewhere. The 2D units showed each part separately; here the heart, the leads and the circulation run at the same moment.")}</p>
 <ol>
 <li><button data-start="sinus">1 · Sinus</button> ${tr("V panelu Scénář (vpravo, na mobilu pod scénou) nastav sinusový rytmus tlačítkem <b>Sinus</b>.", "In the Scenario panel (on the right, below the scene on a phone), set sinus rhythm with the <b>Sinus</b> button.")}
 <details><summary>${tr("Co bys měl vidět", "What you should see")}</summary><p>${tr("Pravidelný rytmus 72/min. V panelu Scénář jsou pod popisem „Dílčí testy předvolby“: P kladná ve II, P → V 160 ms, QRS asi 84 ms.", "A regular rhythm at 72/min. Below the description in the Scenario panel, “Preset checks” show a positive P in II, P → V 160 ms and QRS about 84 ms.")}</p></details></li>
 <li><button data-start="play">2 · ▶ ${tr("Přehrát", "Play")}</button> ${tr("Přehraj cyklus tlačítkem <b>▶</b> (rychlost 0,25×) a sleduj, jak barva aktivace postupuje ze síní na komory. Kurzor v EKG běží ve stejném čase.", "Play the cycle with <b>▶</b> (speed 0.25×) and watch the activation colour move from the atria to the ventricles. The ECG cursor runs at the same time.")}
 <details><summary>${tr("Co bys měl vidět", "What you should see")}</summary><p>${tr("Vlna P vzniká, když se barví síně. Pak se aktivace na chvíli zastaví v AV uzlu (rovný úsek PQ) a QRS se objeví, až se rozsvítí komory. Vlna T přijde při repolarizaci komor.", "The P wave appears as the atria light up. Activation then pauses in the AV node (the flat PR segment), and the QRS appears when the ventricles light up. The T wave comes with ventricular repolarisation.")}</p></details></li>
 <li><button data-start="rbbb">3 · RBBB</button> ${tr("Přepni na blok pravého raménka (tlačítko <b>RBBB</b>), otevři záložku <b>12 svodů</b> a porovnej svod V1 se sinusem.", "Switch to right bundle branch block (the <b>RBBB</b> button), open the <b>12 leads</b> tab and compare lead V1 with sinus rhythm.")}
 <details><summary>${tr("Co bys měl vidět", "What you should see")}</summary><p>${tr("Pravá komora se aktivuje pozdě, pomalu svalovinou zleva. QRS se rozšíří asi na 136 ms (v sinu 84 ms), konec QRS je ve V1 kladný a v I a V6 záporný. To je široké S v laterálních svodech, které znáš z atlasu arytmií.", "The right ventricle is activated late, slowly through the muscle from the left. The QRS widens to about 136 ms (84 ms in sinus rhythm); its end is positive in V1 and negative in I and V6, the broad lateral S wave you know from the arrhythmia atlas.")}</p></details></li>
 </ol>
 <p class="sStartMore">${tr("Další úkoly „Ve 3D“ najdeš v jednotkách Anatomie a oběh, Převodní systém, Svody a elektrická osa a Arytmie. Expertní režim a záložky pro pokročilé nejsou ke zkoušce potřeba.", "More “In 3D” tasks are in the units Anatomy and circulation, Conduction system, Leads and electrical axis, and Arrhythmias. Expert mode and the advanced tabs are not needed for the exam.")} <a href="#start">← ${tr("Zpět do průvodce", "Back to the guide")}</a></p>
 </section>
 <div id="s-warn" role="alert"></div>
 <section id="s-volume" aria-labelledby="s-tabvolume" class="dvLab" hidden></section>
 <section id="s-ct" aria-labelledby="s-tabct" class="dvLab" hidden></section>
 <section id="s-loop" aria-labelledby="s-tabloop" class="dvLab" hidden></section>
 <section id="s-ptb" aria-labelledby="s-tabptb" class="dvLab" hidden></section>
 <div class="sBoard" id="s-board" role="region" aria-labelledby="s-tabheart">
 <div class="sMain">
 <div class="sRail"><button id="s-play" aria-label="${tr("Přehrát", "Play")}">▶</button><button id="s-back" aria-label="${tr("Zpět o 2 milisekundy", "Back 2 milliseconds")}">−2 ms</button><button id="s-next" aria-label="${tr("Vpřed o 2 milisekundy", "Forward 2 milliseconds")}">+2 ms</button>
 <select id="s-speed" aria-label="${tr("Rychlost přehrávání", "Playback speed")}"><option>0.1×</option><option selected>0.25×</option><option>0.5×</option><option>1×</option><option>2×</option></select>
 <input id="s-time" type="range" step="2" aria-label="${tr("Čas", "Time")}"><output id="s-clock" for="s-time" aria-live="off"></output></div>
 <div id="s-caution" role="status"></div>
 <div id="s-modes">
 <button id="s-electric">${tr("Vzruch", "Impulse")}</button>
 <button id="s-tissue">${tr("Anatomie", "Anatomy")}</button>
 <button id="s-slice">${tr("Řez", "Section")}</button>
 <button id="s-stream">${tr("Krev", "Blood")}</button>
 <button id="s-nameToggle" aria-pressed="false">${tr("Popisky", "Labels")}</button>
 <button id="s-heartZoom" aria-pressed="false">${tr("Zvětšit", "Expand")}</button>
 </div>
 <div id="s-sliceBar" hidden>
 <select id="s-plane" aria-label="${tr("Rovina", "Plane")}"><option value="z">${tr("Čelní", "Frontal")}</option><option value="x">${tr("Boční", "Sagittal")}</option><option value="y">${tr("Příčný", "Transverse")}</option></select>
 <input id="s-depth" type="range" min="-75" max="74" value="0" aria-label="${tr("Poloha řezu", "Slice offset")}"><output id="s-offset"></output>
 <button id="s-cutBlood" aria-pressed="false">${tr("Krev v řezu", "Blood in section")}</button>
 <button id="s-solid">${tr("Zavřít řez", "Close section")}</button>
 </div>
 <div id="s-world"><div class="sViewport"><canvas id="s-a" role="img" aria-label="${tr("3D zobrazení varianty A", "3D view of run A")}"></canvas><b id="s-aName"></b></div><div class="sViewport" id="s-viewB" hidden><canvas id="s-b" role="img" aria-label="${tr("3D zobrazení varianty B", "3D view of run B")}"></canvas><b id="s-bName"></b></div>
 <div class="sCam"><button id="s-home" aria-label="${tr("Výchozí pohled", "Reset view")}">⟲</button><button id="s-left" aria-label="${tr("Otočit doleva", "Rotate left")}">←</button><button id="s-right" aria-label="${tr("Otočit doprava", "Rotate right")}">→</button><button id="s-in" aria-label="${tr("Přiblížit", "Zoom in")}">＋</button><button id="s-out" aria-label="${tr("Oddálit", "Zoom out")}">−</button></div>
 <div id="s-key"></div></div>
 <div id="s-actionsFlow" hidden><button id="s-fill">${tr("Plnění", "Filling")}</button><button id="s-eject">${tr("Vypuzení", "Ejection")}</button><button id="s-flowSlice">${tr("Krev v řezu", "Blood in section")}</button><span id="s-flowStatus"></span></div>
 <div id="s-flowRead" hidden></div>
 <div class="sStrip"><strong id="s-caption"></strong><span id="s-diff"></span></div>
 <div id="s-paperBar">
 <label>${tr("Posuv papíru", "Paper speed")} <select id="s-paper"><option value="25">25 mm/s</option><option value="50">50 mm/s</option><option value="0">${tr("Vlastní", "Custom")}</option></select></label>
 <label id="s-sensLabel">${tr("Citlivost", "Gain")} <select id="s-sensitivity"><option value="5">5 mm/mV</option><option value="10" selected>10 mm/mV</option><option value="20">20 mm/mV</option></select></label>
 <small id="s-gridNote"></small></div>
 <details id="s-inspector"><summary>${tr("Proč má svod tuto výchylku?", "Why does the lead deflect this way?")}</summary>
 <div class="sProbe"><label>${tr("Svod", "Lead")} <select id="s-leadPick"></select></label><b id="s-probeTime"></b>
 <button id="s-prevV" disabled>← ${tr("Předchozí tep", "Previous beat")}</button>
 <button id="s-nextV" disabled>${tr("Další tep", "Next beat")} →</button>
 ${toggle("keepOffset", tr("Zachovat odstup", "Keep offset"))}
 <small id="s-beatGuide"></small>
 <small>${tr("Klikni na křivku nebo vyber svod. Hodnoty jsou v mV.", "Click a trace or select a lead. Values in mV.")}</small></div>
 <div class="sProbe"><button id="s-anchor" disabled>${tr("Připnout bod", "Pin point")}</button><button id="s-unpin" hidden>${tr("Odepnout", "Unpin")}</button><output id="s-measure"></output></div>
 <small id="s-squares" hidden></small>
 <div id="s-rrTool" hidden><div class="sProbe"><label>${tr("Počet intervalů R–R mezi kurzory", "R–R intervals between cursors")} <select id="s-rrCount">${opts(["—", 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])}</select></label><output id="s-rrResult"></output></div>
 <small>${tr("Umísti kurzory na vrcholy R ve stejném svodu a větvi. Tři vrcholy vymezují dva intervaly. Kalkulačka dělí vzdálenost kurzorů zadaným počtem intervalů.", "Place both cursors on R peaks in the same lead and branch. Three peaks span two intervals. The calculator divides the cursor distance by the count you enter.")}</small></div>
 <div id="s-parts"></div>
 <small>${tr("Příspěvky oddílů jsou odhady modelu. Jejich součet před zaokrouhlením odpovídá hodnotě svodu. Kladné hodnoty míří doprava, záporné doleva.", "Chamber contributions are model estimates. Their unrounded sum equals the lead voltage. Positive values extend right, negative values left.")}</small></details>
 <details id="s-reference"><summary>${tr("Svod II · model a školní záznam", "Lead II · model and course recording")}</summary><section>${tr("Načítám měření…", "Loading recording…")}</section></details>
 <details id="s-cohort"><summary>${tr("12 svodů · model a 15 záznamů LUDB", "12 leads · model and 15 LUDB recordings")}</summary><section></section></details>
 <canvas id="s-plot" role="img" aria-label="${tr("EKG", "ECG")}" aria-describedby="s-scale s-window"></canvas>
 <div class="sStrip"><span id="s-scale"></span><span id="s-window"></span></div>
 <div id="s-metrics" hidden></div>
 <small id="s-hemoNote" hidden>${tr("PV smyčky: vodorovně objem V [ml], svisle tlak P [mmHg]. Tlaková osa pravé komory má jiné měřítko než osa levé komory.", "PV loops: volume V [mL] across, pressure P [mmHg] up. The right-ventricle pressure axis has a different scale from the left-ventricle axis.")}</small>
 <details id="s-cyclePanel" hidden open><summary>${tr("Srdeční cyklus · chlopně a objemy", "Cardiac cycle · valves and volumes")}</summary><div id="s-cycle"></div></details>
 <div class="sStrip sActions"><span id="s-timeLabel"></span><div><button id="s-shot">↓ PNG</button> <button id="s-print">PDF / ${tr("Tisk", "Print")}</button></div></div>
 <div id="s-files" hidden>
 <h2>${tabs.library}</h2><input id="s-name" aria-label="${tr("Název pokusu", "Experiment name")}" placeholder="${tr("Název pokusu", "Experiment name")}" maxlength="80"> <button id="s-save">${tr("Uložit", "Save")}</button>
 <select id="s-list" aria-label="${tabs.library}"></select> <button id="s-load" disabled>${tr("Otevřít", "Open")}</button>
 <p><button id="s-link">${tr("Kopírovat nastavení odkazem", "Copy settings link")}</button> <button id="s-json">↓ JSON</button> <button id="s-csv">↓ CSV</button> <button id="s-png">↓ PNG</button> <button id="s-pdf">PDF / ${tr("Tisk", "Print")}</button></p>
 <label>↑ JSON <input type="file" id="s-import" accept=".json"></label>
 <p>${tr("Odkaz přenese nastavení vybrané varianty. JSON uchová čas, zásahy i obě větve pro opakovaný výpočet. CSV obsahuje vzorky ve zvoleném okně historie. Sloupec AV ml/s je průtok aortální chlopní.", "Links carry the selected settings. JSON preserves timing and both intervention logs for replay. CSV contains samples from the selected history window. AV ml/s is flow through the aortic valve.")}</p>
 <label>${tr("Historie", "History")} <select id="s-history"><option value="30000">30 s</option><option selected value="300000">5 min</option><option value="1800000">30 min</option><option value="3600000">60 min</option></select></label>
 ${toggle("long", tr("Dlouhý záznam do 60 minut", "Long recording up to 60 minutes"))}
 </div>
 </div>
 <aside class="sSide">
 <div class="sBlock"><div class="sStrip"><b>${tr("Scénář", "Scenario")}</b><button id="s-reset">${tr("Nový pokus", "New run")}</button></div>
 <select id="s-case" aria-label="${tr("Scénář", "Scenario")}">${opts(scenarioNames)}<option value="-1">${tr("Vlastní", "Custom")}</option></select>
 <div class="sStrip"><button id="s-sinus">Sinus</button><button id="s-block">RBBB</button><button id="s-fork">＋ B</button></div>
 <label>${tr("Přenos na elektrody", "Electrode field")} <select id="s-projection"><option value="0">${tr("Výchozí", "Baseline")}</option><option value="1">${tr("Upravený vpředu", "Adjusted anteriorly")}</option><option value="2">${tr("Upravený i po straně", "Adjusted anteriorly and laterally")}</option></select></label>
 <label id="s-diseaseOpt" hidden><input type="checkbox" id="s-diseaseMap"> ${tr("Mapa změn svaloviny", "Myocardial changes")}</label>
 <small id="s-diseaseLegend" hidden></small>
 <p id="s-note"></p><p id="s-proof"></p>
 <button id="s-jump">${tr("Další QRS", "Next QRS")} →</button>
 ${toggle("expert", tr("Expertní režim", "Expert mode"))}
 </div>
 <details id="s-evidencePanel"><summary>${tr("Scénář · důkazy a omezení", "Scenario · evidence and limits")}</summary><div id="s-evidence"></div></details>
 <details open id="s-layers"><summary>${tr("Vrstvy a řez", "Layers and cut")}</summary><div class="sChecks">${Object.entries(
   layerNames,
 )
   .map(([k, v]) => toggle(k, v))
   .join("")}</div>
 <div class="sChecks sVessel">${toggle("pulmonary", tr("Plicnice", "Pulmonary artery"))}${toggle("fullVessels", tr("Celé cévy", "Full vessels"))}</div>
 ${choice("solo", tr("Izolovat", "Isolate"), [tr("Celé srdce", "Whole heart"), "RA", "LA", "RV", "LV"])}
 <label>${tr("Průhlednost", "Transparency")}<input type="range" min="0" max="90" value="0" id="s-alpha"></label>
 <label>${tr("Hloubka řezu", "Cut plane")}<input type="range" min="-75" max="75" value="75" id="s-cut"></label></details>
 <details id="s-pads"><summary>${tr("Elektrody", "Electrodes")} · BSPM</summary>
 ${toggle("bspm", tr("Povrchové potenciály", "Surface potentials"))}
 ${choice("pin", tr("Elektroda", "Electrode"), sites)}<p id="s-xyz"></p><div id="s-padFine" class="sHint">${["X", "Y", "Z"].map((k, i) => "<label>" + k + ' · mm<input id="s-axis' + i + '" type="range" min="-210" max="170" step="0.01"></label>').join("")}</div>
 <p>${tr("Na hrudníku klikni na nové místo. Tažením otáčej. Poloha je modelová.", "Click the torso to relocate a site. Drag to rotate. Locations are approximate.")}</p>
 ${choice("swap", ...picks.swap)}<button id="s-defaultPads">${tr("Obnovit polohy", "Restore sites")}</button></details>
 <details open id="s-controls"><summary>${tr("Parametry", "Parameters")}</summary>
 ${["hr", "r", "l", "force"].map(slide).join("")}
 ${["rh", "avMode", "extra", "fasc", "lesion", "wpw"].map((k) => choice(k, ...picks[k])).join("")}
 <p id="s-avTiming" role="status"></p>
 <div id="s-advanced" hidden><p>${tr("Rozsahy ovladačů jsou experimentální. Procenta se vztahují k výchozímu modelu.", "Controls have experimental ranges. Percentages refer to baseline.")}</p>
 ${choice("focus", ...picks.focus)}${toggle("place", tr("Kliknutím na komoru nastavit ložisko PVC / VT", "Place PVC / VT origin on ventricle"))}${Object.keys(
   sliders,
 )
   .filter((k) => !["hr", "r", "l", "force"].includes(k))
   .map(slide)
   .join("")}</div></details>
 <details><summary>${tr("Grafy a rozložení", "Charts and layout")}</summary>
 ${toggle("extended", tr("Rozšířené svody", "Extended leads"))}
 <div class="sChecks">${leads.map((v, i) => toggle("ch" + i, v)).join("")}</div>
 <div id="s-customScale"><label>${tr("Časové okno", "Time span")}<select id="s-span"><option value="750">750 ms</option><option selected value="1500">1.5 s</option><option value="3000">3 s</option><option value="5000">5 s</option></select></label>
 <label>± mV<input id="s-gain" type="range" min=".5" max="5" step=".05" value="1.55"></label></div>
 <label>3D · px<input id="s-height" type="range" min="250" max="780" value="390"></label>
 <label>${tr("Panel", "Panel")} · px<input id="s-width" type="range" min="230" max="410" value="276"></label>
 <button id="s-layout">${tr("Uložit rozložení", "Save layout")}</button></details>
 </aside></div>
 <details class="sInfo"><summary>${tr("Původ dat, předpoklady a omezení", "Data, assumptions and limitations")}</summary>
 <p><a href="https://zenodo.org/records/7253863">Whole Torso Computational Models</a> · Shuang Qian, Martin Bishop, King’s College London (2022) · KCL Torso 3 · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
 <p>${tr("Úpravy: výběr tkání, převod souřadnic, zjednodušení povrchů a agregace zdrojů. Určení struktur podle geometrie a sousednosti je pracovní interpretace. Dráhy, koronární větve, pozice chlopní, elektrod a pohyb jsou schematické.", "Changes include tissue selection, coordinate transform, simplified surfaces and source aggregation. Structure labels inferred from geometry and adjacency are provisional. Pathways, coronaries, valve and electrode locations and motion are schematic.")}</p>
 <p>${tr("V režimu Krev se pohyb zvětšených erytrocytů řídí průtoky v modelu. Dráhy jsou odvozené z CT. Odstíny červené rozlišují pravé a levé srdce, saturaci nepočítáme. Plicnici i zbývající cévy můžeš přepínat ve vrstvách.", "Blood view shows enlarged red cells moving with model flow along CT-derived paths. Shades of red distinguish right and left circulation. Oxygen saturation is not simulated. Vessel layers include a separate pulmonary artery switch.")}</p>
 <p>${tr("Výukový odhad v homogenním vodiči. Směry dipólů a časy aktivace jsou aproximace. Složité arytmie a léze jsou názorné scénáře bez buněčné simulace. Hodnoty mV, tlaků i objemů jsou modelové. Žádný scénář dosud neprošel úplnou validací. Nepoužívej k diagnostice.", "Teaching approximation in a homogeneous conductor. Dipole directions and activation timing are estimates. Complex arrhythmias and lesions are illustrations without a cellular solver. Voltage, pressure and volume are model values. No scenario has full validation. Not for diagnosis.")}</p>
 <p>${tr("Kontrolní případy: RBBB má v čase 270 ms kladnou výchylku ve V1 a zápornou v I a V6. Při Mobitz II nepřejde každý třetí síňový impulz na komory. Automatické testy sledují také vztahy mezi svody, stabilitu objemu a opakovatelnost. Jde o dílčí testy výchozích předvoleb.", "Regression checks: at 270 ms the RBBB preset has positive V1 and negative I and V6. Every third atrial event in Mobitz II is blocked. Tests also cover lead identities, volume balance and reproducibility. These are partial checks of the default presets.")}</p>
 <p>${tr("Mřížka EKG zachovává poměr času a napětí jako na papíře. Velikost na obrazovce závisí na displeji. Šipka ↕ upozorňuje na ořez signálu, sniž citlivost.", "The ECG grid keeps the paper aspect ratio. Physical size depends on the display. The ↕ mark indicates clipping. Reduce gain.")}</p>
 <p>${tr("Šířku QRS odhadujeme pro první stah z prvního souvislého úseku, kdy alespoň jeden standardní svod přesahuje v absolutní hodnotě 0,03 mV, v okně 160–346 ms. Tento test je určen pouze pro výchozí sinus a RBBB.", "The first QRS width is estimated from the first contiguous run of samples exceeding 0.03 mV in absolute value across standard leads at 160–346 ms. This test is specific to the baseline sinus and RBBB presets.")}</p>
 <a href="https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiovascular-tests-and-procedures/electrocardiography">MSD · ECG</a> ·
 <a href="https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block">MSD · AV</a> ·
 <a href="https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/bundle-branch-block-and-fascicular-block">MSD · RBBB</a> · <a href="#vedeni">${tr("2D mapa", "2D map")}</a></details>`;
  const updateEvidence = mountEvidence($("evidence"), tr);
  let volumeLab = null,
    ctLab = null,
    pauseLoop = null,
    ptbReady = false;
  attachReference(root, tr, model.src, signal);
  mountCohort($("cohort"), tr);
  const updateCycle = mountCycle($("cycle"), tr, seek);
  $("cyclePanel").ontoggle = () => {
    dirty = true;
  };
  const probe = mountInspector(root, tr, model);
  o.inspect = probe.select;
  $("inspector").ontoggle = () => {
    dirty = true;
  };
  $("leadPick").onchange = () => {
    dirty = true;
  };
  let lastConfig,
    queued,
    csvBusy = false,
    working = false,
    raf,
    frames = [],
    playing = false,
    then = 0,
    cursor = state.time,
    dirty = true,
    lastKey = "",
    revision = 0,
    pending = false,
    preview = false,
    savedAt = 0,
    seekSave,
    editTime = 0,
    base = null;
  const createWorker = () =>
    new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
  let sim, first, second, custom = false;
  const warn = (msg) => ($("warn").textContent = msg);
  const storageFail = () =>
    warn(tr("Uložení selhalo. Použij JSON.", "Storage failed. Use JSON."));
  // A shared link must not overwrite the previous autosave until the user edits
  // the opened experiment; then the old work is kept under "@last-before-link".
  const takeOver = () => {
    const h = linkHold;
    linkHold = null;
    return h?.prev ? record("@last-before-link", structuredClone(h.prev)) : null;
  };
  const write = () => {
    clearTimeout(seekSave);
    if (linkHold && JSON.stringify(state.logs) === linkHold.json)
      return Promise.resolve();
    return Promise.resolve(takeOver())
      .then(() => record("@last", structuredClone(state)))
      .catch(storageFail);
  };
  const stop = () => {
    playing = false;
    $("play").textContent = "▶";
    $("play").setAttribute("aria-label", tr("Přehrát", "Play"));
    cursor = state.time;
  };
  function destroy() {
    stop();
    cancelAnimationFrame(raf);
    sim?.terminate();
    first?.dispose();
    second?.dispose();
    write();
  }
  signal.addEventListener("abort", destroy, { once: true });
  window.addEventListener("pagehide", write, { signal });
  first = stage($("a"), model, move);
  const now = () => configAt(state.logs.at(-1), state.time);
  function move(p, tag) {
    if (tag) {
      if (now().rh !== 0 && now().rh !== 3)
        return warn(tr("Zvol sinus nebo VT.", "Choose sinus or VT."));
      edit({
        ...now(),
        extra: now().rh === 3 ? 0 : 2,
        focus: tag === 35 ? 1 : 0,
        origin: p,
      });
      return;
    }
    const pos = now().pos.slice();
    pos[o.pin] = p;
    edit({ ...now(), pos });
  }
  function request(fast = false) {
    const id = ++revision;
    pending = true;
    showTiming(state.time);
    $("prevV").disabled = $("nextV").disabled = $("jump").disabled = true;
    if (o.tab === "hemo") updateCycle(frames, state.time, true);
    showMeasurement(state.time);
    probe.show(frames, state.time, true);
    preview = fast;
    const start = Math.max(0, state.time - 9500),
      end = state.time + 14800;
    const job = { id, logs: state.logs, start, end, preview: fast };
    root.classList.add("awaiting");
    $("status").textContent = fast
      ? tr("Náhled", "Preview")
      : tr("Počítám…", "Computing…");
    for (const k of ["png", "pdf", "csv", "shot", "print"])
      $(k).disabled = true;
    if (working) queued = job;
    else send(job);
  }
  function send(job) {
    try {
      if (!sim) {
        sim = createWorker();
        sim.onerror = sim.onmessageerror = failComputation;
        sim.onmessage = receive;
      }
      working = true;
      sim.postMessage(job);
    } catch {
      failComputation();
    }
  }
  function failComputation() {
    sim?.terminate();
    sim = null;
    working = false;
    queued = null;
    pending = false;
    frames = [];
    stop();
    root.classList.remove("awaiting");
    $("status").textContent = tr("Výpočet selhal", "Computation failed");
    warn(
      tr(
        "Výpočet selhal. Zkus přehrát nebo změnit nastavení.",
        "Computation failed. Try playing again or changing a setting.",
      ),
    );
  }
  function receive({ data }) {
    working = false;
    if (queued) {
      const job = queued;
      queued = null;
      send(job);
      return;
    }
    if (data.id !== revision) return;
    if (data.error) return failComputation();
    frames = data.results;
    root.classList.remove("awaiting");
    pending = false;
    preview = data.preview;
    dirty = true;
    $("status").textContent = preview
      ? tr("Náhled", "Preview")
      : tr("Dopočítáno · 2 ms", "Computed · 2 ms");
    for (const k of ["png", "pdf", "csv", "shot", "print"])
      $(k).disabled = preview || (k === "csv" && csvBusy);
  }
  const getPreset = (c) =>
    c.origin
      ? -1
      : preset.findIndex((p) =>
          Object.keys(limits).every((k) => (p[k] ?? defaults[k]) === c[k]),
        );
  let mapConfigA;
  function syncMap() {
    const changed = (c) => c.lesion || c.mass !== 100 || c.rmass !== 100;
    mapConfigA =
      o.tab === "compare" ? configAt(state.logs[0], state.time) : null;
    $("diseaseOpt").hidden = !(
      changed(now()) ||
      (mapConfigA && changed(mapConfigA))
    );
    o.pathology = $("diseaseMap").checked && !$("diseaseOpt").hidden;
    $("diseaseLegend").hidden = !o.pathology;
  }
  function showTiming(t) {
    const messages = timingCautions(now()).map((key) => tr(...cautionText[key]));
    if (!pending && !preview) {
      // Up to the cursor, latest example per cause in the current settings.
      for (const [i, frame] of frames.entries()) {
        const idx = frame.log.findLastIndex((entry) => entry.t <= t);
        const latest = new Map();
        for (const e of frame.skipped) {
          if (e.t > t) break;
          if (e.idx === idx) latest.set(e.reason, e);
        }
        const prefix = frames.length > 1 ? (i ? "B · " : "A · ") : "";
        const reset = frame.resets.findLast(ms => ms <= t);
        if (reset != null) {
          messages.push(prefix + reset + " ms · " + tr(
            "Restart časování (oranžová čára). Čekající převody se ruší. Při sinusovém rytmu vzniká nová P. Předchozí V se dál počítá pro ERP. Přes hranici neměř rytmus.",
            "Timing restart (orange line). Pending conduction is cancelled. In sinus rhythm a new P starts here. The previous V still counts for ERP. Do not measure rhythm across this boundary.",
          ));
        }
        if (latest.size) {
          messages.push(prefix + [...latest.values()].sort((a,b) => a.t - b.t).map(missedResponse).join(" "));
        }
      }
    }
    const caution = messages.join(" ");
    if ($("caution").textContent !== caution) $("caution").textContent = caution;
  }
  function sync() {
    const c = now(),
      n = custom ? -1 : getPreset(c);
    lastConfig = c;
    $("case").value = n;
    $("projection").value = c.projection ?? 0;
    showTiming(state.time);
    syncMap();
    $("diseaseLegend").textContent = tr(
      "Fialová · jizva, červená · ischemie, zlatá · vyšší váha zdrojů, modrá · nižší. Geometrie se nemění.",
      "Violet · scar, red · ischaemia, gold · increased source weight, blue · decreased. Geometry is unchanged.",
    );
    updateEvidence(c, !c.projection && state.logs.at(-1).length === 1);
    for (const k of Object.keys(limits)) {
      $(k).value = c[k];
      if (k in sliders) $(k + "Val").value = c[k] + " " + sliders[k][1];
    }
    $("av").disabled = !!(c.wpw || c.avMode === 3 || c.rh >= 3);
    const timing = avTiming(c);
    if ($("avTiming").textContent !== timing) $("avTiming").textContent = timing;
    c.pos[o.pin].forEach((v, i) => ($("axis" + i).value = v));
    $("xyz").textContent =
      sites[o.pin] +
      " · " +
      c.pos[o.pin].map((v) => v.toFixed(0)).join(" / ") +
      " mm";
    $("note").textContent =
      c.r === 0
        ? tr(
            "Pravá komora se aktivuje později. Porovnej V1 s I a V6.",
            "Right ventricular activation is delayed. Compare V1 with I and V6.",
          )
        : c.avMode
          ? tr(
              "Porovnej načasování P, QRS a vypuzení krve.",
              "Compare P, QRS and ventricular ejection.",
            )
          : n === 0 && state.logs.length === 1
            ? tr(
                "Spusť přehrávání ▶ nebo posuň čas. V záložce Oběh vyber fázi cyklu a sleduj stejný okamžik v EKG i na obou PV smyčkách.",
                "Press ▶ or move the time slider. In Flow, select a cycle phase to see the same instant on the ECG and both pressure–volume loops.",
              )
            : tr(
              "Změna rytmu nebo režimu AV restartuje časování. Samotné zpoždění AV platí pro nově plánované převody.",
              "Changing rhythm or AV mode restarts timing. Editing the AV delay alone affects newly scheduled conduction.",
            );
    const proof = $("proof");
    const baseline =
      JSON.stringify(c.pos) === JSON.stringify(electrodes) &&
      state.logs.at(-1).length === 1;
    proof.hidden = !!c.projection || !baseline || ![0, 5, 7].includes(n);
    if (!proof.hidden) {
      proof.textContent =
        tr("Dílčí testy předvolby · ", "Preset checks · ") +
        (n === 7
          ? tr(
              "pozdější aktivace PK, QRS ≈ 136 ms, R′ ve V1 a S v I a V6.",
              "delayed RV, QRS ≈ 136 ms, R′ in V1 and S in I and V6.",
            )
          : n === 5
            ? tr(
                "každá třetí P bez QRS a ejekce.",
                "every third P without QRS or ejection.",
              )
            : tr(
                "P kladná ve II, P → V 160 ms, QRS ≈ 84 ms.",
                "positive P in II, P → V 160 ms, QRS ≈ 84 ms.",
              ));
    }
    const hasB = state.logs.length === 2;
    $("fork").textContent = hasB ? tr("Zpět k A (zahodí B)", "Back to A (discards B)") : "＋ B";
    $("fork").setAttribute("aria-label", hasB
      ? tr("Zahodí variantu B a vrátí se k A. Nejdřív ulož do Knihovny.", "Discards run B and returns to A. Save to the Library first.")
      : tr("Vytvořit variantu B pro porovnání", "Create run B for comparison"));
    $("time").min = Math.max(0, state.max - historyMs());
    $("time").max = Math.max(5000, state.max);
    $("time").value = state.time;
    $("time").setAttribute("aria-valuetext", state.time + " ms");
  }
  function historyMs() {
    return $("long").checked ? 3600000 : +$("history").value;
  }
  function restoreHistory() {
    // Preserve the timestamp saved in an experiment, even with a shorter local layout.
    const age = state.max - state.time;
    if (age > historyMs()) {
      $("history").value = Array.from($("history").options).find(
        (option) => +option.value >= age,
      ).value;
    }
    $("history").disabled = $("long").checked;
  }
  function changeHistory() {
    $("history").disabled = $("long").checked;
    const first = Math.max(0, state.max - historyMs());
    if (state.time < first) {
      seek(first);
      write();
      warn(
        tr(
          "Kurzor se posunul na začátek zvolené historie.",
          "Cursor moved to the start of the selected history.",
        ),
      );
    } else sync();
  }
  function seek(t) {
    base = null;
    stop();
    state.time = round(clamp(t, Math.max(0, state.max - historyMs()), 3600000));
    cursor = state.time;
    state.max = Math.max(state.time, state.max);
    clearTimeout(seekSave);
    seekSave = setTimeout(write, 120);
    dirty = true;
    sync();
    if (
      !frames.length ||
      pending ||
      preview ||
      frames[0].start > Math.max(0, state.time - 7500) ||
      frames[0].end < state.time + 6000
    )
      request();
  }
  function edit(c, fast = false) {
    custom = false;
    if (
      state.logs.at(-1).length >= 1000 &&
      state.logs.at(-1).at(-1).t !== state.time
    ) {
      warn(
        tr(
          "Limit zásahů. Ulož pokus a začni nový.",
          "Edit limit. Save and start a new run.",
        ),
      );
      sync();
      return;
    }
    const reason = conflictReason(c);
    if (!check(c) || reason) {
      warn(
        reason
          ? tr("Neslučitelná kombinace. ", "Incompatible settings. ") + tr(...conflictText[reason])
          : tr("Hodnota je mimo povolený rozsah.", "Setting is outside the permitted range."),
      );
      // Restoring the thumb during input would send the restored value to
      // change and immediately clear the rejection message.
      if (fast) {
        stop();
        return;
      }
      if (base) write();
      base = null;
      sync();
      if (preview || pending) request();
      return;
    }
    warn("");
    if (!base) {
      stop();
      editTime = state.time;
      base = state.logs.at(-1);
    }
    const t = editTime;
    anchor = null;
    if (state.logs.length === 1 && t < state.max) {
      state.logs.push(base.slice());
      if (!o.torso) tab("compare");
    }
    state.logs[state.logs.length - 1] = [
      ...base.filter((e) => e.t < t),
      { t, c },
    ];
    if (!fast) {
      base = null;
      write();
    }
    sync();
    request(fast);
  }
  function open(s, resetMap = true) {
    if (!validate(s)) throw Error("version");
    stop();
    custom = false;
    if (linkHold) takeOver()?.catch(storageFail);
    base = null;
    state = withExperiments(s);
    restoreHistory();
    if (resetMap) {
      $("diseaseMap").checked = $("place").checked = false;
      o.placeFocus = false;
    }
    anchor = null;
    $("keepOffset").checked = false;
    if (o.tab === "compare" && s.logs.length === 1) tab("heart");
    cursor = s.time;
    frames = [];
    warn("");
    sync();
    request();
    write();
  }
  // "Custom" keeps the current parameters and only marks them as user-defined.
  function setCase(i) {
    if (i < 0) {
      custom = true;
      sync();
      return;
    }
    custom = false;
    const c = {
      ...defaults,
      ...preset[i],
      pos: now().pos,
      swap: now().swap,
      projection: now().projection ?? 0,
    };
    if (
      state.logs.length === 1 &&
      state.time === state.max &&
      state.time <= 210 &&
      state.logs[0].length === 1
    ) {
      const fresh = initial();
      fresh.time = fresh.max = state.time;
      fresh.logs[0][0].c = c;
      open(fresh, false);
    } else edit(c);
  }
  // Snapshot all leads so measurements survive a viewport change or a long seek.
  let anchor = null;
  $("anchor").onclick = () => {
    if (pending || preview || !frames.length) return;
    stop();
    $("rrCount").value = "0";
    anchor = {
      t: state.time,
      values: frames.map((f) =>
        leads.map((_, k) => f.data[k][(state.time - f.start) / 2]),
      ),
    };
    dirty = true;
  };
  $("unpin").onclick = () => {
    anchor = null;
    if (document.activeElement === $("unpin")) $("anchor").focus();
    dirty = true;
  };
  $("rrCount").onchange = () => {
    stop();
    dirty = true;
  };
  function showMeasurement(t) {
    const active = $("inspector").open && !$("inspector").hidden;
    o.anchorTime = active ? anchor?.t : undefined;
    if (!active) return;
    const waiting = pending || preview || !frames.length;
    $("anchor").disabled = waiting;
    $("unpin").hidden = !anchor;
    const out = $("measure"),
      grid = $("squares");
    $("rrTool").hidden = !anchor || waiting;
    const count = +$("rrCount").value,
      duration = anchor ? Math.abs(t - anchor.t) : 0;
    $("rrResult").textContent =
      !count || !anchor || waiting
        ? ""
        : !duration
          ? tr("Posuň druhý kurzor.", "Move the second cursor.")
          : tr("Ruční odhad R–R ", "Manual R–R estimate ") +
            (duration / count).toFixed(1) +
            " ms · " +
            ((60000 * count) / duration).toFixed(1) +
            tr(" tepů/min", " bpm");
    grid.hidden = !anchor || waiting || !o.paper;
    if (!anchor || waiting) {
      out.textContent = "";
      return;
    }
    const k = +$("leadPick").value;
    const signed = (n, d) => (n > 0 ? "+" : "") + n.toFixed(d);
    const cells = (n) => (Math.abs(n) < 0.005 ? "0.00" : signed(n, 2));
    const squares = [
      tr("Malé čtverečky", "Small squares"),
      "Δt " + cells(((t - anchor.t) * o.paper) / 1000),
    ];
    const changes = frames.map((f, i) => {
      const dv = f.data[k][(t - f.start) / 2] - anchor.values[i][k];
      squares.push((i ? "B" : "A") + " ΔU " + cells(dv * o.sensitivity));
      return (
        (i ? "B" : "A") +
        " ΔU " +
        signed(Math.abs(dv) < 0.0005 ? 0 : dv, 3) +
        " mV"
      );
    });
    grid.textContent = grid.hidden ? "" : squares.join(" · ");
    out.textContent = [
      leads[k],
      (anchor.t / 1000).toFixed(3) + " s",
      "Δt " + signed(t - anchor.t, 0) + " ms",
      ...changes,
    ].join(" · ");
  }
  function beatTarget(direction, offset = 0) {
    if (pending || preview || !frames.length) return;
    const min = Math.max(0, state.max - historyMs());
    const events = frames.at(-1).ev;
    const valid = (e) =>
      ["v", "vt", "pvc"].includes(e.kind) &&
      e.t >= min &&
      e.t + offset <= 3600000;
    return direction < 0
      ? events.findLast((e) => e.t < state.time && valid(e))
      : events.find((e) => e.t > state.time && valid(e));
  }
  function jumpBeat(direction, offset = 0) {
    const hit = beatTarget(direction, offset);
    if (hit) seek(hit.t + offset);
  }
  // Keep the cursor inside the adjacent cycle even when the rhythm changes.
  function beatSteps() {
    if (!$("keepOffset").checked)
      return {
        prev: beatTarget(-1)?.t,
        next: beatTarget(1)?.t,
        label: tr("Začátek aktivace komor", "Ventricular activation onset"),
      };
    const unavailable = {
      label: tr("Chybí výchozí aktivace", "No starting activation"),
    };
    if (pending || preview || !frames.length) return unavailable;
    const frame = frames.at(-1);
    const events = frame.ev.filter((e) =>
      ["v", "vt", "pvc", "vf"].includes(e.kind),
    );
    const i = events.findLastIndex((e) => e.t <= state.time);
    if (i < 0 || events[i].kind === "vf") return unavailable;
    const offset = state.time - events[i].t;
    let short = false;
    function target(j) {
      const beat = events[j];
      if (!beat || beat.kind === "vf") return;
      const t = beat.t + offset;
      if (t >= events[j + 1]?.t) {
        short = true;
        return;
      }
      if (
        t >= Math.max(0, state.max - historyMs()) &&
        t <= Math.min(frame.end, 3600000)
      )
        return t;
    }
    const prev = target(i - 1),
      next = target(i + 1);
    return {
      prev,
      next,
      label:
        "+" +
        offset +
        tr(" ms od aktivace komor", " ms from ventricular onset") +
        (short
          ? tr(
              " · sousední cyklus je příliš krátký",
              " · adjacent cycle too short",
            )
          : ""),
    };
  }
  $("keepOffset").onchange = () => {
    stop();
    dirty = true;
  };
  for (const [id, key] of [
    ["prevV", "prev"],
    ["nextV", "next"],
  ]) {
    $(id).onclick = () => {
      const t = beatSteps()[key];
      if (t != null) seek(t);
    };
  }
  $("jump").onclick = () => jumpBeat(1, 50);
  $("case").onchange = (e) => setCase(+e.target.value);
  $("sinus").onclick = () => setCase(0);
  $("block").onclick = () => setCase(7);
  $("reset").onclick = () => open({ ...initial(), time: 0, max: 0 });
  $("fork").onclick = () => {
    if (
      state.logs.length === 2 &&
      !confirm(
        tr(
          "Zahodit variantu B a vrátit se k A? Pokud ji chceš zachovat, zvol Zrušit a ulož ji v Knihovně.",
          "Discard run B and go back to A? To keep it, choose Cancel and save it in the Library.",
        ),
      )
    )
      return;
    anchor = null;
    stop();
    if (state.logs.length === 2) {
      state.logs.pop();
      if (o.tab === "compare") tab("heart");
    } else {
      state.logs.push(state.logs[0].slice());
      tab("compare");
    }
    sync();
    request();
    write();
  };
  $("play").onclick = () => {
    if (playing) {
      stop();
      write();
    } else {
      if (!frames.length && !pending) {
        request();
        if (!pending) return;
      }
      playing = true;
      then = performance.now();
      cursor = state.time;
      $("play").textContent = "Ⅱ";
      $("play").setAttribute("aria-label", tr("Pozastavit", "Pause"));
    }
  };
  $("back").onclick = () => seek(state.time - 2);
  $("next").onclick = () => seek(state.time + 2);
  $("time").oninput = (e) => seek(+e.target.value);
  for (const k of Object.keys(limits)) {
    if (k in sliders)
      $(k).oninput = (e) => edit({ ...now(), [k]: +e.target.value }, true);
    $(k).onchange = (e) =>
      edit({
        ...now(),
        [k]: +e.target.value,
        ...(k === "focus" ? { origin: null } : {}),
      });
  }
  $("diseaseMap").onchange = () => {
    if ($("diseaseMap").checked) {
      stop();
      if (o.tab !== "compare") tab("heart");
      $("electric").click();
      $("diseaseMap").checked = true;
    }
    sync();
    dirty = true;
  };
  $("projection").onchange = (e) =>
    edit({ ...now(), projection: +e.target.value });
  $("place").onchange = () => {
    o.placeFocus = $("place").checked;
    if (o.placeFocus) tab("heart");
  };
  for (const k of ["wpw", "avMode", "rh"])
    $(k).setAttribute("aria-describedby", "s-avTiming");
  $("expert").setAttribute("aria-controls", "s-advanced");
  $("expert").onchange = () => {
    if (!$("expert").checked) {
      $("place").checked = false;
      o.placeFocus = false;
    }
    $("advanced").hidden = !$("expert").checked;
    root.classList.toggle("expert", $("expert").checked);
    $("controls").open = true;
  };
  for (let i = 0; i < 3; i++)
    $("axis" + i).onchange = (e) => {
      const desired = now().pos[o.pin].slice();
      desired[i] = +e.target.value;
      const vertices = model.parts.find((a) => a[0] === 2)[1];
      let best = Infinity,
        at = 0;
      for (let j = 0; j < vertices.length; j += 3) {
        const d =
          (vertices[j] - desired[0]) ** 2 +
          (vertices[j + 1] - desired[1]) ** 2 +
          (vertices[j + 2] - desired[2]) ** 2;
        if (d < best) {
          best = d;
          at = j;
        }
      }
      move(Array.from(vertices.slice(at, at + 3)).map((x) => +x.toFixed(2)));
    };
  $("defaultPads").onclick = () => edit({ ...now(), pos: electrodes, swap: 0 });
  let heartCamera,
    priorPanels,
    autoVector = false;
  function tab(k) {
    const focused = document.activeElement;
    if (o.tab === "vector" && k !== "vector" && autoVector) {
      $("vector").checked = o.vector = autoVector = false;
    }
    if (k === "vector" && o.tab !== "vector") {
      autoVector = !$("vector").checked;
      $("vector").checked = o.vector = true;
    }
    if (k === "torso" && !o.torso) {
      priorPanels = { pads: $("pads").open, layers: $("layers").open };
      $("pads").open = true;
      $("layers").open = false;
      heartCamera = { pitch: o.pitch, yaw: o.yaw, zoom: o.zoom };
      Object.assign(o, { pitch: 0, yaw: 0, zoom: 1 });
    } else if (o.torso && k !== "torso" && heartCamera) {
      Object.assign(o, heartCamera);
      $("pads").open = priorPanels.pads;
      $("layers").open = priorPanels.layers;
    }
    if (advancedTabs.has(k)) showAdvanced(true);
    o.tab = k;
    o.torso = k === "torso";
    root.dataset.tab = k;
    for (const key of Object.keys(tabs))
      $("tab" + key).setAttribute("aria-pressed", String(key === k));
    const separate = separateTabs.has(k);
    if (separate) {
      if (playing) write();
      stop();
      expand(false);
    }
    $("board").hidden = separate;
    if (!separate) $("board").setAttribute("aria-labelledby", "s-tab" + k);
    $("status").hidden = separate;
    $("loop").hidden = k !== "loop";
    $("volume").hidden = k !== "volume";
    if (k === "volume" && !volumeLab)
      volumeLab = mountVolumeLab($("volume"), tr, model, signal);
    volumeLab?.show(k === "volume");
    $("ct").hidden = k !== "ct";
    if (k === "ct" && !ctLab) ctLab = mountCtLab($("ct"), tr, model, signal);
    ctLab?.show(k === "ct");
    $("ptb").hidden = k !== "ptb";
    pauseLoop?.();
    if (k === "loop" && !pauseLoop)
      pauseLoop = mountLoop($("loop"), tr, signal);
    if (k === "ptb" && !ptbReady) {
      mountPtb($("ptb"), tr);
      ptbReady = true;
    }
    $("world").hidden = separate || ["ecg", "library"].includes(k);
    $("modes").hidden = $("world").hidden || o.torso;
    setSliceBar();
    if ($("modes").hidden) expand(false);
    $("files").hidden = k !== "library";
    $("viewB").hidden = k !== "compare";
    if (k === "compare" && !second) second = stage($("b"), model, move);
    if (k === "compare" && state.logs.length === 1) {
      anchor = null;
      state.logs.push(state.logs[0].slice());
      sync();
      request();
      write();
    }
    $("cyclePanel").hidden = $("metrics").hidden = $("hemoNote").hidden = k !== "hemo";
    $("paperBar").hidden = k === "hemo" || k === "vector";
    $("cohort").hidden =
      $("reference").hidden =
      $("inspector").hidden =
        $("paperBar").hidden || k === "library";
    if (k === "library") {
      if (playing) write();
      stop();
      refresh();
    }
    if (root.contains(focused) && !focused.getClientRects().length)
      $("tab" + k).focus();
    syncMap();
    dirty = true;
  }
  for (const k of Object.keys(tabs)) $("tab" + k).onclick = () => tab(k);
  // Newcomer layout: "Start here" steps and the advanced tabs behind one button.
  const remember = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  };
  const recall = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  function showAdvanced(on) {
    $("advTabs").hidden = !on;
    $("more").setAttribute("aria-expanded", String(on));
  }
  $("more").onclick = () => {
    const on = $("advTabs").hidden;
    showAdvanced(on);
    remember("dvk-sim-advanced", on ? "1" : "0");
    if (!on && advancedTabs.has(o.tab)) tab("heart");
  };
  function showStart(on) {
    $("start").hidden = !on;
    $("startShow").hidden = on;
  }
  $("startHide").onclick = () => {
    showStart(false);
    remember("dvk-sim-start", "hidden");
    $("startShow").focus();
  };
  $("startShow").onclick = () => {
    showStart(true);
    remember("dvk-sim-start", "shown");
    $("startHide").focus();
  };
  for (const b of $("start").querySelectorAll("[data-start]"))
    b.onclick = () => {
      const step = b.dataset.start;
      if (step !== "play") {
        // A fresh run, as when a link opens, so the preset checks apply. Never
        // discard a B branch here: with two runs only the scenario changes.
        stop();
        if (state.logs.length === 1) open(initial());
        setCase(step === "sinus" ? 0 : 7);
        tab(step === "sinus" ? "heart" : "ecg");
      } else {
        if (separateTabs.has(o.tab) || o.tab === "library") tab("heart");
        if (!playing) $("play").click();
      }
    };
  showAdvanced(recall("dvk-sim-advanced") === "1");
  showStart(recall("dvk-sim-start") !== "hidden");
  function arrange() {
    for (const k of [...Object.keys(layerNames), "bspm", "extended"])
      o[k] = $(k).checked;
    o.solo = [0, 23, 21, 34, 35][+$("solo").value];
    if (o.flow || !o.activity) $("diseaseMap").checked = false;
    o.pin = +$("pin").value;
    o.opacity = 1 - $("alpha").value / 100;
    o.cut = +$("cut").value === 75 ? 220 : +$("cut").value;
    o.axis = $("plane").value;
    o.pulmonary = $("pulmonary").checked;
    o.fullVessels = $("fullVessels").checked;
    setSliceBar();
    o.paper = +$("paper").value;
    o.sensitivity = +$("sensitivity").value;
    $("customScale").hidden = !!o.paper;
    $("sensLabel").hidden = !o.paper;
    $("gridNote").textContent = o.paper
      ? tr("Malý čtverec", "Small square") +
        " · " +
        1000 / o.paper +
        " ms × " +
        1 / o.sensitivity +
        " mV"
      : tr(
          "Rozsah nastav v Grafech a rozložení.",
          "Adjust range under Charts and layout.",
        );
    o.gain = +$("gain").value;
    o.span = +$("span").value;
    o.selected = leads.map((_, i) => i).filter((i) => $("ch" + i).checked);
    if (!o.selected.length) {
      o.selected = [1];
      $("ch1").checked = true;
    }
    root.style.setProperty("--sz", $("height").value + "px");
    root.style.setProperty("--sw", $("width").value + "px");
    root.style.setProperty(
      "--sg",
      Math.max(235, o.selected.length * 148) + "px",
    );
    root.classList.toggle("extended", o.extended);
    dirty = true;
    sync();
  }
  function setSliceBar() {
    $("sliceBar").hidden = $("modes").hidden || o.cut === 220;
    $("nameToggle").setAttribute("aria-pressed", String(!!o.names));
    $("nameToggle").disabled = o.cut !== 220 || !!o.solo;
    $("offset").value = o.cut + " mm";
    $("depth").value = o.cut === 220 ? 0 : o.cut;
    $("flowRead").hidden = !o.flow || $("modes").hidden || !!o.solo;
    $("actionsFlow").hidden = $("flowRead").hidden;
    $("flowSlice").hidden = o.cut !== 220;
    $("cutBlood").setAttribute("aria-pressed", String(o.flow));
    for (const [id, active] of Object.entries({
      electric: o.activity && !o.flow,
      tissue: !o.activity && !o.flow && o.cut === 220,
      slice: o.cut !== 220,
      stream: o.flow,
    }))
      $(id).setAttribute("aria-pressed", String(active));
  }
  $("nameToggle").onclick = () => {
    o.names = o.names ? null : structures;
    setSliceBar();
    dirty = true;
  };
  function peak(channel) {
    const r = frames.at(-1);
    if (!r || pending || preview) return;
    let best = 0,
      t = null;
    for (
      let i = (state.time - r.start) / 2 + 1;
      i < r.data[channel].length && i < (state.time - r.start) / 2 + 1700;
      i++
    ) {
      const q = r.data[channel][i];
      if (q > best && q > r.data[channel][i - 1]) {
        best = q;
        t = r.start + i * 2;
      }
      if (best > 0 && q < best) break;
    }
    $("flowStatus").textContent =
      t == null ? tr("V okně není průtok.", "No flow in this window.") : "";
    if (t != null) seek(t);
  }
  $("fill").onclick = () => peak(34);
  $("eject").onclick = () => peak(36);
  $("cutBlood").onclick = () => {
    $("flow").checked = !o.flow;
    $("motion").checked = $("flow").checked;
    arrange();
  };
  $("flowSlice").onclick = () => {
    if (o.cut !== 220) {
      $("solid").click();
      return;
    }
    $("plane").value = "y";
    $("cut").value = -8;
    $("vessels").checked = false;
    const hadFocus = document.activeElement === $("flowSlice");
    arrange();
    align();
    if (hadFocus) $("depth").focus();
  };
  function expand(value) {
    root.classList.toggle("zoomed", value);
    $("heartZoom").textContent = value
      ? tr("Zmenšit", "Collapse")
      : tr("Zvětšit", "Expand");
    $("heartZoom").setAttribute("aria-pressed", String(value));
    dirty = true;
  }
  $("heartZoom").onclick = () => expand(!root.classList.contains("zoomed"));
  function align() {
    if (o.torso) {
      Object.assign(o, { pitch: 0, yaw: 0, zoom: 1 });
      dirty = true;
      return;
    }
    o.pitch = o.cut !== 220 && o.axis === "y" ? Math.PI / 2 : 0;
    o.yaw = o.cut !== 220 && o.axis === "x" ? -Math.PI / 2 : 0;
    o.zoom = o.cut !== 220 ? 1.27 : 1;
    dirty = true;
  }
  $("depth").oninput = () => {
    $("cut").value = $("depth").value;
    arrange();
  };
  $("solid").onclick = () => {
    const hadFocus = document.activeElement === $("solid");
    $("cut").value = 75;
    $("vessels").checked = true;
    arrange();
    o.pitch = 0.06;
    o.yaw = -0.22;
    o.zoom = 1;
    if (hadFocus) $("slice").focus();
  };
  for (const id of ["electric", "tissue", "slice", "stream"])
    $(id).onclick = () => {
      $("diseaseLegend").hidden = true;
      $("diseaseMap").checked = false;
      o.pathology = false;
      $("alpha").value = 0;
      $("solo").value = 0;
      for (const key of Object.keys(layerNames)) $(key).checked = false;
      o.names = id === "tissue" || id === "stream" ? structures : null;
      $("vessels").checked = true;
      $("pulmonary").checked = true;
      $("fullVessels").checked = false;
      $("cut").value = 75;
      $("plane").value = "z";
      if (id === "electric") $("activity").checked = $("wires").checked = true;
      if (id === "slice") {
        $("cut").value = -8;
        $("plane").value = "y";
        $("vessels").checked = false;
      }
      if (id === "stream" || id === "tissue") $("motion").checked = true;
      if (id === "stream") $("flow").checked = true;
      arrange();
      align();
      if (id !== "slice") {
        o.pitch = 0.07;
        o.yaw = id === "stream" ? 0.23 : -0.22;
      }
    };
  const layoutKeys = [
    "pulmonary",
    "fullVessels",
    "plane",
    ...Object.keys(layerNames),
    "bspm",
    "extended",
    "solo",
    "pin",
    "alpha",
    "cut",
    "gain",
    "paper",
    "sensitivity",
    "span",
    "height",
    "width",
    "history",
    "long",
    ...leads.map((_, i) => "ch" + i),
  ];
  for (let k of layoutKeys) {
    const input = $(k);
    if (input.type === "checkbox")
      input.checked =
        layout[k] ??
        (k.startsWith("ch") ? o.selected.includes(+k.slice(2)) : !!o[k]);
    else if (layout[k] != null) input.value = layout[k];
    else if (k === "pin") input.value = 4;
    input.oninput = arrange;
  }
  restoreHistory();
  $("history").oninput = $("long").oninput = changeHistory;
  $("vector").addEventListener(
    "input",
    () => {
      autoVector = false;
    },
    { signal },
  );
  $("plane").oninput = () => {
    $("cut").value = $("plane").value === "x" ? 14 : 0;
    arrange();
    align();
  };
  $("layout").onclick = () =>
    record(
      "@layout",
      Object.fromEntries(
        layoutKeys.map((k) => [
          k,
          $(k).type === "checkbox" ? $(k).checked : $(k).value,
        ]),
      ),
    )
      .then(() => warn(tr("Rozložení uloženo", "Layout saved")))
      .catch(storageFail);
  $("home").onclick = align;
  $("left").onclick = () => (o.yaw -= 0.35);
  $("right").onclick = () => (o.yaw += 0.35);
  $("in").onclick = () => (o.zoom = Math.min(o.zoom * 1.15, 2.6));
  $("out").onclick = () => (o.zoom = Math.max(o.zoom / 1.15, 0.62));
  async function refresh() {
    try {
      const names = (await record()).filter((n) => n.startsWith("run:"));
      const selected = $("list").value;
      $("list").replaceChildren(...names.map((n) => new Option(n.slice(4), n)));
      if (names.includes(selected)) $("list").value = selected;
      $("load").disabled = !names.length;
    } catch {
      storageFail();
    }
  }
  $("save").onclick = async () => {
    const name = $("name").value.trim() || new Date().toLocaleString();
    try {
      const id = "run:" + name;
      if (
        (await record(id)) &&
        !confirm(tr("Přepsat uložený pokus?", "Overwrite saved experiment?"))
      )
        return;
      await record(id, structuredClone(state));
      await refresh();
      $("list").value = id;
      warn(tr("Uloženo", "Saved"));
    } catch {
      storageFail();
    }
  };
  $("load").onclick = async () => {
    try {
      const key = $("list").value;
      if (!key) return;
      const saved = await record(key);
      if (signal.aborted) return;
      open(saved);
      $("name").value = key.slice(4);
      tab("heart");
    } catch {
      storageFail();
    }
  };
  $("json").onclick = () =>
    download("dvk.json", JSON.stringify(state), "application/json");
  $("import").onchange = async (e) => {
    try {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 3000000) throw Error();
      const saved = JSON.parse(await f.text());
      if (signal.aborted) return;
      open(saved);
      $("name").value = "";
      tab("heart");
    } catch {
      warn(tr("Neplatný soubor DVK.", "Invalid DVK file."));
    } finally {
      e.target.value = "";
    }
  };
  $("link").onclick = async () => {
    if (location.protocol === "file:") {
      warn(
        tr(
          "Pro přenos offline použij JSON.",
          "Use JSON to share an offline experiment.",
        ),
      );
      return;
    }
    const link =
      location.href.split("#")[0] +
      "#simulator/v1-" +
      btoa(JSON.stringify(now())).replaceAll("+", "-").replaceAll("/", "_");
    try {
      await navigator.clipboard.writeText(link);
      warn(tr("Odkaz zkopírován.", "Link copied."));
    } catch {
      prompt(tr("Odkaz", "Link"), link);
    }
  };
  function frameName(f, t) {
    const config = configAt(f.log, t);
    return (
      (scenarioNames[getPreset(config)] || tr("Vlastní", "Custom")) +
      (config.projection
        ? " · " + [tr("přenos upravený vpředu", "anteriorly adjusted transfer"), tr("přenos upravený i po straně", "anteriorly and laterally adjusted transfer")][config.projection - 1]
        : "")
    );
  }
  $("shot").onclick = $("png").onclick = () => {
    if (pending || preview || !frames.length) return;
    stop();
    render(performance.now());
    const graph = $("plot"),
      out = document.createElement("canvas"),
      ctx = out.getContext("2d");
    const show = !$("world").hidden,
      hw = graph.width,
      hh = show
        ? Math.round(
            (hw * $("a").height) / $("a").width / (o.tab === "compare" ? 2 : 1),
          )
        : 0;
    out.width = hw;
    out.height = hh + graph.height + 66;
    ctx.fillStyle = "#132437";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.fillStyle = "#cffcf6";
    ctx.font = "bold 14px system-ui";
    const labels = frames.map(
      (f, i) => (i ? "B · " : "A · ") + frameName(f, state.time),
    );
    ctx.fillText(
      "DVK · " + labels.join(" / ") + " · " + $("clock").value,
      10,
      20,
      hw - 20,
    );
    ctx.font = "12px system-ui";
    ctx.fillText(
      tr("Experimentální model", "Experimental model") +
        " · " +
        $("scale").textContent +
        " · " +
        $("window").textContent,
      10,
      39,
      hw - 20,
    );
    if (show) {
      const count = o.tab === "compare" ? 2 : 1;
      for (let j = 0; j < count; j++)
        ctx.drawImage($(j ? "b" : "a"), (j * hw) / count, 46, hw / count, hh);
    }
    ctx.drawImage(graph, 0, hh + 46);
    ctx.font = "10px system-ui";
    ctx.fillText(
      "CT · KCL Torso 3 · Qian & Bishop · adapted · CC BY 4.0 · doi.org/10.5281/zenodo.7253863",
      6,
      out.height - 5,
      hw - 12,
    );
    out.toBlob((blob) => {
      if (blob && !signal.aborted) download("dvk.png", blob, "image/png");
    });
  };
  $("print").onclick = $("pdf").onclick = () => {
    if (pending || preview || !frames.length) return;
    stop();
    render(performance.now());
    window.print();
  };
  $("csv").onclick = () => {
    if (csvBusy || pending || preview || !frames.length) return;
    stop();
    warn("");
    let worker;
    const chunks = [];
    const label = $("csv").textContent;
    const finish = () => {
      $("csv").textContent = label;
      signal.removeEventListener("abort", finish);
      window.removeEventListener("pagehide", finish);
      if (worker) {
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        worker.terminate();
      }
      chunks.length = 0;
      csvBusy = false;
      $("csv").disabled = pending || preview || !frames.length;
    };
    signal.addEventListener("abort", finish, { once: true });
    window.addEventListener("pagehide", finish, { once: true });
    const csvFail = () => {
      finish();
      warn(
        tr(
          "Export CSV selhal. Zkus kratší historii.",
          "CSV export failed. Try a shorter history.",
        ),
      );
    };
    csvBusy = $("csv").disabled = true;
    try {
      worker = createWorker();
      worker.onerror = worker.onmessageerror = csvFail;
      worker.onmessage = ({ data: { bytes, rows, total } }) => {
        if (!bytes) return csvFail();
        try {
          chunks.push(new Blob([bytes]));
          if (rows < total) {
            $("csv").textContent =
              "CSV " + Math.floor((100 * rows) / total) + " %";
            return;
          }
          download("dvk.csv", new Blob(chunks), "text/csv");
          finish();
        } catch {
          csvFail();
        }
      };
      worker.postMessage({
        csv: true,
        logs: state.logs,
        start: Math.max(0, state.max - historyMs()),
        end: state.max,
      });
    } catch {
      csvFail();
    }
  };
  const resize = new ResizeObserver(() => (dirty = true));
  resize.observe(root);
  signal.addEventListener("abort", () => resize.disconnect(), { once: true });
  let lastRender = 0;
  function tick(ms) {
    if (signal.aborted) return;
    raf = requestAnimationFrame(tick);
    if (!frames.length || $("board").hidden) return;
    const r = frames.at(-1);
    if (playing) {
      if (!pending && !preview) {
        cursor += Math.min(80, ms - then) * parseFloat($("speed").value);
        const next = round(Math.min(cursor, 3600000));
        if (next >= r.end - 6100) request();
        else {
          state.time = next;
          state.max = Math.max(state.max, next);
          if (next === 3600000) {
            stop();
            warn(tr("Konec hodinového záznamu.", "End of one-hour recording."));
          }
          dirty = true;
        }
      }
      then = ms;
      if (ms - savedAt > 2500) {
        write();
        savedAt = ms;
      }
    }
    const key = [o.yaw, o.pitch, o.zoom].join(",");
    if (
      (!dirty && lastKey === key) ||
      ms - lastRender < 28 ||
      state.time < r.start ||
      state.time > r.end
    )
      return;
    render(ms, key);
  }
  function render(ms, key = [o.yaw, o.pitch, o.zoom].join(",")) {
    const r = frames.at(-1);
    lastKey = key;
    lastRender = ms;
    dirty = false;
    if (now() !== lastConfig) sync();
    else if (
      o.tab === "compare" &&
      configAt(state.logs[0], state.time) !== mapConfigA
    )
      syncMap();
    showTiming(state.time);
    const t = state.time,
      i = (t - r.start) / 2;
    if (!$("world").hidden) {
      first.draw(o.tab === "compare" ? frames[0] : r, t, o);
      if (o.tab === "compare" && second) second.draw(r, t, o);
    }
    const name = (f) => frameName(f, t);
    $("aName").textContent =
      (frames.length > 1 && o.tab !== "compare" ? "B · " : "A · ") +
      name(o.tab === "compare" ? frames[0] : r);
    $("bName").textContent = "B · " + name(r);
    $("key").textContent =
      o.pathology && !o.torso && !o.flow
        ? tr("Mapa změn · prostorový model", "Regional changes · spatial model")
        : o.torso
          ? o.bspm
            ? "− 🟦   0   🟥 +  ·  BSPM"
            : sites[o.pin] + "  ·  " + tr("klikni pro přesun", "click to place")
          : o.flow && !o.solo
            ? tr("Krev · zvětšené erytrocyty", "Blood · enlarged red cells")
            : o.activity
              ? tr(
                  "🟡 čelo   🔴 aktivace   🟢 zotavení",
                  "🟡 front   🔴 active   🟢 recovery",
                )
              : tr("CT anatomie", "CT anatomy");
    if (!$("flowRead").hidden) {
      const names =
        language === "en"
          ? ["Tricuspid", "Mitral", "Pulmonary", "Aortic"]
          : ["Trojcípá", "Mitrální", "Plicnicová", "Aortální"];
      const out = $("flowRead");
      if (!out.children.length) {
        out.innerHTML = names.map((name, j) => {
          const count = valveGeometry[j][3];
          const seams = Array.from({ length: count }, (_, i) =>
            `<path d="M0 0 L0 -14" transform="rotate(${360 * i / count})"/>`,
          ).join("");
          return `<div><button type="button" title="${name} · ${tr("Další maximum průtoku", "Next flow peak")}" aria-label="${name} · ${tr("Další maximum průtoku", "Next flow peak")}">
            <svg viewBox="-16 -16 32 32" aria-hidden="true">
              <circle r="14" fill="currentColor" fill-opacity=".72"/>
              <g stroke="#101c2a" stroke-width="1.25">${seams}</g>
              <circle class="sOrifice" r="0" fill="#792336" stroke="#101c2a" stroke-width=".8"/>
              <circle r="14" fill="none" stroke="currentColor" stroke-width="1.5"/>
            </svg></button><span>${name}</span><b></b></div>`;
        }).join("");
        for (const [j, cell] of Array.from(out.children).entries())
          cell.firstElementChild.onclick = () => peak(33 + j);
      }
      for (let j = 0; j < 4; j++) {
        const q = r.data[33 + j][i],
          cell = out.children[j];
        cell.classList.toggle("open", valveOpen(q));
        cell.querySelector(".sOrifice").setAttribute("r", 14 * tipRatio * opening(q, j));
        cell.lastChild.textContent = valveOpen(q)
          ? (q < 1 ? "<1" : Math.round(q)) + " ml/s"
          : tr("zavřeno", "closed");
      }
    }
    $("clock").value = (t / 1000).toFixed(3) + " s";
    $("time").max = Math.max(5000, state.max);
    $("time").min = Math.max(0, state.max - historyMs());
    $("time").value = t;
    $("time").setAttribute("aria-valuetext", t + " ms");
    $("caption").textContent =
      (o.tab === "hemo" ? "P · V · Q" : o.tab === "vector" ? "VCG" : tr("EKG", "ECG")) +
      (frames.length === 2 ? "   A ┄  /  B ━" : "   A");
    const k =
      o.tab === "ecg" && !o.extended && o.selected[0] >= 12 ? 1 : o.selected[0];
    $("diff").textContent =
      frames.length === 2
        ? "Δ " +
          leads[k] +
          "  " +
          (r.data[k][i] - frames[0].data[k][i]).toFixed(3) +
          " mV"
        : "LV  " +
          r.data[30][i].toFixed(0) +
          " mmHg    ·    " +
          r.data[26][i].toFixed(0) +
          " ml";
    $("scale").textContent =
      o.tab === "hemo"
        ? "mmHg · ml · ml/s"
        : o.tab === "vector"
          ? "XYZ · rel."
          : o.paper
            ? o.paper + " mm/s · " + o.sensitivity + " mm/mV"
            : "± " + o.gain + " mV";

    const visibleRun = frames.length > 1 && o.tab !== "compare" ? "B" : "A";
    const viewLabel = (o.torso
      ? tr("3D zobrazení hrudníku", "3D torso view")
      : tr("3D zobrazení srdce", "3D heart view")) + " · " + visibleRun;
    if ($("a").getAttribute("aria-label") !== viewLabel)
      $("a").setAttribute("aria-label", viewLabel);
    const plotName = o.tab === "hemo"
      ? tr("Tlak, objem a průtok", "Pressure, volume and flow")
      : o.tab === "vector"
        ? tr("Vektorkardiogram", "Vectorcardiogram")
        : tr("Elektrokardiogram", "Electrocardiogram");
    const plotLabel = plotName + (frames.length === 2 ? " · A / B" : " · A");
    if ($("plot").getAttribute("aria-label") !== plotLabel)
      $("plot").setAttribute("aria-label", plotLabel);
    $("timeLabel").textContent =
      tr("Krok", "Step") + " 2 ms · " + (frames.length > 1 ? "A / B" : name(r));
    if (o.tab === "hemo") {
      const labels = ["TV", "MV", "PV", "AV"];
      if ($("cyclePanel").open) updateCycle(frames, t, pending || preview);
      $("metrics").textContent = frames
        .map((line, b) => {
          const valves =
            labels
              .filter((_, k) => valveOpen(line.data[33 + k][i]))
              .join(" · ") || "—";
          const cycle = !pending && !preview ? chamberCycle(line, 0, t) : null;
          const metrics =
            cycle?.status === "complete"
              ? " · " +
                tr("LK", "LV") +
                " " +
                cycle.start +
                "–" +
                cycle.end +
                " ms · SV " +
                cycle.sv.toFixed(1) +
                " ml · EF " +
                cycle.ef.toFixed(1) +
                " % · CO " +
                (cycle.co == null ? "—" : cycle.co.toFixed(1) + " l/min")
              : "";
          return (
            (b ? "B" : "A") +
            "  ·  " +
            tr("otevřené chlopně", "open valves") +
            " " +
            valves +
            metrics
          );
        })
        .join("\n");
    }
    $("jump").disabled = !beatTarget(1, 50);
    if ($("inspector").open) {
      const steps = beatSteps();
      $("prevV").disabled = steps.prev == null;
      $("nextV").disabled = steps.next == null;
      const guide = steps.label + " · " + (frames.length === 2 ? "B" : "A");
      if ($("beatGuide").textContent !== guide)
        $("beatGuide").textContent = guide;
    }
    showMeasurement(t);
    probe.show(frames, t, pending || preview);
    const visibleSpan = paint($("plot"), frames, t, o);
    $("window").textContent = Math.round(visibleSpan) + " ms";
  }
  if (badLink) warn(tr("Neplatný odkaz", "Invalid link"));
  else if (linkHold)
    warn(
      prevSaved
        ? tr(
            "Otevřeno z odkazu. Tvoje předchozí práce zůstává uložená a vrátí se po opuštění stránky. Pokud nastavení z odkazu upravíš, předchozí práce se zálohuje jako „poslední práce před otevřením odkazu“.",
            "Opened from a link. Your previous work stays saved and returns when you leave this page. If you edit the linked settings, the previous work is backed up as “last work before opening the link”.",
          )
        : tr("Otevřeno z odkazu.", "Opened from a link."),
    );
  arrange();
  if (o.cut !== 220) align();
  tab(
    simTabs.includes(view) && state.logs.length === 1
      ? view
      : state.logs.length === 2
        ? "compare"
        : "heart",
  );
  request();
  raf = requestAnimationFrame(tick);
}
