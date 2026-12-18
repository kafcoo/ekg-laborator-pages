// B4 · Poslechová místa a povodí koronárií: one card with two views on a hand-drawn
// schematic. View 1: the chest seen from the front with the five auscultation sites and,
// optionally, the anatomical projection of the valves. View 2: the heart from the front with
// the coronary arteries, a short-axis section of the ventricles that colours the territory
// of the chosen artery, and the ECG leads that look at that territory.
import { language } from "../shared/i18n.js";
import { colors } from "../shared/plot.js";

const tr = (cs, en) => language === "en" ? en : cs;
const rad = angle => angle * Math.PI / 180;

// ---------- View 1: auscultation sites ----------
// Patient faces the viewer: the patient's right side is on the viewer's left.
// Ribs meet the sternum at y = 96 + 34·(k − 1); intercostal space k lies 17 px below rib k.
const ribY = k => 96 + 34 * (k - 1);
const icsY = k => ribY(k) + 17;

const sites = () => [
  { id: "aortic", short: "A", x: 150, y: icsY(2), valve: "aortic",
    name: tr("Aortální místo", "Aortic area"),
    where: tr("2. mezižebří vpravo, parasternálně (u pravého okraje sterna).", "2nd intercostal space, right sternal border."),
    hear: tr("Nejlépe tu slyšíš 2. ozvu (uzávěr aortální chlopně). Systolický ejekční šelest aortální stenózy se odtud šíří do karotid.",
      "This is where the 2nd heart sound (aortic closure) is loudest. The systolic ejection murmur of aortic stenosis spreads from here to the carotids.") },
  { id: "pulmonary", short: "P", x: 210, y: icsY(2), valve: "pulmonary",
    name: tr("Pulmonální místo", "Pulmonary area"),
    where: tr("2. mezižebří vlevo, parasternálně (u levého okraje sterna).", "2nd intercostal space, left sternal border."),
    hear: tr("Tady se nejlépe pozná fyziologické rozštěpení 2. ozvy při nádechu: aortální složka A2 a pulmonální P2 se od sebe vzdálí.",
      "The physiological splitting of the 2nd heart sound on inspiration is best heard here: the aortic component A2 and the pulmonary component P2 move apart.") },
  { id: "erb", short: "E", x: 210, y: icsY(3), valve: null,
    name: tr("Erbův bod", "Erb's point"),
    where: tr("3. mezižebří vlevo, parasternálně.", "3rd intercostal space, left sternal border."),
    hear: tr("Nepatří jedné chlopni. Obě ozvy jsou tu slyšet zhruba stejně hlasitě a často tu nejlépe zachytíš tichý diastolický šelest aortální insuficience.",
      "It does not belong to a single valve. Both heart sounds are about equally loud here, and the soft diastolic murmur of aortic regurgitation is often heard best at this point.") },
  { id: "tricuspid", short: "T", x: 207, y: ribY(5), valve: "tricuspid",
    name: tr("Trikuspidální místo", "Tricuspid area"),
    where: tr("Dolní levý okraj sterna, 4.–5. mezižebří.", "Lower left sternal border, 4th–5th intercostal space."),
    hear: tr("Šelest trikuspidální regurgitace tu při nádechu zesílí, protože se do pravého srdce vrací víc krve. Pravá komora leží hned za dolní částí sterna.",
      "The murmur of tricuspid regurgitation gets louder here on inspiration because more blood returns to the right heart. The right ventricle lies just behind the lower sternum.") },
  { id: "mitral", short: "M", x: 258, y: icsY(5) + 10, valve: "mitral",
    name: tr("Mitrální místo (hrot)", "Mitral area (apex)"),
    where: tr("Hrot srdce: 5. mezižebří vlevo v medioklavikulární čáře.", "The apex: 5th intercostal space on the left midclavicular line."),
    hear: tr("Nejhlasitější je tu 1. ozva (uzávěr AV chlopní). Šelest mitrální regurgitace se šíří do axily. Tichý diastolický šelest mitrální stenózy slyšíš zvonem fonendoskopu v poloze na levém boku.",
      "The 1st heart sound (closure of the AV valves) is loudest here. The murmur of mitral regurgitation spreads to the axilla. The soft diastolic murmur of mitral stenosis is heard with the bell of the stethoscope with the patient lying on the left side.") },
];

