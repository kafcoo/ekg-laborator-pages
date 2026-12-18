// B1 · Detektiv původu arytmie: an unlabelled strip from the atlas, three questions
// about P, QRS width and timing, then the rhythm itself. Ground truth for the P and
// QRS questions comes from measureRhythm (the synthetic event model); the timing
// answer is set by hand for each rhythm in the pool below.
import { language } from "../shared/i18n.js";
import { canvas, colors, fmt, plot } from "../shared/plot.js";
import { atlas, measureRhythm, sample } from "./rhythms.js";

const tr = (cs, en) => language === "en" ? en : cs;

// Timing answer (index into timingOptions) for every rhythm in the pool.
// Left out on purpose: sa1 (looks like sinus on the surface), interpolated and
// endDiastolic (no clean pause answer), av2to1 and high (regular RR despite
// blocked P), mahaim (indistinguishable from WPW without more context).
const timing = {
  sinus: 0, av1: 0, sa3: 0, av3: 0, rbbb: 0, lbbb: 0, lafb: 0, lpfb: 0, wpw: 0, shortpr: 0,
  pvc: 1, bigeminy: 1, ronT: 1, pvcCouplet: 1,
  pac: 2, pacMulti: 2, junction: 2, pvcReset: 2,
  mobitz1: 3, mobitz2: 3, sa2a: 3, sa2b: 3,
};
const pool = Object.keys(timing);

const questions = () => [
  {
    q: tr("Má každý QRS před sebou svou vlastní vlnu P?", "Does every QRS have its own P wave in front of it?"),
    options: [tr("Ano", "Yes"), tr("Ne, aspoň jeden QRS vlastní P nemá", "No, at least one QRS has no P of its own")],
    why: [
      tr("Každý QRS má před sebou P ve stálém odstupu. Komory aktivuje vzruch, který přišel ze síní přes AV uzel.",
        "Every QRS has a P in front of it at a steady distance. The ventricles are activated by an impulse that came from the atria through the AV node."),
      tr("Aspoň jeden QRS nemá svou P. Vzruch vznikl pod síněmi (AV junkce, komora), nebo síně a komory nejsou propojené. P, která leží před QRS jen náhodou a s jiným odstupem, k němu nepatří.",
        "At least one QRS has no P of its own. The impulse started below the atria (AV junction, ventricle), or atria and ventricles are not linked. A P that sits before a QRS only by chance, at a different distance, does not belong to it."),
    ],
  },
  {
    q: tr("Jak široké jsou komplexy QRS?", "How wide are the QRS complexes?"),
    options: [tr("Všechny úzké (pod 120 ms)", "All narrow (under 120 ms)"), tr("Úzké i široké", "Both narrow and wide"), tr("Všechny široké (120 ms a víc)", "All wide (120 ms or more)")],
    why: [
      tr("Úzký QRS znamená, že komory aktivoval rychlý převodní systém (Hisův svazek, raménka, Purkyňova vlákna). Vzruch přišel shora.",
        "A narrow QRS means the fast conduction system (His bundle, bundle branches, Purkinje fibres) activated the ventricles. The impulse came from above."),
      tr("Běžné stahy jdou převodním systémem a jsou úzké. Široký stah se šíří pomalu svalovinou, typicky protože vznikl v komoře.",
        "Ordinary beats use the conduction system and are narrow. The wide beat spreads slowly through muscle, typically because it started in a ventricle."),
      tr("Všechny stahy se šíří komorami pomaleji než obvykle: blok raménka, preexcitace přídatnou drahou, nebo komorový (únikový) rytmus.",
        "Every beat spreads through the ventricles more slowly than usual: bundle branch block, pre-excitation through an accessory pathway, or a ventricular (escape) rhythm."),
    ],
  },
  {
    q: tr("Co se děje s časováním stahů?", "What happens to the timing of the beats?"),
    options: [
      tr("Rozestupy QRS jsou pravidelné, nic nepřichází předčasně ani nevypadává", "QRS spacing is regular, nothing comes early and nothing drops out"),
      tr("Předčasný stah, sinusový rytmus jde dál beze změny (úplná kompenzační pauza)", "An early beat, the sinus rhythm carries on unchanged (full compensatory pause)"),
      tr("Předčasný stah, další sinusový stah přijde dřív, než by šel původní rytmus (neúplná pauza)", "An early beat, the next sinus beat comes sooner than the original rhythm would (incomplete pause)"),
      tr("Nic nepřijde předčasně, ale očekávaný stah vypadne a vznikne pauza", "Nothing comes early, but an expected beat drops out and leaves a pause"),
    ],
    why: [
      tr("Pravidelné RR. Původ i převod se nemění skokem, odchylka je spíš v tvaru vln, v délce PQ nebo v tom, odkud rytmus vychází.",
        "Regular RR. Origin and conduction do not change abruptly; look instead at wave shape, PR length or where the rhythm comes from."),
      tr("Okolní sinusové stahy jsou od sebe přesně násobek RR. SA uzel o extrasystole nevěděl a tikal dál, typicky u komorové extrasystoly.",
        "The surrounding sinus beats are an exact multiple of RR apart. The SA node did not notice the extrasystole and kept ticking, typical of a ventricular extrasystole."),
      tr("Pauza je kratší než dvojnásobek RR. Předčasný vzruch se dostal k SA uzlu a přenastavil ho, typicky u síňové nebo junkční extrasystoly.",
        "The pause is shorter than twice the RR. The early impulse reached the SA node and reset it, typical of an atrial or junctional extrasystole."),
      tr("Bez předčasného stahu chybí QRS: buď se nepřevedla P (AV blok), nebo chybí celý cyklus P–QRS–T (SA blok).",
        "A QRS is missing without any early beat: either a P was not conducted (AV block) or a whole P–QRS–T cycle is missing (SA block)."),
    ],
  },
];

