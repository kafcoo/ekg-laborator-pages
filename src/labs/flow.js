import { language } from "../shared/i18n.js";

const text = (cs, en) => language === "en" ? en : cs;

const phases = [
  {
    name: text("Plnění komor", "Ventricular filling"),
    detail: text("Tlak v síních převyšuje tlak v komorách. Krev proudí otevřenými síňokomorovými chlopněmi do komor.", "Atrial pressure exceeds ventricular pressure. Blood passes through the open atrioventricular valves into the ventricles."),
    duration: 3300,
    open: [0, 1],
  },
  {
    name: text("Izovolumická kontrakce", "Isovolumetric contraction"),
    detail: text("Uzávěr síňokomorových chlopní doprovází první ozva. Tlak v komorách stoupá a objem se nemění.", "The first heart sound accompanies atrioventricular valve closure. Ventricular pressure rises at constant volume."),
    duration: 550,
    open: [],
  },
  {
    name: text("Vypuzování", "Ventricular ejection"),
    detail: text("Tlak v komorách převyšuje tlak v plicnici a v aortě. Krev opouští komory přes otevřené poloměsíčité chlopně.", "Ventricular pressure exceeds pulmonary trunk and aortic pressure. Blood leaves through the open semilunar valves."),
    duration: 1950,
    open: [2, 3],
  },
  {
    name: text("Izovolumická relaxace", "Isovolumetric relaxation"),
    detail: text("Uzávěr poloměsíčitých chlopní doprovází druhá ozva. Tlak v komorách klesá a objem se nemění.", "The second heart sound accompanies semilunar valve closure. Ventricular pressure falls at constant volume."),
    duration: 650,
    open: [],
  },
];

const valves = [
  { name: text("Trojcípá", "Tricuspid"), x: 169, y: 460, turn: -38 },
  { name: text("Mitrální", "Mitral"), x: 376, y: 314, turn: -34 },
  { name: text("Pulmonální", "Pulmonary"), x: 233, y: 368, turn: 8 },
  { name: text("Aortální", "Aortic"), x: 303, y: 355, turn: -48 },
];

const routes = [
  {
    name: text("Duté žíly → pravá síň", "Venae cavae → right atrium"),
    detail: text("Krev přitéká z těla horní i dolní dutou žílou do pravé síně.", "The superior and inferior venae cavae return blood from the body to the right atrium."),
    tone: "venous",
    pieces: [
      { path: "M64 63 C114 83 126 116 127 157 C127 211 135 241 128 279 C124 295 118 318 120 344" },
      { path: "M113 574 C115 537 113 507 111 478 C103 446 102 410 117 380" },
    ],
  },
  {
    name: text("Pravá síň → pravá komora", "Right atrium → right ventricle"),
    detail: text("Krev prochází otevřenou trojcípou chlopní do pravé komory.", "Blood passes through the open tricuspid valve into the right ventricle."),
    tone: "venous",
    phase: 0,
    pieces: [
      { path: "M125 356 C112 402 123 432 154 451 C176 466 203 477 224 493 Q251 512 269 527" },
    ],
  },
  {
    name: text("Pravá komora → plíce", "Right ventricle → lungs"),
    detail: text("Pravá komora vypuzuje krev přes pulmonální chlopeň do plicního kmene. Zobrazena je větev směrem k levé plíci.", "The right ventricle ejects blood through the pulmonary valve into the pulmonary trunk. The branch towards the left lung is shown."),
    tone: "venous",
    phase: 2,
    pieces: [
      { path: "M306 521 C267 500 244 464 227 440 C212 416 222 392 232 369 C238 348 228 311 243 267 C254 225 265 197 299 188 Q354 166 410 180" },
    ],
  },
  {
    name: text("Plicní žíly → levá síň", "Pulmonary veins → left atrium"),
    detail: text("Plicní žíly přivádějí okysličenou krev z plic do levé síně. Ukázka sleduje viditelnou žílu z levé plíce.", "Pulmonary veins carry oxygenated blood from the lungs to the left atrium. The animation follows one visible vein from the left lung."),
    tone: "arterial",
    pieces: [
      { path: "M438 256 C410 254 387 247 365 250 C349 253 340 262 326 269" },
    ],
  },
  {
    name: text("Levá síň → levá komora", "Left atrium → left ventricle"),
    detail: text("Krev prochází otevřenou mitrální chlopní do levé komory.", "Blood passes through the open mitral valve into the left ventricle."),
    tone: "arterial",
    phase: 0,
    pieces: [
      { path: "M332 261 C354 264 368 284 376 314 C383 342 397 373 404 401 Q417 453 416 505" },
    ],
  },
  {
    name: text("Levá komora → aorta", "Left ventricle → aorta"),
    detail: text("Levá komora vypuzuje krev přes aortální chlopeň. Čárkovaná část trasy v projekci probíhá za plicním kmenem.", "The left ventricle ejects blood through the aortic valve. The dashed segment runs behind the pulmonary trunk in this view."),
    tone: "arterial",
    phase: 2,
    continuous: true,
    pieces: [
      { path: "M413 482 C390 450 370 414 349 388 C331 369 317 356 303 354" },
      { path: "M303 354 C276 341 247 318 221 289 C207 271 203 254 199 237", hidden: true },
      { path: "M199 237 C185 210 193 181 208 153 C220 134 237 128 254 121 Q266 103 264 45" },
    ],
  },
];