// Anatomical projection of the valves onto the front chest wall (behind the sternum and
// the left costal cartilages, roughly on a line from the left 3rd cartilage to the right 6th).
const valves = () => ({
  pulmonary: { x: 196, y: ribY(3), label: "P", text: tr("za levou 3. žeberní chrupavkou u sterna", "behind the left 3rd costal cartilage at the sternum") },
  aortic: { x: 185, y: icsY(3), label: "A", text: tr("za levou polovinou sterna ve výši 3. mezižebří", "behind the left half of the sternum at the level of the 3rd intercostal space") },
  mitral: { x: 199, y: ribY(4), label: "M", text: tr("za levou 4. žeberní chrupavkou", "behind the left 4th costal cartilage") },
  tricuspid: { x: 178, y: icsY(4), label: "T", text: tr("za sternem ve výši 4. mezižebří", "behind the sternum at the level of the 4th intercostal space") },
});

function chestSvg() {
  const rib = k => {
    const y = ribY(k), drop = 34 + k * 2;
    return `<path d="M162 ${y} Q100 ${y + 5} ${66 + k * 2} ${y + drop}"/><path d="M198 ${y} Q260 ${y + 5} ${294 - k * 2} ${y + drop}"/>`;
  };
  const icsLabels = [2, 3, 4, 5].map(k => `<text x="114" y="${icsY(k) + 13}" text-anchor="middle" class="chest-ics">${k}.</text>`).join("");
  const v = valves();
  const valveLabel = { pulmonary: [-11, -3], aortic: [-11, 4], mitral: [4, 15], tricuspid: [-11, 4] };
  const valveDots = Object.entries(v).map(([id, { x, y, label }]) =>
    `<g class="chest-valve" data-valve="${id}"><circle cx="${x}" cy="${y}" r="5.5"/><text x="${x + valveLabel[id][0]}" y="${y + valveLabel[id][1]}" text-anchor="middle">${label}</text></g>`).join("");
  const markers = sites().map(({ id, short, x, y, name }) =>
    `<g class="anatomy-marker chest-site" data-site="${id}" role="button" tabindex="0" aria-pressed="false" aria-label="${name}" transform="translate(${x} ${y})">
      <title>${name}</title><circle class="marker-hit" r="17"/><circle class="marker-ring" r="9.5"/><text class="chest-site-letter" y="4.5" text-anchor="middle">${short}</text></g>`).join("");
  return `<svg class="chest-map" id="cm-chest" viewBox="0 0 360 380" role="group" aria-label="${tr("Hrudník zepředu s poslechovými místy", "Front view of the chest with auscultation sites")}">
    <path class="chest-torso" d="M40 370C28 260 34 140 70 62C112 48 140 44 154 30L206 30C220 44 248 48 290 62C326 140 332 260 320 370Z"/>
    <path class="chest-heart" d="M160 146C138 178 139 236 151 262C192 274 232 272 262 263C263 222 242 176 214 143C196 134 176 137 160 146Z"/>
    <g class="chest-ribs">${[1, 2, 3, 4, 5, 6].map(rib).join("")}</g>
    <path class="chest-clavicle" d="M164 80Q120 66 72 74M196 80Q240 66 288 74"/>
    <path class="chest-sternum" d="M162 82L198 82L198 272L180 296L162 272Z"/>
    <line class="chest-angle" x1="162" y1="${ribY(2)}" x2="198" y2="${ribY(2)}"/>
    <line class="chest-mcl" x1="258" y1="70" x2="258" y2="330"/><line class="chest-mcl" x1="102" y1="70" x2="102" y2="330"/>
    <text x="258" y="345" text-anchor="middle" class="chest-ics">${tr("MKL", "MCL")}</text>
    <text x="16" y="24" class="chest-side">${tr("pravá strana pacienta", "patient's right")}</text>
    <text x="344" y="24" text-anchor="end" class="chest-side">${tr("levá", "left")}</text>
    ${icsLabels}
    <line id="cm-link" class="chest-link" x1="0" y1="0" x2="0" y2="0" style="display:none"/>
    <g id="cm-valves">${valveDots}</g>
    ${markers}
  </svg>`;
}

