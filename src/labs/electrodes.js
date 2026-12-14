import { language } from "../shared/i18n.js";

const tr = (cs, en) => language === "en" ? en : cs;

const pigments = {
  white: ["#f8f6f0", "bílá", "white"],
  red: ["#ef645e", "červená", "red"],
  yellow: ["#f4cd4b", "žlutá", "yellow"],
  green: ["#54bc87", "zelená", "green"],
  black: ["#292934", "černá", "black"],
  brown: ["#a46c49", "hnědá", "brown"],
  blue: ["#67a6f2", "modrá", "blue"],
  orange: ["#ff9b52", "oranžová", "orange"],
  violet: ["#c18bee", "fialová", "violet"],
};

const limbs = [
  ["RA", "R", ["red"], ["white"], 36, 209, "Pravé předloktí u zápěstí.", "Right forearm near the wrist."],
  ["LA", "L", ["yellow"], ["black"], 224, 209, "Levé předloktí u zápěstí.", "Left forearm near the wrist."],
  ["RL", "N", ["black"], ["green"], 103, 398, "Pravý bérec nad kotníkem. Neutrální elektroda, například pro obvod DRL.", "Right lower leg above the ankle. Neutral electrode, for example for a DRL circuit."],
  ["LL", "F", ["green"], ["red"], 157, 398, "Levý bérec nad kotníkem.", "Left lower leg above the ankle."],
];

const chest = [
  ["V1", "C1", ["white", "red"], ["brown", "red"], 145, 167, "4. mezižebří při pravém okraji hrudní kosti.", "Fourth intercostal space at the right sternal border."],
  ["V2", "C2", ["white", "yellow"], ["brown", "yellow"], 205, 167, "4. mezižebří při levém okraji hrudní kosti.", "Fourth intercostal space at the left sternal border."],
  ["V3", "C3", ["white", "green"], ["brown", "green"], 240, 187, "V polovině spojnice V2 a V4. Nejdřív najdi V4.", "Halfway between V2 and V4. Locate V4 first."],
  ["V4", "C4", ["white", "brown"], ["brown", "blue"], 275, 207, "5. mezižebří v levé medioklavikulární čáře, svisle pod středem klíční kosti.", "Fifth intercostal space on the left midclavicular line, directly below the midpoint of the clavicle."],
  ["V5", "C5", ["white", "black"], ["brown", "orange"], 337, 207, "Levá přední axilární čára, vodorovně v úrovni V4.", "Left anterior axillary line, horizontally level with V4."],
  ["V6", "C6", ["white", "violet"], ["brown", "violet"], 399, 207, "Levá střední axilární čára, vodorovně v úrovni V4 a V5. Místo je na boku hrudníku.", "Left midaxillary line, horizontally level with V4 and V5. This site is on the side of the chest."],
];

const points = [...limbs, ...chest];
const byCode = Object.fromEntries(points.map(point => [point[0], point]));
const reference = ["RA", "LA", "LL"];
export const electrodeLeads = {
  I: ["LA", ["RA"]], II: ["LL", ["RA"]], III: ["LL", ["LA"]],
  aVR: ["RA", ["LA", "LL"]], aVL: ["LA", ["RA", "LL"]], aVF: ["LL", ["RA", "LA"]],
  "−aVR": [["LA", "LL"], ["RA"]],
  ...Object.fromEntries(chest.map(([code]) => [code, [code, reference]])),
};

