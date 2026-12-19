import { groups } from "./ptbData.js";
import { leads } from "./model.js";
export function mountPtb(root, tr) {
  let sample = 0,
    projection = 0,
    index = 0,
    lead = 1,
    center = false;
  const names = [tr("Sinus", "Sinus"), "RBBB", "LBBB"];
  const fmt = (v, n = 3) => v.toFixed(n).replace(".", tr(",", "."));
  const mv = (n) => fmt(n / 1000) + " mV";
  const q = (s) => root.querySelector(s);
  root.innerHTML = `
 <header><div><small>PTB-XL · 500 Hz · 152 ${tr("ZÁZNAMŮ", "RECORDINGS")}</small><h2>${tr("Jak odpovídá QRS měření?", "How does the QRS compare?")}</h2></div>
 <div class="labSwitch">${names.map((l, i) => `<button data-group="${i}">${l}</button>`).join("")}</div></header>
 <div class="labSwitch"><button data-set="0">${tr("Vývoj · 72", "Development · 72")}</button><button data-set="1">${tr("Kontrola · 36", "Hold-out · 36")}</button><button data-set="2">${tr("Nová kontrola · 44", "New hold-out · 44")}</button></div>
 <div class="labSwitch"><button data-field="0">${tr("Základní přenos", "Baseline transfer")}</button><button data-field="1">${tr("Upravený vpředu", "Adjusted anteriorly")}</button><button data-field="2">${tr("Upravený i po straně", "Adjusted anteriorly and laterally")}</button></div>
 <div class="ptbTools"><label>${tr("Zarovnání", "Alignment")} <select><option value="0">${tr("Největší sklon", "Steepest slope")}</option><option value="1">${tr("Těžiště změn", "Slope energy centroid")}</option></select></label><span></span></div>
 <div class="ptbLayout">
 <section class="ptbPlot">
 <header><h2></h2><div class="ptbKey"><b>${tr("Model", "Model")}</b> · <b>PTB-XL</b></div></header>
 <svg role="img"></svg>
 <input type="range" min="-140" max="140" step="2" value="0" aria-label="${tr("Čas od bodu zarovnání", "Time relative to alignment")}"><output></output>
 <div class="loopNumbers"></div>
 <small>${tr("Medián absolutní chyby rozpětí a korelace", "Median absolute spread error and correlation")}</small><div class="ptbCompare"></div><p class="ptbCaution"></p><p class="ptbFinding"></p>
 <small>${tr("Měřítko je v mV. Křivky jsou skupinové mediány. Oranžové pásmo vymezuje prostředních 50 % měřených hodnot. Rozpětí je rozdíl maxima a minima v okně −100 až +110 ms. Čísla se počítají po záznamech, proto se mohou lišit od hodnot odečtených z grafu.", "Scale in mV. Curves show group medians. Orange shading covers the central 50% of observations. Spread is peak-to-peak voltage from −100 to +110 ms. Metrics are computed per recording, so they can differ from readings on the median curves.")}</small>
 </section>
 <section class="ptbSide"><header><b>${tr("Vyber svod", "Select lead")}</b><small>${tr("Chyba rozpětí", "Spread error")} · mV</small></header><div>${leads
   .slice(0, 12)
   .map((l, i) => `<button data-lead="${i}">${l}<b></b></button>`)
   .join("")}</div>
 <small>${tr("Délka proužku značí medián absolutní chyby. Všech 12 svodů má společné měřítko 0 až 2,5 mV. Čím kratší proužek, tím menší chyba.", "Bar length shows median absolute error. All 12 leads share a 0 to 2.5 mV scale. Shorter bars indicate smaller errors.")}</small></section></div>
 <details><summary>${tr("Jak se porovnání počítá", "How the comparison works")}</summary><p>${tr("Vývojová skupina obsahuje 24 a první kontrolní 12 různých dospělých pro každý rytmus. Druhá kontrola přidává 20 pro sinus, 4 pro RBBB a 20 pro LBBB. Všichni mají záznamy označené SR a jediným dalším kódem NORM, CRBBB nebo CLBBB. Perioda modelu se pro každý záznam přizpůsobí mediánu odstupů detekovaných QRS. Detekce používá společné maximum změn napětí napříč svody. Výběr je pevný. Změny živého experimentu porovnání neovlivní.", "Each rhythm has 24 development and 12 separate hold-out adults. A second check adds 20 sinus, 4 RBBB and 20 LBBB records. All records have SR and one other code, NORM, CRBBB or CLBBB. For each recording, the model period is matched to the median spacing of detected QRS complexes. Detection uses the shared peak in voltage changes across leads. This is a fixed sample independent of the live experiment.")}</p>
 <p>${tr("Nula je společná pro 12 svodů. Používáme maximum součtu čtverců změn napětí za 12 ms nebo jeho časové těžiště v okolí ±90 ms. Nula nemusí být vrcholem R. Hodnota r je medián Pearsonovy korelace jednotlivých párů průběhů v okně QRS. Tvar i pořadí největších výchylek ovlivňují zarovnání. Jde o výukovou kontrolu bez klinické validace.", "Zero is shared by all leads. We use the maximum summed squared 12 ms voltage changes or their time centroid within ±90 ms. Zero need not be the R peak. The displayed r is the median paired Pearson correlation in the QRS window. Wave shape and dominant deflections affect alignment. This educational comparison is not clinically validated.")}</p>
 <p>${tr("Přenos „upravený vpředu“ mění model na přední straně hrudníku, přenos „upravený i po straně“ jej dále mění po straně. Parametry byly voleny podle vývojové sady. Kontrolní sada obsahuje jiné osoby. Lepší rozpětí v jednom svodu nezaručuje lepší tvar ani zlepšení ostatních svodů.", "The anterior adjustment modifies the transfer at the front of the chest, and the lateral one additionally adjusts it at the side. The parameters were tuned on the development set. Hold-out patients are distinct. A better spread in one lead does not ensure better shape or improvement in other leads.")}</p>
 <p class="ptbIds"></p></details>
 <small>${tr("Odvozené mediány a kvartily", "Derived medians and quartiles")} · <a target="_blank" rel="noopener" href="https://physionet.org/content/ptb-xl/1.0.3/">Wagner et al., 2020 · PTB-XL 1.0.3 · doi 10.13026/kfzx-aw45 · PhysioNet</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></small>`;
  const svg = q("svg"),
    slider = q("input"),
    X = (t) => 65 + (t + 140) * 2.2;
  let v;
  function move() {
    const t = +slider.value,
      i = (t + 140) / 2;
    q("line").setAttribute("transform", "translate(" + X(t) + " 0)");
    q("output").textContent =
      (t > 0 ? "+" : "") +
      t +
      " ms · " +
      tr("model", "model") +
      " " +
      mv(v.model[i]) +
      " · PTB-XL " +
      mv(v.observed[i]);
  }
  function draw() {
    const start = sample * 18,
      ix = start + index + (center ? 3 : 0);
    const g = groups[ix + projection * 6];
    for (const b of root.querySelectorAll("[data-set]"))
      b.setAttribute("aria-pressed", +b.dataset.set === sample);
    for (const b of root.querySelectorAll("[data-field]"))
      b.setAttribute("aria-pressed", +b.dataset.field === projection);
    const metrics = [0, 1, 2].map((n) => groups[ix + 6 * n].byLead[lead]);
    q(".ptbCompare").innerHTML = metrics
      .map(
        (m, i) =>
          `<span class="${i === projection ? "picked" : ""}"><b>${[tr("základní", "baseline"), tr("vpředu", "anterior"), tr("i po straně", "anterior + lateral")][i]}</b> · ${mv(m.mae)} · r ${fmt(m.r / 1000)}</span>`,
      )
      .join("");
    q(".ptbCaution").textContent =
      sample === 2 && index === 1
        ? tr(
            "Pouze čtyři noví pacienti s RBBB. Výsledek je orientační.",
            "Only four new RBBB patients. Treat this estimate as exploratory.",
          )
        : "";
    v = g.byLead[lead];
    for (const b of root.querySelectorAll("[data-group]"))
      b.setAttribute("aria-pressed", +b.dataset.group === index);
    for (const b of root.querySelectorAll("[data-lead]")) {
      const k = +b.dataset.lead,
        err = g.byLead[k].mae;
      b.setAttribute("aria-pressed", k === lead);
      b.querySelector("b").textContent = fmt(err / 1000);
      b.style.setProperty("--err", err / 25 + "%");
    }
    q(".ptbTools span").textContent =
      g.ids.length +
      " " +
      tr(g.ids.length === 4 ? "záznamy" : "záznamů", "records") +
      " · " +
      g.beats +
      tr(" tepů", " beats") +
      " · " +
      tr("medián odstupu QRS ", "median QRS spacing ") +
      fmt(g.rr, 1) +
      " ms";
    q(".ptbPlot h2").textContent = names[index] + " · " + leads[lead];
    q(".ptbIds").textContent = g.code + " · ID " + g.ids.join(", ");
    const bound = Math.max(
      500,
      Math.ceil(
        Math.max(
          ...groups
            .filter((r) => r.idx === g.idx)
            .flatMap((r) =>
              ["model", "low", "high"].flatMap((key) =>
                r.byLead[lead][key].map(Math.abs),
              ),
            ),
        ) / 500,
      ) * 500,
    );
    const Y = (n) => 150 - (125 * n) / bound,
      points = (w) =>
        w.map((n, i) => X(i * 2 - 140).toFixed(1) + "," + Y(n).toFixed(1));
    svg.setAttribute("viewBox", "0 0 700 332");
    svg.setAttribute(
      "aria-label",
      leads[lead] + " · " + names[index] + " · mV / ms",
    );
    let grid = "";
    for (let n = -120; n <= 120; n += 40)
      grid += `<path d="M${X(n)} 20V284"/><text x="${X(n)}" y="311">${n}</text>`;
    for (let n = -2; n <= 2; n++)
      grid += `<path d="M65 ${Y((n * bound) / 2)}H681"/><text x="30" y="${Y((n * bound) / 2) + 5}">${fmt((n * bound) / 2000, 2)}</text>`;
    svg.innerHTML = `<g stroke="#354d63" fill="#c1d5e6" font-size="16" text-anchor="middle">${grid}</g><polygon fill="#efa65d33" points="${points(v.high).concat(points(v.low).reverse()).join(" ")}"/><polyline stroke="#ffa66b" stroke-dasharray="6 4" points="${points(v.observed).join(" ")}"/><polyline stroke="#6de2cf" points="${points(v.model).join(" ")}"/><line stroke="#fff3ac" y1="15" y2="285" stroke-width="1.5"/>`;
    q(".loopNumbers").innerHTML = [
      [tr("Rozpětí modelu", "Model spread"), mv(v.modelAmp)],
      ["PTB-XL", mv(v.measuredAmp)],
      [tr("Tvar · r", "Shape · r"), fmt(v.r / 1000)],
    ]
      .map(([l, n]) => `<div><small>${l}</small><b>${n}</b></div>`)
      .join("");
    const alt =
      groups[start + projection * 6 + index + (center ? 0 : 3)].byLead[lead];
    q(".ptbFinding").textContent =
      tr(
        "Po změně zarovnání vychází pro tento svod r = ",
        "With the other alignment, this lead has r = ",
      ) +
      fmt(alt.r / 1000) +
      ". " +
      (Math.abs(v.r - alt.r) > 300
        ? tr(
            "Výsledek silně závisí na volbě časové nuly.",
            "The alignment strongly affects this result.",
          )
        : "");
    move();
  }
  root.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.set != null) sample = +b.dataset.set;
    if (b.dataset.field != null) projection = +b.dataset.field;
    if (b.dataset.group != null) index = +b.dataset.group;
    if (b.dataset.lead != null) lead = +b.dataset.lead;
    draw();
  };
  slider.oninput = move;
  q("select").onchange = (e) => {
    center = e.target.value === "1";
    draw();
  };
  svg.onclick = (e) => {
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    slider.value =
      Math.round(
        ((p.matrixTransform(svg.getScreenCTM().inverse()).x - 65) / 2.2 - 140) /
          2,
      ) * 2;
    move();
  };
  draw();
}
