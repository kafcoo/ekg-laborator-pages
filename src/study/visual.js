import { language, numberLocale } from "../shared/i18n.js";
import { atlas, normalCycle, sample } from "../labs/rhythms.js";
import { cumulative, longIntervals, timeStats, welch } from "../shared/analysis.js";

const copy = (cs, en) => language === "en" ? en : cs;
const number = (value, maximumFractionDigits = 2) =>
  value.toLocaleString(numberLocale, { maximumFractionDigits });
const commonTime = copy("Čas [s]", "Time [s]");
const commonVoltage = copy("Napětí [mV]", "Voltage [mV]");
const model = copy("Výukový model", "Teaching model");
const colors = ["accent", "chart-blue", "chart-gold", "chart-alt"];
const point = (x, y) => [Number(x.toFixed(2)), Number(y.toFixed(2))];
const paragraph = text => `<p>${text}</p>`;
const note = text => `<p class="ev-note">${text}</p>`;
const heading = text => `<h4>${text}</h4>`;
const chain = (steps, active = []) => `<ol class="ev-chain">${steps.map((step, i) =>
  `<li${active.includes(i) ? ' class="ev-highlight"' : ""}>${step}</li>`).join("")}</ol>`;

function svg(label, body, width = 400, height = 180, extra = "") {
  return `<svg class="ev-svg ${extra}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${body}</svg>`;
}

function chart({ label, x, y, xName = commonTime, yName = commonVoltage, traces, marks = [] }) {
  const values = (min, max, n) => Array.from({ length: n + 1 }, (_, i) => min + (max - min) * i / n);
  const xPos = value => 67 + (value - x[0]) * 304 / (x[1] - x[0]);
  const yPos = value => 143 - (value - y[0]) * 123 / (y[1] - y[0]);
  const grid = values(...x, 4).map(value => `<path class="ev-grid" d="M${xPos(value)} 20 V143"/><text x="${xPos(value)}" y="157" text-anchor="middle">${number(value, 3)}</text>`).join("")
    + values(...y, 4).map(value => `<path class="ev-grid" d="M67 ${yPos(value)} H371"/><text x="60" y="${yPos(value) + 3}" text-anchor="end">${number(value, 3)}</text>`).join("");
  const datasets = traces.map(({ coords, dots, tone, dashed = false }) => {
    const points = coords.map(([x, y]) => point(xPos(x), yPos(y)));
    const paint = `style="--ev-paint:var(--${tone ?? colors[0]})"`;
    return dots
      ? points.map(([x, y]) => `<circle class="ev-dot" cx="${x}" cy="${y}" r="3" ${paint}/>`).join("")
      : `<polyline class="ev-trace${dashed ? " ev-dashed" : ""}" points="${points.map(p => p.join(",")).join(" ")}" ${paint}/>`;
  }).join("");
  const guides = marks.map(value => `<path class="ev-guide" d="M${xPos(value)} 20 V143"/>`).join("");
  return svg(label, `${grid}${guides}${datasets}<text x="53" y="12">${yName}</text><text x="216" y="175" text-anchor="middle">${xName}</text>`);
}

const timeseries = (data, fs, from = 0) => data.map((value, i) => [from + i / fs, value]);
const lineLegend = entries => `<ul class="ev-legend">${entries.map(([tone, name, dashed]) =>
  `<li><i style="--ev-paint:var(--${tone})" class="${dashed ? "ev-dashed" : ""}"></i>${name}</li>`).join("")}</ul>`;

const heartParts = [
  [134, 345, copy("Pravá síň", "Right atrium"), copy("Přijímá krev z těla.", "Receives blood from the body.")],
  [331, 270, copy("Levá síň", "Left atrium"), copy("Přijímá krev z plic.", "Receives blood from the lungs.")],
  [241, 507, copy("Pravá komora", "Right ventricle"), copy("Vypuzuje krev do plicnice.", "Pumps blood into the pulmonary trunk.")],
  [405, 463, copy("Levá komora", "Left ventricle"), copy("Vypuzuje krev do aorty.", "Pumps blood into the aorta.")],
  [468, 476, copy("Stěna levé komory", "Left ventricular wall"), copy("Od dutiny ven následuje endokard, silná svalová vrstva myokardu a epikard.", "From the cavity outwards are the endocardium, thick myocardial muscle and epicardium.")],
];

function chamberView(index) {
  const revealed = index > 0;
  const chosen = heartParts[index - 1];
  return `<div class="ev-split">
    ${svg(copy("Řez srdcem s očíslovanými místy", "Heart cutaway with numbered locations"),
      `<image href="assets/heart-cutaway.svg" width="533" height="641"/>${heartParts.map(([x, y], i) =>
      `<g class="ev-pin${i + 1 === index ? " ev-current" : ""}"><circle cx="${x}" cy="${y}" r="24"/><text x="${x}" y="${y + 8}" text-anchor="middle">${i + 1}</text></g>`).join("")}`, 533, 641, "ev-heart")}
    <div>${revealed ? heading(chosen[2]) + paragraph(chosen[3]) : paragraph(copy("Pojmenuj čtyři dutiny a vrstvy srdeční stěny. Pak zvol číslo pro kontrolu. Pravá strana srdce je v obraze vlevo.", "Name the four chambers and the layers of the heart wall. Then select a number to check. The right side of the heart is on the left of the image."))}
      ${revealed && index === 5 ? chain([copy("Endokard", "Endocardium"), copy("Myokard", "Myocardium"), copy("Epikard", "Epicardium")], [1]) : ""}
      <p class="ev-note"><a href="https://commons.wikimedia.org/wiki/File:Diagram_of_the_human_heart_(no_labels).svg">Wapcaplet, Stenemo, Jmarchn</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p></div></div>`;
}

