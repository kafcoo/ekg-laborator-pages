// B6 · Dýchání posouvá HF pík: synthetic RR series with respiratory sinus arrhythmia at a
// chosen breathing rate, a fixed slow 0.1 Hz component and a little noise, analysed with the
// same Welch routine as the HRV module.
import { language } from "../shared/i18n.js";
import { welch } from "../shared/analysis.js";
import { canvas, colors, fmt, legend, metric, plot } from "../shared/plot.js";

const tr = (cs, en) => language === "en" ? en : cs;
const base = 800;      // mean RR [ms], 75/min. At 1000 ms a 0.5 Hz breath would fold back to 0.1 Hz.
const mayer = 10;      // fixed slow (0.1 Hz) component [ms]
const noise = 8;       // random scatter [ms]
const duration = 300;  // seconds, as in the five-minute synthetic NN input
const bands = { vlf: [0, .04], lf: [.04, .15], hf: [.15, .4] };
const view = 40;       // seconds shown in the tachogram

// Small seeded generator so the same settings always give the same record.
function generator(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function respirationSnapshot({ perMin, amplitude }) {
  const random = generator(7), frequency = perMin / 60;
  const rr = [], times = [];
  let time = 0;
  while (time < duration) {
    const gauss = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
    const value = base + amplitude * Math.sin(2 * Math.PI * frequency * time)
      + mayer * Math.sin(2 * Math.PI * .1 * time + 1) + noise * gauss;
    time += value / 1000;
    rr.push(value);
    times.push(time);
  }
  const { series, df } = welch(rr, times);
  const power = ([from, to]) => series.reduce((sum, value, i) => i * df >= from && i * df < to ? sum + value * df : sum, 0);
  let peak = 0;
  series.forEach((value, i) => { if (i * df >= .04 && i * df <= .62 && value > series[peak]) peak = i; });
  const peakFrequency = peak * df;
  const lf = power(bands.lf), hf = power(bands.hf);
  const place = peakFrequency < bands.lf[1] ? "lf" : peakFrequency < bands.hf[1] ? "hf" : "above";
  return { rr, times, series, df, frequency, peakFrequency, place, lf, hf, ratio: lf / hf };
}

const experiments = () => ({
  calm: { title: tr("Klidné dýchání · 15/min", "Relaxed breathing · 15/min"), settings: { perMin: 15, amplitude: 40 },
    prompt: tr("Dechová frekvence 15/min je 0,25 Hz. Pík ve spektru leží uprostřed pásma HF a LF/HF je malé. Takhle se spektrum HRV obvykle učí.",
      "A breathing rate of 15/min is 0.25 Hz. The spectral peak sits in the middle of the HF band and LF/HF is small. This is the textbook picture of an HRV spectrum.") },
  slow: { title: tr("Pomalé dýchání · 6/min", "Slow breathing · 6/min"), settings: { perMin: 6, amplitude: 40 },
    prompt: tr("Dýchání 6/min je 0,1 Hz. Stejná amplituda kolísání jako předtím, ale pík teď leží v pásmu LF a HF zeje prázdnotou. LF/HF vyskočí, i když se sympatikus nezměnil.",
      "Breathing at 6/min is 0.1 Hz. The same size of oscillation as before, but the peak now lies in the LF band and HF is nearly empty. LF/HF jumps although the sympathetic activity has not changed.") },
  edge: { title: tr("Hranice · 9/min", "Border · 9/min"), settings: { perMin: 9, amplitude: 40 },
    prompt: tr("Dýchání 9/min je 0,15 Hz, přesně hranice mezi LF a HF. Pík se rozdělí mezi obě pásma. Posuň posuvník o dech níž a o dech výš a sleduj, kam pík přeskočí.",
      "Breathing at 9/min is 0.15 Hz, exactly the border between LF and HF. The peak is split between both bands. Move the slider one breath down and one up and watch where the peak jumps.") },
  fast: { title: tr("Rychlé dýchání · 30/min", "Fast breathing · 30/min"), settings: { perMin: 30, amplitude: 40 },
    prompt: tr("Při 30/min (0,5 Hz) pík vyjede za pravý okraj pásma HF (0,4 Hz). Dýchání je při zátěži opravdu tak rychlé, a pak HF podhodnotí vagovou aktivitu.",
      "At 30/min (0.5 Hz) the peak runs off the right edge of the HF band (0.4 Hz). Breathing during exertion really is this fast, and then HF underestimates vagal activity.") },
  tone: { title: tr("Slabý vagový tonus · 15/min", "Weak vagal tone · 15/min"), settings: { perMin: 15, amplitude: 20 },
    prompt: tr("Dýchání zůstalo 15/min, ale amplituda respirační arytmie klesla na polovinu. Pík je na stejném místě a čtyřikrát nižší (výkon je úměrný druhé mocnině amplitudy). Výška píku (výkon HF) nese informaci o vagu, jeho poloha jen o dýchání.",
      "Breathing is still 15/min but the amplitude of the respiratory arrhythmia dropped by half. The peak is in the same place and four times lower (power is proportional to the square of the amplitude). The height of the peak (HF power) carries the vagal information, its position only the breathing.") },
});

export function mountRespirationHrv(root) {
  const presets = experiments();
  root.innerHTML = `<section class="card acq-sim respiration-hrv" aria-labelledby="rsp-title">
    <header class="acq-header">
      <p class="acq-kicker">${tr("Interaktivní model", "Interactive model")}</p>
      <h2 id="rsp-title">${tr("Dýchání a pásma HRV", "Breathing and the HRV bands")}</h2>
      <p>${tr("Při nádechu se srdce zrychluje a při výdechu zpomaluje (respirační sinusová arytmie). Spektrum RR proto obsahuje pík přesně na frekvenci dýchání. Zkus ji posouvat a sleduj, ve kterém pásmu pík leží.",
        "The heart speeds up on inhalation and slows down on exhalation (respiratory sinus arrhythmia). The RR spectrum therefore contains a peak exactly at the breathing frequency. Move it and watch which band the peak lies in.")}</p>
    </header>
    <div class="acq-setup">
      <div class="acq-experiments">
        <h3>${tr("Vyber pokus", "Choose an experiment")}</h3>
        <div class="acq-preset-controls">${Object.entries(presets).map(([id, test]) => `<button type="button" data-rsp-experiment="${id}" aria-pressed="false">${test.title}</button>`).join("")}</div>
        <p id="rsp-prompt" class="callout" aria-live="polite"></p>
      </div>
      <div class="acq-sliders">
        <label class="acq-slider" for="rsp-rate"><span>${tr("Dechová frekvence", "Breathing rate")} <output id="rsp-rate-value"></output></span>
          <input id="rsp-rate" type="range" min="6" max="30" step="1" value="15"></label>
        <label class="acq-slider" for="rsp-amplitude"><span>${tr("Amplituda respirační arytmie (vagový tonus)", "Amplitude of the respiratory arrhythmia (vagal tone)")} <output id="rsp-amplitude-value"></output></span>
          <input id="rsp-amplitude" type="range" min="5" max="80" step="5" value="40"></label>
      </div>
    </div>
    <div id="rsp-metrics" class="metrics"></div>
    <p id="rsp-copy" class="callout" aria-live="polite"></p>
    <h3>${tr("Tachogram · prvních 40 s", "Tachogram · first 40 s")}</h3>
    ${canvas("rsp-tacho", tr("Délka intervalu RR v čase pro zvolenou dechovou frekvenci", "RR interval length over time for the chosen breathing rate"))}
    <h3>${tr("Spektrum RR (Welch)", "RR spectrum (Welch)")}</h3>
    ${canvas("rsp-spectrum", tr("Výkonové spektrum RR s pásmy VLF, LF a HF a značkou dechové frekvence", "RR power spectrum with the VLF, LF and HF bands and a marker at the breathing frequency"), "tall")}
    ${legend([["var(--chart-gold-band)", tr("VLF 0–0,04 Hz", "VLF 0–0.04 Hz")], ["var(--chart-blue-band)", tr("LF 0,04–0,15 Hz", "LF 0.04–0.15 Hz")], ["var(--chart-accent-band)", tr("HF 0,15–0,4 Hz", "HF 0.15–0.4 Hz")], [colors.gold, tr("Dechová frekvence", "Breathing frequency")]])}
    <details class="acq-assumptions"><summary>${tr("Jak model počítá a co zjednodušuje", "Model equations and assumptions")}</summary>
      <p>${tr(`Okamžitý interval je RR = ${base} ms + A · sin(2π · f_dech · t) + ${mayer} ms · sin(2π · 0,1 Hz · t + φ) + náhodný šum se směrodatnou odchylkou ${noise} ms. A volíš posuvníkem, pomalá složka 0,1 Hz je pevná (tlaková vlna spojovaná s baroreflexem) a šum je zadaný pevným semínkem, takže stejné nastavení dá stejný záznam. Záznam má ${duration} s. Spektrum počítá stejná funkce jako Welchovo spektrum v kartě výše: lineární interpolace na 4 Hz, Hannovo okno 128 s, 50% překrytí. Střední RR je ${base} ms (75/min). Při pomalejším tepu by dýchání nad 0,5 Hz ve vzorku RR nebylo vůbec vidět, protože na jeden dechový cyklus by připadly méně než dva intervaly. Je to model, ne záznam z pacienta.`,
        `The instantaneous interval is RR = ${base} ms + A · sin(2π · f_resp · t) + ${mayer} ms · sin(2π · 0.1 Hz · t + φ) + random noise with a standard deviation of ${noise} ms. You set A with the slider, the slow 0.1 Hz component is fixed (a blood-pressure wave linked to the baroreflex) and the noise uses a fixed seed, so the same settings always give the same record. The record is ${duration} s long. The spectrum is computed by the same function as the Welch spectrum in the card above: linear interpolation to 4 Hz, 128 s Hann window, 50 % overlap. The mean RR is ${base} ms (75/min). With a slower heart rate, breathing above 0.5 Hz would not be visible in the RR series at all, because fewer than two intervals would fall on each breathing cycle. This is a model, not a recording from a patient.`)}</p>
    </details>
    <p class="source">${tr("Podklady · Exam Topics, okruh 14 · skripta, kapitola Variabilita srdečního rytmu · Task Force of the ESC and NASPE, 1996. Hodnoty jsou zvolené pro výukový model.",
      "Course material · Exam Topics, topic 14 · study guide chapter on heart rate variability · Task Force of the ESC and NASPE, 1996. Values are chosen for the teaching model.")}</p>
  </section>`;
  const $ = id => root.querySelector("#rsp-" + id);
  const buttons = root.querySelectorAll("[data-rsp-experiment]");
  let active;
  const settings = () => ({ perMin: Number($("rate").value), amplitude: Number($("amplitude").value) });
  const hz = (value, digits = 2) => fmt(value, digits) + " Hz";
  const draw = () => {
    const state = settings();
    const model = respirationSnapshot(state);
    $("rate-value").value = `${state.perMin}/min = ${hz(model.frequency)}`;
    $("rate").setAttribute("aria-valuetext", `${state.perMin} ${tr("dechů za minutu", "breaths per minute")}`);
    $("amplitude-value").value = `${state.amplitude} ms`;
    const preset = active && Object.entries(presets[active].settings).every(([key, value]) => state[key] === value);
    buttons.forEach(button => button.setAttribute("aria-pressed", String(preset && button.dataset.rspExperiment === active)));
    $("prompt").textContent = preset ? presets[active].prompt
      : tr("Vlastní nastavení. Sleduj, kam se přesunul pík, v jakém pásmu leží a jak se změnilo LF/HF.", "Custom setting. Watch where the peak moved, which band it lies in and how LF/HF changed.");
    const bandName = { lf: "LF", hf: "HF", above: tr("nad HF", "above HF") }[model.place];
    $("metrics").innerHTML =
      metric(tr("Dechová frekvence", "Breathing frequency"), hz(model.frequency)) +
      metric(tr("Pík ve spektru", "Spectral peak"), hz(model.peakFrequency)) +
      metric(tr("Pík leží v pásmu", "Peak lies in the band"), bandName) +
      metric("LF", fmt(model.lf, 0) + " ms²") +
      metric("HF", fmt(model.hf, 0) + " ms²") +
      metric("LF/HF", fmt(model.ratio, model.ratio < 10 ? 2 : 0));
    const parts = [];
    if (Math.abs(model.peakFrequency - model.frequency) > .03) parts.push(tr(`Nejvyšší pík ${hz(model.peakFrequency)} už nepatří dýchání (${hz(model.frequency)}), ale pevné pomalé složce 0,1 Hz. Dechový pík je při této amplitudě nižší.`,
      `The highest peak at ${hz(model.peakFrequency)} no longer belongs to the breathing (${hz(model.frequency)}) but to the fixed slow 0.1 Hz component. At this amplitude the breathing peak is lower.`));
    else if (model.place === "lf") parts.push(tr(`Dechový pík ${hz(model.peakFrequency)} leží v pásmu LF. Výkon se přelil z HF do LF a poměr LF/HF vyšel ${fmt(model.ratio, 0)}. Ten ale neukazuje sympatikus, jen to, že proband dýchá pomalu.`,
      `The breathing peak at ${hz(model.peakFrequency)} lies in the LF band. The power has moved from HF into LF and LF/HF came out as ${fmt(model.ratio, 0)}. This does not show sympathetic activity, only that the subject breathes slowly.`));
    else if (model.place === "above") parts.push(tr(`Dechový pík ${hz(model.peakFrequency)} leží nad pásmem HF (do 0,4 Hz). Výkon HF je proto malý, i když vagová aktivita je stejná jako dřív.`,
      `The breathing peak at ${hz(model.peakFrequency)} lies above the HF band (up to 0.4 Hz). HF power is therefore small although the vagal activity is the same as before.`));
    else parts.push(tr(`Dechový pík ${hz(model.peakFrequency)} leží v pásmu HF. Tady platí běžný výklad: výkon HF odráží parasympatikus (vagus) a LF/HF vychází malé.`,
      `The breathing peak at ${hz(model.peakFrequency)} lies in the HF band. The usual interpretation applies here: HF power reflects the parasympathetic (vagal) activity and LF/HF comes out small.`));
    if (model.frequency > .15 - 1e-9 && model.frequency < .16) parts.push(tr("Na hranici pásem se pík rozdělí mezi LF a HF a výsledek záleží na tom, kde je přesně hranice.",
      "On the band border the peak is split between LF and HF and the result depends on exactly where the border is drawn."));
    $("copy").textContent = parts.join(" ");
    const shown = model.times.findIndex(time => time > view);
    const count = shown < 0 ? model.times.length : shown;
    const tacho = { times: model.times.slice(0, count), values: model.rr.slice(0, count) };
    plot($("tacho"), { series: [{ ...tacho, color: colors.blue }, { ...tacho, color: colors.blue, dots: true }],
      x: [0, view], y: [base - 140, base + 140], xLabel: tr("Čas [s]", "Time [s]"), yLabel: "RR [ms]" });
    const top = .62, visible = model.series.slice(0, Math.ceil(top / model.df) + 1);
    plot($("spectrum"), { series: [{ values: visible, step: model.df }],
      x: [0, top], y: [0, Math.max(60000, ...visible) * 1.12], xLabel: tr("Frekvence [Hz]", "Frequency [Hz]"), yLabel: "PSD [ms²/Hz]",
      bands: [{ from: 0, to: .04, color: "var(--chart-gold-band)" }, { from: .04, to: .15, color: "var(--chart-blue-band)" }, { from: .15, to: .4, color: "var(--chart-accent-band)" }],
      events: [{ time: model.frequency, color: colors.gold, label: tr("dýchání", "breathing") }] });
  };
  const select = id => {
    active = id;
    const { perMin, amplitude } = presets[id].settings;
    $("rate").value = perMin;
    $("amplitude").value = amplitude;
    draw();
  };
  buttons.forEach(button => { button.onclick = () => select(button.dataset.rspExperiment); });
  $("rate").oninput = $("amplitude").oninput = draw;
  select("calm");
}