const anatomy = `
<svg viewBox="0 0 260 435" aria-hidden="true">
  <defs>
    <linearGradient id="el-body" x2="1" y2="0">
      <stop stop-color="#b68172"/><stop offset=".45" stop-color="#eac2aa"/><stop offset="1" stop-color="#b27c70"/>
    </linearGradient>
  </defs>
  <g class="electrode-contour" fill="url(#el-body)">
    <path d="M108 43 Q106 32 111 19 Q116 10 128 8 Q143 6 151 19 Q156 29 153 43 Q158 41 156 49 Q153 54 150 54 Q147 62 142 66 L143 78 Q155 86 178 88 Q200 93 204 115 L207 138 Q213 162 215 174 L226 204 Q232 207 234 217 L237 231 Q236 239 231 233 L227 227 L229 246 Q227 251 223 246 L217 231 L215 239 Q210 243 209 235 L207 222 L205 214 Q197 188 188 170 L181 144 Q175 163 174 184 L179 221 Q182 245 176 271 L169 307 L166 327 Q169 349 164 368 L163 392 Q165 404 175 418 Q178 427 169 429 L152 429 Q145 427 146 417 L148 399 L142 367 Q137 348 140 326 L134 267 Q130 261 126 267 L120 326 Q123 348 118 367 L112 399 L114 417 Q115 427 108 429 L91 429 Q82 427 85 418 Q95 404 97 392 L96 368 Q91 349 94 327 L91 307 L84 271 Q78 245 81 221 L86 184 Q85 163 79 144 L72 170 Q63 188 55 214 L53 222 L51 235 Q50 243 45 239 L43 231 L37 246 Q33 251 31 246 L33 227 L29 233 Q24 239 23 231 L26 217 Q28 207 34 204 L45 174 Q47 162 53 138 L56 115 Q60 93 82 88 Q105 86 117 78 L118 66 Q113 62 110 54 Q107 54 104 49 Q102 41 108 43 Z"/>
  </g>
  <g class="electrode-body-detail">
    <path d="M114 34 L121 33 M139 33 L146 34 M130 37 L127 48 L132 48 M124 55 Q130 57 136 55 M118 65 Q130 74 142 65 M119 80 L130 91 L141 80 M67 107 Q89 89 128 100 M132 100 Q171 89 193 107"/>
    <path d="M80 132 Q103 145 129 135 Q157 145 181 132 M129 103 L129 147 M84 158 Q96 174 94 193 M176 158 Q164 174 166 193 M106 182 Q111 193 113 209 M154 182 Q149 193 147 209 M127 199 q3 -4 6 0 M93 225 Q113 228 126 258 M167 225 Q147 228 134 258 M93 322 Q104 313 117 322 M143 322 Q156 313 167 322"/>
    <path d="M50 169 Q57 176 66 174 M210 169 Q203 176 194 174 M102 338 Q106 361 103 390 M158 338 Q154 361 157 390"/>
  </g>
  <path class="electrode-zoom-outline" d="M88 101 H172 V158 H88 Z"/>
</svg>`;

const ribLevels = [70, 96, 123, 151, 181, 222, 243];
const ribs = ribLevels.map(y => `
  <path d="M163 ${y} C144 ${y - 5} 138 ${y - 11} 109 ${y - 15} Q75 ${y - 19} 40 ${y - 48}
           M187 ${y} C208 ${y - 5} 227 ${y - 11} 267 ${y - 7} Q330 ${y - 4} 403 ${y - 37}"/>`).join("");