function truth(key) {
  const scene = atlas[key];
  const lead = scene.leads[0];
  const m = measureRhythm(scene.events, scene.duration, lead);
  const wide = m.widths.filter(width => width >= 120).length;
  return {
    answers: [m.otherQrs.length ? 1 : 0, wide === 0 ? 0 : wide === m.widths.length ? 2 : 1, timing[key]],
    widest: Math.max(...m.widths),
    narrowest: Math.min(...m.widths),
  };
}

const shuffle = items => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// Up to two distractors share the strip's answers to the first three questions,
// so the last step still needs a closer look; the rest are random.
function candidates(key) {
  const sign = truth(key).answers.join();
  const same = shuffle(pool.filter(other => other !== key && truth(other).answers.join() === sign)).slice(0, 2);
  const rest = shuffle(pool.filter(other => other !== key && !same.includes(other))).slice(0, 3 - same.length);
  return shuffle([key, ...same, ...rest]);
}

const fieldset = (name, item, n) => `<fieldset data-q="${n}">
  <legend>${n + 1}. ${item.q}</legend>
  ${item.options.map((option, j) => `<label><input type="radio" name="${name}" value="${j}"> ${option}</label>`).join("")}
  <p class="callout detective-feedback" hidden aria-live="polite"></p></fieldset>`;

