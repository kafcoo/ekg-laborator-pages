// Start page: what the course is about, how to use the app, and the unit map.
import { tr } from "./study.js";
import { parts, unitText, units } from "./units/index.js";

const chain = () => [
  ["anatomie", tr("Srdce", "Heart")], ["optika", tr("Akční potenciál", "Action potential")], ["svody", tr("Svody", "Leads")],
  ["snimani", tr("Snímání", "Acquisition")], ["filtrace", tr("Filtrace", "Filtering")], ["detekce", tr("Detekce R", "R detection")],
  ["hrv", "HRV"], ["atlas", tr("Arytmie", "Arrhythmias")],
].map(([key, step]) => `<li><a href="#${key}">${step}</a></li>`).join("");

const partTitles = () => [
  [tr("Část 1 · Srdce a jeho elektrická aktivita", "Part 1 · The heart and its electrical activity"), tr("zkouškové okruhy 1–7", "exam topics 1–7")],
  [tr("Část 2 · Snímání a analýza EKG", "Part 2 · ECG acquisition and analysis"), tr("zkouškové okruhy 8–14", "exam topics 8–14")],
];

export function startPage(target, pages) {
  let n = 0;
  const map = parts.map((keys, p) => {
    const [title, range] = partTitles()[p];
    const items = keys.map(key => {
      n += 1;
      const text = unitText(key);
      const topics = units[key].topics.length ? `${tr("okruhy", "topics")} ${units[key].topics.join(", ")}` : tr("cvičení", "seminar");
      return `<li><a class="start-unit" href="#${key}"><span class="start-num">${n}</span>
        <span><b>${pages[key][0]}</b><small>${text ? text.summary : ""}</small></span>
        <span class="start-topics">${topics}</span></a></li>`;
    }).join("");
    return `<section class="card"><h2>${title}</h2><p class="muted">${range}</p><ol class="start-units">${items}</ol></section>`;
  }).join("");

  target.innerHTML = `<div class="stack">
    <section class="card start-chain">
      <h2>${tr("O čem předmět je", "What the course is about")}</h2>
      <p>${tr(
        "Předmět spojuje dvě poloviny: jak srdce vytváří elektrický signál a jak ho technicky zachytit, vyčistit a vyhodnotit. Každá jednotka je jeden článek řetězce. Když pochopíš, kde v něm jsi, víš i proč na dané věci záleží.",
        "The course connects two halves: how the heart creates an electrical signal, and how to record, clean and evaluate it. Each unit is one link in the chain. Once you know where you are in it, you also know why it matters.")}</p>
      <ol class="chain">${chain()}</ol>
    </section>
    <div class="grid start-how">
      <section class="card"><h2>${tr("Jak s laboratoří pracovat", "How to use the lab")}</h2>
        <ul>
          <li>${tr("<b>Na cvičení</b><p>Otevři jednotku podle tématu hodiny.</p><p>Projdi „Úkoly v laboratoři“ a pak blok „Na cvičení“, který navazuje na zadání v e-learningu.</p>", "<b>In the seminar</b><p>Open the unit for the day's topic.</p><p>Work through “Tasks in this lab”, then the “In the seminar” block, which links to the e-learning assignment.</p>")}</li>
          <li>${tr("<b>K přednášce</b><p>„Co se naučíš“ a „Minimum základů“ shrnují, co si z přednášky odnést.</p>", "<b>With the lecture</b><p>“What you will learn” and “Basics for newcomers” summarise what to take away from the lecture.</p>")}</li>
          <li>${tr("<b>Před zkouškou</b><p><a href=\"#test\">Procvičování</a>: testy A–D s otázkami ze všech jednotek.</p><p>Pak skripta a otázky ke zkoušce.</p>", "<b>Before the exam</b><p><a href=\"#test\">Practice</a>: tests A–D with questions from every unit.</p><p>Then the study guide and the exam questions.</p>")}</li>
          <li>${tr("<b>Ve 3D</b><p>Až projdeš Převodní systém a Svody, otevři <a href=\"#simulator\">3D laboratoř</a>. Srdce, 12 svodů a oběh tam běží současně.</p><p>Začni pruhem „Začni tady“, další úkoly najdeš v jednotkách pod nadpisem „Ve 3D“.</p>", "<b>In 3D</b><p>Once you have done the Conduction system and Leads units, open the <a href=\"#simulator\">3D lab</a>. The heart, the 12 leads and the circulation run there at the same time.</p><p>Begin with the “Start here” strip; more tasks are in the units under “In 3D”.</p>")}</li>
        </ul></section>
      <section class="card start-order"><h2>${tr("Doporučené pořadí", "Recommended order")}</h2>
        <p>${tr("Jednotky jdou v pořadí přednášek a cvičení. Každá končí odkazem na další, takže můžeš jít od začátku do konce bez hledání.", "The units follow the order of the lectures and seminars. Each one ends with a link to the next, so you can go from start to finish without searching.")}</p>
        <p>${tr("Ústní zkouška je <b>v angličtině</b>: v každé jednotce najdeš klíčové pojmy CZ → EN.", "The oral exam is <b>in English</b>: every unit lists the key terms in English and Czech.")}</p>
        <p><a class="action primary" href="#${parts[0][0]}">${tr("Začít první jednotkou", "Start with unit 1")} →</a></p></section>
    </div>
    ${map}
  </div>`;
}
