// Shared frame around every lab module: intro above, guided tasks, seminar link,
// self-check and next step below. Data come from ./units/*.js.
import { language } from "../shared/i18n.js";
import { tr } from "./study.js";
import { parts, unitOrder, unitText, units } from "./units/index.js";
import { simLink } from "../sim/links.js";

const list = items => `<ul>${items.map(item => `<li>${item}</li>`).join("")}</ul>`;

function position(key) {
  const part = parts.findIndex(keys => keys.includes(key)) + 1;
  return { index: unitOrder.indexOf(key) + 1, part };
}

function topicsLabel(topics) {
  if (!topics.length) return tr("Mimo zkouškové okruhy · příprava pro HRV", "Not an exam topic · groundwork for HRV");
  return `${tr(topics.length > 1 ? "Okruhy" : "Okruh", topics.length > 1 ? "Exam topics" : "Exam topic")} ${topics.join(", ")}`;
}

export function unitTop(key) {
  const text = unitText(key);
  if (!text) return "";
  const { index, part } = position(key);
  const terms = text.terms.map(([cs, en]) => language === "en"
    ? `<tr><th scope="row" lang="en">${en}</th><td lang="cs">${cs}</td></tr>`
    : `<tr><th scope="row" lang="cs">${cs}</th><td lang="en">${en}</td></tr>`).join("");
  return `<section class="card unit-intro" aria-labelledby="unit-goals">
    <p class="unit-step">${tr("Jednotka", "Unit")} ${index}/${unitOrder.length} · ${tr("Část", "Part")} ${part} · ${topicsLabel(units[key].topics)}</p>
    <p class="unit-why">${text.why}</p>
    <h2 id="unit-goals">${tr("Co se naučíš", "What you will learn")}</h2>
    ${list(text.goals)}
    <div class="unit-more">
      <details><summary>${tr("Minimum základů pro nováčky", "Basics for newcomers")}</summary><p>${text.basics}</p></details>
      <details><summary>${tr("Klíčové pojmy CZ → EN", "Key terms EN → CZ")}</summary>
        <table class="unit-terms"><tbody>${terms}</tbody></table></details>
    </div>
  </section>`;
}

export function unitBottom(key, pages) {
  const text = unitText(key);
  if (!text) return "";
  const unit = units[key];
  const next = unitOrder[unitOrder.indexOf(key) + 1];
  const tasks = text.tasks.map((task, i) => `<li><p>${task.do}</p>
    <details><summary>${tr("Co bys měl vidět", "What you should see")}</summary><p>${task.answer}</p></details></li>`).join("");
  const lab = text.lab;
  const sim = unit.sim && text.sim ? `<section class="card unit-sim"><h2>${tr("Ve 3D", "In 3D")}</h2>
      <p>${text.sim.do}</p>
      <p><a class="action primary" href="${simLink(unit.sim.scenario, unit.sim.tab)}">${tr("Otevřít ve 3D laboratoři", "Open in the 3D lab")} →</a></p>
      <details><summary>${tr("Co bys měl vidět", "What you should see")}</summary><p>${text.sim.answer}</p></details></section>` : "";
  const links = [
    next ? `<a class="action primary" href="#${next}">${tr("Další jednotka", "Next unit")}: ${pages[next][0]} →</a>`
      : `<a class="action primary" href="#zkouska">${tr("Pokračuj na otázky ke zkoušce", "Continue to the exam questions")} →</a>`,
    unit.chapter ? `<a class="action" href="#skripta/${unit.chapter}">${tr("Kapitola ve skriptech", "Study-guide chapter")} ${unit.chapter}</a>` : "",
    ...unit.topics.map(n => `<a class="action" href="#zkouska/${n}">${tr("Otázka ke zkoušce", "Exam question")} ${n}</a>`),
  ].join("");
  return `<div class="stack unit-after">
    <section class="card"><h2>${tr("Úkoly v laboratoři", "Tasks in this lab")}</h2><ol class="unit-tasks">${tasks}</ol></section>
    ${sim}
    <section class="card unit-lab"><h2>${tr("Na cvičení", "In the seminar")}: ${lab.name}</h2>
      <p>${lab.moodle}</p>
      ${lab.notebook ? `<p>${tr("Notebook", "Notebook")}: <code>${lab.notebook}</code></p>` : ""}
      <p><b>${tr("Všimni si", "Notice")}:</b> ${lab.watch}</p></section>
    <p class="unit-practice">${tr("Otázky k této jednotce najdeš v <a href=\"#test\">Procvičování</a> (testy A–D).", "Questions on this unit are in <a href=\"#test\">Practice</a> (tests A–D).")}</p>
    <nav class="unit-next" aria-label="${tr("Další krok", "Next step")}">${links}</nav>
  </div>`;
}

// One multiple-choice question with instant feedback (used by the practice tests).
// `item` is { q, options, correct, why }; `why` comes from the app's own data.
export function choiceQuestion(item, name, number, tag = "") {
  return `<fieldset data-correct="${item.correct}">
    <legend>${number}. ${tag ? `<span class="question-tag">${tag}</span> ` : ""}${item.q}</legend>
    ${item.options.map((option, j) => `<label><input type="radio" name="${name}" value="${j}"> ${option}</label>`).join("")}
    <p class="callout unit-feedback" hidden aria-live="polite" data-why="${item.why.replace(/"/g, "&quot;")}"></p>
  </fieldset>`;
}

// One listener for all self-check questions: instant feedback with the explanation.
document.addEventListener("change", event => {
  const input = event.target.closest?.(".unit-check input[type=radio]");
  if (!input) return;
  const set = input.closest("fieldset");
  const feedback = set.querySelector(".unit-feedback");
  const right = input.value === set.dataset.correct;
  feedback.hidden = false;
  feedback.classList.toggle("is-right", right);
  feedback.classList.toggle("is-wrong", !right);
  // `why` comes from the app's own unit files, never from user input.
  feedback.innerHTML = `<b>${right ? tr("Správně.", "Correct.") : tr("Ještě ne.", "Not quite.")}</b> ${feedback.dataset.why}`;
});
