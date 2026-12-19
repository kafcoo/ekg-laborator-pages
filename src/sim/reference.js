import { run } from "./engine.js";
import { defaults, step } from "./model.js";

const fs = 1000 / step,
  refFs = 1000,
  before = 250,
  after = 500;
const assert = (ok, message) => {
  if (!ok) throw new Error(message);
};
const median = (x) => {
  const s = [...x].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)]) / 2;
};
const smoothMedianBeats = (samples, peaks, rate) => {
  const left = Math.round((before * rate) / 1000),
    right = Math.round((after * rate) / 1000);
  const baselineStart = Math.round((75 * rate) / 1000),
    baselineEnd = Math.round((50 * rate) / 1000);
  const beats = peaks
    .filter(
      (p) =>
        p - left >= 0 && p - baselineStart >= 0 && p + right < samples.length,
    )
    .map((p) => {
      const base = median(samples.slice(p - baselineStart, p - baselineEnd));
      const raw = samples.slice(p - left, p + right + 1).map((v) => v - base);
      const r = raw[left];
      assert(
        Number.isFinite(r) && Math.abs(r) > 1e-8,
        `Neplatná R amplituda (index ${p}, R ${r})`,
      );
      return raw.map((v) => v / r);
    });
  assert(beats.length >= 4, `Málo čistých tepů: ${beats.length}`);
  return {
    beats,
    wave: Array.from({ length: left + right + 1 }, (_, i) =>
      median(beats.map((b) => b[i])),
    ),
  };
};
const peaksByRefractory = (x, minDistance, minHeight) => {
  const found = [];
  for (let i = 1; i < x.length - 1; i++)
    if (x[i] >= minHeight && x[i] > x[i - 1] && x[i] >= x[i + 1]) {
      if (found.length && i - found.at(-1) < minDistance) {
        if (x[i] > x[found.at(-1)]) found[found.length - 1] = i;
      } else found.push(i);
    }
  return found;
};
export function measured(samples) {
  assert(
    Array.isArray(samples) &&
      samples.length >= 10000 &&
      samples.slice(0, 10000).every(Number.isFinite),
    "Invalid reference",
  );
  const ref = samples.slice(0, 10000);
  const peaks = peaksByRefractory(ref, 500, 0.25);
  const refInterval = peaks.slice(1).map((p, i) => p - peaks[i]);
  const b = smoothMedianBeats(ref, peaks, refFs);
  const quartile = (q) =>
    b.wave.map(
      (_, i) =>
        b.beats.map((beat) => beat[i]).sort((a, b) => a - b)[
          Math.floor(q * (b.beats.length - 1))
        ],
    );
  return {
    b,
    rr: median(refInterval),
    lower: quartile(0.25),
    upper: quartile(0.75),
  };
}
export function compare(sources, reference, matched = true) {
  const { b, rr } = reference;
  const hr = matched ? 60000 / (Math.round(rr / step) * step) : defaults.hr;
  const sim = run(sources, [{ t: 0, c: { ...defaults, hr } }], 0, 6000);
  const simII = Array.from(sim.data[1]);
  assert(
    simII.length === 3001 && simII.every(Number.isFinite),
    "Neplatná simulace nebo vzorkování",
  );
  const se = sim.ev
    .filter((e) => e.kind === "v")
    .map((e) => Math.round(e.t / step));
  const simPeaks = se
    .filter((p) => p + Math.round(after / step) < simII.length)
    .map((p) => {
      let best = p;
      for (
        let i = Math.max(0, p - 50);
        i <= Math.min(simII.length - 1, p + 50);
        i++
      )
        if (simII[i] > simII[best]) best = i;
      return best;
    });
  const a = smoothMedianBeats(simII, simPeaks, fs);
  const interval = simPeaks.slice(1).map((p, i) => (p - simPeaks[i]) * step);
  const stats = (w, rate) => {
    const center = (before * rate) / 1000,
      lo = center + Math.round((8 * rate) / 1000),
      hi = center + Math.round((60 * rate) / 1000),
      t0 = center + Math.round((140 * rate) / 1000),
      t1 = center + Math.round((360 * rate) / 1000);
    return {
      s: Math.min(...w.slice(lo, hi + 1)) / w[center],
      t: Math.max(...w.slice(t0, t1 + 1)) / w[center],
    };
  };
  const sa = stats(a.wave, fs),
    sb = stats(b.wave, refFs);
  const corrWindow = [-80, 420],
    i0 = (before * fs) / 1000 + Math.round((corrWindow[0] * fs) / 1000),
    i1 = (before * fs) / 1000 + Math.round((corrWindow[1] * fs) / 1000);
  const x = a.wave.slice(i0, i1 + 1),
    y = Array.from(
      { length: i1 - i0 + 1 },
      (_, j) =>
        b.wave[
          (before * refFs) / 1000 +
            Math.round((((corrWindow[0] * fs) / 1000 + j) * refFs) / fs)
        ],
    ),
    mx = x.reduce((s, v) => s + v, 0) / x.length,
    my = y.reduce((s, v) => s + v, 0) / y.length;
  const cov = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0),
    vx = x.reduce((s, v) => s + (v - mx) ** 2, 0),
    vy = y.reduce((s, v) => s + (v - my) ** 2, 0);
  const corr = cov / Math.sqrt(vx * vy);
  assert(
    Number.isFinite(corr) &&
      Math.abs(corr) <= 1.000001 &&
      Number.isFinite(sa.s + sa.t + sb.s + sb.t),
    `Numerická chyba výsledku (corr ${corr}, ratios ${JSON.stringify([sa, sb])})`,
  );
  return {
    a,
    b,
    sa,
    sb,
    rr,
    hr,
    simRR: median(interval),
    corr,
    corrWindow,
    fs,
    refFs,
    before,
  };
}