const route = [
  copy("Tělo", "Body"), copy("Pravá síň", "Right atrium"), copy("Pravá komora", "Right ventricle"),
  copy("Plíce", "Lungs"), copy("Levá síň", "Left atrium"), copy("Levá komora", "Left ventricle"), copy("Tělo", "Body"),
];
const phases = [
  [copy("Plnění komor", "Ventricular filling"), [1, 2, 4, 5], true, false, copy("Tlak v síních převyšuje tlak v komorách. Krev proudí do komor.", "Atrial pressure exceeds ventricular pressure. Blood flows into the ventricles.")],
  [copy("Izovolumická kontrakce", "Isovolumetric contraction"), [], false, false, copy("Tlak v komorách stoupá a objem se nemění.", "Ventricular pressure rises at constant volume.")],
  [copy("Ejekce", "Ejection"), [2, 3, 5, 6], false, true, copy("Tlak v komorách převýší tlak v plicnici a aortě. Krev proudí z komor ven.", "Ventricular pressure exceeds pulmonary trunk and aortic pressure. Blood leaves the ventricles.")],
  [copy("Izovolumická relaxace", "Isovolumetric relaxation"), [], false, false, copy("Tlak v komorách klesá a objem se nemění.", "Ventricular pressure falls at constant volume.")],
];

function flowView(index) {
  const [label, active, av, semilunar, description] = phases[index];
  const state = open => open ? copy("otevřené", "open") : copy("zavřené", "closed");
  return `${heading(label)}${chain(route, active)}<dl class="ev-values">
    <div><dt>${copy("Trojcípá a mitrální", "Tricuspid and mitral")}</dt><dd>${state(av)}</dd></div>
    <div><dt>${copy("Pulmonální a aortální", "Pulmonary and aortic")}</dt><dd>${state(semilunar)}</dd></div>
    </dl>${paragraph(description)}`;
}

function coronaryView(index) {
  const title = copy("Schéma koronárních tepen", "Schematic of the coronary arteries");
  const diagram = svg(title, `
    <path d="M198 58C153 13 76 54 100 110C116 138 174 158 199 174C225 154 281 132 299 100C315 48 244 18 198 61Z" class="ev-outline"/>
    <path class="ev-guide" d="M198 27 V64"/>
    <path class="ev-trace" d="M198 55 Q165 54 145 77 Q121 91 115 119"/>
    <path class="ev-trace" style="--ev-paint:var(--chart-alt)" d="M198 55 L209 70 Q253 57 284 76"/>
    <path class="ev-trace" style="--ev-paint:var(--chart-gold)" d="M209 70 Q210 115 226 153"/>
    <text x="198" y="19" text-anchor="middle">${copy("Začátek aorty", "Aortic root")}</text>
    <text x="106" y="74">RCA</text><text x="210" y="51">LCA</text><text x="258" y="66">LCx</text><text x="229" y="142">LAD</text>`);
  const outcomes = [
    [copy("Aorta", "Aorta"), copy("Levá a pravá koronární tepna", "Left and right coronary arteries"), copy("Myokard", "Myocardium")],
    [copy("Snížený přívod kyslíku vzhledem k potřebě", "Oxygen supply falls short of demand"), copy("Ischemie", "Ischaemia"), copy("Při těžké a trvající ischemii hrozí poškození nebo nekróza.", "Severe and sustained ischaemia can cause injury or necrosis.")],
    [copy("Zhoršené plnění nebo práce komory", "Impaired ventricular filling or function"), copy("Zvýšené plnicí tlaky nebo nedostatečný výdej", "Elevated filling pressures or inadequate output"), copy("Městnání nebo nedostatečné prokrvení", "Congestion or inadequate perfusion")],
  ];
  return `<div class="ev-split">${diagram}<div>${chain(outcomes[index])}
    ${note(copy("Přední pohled, větvení je zjednodušené. RCA je pravá koronární tepna, LCA levá. LAD a LCx jsou hlavní větve levé koronární tepny.", "Anterior view with simplified branching. RCA and LCA are the right and left coronary arteries. LAD and LCx are the main branches of the left coronary artery."))}</div></div>`;
}

const conduction = [
  [0, "SA", copy("SA uzel obvykle udává rytmus.", "The SA node usually sets the rhythm.")],
  [.158, "P", copy("Aktivace síní se projeví vlnou P.", "Atrial activation produces the P wave.")],
  [.228, "AV", copy("Převod se v AV uzlu zpomaluje. Při výpadku SA může rytmus převzít oblast AV spojení.", "Conduction slows in the AV node. A junctional pacemaker can take over if the SA node fails.")],
  [.309, "QRS", copy("Hisův svazek, raménka a Purkyňova síť vedou vzruch do komor. Distální převodní systém může vytvořit pomalejší únikový rytmus.", "The His bundle, bundle branches and Purkinje network carry the impulse to the ventricles. A distal pacemaker can produce a slower escape rhythm.")],
  [.52, "T", copy("Vlna T odpovídá repolarizaci komor.", "The T wave corresponds to ventricular repolarisation.")],
];

function conductionView(index) {
  const [time, , description] = conduction[index];
  const nodes = [copy("SA uzel", "SA node"), copy("Síně", "Atria"), copy("AV uzel", "AV node"),
    copy("Hisův svazek a komory", "His bundle and ventricles"), copy("Repolarizace komor", "Ventricular repolarisation")];
  return chain(nodes, [index]) + chart({
    label: copy("Syntetický svod II s časovou značkou", "Synthetic lead II with a time marker"),
    x: [0, .8], y: [-.5, 1.5], marks: [time],
    traces: [{ coords: timeseries(sample(normalCycle, "II", 0, .8, 250), 250) }],
  }) + paragraph(description);
}