const thorax = `
<svg viewBox="0 0 460 288" aria-hidden="true">
  <defs>
    <linearGradient id="el-thorax" x2="1" y2="0">
      <stop stop-color="#976e65"/><stop offset=".35" stop-color="#c89180"/>
      <stop offset=".58" stop-color="#e5b59e"/><stop offset="1" stop-color="#9f7167"/>
    </linearGradient>
    <radialGradient id="el-light">
      <stop stop-color="#f6d3ba" stop-opacity=".85"/><stop offset="1" stop-color="#f6d3ba" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="el-chest-clip"><path d="M28 259 L28 100 Q32 42 79 37 L135 23 Q154 16 153 0 H201 Q204 20 227 24 L338 40 Q403 45 432 99 L432 259 Q377 283 270 279 H174 Q76 281 28 259Z"/></clipPath>
  </defs>
  <g clip-path="url(#el-chest-clip)">
    <path fill="url(#el-thorax)" d="M18 0H436V288H18Z"/>
    <ellipse cx="227" cy="127" rx="194" ry="113" fill="url(#el-light)"/>
    <path fill="#8f5755" opacity=".23" d="M170 112 Q124 88 68 107 Q57 159 84 179 Q129 207 163 164Z M188 111 Q236 84 312 103 Q344 133 317 175 Q251 207 190 166Z M350 93 Q390 102 421 120 V264 L379 282 Q367 193 350 93Z"/>
    <g class="electrode-bones">
      <path d="M166 64 Q134 44 107 49 Q83 51 60 59 M184 64 Q231 38 274 48 Q307 56 332 61" stroke-width="10"/>
      ${ribs}
      <path class="electrode-sternum" d="M161 65 Q175 72 188 65 L192 85 L187 98 L191 182 L181 208 L175 224 L168 209 L158 182 L162 98 L157 85Z"/>
      <path d="M160 96 H189" stroke-width="2"/>
    </g>
    <g class="electrode-body-detail">
      <path d="M48 91 Q68 97 75 119 M326 85 Q355 99 365 134 M59 173 Q107 198 158 173 M191 174 Q257 203 318 174 M157 223 Q121 247 80 239 M191 224 Q236 248 289 243 M426 131 Q409 113 389 105"/>
    </g>
  </g>
  <path class="electrode-contour" fill="none" d="M28 259 L28 100 Q32 42 79 37 L135 23 Q154 16 153 0 M201 0 Q204 20 227 24 L338 40 Q403 45 432 99 L432 259"/>
  <g class="electrode-landmarks">
    <path d="M175 96 h-38 M175 96 v-15 M275 49 V227 M337 92 V227 M399 111 V227 M267 207 H411"/>
    <text x="129" y="100" text-anchor="end">${tr("II. žebro", "Rib 2")}</text>
    <text x="117" y="169" text-anchor="end">4.</text>
    <text x="223" y="213" text-anchor="end">5.</text>
    <text x="275" y="247" text-anchor="middle">${tr("MK", "MC")}</text>
    <text x="337" y="247" text-anchor="middle">${tr("PA", "AA")}</text>
    <text x="399" y="247" text-anchor="middle">${tr("SA", "MA")}</text>
  </g>
</svg>`;

const colorsFor = (point, system) => point[system === "IEC" ? 2 : 3];
const codeFor = (point, system) => point[system === "IEC" ? 1 : 0];
const positionFor = point => tr(point[6], point[7]);
const swatch = (point, system) => {
  const tones = colorsFor(point, system).map(name => pigments[name][0]);
  return `style="--wire:${tones[0]};--stripe:${tones.at(-1)}"`;
};

function mapPoints(data, width, height) {
  return data.map(point => `
    <button class="electrode-pin" type="button" data-electrode="${point[0]}"
      style="--x:${100 * point[4] / width}%;--y:${100 * point[5] / height}%">
      <span class="electrode-pin-dot" aria-hidden="true"></span>
      <span class="electrode-pin-label" aria-hidden="true"></span>
    </button>`).join("");
}