export function peakTimes(w, rate) {
  const time = (from, to, fn) => {
    const start = Math.round(((before + from) * rate) / 1000);
    const part = w.slice(start, 1 + Math.round(((before + to) * rate) / 1000));
    return ((start + part.indexOf(fn(...part))) * 1000) / rate - before;
  };
  return { s: time(8, 60, Math.min), t: time(140, 360, Math.max) };
}
export function attachReference(root, tr, sources, signal) {
  const panel = root.querySelector("#s-reference");
  let loading = false;
  panel.ontoggle = async () => {
    if (!panel.open || loading) return;
    loading = true;
    try {
      const raw =
        globalThis.dvkReference ??
        (
          await (
            await fetch(new URL("../../data/filter.json", import.meta.url), {
              signal,
            })
          ).json()
        ).hp;
      if (signal.aborted) return;
      const measuredBeat = measured(raw);
      const runs = [false, true].map((m) => compare(sources, measuredBeat, m));
      const area = panel.querySelector("section");
      area.innerHTML = `
 <p>${tr("Samostatný test sinusového rytmu. Přepínání nemění tvůj pokus.", "Separate sinus rhythm test. Switching keeps your experiment unchanged.")}</p>
 <div class="refSwitch"><button data-rate="0">${tr("Výchozí sinus", "Default sinus")}</button><button data-rate="1">${tr("Podle měření", "Match measured rate")}</button></div>
 <div class="refKey"><b>${tr("Model", "Model")}</b><b>${tr("Měření", "Recording")}</b><span>${tr("Pásmo ukazuje prostředních 50 % měřených hodnot.", "Band shows the central 50% of measured values.")}</span></div>
 <svg role="img" aria-label="${tr("Normované tepy svodu II v čase od R", "Normalised lead II beats relative to R")}" viewBox="0 0 760 296"></svg>
 <div class="refJump"><button data-peak="s">S</button><button data-peak="r">R</button><button data-peak="t">T</button>
 <input aria-label="${tr("Čas od R v ms", "Time from R in ms")}" type="range" min="-240" max="440" step="2" value="256"></div>
 <output></output><div class="refValues"></div><p class="refFinding"></p>
 <p>${tr("Prvních 10 s svodu II ze záznamu ze cvičení MPC-DVK (Filtrace) po horní propusti. Každý tep je zarovnaný na R a přepočtený na R = 1. Porovnáváme mediány v čase, ne absolutní napětí. Korelace r platí pro úsek −80 až +420 ms.", "First 10 s of lead II from the MPC-DVK seminar recording (Filtering), high-pass filtered. Each beat is aligned to R and scaled to R = 1. Median shapes omit absolute voltage. Correlation r covers −80 to +420 ms.")}</p>`;
      const get = (q) => area.querySelector(q),
        svg = get("svg"),
        slider = get("input");
      const X = (t) => 56 + t + 240,
        Y = (v) => 180 - 144 * v;
      const fmt = (n, d = 3) => n.toFixed(d).replace(".", tr(",", "."));
      let current;
      function cursor() {
        const t = +slider.value;
        const x = X(t);
        const v = current.a.wave[(before + t) / step],
          u = current.b.wave[before + t];
        get("line").setAttribute("x1", x);
        get("line").setAttribute("x2", x);
        for (const [i, n] of [v, u].entries()) {
          const dot = get(".refDot" + i);
          dot.setAttribute("cx", x);
          dot.setAttribute("cy", Y(n));
        }
        get("output").textContent =
          t +
          " ms  ·  " +
          tr("model", "model") +
          " " +
          fmt(v) +
          "  ·  " +
          tr("měření", "recording") +
          " " +
          fmt(u) +
          "  ·  Δ " +
          fmt(v - u);
      }
      function render(index) {
        current = runs[index];
        const { a, b, sa, sb, simRR, rr, corr } = current;
        area
          .querySelectorAll("[data-rate]")
          .forEach((el, i) =>
            el.setAttribute("aria-pressed", String(i === index)),
          );
        const pts = (w, stride) =>
          Array.from({ length: 341 }, (_, i) => {
            const t = i * 2 - 240;
            return X(t) + "," + Y(w[(before + t) / stride]).toFixed(2);
          });
        let grid = "";
        for (let i = -200; i <= 400; i += 100)
          grid +=
            '<path d="M' +
            X(i) +
            ' 12V270"/><text x="' +
            X(i) +
            '" y="289">' +
            i +
            "</text>";
        for (let y = -0.5; y <= 1; y += 0.25)
          grid +=
            '<path d="M56 ' +
            Y(y) +
            'H736"/><text x="26" y="' +
            (Y(y) + 5) +
            '">' +
            fmt(y, 2) +
            "</text>";
        svg.innerHTML = `<g font-size="15" stroke="#30455b" fill="#c6d3e2" text-anchor="middle">${grid}</g>
 <polygon fill="#ffb88142" points="${[...pts(measuredBeat.upper, 1), ...pts(measuredBeat.lower, 1).reverse()].join(" ")}"/>
 <polyline stroke="#ffb881" stroke-dasharray="6 4" points="${pts(b.wave, 1).join(" ")}"/>
 <polyline stroke="#73e8ce" points="${pts(a.wave, step).join(" ")}"/>
 <line y1="12" y2="270" stroke="#f8df99"/>
 <circle class="refDot0" r="4" fill="#73e8ce"/><circle class="refDot1" r="4" fill="#ffb881"/>`;
        const ta = peakTimes(a.wave, fs),
          tb = peakTimes(b.wave, refFs);
        const row = (name, n, m) =>
          "<tr><th>" + name + "</th><td>" + n + "</td><td>" + m + "</td></tr>";
        get(".refValues").innerHTML =
          "<table>" +
          row(
            tr("Medián", "Median"),
            tr("Model", "Model"),
            tr("Měření", "Recording"),
          ) +
          row(tr("Tepů", "Beats"), a.beats.length, b.beats.length) +
          row("RR (ms)", fmt(simRR, 1), fmt(rr, 1)) +
          row("S/R", fmt(sa.s), fmt(sb.s)) +
          row("T/R", fmt(sa.t), fmt(sb.t)) +
          row("R → T (ms)", ta.t, tb.t) +
          "</table>";
        const lag = ta.t - tb.t;
        get(".refFinding").textContent =
          "r = " +
          fmt(corr) +
          " · " +
          tr(
            "Rozdíl v čase vrcholu T (model − měření)",
            "T peak time difference (model − recording)",
          ) +
          " " +
          (lag > 0 ? "+" : "") +
          lag +
          " ms.";
        area.querySelectorAll("[data-peak]").forEach(
          (btn) =>
            (btn.onclick = () => {
              slider.value = Math.round((tb[btn.dataset.peak] || 0) / 2) * 2;
              cursor();
            }),
        );
        cursor();
      }
      area
        .querySelectorAll("[data-rate]")
        .forEach((btn) => (btn.onclick = () => render(+btn.dataset.rate)));
      slider.oninput = cursor;
      svg.onclick = (e) => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
          svg.getScreenCTM().inverse(),
        );
        slider.value = Math.round((p.x - X(0)) / 2) * 2;
        cursor();
      };
      render(1);
    } catch (error) {
      if (!signal.aborted) {
        panel.querySelector("section").textContent = tr(
          "Záznam nelze načíst. Zavři panel a zkus to znovu.",
          "Cannot load recording. Reopen this panel to retry.",
        );
        loading = false;
        console.error(error);
      }
    }
  };
}
