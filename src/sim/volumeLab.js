import { stage } from "./scene.js";
import { paint } from "./plots.js";
import { mountCycle } from "./cycle.js";
import { channels } from "./engine.js";
import { volumeGraph as graph } from "./volume.js";
import { runCoupled, avOffset } from "./coupled.js";

export function mountVolumeLab(root, tr, model, signal) {
  const q = (s) => root.querySelector(s);
  const choice = (id, label, options) =>
    `<label>${label} <select id="s-vol${id}">${options.map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>`;
  const ms = (id, label, values) =>
    choice(
      id,
      label,
      values.map((v) => [v, v + " ms"]),
    );
  root.innerHTML = `<header><div><small>CT · 5 707 ${tr("UZLŮ", "NODES")} / 34 928 ${tr("SPOJŮ", "EDGES")}</small>
<h2>${tr("Od vzruchu ke stahu", "From impulse to contraction")}</h2></div>
<button id="s-volCsv">${tr("Pokus do CSV", "Export trial CSV")}</button></header>
<div class="labSwitch">
${choice("Protocol", tr("Buzení", "Pacing"), [
  ["sinus", tr("Sinus", "Sinus")],
  ["lbbb", "LBBB"],
  ["rbbb", "RBBB"],
  ["pvc", "PVC"],
])}
${ms("Coupling", tr("Vazba PVC", "PVC coupling"), [370, 70, 200, 280, 500, 650])}
${ms("Erp", "ERP", [240, 180, 300, 360])}
${choice("Zp", tr("Plicnice Zc", "Pulmonary Zc"), [0, 10, 20, 30].map(v => [v, v + " dyn·s/cm⁵"]))}
${ms("Delay", tr("Zpoždění stahu", "Mechanical delay"), [28, 0, 50, 80])}
${choice(
  "Field",
  tr("Přenos na elektrody", "Electrode field"),
  [tr("Základní", "Baseline"), tr("Upravený vpředu", "Adjusted anteriorly"), tr("Upravený i po straně", "Adjusted anteriorly and laterally")].map((v, i) => [i, v]),
)}
<label><input id="s-volRef" type="checkbox"> ${tr("Porovnat se sinem", "Compare to sinus")}</label></div>
<div class="volGrid"><div class="ctView"><div class="volStage"><canvas id="s-volHeart" aria-label="${tr("Aktivace obou komor", "Ventricular activation")}"></canvas></div>
<div class="loopKey"><label><input id="s-volCut" type="checkbox"> ${tr("Řez", "Section")}</label><label><input id="s-volFlow" type="checkbox"> ${tr("Krev", "Blood")}</label>
<button id="s-volHome">${tr("Výchozí pohled", "Reset view")}</button></div>
<p id="s-volSite"></p></div>
<div class="ctLeads"><div class="loopKey">${choice("Plot", tr("Graf", "Plot"), [
    ["heart", "II · V1 · V6"],
    ["ecg", tr("12 svodů", "12 leads")],
    ["hemo", tr("Oběh a PV", "Flow and PV")],
  ])}<small id="s-volKey"></small></div>
<canvas id="s-volGraph" aria-label="${tr("Svody a oběh", "Leads and circulation")}"></canvas></div></div>
<div class="loopTransport"><button id="s-volPlay"></button><input id="s-volTime" type="range" min="0" max="3000" step="2" aria-label="${tr("Čas", "Time")}"><output id="s-volClock"></output></div>
<div class="loopEvents" id="s-volEvents"></div>
<p id="s-volRead"></p><div id="s-volCycle"></div>
<details><summary>${tr("Co přesně počítá tato laboratoř?", "What does this lab compute?")}</summary><p>${tr("Každých 800 ms se aktivují síně. Po 160 ms následuje podnět do výstupů převodního systému. Při blokádě chybí výstupy na jedné straně. PVC navíc dráždí pravou komoru po druhém podnětu. Při krátké vazbě může narazit na refrakterní tkáň. Tlačítka ukazují délku šíření, nikoliv šířku QRS.", "Atrial pacing repeats every 800 ms. Ventricular sites fire 160 ms later, omitting one side for bundle block. A PVC stimulates the right ventricle after the second beat. Early stimuli may meet refractory tissue. Buttons report propagation time, not QRS duration.")}</p>
<p>${tr("Graf svodů ukazuje jen komorový příspěvek v relativních jednotkách bez vlny P. Barvy povrchu vycházejí z místních časů aktivace. Žlutá označuje čelo vzruchu. Každý uzel také spouští opožděný stah. Jejich objemový průměr řídí každou komoru v modelu 0D. Pohyb a krev jsou ilustrativní. Jde o samostatný třísekundový pokus bez klinické kalibrace.", "Leads show only ventricular contributions in relative units without a P wave. Surface colours follow local activation times. Yellow marks the wavefront. Each node triggers a delayed contraction. Volume averages drive each ventricle in the 0D circuit. Motion and blood are illustrative. This independent three-second trial has no clinical calibration.")}</p></details>`;
  const el = (k) => q("#s-vol" + k);
  let view,
    frame,
    reference,
    active = false,
    playing = false,
    time = 1020,
    previous = 0,
    elapsed = 0,
    raf,
    site;
  const home = { yaw: -0.22, pitch: 0.06, zoom: 1.04 };
  const cutHome = { yaw: 0, pitch: Math.PI / 2, zoom: 1.27 };
  let outside = home;
  const o = {
    onRotate: () => {
      if (!playing) draw();
    },
    ...home,
    tab: "heart",
    cut: 220,
    axis: "y",
    torso: false,
    flow: false,
    wires: false,
    coronary: false,
    vector: false,
    fullVessels: false,
    extended: false,
    bspm: false,
    pulmonary: true,
    solo: 0,
    activity: true,
    motion: true,
    opacity: 1,
    vessels: true,
    span: 3000,
    gain: 0.55,
    selected: [1, 6, 11],
    relative: true,
    seek,
    inspect: () => {},
    placeFocus: true,
  };
  const cycle = mountCycle(el("Cycle"), tr, seek);
  function pick(_point, tag, vertex) {
    if (tag !== 34 && tag !== 35) return;
    site = graph.surfaceNodes[tag][vertex];
    o.probe = { tag, vertex };
    showSite();
    draw();
  }
  function showSite() {
    el("Site").textContent =
      site == null
        ? tr(
            "Tažením otáčej. Kliknutím na komoru zjistíš časy aktivace.",
            "Drag to rotate. Click a ventricle for activation times.",
          )
        : (graph.tags[site] === 34 ? tr("PK", "RV") : tr("LK", "LV")) +
          " · " +
          frame.network.histories[site]
            .map((t) => Math.round(t + avOffset))
            .join(" / ") +
          " ms";
  }
  function stop() {
    playing = false;
    el("Play").textContent = tr("Přehrát", "Play") + " ×0.25";
  }
  function seek(t) {
    stop();
    time = Math.max(0, Math.min(3000, Math.round(t / 2) * 2));
    draw();
  }
  function draw() {
    if (!active || !frame) return;
    view.draw(frame, time, o);
    const frames = reference ? [reference, frame] : [frame];
    paint(el("Graph"), frames, time, o);
    cycle(frames, time, false);
    el("Time").value = time;
    el("Clock").textContent = time + " ms";
    const i = time / 2;
    el("Read").textContent =
      tr("Stah PK / LK", "RV / LV drive") +
      "   " +
      frame.drive.map((d) => Math.round(d[i] * 100) + " %").join("  /  ") +
      "   ·   " +
      tr("Tlak PK / LK", "RV / LV pressure") +
      "   " +
      [29, 30].map((k) => frame.data[k][i].toFixed(1)).join("  /  ") +
      " mmHg";
  }
  function compute(focusBeat = false) {
    const protocol = el("Protocol").value;
    el("Coupling").parentElement.hidden = protocol !== "pvc";
    el("Ref").parentElement.hidden = protocol === "sinus";
    const params = {
      protocol,
      projection: +el("Field").value,
      coupling: +el("Coupling").value,
      erp: +el("Erp").value,
      pulmonaryZ: +el("Zp").value,
      mechanicalDelay: +el("Delay").value,
    };
    frame = runCoupled(params);
    reference =
      protocol !== "sinus" && el("Ref").checked
        ? runCoupled({ ...params, protocol: "sinus" })
        : null;
    // Keep a shared symmetric scale per lead across the two runs.
    o.ranges = frame.data.slice(0, 12).map((v, k) => {
      const peak = (arr) => arr.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      return (
        Math.ceil(
          12 * Math.max(0.05, peak(v), reference ? peak(reference.data[k]) : 0),
        ) / 10
      );
    });
    o.gain = o.ranges[1];
    el("Key").textContent =
      (reference ? tr("A sinus · B pokus · ", "A sinus · B trial · ") : "") +
      tr("Svody bez P · rel.", "Leads without P · rel.");
    el("Events").replaceChildren(
      ...frame.network.events.map((b, j) => {
        const button = document.createElement("button");
        button.textContent =
          (b.kind === "pvc"
            ? "PVC"
            : "V" + (j + 1 - (protocol === "pvc" && j > 2 ? 1 : 0))) +
          " · " +
          (b.captured
            ? Math.round(b.last - b.first) + " ms"
            : tr("bez odezvy", "blocked"));
        button.onclick = () =>
          seek(
            avOffset +
              b.time +
              (b.captured ? Math.min(60, (b.last - b.first) / 2) : 0),
          );
        return button;
      }),
    );
    showSite();
    const pvc = frame.network.events.find((beat) => beat.kind === "pvc");
    const focus = pvc ? avOffset + pvc.time + (pvc.captured ? 60 : 0) : 1020;
    seek(focusBeat ? focus : time);
  }
  for (const k of ["Protocol", "Field", "Coupling", "Erp", "Delay", "Zp", "Ref"])
    el(k).onchange = () => compute(k === "Protocol" || k === "Coupling");
  el("Plot").onchange = () => {
    o.tab = el("Plot").value;
    draw();
  };
  el("Time").oninput = (e) => seek(+e.target.value);
  el("Home").onclick = () => {
    Object.assign(o, el("Cut").checked ? cutHome : home);
    site = null;
    o.probe = null;
    showSite();
    draw();
  };
  el("Cut").onchange = (e) => {
    if (e.target.checked)
      outside = { yaw: o.yaw, pitch: o.pitch, zoom: o.zoom };
    Object.assign(o, e.target.checked ? cutHome : outside);
    o.cut = e.target.checked ? -8 : 220;
    o.vessels = !e.target.checked;
    draw();
  };
  el("Flow").onchange = (e) => {
    o.flow = e.target.checked;
    draw();
  };
  function tick(ms) {
    if (!playing || !active) return;
    if (ms - previous >= 32) {
      // Round the accumulated clock, not each frame interval.
      elapsed += Math.min(120, ms - previous) / 4;
      time = Math.min(3000, 2 * Math.round(elapsed / 2));
      previous = ms;
      draw();
    }
    if (time === 3000) stop();
    else raf = requestAnimationFrame(tick);
  }
  el("Play").onclick = () => {
    if (playing) {
      stop();
      cancelAnimationFrame(raf);
      return;
    }
    if (time === 3000) seek(0);
    elapsed = time;
    playing = true;
    previous = performance.now();
    el("Play").textContent = tr("Pauza", "Pause");
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  };
  el("Csv").onclick = () => {
    const keys = channels.map((_, k) => k).filter((k) => k < 12 || k >= 23);
    const lines = [
      [
        "ms",
        ...keys.map((k) => channels[k] + (k < 12 ? " rel" : "")),
        "RV drive",
        "LV drive",
      ].join(","),
    ];
    for (let i = 0; i < frame.data[0].length; i++)
      lines.push(
        [
          2 * i,
          ...keys.map((k) => frame.data[k][i]),
          ...frame.drive.map((d) => d[i]),
        ].join(","),
      );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([lines.join("\n")], { type: "text/csv" }),
    );
    a.download = "DVK-CT-" + frame.network.protocol + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  };
  const observer = new ResizeObserver(draw);
  observer.observe(el("Graph"));
  observer.observe(el("Heart"));
  signal.addEventListener(
    "abort",
    () => {
      active = false;
      stop();
      observer.disconnect();
      cancelAnimationFrame(raf);
      view?.dispose();
    },
    { once: true },
  );
  return {
    show(on) {
      active = on;
      if (!on) {
        stop();
        cancelAnimationFrame(raf);
        return;
      }
      view ??= stage(el("Heart"), model, pick);
      if (!frame) compute();
      else draw();
    },
  };
}
