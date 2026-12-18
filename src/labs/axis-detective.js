// B2 · Detektiv osy: a random frontal-plane axis, the student sees only the QRS in
// leads I and aVF (optionally II), picks the quadrant and estimates the angle.
// The QRS model is the same teaching loop as the hexaxial card on the leads page.
import { language } from "../shared/i18n.js";
import { canvas, colors, fmt, plot } from "../shared/plot.js";

const tr = (cs, en) => language === "en" ? en : cs;
const directions = { I: 0, II: 60, aVF: 90 };
const rad = angle => angle * Math.PI / 180;
const loop = Array.from({ length: 97 }, (_, i) => {
  const angle = i / 96 * 2 * Math.PI;
  return [(.5 - .5 * Math.cos(angle)) * 100, Math.sin(angle) * 22 * (.5 - .5 * Math.cos(angle))];
});

// Same limits as the hexaxial card on the leads page.
const quadrants = () => [
  { name: tr("Normální osa (−30° až +90°)", "Normal axis (−30° to +90°)"), from: -30, to: 90, pick: [-25, 85] },
  { name: tr("Levá odchylka (−30° až −90°)", "Left axis deviation (−30° to −90°)"), from: -90, to: -30, pick: [-85, -35] },
  { name: tr("Pravá odchylka (+90° až +180°)", "Right axis deviation (+90° to +180°)"), from: 90, to: 180, pick: [95, 175] },
  { name: tr("Extrémní osa (−90° až −180°)", "Extreme axis (−90° to −180°)"), from: -180, to: -90, pick: [-175, -95] },
];
const quadrantOf = angle => angle >= -30 && angle <= 90 ? 0 : angle >= -90 && angle < -30 ? 1 : angle > 90 ? 2 : 3;
const difference = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const degrees = value => (value > 0 ? "+" : value < 0 ? "−" : "") + fmt(Math.abs(value), 0) + "°";

export function qrsInLead(theta, lead) {
  const c = Math.cos(rad(theta)), s = Math.sin(rad(theta));
  const a = rad(directions[lead]);
  const curve = loop.map(([x, y]) => ((c * x - s * y) * Math.cos(a) + (s * x + c * y) * Math.sin(a)) / 100);
  return [...Array(30).fill(0), ...curve, ...Array(30).fill(0)];
}

function hexaxial(theta, guess) {
  const point = (angle, r) => [150 + Math.cos(rad(angle)) * r, 130 + Math.sin(rad(angle)) * r].map(v => +v.toFixed(1));
  const axis = (angle, label) => {
    const [x1, y1] = point(angle + 180, 100), [x2, y2] = point(angle, 100), [tx, ty] = point(angle, 116);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--map-stroke)"/><text x="${tx}" y="${ty + 4}" text-anchor="middle">${label}</text>`;
  };
  const [gx, gy] = point(guess, 92), [ax, ay] = point(theta, 92);
  return `<svg class="map axis-detective-map" viewBox="0 0 300 260" role="img" aria-label="${tr("Skutečná osa a tvůj odhad v šestiosém systému", "True axis and your estimate on the hexaxial reference")}">
    <circle cx="150" cy="130" r="100" fill="var(--plot)" stroke="var(--map-stroke)"/>
    ${axis(0, "I 0°")}${axis(90, "aVF +90°")}${axis(60, "II")}
    <path d="M150 130 L${gx} ${gy}" stroke="${colors.blue}" stroke-width="3" stroke-dasharray="6 4" fill="none"/>
    <path d="M150 130 L${ax} ${ay}" stroke="${colors.accent}" stroke-width="3" fill="none"/>
    <circle cx="${ax}" cy="${ay}" r="4" fill="${colors.accent}"/></svg>`;
}

