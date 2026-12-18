// B8 · Nakresli si laddergram: the student gets an ECG strip from the atlas and draws
// the ladder diagram underneath it by clicking (no dragging, so it works on touch).
//   click in row A            → atrial mark (a new one is selected straight away)
//   click in row V            → ventricular mark
//   selected A + V mark       → conduction line across the AV row
//   selected A + click in AV  → conduction that ends in a bar (block)
// "Compare" matches the drawing to the event model in rhythms.js (P times, QRS times and
// the q.p link between them) with a ±60 ms tolerance.
import { language } from "../shared/i18n.js";
import { atlas, sample } from "./rhythms.js";

const tr = (cs, en) => language === "en" ? en : cs;
const TOL = .06;
const SNAP = .01;

// Geometry of the SVG (viewBox units).
const W = 900, LEFT = 58, RIGHT = 14;
const ECG = { top: 12, bottom: 132 };
const ROWS = { A: [150, 196], AV: [196, 250], V: [250, 296] };
const H = 322;

// Per-rhythm settings. optionalP: P waves hidden in another wave (not counted as missing).
// lenientBlocks: a P without QRS may be left without a block mark. halfBlocks: enough to
// mark at least half of the blocked P waves.
const cases = () => ({
  sinus: {
    why: tr("Každá P se převede na komory: v každém sloupci je značka v A, šikmá čára přes AV a značka ve V. Sklon čáry v AV odpovídá PQ (160 ms) a je pořád stejný.",
      "Every P is conducted to the ventricles: each column has an A mark, a sloping line across AV and a V mark. The slope in AV matches the PR interval (160 ms) and never changes."),
  },
  av1: {
    why: tr("Stejný obrázek jako sinus, jen čáry v řádku AV jsou šikmější: PQ 250 ms. Převede se každá P, nic nevypadává. Blok I. stupně je zpomalení, ne zastavení.",
      "The same picture as sinus rhythm, only the lines in the AV row slope more: PR 250 ms. Every P is conducted and nothing drops out. A first-degree block is slowing, not stopping."),
  },
  mobitz1: {
    why: tr("Čáry v AV jsou čím dál šikmější (PQ 160 → 220 → 260 ms), čtvrtá P skončí v AV příčkou a QRS po ní nepřijde. Další cyklus začíná zase s PQ 160 ms. To je Wenckebachova perioda.",
      "The AV lines slope more and more (PR 160 → 220 → 260 ms), the fourth P ends in AV with a bar and no QRS follows. The next cycle starts again with PR 160 ms. That is the Wenckebach period."),
  },
  pvc: {
    optionalP: [2.03], lenientBlocks: true,
    why: tr("Předčasný široký QRS (1,93 s) nemá spojnici ze síní: vzruch vznikl v komoře. Sinusová P ve 2,03 s je schovaná v širokém komplexu. Na komory se nepřevede, protože je AV uzel a komory po extrasystole refrakterní (kreslí se jako blok, nebo bez spojnice). SA uzel tiká dál, a proto je pauza úplná: QRS kolem extrasystoly jsou od sebe 2 × RR.",
      "The early wide QRS (1.93 s) has no line from the atria: the impulse started in the ventricle. The sinus P at 2.03 s is hidden in the wide complex. It is not conducted because the AV node and ventricles are refractory after the extrasystole (drawn as a block or left without a line). The SA node keeps ticking, so the pause is full: the QRS complexes around the extrasystole are 2 × RR apart."),
  },
  pac: {
    why: tr("Třetí P (1,81 s) přijde předčasně a má jiný tvar: vznikla v síni mimo SA uzel. Převede se normálně, takže QRS je úzký a spojnice v AV má stejný sklon. Další P přijde o běžný interval po předčasné, protože ektopický vzruch SA uzel přenastavil (neúplná pauza).",
      "The third P (1.81 s) comes early and has a different shape: it started in the atrium outside the SA node. It is conducted normally, so the QRS is narrow and the AV line has the usual slope. The next P comes one normal interval after the early one because the ectopic impulse reset the SA node (incomplete pause)."),
  },
  av3: {
    halfBlocks: true,
    why: tr("Síně a komory mají každá svůj pravidelný rytmus (PP 860 ms, RR 1 620 ms). Žádná P se nepřevede: všechny končí v AV příčkou. Široké QRS jsou pomalý komorový únikový rytmus, takže ve V nemají spojnici ze síní. Spojit P s QRS, které po ní náhodou leží, je nejčastější chyba.",
      "The atria and the ventricles each have their own regular rhythm (PP 860 ms, RR 1,620 ms). No P is conducted: every one ends in AV with a bar. The wide QRS complexes are a slow ventricular escape rhythm, so in V they have no line from the atria. Linking a P to a QRS that happens to follow it is the most common mistake."),
  },
});
const order = ["sinus", "av1", "mobitz1", "pvc", "pac", "av3"];