const phaseStarts = phases.map((_, i) => phases.slice(0, i).reduce((sum, item) => sum + item.duration, 0));
const endTime = phaseStarts.at(-1) + phases.at(-1).duration;
const valveStatus = open => open ? text("Otevřená", "Open") : text("Zavřená", "Closed");

function markup() {
  const title = text("Tok krve a chlopně", "Blood flow and valves");
  return `<section class="card flow-card" aria-label="${title}">
    <h2>${title}</h2>
    <div class="flow-layout">
      <figure class="flow-figure">
        <svg class="flow-cutaway" viewBox="0 0 533 641" role="img" aria-label="${text("Řez srdcem s modelovými trasami krevního toku", "Heart cutaway showing modelled blood-flow paths")}">
          <image class="flow-art" opacity=".75" href="assets/heart-cutaway.svg" width="533" height="641"/>
          ${routes.map((route, i) => `<g class="flow-route flow-${route.tone}" data-flow-route="${i}" aria-hidden="true">
            ${route.pieces.map(({ path, hidden }) => `<path class="flow-outline${hidden ? " flow-behind" : ""}" d="${path}"/><path class="flow-path${hidden ? " flow-behind" : ""}" d="${path}"/>`).join("")}
            <g class="flow-direction"></g><g class="flow-particles"></g></g>`).join("")}
          <g class="flow-valves-visual" aria-hidden="true">
          ${valves.map(({ x, y, turn }, i) => `<g data-flow-valve="${i}" transform="translate(${x} ${y}) rotate(${turn})">
            <path d="M-13 0 H13" class="flow-closed-bar"/><path d="M-14 3 L-9 -4 M14 3 L9 -4" class="flow-open-leaflets"/>
          </g>`).join("")}</g>
          <g class="flow-labels" aria-hidden="true">
            ${[[31,326,97,331,"PS","RA"],[196,575,231,515,"PK","RV"],[490,209,336,238,"LS","LA"],[503,524,425,502,"LK","LV"]].map(([x,y,a,b,cs,en])=>
              `<path d="M${x} ${y} L${a} ${b}"/><rect x="${x-29}" y="${y-19}" width="58" height="38" rx="9"/><text x="${x}" y="${y+8}">${text(cs,en)}</text>`).join("")}
            ${[[94,494],[476,309],[191,331],[308,411]].map(([x,y],i)=>
              `<g data-valve-key="${i}"><path d="M${x} ${y} L${valves[i].x} ${valves[i].y}"/><circle cx="${x}" cy="${y}" r="17"/><text x="${x}" y="${y+8}">${i+1}</text></g>`).join("")}
          </g>
        </svg>
        <figcaption class="flow-caption">
          <label class="flow-toggle"><input type="checkbox" checked data-flow-labels> ${text("Dutiny a čísla chlopní","Chambers and valve numbers")}</label>
          <div class="flow-abbr">${text("PS a PK · pravá síň a komora / LS a LK · levá síň a komora","RA and RV · right atrium and ventricle / LA and LV · left atrium and ventricle")}</div>
          <ul class="flow-legend">
            <li class="flow-venous">${text("Odkysličená krev", "Deoxygenated blood")}</li>
            <li class="flow-arterial">${text("Okysličená krev", "Oxygenated blood")}</li>
          </ul>
          ${text("Přední pohled. Pravá strana srdce je v obraze vlevo. Šipky ukazují směr toku; část aorty je v řezu překrytá.", "Anterior view. The right side of the heart is on the left of the image. Arrows show flow direction; part of the aorta is obscured in this view.")}
          <small><a href="https://commons.wikimedia.org/wiki/File:Diagram_of_the_human_heart_(no_labels).svg">Wapcaplet, Stenemo, Jmarchn</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></small>
        </figcaption>
      </figure>
      <div class="flow-controls">
        <div class="controls flow-playback">
          <button type="button" class="primary" data-flow-play>${text("Přehrát cyklus", "Play cycle")}</button>
          <button type="button" data-flow-back aria-label="${text("Předchozí fáze", "Previous phase")}">←</button>
          <button type="button" data-flow-next aria-label="${text("Další fáze", "Next phase")}">→</button>
        </div>
        <label class="flow-phase-select" for="valves">${text("Fáze srdečního cyklu", "Cardiac cycle phase")}
          <select id="valves">${phases.map(({name}, i) => `<option value="${i}">${name}</option>`).join("")}</select>
        </label>
        <div>
          <label for="flow-position">${text("Poloha v cyklu", "Position in the cycle")}</label>
          <input type="range" id="flow-position" min="0" max="${endTime - 1}" step="1" value="0">
        </div>
        <p id="valves-copy" class="callout" aria-live="polite"></p>
        <dl class="flow-valve-status">
          ${valves.map(({ name }, i) => `<div><dt><b>${i+1}</b> ${name}</dt><dd data-flow-valve-status="${i}"></dd></div>`).join("")}
        </dl>
        <details class="flow-route-picker"><summary>${text("Sledovat konkrétní cestu krve", "Follow a specific blood-flow path")}</summary>
          <div class="flow-route-buttons" role="group" aria-label="${text("Cesty toku", "Flow paths")}">
            <button type="button" data-flow-pick="-1" aria-pressed="true">${text("Všechny aktivní cesty", "All active paths")}</button>
            ${routes.map(({name}, i) => `<button type="button" data-flow-pick="${i}" aria-pressed="false">${name}</button>`).join("")}
          </div>
          <p data-flow-route-copy aria-live="polite"></p>
        </details>
        <p class="source">${text("Výukové schéma se zpomaleným cyklem. Žilní návrat je zjednodušený a podmínky toku se v průběhu skutečného cyklu mění.", "Teaching diagram with a slowed cycle. Venous return is simplified and flow conditions vary across the real cycle.")}</p>
      </div>
    </div>
  </section>`;
}