function potentialView(index) {
  const data = [
    [[0, -88], [.275, -88], [.282, 27], [.292, 12], [.32, 16], [.39, 11], [.46, 1], [.49, -32], [.53, -83], [.8, -88]],
    timeseries(sample(normalCycle, "II", 0, .8, 250), 250),
    [[0, 0], [.269, 0], [.279, .12], [.291, .86], [.31, 1], [.37, .98], [.42, .94], [.46, .71], [.51, .1], [.56, 0], [.8, 0]],
  ];
  const labels = [
    copy("Transmembránové napětí [mV]", "Transmembrane voltage [mV]"),
    commonVoltage,
    copy("Relativní fluorescenční odezva [a. j.]", "Relative fluorescence response [a.u.]"),
  ];
  const description = [
    copy("Křivka představuje napětí přes membránu jedné komorové buňky. Sleduj rychlý vzestup, plató a repolarizaci.", "The trace represents the voltage across one ventricular cell membrane. Follow the rapid upstroke, plateau and repolarisation."),
    copy("Povrchové EKG snímá rozdíl potenciálů mezi elektrodami. QRS a T odrážejí prostorový a časový průběh aktivace a repolarizace komor.", "A surface ECG measures the potential difference between electrodes. QRS and T reflect the spread in space and time of ventricular activation and repolarisation."),
    copy("Napěťově citlivé barvivo mění fluorescenci s membránovým napětím. Tvar, polarita a škála optické stopy závisí na barvivu a zpracování. Zde je polarita zvolená pro ilustraci.", "A voltage-sensitive dye changes its fluorescence with membrane voltage. The dye and processing determine the trace shape, polarity and scale. The polarity shown here is illustrative."),
  ];
  return chart({ label: labels[index], x: [0, .8], y: [[-100, 40], [-.5, 1.5], [0, 1.2]][index],
    yName: labels[index], traces: [{ coords: data[index], tone: colors[index] }], marks: [.28] })
    + paragraph(description[index]) + note(copy("Stejná časová osa u tří schémat. Ukázky nepředstavují souběžně naměřené signály.", "The three schematics share a time axis. The signals were not measured simultaneously."));
}

const leads = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"];
const angles = [0, 60, 120, -150, -30, 90];
const leadSources = [["LA", "RA"], ["LL", "RA"], ["LL", "LA"], ["RA", "(LA + LL) / 2"], ["LA", "(RA + LL) / 2"], ["LL", "(RA + LA) / 2"]];
const polarity = value => value > .001 ? "+" : value < -.001 ? "−" : "≈ 0";
const projection = (axis, lead) => Math.cos((axis - lead) * Math.PI / 180);
function direction(angle, distance) {
  const r = angle * Math.PI / 180;
  return point(200 + distance * Math.cos(r), 91 + distance * Math.sin(r));
}

function axisDiagram(axis, leadAngles, label) {
  const endpoint = direction(axis, 65);
  const start = direction(axis, 49);
  const side1 = direction(axis + 10, 52);
  const side2 = direction(axis - 10, 52);
  const spokes = leadAngles.map(([angle, name]) => {
    const end = direction(angle, 73);
    const labelPos = direction(angle, 89);
    return `<path class="ev-axis" d="M200 91 L${end.join(" ")}"/><circle class="ev-axis-end" cx="${end[0]}" cy="${end[1]}" r="3"/><text x="${labelPos[0]}" y="${labelPos[1] + 4}" text-anchor="middle">${name}</text>`;
  }).join("");
  return svg(label, `<circle class="ev-outline" cx="200" cy="91" r="73"/>${spokes}
    <circle cx="200" cy="91" r="3" class="ev-dot"/><path class="ev-trace" d="M200 91 L${endpoint.join(" ")} M${side1.join(" ")} L${endpoint.join(" ")} L${side2.join(" ")}"/>
    <circle class="ev-dot" cx="${start[0]}" cy="${start[1]}" r="2"/>`, 400, 196);
}