export function mountAxisDetective(root) {
  root.innerHTML = `<section class="card detective" aria-labelledby="axd-title">
    <div class="card-head"><h2 id="axd-title">${tr("Detektiv osy", "Axis detective")}</h2><span class="tag">${tr("Procvičení", "Practice")}</span></div>
    <p class="muted">${tr("Stejně jako při odhadu osy ze záznamu z Biopacu: vidíš jen QRS ve svodech I a aVF. Nejdřív urči kvadrant, pak úhel. Kvadrant je za 1 bod, úhel do ±15° za 2 body, do ±30° za 1 bod.",
      "Just like estimating the axis from a Biopac recording: you only see the QRS in leads I and aVF. First choose the quadrant, then the angle. The quadrant scores 1 point, an angle within ±15° 2 points, within ±30° 1 point.")}</p>
    <div class="controls"><button type="button" id="axd-new" class="primary">${tr("Nový stah", "New beat")}</button>
      <label><input type="checkbox" id="axd-lead2"> ${tr("Ukázat i svod II", "Also show lead II")}</label>
      <output id="axd-score" aria-live="polite"></output></div>
    <div class="grid axis-detective-leads" id="axd-leads"></div>
    <fieldset id="axd-quadrant"><legend>1. ${tr("Ve kterém kvadrantu osa leží?", "Which quadrant is the axis in?")}</legend>
      ${quadrants().map((q, i) => `<label><input type="radio" name="axd-q" value="${i}"> ${q.name}</label>`).join("")}</fieldset>
    <label for="axd-angle"><b>2. ${tr("Odhad úhlu", "Angle estimate")}</b> <output id="axd-angle-value"></output></label>
    <input type="range" id="axd-angle" min="-180" max="180" step="5" value="0">
    <div class="controls"><button type="button" id="axd-check" disabled>${tr("Vyhodnotit odhad", "Check the estimate")}</button></div>
    <div id="axd-result" hidden aria-live="polite"></div>
    <p class="source">${tr("Výukový model: smyčka QRS se promítá do kladného směru svodu (I 0°, II +60°, aVF +90°). Čistá výchylka QRS ve svodu je úměrná kosinu úhlu mezi osou a svodem. Biopac, cvičení Elektrická osa · Lead systems, sn. 30–46.",
      "Teaching model: the QRS loop is projected onto the positive direction of the lead (I 0°, II +60°, aVF +90°). The net QRS deflection in a lead is proportional to the cosine of the angle between axis and lead. Biopac seminar on the electrical axis · Lead systems, slides 30–46.")}</p>
  </section>`;
  const $ = id => root.querySelector("#" + id);
  let theta = 60, done = false, points = 0, max = 0, rounds = 0;
  const leads = () => $("axd-lead2").checked ? ["I", "II", "aVF"] : ["I", "aVF"];
  const draw = () => {
    $("axd-leads").innerHTML = leads().map(lead =>
      `<div><h3>${tr("Svod", "Lead")} ${lead}</h3>${canvas("axd-" + lead, tr("QRS ve svodu", "QRS in lead") + " " + lead, "short")}</div>`).join("");
    leads().forEach(lead => plot($("axd-" + lead), {
      series: [{ values: qrsInLead(theta, lead), step: .001 }], x: [0, .156], y: [-1.15, 1.15], paper: true,
    }));
  };
  const angleText = () => {
    const value = Number($("axd-angle").value);
    $("axd-angle-value").value = degrees(value);
  };
  const ready = () => {
    if (!done) $("axd-check").disabled = !root.querySelector("input[name=axd-q]:checked");
  };
  const score = () => {
    $("axd-score").value = max ? tr(`Skóre ${points} z ${max} · stahů ${rounds}`, `Score ${points} of ${max} · beats ${rounds}`) : "";
  };
  const next = () => {
    const q = quadrants()[Math.floor(Math.random() * 4)];
    const [lo, hi] = q.pick;
    let angle;
    do angle = lo + 5 * Math.floor(Math.random() * ((hi - lo) / 5 + 1));
    while (angle === theta);
    theta = angle;
    done = false;
    rounds++;
    root.querySelectorAll("input[name=axd-q]").forEach(input => { input.checked = false; input.disabled = false; });
    $("axd-angle").disabled = false;
    $("axd-angle").value = 0;
    angleText();
    $("axd-check").hidden = false;
    $("axd-check").disabled = true;
    $("axd-result").hidden = true;
    draw();
    score();
  };
  $("axd-check").onclick = () => {
    if (done) return;
    done = true;
    const guess = Number($("axd-angle").value);
    const chosen = Number(root.querySelector("input[name=axd-q]:checked").value);
    const right = quadrantOf(theta);
    const error = difference(guess, theta);
    const quadrantPoint = chosen === right ? 1 : 0;
    const anglePoints = error <= 15 ? 2 : error <= 30 ? 1 : 0;
    points += quadrantPoint + anglePoints;
    max += 3;
    root.querySelectorAll("input[name=axd-q]").forEach(input => { input.disabled = true; });
    $("axd-angle").disabled = true;
    $("axd-check").hidden = true;
    const net = lead => Math.cos(rad(theta - directions[lead]));
    const sign = value => Math.abs(value) < .09 ? tr("téměř nulová (bifázická)", "nearly zero (biphasic)") : value > 0 ? tr("kladná", "positive") : tr("záporná", "negative");
    const i = net("I"), f = net("aVF");
    const side = Math.abs(i) < .09 ? tr("I je skoro nulový, osa je tedy kolmá na I, blízko ±90°.", "I is nearly zero, so the axis is perpendicular to I, close to ±90°.")
      : i > 0 ? tr("Kladné I: osa míří doleva (mezi −90° a +90°).", "Positive I: the axis points to the left (between −90° and +90°).")
      : tr("Záporné I: osa míří doprava (za ±90°).", "Negative I: the axis points to the right (beyond ±90°).");
    const height = Math.abs(f) < .09 ? tr("aVF je skoro nulový, osa je kolmá na aVF, blízko 0° nebo 180°.", "aVF is nearly zero, so the axis is perpendicular to aVF, close to 0° or 180°.")
      : f > 0 ? tr("Kladné aVF: osa míří dolů (kladné úhly).", "Positive aVF: the axis points downwards (positive angles).")
      : tr("Záporné aVF: osa míří nahoru (záporné úhly).", "Negative aVF: the axis points upwards (negative angles).");
    const ratio = Math.abs(i) > Math.abs(f)
      ? tr("Výchylka v I je větší než v aVF, osa je proto blíž k ose svodu I než k aVF.", "The deflection in I is larger than in aVF, so the axis is closer to lead I than to aVF.")
      : tr("Výchylka v aVF je větší než v I, osa je proto blíž k ose svodu aVF než k I.", "The deflection in aVF is larger than in I, so the axis is closer to lead aVF than to I.");
    const deg = degrees;
    const result = $("axd-result");
    result.hidden = false;
    result.innerHTML = `<div class="grid axis-detective-result"><div>${hexaxial(theta, guess)}
      <div class="legend"><span><i style="background:${colors.accent}"></i>${tr("Skutečná osa", "True axis")} ${deg(theta)}</span><span><i style="background:${colors.blue}"></i>${tr("Tvůj odhad", "Your estimate")} ${deg(guess)}</span></div></div>
      <div class="callout ${{3: "is-right", 0: "is-wrong"}[quadrantPoint + anglePoints] ?? ""}">
      <p><b>${tr("Osa", "Axis")} ${deg(theta)} · ${quadrants()[right].name}.</b> ${tr("Odchylka odhadu", "Estimate off by")} ${fmt(error, 0)}° · ${tr("body", "points")} ${quadrantPoint + anglePoints}/3.</p>
      <p>${tr("Čistá výchylka QRS", "Net QRS deflection")}: I ${fmt(i, 2)} mV (${sign(i)}), aVF ${fmt(f, 2)} mV (${sign(f)}).</p>
      <p>${side} ${height} ${ratio}</p>
      <p>${tr(`Přesně: úhel = atan2(aVF, I) = ${deg(theta)}. Bez kalkulačky stačí kvadrant ze znamének a pak porovnat velikosti výchylek.`, `Exactly: angle = atan2(aVF, I) = ${deg(theta)}. Without a calculator, the signs give the quadrant and the sizes of the deflections refine it.`)}</p>
      <div class="controls"><button type="button" id="axd-again" class="primary">${tr("Další stah", "Next beat")}</button></div></div></div>`;
    $("axd-again").onclick = () => { next(); $("axd-leads").scrollIntoView({ block: "nearest" }); };
    score();
  };
  root.querySelector("#axd-quadrant").addEventListener("change", ready);
  $("axd-angle").oninput = angleText;
  $("axd-lead2").onchange = draw;
  $("axd-new").onclick = next;
  next();
}