function makeSvg(document, name, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [attribute, value] of Object.entries(attributes)) element.setAttribute(attribute, value);
  return element;
}

function routeGeometry(root, route, index) {
  const layer = root.querySelector(`[data-flow-route="${index}"]`);
  const markers = layer.querySelector(".flow-direction");
  const particles = layer.querySelector(".flow-particles");
  const pieces = [...layer.querySelectorAll(".flow-path")].map((path, i) => ({
    path, length: path.getTotalLength(), hidden: route.pieces[i].hidden,
  }));
  pieces.forEach(({ path, length, hidden }) => {
    if (hidden) return;
    const fractions = length > 175 ? [.36, .79] : [.66];
    fractions.forEach(fraction => {
      const along = length * fraction;
      const a = path.getPointAtLength(along - 1);
      const b = path.getPointAtLength(along + 1);
      const degrees = 180 * Math.atan2(b.y - a.y, b.x - a.x) / Math.PI;
      markers.append(makeSvg(root.ownerDocument, "path", {
        d: "M -11 -7 L 7 0 L -11 7 L -7 0 Z",
        transform: `translate(${b.x} ${b.y}) rotate(${degrees})`,
      }));
    });
  });
  const spans = route.continuous ? [pieces] : pieces.map(piece => [piece]);
  const streams = spans.map(span => {
    const length = span.reduce((sum, item) => sum + item.length, 0);
    const count = Math.max(2, Math.round(length / 76));
    const dots = Array.from({ length: count }, () =>
      makeSvg(root.ownerDocument, "circle", { r: 5.2 }));
    particles.append(...dots);
    return { span, length, dots };
  });
  return { layer, streams };
}

function moveParticles(streams, time, speed) {
  for (const { span, length, dots } of streams) {
    dots.forEach((dot, i) => {
      let distance = (time * speed + length * (i + .23) / dots.length) % length;
      let part = span[0];
      for (const piece of span) {
        part = piece;
        if (distance <= piece.length) break;
        distance -= piece.length;
      }
      const point = part.path.getPointAtLength(distance);
      dot.setAttribute("cx", point.x);
      dot.setAttribute("cy", point.y);
      dot.setAttribute("visibility", part.hidden ? "hidden" : "visible");
    });
  }
}

