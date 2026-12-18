import {
  configAt,
  field,
  dipoles,
  project,
  points,
  sites,
  wave,
  leads,
  step,
} from "./model.js";

// Use the same event state and post-swap electrode coordinates as the worker.
// Only the time of the cursor needs the individual source contributions.
export function inspectLead(src, frame, t, k) {
  const c = configAt(frame.log, t),
    positions = points(c);
  const tags = [23, 21, 34, 35];
  const byChamber = tags.map(() => new Float64Array(sites.length));
  for (const e of frame.ev) {
    const age = t - e.t;
    if (age < 0 || age >= 720 || t >= e.until) continue;
    const settings = { ...frame.log[e.idx].c, sigma: c.sigma };
    const kind = e.ectopic ? "pac" : e.kind;
    for (const s of dipoles(src, settings, kind)) {
      const a = wave(s, age, settings, kind, e.t % 4200, e.recovery);
      if (Math.abs(a) <= 1e-6) continue;
      const dest = byChamber[tags.indexOf(s.s[0])];
      for (let j = 0; j < positions.length; j++)
        dest[j] += a * field(positions[j], s.s, s.v, c.projection);
    }
  }
  const contributions = byChamber.map((p) => project(p)[k]);
  const raw = sites.map((_, j) => byChamber.reduce((sum, p) => sum + p[j], 0));
  const [plus, ref] =
    [
      [1, [0]],
      [2, [0]],
      [2, [1]],
      [0, [1, 2]],
      [1, [0, 2]],
      [2, [0, 1]],
    ][k] ?? (k === 19 ? [17, [18]] : [k - 2, [0, 1, 2]]);
  const label = (j) => sites[c.pos.indexOf(positions[j])];
  return {
    contributions,
    voltage: frame.data[k][(t - frame.start) / step],
    p: raw[plus],
    q: ref.reduce((s, j) => s + raw[j], 0) / ref.length,
    plus: label(plus),
    ref: ref.map(label),
    swapped: c.swap !== 0,
  };
}

export function mountInspector(root, tr, model) {
  const q = (id) => root.querySelector("#s-" + id);
  const panel = q("inspector"),
    pick = q("leadPick"),
    content = q("parts");
  const chambers = [
    tr("Pravá síň", "Right atrium"),
    tr("Levá síň", "Left atrium"),
    tr("Pravá komora", "Right ventricle"),
    tr("Levá komora", "Left ventricle"),
  ];
  const fmt = (x) =>
    Math.abs(x) < 0.0005
      ? "0.000"
      : (x > 0 ? "+" : "−") + Math.abs(x).toFixed(3);
  pick.replaceChildren(...leads.map((lead, i) => new Option(lead, i)));
  pick.value = "1";
  let last = "";
  function show(frames, time, waiting) {
    if (panel.hidden || !panel.open || !frames.length) return;
    const k = +pick.value;
    if (waiting) {
      content.textContent = tr(
        "Čekám na dokončení výpočtu…",
        "Waiting for the completed simulation…",
      );
      last = "";
      return;
    }
    const id = [time, k, frames.length].join("/");
    if (last === id && frames === show.frames) return;
    last = id;
    show.frames = frames;
    const samples = frames.map((f) => inspectLead(model.src, f, time, k));
    const max = Math.max(
      0.08,
      ...samples.flatMap((s) => s.contributions.map(Math.abs)),
    );
    content.innerHTML = samples
      .map(({ contributions, voltage, p, q, plus, ref, swapped }, branch) => {
        const reference =
          ref.length === 1
            ? ref[0]
            : "(" + ref.join(" + ") + ") / " + ref.length;
        const beat = frames[branch].ev.findLast(
          (e) => e.t <= time && !["p", "af"].includes(e.kind),
        );
        const timing = beat?.recovery
          ? `<div>${tr("Interval komor", "Ventricular interval")} ${beat.interval ?? "—"} ms · ${tr("vyhlazený", "smoothed")} ${Math.round(beat.cycle)} ms</div><div>${tr("Modelové zpoždění zotavení", "Model recovery delay")} ${beat.recovery} ms</div>`
          : "";
        const peak = Math.max(...contributions.map(Math.abs));
        const mixed = peak > 0.01 && Math.abs(voltage) < peak * 0.25;
        const reason =
          peak < 0.0005
            ? tr(
                "V tomto okamžiku jsou příspěvky zanedbatelné.",
                "Contributions are negligible here.",
              )
            : mixed
              ? tr(
                  "Kladné a záporné příspěvky se z velké části ruší.",
                  "Opposite contributions largely cancel.",
                )
              : p > q
                ? tr(
                    "Potenciál kladného vstupu je vyšší než reference.",
                    "The positive input is above the reference.",
                  )
                : tr(
                    "Potenciál kladného vstupu je nižší než reference.",
                    "The positive input is below the reference.",
                  );
        return `<section><b>${branch ? "B" : "A"} · ${leads[k]}　${fmt(voltage)} mV</b>
   <div>${plus} − ${reference}${swapped ? " · " + tr("po záměně kabelů", "after cable swap") : ""}</div>
   <div>${fmt(p)} − (${fmt(q)}) mV</div>
   ${contributions.map((v, j) => `<div class="sContribution"><span>${chambers[j]}</span><span class="sBar"><i style="left:${50 + Math.min(0, v / max) * 50}%;width:${Math.abs(v / max) * 50}%;background:${v < 0 ? "#ffac80" : "#69dfca"}"></i></span><output>${fmt(v)}</output></div>`).join("")}
   <p>${reason}</p>${timing}</section>`;
      })
      .join("");
    q("probeTime").textContent = (time / 1000).toFixed(3) + " s";
  }
  return {
    show,
    select(k) {
      if (k < 0 || k >= leads.length) return;
      pick.value = String(k);
      panel.open = true;
    },
  };
}