function randomDeck() {
  const deck = points.map(point => point[0]);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function mountElectrodes(root) {
  if (!root) return;
  const axisLead = root.closest(".stack")?.querySelector("#lead-active") ?? document.querySelector("#lead-active");
  const source = `<p class="source">${tr("Podklady", "Sources")} · ECG acquisition HW, ${tr("s.", "pp.")} 62–67 ·
    <a href="https://www.jacc.org/doi/10.1016/j.jacc.2007.01.024">AHA</a> ·
    <a href="https://standards.theiteh.com/catalog/standards/iec/07fdf12a-07ca-436b-b4db-13c957bd6b8c/iec-60601-2-27-2011">IEC 60601-2-27, ${tr("tab.", "table")} 201.102</a></p>`;
  root.innerHTML = `<section class="card electrode-studio">
    <h2>${tr("10 elektrod a 12 svodů", "10 electrodes and 12 leads")}</h2>
    <p class="electrode-intro">${tr("Vyber elektrodu pro její polohu a značení. Výběrem svodu zvýrazníš elektrody, ze kterých se vypočítá.", "Select an electrode to inspect its location and label. Select a lead to highlight the electrodes from which it is derived.")}</p>
    <div class="electrode-controls">
      <label for="electrode-system">${tr("Značení kabelů", "Cable markings")}
        <select id="electrode-system"><option value="IEC">IEC · ${tr("Evropa", "Europe")}</option><option value="AHA">AHA · USA</option></select>
      </label>
      <label for="electrode-lead">${tr("Zapojení svodu", "Lead connections")}
        <select id="electrode-lead"><option value="">${tr("Všechny elektrody", "All electrodes")}</option>
          ${Object.keys(electrodeLeads).map(lead => `<option value="${lead}">${lead}</option>`).join("")}</select>
      </label>
      <label class="electrode-landmark-toggle"><input type="checkbox" checked> ${tr("Anatomické vodicí čáry", "Anatomical guides")}</label>
      <button type="button" class="electrode-practice-toggle" aria-pressed="false">${tr("Procvičit umístění", "Practise placement")}</button>
    </div>
    <div class="electrode-practice callout" hidden>
      <p class="electrode-prompt" aria-live="polite"></p>
      <div class="electrode-quiz-actions">
        <button type="button" class="electrode-reveal">${tr("Ukázat místo", "Reveal location")}</button>
        <button type="button" class="electrode-next primary">${tr("Další elektroda", "Next electrode")}</button>
      </div>
    </div>
    <div class="electrode-layout">
      <figure class="electrode-figure">
        <figcaption><strong>${tr("Končetinové elektrody", "Limb electrodes")}</strong><span>${tr("Pohled zepředu", "Front view")}</span></figcaption>
        <div class="electrode-stage electrode-stage-body">
          <div class="electrode-sides"><span>${tr("Pravá", "Right")}</span><span>${tr("Levá", "Left")}</span></div>
          ${anatomy}${mapPoints(limbs, 260, 435)}
        </div>
      </figure>
      <figure class="electrode-figure">
        <figcaption><strong>${tr("Hrudní elektrody", "Chest electrodes")}</strong><span>${tr("Zvětšený hrudník a levý bok", "Close-up of chest and left side")}</span></figcaption>
        <div class="electrode-stage electrode-stage-chest">
          ${thorax}${mapPoints(chest, 460, 288)}
        </div>
        <p class="electrode-landmark-copy">${tr("MK · medioklavikulární, PA · přední axilární, SA · střední axilární čára.", "MC · midclavicular, AA · anterior axillary, MA · midaxillary line.")}</p>
      </figure>
    </div>
    <div class="electrode-results">
      <div class="electrode-detail" aria-live="polite"></div>
      <div class="electrode-equation" aria-live="polite"></div>
    </div>
    <details class="electrode-placement">
      <summary>${tr("Jak najít čtvrté mezižebří a zakreslit V4 až V6", "Finding the fourth intercostal space and placing V4 to V6")}</summary>
      <p>${tr("Úhel hrudní kosti je hmatný přechod mezi její rukojetí a tělem. Vedle něj je druhé žebro. Mezera pod ním je druhé mezižebří. Pokračuj po okraji hrudní kosti dolů ke čtvrtému mezižebří pro V1 a V2. Najdi V4 v pátém mezižebří pod středem levé klíční kosti. V5 a V6 umísti v úrovni V4 vodorovně směrem k boku.", "The sternal angle is the palpable joint between the manubrium and body of the sternum. It marks the second rib, with the second intercostal space beneath it. Count down alongside the sternum to the fourth space for V1 and V2. Find V4 in the fifth space below the middle of the left clavicle. Position V5 and V6 horizontally towards the side at V4’s level.")}</p>
      <p>${tr("Končetinové elektrody jsou zde znázorněné poblíž zápěstí a kotníků. Označení kabelů kontroluj podle kódu. Způsob barevného značení na konektoru se může mezi sadami lišit.", "Limb electrodes are shown near the wrists and ankles. Identify the wires by their codes. The way colours are applied to connectors can vary between cable sets.")}</p>
    </details>
    ${source}
  </section>`;

  const find = name => root.querySelector(name);
  const pins = [...root.querySelectorAll(".electrode-pin")];
  const systemSelect = find("#electrode-system");
  const leadSelect = find("#electrode-lead");
  const practice = find(".electrode-practice");
  const toggle = find(".electrode-practice-toggle");
  const reveal = find(".electrode-reveal");
  const next = find(".electrode-next");
  const detail = find(".electrode-detail");
  const equation = find(".electrode-equation");
  let selected = leadSelect.querySelector(`option[value="${axisLead?.value ?? ""}"]`)?.value || "II";
  let activeElectrode = electrodeLeads[selected]?.[0] ?? "V1";
  if(Array.isArray(activeElectrode)) activeElectrode=activeElectrode[0];
  let deck = [];
  let round = 0;
  let correct = 0;
  let feedback = "";
  let answered = false;
  let practicing = false;

  function chip(code, system) {
    const point = byCode[code];
    return `<span class="electrode-chip"><i ${swatch(point, system)}></i>${codeFor(point, system)}</span>`;
  }

  function draw() {
    const system = systemSelect.value;
    const lead = electrodeLeads[selected];
    const [positive, negative] = lead ? [[lead[0]].flat(), lead[1]] : [[], []];
    const hidden = practicing && round < deck.length;
    const highlight = hidden ? (answered ? deck[round] : "") : activeElectrode;
    leadSelect.value = selected;
    leadSelect.disabled = practicing;
    practice.hidden = !practicing;
    detail.hidden = practicing;
    equation.hidden = practicing;
    find(".electrode-placement").hidden = practicing;
    const prompt = find(".electrode-prompt");
    if (practicing) {
      const current = byCode[deck[round]];
      const target = current ? codeFor(current, system) : "";
      const instructions = current
        ? tr(`Vyber místo pro ${target}. ${round + 1} z ${deck.length}.`, `Choose the location of ${target}. ${round + 1} of ${deck.length}.`)
        : tr(`Správně napoprvé ${correct} z ${deck.length}.`, `Correct on the first attempt ${correct} of ${deck.length}.`);
      prompt.textContent = feedback ? `${instructions} ${feedback}` : instructions;
      reveal.disabled = !current || answered;
      next.disabled = Boolean(current && !answered);
      next.textContent = current ? tr("Další elektroda", "Next electrode") : tr("Opakovat", "Try again");
    }
    for (const pin of pins) {
      const code = pin.dataset.electrode;
      const point = byCode[code];
      const label = codeFor(point, system);
      const tones = colorsFor(point, system).map(name => pigments[name][0]);
      const visibleCode = !hidden || answered && highlight === code;
      pin.style.setProperty("--wire", tones[0]);
      pin.style.setProperty("--stripe", tones.at(-1));
      pin.classList.toggle("electrode-pin-hidden", !visibleCode);
      pin.classList.toggle("electrode-pin-muted", !practicing && !!lead && !positive.includes(code) && !negative.includes(code) && code !== "RL" && code !== activeElectrode);
      const sign = practicing ? "" : positive.includes(code) ? "+" : negative.includes(code) ? "−" : "";
      pin.classList.toggle("electrode-pin-linked", Boolean(sign));
      pin.setAttribute("aria-pressed", String(highlight === code));
      const pole = sign === "+" ? tr("kladná složka", "positive input") : tr("záporná složka", "negative input");
      pin.setAttribute("aria-label", visibleCode ? `${label}${sign ? " · " + pole : ""} · ${positionFor(point)}` : positionFor(point));
      pin.querySelector(".electrode-pin-label").textContent = visibleCode ? label + sign : "";
    }
    if (!practicing) {
      const point = byCode[activeElectrode];
      const colorNames = colorsFor(point, system).map(name => tr(pigments[name][1], pigments[name][2])).join(" / ");
      detail.innerHTML = `<h3>${chip(point[0], system)} <span class="electrode-alt-code">${system === "IEC" ? "AHA " + point[0] : "IEC " + point[1]}</span></h3>
        <p>${positionFor(point)}</p><p class="electrode-wire-note">${tr("Barva kabelu", "Wire colour")} · ${colorNames}</p>`;
      const chips = codes => `${codes.length > 1 ? tr("Průměr", "Mean") + " " : ""}${codes.map(code => chip(code, system)).join(" ")}`;
      const isChestLead = selected.startsWith("V");
      equation.innerHTML = lead ? `<h3>${tr("Svod", "Lead")} ${selected}</h3>
        <div class="electrode-signal"><b>+</b> <span>${chips(positive)}</span></div>
        <div class="electrode-signal"><b>−</b> <span>${chips(negative)}${isChestLead ? ` <small>${tr("Wilsonova svorka", "Wilson central terminal")}</small>` : ""}</span></div>
        <p class="electrode-wire-note">${chip("RL", system)} ${tr("je neutrální elektroda pro snímací obvod.", "is the neutral electrode for the acquisition circuit.")}</p>`
        : `<h3>${tr("Všech deset míst", "All ten sites")}</h3><p>${tr("Šest hrudních a čtyři končetinové elektrody. Svod je rozdíl potenciálů.", "Six chest and four limb electrodes. A lead measures a potential difference.")}</p>`;
    }
  }

  let tried = false;
  function startRound() {
    deck = randomDeck();
    round = 0;
    correct = 0;
    tried = false;
    answered = false;
    feedback = "";
  }

  for (const pin of pins) {
    pin.addEventListener("click", () => {
      const code = pin.dataset.electrode;
      if (!practicing) {
        activeElectrode = code;
      } else if (deck[round] && !answered) {
        if (code === deck[round]) {
          if (!tried) correct++;
          answered = true;
          feedback = tr("Správně.", "Correct.");
        } else {
          tried = true;
          feedback = tr(`Zkus jiné místo. Vybral jsi: ${positionFor(byCode[code])}`, `Try a different site. You selected: ${positionFor(byCode[code])}`);
        }
      }
      draw();
    });
  }
  toggle.addEventListener("click", () => {
    practicing = !practicing;
    toggle.setAttribute("aria-pressed", String(practicing));
    toggle.textContent = practicing ? tr("Ukončit procvičování", "End practice") : tr("Procvičit umístění", "Practise placement");
    if (practicing) startRound();
    draw();
  });
  reveal.addEventListener("click", () => {
    answered = true;
    feedback = positionFor(byCode[deck[round]]);
    draw();
    next.focus();
  });
  next.addEventListener("click", () => {
    if (round === deck.length) startRound();
    else {
      round++;
      feedback = "";
      answered = false;
      tried = false;
    }
    draw();
    if (next.disabled) pins[0].focus();
  });
  systemSelect.addEventListener("change", draw);
  leadSelect.addEventListener("change", () => {
    selected = leadSelect.value;
    const linked = electrodeLeads[selected];
    if (linked) activeElectrode = [linked[0]].flat()[0];
    if (axisLead && Array.from(axisLead.options).some(option => option.value === selected)) {
      axisLead.value = selected;
      axisLead.dispatchEvent(new Event("change"));
    } else draw();
  });
  axisLead?.addEventListener("change", () => {
    selected = axisLead.value;
    draw();
  });
  root.closest(".stack")?.querySelector("#lead-order")?.addEventListener("change", () => {
    if (!axisLead || !Object.hasOwn(electrodeLeads, selected) || selected.startsWith("V")) return;
    selected = axisLead.value;
    draw();
  });
  find(".electrode-landmark-toggle input").addEventListener("change", event => {
    root.classList.toggle("electrode-hide-landmarks", !event.target.checked);
  });
  draw();
}