function leadView(index) {
  if (index >= leads.length) {
    const loop = Array.from({ length: 60 }, (_, i) => {
      const t = i * Math.PI / 59;
      return [Math.sin(t) ** 2 + .1 * Math.sin(2 * t), .55 * Math.sin(t) ** 2 + .28 * Math.sin(2 * t)];
    });
    return chart({
      label: copy("Schematická vektorkardiografická smyčka QRS", "Schematic vectorcardiographic QRS loop"),
      x: [-.25, 1.25], y: [-.5, 1], xName: copy("X [rel.]", "X [rel.]"), yName: copy("Y [rel.]", "Y [rel.]"),
      traces: [{ coords: loop }],
    }) + paragraph(copy("Každý bod smyčky je okamžitý vektor. Sleduj cestu od počátku a zpět. Zobrazená je projekce do čelní roviny.", "Each point on the loop is an instantaneous vector. Follow the path from the origin and back. The plot is a projection onto the frontal plane."));
  }
  const lead = leads[index];
  const [positive, reference] = leadSources[index] ?? [lead, "(RA + LA + LL) / 3"];
  const leadTags = [[copy("Kladný vstup", "Positive input"), positive],
    [copy("Referenční vstup", "Reference input"), reference]];
  const inputs = `<dl class="ev-values">${leadTags.map(([label, code]) => `<div><dt>${label}</dt><dd>${code}</dd></div>`).join("")}</dl>`;
  if (index < 6) {
    return axisDiagram(35, [[angles[index], lead]], copy("Směr kladné svodové osy a modelového vektoru QRS", "Direction of the positive lead axis and the example QRS vector"))
      + inputs + paragraph(copy("Růžová šipka ukazuje stejný srdeční vektor ve všech končetinových svodech. Svod měří jeho projekci na vyznačenou svodovou osu. Bod na konci osy značí kladný směr.", "The accent arrow shows the same cardiac vector for all limb leads. Each lead measures its projection onto the marked lead axis. The dot on the end indicates its positive direction.")
      + ` ${lead} ${polarity(projection(35, angles[index]))}`)
      + note(copy("RA = pravá ruka, LA = levá ruka, LL = levá noha. Samostatnou elektrodu RL na pravé noze nepočítáme do napěťových rozdílů svodů.", "RA = right arm, LA = left arm, LL = left leg. The separate right leg electrode RL does not contribute to lead voltage differences."));
  }
  const positions = [[174, 76], [204, 76], [219, 99], [234, 120], [267, 120], [300, 120]];
  const diagram = svg(copy("Přední pohled na schematické polohy hrudních elektrod", "Anterior view of schematic chest electrode locations"),
    `<path class="ev-outline" d="M93 160 L96 64 Q106 33 179 28 H221 Q294 33 304 64 L307 160"/>
    <path class="ev-axis ev-dashed" d="M189 30 V143 M98 76 H302 M98 120 H302"/>
    ${positions.map(([x, y], i) => `<g class="ev-pin${i === index - 6 ? " ev-current" : ""}"><circle cx="${x}" cy="${y}" r="8"/><text x="${x}" y="${i % 2 ? y - 14 : y + 22}" text-anchor="middle">V${i + 1}</text></g>`).join("")}`);
  return diagram + inputs + note(copy("U hrudních svodů tvoří referenci Wilsonova svorka. Elektrody V1–V6 vzorkují potenciál na různých místech hrudníku. Zdánlivý směr pohledu se mění v příčné rovině.", "The Wilson central terminal is the reference for chest leads. V1–V6 sample the potential at different chest locations, changing the apparent viewing direction across the transverse plane."));
}

const axisExamples = [45, -15, -45, 28, 58];
function axisView(index) {
  const alpha = axisExamples[index];
  const measurements = [[0, "I"], [60, "II"], [90, "aVF"]].map(([angle, name]) =>
    [name, projection(alpha, angle)]);
  return `<dl class="ev-values">${measurements.map(([name, value]) => `<div><dt>${name}</dt><dd>${polarity(value)} ${number(Math.abs(value))}</dd></div>`).join("")}</dl>
    <p>${copy("Nejdřív urči kvadrant podle znamének I a aVF. Pokud je I kladný a aVF záporný, podívej se na II.", "First find the quadrant from the signs of I and aVF. If I is positive and aVF is negative, check lead II.")}</p>
    <details><summary>${copy("Ověřit osu", "Check the axis")}</summary>
    ${axisDiagram(alpha, [[0, "I"], [60, "II"], [90, "aVF"]], copy("Vektor elektrické osy", "Electrical axis vector"))}
    ${paragraph(`α = atan2(aVF, I) = ${alpha}°. ${index === 1
      ? copy("II je kladný, osa leží mezi −30° a 0°.", "Lead II is positive, placing the axis between −30° and 0°.")
      : index === 2 ? copy("II je záporný, osa leží pod −30°.", "Lead II is negative, placing the axis below −30°.")
      : index > 2 ? copy("Jde o model posunu osy při změně polohy srdce s dechem. Skutečná velikost změny se liší.", "This models an axis shift as the heart changes position with breathing. The size of the real shift varies.") : ""}`)}</details>
    ${note(copy("Čísla jsou relativní projekce stejného jednotkového vektoru. Při odhadu z EKG použij algebraickou výslednici QRS.", "Numbers are relative projections of one unit vector. Use the algebraic net QRS deflection when estimating the axis from an ECG."))}`;
}

const fs = 250;
const sine = (frequency, t) => Math.sin(2 * Math.PI * frequency * t);
const noise = [
  t => .35 * sine(.35, t),
  t => .16 * sine(50, t),
  t => (.5 + .5 * sine(2.2, t)) * (.16 * sine(31, t) + .09 * sine(67, t) + .08 * sine(86, t)),
  t => t < .65 ? 0 : .7 * Math.exp(-7 * (t - .65)) * (1 - Math.exp(-100 * (t - .65))),
];

const acquisitionStages = [
  copy("Elektrody", "Electrodes"), copy("Analogový vstup", "Analogue input"),
  copy("Anti-aliasing", "Anti-aliasing"), copy("A/D převodník", "A/D converter"),
  copy("Digitální zpracování", "Digital processing"),
];

