import { channels } from "./engine.js";
import { configAt, step } from "./model.js";

const chambers = [
  {
    key: "LV",
    inlet: "MV",
    outlet: "AV",
    name: ["Levá komora", "Left ventricle"],
    valves: [
      ["mitrální", "mitral"],
      ["aortální", "aortic"],
    ],
  },
  {
    key: "RV",
    inlet: "TV",
    outlet: "PV",
    name: ["Pravá komora", "Right ventricle"],
    valves: [
      ["trojcípá", "tricuspid"],
      ["plicnicová", "pulmonary"],
    ],
  },
];
const ventricular = new Set(["v", "pvc", "vt"]);
const valveStates = [0, 2, 0, 1, 0];
// Cardiac output is a mean over whole consecutive cycles spanning at least this
// long. One cycle scaled to a minute is wrong for uneven rhythms (a premature
// beat or the pause after it would give 2 or 9 l/min).
export const outputWindow = 3000;

function upperBound(entries, value, key) {
  let lo = 0,
    hi = entries.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (entries[mid][key] <= value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// The one-way valve model delivers forward flow or exactly zero.
export function indexCycles(frame) {
  const { start, data, ev, log } = frame;
  const beats = ev.filter((e) => ventricular.has(e.kind));
  const vf = log.filter((e) => e.c.rh === 4);
  return chambers.map(({ key, inlet, outlet }) => {
    const input = data[channels.indexOf(inlet + " ml/s")];
    const output = data[channels.indexOf(outlet + " ml/s")];
    const volume = data[channels.indexOf(key + " ml")];
    const changes = [];
    let last = -1;
    for (let i = 0; i < output.length; i++) {
      const state = Number(input[i] > 0) + 2 * Number(output[i] > 0);
      if (state !== last) changes.push({ state, i, t: start + i * step });
      last = state;
    }
    const cycles = [];
    for (let j = 0; j < changes.length; j++) {
      const eject = changes[j];
      // A change in the inlet alone is not a second ejection.
      if (!(eject.state & 2) || (changes[j - 1]?.state & 2)) continue;
      const closure = changes[j - 1];
      const hasStart = closure?.state === 0 && changes[j - 2]?.state === 1;
      const beginning = hasStart ? closure.t : eject.t;
      const end = changes[j + 3];
      const nextEject = changes[j + 4];
      const cycle = { start: beginning, status: "irregular" };
      cycles.push(cycle);
      if (eject.state === 3 || changes[j + 1]?.state === 3) {
        cycle.reason = "overlap";
        continue;
      }
      if (!hasStart) {
        if (j < 2) cycle.status = "incomplete";
        if (closure?.state === 1)
          cycle.reason = "noGap";
        continue;
      }
      const sequence = changes.slice(j - 1, j + 4);
      if (!sequence.every((e, i) => e.state === valveStates[i])) {
        if (end?.state === 2 || end?.state === 3) cycle.reason = "noGap";
        else if (end?.state === 0 && nextEject?.state === 1)
          cycle.reason = "split";
        continue;
      }
      if (!nextEject) {
        cycle.status = "incomplete";
        continue;
      }
      // Require exactly one intervening ventricular activation and no VF.
      if (nextEject.state === 1) cycle.reason = "split";
      if (
        nextEject.state !== 2 ||
        configAt(log, beginning)?.rh === 4 ||
        (vf[upperBound(vf, beginning, "t")]?.t ?? Infinity) <= nextEject.t ||
        upperBound(beats, nextEject.t, "t") -
          upperBound(beats, eject.t, "t") !==
          1
      )
        continue;

      const edv = volume[closure.i];
      const esv = volume[changes[j + 1].i];
      if (
        !Number.isFinite(edv) ||
        !Number.isFinite(esv) ||
        esv <= 0 ||
        edv <= esv
      )
        continue;
      let peak = 0,
        peakTime = eject.t;
      for (let k = eject.i; k < changes[j + 1].i; k++) {
        if (output[k] > peak) {
          peak = output[k];
          peakTime = start + k * step;
        }
      }
      // V–V ends at the activation preceding this outflow. Its
      // duration can differ substantially from the following cycle.
      const k = upperBound(beats, eject.t, "t") - 1;
      const beat = beats[k];
      const rr = beat && "interval" in beat
        ? beat.interval
        : k > 0 ? beat.t - beats[k - 1].t : null;
      const artery = key === "LV" ? "Ao" : "PA";
      const pressure = data[channels.indexOf(artery + " mmHg")];
      // The first sample with flow already includes Zc*Q. Compare only
      // zero-outflow samples, requiring a witnessed closure in this frame.
      let first = eject.i;
      while (first > 0 && output[first - 1] === 0) first--;
      const last = eject.i - 1;
      const decay = first > 0 && first < last ? {
        from: pressure[first], to: pressure[last],
        duration: (last - first) * step,
      } : null;
      Object.assign(cycle, {
        rr,
        decay,
        bonus: beat?.bonus ?? 0,
        openingPressure: pressure[eject.i],
        peak,
        peakTime,
        co: null,
        status: "complete",
        end: end.t,
        boundaries: sequence.map((e) => e.t),
        edv,
        esv,
        sv: edv - esv,
        ef: ((edv - esv) / edv) * 100,
      });
    }
    // Minute output: stroke volumes of consecutive complete cycles around this
    // one (first the preceding ones, then the following ones at the start of a
    // recording), divided by their total duration. Null when the chain is
    // shorter than the window or contains an irregular cycle.
    const contiguous = (a, b) => a.status === "complete" && b.status === "complete" && a.end === b.start;
    cycles.forEach((cycle, k) => {
      if (cycle.status !== "complete") return;
      let first = k,
        last = k,
        span = cycle.end - cycle.start,
        ejected = cycle.sv;
      while (span < outputWindow && first > 0 && contiguous(cycles[first - 1], cycles[first])) {
        first--;
        span += cycles[first].end - cycles[first].start;
        ejected += cycles[first].sv;
      }
      while (span < outputWindow && last + 1 < cycles.length && contiguous(cycles[last], cycles[last + 1])) {
        last++;
        span += cycles[last].end - cycles[last].start;
        ejected += cycles[last].sv;
      }
      cycle.co = span >= outputWindow ? (60 * ejected) / span : null;
    });
    return cycles;
  });
}

export function cycleAt(frame, cycles, time) {
  if (configAt(frame.log, time)?.rh === 4) return { status: "vf" };
  if (time < frame.start || time > frame.end) return { status: "incomplete" };
  const n = upperBound(cycles, time, "start");
  const current = cycles[n - 1];
  if (current?.status === "complete") return current;
  const previous = cycles[n - 2];
  if (
    current?.status === "incomplete" &&
    previous?.status === "complete" &&
    !frame.log.some((e) => e.t >= previous.end && e.t <= time && e.c.rh === 4)
  ) {
    return previous;
  }
  return current ?? { status: "incomplete" };
}

const cycleCache = new WeakMap();
export function chamberCycle(frame, side, t) {
  if (!cycleCache.has(frame)) cycleCache.set(frame, indexCycles(frame));
  return cycleAt(frame, cycleCache.get(frame)[side], t);
}

export function mountCycle(root, tr, seek) {
  const phaseNames = [
    tr("Izovolumická kontrakce", "Isovolumetric contraction"),
    tr("Ejekce", "Ejection"),
    tr("Izovolumická relaxace", "Isovolumetric relaxation"),
    tr("Plnění", "Filling"),
  ];
  const messages = {
    waiting: tr(
      "Čekám na dokončení výpočtu…",
      "Waiting for the computed data…",
    ),
    incomplete: tr(
      "V tomto okně zatím chybí úplný cyklus.",
      "A complete cycle is not yet available in this window.",
    ),
    irregular: tr(
      "V tomto místě model nedal souvislou posloupnost čtyř fází.",
      "The model did not produce an uninterrupted four-phase sequence here.",
    ),
    overlap: tr(
      "Přítok a výtok komory se v modelu krátce překrývají. Čtyři oddělené fáze nelze určit.",
      "Ventricular inflow and outflow briefly overlap in the model. Four separate phases cannot be identified.",
    ),
    noGap: tr(
      "Mezi plněním a ejekcí není na mřížce 2 ms vzorek s oběma chlopněmi zavřenými. Čtyři fáze nelze rozlišit.",
      "No sample on the 2 ms grid has both valves closed between filling and ejection. Four phases cannot be resolved.",
    ),
    split: tr(
      "Plnění se před další ejekcí přerušilo a znovu začalo. Tento cyklus nemá jednoduché čtyři fáze.",
      "Filling stopped and resumed before the next ejection. This cycle has more than four phases.",
    ),
    vf: tr(
      "Při komorové fibrilaci model nevytváří cyklus koordinované ejekce.",
      "The ventricular fibrillation model has no coordinated ejection cycle.",
    ),
  };
  const number = new Intl.NumberFormat(tr("cs-CZ", "en"), {
    maximumFractionDigits: 1,
  });
  const volume = (value) => number.format(value) + " ml";
  root.innerHTML = `
    <style>
      :is(#s-cycle,#s-volCycle) .cy-intro, :is(#s-cycle,#s-volCycle) .cy-empty { color: var(--muted); margin: 0.6rem 0; }
      :is(#s-cycle,#s-volCycle) .cy-panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(19rem, calc(50% - .5rem))), 1fr)); gap: .75rem; }
      :is(#s-cycle,#s-volCycle) .cy-panel { display: grid; align-content: start; gap: .55rem; min-width: 0; padding: .8rem; border: 1px solid var(--line, #8885); border-radius: .75rem; }
      :is(#s-cycle,#s-volCycle) .cy-head { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: .15rem .5rem; }
      :is(#s-cycle,#s-volCycle) .cy-head strong { font-size: .95rem; }
      :is(#s-cycle,#s-volCycle) .cy-head small { color: var(--muted); font-variant-numeric: tabular-nums; }
      :is(#s-cycle,#s-volCycle) .cy-bar { position: relative; display: flex; height: .55rem; overflow: hidden; border-radius: .3rem; background: var(--line, #8885); }
      :is(#s-cycle,#s-volCycle) .cy-bar i { width: var(--width); background: var(--phase); }
      :is(#s-cycle,#s-volCycle) .cy-bar b { position: absolute; top: 0; bottom: 0; left: var(--cursor, 0%); transform: translateX(-50%); width: 3px; background: var(--ink); }
      :is(#s-cycle,#s-volCycle) [data-phase="0"] { --phase: #de943c; }
      :is(#s-cycle,#s-volCycle) [data-phase="1"] { --phase: #dd6382; }
      :is(#s-cycle,#s-volCycle) [data-phase="2"] { --phase: #a589d9; }
      :is(#s-cycle,#s-volCycle) [data-phase="3"] { --phase: #4eaeb5; }
      :is(#s-cycle,#s-volCycle) .cy-phases { display: grid; gap: .22rem; }
      :is(#s-cycle,#s-volCycle) .cy-phases button { display: grid; grid-template-columns: minmax(0,1fr) auto; align-items: center; gap: .12rem .45rem; width: 100%; padding: .35rem .5rem; border-inline-start: .2rem solid var(--phase); text-align: start; font-size: .82rem; }
      :is(#s-cycle,#s-volCycle) .cy-phases button[aria-current="true"] { background: color-mix(in srgb, var(--phase) 19%, transparent); }
      :is(#s-cycle,#s-volCycle) .cy-phases button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
      :is(#s-cycle,#s-volCycle) .cy-phases small { color: var(--muted); font-weight: normal; grid-column: 1 / -1; }
      :is(#s-cycle,#s-volCycle) .cy-phases b { white-space: nowrap; font-variant-numeric: tabular-nums; }
      :is(#s-cycle,#s-volCycle) .cy-metrics { display: flex; flex-wrap: wrap; gap: .25rem .75rem; margin: 0; font-size: .82rem; }
      :is(#s-cycle,#s-volCycle) .cy-metrics div { display: flex; gap: .28rem; }
      :is(#s-cycle,#s-volCycle) .cy-metrics dt { color: var(--muted); }
      :is(#s-cycle,#s-volCycle) .cy-peak {width:100%;font-size:12px;white-space:normal;overflow-wrap:anywhere;line-height:1.35}
      :is(#s-cycle,#s-volCycle) .cy-metrics dd { margin: 0; font-weight: 650; }
    </style>
    <p class="cy-intro">${tr(
      "Fáze určuje průtok v modelu. Vyber fázi pro skok na okamžik, kdy se chlopeň otevřela nebo uzavřela. Čára značí polohu kurzoru. Předchozí V–V je odstup komorových aktivací končící aktivací před výtokem.",
      "Model flow defines the phases. Select a phase to jump to the valve opening or closure that starts it. The line marks the cursor. The preceding V–V interval ends at the ventricular event before outflow.",
    )}</p>
    <div class="cy-panels"></div>`;
  const panels = root.querySelector(".cy-panels");
  panels.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-time]");
    if (button) seek(Number(button.dataset.time));
  });

  const views = [];
  function panel(n) {
    if (views[n]) return views[n];
    const el = document.createElement("section");
    el.className = "cy-panel";
    panels.append(el);
    const branch = n < 2 ? "A" : "B";
    const chamber = chambers[n % 2];
    const title = branch + " · " + tr(...chamber.name);
    return (views[n] = { el, title, chamber });
  }

  function display(view, cycle, time) {
    const { el, title, chamber } = view;
    const complete = cycle.status === "complete";
    if (
      view.status !== cycle.status ||
      view.cycle?.reason !== cycle.reason ||
      (complete && view.cycle !== cycle)
    ) {
      const peakFocused = document.activeElement === el.querySelector(".cy-peak");
      const focus = el.contains(document.activeElement)
        ? document.activeElement.dataset.phase
        : null;
      view.status = cycle.status;
      view.cycle = cycle;
      view.active = null;
      view.buttons = [];
      view.cursor = null;
      view.interval = null;
      view.previous = null;
      const heading = (value) =>
        `<div class="cy-head"><strong>${title}</strong>${value}</div>`;
      if (!complete) {
        el.innerHTML =
          heading("") +
          `<small class="cy-empty">${messages[cycle.status === "irregular" && cycle.reason ? cycle.reason : cycle.status]}</small>`;
        return;
      }

      const { boundaries, start, end, edv, esv, sv, ef } = cycle;
      const total = end - start;
      const d = cycle.decay;
      const decay = d
        ? `<small class="cy-decay">${tr("Před výtokem", "Before outflow")} · ${number.format(d.from)} → ${number.format(d.to)} mmHg / ${number.format(d.duration)} ms</small>`
        : "";
      const bonus = cycle.bonus
        ? `<small class="cy-pesp">${tr("Potenciace po PVC", "Post-PVC potentiation")} · +${number.format(cycle.bonus)} %</small>`
        : "";
      const [inlet, outlet] = chamber.valves.map((names) => tr(...names));
      const transitions = [
        tr("Zavírá se " + inlet + " chlopeň", "The " + inlet + " valve closes"),
        tr(
          "Otevírá se " + outlet + " chlopeň",
          "The " + outlet + " valve opens",
        ),
        tr(
          "Zavírá se " + outlet + " chlopeň",
          "The " + outlet + " valve closes",
        ),
        tr("Otevírá se " + inlet + " chlopeň", "The " + inlet + " valve opens"),
      ];
      const bar = phaseNames
        .map(
          (_, i) =>
            `<i data-phase="${i}" style="--width:${(100 * (boundaries[i + 1] - boundaries[i])) / total}%"></i>`,
        )
        .join("");
      const rows = phaseNames
        .map(
          (phase, i) => `
        <button type="button" data-phase="${i}" data-time="${boundaries[i]}">
          <span>${phase}</span><b>${boundaries[i + 1] - boundaries[i]} ms</b>
          <small>${transitions[i]} · ${number.format(boundaries[i])} ms</small>
        </button>`,
        )
        .join("");
      el.innerHTML =
        heading(`<small class="cy-interval"></small>`) +
        `<div class="cy-bar" aria-hidden="true">${bar}<b></b></div>
        <div class="cy-phases">${rows}</div>
        <dl class="cy-metrics">
          <div><dt><abbr title="${tr("Objem na konci diastoly", "End-diastolic volume")}">EDV</abbr></dt><dd>${volume(edv)}</dd></div>
          <div><dt><abbr title="${tr("Objem na konci systoly", "End-systolic volume")}">ESV</abbr></dt><dd>${volume(esv)}</dd></div>
          <div><dt><abbr title="${tr("Tepový objem", "Stroke volume")}">SV</abbr></dt><dd>${volume(sv)}</dd></div>
          <div><dt><abbr title="${tr("Ejekční frakce", "Ejection fraction")}">EF</abbr></dt><dd>${number.format(ef)} %</dd></div>
          <div><dt><abbr title="${tr("Minutový výdej: průměr z po sobě jdoucích cyklů za asi 3 s a víc. Na začátku záznamu a po vynechaném stahu (blok) se nezobrazí.", "Cardiac output: the mean over consecutive cycles spanning about 3 s or more. Not shown at the start of a recording or after a dropped beat (block).")}">CO</abbr></dt><dd>${cycle.co == null ? "—" : number.format(cycle.co) + " l/min"}</dd></div>
        </dl>
        <small class="cy-load">${tr("Předchozí V–V", "Preceding V–V")} ${cycle.rr == null ? "—" : number.format(cycle.rr) + " ms"} · ${chamber.key === "LV" ? tr("Aorta", "Aorta") : tr("Plicnice", "Pulmonary artery")} ${tr("při otevření", "at opening")} ${number.format(cycle.openingPressure)} mmHg</small>
        ${decay}${bonus}
        <button type="button" class="cy-peak" data-time="${cycle.peakTime}">${tr("Maximum výtoku", "Peak outflow")} · ${number.format(cycle.peak)} ml/s · ${number.format(cycle.peakTime)} ms</button>`;
      view.buttons = [...el.querySelectorAll("button[data-phase]")];
      view.cursor = el.querySelector(".cy-bar b");
      view.interval = el.querySelector(".cy-interval");
      if (peakFocused) el.querySelector(".cy-peak").focus({ preventScroll: true });
      else if (focus != null)
        view.buttons[Number(focus)]?.focus({ preventScroll: true });
    }
    if (!complete) return;
    const previous = time >= cycle.end;
    if (view.previous !== previous) {
      view.interval.textContent =
        (previous ? tr("Předchozí · ", "Previous · ") : "") +
        number.format(cycle.start) +
        "–" +
        number.format(cycle.end) +
        " ms";
      view.previous = previous;
    }
    // Keep button nodes while playing so keyboard focus survives.
    const phase =
      time < cycle.start || time >= cycle.end
        ? -1
        : cycle.boundaries.findLastIndex((t) => t <= time);
    if (view.active !== phase) {
      view.buttons[view.active]?.removeAttribute("aria-current");
      view.buttons[phase]?.setAttribute("aria-current", "true");
      view.active = phase;
    }
    view.cursor.hidden = phase === -1;
    if (phase !== -1) {
      const position = (100 * (time - cycle.start)) / (cycle.end - cycle.start);
      view.cursor.style.setProperty("--cursor", position + "%");
    }
  }

  return (frames, time, waiting) => {
    const count = Math.max(1, frames.length) * 2;
    for (let n = 0; n < count; n++) {
      const view = panel(n);
      const frame = frames[Math.floor(n / 2)];
      view.el.hidden = false;
      if (waiting || !frame) {
        display(view, { status: "waiting" }, time);
        continue;
      }
      display(view, chamberCycle(frame, n % 2, time), time);
    }
    for (let n = count; n < views.length; n++) views[n].el.hidden = true;
  };
}
