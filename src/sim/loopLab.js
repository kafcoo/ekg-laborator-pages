import {
  REENTRY_DEFAULTS as defaults,
  REENTRY_LIMITS as limits,
  simulateReentry,
  sampleReentry,
} from "./reentry.js";

export function mountLoop(root, tr, signal) {
  let result,
    t = 0,
    raf = 0,
    previous = 0,
    lane = 2,
    selected = 0;
  const opt = { ...defaults };
  const palette = ["#284753", "#ffd377", "#bf5984", "#aab8d9"];
  const labels = [
    tr("Připravená", "Ready"),
    tr("Aktivace", "Activation"),
    tr("Refrakterní", "Refractory"),
    tr("Přerušení", "Interruption"),
  ];
  const format = (x) =>
    Number(x.toFixed(1)).toLocaleString(tr("cs-CZ", "en-US"));
  const ms = (x) => (x == null ? "—" : format(x) + " ms");
  const q = (s) => root.querySelector(s);
  const protocols = [
    ["control", tr("1 · Jeden podnět", "1 · Single stimulus")],
    ["induce", tr("2 · Vyvolat reentry", "2 · Induce reentry")],
    ["terminate", tr("3 · Přerušit okruh", "3 · Interrupt circuit")],
  ];
  const controls = [
    ["couplingMs", "S1 → S2", "ms"],
    ["erpMs", tr("Základní ERP", "Base ERP"), "ms"],
    ["speedMps", tr("Rychlost vedení", "Conduction speed"), "m/s"],
    ["blockMs", tr("Čas přerušení", "Interruption time"), "ms"],
  ];
  const eventNames = {
    stimulus: tr("Podnět", "Stimulus"),
    "stimulus-blocked": tr("Podnět se nešíří", "Stimulus blocked"),
    collision: tr("Střet vln", "Collision"),
    "refractory-block": tr("Lokální blok", "Local block"),
    return: tr("Návrat", "Return"),
    cut: tr("Přerušení", "Interruption"),
    "cut-block": tr("Vlna u přerušení", "Wave reaches cut"),
  };
  root.innerHTML = `<header><div><small>${tr("PROSTOROVÝ MODEL · 300 UZLŮ", "SPATIAL MODEL · 300 NODES")}</small><h2>${tr("Proč se vzruch vrací?", "Why does the impulse return?")}</h2></div><button data-reset>${tr("Obnovit hodnoty", "Restore defaults")}</button></header>
 <div class="labSwitch">${protocols.map(([id, label]) => `<button data-mode="${id}">${label}</button>`).join("")}</div>
 <div class="loopLayout">
 <div class="loopMap"><svg viewBox="-222 -222 444 444" role="img" aria-label="${tr("Stav tkáně v okruhu", "Circuit tissue states")}"></svg>
 <div class="loopKey">${labels.map((l, i) => `<span><i style="background:${palette[i]}"></i>${l}</span>`).join("")}</div>
 <div class="loopTransport"><button data-run></button><button data-begin aria-label="${tr("Na začátek", "Rewind")}">↺</button><input data-time type="range" min="0" max="${opt.durationMs}" step="0.1" aria-label="${tr("Čas okruhu", "Circuit time")}"><output></output></div></div>
 <div class="loopControls"><p class="loopExplain"></p>
 ${controls.map(([key, label, unit]) => `<label><span>${label}</span><output></output><input data-key="${key}" type="range" min="${limits[key].min}" max="${Math.min(limits[key].max, opt.durationMs)}" step="${limits[key].step}" value="${opt[key]}"></label>`).join("")}
 <div class="loopNumbers"></div>
 <small>${tr("ERP je doba, po kterou uzel po aktivaci nepřijme další vzruch. Označený oblouk má o 65 ms delší ERP. Délka dráhy je 240 mm.", "ERP is the time a node cannot be excited again. The marked arc has 65 ms additional ERP. Circuit length is 240 mm.")}</small>
 <div class="loopEvents"></div></div></div>
 <section class="loopTrace"><header><b>${tr("Kudy prošla vlna", "Wave propagation")}</b><span>${tr("Čas → · poloha po obvodu ↓", "Time → · position along circuit ↓")}</span></header>
 <div><canvas width="1100" height="180" aria-label="${tr("Časová mapa aktivace středního prstence", "Time map of the middle ring")}"></canvas><i></i></div>
 <div class="loopAxis"><span>0</span><span>550</span><span>1 100</span><span>1 650</span><span>2 200 ms</span></div>
 <label>${tr("Řada od středu", "Ring from centre")} <select data-lane>${[1, 2, 3, 4, 5].map((i) => `<option value="${i - 1}" ${i === 3 ? "selected" : ""}>${i}</option>`).join("")}</select></label>
 <label>${tr("Sonda · úsek obvodu", "Probe · circuit segment")} <select data-probe>${Array.from({ length: 60 }, (_, i) => `<option value="${i}">${i + 1}</option>`).join("")}</select></label><output></output>
 <p>${tr("Klikni na uzel nebo do mapy. Každý řádek sleduje jeden úsek od místa S1 po směru hodinových ručiček. Horní a dolní okraj na sebe navazují. Diagonály ukazují postup vzruchu.", "Select a node or click the map. Each row tracks a segment clockwise from S1. Top and bottom edges meet. Diagonals show the advancing front.")}</p></section>
 <section class="loopSweep" hidden><header><b>${tr("Kdy se vlna vrátí?", "When does the wave return?")}</b>
 <button data-sweep>${tr("Otestovat 113 odstupů", "Test 113 intervals")}</button></header>
 <small>${tr("S1 → S2 od 90 do 650 ms po 5 ms. Každý běh trvá 2,2 s modelového času. Výběrem úseku nastavíš jeho prostřední testovanou hodnotu.", "S1 → S2 from 90 to 650 ms in 5 ms steps. Each run spans 2.2 s of model time. Choose a range to try its middle tested value.")}</small>
 <div role="status"></div><div class="sweepGroups"></div></section>
 <small>${tr("Samostatný experiment bez napojení na 3D srdce a EKG. Síť počítá průchod mezi sousedy, nikoli membránové proudy. Parametry jsou výukové.", "Independent experiment, separate from the 3D heart and ECG. The network models propagation between neighbours, without membrane currents. Parameters are illustrative.")} ${tr("Hodnoty ERP a rychlosti jsou zvolené pro názornost a mezi pokusy se liší.", "ERP and conduction-speed values are chosen for clarity and differ between experiments.")} <a href="https://www.merckmanuals.com/en-ca/professional/cardiovascular-disorders/overview-of-arrhythmias-and-conduction-disorders/overview-of-arrhythmias?media=print" target="_blank" rel="noopener">${tr("Princip reentry · Merck Manual, Overview of Arrhythmias", "Reentry mechanism · Merck Manual, Overview of Arrhythmias")}</a></small>`;
  const svg = q("svg"),
    slider = q("[data-time]"),
    play = q("[data-run]"),
    probe = q("[data-probe]"),
    canvas = q("canvas");
  const polar = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r].join(" ");
  function arc(a, b, r) {
    return "M" + polar(a, r) + "A" + r + " " + r + " 0 0 1 " + polar(b, r);
  }
  const angle = (2 * Math.PI) / 60;
  function map() {
    svg.innerHTML =
      result.geometry.cells
        .map((c) => {
          const a = c.angle - angle * 0.46,
            b = c.angle + angle * 0.46,
            r = 111 + c.lane * 15;
          return `<path data-cell="${c.id}" d="${arc(a, b, r)}L${polar(b, r + 13)}A${r + 13} ${r + 13} 0 0 0 ${polar(a, r + 13)}Z"/>`;
        })
        .join("") +
      `<path d="${arc(0.5 * angle, 8.5 * angle, 193)}" fill="none" stroke="#fd92be" stroke-width="4"/><text x="127" y="-176" fill="#ffb5ce">+65 ms</text>
 <text y="-201" class="loopS">S1 / S2</text><circle r="5" cy="-191" fill="#fff"/><path class="loopPointer" d="M-5 -104 L0 -110 L5 -104Z" fill="#fff"/>
 <text y="-30" class="loopCount"></text><text y="1">${tr("návraty do času kurzoru", "returns by cursor time")}</text><text class="loopClock" y="34"></text>`;
  }
  function paintHistory() {
    q(".loopS").textContent = opt.protocol === "control" ? "S1" : "S1 / S2";
    canvas.setAttribute(
      "aria-label",
      tr("Časová mapa řady ", "Time map of ring ") + (lane + 1),
    );
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, 1100, 180);
    for (let c = 0; c < 60; c++) {
      const id = c * 5 + lane;
      for (const start of result.activationTimesMs[id]) {
        ctx.fillStyle = palette[2];
        ctx.fillRect(start / 2, c * 3, result.localErpMs[id] / 2, 3);
        ctx.fillStyle = palette[1];
        ctx.fillRect(start / 2, c * 3, 12, 3);
      }
      if (opt.protocol === "terminate" && c === result.geometry.blockColumn) {
        ctx.fillStyle = palette[3];
        ctx.fillRect(opt.blockMs / 2, c * 3, 1100, 3);
      }
    }
  }
  function paint() {
    const state = sampleReentry(result, t);
    const count = result.metrics.returnTimesMs.filter((x) => x <= t).length;
    for (const c of result.geometry.cells)
      svg.children[c.id].setAttribute("fill", palette[state.states[c.id]]);
    q(".loopCount").textContent = count;
    q(".loopClock").textContent = q(".loopTransport output").textContent =
      ms(t);
    slider.value = t;
    q(".loopPointer").setAttribute("transform", "rotate(" + selected * 6 + ")");
    q(".loopTrace i").style.left = (100 * t) / opt.durationMs + "%";
    const id = selected * 5 + lane;
    if (!svg.children[id].hasAttribute("stroke")) {
      svg.querySelector("[data-cell][stroke]")?.removeAttribute("stroke");
      svg.children[id].setAttribute("stroke", "#fff");
    }
    q(".loopTrace output").textContent =
      labels[state.states[id]] +
      " · ERP " +
      ms(result.localErpMs[id]) +
      " · " +
      tr("Aktivace do kurzoru", "Activations so far") +
      " " +
      (result.activationTimesMs[id]
        .filter((x) => x <= t)
        .map(format)
        .join(" / ") || "—") +
      " ms";
    const all = root.querySelectorAll(".loopEvents button");
    const last = Array.from(all).findLast((b) => +b.dataset.at <= t);
    for (const b of all) b.setAttribute("aria-current", String(b === last));
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
    play.textContent = tr("▶ 0,25×", "▶ 0.25×");
    play.setAttribute("aria-label", tr("Přehrát okruh", "Play circuit"));
  }
  function seek(time) {
    pause();
    t = Math.min(opt.durationMs, Math.max(0, time));
    paint();
  }
  function animate(now) {
    t = Math.min(t + 0.25 * Math.min(90, now - previous), opt.durationMs);
    previous = now;
    paint();
    if (t < opt.durationMs) raf = requestAnimationFrame(animate);
    else pause();
  }
  let batch = 0,
    sweepKey = "";
  const sweep = q(".loopSweep"),
    runSweep = q("[data-sweep]"),
    status = q(".loopSweep [role=status]"),
    groups = q(".sweepGroups");
  function stopSweep() {
    batch++;
    runSweep.disabled = false;
    status.textContent = "";
  }
  async function scan() {
    pause();
    const id = ++batch;
    runSweep.disabled = true;
    groups.replaceChildren();
    const rows = [];
    for (let d = 90; d <= 650; d += 5) {
      if (id !== batch || signal.aborted) return;
      if (d % 25 === 0) {
        status.textContent = (d - 90) / 5 + " / 113";
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (id !== batch || signal.aborted) return;
      }
      const r = simulateReentry({ ...opt, couplingMs: d });
      const n = r.metrics.completedLaps;
      const code = r.events.some(
        (e) => e.type === "stimulus-blocked" && e.wave === "S2",
      )
        ? 0
        : n === 0
          ? 1
          : n === 1
            ? 2
            : 3;
      if (rows.at(-1)?.code === code) rows.at(-1).end = d;
      else rows.push({ start: d, end: d, code });
    }
    const names = [
      tr("S2 neprošel", "S2 blocked"),
      tr("Bez návratu", "No return"),
      tr("Jeden návrat", "One return"),
      tr("Opakovaný návrat", "Repeated return"),
    ];
    groups.innerHTML = rows
      .map(
        ({ start, end, code }) =>
          `<button data-trial="${start + 5 * Math.floor((end - start) / 10)}" data-outcome="${code}"><b>${start}${end === start ? "" : "–" + end} ms</b> ${names[code]}</button>`,
      )
      .join("");
    status.textContent = "113 / 113";
    runSweep.disabled = false;
  }
  function rebuild(time) {
    sweep.hidden = opt.protocol !== "induce";
    const key = [opt.protocol, opt.erpMs, opt.speedMps].join("/");
    if (key !== sweepKey) {
      stopSweep();
      groups.replaceChildren();
      sweepKey = key;
    }

    result = simulateReentry(opt);
    const m = result.metrics;
    for (const btn of root.querySelectorAll("[data-mode]"))
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.mode === opt.protocol),
      );
    for (const [key, , unit] of controls) {
      const input = q('[data-key="' + key + '"]');
      input.value = opt[key];
      input.parentElement.hidden =
        key === "blockMs"
          ? opt.protocol !== "terminate"
          : key === "couplingMs" && opt.protocol === "control";
      input.parentElement.querySelector("output").textContent =
        (key === "speedMps"
          ? opt[key].toFixed(2).replace(".", tr(",", "."))
          : opt[key]) +
        " " +
        unit;
    }
    const stopped = result.events.some(
      (e) => e.type === "stimulus-blocked" && e.wave === "S2",
    );
    q(".loopExplain").textContent =
      opt.protocol === "control"
        ? tr(
            "Po S1 se vzruch šíří oběma směry. Sleduj, kde se čela setkají.",
            "After S1, the impulse travels both ways. Watch the two fronts meet.",
          )
        : stopped
          ? tr(
              "S2 přišel do refrakterní tkáně. Zkus delší interval mezi podněty.",
              "S2 reached refractory tissue. Try increasing the stimulus interval.",
            )
          : opt.protocol === "terminate"
            ? tr(
                "Přerušení zneprůchodní celý průřez dráhy. Sleduj, zda k němu dorazí aktivní vlna.",
                "The interruption blocks the entire path width. See whether an active wave reaches it.",
              )
            : m.completedLaps
              ? tr(
                  "Vzruch po S2 projde jedním směrem a znovu aktivuje místo podnětu. Další podněty už nepřicházejí.",
                  "After S2, one front travels around the circuit and reactivates the stimulus site. No further pacing occurs.",
                )
              : tr(
                  "V tomto okně se vlna nevrátila. Porovnej dobu oběhu s ERP a změň odstup S2.",
                  "No return in this window. Compare lap time with ERP and adjust S2 timing.",
                );
    q(".loopNumbers").innerHTML = [
      [tr("Doba oběhu", "Lap time"), ms(m.lapTimeMs)],
      [tr("První návrat", "First return"), ms(m.firstReturnMs)],
      [tr("Vlnová délka", "Wavelength"), Math.round(m.wavelengthMm) + " mm"],
    ]
      .map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`)
      .join("");
    const events = result.events.filter((e) => eventNames[e.type]);
    if (m.terminationMs != null)
      events.push({ type: "end", timeMs: m.terminationMs });
    eventNames.end = tr("Poslední kontakt s blokem", "Final contact with cut");
    q(".loopEvents").innerHTML = events
      .map(
        (e) =>
          `<button data-at="${e.timeMs}">${eventNames[e.type]}${e.wave && e.type !== "return" ? " " + e.wave : ""} · ${ms(e.timeMs)}</button>`,
      )
      .join("");
    if (!svg.children.length) map();
    paintHistory();
    seek(time);
  }
  root.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b === runSweep) {
      scan();
      return;
    }
    if (b.dataset.trial != null) {
      opt.couplingMs = +b.dataset.trial;
      rebuild(opt.couplingMs + 60);
      q(".loopMap").scrollIntoView({ block: "nearest" });
      return;
    }
    if (b.dataset.mode) {
      opt.protocol = b.dataset.mode;
      rebuild(
        opt.protocol === "control"
          ? 120
          : opt.protocol === "terminate"
            ? opt.blockMs
            : opt.couplingMs + 80,
      );
    } else if (b.dataset.at != null) seek(+b.dataset.at);
    else if (b === play) {
      if (raf) pause();
      else {
        if (t >= opt.durationMs) t = 0;
        previous = performance.now();
        play.textContent = "Ⅱ";
        play.setAttribute("aria-label", tr("Pozastavit", "Pause"));
        raf = requestAnimationFrame(animate);
      }
    } else if (b.hasAttribute("data-reset")) {
      Object.assign(opt, defaults);
      lane = 2;
      q("[data-lane]").value = lane;
      selected = 0;
      probe.value = 0;
      rebuild(310);
    } else if (b.hasAttribute("data-begin")) seek(0);
  };
  for (const input of root.querySelectorAll("[data-key]"))
    input.oninput = () => {
      opt[input.dataset.key] = +input.value;
      rebuild(t);
    };
  slider.oninput = () => seek(+slider.value);
  q("[data-lane]").onchange = (e) => {
    lane = +e.target.value;
    paintHistory();
    paint();
  };
  probe.onchange = () => {
    selected = +probe.value;
    paint();
  };
  svg.onclick = (e) => {
    if (e.target.dataset.cell != null) {
      lane = +e.target.dataset.cell % 5;
      q("[data-lane]").value = lane;
      paintHistory();
      selected = Math.floor(+e.target.dataset.cell / 5);
      probe.value = selected;
      paint();
    }
  };
  canvas.onclick = (e) => {
    const box = canvas.getBoundingClientRect();
    selected = Math.min(
      59,
      Math.floor((60 * (e.clientY - box.top)) / box.height),
    );
    probe.value = selected;
    seek(Math.round((opt.durationMs * (e.clientX - box.left)) / box.width));
  };
  signal.addEventListener("abort", pause, { once: true });
  rebuild(310);
  return () => {
    pause();
    if (runSweep.disabled) stopSweep();
  };
}