function noiseView(index) {
  const clean = sample(atlas.sinus.events, "II", 0, 2, fs);
  const input = clean.map((v, i) => v + noise[index](i / fs));
  const sources = [
    copy("Pomalý posun základní linie. Může souviset s dýcháním, pohybem nebo kontaktem elektrod.", "A slow baseline shift. Breathing, motion or electrode contact can contribute."),
    copy("Pravidelná jemná periodická složka. Síťové rušení se může vázat do těla a přívodů před zesilovačem. Nesouměrné impedance pomáhají převést souhlasnou složku na rozdílovou.", "A regular fine periodic component. Mains interference can couple into the body and cables before amplification. Unequal impedances can convert some common-mode interference to differential interference."),
    copy("Rychlé nepravidelné výkyvy při svalové aktivitě. EMG se přičítá k elektrické aktivitě srdce už na těle.", "Rapid irregular fluctuations during muscle activity. EMG adds to the electrical activity of the heart at the body surface."),
    copy("Při pohybu se může náhle změnit kontakt elektrody a kůže. Sleduj skok a návrat základní linie.", "Motion can abruptly change the electrode–skin contact. Follow the jump and settling of the baseline."),
  ];
  return chart({ label: copy("Syntetické rušení přičtené k EKG", "Synthetic interference added to ECG"),
    x: [0, 2], y: [-1, 2], traces: [{ coords: timeseries(input, fs) }] })
    + `<details><summary>${copy("Ukázat možný původ", "Reveal a possible origin")}</summary>${chain(acquisitionStages, index === 1 ? [0, 1] : [0])}${paragraph(sources[index])}</details>`;
}

function amplifierView(index) {
  const diagrams = [
    [
      [copy("Vstupy A = 1,020 V a B = 1,019 V", "Inputs A = 1.020 V and B = 1.019 V"),
        copy("Rozdíl A − B = 1 mV", "Difference A − B = 1 mV"),
        copy("Zesílení rozdílu 100× → 100 mV", "Differential gain 100× → 100 mV")],
      copy("Oba vstupy mají souhlasnou složku 1,0195 V. Ideální zesilovač ji potlačí. Skutečné potlačení určuje CMRR.", "Both inputs share a common-mode level of 1.0195 V. An ideal amplifier rejects it. Actual rejection depends on the CMRR."),
    ],
    [
      [copy("Napájení 0 až 3,3 V", "Supply from 0 to 3.3 V"),
        copy("Vnitřní reference 1,65 V", "Internal reference 1.65 V"),
        copy("Signál může kmitat okolo reference", "The signal can swing around the reference")],
      copy("Virtuální zem je referenční bod obvodu. Posun pracovního bodu umožní zpracovat obě polarity pomocí jednoho napájení.", "Virtual ground is a reference node inside the circuit. The bias allows a single supply to process both signal polarities."),
    ],
    [
      [copy("Odhad souhlasné složky", "Estimate the common-mode signal"),
        copy("Invertující regulace", "Inverting control"),
        copy("Zpětná vazba na tělo přes RL", "Feedback to the body through RL")],
      copy("Driven right leg snižuje souhlasné napětí na vstupech zápornou zpětnou vazbou. RL je pomocná elektroda. Šipka symbolizuje vazbu zpět na vstupy.", "Driven right leg uses negative feedback to reduce the common-mode voltage at the inputs. RL is an auxiliary electrode. The arrow shows the connection back to the inputs."),
    ],
  ];
  return chain(diagrams[index][0], [1])
    + (index === 2 ? `<p class="ev-feedback">↶ ${copy("Tělo → vstupy A a B", "Body → inputs A and B")}</p>` : "")
    + paragraph(diagrams[index][1]);
}

function electrodeView(index) {
  const transition = t => t < .72 ? 0 : .75 * (1 - Math.exp(-90 * (t - .72))) * Math.exp(-5 * (t - .72));
  const yValues = Array.from({ length: 181 }, (_, i) =>
    .02 * sine(4, i / 120) + (index ? transition(i / 120) : 0));
  return chain([copy("Kůže", "Skin"), copy("Vodivý gel", "Conductive gel"), "AgCl", "Ag", copy("Přívod", "Lead wire")], index ? [0, 1] : [2, 3])
    + chart({ label: copy("Schematická změna kontaktního napětí", "Schematic change in contact voltage"),
      x: [0, 1.5], y: [-.2, .8], yName: copy("Změna napětí [rel.]", "Voltage change [rel.]"),
      traces: [{ coords: timeseries(yValues, 120) }], marks: index ? [.72] : [] })
    + paragraph(index
      ? copy("Pohyb mění geometrii nebo impedanci kontaktu. V ukázce se krátce změní měřený potenciál.", "Movement changes the geometry or impedance of the contact. In this example the measured potential shifts briefly.")
      : copy("Ionty vedou proud v gelu, elektrony v kovu. Reverzibilní reakce na Ag/AgCl zajišťuje přechod a stabilní potenciál za přibližně stálých podmínek.", "Ions carry current in the gel and electrons in the metal. The reversible Ag/AgCl reaction couples the two and provides a stable potential under approximately constant conditions."));
}