export function mountFlow(root) {
  root.innerHTML = markup();
  root.querySelector("[data-flow-labels]").onchange = e => {
    root.querySelector(".flow-labels").toggleAttribute("hidden",!e.target.checked);
    root.querySelector(".flow-abbr").hidden = !e.target.checked;
  };
  const select = root.querySelector("#valves");
  const position = root.querySelector("#flow-position");
  const play = root.querySelector("[data-flow-play]");
  const description = root.querySelector("#valves-copy");
  const routeDescription = root.querySelector("[data-flow-route-copy]");
  const valvesVisual = [...root.querySelectorAll("[data-flow-valve]")];
  const valvesStatus = [...root.querySelectorAll("[data-flow-valve-status]")];
  const routeButtons = [...root.querySelectorAll("[data-flow-pick]")];
  const paths = routes.map((route, i) => routeGeometry(root, route, i));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let time = 0, phase = -1, selectedRoute = -1, frame = 0, playing = false, previousTime = null;

  function updatePhase() {
    select.value = String(phase);
    const { name, open, detail } = phases[phase];
    description.textContent = detail;
    position.setAttribute("aria-valuetext", name);
    valvesVisual.forEach((marker, i) => marker.toggleAttribute("data-open", open.includes(i)));
    valvesStatus.forEach((label, i) => {
      root.querySelector('[data-valve-key="'+i+'"]').toggleAttribute("data-open",open.includes(i));
      label.textContent = valveStatus(open.includes(i));
      label.toggleAttribute("data-open", open.includes(i));
    });
    paths.forEach(({ layer }, i) => {
      const configured = routes[i].phase;
      const active = configured === undefined || configured === phase;
      layer.toggleAttribute("data-active", active && (selectedRoute === -1 || selectedRoute === i));
      layer.toggleAttribute("data-selected", selectedRoute === i && active);
    });
  }

  function paint() {
    const nextPhase = phaseStarts.findLastIndex(start => time >= start);
    if (nextPhase !== phase) {
      phase = nextPhase;
      updatePhase();
    }
    position.value = String(Math.floor(time));
    paths.forEach(({ layer, streams }, i) => {
      if (!layer.hasAttribute("data-active")) return;
      const speed = routes[i].phase === undefined ? .070 : .165;
      moveParticles(streams, reducedMotion.matches ? phaseStarts[phase] : time, speed);
    });
  }

  function chooseRoute(index) {
    selectedRoute = index;
    routeButtons.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.flowPick) === index)));
    routeDescription.textContent = index === -1 ? "" : routes[index].detail;
    if (phase >= 0) updatePhase();
  }

  function pause() {
    playing = false;
    previousTime = null;
    cancelAnimationFrame(frame);
    description.setAttribute("aria-live", "polite");
    play.textContent = text("Přehrát cyklus", "Play cycle");
  }

  function jump(nextPhase) {
    pause();
    chooseRoute(-1);
    time = phaseStarts[nextPhase];
    paint();
  }

  function tick(now) {
    if (!playing || !root.isConnected) {
      pause();
      return;
    }
    if (previousTime !== null) time = (time + Math.min(now - previousTime, 90)) % endTime;
    previousTime = now;
    paint();
    frame = requestAnimationFrame(tick);
  }

  play.onclick = () => {
    if (playing) {
      pause();
      return;
    }
    chooseRoute(-1);
    playing = true;
    description.setAttribute("aria-live", "off");
    play.textContent = text("Pozastavit", "Pause");
    frame = requestAnimationFrame(tick);
  };
  select.onchange = () => jump(Number(select.value));
  position.oninput = () => {
    pause();
    chooseRoute(-1);
    time = Number(position.value);
    paint();
  };
  root.querySelector("[data-flow-back]").onclick = () => jump((phase + phases.length - 1) % phases.length);
  root.querySelector("[data-flow-next]").onclick = () => jump((phase + 1) % phases.length);
  routeButtons.forEach(button => {
    button.onclick = () => {
      pause();
      const index = Number(button.dataset.flowPick);
      if (routes[index]?.phase !== undefined && routes[index].phase !== phase) {
        time = phaseStarts[routes[index].phase];
        paint();
      }
      chooseRoute(index);
      paint();
    };
  });

  paint();
  return pause;
}
