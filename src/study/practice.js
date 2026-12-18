// Practice tests A–D: question i of every unit goes to test i, followed by
// three review questions from the credit-test bank (lessons.js `questions`).
import { tr } from "./study.js";
import { choiceQuestion } from "./unit-frame.js";
import { unitOrder, unitText } from "./units/index.js";
import { questions } from "./lessons.js";

export const testNames = ["A", "B", "C", "D"];

function testItems(index, pages) {
  const fromUnits = unitOrder.map(key => ({ item: unitText(key).check[index], tag: pages[key][0] }));
  const review = questions.slice(index * 3, index * 3 + 3).map(([q, options, correct, why]) =>
    ({ item: { q, options, correct, why }, tag: tr("Opakování", "Review") }));
  return [...fromUnits, ...review];
}

export function practiceTests(target, pages) {
  const buttons = testNames.map((name, i) =>
    `<button type="button" data-test="${i}" aria-pressed="${i === 0}">${tr("Test", "Test")} ${name}</button>`).join("");
  target.innerHTML = `<div class="controls" role="group" aria-label="${tr("Výběr testu", "Choose a test")}">${buttons}</div>
    <p class="muted">${tr(
      "Každý test má jednu otázku z každé z 9 jednotek v pořadí předmětu a 3 souhrnné otázky. Odpověď se vyhodnotí hned po kliknutí.",
      "Each test has one question from each of the 9 units in course order and 3 review questions. Every answer is marked as soon as you click it.")}</p>
    <div id="practice-questions" class="unit-check"></div>
    <p class="practice-score"><output id="practice-score" aria-live="polite"></output></p>`;
  const box = target.querySelector("#practice-questions");
  const score = target.querySelector("#practice-score");
  const show = index => {
    const items = testItems(index, pages);
    box.innerHTML = items.map(({ item, tag }, n) => choiceQuestion(item, `practice-${index}-${n}`, n + 1, tag)).join("");
    target.querySelectorAll("[data-test]").forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.test) === index)));
    score.value = "";
  };
  target.addEventListener("click", event => {
    const button = event.target.closest("[data-test]");
    if (button) show(Number(button.dataset.test));
  });
  box.addEventListener("change", () => {
    const sets = [...box.querySelectorAll("fieldset")];
    const answered = sets.filter(set => set.querySelector("input:checked"));
    const right = answered.filter(set => set.querySelector("input:checked").value === set.dataset.correct);
    score.value = tr(`Správně ${right.length} z ${answered.length} zodpovězených (celkem ${sets.length})`,
      `${right.length} of ${answered.length} answered correctly (${sets.length} in total)`);
  });
  show(0);
}