function samplingView(index) {
  if (index < 2) {
    const rate = index ? 100 : 20;
    const sampled = Array.from({ length: rate / 2 + 1 }, (_, i) => [i / rate, sine(13, i / rate)]);
    return chart({
      label: copy("Analogový sinus a diskrétní vzorky", "Analogue sine wave and discrete samples"),
      x: [0, .5], y: [-1, 1], yName: copy("Amplituda [rel.]", "Amplitude [rel.]"),
      traces: [{ coords: Array.from({ length: 251 }, (_, i) => [i / 500, sine(13, i / 500)]), tone: "chart-blue" },
        { coords: sampled, tone: "accent", dots: true }],
    }) + paragraph(index
      ? copy("Pro 13 Hz a 100 vzorků/s je Nyquistova frekvence 50 Hz. Před případným snížením vzorkovací frekvence se použije dolní propust.", "For 13 Hz and 100 samples/s the Nyquist frequency is 50 Hz. Apply a low-pass filter before any subsequent downsampling.")
      : copy("Při 20 vzorcích/s leží 13 Hz nad Nyquistovou frekvencí 10 Hz. Vzorky odpovídají také sinusovce s frekvencí 7 Hz a opačnou polaritou.", "At 20 samples/s, 13 Hz exceeds the 10 Hz Nyquist frequency. The samples also fit a 7 Hz sine wave with opposite polarity."));
  }
  if (index === 2) {
    return chain([copy("Vzorky 101, 103, 105, 104", "Samples 101, 103, 105, 104"),
      copy("První hodnota 101, rozdíly +2, +2, −1", "First value 101, differences +2, +2, −1"),
      copy("Obnova sčítáním rozdílů", "Reconstruction by adding the differences")], [1])
      + paragraph(copy("Diference lze kódovat úsporněji, když bývají malé. Tento příklad je bezeztrátový. U ztrátové komprese navíc ověř, zda zůstaly významné tvary a intervaly.", "Differences can be encoded more efficiently when they tend to be small. This example is lossless. For lossy compression also verify that relevant shapes and intervals survive."));
  }
  const ecg = timeseries(sample(normalCycle, "II", 0, .8, fs), fs);
  return chart({ label: copy("Syntetické průběhy aVR a −aVR", "Synthetic aVR and −aVR waveforms"),
    x: [0, .8], y: [-1.5, 1.5], traces: [
      { coords: ecg.map(([t, v]) => [t, -.7 * v]), tone: "chart-blue" },
      { coords: ecg.map(([t, v]) => [t, .7 * v]), dashed: true },
    ] }) + lineLegend([["chart-blue", "aVR"], ["accent", "−aVR", true]])
    + chain(["aVL (−30°)", "I (0°)", "−aVR (30°)", "II (60°)", "aVF (90°)", "III (120°)"], [2])
    + paragraph(copy("Obrácením znaménka se kladný směr posune o 180°. −aVR doplní čelní svody do pořadí po 30°.", "Changing the sign rotates the positive direction by 180°. −aVR fills a 30° gap in the sequence of frontal leads."));
}

function lowPass(values, cutoff) {
  const coefficient = 1 - Math.exp(-2 * Math.PI * cutoff / fs);
  let state = values[0];
  return values.map(value => state += coefficient * (value - state));
}

function narrowSpectrum(values) {
  return Array.from({ length: 71 }, (_, frequency) => {
    let re = 0, im = 0;
    values.forEach((v, i) => {
      const window = .5 - .5 * Math.cos(2 * Math.PI * i / values.length);
      re += window * v * Math.cos(2 * Math.PI * frequency * i / fs);
      im -= window * v * Math.sin(2 * Math.PI * frequency * i / fs);
    });
    return [frequency, 4 * Math.hypot(re, im) / values.length];
  });
}

function filterView(index) {
  const base = sample(atlas.sinus.events, "II", 0, 4, fs);
  const reference = base.map((_, i) => sine(50, i / fs));
  const input = base.map((value, i) => value + .22 * reference[i] + .1 * sine(.4, i / fs));
  let estimate = 0;
  const output = index === 3 ? input.map((value, i) => {
    const interference = estimate * reference[i];
    estimate += .025 * (value - interference) * reference[i];
    return value - interference;
  }) : lowPass(input, 25);
  return filterResult(index, input, output);
}

function filterResult(index, input, output) {
  const legends = lineLegend([["chart-blue", copy("Před filtrací", "Before filtering")],
    ["accent", copy("Po filtraci", "After filtering"), true]]);
  if (index === 2) {
    const coords = [narrowSpectrum(input.slice(0, -1)), narrowSpectrum(output.slice(0, -1))];
    const peak = Math.max(.25, ...coords.flat().map(([, value]) => value)) * 1.05;
    return chart({
      label: copy("Amplitudová spektra před a po filtraci", "Amplitude spectra before and after filtering"),
      x: [0, 70], y: [0, peak], xName: copy("Frekvence [Hz]", "Frequency [Hz]"),
      yName: copy("Amplituda [mV]", "Amplitude [mV]"), marks: [50],
      traces: [{ coords: coords[0], tone: "chart-blue" }, { coords: coords[1], dashed: true }],
    }) + legends + paragraph(copy("Odečti změnu složky u 50 Hz. Jednoduchá dolní propust ji tlumí spolu s dalšími vyššími frekvencemi. Spektrum je odhad z krátkého syntetického okna.", "Read the change near 50 Hz. A simple low-pass filter attenuates this component and other higher frequencies. The spectrum is estimated over a short synthetic window."));
  }
  const [start, end] = index === 1 ? [1.32, 1.72] : [0, 2];
  const window = values => timeseries(values.slice(start * fs, end * fs + 1), fs, start);
  const description = index === 3
    ? copy("Adaptivní filtr se učí měřítko referenčního brumu a tuto složku odečítá. Na začátku odhad ještě není ustálený. Referenci zde známe z modelu.", "The adaptive filter estimates the scale of a mains reference and subtracts that component. The estimate is still settling at the beginning. Here the reference comes from the model.")
    : index === 1
      ? copy("Sleduj rozdíl na náběhu QRS a mezi svislými čarami v úseku ST. Kauzální dolní propust může změnit tvar i časování.", "Watch the difference on the QRS upstroke and in the ST segment between the vertical markers. A causal low-pass filter can change shape and timing.")
      : copy("Dolní propust 25 Hz prvního řádu je zvolená pro demonstraci. Snižuje brum a zaobluje rychlé změny QRS. Vhodné pásmo závisí na účelu záznamu.", "The first-order 25 Hz low-pass filter is chosen for demonstration. It reduces mains noise and smooths rapid QRS changes. A suitable passband depends on the purpose of the recording.");
  return chart({ label: copy("Stejný úsek EKG před a po filtraci", "The same ECG segment before and after filtering"),
    x: [start, end], y: [-.75, 1.5], marks: index === 1 ? [1.42, 1.502] : [],
    traces: [{ coords: window(input), tone: "chart-blue" }, { coords: window(output), dashed: true }],
  }) + legends + paragraph(description);
}

