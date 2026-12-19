import { records } from "./ludbData.js";
import { leads } from "./model.js";
const median = (xs) => {
  const a = xs.slice().sort((x, y) => x - y);
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
};
export function cohortStats(rows) {
  const errors = (key) => rows.map((r) => Math.abs(r[key] - r.measuredRT));
  const a = errors("oldRT"),
    b = errors("modelRT");
  return {
    before: median(a),
    after: median(b),
    worse: b.filter((v, i) => v > a[i]).length,
  };
}
export function curveError(row, k, mode) {
  const signal = row.observed[k],
    estimate = row[mode][k];
  return (
    Math.sqrt(
      signal.reduce((s, v, i) => s + (v - estimate[i]) ** 2, 0) / signal.length,
    ) / 1000
  );
}
export function mountCohort(panel, tr) {
  let ready = false;
  panel.ontoggle = () => {
    if (!panel.open || ready) return;
    ready = true;
    const root = panel.querySelector("section");
    const group = (i) =>
      i < 10 ? tr("Kalibrace", "Calibration") : tr("Kontrola", "Check");
    const score = (start, end) => {
      const s = cohortStats(records.slice(start, end));
      return `<div><b>${group(start)} · ${end - start}</b><strong>${s.before} → ${s.after} ms</strong><small>${tr("Zhoršení", "Worse")} ${s.worse} / ${end - start}</small></div>`;
    };
    root.innerHTML = `
 <p>${tr("Vrchol T ve svodu II · medián absolutní chyby času od R před úpravou a po ní.", "Lead II T peak · median absolute timing error relative to R before and after the change.")}</p>
 <div class="coScores">${score(0, 10)}${score(10, 15)}</div>
 <div class="coTools">
 <label>${tr("Záznam", "Record")} <select data-record>${records.map((r, i) => `<option value="${i}">${r.id} · ${group(i)}</option>`).join("")}</select></label>
 <label>${tr("Svod", "Lead")} <select data-channel>${leads
   .slice(0, 12)
   .map((l, i) => `<option value="${i}">${l}</option>`)
   .join("")}</select></label>
 <button data-version="model">${tr("Upravený", "Revised")}</button><button data-version="old">${tr("Původní", "Original")}</button></div>
 <p class="coFacts"></p>
 <div class="coLegend"><b>${tr("Model", "Model")}</b><b>LUDB</b><span></span></div>
 <svg viewBox="0 0 760 278" role="img"></svg>
 <div class="coTools"><button data-center>R · II</button><input type="range" min="-250" max="440" step="2" value="240" aria-label="${tr("Čas od R ve II", "Time from R in II")}"></div>
 <output></output>
 <p class="coRT"></p>
 <details class="coErrors"><summary>${tr("Odchylka všech svodů · RMSE v mV", "All lead errors · RMSE in mV")}</summary><div>${leads
   .slice(0, 12)
   .map((l, i) => `<button data-error="${i}">${l}<b></b></button>`)
   .join(
     "",
   )}</div><small>${tr("Vyber svod pro zobrazení křivky. Delší proužek značí větší chybu vůči záznamu. Měřítko zůstává stejné pro obě verze.", "Choose a lead to see its trace. Longer bars mean larger errors against this recording. The same scale applies to both versions.")}</small></details>
 <small>${tr("Samostatné porovnání v mV. Všechny svody mají čas nula v R svodu II. Přerušovaná křivka je medián měřených tepů, model používá stejnou frekvenci s krokem 2 ms. RMSE měří odchylku v celém okně. Čas T vychází z jednotlivých anotací II a může se lišit od maxima mediánové křivky. Výběr ze stejné databáze neposkytuje klinické ověření.", "Independent comparison in mV. All leads share the lead II R anchor. The dashed curve is the median recorded beat. Rate is matched to a 2 ms step. RMSE covers the whole window. T timing uses individual lead II annotations and can differ from the median waveform peak. A split within one database does not establish clinical validity.")}</small>
 <p>${tr("Odvozeno z", "Contains information from")} <a href="https://physionet.org/content/ludb/1.0.1/" target="_blank" rel="noopener">Kalyakulina et al., 2020 · LUDB 1.0.1 · IEEE Access, doi 10.1109/ACCESS.2020.3029211 · PhysioNet</a> · <a href="https://opendatacommons.org/licenses/by/1-0/" target="_blank" rel="noopener">ODC-By 1.0</a></p>`;
    const q = (sel) => root.querySelector(sel),
      pick = q("[data-record]"),
      lead = q("[data-channel]"),
      svg = q("svg"),
      slider = q("input");
    pick.value = "10";
    lead.value = "1";
    let mode = "model",
      a,
      b;
    const X = (t) => 56 + t + 250;
    const fmt = (v, n = 3) => v.toFixed(n).replace(".", tr(",", "."));
    const signed = (n) => (n > 0 ? "+" : "") + n;
    function move() {
      const t = +slider.value,
        i = (t + 250) / 2;
      q("line").setAttribute("transform", "translate(" + X(t) + " 0)");
      q("output").textContent =
        signed(t) +
        " ms · " +
        tr("Model", "Model") +
        " " +
        fmt(a[i] / 1000) +
        " mV · LUDB " +
        fmt(b[i] / 1000) +
        " mV · Δ " +
        fmt((a[i] - b[i]) / 1000) +
        " mV";
    }
    function draw() {
      const r = records[+pick.value],
        k = +lead.value;
      a = r[mode][k];
      b = r.observed[k];
      const limit = Math.max(
        500,
        Math.ceil(
          Math.max(
            ...a.map(Math.abs),
            ...b.map(Math.abs),
            ...r.model[k].map(Math.abs),
            ...r.old[k].map(Math.abs),
          ) / 500,
        ) * 500,
      );
      const Y = (v) => 130 - (110 * v) / limit;
      let grid = "";
      for (let t = -200; t <= 400; t += 100)
        grid += `<path d="M${X(t)} 12v232"/><text x="${X(t)}" y="266">${t}</text>`;
      for (let j = -2; j <= 2; j++) {
        const v = (j * limit) / 2;
        grid += `<path d="M56 ${Y(v)}H746"/><text x="27" y="${Y(v) + 5}">${fmt(v / 1000, 2)}</text>`;
      }
      const points = (w) =>
        w.map((v, i) => X(i * 2 - 250) + "," + Y(v).toFixed(2)).join(" ");
      svg.innerHTML = `<g stroke="#354658" fill="#c1d5e6" font-size="15" text-anchor="middle">${grid}</g><polyline stroke="#ffa66b" stroke-dasharray="6 4" points="${points(b)}"/><polyline stroke="#6de2cf" points="${points(a)}"/><line y1="10" y2="244" stroke="#ffe48f" stroke-width="1.5"/>`;
      svg.setAttribute("aria-label", leads[k] + " · mV / ms · LUDB " + r.id);
      q(".coFacts").textContent =
        leads[k] +
        " · " +
        r.n +
        tr(" tepů", " beats") +
        tr(" · R–R ve II ", " · R–R in II ") +
        r.rr +
        " ms · " +
        tr("perioda modelu", "model period") +
        " " +
        r.rr2 +
        " ms";
      q(".coLegend span").textContent =
        "RMSE " + fmt(curveError(r, k, mode)) + " mV";
      const buttons = [...root.querySelectorAll("[data-error]")];
      const max = Math.max(
        ...buttons.flatMap((_, i) =>
          ["old", "model"].map((m) => curveError(r, i, m)),
        ),
        0.001,
      );
      buttons.forEach((btn, i) => {
        const error = curveError(r, i, mode);
        btn.querySelector("b").textContent = fmt(error);
        btn.setAttribute("aria-pressed", i === k);
        btn.style.setProperty("--rel", (100 * error) / max + "%");
        btn.onclick = () => {
          lead.value = String(i);
          draw();
        };
      });
      const rt = mode === "old" ? r.oldRT : r.modelRT;
      q(".coRT").textContent =
        tr("Pouze svod II", "Lead II only") +
        " · R → T · LUDB " +
        r.measuredRT +
        " ms · " +
        tr("model", "model") +
        " " +
        rt +
        " ms · Δ " +
        signed(rt - r.measuredRT) +
        " ms";
      for (const btn of root.querySelectorAll("[data-version]"))
        btn.setAttribute("aria-pressed", btn.dataset.version === mode);
      move();
    }
    for (const btn of root.querySelectorAll("[data-version]"))
      btn.onclick = () => {
        mode = btn.dataset.version;
        draw();
      };
    lead.onchange = pick.onchange = draw;
    slider.oninput = move;
    q("[data-center]").onclick = () => {
      slider.value = 0;
      move();
    };
    svg.onclick = (e) => {
      const p = svg.createSVGPoint();
      p.x = e.clientX;
      p.y = e.clientY;
      slider.value =
        2 *
        Math.round(
          (p.matrixTransform(svg.getScreenCTM().inverse()).x - 306) / 2,
        );
      move();
    };
    draw();
  };
}