// Greedy one-to-one matching of drawn times to model times, closest pairs first.
function match(drawn, model) {
  const pairs = [];
  drawn.forEach((d, i) => model.forEach((m, j) => {
    const gap = Math.abs(d - m);
    if (gap <= TOL + 1e-9) pairs.push([gap, i, j]);
  }));
  pairs.sort((a, b) => a[0] - b[0]);
  const drawnTo = new Map(), modelTo = new Map();
  for (const [, i, j] of pairs) {
    if (drawnTo.has(i) || modelTo.has(j)) continue;
    drawnTo.set(i, j);
    modelTo.set(j, i);
  }
  return { drawnTo, modelTo };
}

export function mountLadderDraw(root) {
  const info = cases();
  root.innerHTML = `<section class="card detective ladder-draw" aria-labelledby="ldraw-title">
    <div class="card-head"><h2 id="ldraw-title">${tr("Nakresli si laddergram", "Draw your own ladder diagram")}</h2><span class="tag">${tr("Procvičení", "Practice")}</span></div>
    <p class="muted">${tr("Pod proužek EKG nakresli, kde vzruch vznikl a kudy šel. Čas běží vodorovně a je společný pro proužek i mřížku. Pak klikni na Porovnat.",
      "Under the ECG strip, draw where each impulse started and how it travelled. Time runs horizontally and is shared by the strip and the grid. Then press Compare.")}</p>
    <ul class="ladder-draw-help">
      <li>${tr("Klik do řádku <b>A</b>: síňový vzruch (vlna P). Nová značka se rovnou vybere.", "Click in row <b>A</b>: an atrial impulse (P wave). The new mark is selected straight away.")}</li>
      <li>${tr("Klik do řádku <b>V</b>: komorový vzruch (QRS). Značka ve V bez spojnice znamená, že vzruch vznikl v komoře.", "Click in row <b>V</b>: a ventricular impulse (QRS). A V mark without a line means the impulse started in the ventricle.")}</li>
      <li>${tr("Vybraná značka v A + klik na značku ve V: převod přes AV uzel (šikmá čára).", "Selected A mark + click on a V mark: conduction through the AV node (a sloping line).")}</li>
      <li>${tr("Vybraná značka v A + klik do řádku <b>AV</b>: vedení se zastaví (blok, čára s příčkou).", "Selected A mark + click in row <b>AV</b>: conduction stops (block, a line ending in a bar).")}</li>
    </ul>
    <div class="grid ladder-draw-top">
      <label for="ldraw-case">${tr("Rytmus", "Rhythm")}<select id="ldraw-case">${order.map(key => `<option value="${key}">${atlas[key].name}</option>`).join("")}</select></label>
    </div>
    <div class="ladder-draw-scroll"><svg id="ldraw-svg" class="ladder-draw-svg" viewBox="0 0 ${W} ${H}" role="group"
      aria-label="${tr("Proužek EKG a mřížka laddergramu s řádky A, AV a V", "ECG strip and ladder grid with rows A, AV and V")}"></svg></div>
    <p id="ldraw-status" class="muted ladder-draw-status" aria-live="polite"></p>
    <div class="controls">
      <button type="button" id="ldraw-undo">${tr("Zpět", "Undo")}</button>
      <button type="button" id="ldraw-delete">${tr("Smazat vybrané", "Delete selected")}</button>
      <button type="button" id="ldraw-clear">${tr("Vymazat vše", "Clear all")}</button>
      <button type="button" id="ldraw-check" class="primary">${tr("Porovnat", "Compare")}</button>
      <button type="button" id="ldraw-solution">${tr("Ukázat řešení", "Show solution")}</button>
    </div>
    <div id="ldraw-result" class="callout" hidden aria-live="polite"></div>
    <div class="legend ladder-draw-legend">
      <span><i class="ld-key-own"></i>${tr("Tvoje kresba", "Your drawing")}</span>
      <span><i class="ld-key-ok"></i>${tr("Sedí s modelem", "Matches the model")}</span>
      <span><i class="ld-key-bad"></i>${tr("Navíc nebo špatně", "Extra or wrong")}</span>
      <span><i class="ld-key-model"></i>${tr("Model: řešení nebo co ti chybí", "Model: solution or what you missed")}</span>
    </div>
    <p class="source">${tr("Proužky i laddergram jsou z výukového modelu atlasu (svod II), ne ze skutečného záznamu. Tolerance při porovnání je ±60 ms. Laddergram je výklad mechanismu, z povrchového EKG ho nelze vždy odvodit jednoznačně.",
      "The strips and the ladder come from the atlas teaching model (lead II), not from a real recording. The comparison tolerance is ±60 ms. A ladder diagram is an interpretation of the mechanism and cannot always be derived unambiguously from the surface ECG.")}</p>
  </section>`;
  const $ = id => root.querySelector("#" + id);
  const svg = $("ldraw-svg");
  let key = "sinus", scene, model;
  let a = [], v = [], links = [], selected = null, history = [], result = null, solution = false;

  const x = time => LEFT + time / scene.duration * (W - LEFT - RIGHT);
  const time = px => Math.round(Math.max(0, Math.min(scene.duration, (px - LEFT) / (W - LEFT - RIGHT) * scene.duration)) / SNAP) * SNAP;

  function load() {
    scene = atlas[key];
    const p = scene.events.p.map(e => e.t).filter(t => t < scene.duration).sort((m, n) => m - n);
    const q = scene.events.q.filter(e => e.t < scene.duration).sort((m, n) => m.t - n.t);
    model = {
      p, q: q.map(e => e.t),
      conducted: q.flatMap((e, j) => e.p == null ? [] : [[p.findIndex(t => Math.abs(t - e.p) < 1e-6), j]]),
    };
    // A P whose conducted QRS falls after the end of the strip: no answer is expected for it.
    model.edge = p.map((_, i) => i).filter(i => scene.events.q.some(e => e.p != null && Math.abs(e.p - p[i]) < 1e-6 && e.t >= scene.duration));
    model.blocked = p.map((_, i) => i).filter(i => !model.conducted.some(([pi]) => pi === i) && !model.edge.includes(i));
    a = []; v = []; links = []; selected = null; history = []; result = null; solution = false;
    draw();
  }

  const save = () => { history.push(JSON.stringify({ a, v, links })); if (history.length > 80) history.shift(); };
  const changed = () => { result = null; solution = false; draw(); };

  function compare() {
    const ca = match(a, model.p), cv = match(v, model.q);
    const info_ = info[key];
    const optional = new Set((info_.optionalP ?? []).map(t => model.p.findIndex(p => Math.abs(p - t) < 1e-6)));
    const linkOk = links.map(link => {
      const pi = ca.drawnTo.get(link.a);
      if (pi === undefined) return false;
      if (model.edge.includes(pi)) return link.type === "conduct"; // its QRS is off the strip; a block would be wrong
      if (link.type === "block") return model.blocked.includes(pi);
      const qj = cv.drawnTo.get(link.v);
      return qj !== undefined && model.conducted.some(([mp, mq]) => mp === pi && mq === qj);
    });
    const drawnConducted = new Set(links.flatMap((link, i) => link.type === "conduct" && linkOk[i] ? [ca.drawnTo.get(link.a)] : []));
    const drawnBlocked = new Set(links.flatMap((link, i) => link.type === "block" && linkOk[i] ? [ca.drawnTo.get(link.a)] : []));
    const missingP = model.p.map((_, i) => i).filter(i => !ca.modelTo.has(i) && !optional.has(i));
    const missingQ = model.q.map((_, j) => j).filter(j => !cv.modelTo.has(j));
    const missingConduct = model.conducted.filter(([pi]) => !drawnConducted.has(pi));
    const neededBlocks = model.blocked.filter(i => !optional.has(i));
    let missingBlock = info_.lenientBlocks ? [] : neededBlocks.filter(i => !drawnBlocked.has(i));
    const blockTarget = info_.halfBlocks ? Math.ceil(neededBlocks.length / 2) : neededBlocks.length;
    const blocksOk = info_.lenientBlocks || neededBlocks.length - missingBlock.length >= blockTarget;
    if (info_.halfBlocks && blocksOk) missingBlock = [];
    const shownBlocks = info_.lenientBlocks ? model.blocked : neededBlocks;
    const extraA = a.map((_, i) => i).filter(i => !ca.drawnTo.has(i));
    const extraV = v.map((_, i) => i).filter(i => !cv.drawnTo.has(i));
    const extraLinks = linkOk.flatMap((ok, i) => ok ? [] : [i]);
    result = {
      ca, cv, linkOk, missingP, missingQ, missingConduct, missingBlock, extraA, extraV, extraLinks,
      rows: [
        [tr("Síně (P)", "Atria (P)"), model.p.length - optional.size - missingP.length, model.p.length - optional.size, extraA.length],
        [tr("Komory (QRS)", "Ventricles (QRS)"), model.q.length - missingQ.length, model.q.length, extraV.length],
        [tr("Převody", "Conductions"), model.conducted.length - missingConduct.length, model.conducted.length, extraLinks.filter(i => links[i].type === "conduct").length],
        [tr("Bloky", "Blocks"), shownBlocks.filter(i => drawnBlocked.has(i)).length, shownBlocks.length, extraLinks.filter(i => links[i].type === "block").length,
          info_.lenientBlocks ? tr("nepovinné", "optional") : info_.halfBlocks ? tr(`stačí ${blockTarget}`, `${blockTarget} are enough`) : ""],
      ],
      perfect: !missingP.length && !missingQ.length && !missingConduct.length && blocksOk && !extraA.length && !extraV.length && !extraLinks.length,
    };
    solution = false;
    draw();
    const box = $("ldraw-result");
    const row = ([name, got, of, extra, note]) => `<li><b>${name}:</b> ${tr(`${got} z ${of}`, `${got} of ${of}`)}${extra ? tr(` · navíc ${extra}`, ` · ${extra} extra`) : ""}${note ? ` (${note})` : ""}</li>`;
    box.className = "callout " + (result.perfect ? "is-right" : "is-wrong");
    box.innerHTML = `<p><strong>${result.perfect ? tr("Laddergram sedí s modelem.", "Your ladder matches the model.") : tr("Ještě to nesedí. Zlatě je, co chybí, červeně, co je navíc nebo jinak.", "Not there yet. Gold shows what is missing, red what is extra or different.")}</strong></p>
      <ul>${result.rows.filter(([, , of, extra], i) => i < 3 || of || extra).map(row).join("")}</ul><p>${info_.why}</p>`;
    box.hidden = false;
  }

  // ---------- drawing ----------
  function draw() {
    const rowMid = r => (ROWS[r][0] + ROWS[r][1]) / 2;
    const parts = [];
    // ECG strip with a 200 ms grid.
    for (let s = 0; s <= scene.duration + 1e-9; s += .2) {
      const whole = Math.abs(s - Math.round(s)) < 1e-6;
      parts.push(`<line class="${whole ? "ld-grid" : "ld-grid-fine"}" x1="${x(s)}" y1="${ECG.top}" x2="${x(s)}" y2="${ROWS.V[1]}"/>`);
      if (whole) parts.push(`<text class="ld-tick" x="${x(s)}" y="${H - 8}" text-anchor="middle">${Math.round(s)} s</text>`);
    }
    const values = sample(scene.events, "II", 0, scene.duration, 250);
    const vy = value => ECG.bottom - (value + 1.25) / 2.8 * (ECG.bottom - ECG.top);
    parts.push(`<polyline class="ld-ecg" points="${values.map((value, i) => `${x(i / 250).toFixed(1)},${vy(value).toFixed(1)}`).join(" ")}"/>`);
    parts.push(`<text class="ld-row-name" x="8" y="${ECG.top + 14}">II</text>`);
    // Rows.
    for (const [name, [top, bottom]] of Object.entries(ROWS)) {
      parts.push(`<rect class="ld-row ld-row-${name}" data-row="${name}" x="${LEFT}" y="${top}" width="${W - LEFT - RIGHT}" height="${bottom - top}"/>`);
      parts.push(`<text class="ld-row-name" x="8" y="${(top + bottom) / 2 + 4}">${name}</text>`);
    }
    const state = (kind, i) => {
      if (!result) return "own";
      const bad = kind === "a" ? result.extraA : kind === "v" ? result.extraV : result.extraLinks;
      return bad.includes(i) ? "bad" : "ok";
    };
    const tick = (time, row, cls, extra = "") => `<line class="ld-mark ${cls}" ${extra} x1="${x(time)}" y1="${ROWS[row][0] + 6}" x2="${x(time)}" y2="${ROWS[row][1] - 6}"/>`;
    const conduct = (from, to, cls) => `<line class="ld-link ${cls}" x1="${x(from)}" y1="${ROWS.AV[0]}" x2="${x(to)}" y2="${ROWS.AV[1]}"/>`;
    const block = (from, to, cls) => {
      const y2 = rowMid("AV"), x1 = x(from), x2 = x(to), y1 = ROWS.AV[0];
      const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len * 9, ny = (x2 - x1) / len * 9;
      return `<line class="ld-link ${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="ld-link ld-bar ${cls}" x1="${x2 - nx}" y1="${y2 - ny}" x2="${x2 + nx}" y2="${y2 + ny}"/>`;
    };
    const origin = (time, cls) => `<circle class="ld-origin ${cls}" cx="${x(time)}" cy="${ROWS.V[1] - 8}" r="4"/>`;

    // Model overlay: everything when the solution is shown, only the missing parts after Compare.
    if (solution || result) {
      const showP = solution ? model.p.map((_, i) => i) : result.missingP;
      const showQ = solution ? model.q.map((_, j) => j) : result.missingQ;
      const showC = solution ? model.conducted : result.missingConduct;
      const showB = solution ? model.blocked : result.missingBlock;
      showP.forEach(i => parts.push(tick(model.p[i], "A", "ld-model")));
      showQ.forEach(j => parts.push(tick(model.q[j], "V", "ld-model")));
      showC.forEach(([pi, qj]) => parts.push(conduct(model.p[pi], model.q[qj], "ld-model")));
      showB.forEach(i => parts.push(block(model.p[i], model.p[i] + .12, "ld-model")));
      if (solution) model.q.forEach((t, j) => { if (!model.conducted.some(([, mq]) => mq === j)) parts.push(origin(t, "ld-model")); });
    }
    // Student drawing.
    links.forEach((link, i) => {
      const cls = "ld-" + state("l", i);
      parts.push(link.type === "block" ? block(a[link.a], link.end, cls) : conduct(a[link.a], v[link.v], cls));
    });
    v.forEach((t, i) => {
      const cls = "ld-" + state("v", i);
      if (!links.some(link => link.type === "conduct" && link.v === i)) parts.push(origin(t, cls));
      parts.push(tick(t, "V", cls + (selected?.kind === "v" && selected.i === i ? " ld-selected" : "")));
    });
    a.forEach((t, i) => parts.push(tick(t, "A", "ld-" + state("a", i) + (selected?.kind === "a" && selected.i === i ? " ld-selected" : ""))));
    svg.innerHTML = parts.join("");

    const conducts = links.filter(link => link.type === "conduct").length;
    const sel = selected ? (selected.kind === "a"
      ? tr(` Vybraná značka v A (${fmtS(a[selected.i])}): klikni na značku ve V, nebo do řádku AV.`, ` Selected A mark (${fmtS(a[selected.i])}): click a V mark or the AV row.`)
      : tr(` Vybraná značka ve V (${fmtS(v[selected.i])}).`, ` Selected V mark (${fmtS(v[selected.i])}).`)) : "";
    $("ldraw-status").textContent = tr(`Síně ${a.length} · komory ${v.length} · převody ${conducts} · bloky ${links.length - conducts}.`,
      `Atria ${a.length} · ventricles ${v.length} · conductions ${conducts} · blocks ${links.length - conducts}.`) + sel;
    $("ldraw-undo").disabled = !history.length;
    $("ldraw-delete").disabled = !selected;
    $("ldraw-clear").disabled = !a.length && !v.length;
    $("ldraw-solution").textContent = solution ? tr("Skrýt řešení", "Hide solution") : tr("Ukázat řešení", "Show solution");
    if (!result) $("ldraw-result").hidden = true;
  }
  const fmtS = s => (language === "en" ? s.toFixed(2) : s.toFixed(2).replace(".", ",")) + " s";

  // ---------- input ----------
  const hit = (list, px) => {
    let best = -1, gap = 16;
    list.forEach((t, i) => { const d = Math.abs(x(t) - px); if (d <= gap) { gap = d; best = i; } });
    return best;
  };
  svg.addEventListener("click", event => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
    if (point.x < LEFT - 4 || point.x > W - RIGHT + 4) return;
    const row = Object.entries(ROWS).find(([, [top, bottom]]) => point.y >= top && point.y <= bottom)?.[0];
    if (!row) { selected = null; draw(); return; }
    const at = time(point.x);
    if (row === "A") {
      const i = hit(a, point.x);
      if (i >= 0) selected = selected?.kind === "a" && selected.i === i ? null : { kind: "a", i };
      else { save(); a.push(at); selected = { kind: "a", i: a.length - 1 }; changed(); return; }
      draw();
      return;
    }
    if (row === "V") {
      const i = hit(v, point.x);
      if (i < 0) { save(); v.push(at); selected = null; changed(); return; }
      if (selected?.kind === "a") {
        if (v[i] <= a[selected.i]) { flash(tr("Převod jde ze síní do komor: QRS musí být až po P.", "Conduction runs from atria to ventricles: the QRS has to come after the P.")); return; }
        save();
        links = links.filter(link => link.a !== selected.i && !(link.type === "conduct" && link.v === i));
        links.push({ type: "conduct", a: selected.i, v: i });
        selected = null;
        changed();
        return;
      }
      selected = selected?.kind === "v" && selected.i === i ? null : { kind: "v", i };
      draw();
      return;
    }
    // AV row
    if (selected?.kind !== "a") { flash(tr("Nejdřív vyber značku v řádku A.", "Select a mark in row A first.")); return; }
    save();
    links = links.filter(link => link.a !== selected.i);
    links.push({ type: "block", a: selected.i, end: Math.max(at, a[selected.i] + .04) });
    selected = null;
    changed();
  });
  const flash = message => { draw(); $("ldraw-status").textContent = message; };

  $("ldraw-case").onchange = () => { key = $("ldraw-case").value; load(); };
  $("ldraw-undo").onclick = () => {
    const last = history.pop();
    if (!last) return;
    ({ a, v, links } = JSON.parse(last));
    selected = null;
    changed();
  };
  $("ldraw-delete").onclick = () => {
    if (!selected) return;
    save();
    const { kind, i } = selected;
    if (kind === "a") {
      a.splice(i, 1);
      links = links.filter(link => link.a !== i).map(link => ({ ...link, a: link.a > i ? link.a - 1 : link.a }));
    } else {
      v.splice(i, 1);
      links = links.filter(link => !(link.type === "conduct" && link.v === i))
        .map(link => link.type === "conduct" && link.v > i ? { ...link, v: link.v - 1 } : link);
    }
    selected = null;
    changed();
  };
  $("ldraw-clear").onclick = () => { save(); a = []; v = []; links = []; selected = null; changed(); };
  $("ldraw-check").onclick = compare;
  $("ldraw-solution").onclick = () => { solution = !solution; result = null; selected = null; draw(); };
  load();
}