function ladderView(index) {
  const scene = atlas[index ? "mobitz1" : "pvc"];
  const end = 4;
  const x = t => 67 + 304 * t / end;
  const p = scene.events.p.filter(({ t }) => t < end);
  const q = scene.events.q.filter(({ t }) => t < end);
  const pMarks = p.map(({ t }) => `<circle class="ev-dot" cx="${x(t)}" cy="24" r="3"/>`).join("");
  const qMarks = q.map(({ t }) => `<circle class="ev-dot" cx="${x(t)}" cy="86" r="3"/>`).join("");
  const links = q.filter(event => event.p !== undefined).map(({ p, t }) =>
    `<path class="ev-trace" d="M${x(p)} 24 L${x(t)} 86"/>`).join("");
  const blocked = index ? `<path class="ev-guide" d="M${x(scene.focus)} 24 l9 31 m-4 -4 l9 8 m-9 0 l9 -8"/>`
    : `<path class="ev-guide" d="M${x(scene.focus)} 99 v-10 l-5 5 m5 -5 l5 5"/>`;
  return chart({
    label: copy("Neanotované syntetické EKG ve svodu II", "Unannotated synthetic lead II ECG"),
    x: [0, end], y: [-.75, 1.5], traces: [{ coords: timeseries(sample(scene.events, "II", 0, end, fs), fs) }],
  }) + `<details><summary>${copy("Odkrýt žebříčkový diagram a vysvětlení", "Reveal the laddergram and explanation")}</summary>
    ${svg(copy("Žebříčkový diagram časování převodu", "Laddergram of conduction timing"),
    `<path class="ev-axis ev-dashed" d="M67 24 H371 M67 55 H371 M67 86 H371"/>
    <text x="12" y="27">A</text><text x="12" y="58">AV</text><text x="12" y="89">V</text>
    ${pMarks}${qMarks}${links}${blocked}`, 400, 108)}
    ${paragraph(index
      ? copy("Mobitz I. A označuje síně, AV převod a V komory. PQ se v modelu prodlužuje ze 160 na 220 a 260 ms, pak zůstane P bez QRS.", "Mobitz I. A marks the atria, AV conduction and V the ventricles. In this model PR increases from 160 to 220 and 260 ms, then a P wave is not followed by QRS.")
      : copy("Komorová extrasystola. A označuje síně, AV převod a V komory. Šipka u V označuje předčasný komorový stah bez příčinné P.", "Premature ventricular beat. A marks the atria, AV conduction and V the ventricles. The arrow by V marks an early ventricular beat with no causal P wave."))}
    ${note(copy("P a začátky QRS na stejné časové ose. Sklon spojujících čar znázorňuje čas převodu. Přerušení je schematické.", "P waves and QRS onsets share a time axis. The slope of each line illustrates conduction timing. The interruption is schematic."))}
    </details>`;
}

const shortNN = [800, 840, 810, 850, 820];
const shortTimes = cumulative(shortNN);
const shortStats = timeStats(shortNN);
let hrvSpectrum;
function hrvView(index) {
  if (index === 0) {
    return chart({ label: copy("Časové značky R a pět intervalů NN", "R timing marks and five NN intervals"),
      x: [0, 4.4], y: [0, 1], yName: copy("Značky [rel.]", "Markers [rel.]"),
      marks: shortTimes, traces: [{ coords: shortTimes.map(t => [t, .55]), dots: true }] })
      + paragraph(copy("V ukázce jsou všechny značky z normálních stahů. Rozdíly sousedních časů R dávají RR intervaly, zde zároveň NN.", "All the marks in this example are from normal beats. Differences between adjacent R times give RR intervals, all of which are NN here."))
      + chain(shortNN.map(value => `${value} ms`));
  }
  if (index === 1) {
    return chart({ label: copy("Tachogram pěti NN intervalů", "Tachogram of five NN intervals"),
      x: [0, 4.4], y: [780, 860], yName: "NN [ms]",
      traces: [{ coords: shortNN.map((v, i) => [shortTimes[i + 1], v]), dots: true }] })
      + paragraph(copy("Změř rozdíly mezi sousedními hodnotami NN. Pak je umocni, zprůměruj a odmocni výsledek.", "Find the differences between adjacent NN values. Square them, average them and take the square root."))
      + `<details><summary>${copy("Ověřit výpočet RMSSD", "Check the RMSSD calculation")}</summary>
      ${paragraph(`√[(40² + (−30)² + 40² + (−30)²) / 4] = √1250 ≈ ${number(shortStats.rmssd)} ms`)}</details>`;
  }
  if (index === 2) {
    return chart({ label: copy("Poincarého graf sousedních NN", "Poincaré plot of adjacent NN intervals"),
      x: [780, 860], y: [780, 860], xName: "NNₙ [ms]", yName: "NNₙ₊₁ [ms]",
      traces: [{ coords: [[780, 780], [860, 860]], dashed: true, tone: "chart-blue" },
        { coords: shortStats.pairs, dots: true }] })
      + paragraph(copy("Každý bod patří jedné dvojici sousedních NN. Odstup od úhlopříčky se zvětší, když se intervaly výrazněji liší.", "Each point represents one pair of adjacent NN values. A larger difference between the intervals places the point farther from the diagonal."));
  }
  if (!hrvSpectrum) {
    const intervals = longIntervals();
    const spectrum = welch(intervals, cumulative(intervals).slice(1));
    hrvSpectrum = spectrum.series.map((v, i) => [i * spectrum.df, v]).filter(([f]) => f <= .4);
  }
  const top = Math.ceil(Math.max(...hrvSpectrum.map(([, v]) => v)) / 5000) * 5000;
  return chart({ label: copy("Welchův odhad spektra delšího syntetického záznamu", "Welch spectrum estimate for a longer synthetic record"),
    x: [0, .4], y: [0, top], xName: copy("Frekvence [Hz]", "Frequency [Hz]"),
    yName: "PSD [ms²/Hz]", traces: [{ coords: hrvSpectrum }], marks: [.1, .24] })
    + paragraph(copy("Zde je použit jiný, pětiminutový syntetický průběh. Po převzorkování na pravidelnou časovou osu Welchův odhad ukazuje píky okolo 0,10 a 0,24 Hz. Obě složky jsou vložené do modelu.", "This view uses a separate five-minute synthetic trace. After regular resampling, the Welch estimate shows peaks near 0.10 and 0.24 Hz. Both components were built into the model."));
}