export function mountRhythmDetective(root, { open } = {}) {
  root.innerHTML = `<section class="card detective" aria-labelledby="rdet-title">
    <div class="card-head"><h2 id="rdet-title">${tr("Detektiv původu arytmie", "Arrhythmia origin detective")}</h2><span class="tag">${tr("Procvičení", "Practice")}</span></div>
    <p class="muted">${tr("Dostaneš proužek bez názvu. Nejdřív odpověz na tři otázky, které vedou k původu vzruchu, a teprve potom urči rytmus. Za každou správnou odpověď je bod.",
      "You get a strip without a name. First answer three questions that lead to the origin of the impulse, and only then name the rhythm. Each correct answer scores a point.")}</p>
    <div class="controls"><button type="button" id="rdet-new" class="primary">${tr("Nový proužek", "New strip")}</button>
      <output id="rdet-score" aria-live="polite"></output></div>
    <div id="rdet-strips" class="stack"></div>
    <div id="rdet-form" class="detective-questions"></div>
    <div class="controls"><button type="button" id="rdet-check">${tr("Vyhodnotit znaky", "Check the signs")}</button></div>
    <div id="rdet-final" hidden></div>
    <div id="rdet-result" class="callout" hidden aria-live="polite"></div>
    <p class="source">${tr("Proužky jsou syntetické ukázky z atlasu (svod II, u bloků ramének V1 a V6, u fascikulárních bloků aVL a aVF). Šířka QRS a vztah P–QRS jsou odvozené z modelu, ne odečtené z obrázku.",
      "The strips are synthetic examples from the atlas (lead II; V1 and V6 for bundle branch blocks; aVL and aVF for fascicular blocks). QRS width and the P–QRS relation come from the model, not from the picture.")}</p>
  </section>`;
  const $ = id => root.querySelector("#" + id);
  let key, round = 0, points = 0, asked = 0, stage = "signs", shown = [];
  const draw = () => {
    if (!key) return;
    const scene = atlas[key];
    shown.forEach(({ id, lead }) => plot($(id), {
      series: [{ values: sample(scene.events, lead, 0, scene.duration), step: .002 }],
      x: [0, scene.duration], y: [-1.25, 1.55], paper: true,
    }));
  };
  const score = () => {
    $("rdet-score").value = asked ? tr(`Skóre ${points} z ${asked} · proužků ${round}`, `Score ${points} of ${asked} · strips ${round}`) : "";
  };
  const next = () => {
    const previous = key;
    key = shuffle(pool.filter(other => other !== previous))[0];
    round++;
    stage = "signs";
    const scene = atlas[key];
    shown = scene.leads.map((lead, i) => ({ id: "rdet-strip-" + i, lead }));
    $("rdet-strips").innerHTML = shown.map(({ id, lead }) =>
      `<div><h3>${tr("Neznámý rytmus", "Unknown rhythm")} · ${tr("svod", "lead")} ${lead}</h3>${canvas(id, tr("Neanotovaný proužek EKG", "Unlabelled ECG strip") + " · " + lead, "short")}</div>`).join("");
    $("rdet-form").innerHTML = questions().map((item, n) => fieldset("rdet-q" + n, item, n)).join("");
    $("rdet-final").hidden = $("rdet-result").hidden = true;
    $("rdet-final").innerHTML = "";
    $("rdet-check").hidden = false;
    $("rdet-check").disabled = true;
    draw();
    score();
  };
  const answer = n => Number(root.querySelector(`input[name="rdet-q${n}"]:checked`)?.value ?? NaN);
  $("rdet-form").addEventListener("change", () => {
    if (stage === "signs") $("rdet-check").disabled = [0, 1, 2].some(n => Number.isNaN(answer(n)));
  });
  $("rdet-check").onclick = () => {
    if (stage !== "signs") return;
    stage = "rhythm";
    const { answers, widest, narrowest } = truth(key);
    const items = questions();
    answers.forEach((right, n) => {
      const set = root.querySelector(`[data-q="${n}"]`);
      const chosen = answer(n);
      const ok = chosen === right;
      points += ok;
      asked++;
      set.querySelectorAll("input").forEach(input => { input.disabled = true; });
      const feedback = set.querySelector(".detective-feedback");
      const width = n === 1 ? " " + tr(`V proužku má QRS ${fmt(narrowest, 0)}–${fmt(widest, 0)} ms.`, `QRS in this strip lasts ${fmt(narrowest, 0)}–${fmt(widest, 0)} ms.`).replace(/(\d+)–\1 ms/, "$1 ms") : "";
      feedback.hidden = false;
      feedback.classList.toggle("is-right", ok);
      feedback.classList.toggle("is-wrong", !ok);
      feedback.innerHTML = `<b>${ok ? tr("Správně.", "Correct.") : tr("Správně je:", "The answer is:") + " " + items[n].options[right] + "."}</b> ${items[n].why[right]}${width}`;
    });
    $("rdet-check").hidden = true;
    const choices = candidates(key);
    $("rdet-final").innerHTML = `<fieldset class="detective-questions" data-correct="${choices.indexOf(key)}">
      <legend>4. ${tr("Který rytmus to je?", "Which rhythm is it?")}</legend>
      ${choices.map((choice, j) => `<label><input type="radio" name="rdet-rhythm" value="${j}"> ${atlas[choice].name}</label>`).join("")}</fieldset>`;
    $("rdet-final").hidden = false;
    score();
  };
  $("rdet-final").addEventListener("change", event => {
    if (stage !== "rhythm" || !event.target.matches("input")) return;
    stage = "done";
    const set = $("rdet-final").querySelector("fieldset");
    const ok = event.target.value === set.dataset.correct;
    points += ok;
    asked++;
    set.querySelectorAll("input").forEach(input => { input.disabled = true; });
    const scene = atlas[key];
    const result = $("rdet-result");
    result.hidden = false;
    result.classList.toggle("is-right", ok);
    result.classList.toggle("is-wrong", !ok);
    result.innerHTML = `<p><b>${ok ? tr("Správně:", "Correct:") : tr("Byl to tento rytmus:", "It was this rhythm:")} ${scene.name}.</b></p>
      <p>${scene.change}</p><p>${scene.why}</p>
      <div class="controls">${open ? `<button type="button" id="rdet-open">${tr("Prohlédnout v atlasu", "Inspect in the atlas")}</button>` : ""}
      <button type="button" id="rdet-again" class="primary">${tr("Další proužek", "Next strip")}</button></div>`;
    if (open) $("rdet-open").onclick = () => open(key);
    $("rdet-again").onclick = () => { next(); $("rdet-strips").scrollIntoView({ block: "nearest" }); };
    score();
  });
  $("rdet-new").onclick = next;
  next();
  return { redraw: draw };
}