// ---------- View 2: coronary territories ----------
const arteries = () => [
  { id: "lad", short: tr("RIA", "LAD"), color: colors.accent,
    name: tr("Ramus interventricularis anterior (RIA)", "Left anterior descending artery (LAD)"),
    other: tr("anglicky LAD, větev levé věnčité tepny", "Czech: RIA, a branch of the left coronary artery") },
  { id: "lcx", short: tr("RC", "LCx"), color: colors.blue,
    name: tr("Ramus circumflexus (RC)", "Left circumflex artery (LCx)"),
    other: tr("anglicky LCx, větev levé věnčité tepny", "Czech: RC, a branch of the left coronary artery") },
  { id: "rca", short: tr("ACD", "RCA"), color: colors.gold,
    name: tr("Arteria coronaria dextra (ACD)", "Right coronary artery (RCA)"),
    other: tr("anglicky RCA, pravá věnčitá tepna", "Czech: ACD, arteria coronaria dextra") },
  { id: "lm", short: tr("kmen ACS", "LM"), color: colors.alternate,
    name: tr("Kmen levé věnčité tepny (ACS)", "Left main coronary artery (LM)"),
    other: tr("anglicky left main, dělí se na RIA a RC", "Czech: kmen ACS, it divides into the LAD and LCx") },
];

// Short-axis section seen from the apex: anterior wall on top, septum and right ventricle
// on the left, lateral wall on the right, inferior wall at the bottom (SVG angles, 0° = right).
const segments = () => ({
  anterior: { from: 230, to: 320, label: tr("přední", "anterior") },
  lateral: { from: 320, to: 410, label: tr("boční", "lateral") },
  inferior: { from: 50, to: 130, label: tr("spodní", "inferior") },
  inferoseptal: { from: 130, to: 163, label: "" },
  anteroseptal: { from: 163, to: 230, label: tr("septum", "septum") },
});

// Which artery supplies which segment for right- and left-dominant circulation.
function owner(segment, dominance) {
  if (segment === "anterior" || segment === "anteroseptal" || segment === "apex") return "lad";
  if (segment === "lateral") return "lcx";
  if (segment === "rv") return "rca";
  return dominance === "right" ? "rca" : "lcx";
}
const supplies = (artery, segment, dominance) => {
  const who = owner(segment, dominance);
  return artery === "lm" ? who === "lad" || who === "lcx" : who === artery;
};

const leadNames = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"];
function leadsFor(artery, dominance) {
  const inferior = ["II", "III", "aVF"], lateral = ["I", "aVL", "V5", "V6"], anterior = ["V1", "V2", "V3", "V4"];
  if (artery === "lad") return anterior;
  if (artery === "lcx") return dominance === "left" ? [...lateral, ...inferior] : lateral;
  if (artery === "rca") return dominance === "right" ? inferior : [];
  return dominance === "left" ? [...anterior, ...lateral, ...inferior, "aVR"] : [...anterior, ...lateral, "aVR"];
}

function describeArtery(artery, dominance) {
  const right = dominance === "right";
  return {
    lad: {
      wall: tr("přední stěna levé komory, přední 2/3 mezikomorového septa a hrot", "the anterior wall of the left ventricle, the anterior two thirds of the septum and the apex"),
      extra: tr("Septální větve zásobují i většinu Tawarových ramének, proto přední infarkt může skončit blokádou raménka. Diagonální větve přispívají k vyšší boční stěně (I, aVL).",
        "Its septal branches also supply most of the bundle branches, so an anterior infarction can end in a bundle branch block. The diagonal branches contribute to the high lateral wall (I, aVL)."),
    },
    lcx: {
      wall: right ? tr("boční (laterální) stěna levé komory", "the lateral wall of the left ventricle")
        : tr("boční stěna a při levotypovém zásobení i spodní stěna a zadní 1/3 septa", "the lateral wall and, in left dominance, also the inferior wall and the posterior third of the septum"),
      extra: right ? tr("SA uzel zásobuje asi u 40 % lidí. Boční stěnu vidí svody I, aVL, V5 a V6.", "It supplies the SA node in about 40 % of people. The lateral wall is seen by leads I, aVL, V5 and V6.")
        : tr("Při levotypovém zásobení dává i ramus interventricularis posterior a AV uzel, takže infarkt RC se projeví i ve spodních svodech II, III, aVF.",
          "In left dominance it also gives off the posterior descending artery and supplies the AV node, so an LCx infarction also shows in the inferior leads II, III, aVF."),
    },
    rca: {
      wall: right ? tr("pravá komora, spodní stěna levé komory a zadní 1/3 septa", "the right ventricle, the inferior wall of the left ventricle and the posterior third of the septum")
        : tr("hlavně pravá komora (při levotypovém zásobení je ACD malá)", "mainly the right ventricle (in left dominance the RCA is small)"),
      extra: right ? tr("SA uzel zásobuje asi u 60 % lidí a při pravotypovém zásobení i AV uzel. Proto infarkt spodní stěny často provází bradykardie nebo AV blokáda. Pravou komoru ukážou pravostranné svody V3R–V4R.",
        "It supplies the SA node in about 60 % of people and, in right dominance, the AV node too. That is why an inferior infarction is often accompanied by bradycardia or AV block. The right ventricle is shown by the right-sided leads V3R–V4R.")
        : tr("Pravou komoru ukážou pravostranné svody V3R–V4R. Spodní stěnu a AV uzel tu zásobuje RC.", "The right ventricle is shown by the right-sided leads V3R–V4R. Here the inferior wall and the AV node are supplied by the LCx."),
    },
    lm: {
      wall: tr("celé povodí RIA i RC, tedy většina levé komory", "the whole territory of the LAD and LCx, i.e. most of the left ventricle"),
      extra: tr("Uzávěr kmene je život ohrožující. Na EKG bývají rozsáhlé deprese ST v mnoha svodech s elevací ST v aVR.",
        "Occlusion of the left main is life-threatening. The ECG usually shows widespread ST depression in many leads with ST elevation in aVR."),
    },
  }[artery];
}

