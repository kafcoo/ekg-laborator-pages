export function escapeHtml(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  return String(value).replace(/[&<>"]/g, character => entities[character]);
}

export function renderMistakes(mistakes, topics, embedded) {
  const target = embedded ? "_top" : "_blank";
  return mistakes.map(({ text, correct, exp, topic }) => `
    <div class="err">
      <div class="q">${escapeHtml(text)}</div>
      <div class="a">Správně: ${escapeHtml(correct)}</div>
      ${exp ? `<div class="x">${escapeHtml(exp)}</div>` : ""}
      <a href="../#${encodeURIComponent(topic)}" target="${target}" rel="noopener">Otevřít lekci ${escapeHtml(topics[topic]?.name || "")}</a>
    </div>`).join("");
}