const alternatives = (...pairs) => pairs.map(([cs, en]) => copy(cs, en));
const demos = [
  { render: chamberView, options: [copy("Celé srdce", "Whole heart"), "1", "2", "3", "4", "5"] },
  { render: flowView, options: phases.map(([label]) => label) },
  { render: coronaryView, options: alternatives(["Zásobení", "Blood supply"], ["Ischemie", "Ischaemia"], ["Selhání", "Heart failure"]) },
  { render: conductionView, options: conduction.map(([, label]) => label) },
  { render: potentialView, options: alternatives(["Akční potenciál", "Action potential"], ["Svod II", "Lead II"], ["Optická stopa", "Optical trace"]) },
  { render: leadView, options: [...leads, copy("Projekce VCG smyčky", "VCG loop projection")], select: true },
  { render: axisView, options: alternatives(["Příklad 1", "Example 1"], ["Příklad 2", "Example 2"], ["Příklad 3", "Example 3"], ["Výdech", "Expiration"], ["Nádech", "Inspiration"]) },
  { render: noiseView, options: alternatives(["Ukázka A", "Trace A"], ["Ukázka B", "Trace B"], ["Ukázka C", "Trace C"], ["Ukázka D", "Trace D"]) },
  { render: amplifierView, options: alternatives(["Rozdílové zesílení", "Differential gain"], ["Virtuální zem", "Virtual ground"], ["DRL", "DRL"]) },
  { render: electrodeView, options: alternatives(["Klidný kontakt", "Stable contact"], ["Pohyb", "Motion"]) },
  { render: samplingView, options: alternatives(["20 vzorků/s", "20 samples/s"], ["100 vzorků/s", "100 samples/s"], ["Komprese", "Compression"], ["Cabrera", "Cabrera"]) },
  { render: filterView, options: alternatives(["Celý úsek", "Full segment"], ["Detail ST", "ST detail"], ["Spektrum", "Spectrum"], ["Adaptivní filtr", "Adaptive filter"]) },
  { render: ladderView, options: alternatives(["Proužek A", "Strip A"], ["Proužek B", "Strip B"]) },
  { render: hrvView, options: alternatives(["R a intervaly", "R marks and intervals"], ["Tachogram a RMSSD", "Tachogram and RMSSD"], ["Poincaré", "Poincaré"], ["Spektrum", "Spectrum"]) },
];

export function visual(n) {
  const demo = demos[n - 1];
  if (!demo) return "";
  const choice = copy("Vyber ukázku", "Choose a view");
  const controls = demo.select
    ? `<label class="ev-select">${choice}<select data-ev-select>${demo.options.map((label, i) =>
      `<option value="${i}">${label}</option>`).join("")}</select></label>`
    : `<div class="ev-options" role="group" aria-label="${choice}">${demo.options.map((label, i) =>
      `<button type="button" data-ev-option="${i}" aria-pressed="${i === 0}">${label}</button>`).join("")}</div>`;
  return `<details class="ev" data-ev="${n}">
    <summary>${copy("Interaktivní graf nebo schéma", "Interactive chart or diagram")}</summary>
    <div class="ev-inner"><p class="ev-note">${model}</p>${controls}<div data-ev-content></div>
    <div data-ev-status class="ev-sr-only" aria-live="polite"></div></div></details>`;
}

export function mountVisuals(root) {
  for (const element of root.querySelectorAll("[data-ev]")) {
    if (element.dataset.evMounted) continue;
    element.dataset.evMounted = "true";
    const demo = demos[Number(element.dataset.ev) - 1];
    const content = element.querySelector("[data-ev-content]");
    const status = element.querySelector("[data-ev-status]");
    const buttons = [...element.querySelectorAll("[data-ev-option]")];
    const selection = element.querySelector("[data-ev-select]");
    const show = (index, announce) => {
      content.innerHTML = demo.render(index);
      buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
      if (announce) status.textContent = demo.options[index];
    };
    const prepare = () => {
      if (element.open && !content.firstElementChild) show(0, false);
    };
    element.addEventListener("toggle", prepare);
    buttons.forEach((button, index) => button.addEventListener("click", () => show(index, true)));
    selection?.addEventListener("change", () => show(Number(selection.value), true));
    prepare();
  }
}