function heartSvg() {
  const paths = {
    lm: "M152 104L184 112",
    lad: "M184 112C194 150 206 212 230 280M199 172L244 186M210 214L248 230",
    lcx: "M184 112C220 106 256 118 268 152",
    lcxBack: "M268 152C276 178 272 200 262 216",
    rca: "M146 108C112 110 86 130 74 170C66 204 86 238 118 258",
    rcaBack: "M118 258C144 272 172 278 196 274",
  };
  const artery = (id, d, dashed = false) => `<path class="cor-artery${dashed ? " cor-back" : ""}" data-artery="${id}" d="${d}"/>`;
  const hit = (id, d) => `<path class="cor-hit" data-artery="${id}" d="${d}"/>`;
  const labels = [["lm", 148, 88, "end"], ["lad", 236, 270, "start"], ["lcx", 276, 112, "start"], ["rca", 60, 182, "end"]];
  const a = Object.fromEntries(arteries().map(item => [item.id, item]));
  return `<svg class="cor-heart" id="cm-heart" viewBox="0 0 320 300" role="group" aria-label="${tr("Srdce zepředu s věnčitými tepnami", "Front view of the heart with the coronary arteries")}">
    <path class="cor-muscle" d="M96 98C62 112 50 170 70 214C96 262 170 292 230 282C272 256 284 190 262 128C248 96 214 86 186 92C160 84 120 88 96 98Z"/>
    <path class="cor-vessel" d="M146 104C134 48 196 26 222 60"/>
    <path class="cor-vessel" d="M170 112C176 76 204 66 236 72"/>
    <path class="cor-sulcus" d="M184 112C194 150 206 212 230 280"/>
    <text x="118" y="210" class="cor-chamber">${tr("PK", "RV")}</text><text x="238" y="200" class="cor-chamber">${tr("LK", "LV")}</text>
    <text x="212" y="38" class="cor-chamber">${tr("aorta", "aorta")}</text>
    ${artery("rca", paths.rcaBack, true)}${artery("lcx", paths.lcxBack, true)}
    ${artery("rca", paths.rca)}${artery("lcx", paths.lcx)}${artery("lad", paths.lad)}${artery("lm", paths.lm)}
    ${hit("rca", paths.rca + paths.rcaBack)}${hit("lcx", paths.lcx + paths.lcxBack)}${hit("lad", paths.lad)}${hit("lm", paths.lm)}
    ${labels.map(([id, x, y, anchor]) => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="cor-label" data-artery-label="${id}" fill="${a[id].color}">${a[id].short}</text>`).join("")}
  </svg>`;
}

function sector(cx, cy, r1, r2, from, to) {
  const p = (r, angle) => `${(cx + r * Math.cos(rad(angle))).toFixed(1)} ${(cy + r * Math.sin(rad(angle))).toFixed(1)}`;
  const large = to - from > 180 ? 1 : 0;
  return `M${p(r2, from)}A${r2} ${r2} 0 ${large} 1 ${p(r2, to)}L${p(r1, to)}A${r1} ${r1} 0 ${large} 0 ${p(r1, from)}Z`;
}

function sectionSvg() {
  const cx = 130, cy = 100, r1 = 38, r2 = 64;
  const seg = segments();
  const point = angle => [cx + r2 * Math.cos(rad(angle)), cy + r2 * Math.sin(rad(angle))].map(v => v.toFixed(1));
  const [tx, ty] = point(230), [bx, by] = point(130);
  const labelAt = (angle, r) => [cx + r * Math.cos(rad(angle)), cy + r * Math.sin(rad(angle)) + 5].map(v => v.toFixed(1));
  const labels = Object.entries(seg).filter(([, s]) => s.label && s.label !== seg.anteroseptal.label).map(([id, s]) => {
    if (id === "lateral") return `<text x="${cx + r2 + 6}" y="${cy + 5}" text-anchor="start">${s.label}</text>`;
    const [x, y] = labelAt((s.from + s.to) / 2, 80);
    return `<text x="${x}" y="${y}" text-anchor="middle">${s.label}</text>`;
  }).join("");
  return `<svg class="cor-section" id="cm-section" viewBox="0 0 250 210" role="img" aria-label="${tr("Řez komorami v krátké ose s vybarveným povodím", "Short-axis section of the ventricles with the supplied territory coloured")}">
    <path class="cor-seg" data-seg="rv" d="M${tx} ${ty}C30 44 30 156 ${bx} ${by}A${r2} ${r2} 0 0 1 ${tx} ${ty}Z"/>
    ${Object.entries(seg).map(([id, s]) => `<path class="cor-seg" data-seg="${id}" d="${sector(cx, cy, r1, r2, s.from, s.to)}"/>`).join("")}
    <circle class="cor-cavity" cx="${cx}" cy="${cy}" r="${r1}"/>
    <text x="${cx}" y="${cy + 5}" text-anchor="middle">${tr("LK", "LV")}</text>
    <text x="55" y="105" text-anchor="middle" class="cor-in">${tr("PK", "RV")}</text>
    <text transform="translate(79 ${cy}) rotate(-90)" y="4" text-anchor="middle" class="cor-small cor-in">${tr("septum", "septum")}</text>
    ${labels}
  </svg>`;
}

export function mountChestMap(root) {
  root.innerHTML = `<section class="card chest-lab" aria-labelledby="cm-title">
    <div class="card-head"><h2 id="cm-title">${tr("Poslech a věnčité tepny", "Auscultation and coronary arteries")}</h2><span class="tag">${tr("Schéma", "Schematic")}</span></div>
    <p class="muted">${tr("Dva pohledy na srdce zvenku. Klikni na místo na hrudníku nebo na tepnu a přečti si popis.", "Two views of the heart from the outside. Click a site on the chest or an artery and read the description.")}</p>
    <div class="controls" role="group" aria-label="${tr("Pohled", "View")}">
      <button type="button" id="cm-view-chest" aria-pressed="true">${tr("Poslechová místa", "Auscultation sites")}</button>
      <button type="button" id="cm-view-cor" aria-pressed="false">${tr("Povodí koronárií", "Coronary territories")}</button>
    </div>
    <div id="cm-chest-view">
      <div class="anatomy-layout">
        <div class="chest-stage">${chestSvg()}</div>
        <div class="stack">
          <div class="controls chest-buttons" role="group" aria-label="${tr("Poslechová místa", "Auscultation sites")}">
            ${sites().map(({ id, short, name }) => `<button type="button" data-site-button="${id}" aria-pressed="false" title="${name}">${short}</button>`).join("")}
          </div>
          <label><input type="checkbox" id="cm-anatomic" checked> ${tr("Ukázat anatomickou polohu chlopní", "Show where the valves really lie")}</label>
          <div id="cm-site-details" class="anatomy-details" aria-live="polite"></div>
        </div>
      </div>
      <p class="source">${tr("Pořadí od aortálního místa: A, P, E, T, M. Žebra počítej od Ludvíkova úhlu (spojení rukojeti a těla sterna), kde se upíná 2. žebro; pod ním je 2. mezižebří. Poslechová místa podle WikiSkript a Bates' Guide to Physical Examination; projekce chlopní podle Grayovy anatomie. Schéma je zjednodušené.",
        "Order from the aortic area: A, P, E, T, M. Count the ribs from the sternal angle (angle of Louis), where the 2nd rib attaches; the 2nd intercostal space lies below it. Auscultation sites after WikiSkripta and Bates' Guide to Physical Examination; valve projections after Gray's Anatomy. The schematic is simplified.")}</p>
    </div>
    <div id="cm-cor-view" hidden>
      <div class="controls">
        <div class="controls chest-buttons" role="group" aria-label="${tr("Tepny", "Arteries")}">
          ${arteries().map(({ id, short, name }) => `<button type="button" data-artery-button="${id}" aria-pressed="false" title="${name}">${short}</button>`).join("")}
        </div>
        <label for="cm-dominance">${tr("Zásobení", "Dominance")} <select id="cm-dominance">
          <option value="right">${tr("pravotypové (asi 70–80 % lidí)", "right-dominant (about 70–80 % of people)")}</option>
          <option value="left">${tr("levotypové (asi 10 % lidí)", "left-dominant (about 10 % of people)")}</option>
        </select></label>
      </div>
      <div class="grid cor-grid">
        <div class="chest-stage">${heartSvg()}<p class="cor-note">${tr("Plná čára: přední plocha srdce. Čárkovaně: tepna pokračuje na zadní a spodní plochu.", "Solid line: front surface of the heart. Dashed: the artery continues onto the back and inferior surface.")}</p></div>
        <div class="stack">
          <div class="chest-stage">${sectionSvg()}<p class="cor-note">${tr("Krátká osa, pohled od hrotu. Hrot v řezu není, zásobuje ho RIA.", "Short axis, viewed from the apex. The apex is not in the section; it is supplied by the LAD.")}</p></div>
          <div><h3>${tr("Svody, které tuto oblast vidí", "Leads that look at this area")}</h3>
          <div class="cor-leads" id="cm-leads">${leadNames.map(name => `<span data-lead="${name}">${name}</span>`).join("")}</div></div>
        </div>
      </div>
      <div id="cm-cor-details" class="anatomy-details" aria-live="polite"></div>
      <p class="source">${tr("Zásobení se mezi lidmi liší. O pravo- nebo levotypovém zásobení rozhoduje, která tepna dává ramus interventricularis posterior; asi u 10–20 % lidí je vyvážené. Svody podle infarktových lokalizací: spodní II, III, aVF; přední V1–V4; boční I, aVL, V5–V6. Schéma je zjednodušené, výuková pomůcka.",
        "Coronary supply varies between people. Dominance is decided by which artery gives off the posterior descending artery; about 10–20 % of people are codominant. Leads follow the usual infarct locations: inferior II, III, aVF; anterior V1–V4; lateral I, aVL, V5–V6. The schematic is simplified, a teaching aid.")}</p>
    </div>
  </section>`;

  const $ = id => root.querySelector("#" + id);
  const siteList = sites(), valveMap = valves(), arteryList = arteries();
  let site = "", artery = "lad";

  const chooseSite = id => {
    site = id;
    const item = siteList.find(s => s.id === id);
    root.querySelectorAll("[data-site]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.site === id)));
    root.querySelectorAll("[data-site-button]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.siteButton === id)));
    root.querySelectorAll("[data-valve]").forEach(el => el.classList.toggle("is-active", el.dataset.valve === item?.valve));
    const link = $("cm-link"), valve = item?.valve && valveMap[item.valve];
    link.style.display = valve && $("cm-anatomic").checked ? "" : "none";
    if (valve) {
      link.setAttribute("x1", item.x); link.setAttribute("y1", item.y);
      link.setAttribute("x2", valve.x); link.setAttribute("y2", valve.y);
    }
    $("cm-site-details").innerHTML = !item
      ? `<h3>${tr("Kde poslouchat chlopně", "Where to listen to the valves")}</h3>
        <p>${tr("Vyber jedno z pěti míst (A, P, E, T, M). Šedá kolečka ukazují, kde chlopně opravdu leží: všechny čtyři jsou natěsnané za sternem a levými žeberními chrupavkami.",
          "Choose one of the five sites (A, P, E, T, M). The grey circles show where the valves really lie: all four are packed behind the sternum and the left costal cartilages.")}</p>
        <p>${tr("<b>Místo poslechu není nad chlopní.</b> Zvuk se nejlépe nese po proudu krve a tam, kde příslušný oddíl srdce nebo céva leží nejblíž hrudní stěně.",
          "<b>The auscultation site is not over the valve.</b> Sound carries best downstream of the valve and where the corresponding chamber or vessel lies closest to the chest wall.")}</p>`
      : `<h3>${item.name}</h3><p><b>${item.where}</b></p><p>${item.hear}</p>
        ${valve ? `<p class="muted">${tr("Anatomicky leží chlopeň", "Anatomically the valve lies")} ${valve.text}. ${{
          aortic: tr("Zvuk se nese vzestupnou aortou doprava nahoru.", "Sound travels up and to the right along the ascending aorta."),
          pulmonary: tr("Zvuk se nese plicním kmenem doleva nahoru.", "Sound travels up and to the left along the pulmonary trunk."),
          tricuspid: tr("Pravá komora tu přiléhá k hrudní stěně.", "Here the right ventricle lies against the chest wall."),
          mitral: tr("Zvuk se nese levou komorou k hrotu.", "Sound travels through the left ventricle to the apex."),
        }[item.valve]}</p>` : ""}`;
  };

  const chooseArtery = id => {
    artery = id;
    const dominance = $("cm-dominance").value;
    const item = arteryList.find(a => a.id === id);
    root.querySelectorAll("[data-artery-button]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.arteryButton === id)));
    root.querySelectorAll(".cor-artery").forEach(el => {
      const own = arteryList.find(a => a.id === el.dataset.artery);
      const on = el.dataset.artery === id || (id === "lm" && el.dataset.artery !== "rca");
      el.style.stroke = own.color;
      el.classList.toggle("is-active", on);
    });
    root.querySelectorAll(".cor-seg").forEach(el => {
      const on = supplies(id, el.dataset.seg, dominance);
      el.classList.toggle("is-active", on);
      el.style.fill = on ? item.color : "";
    });
    const leads = leadsFor(id, dominance);
    root.querySelectorAll("[data-lead]").forEach(el => el.classList.toggle("is-active", leads.includes(el.dataset.lead)));
    const text = describeArtery(id, dominance);
    $("cm-cor-details").innerHTML = `<h3>${item.name}</h3><p class="anatomy-latin">${item.other}</p>
      <p><b>${tr("Zásobuje", "Supplies")}:</b> ${text.wall}.</p><p>${text.extra}</p>
      <p class="muted">${leads.length ? tr("Infarkt v tomto povodí se ukáže ve svodech", "An infarction in this territory shows in leads") + " " + leads.join(", ") + "."
        : tr("Žádný ze 12 standardních svodů tuto oblast nevidí přímo.", "None of the 12 standard leads looks at this area directly.")}</p>`;
  };

  const showView = cor => {
    $("cm-view-chest").setAttribute("aria-pressed", String(!cor));
    $("cm-view-cor").setAttribute("aria-pressed", String(cor));
    $("cm-chest-view").hidden = cor;
    $("cm-cor-view").hidden = !cor;
  };

  $("cm-view-chest").onclick = () => showView(false);
  $("cm-view-cor").onclick = () => showView(true);
  $("cm-anatomic").onchange = () => {
    $("cm-valves").style.display = $("cm-anatomic").checked ? "" : "none";
    chooseSite(site);
  };
  root.querySelectorAll("[data-site-button]").forEach(el => { el.onclick = () => chooseSite(el.dataset.siteButton); });
  root.querySelectorAll("[data-artery-button]").forEach(el => { el.onclick = () => chooseArtery(el.dataset.arteryButton); });
  $("cm-dominance").onchange = () => chooseArtery(artery);
  $("cm-chest").addEventListener("click", event => {
    const hit = event.target.closest("[data-site]");
    if (hit) chooseSite(hit.dataset.site);
  });
  $("cm-chest").addEventListener("keydown", event => {
    const hit = event.target.closest("[data-site]");
    if (hit && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); chooseSite(hit.dataset.site); }
  });
  $("cm-heart").addEventListener("click", event => {
    const hit = event.target.closest("[data-artery]");
    if (hit) chooseArtery(hit.dataset.artery);
  });
  chooseSite("");
  chooseArtery("lad");
}
