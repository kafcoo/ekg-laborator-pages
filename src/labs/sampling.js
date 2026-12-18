// B3 · Vzorkování a aliasing: an "analog" ECG with interference (computed at 10 kHz),
// an optional anti-aliasing low-pass before the ADC, sampling at a chosen rate and,
// for 1000 and 2000 Hz, optional digital low-pass and decimation to 500 Hz.
import { language } from "../shared/i18n.js";
import { canvas, colors, fmt, legend, metric, plot } from "../shared/plot.js";
import { sample, sinus } from "./rhythms.js";

const tr = (cs, en) => language === "en" ? en : cs;
const analogRate = 10000;
const duration = 1.4;
const hum = .3;
const rates = [40, 50, 60, 75, 90, 100, 120, 150, 200, 250, 300, 400, 500, 1000, 2000];
const outputRate = 500;
// Translucent grey so the dense analog trace does not hide the clean ECG under it.
const analogTint = "rgba(140, 140, 155, .38)";
const butterQ = [.5412, 1.3066];
const heart = sample(sinus(2), "II", 0, duration, analogRate);

// RBJ biquad low-pass sections forming a 4th-order Butterworth filter.
function lowPass(cutoff, rate) {
  return butterQ.map(q => {
    const w = 2 * Math.PI * cutoff / rate, alpha = Math.sin(w) / (2 * q), cos = Math.cos(w), a0 = 1 + alpha;
    return [(1 - cos) / 2 / a0, (1 - cos) / a0, (1 - cos) / 2 / a0, -2 * cos / a0, (1 - alpha) / a0];
  });
}
function run(values, sections) {
  return sections.reduce((input, [b0, b1, b2, a1, a2]) => {
    // Start each section in the steady state of its first input sample.
    const dc = input[0] * (b0 + b1 + b2) / (1 + a1 + a2);
    let z1 = dc - b0 * input[0], z2 = b2 * input[0] - a2 * dc;
    return input.map(x => {
      const y = b0 * x + z1;
      z1 = b1 * x - a1 * y + z2;
      z2 = b2 * x - a2 * y;
      return y;
    });
  }, values);
}
const zeroPhase = (values, sections) => run(run(values, sections).reverse(), sections).reverse();
const gain = (f, cutoff) => 1 / Math.sqrt(1 + (f / cutoff) ** 8);
export const alias = (f, rate) => Math.abs(f - rate * Math.round(f / rate));

export function samplingSnapshot({ rate, interference, antiAlias, decimate }) {
  const cutoff = .4 * rate;
  const analog = heart.map((v, i) => v + hum * Math.sin(2 * Math.PI * interference * i / analogRate));
  const input = antiAlias ? run(analog, lowPass(cutoff, analogRate)) : analog;
  const count = Math.floor(duration * rate) + 1;
  let values = Array.from({ length: count }, (_, k) => {
    const position = k * analogRate / rate, i = Math.floor(position), w = position - i;
    return i + 1 < input.length ? input[i] * (1 - w) + input[i + 1] * w : input[input.length - 1];
  });
  let recordRate = rate;
  let remaining = hum * (antiAlias ? gain(interference, cutoff) : 1);
  const usable = decimate && rate > outputRate && rate % outputRate === 0;
  if (usable) {
    values = zeroPhase(values, lowPass(150, rate)).filter((_, k) => k % (rate / outputRate) === 0);
    recordRate = outputRate;
    remaining *= gain(interference, 150) ** 2;
  }
  const fold = alias(interference, recordRate);
  return { analog, values, recordRate, cutoff, remaining, fold, aliased: interference > recordRate / 2 + 1e-9, decimated: usable };
}

const experiments = () => ({
  mains: { title: tr("Brum pod Nyquistem", "Hum below Nyquist"), settings: { rate: 500, interference: 50, antiAlias: false, decimate: false },
    prompt: tr("Při 500 Hz je Nyquistova frekvence 250 Hz a brum 50 Hz leží pod ní. Ve spektru zůstane na 50 Hz. Pak posouvej fs dolů pod 100 Hz.",
      "At 500 Hz the Nyquist frequency is 250 Hz and the 50 Hz hum lies below it, so it stays at 50 Hz. Then slide fs down below 100 Hz.") },
  slow: { title: tr("Aliasing brumu", "Aliased hum"), settings: { rate: 60, interference: 50, antiAlias: false, decimate: false },
    prompt: tr("Při 60 Hz leží brum nad Nyquistovou frekvencí 30 Hz. Ve vzorcích vypadá jako pomalá vlna 10 Hz. Všimni si, že se rozpadl i samotný QRS.",
      "At 60 Hz the hum lies above the 30 Hz Nyquist frequency. In the samples it looks like a slow 10 Hz wave. Notice that the QRS itself falls apart too.") },
  fast: { title: tr("Rušení 480 Hz při 500 Hz", "480 Hz noise at 500 Hz"), settings: { rate: 500, interference: 480, antiAlias: false, decimate: false },
    prompt: tr("Rychlé rušení 480 Hz se při vzorkování 500 Hz složí na 20 Hz, přímo do pásma EKG. Digitální filtr ho už od EKG neodliší.",
      "Fast 480 Hz noise sampled at 500 Hz folds down to 20 Hz, right into the ECG band. A digital filter can no longer tell it from the ECG.") },
  guard: { title: tr("Antialiasingový filtr", "Anti-aliasing filter"), settings: { rate: 500, interference: 480, antiAlias: true, decimate: false },
    prompt: tr("Analogová dolní propust před ADC (4. řád, mezní frekvence 0,4 · fs = 200 Hz) rušení zeslabí ještě před vzorkováním. Kousek ho ale projde a složí se na 20 Hz.",
      "An analog low-pass before the ADC (4th order, cutoff 0.4 · fs = 200 Hz) weakens the noise before sampling. A little still gets through and folds to 20 Hz.") },
  over: { title: tr("Nadvzorkování 4×", "4× oversampling"), settings: { rate: 2000, interference: 480, antiAlias: true, decimate: true },
    prompt: tr("ADC vzorkuje 2 000 Hz, takže 480 Hz leží pod Nyquistem a zachytí se správně. Digitální dolní propust 150 Hz ho odstraní a teprve pak se vezme každý 4. vzorek. Výsledek má 500 Hz a rušení prakticky žádné, i když analogový filtr byl mírný.",
      "The ADC samples at 2,000 Hz, so 480 Hz lies below Nyquist and is captured correctly. A 150 Hz digital low-pass removes it and only then every 4th sample is kept. The result is 500 Hz with practically no noise, even though the analog filter was gentle.") },
});

export function mountSampling(root) {
  const presets = experiments();
  root.innerHTML = `<section class="card acq-sim sampling" aria-labelledby="smp-title">
    <header class="acq-header">
      <p class="acq-kicker">${tr("Interaktivní model", "Interactive model")}</p>
      <h2 id="smp-title">${tr("Vzorkování a aliasing", "Sampling and aliasing")}</h2>
      <p>${tr("Převodník odečítá napětí jen v okamžicích daných vzorkovací frekvencí fs. Co je rychlejší než fs/2, se ve vzorcích převlékne za pomalejší složku. Vyzkoušej, kdy se to stane a co proti tomu pomůže.",
        "The converter reads the voltage only at instants set by the sampling rate fs. Anything faster than fs/2 disguises itself as a slower component in the samples. Find out when this happens and what prevents it.")}</p>
    </header>
    <div class="acq-setup">
      <div class="acq-experiments">
        <h3>${tr("Vyber pokus", "Choose an experiment")}</h3>
        <div class="acq-preset-controls">${Object.entries(presets).map(([id, test]) => `<button type="button" data-smp-experiment="${id}" aria-pressed="false">${test.title}</button>`).join("")}</div>
        <p id="smp-prompt" class="callout" aria-live="polite"></p>
      </div>
      <div class="acq-sliders">
        <label class="acq-slider" for="smp-rate"><span>${tr("Vzorkovací frekvence fs", "Sampling rate fs")} <output id="smp-rate-value"></output></span>
          <input id="smp-rate" type="range" min="0" max="${rates.length - 1}" step="1"></label>
        <label for="smp-interference">${tr("Rušení", "Interference")}
          <select id="smp-interference"><option value="50">${tr("Síťový brum 50 Hz", "Mains hum 50 Hz")}</option><option value="480">${tr("Vysokofrekvenční rušení 480 Hz", "High-frequency noise 480 Hz")}</option></select></label>
        <div class="acq-checks">
          <label><input id="smp-aa" type="checkbox"> ${tr("Antialiasingová dolní propust před ADC (0,4 · fs)", "Anti-aliasing low-pass before the ADC (0.4 · fs)")}</label>
          <label><input id="smp-dec" type="checkbox"> ${tr("Po převodu digitální dolní propust 150 Hz a decimace na 500 Hz", "After conversion: 150 Hz digital low-pass and decimation to 500 Hz")}</label>
        </div>
      </div>
    </div>
    <div id="smp-metrics" class="metrics"></div>
    <p id="smp-copy" class="callout" aria-live="polite"></p>
    <div class="acq-chart-head">
      <h3>${tr("Analogový vstup a digitální záznam", "Analog input and digital record")}</h3>
      <label for="smp-window">${tr("Časové okno", "Time window")}
        <select id="smp-window"><option value="full">${tr("Dva srdeční cykly", "Two cardiac cycles")}</option><option value="qrs">${tr("Detail prvního QRS · 80 ms", "First QRS in detail · 80 ms")}</option></select></label>
    </div>
    ${canvas("smp-time", tr("Analogový signál a hodnoty odečtené převodníkem", "Analog signal and the values read by the converter"), "tall")}
    ${legend([[analogTint, tr("Analogový vstup ADC", "Analog ADC input")], [colors.accent, tr("Digitální záznam (vzorky spojené čarou)", "Digital record (samples joined by a line)")], [colors.blue, tr("Čisté EKG", "Clean ECG")]])}
    <h3>${tr("Kde rušení leží na frekvenční ose", "Where the interference sits on the frequency axis")}</h3>
    ${canvas("smp-spectrum", tr("Skutečná frekvence rušení, Nyquistova frekvence a frekvence, na které se rušení objeví v záznamu", "True interference frequency, Nyquist frequency and the frequency at which the interference appears in the record"), "short")}
    ${legend([["var(--chart-accent-band)", tr("Pásmo EKG do 150 Hz", "ECG band up to 150 Hz")], [colors.gray, tr("Rušení na vstupu ADC", "Interference at the ADC input")], [colors.alternate, tr("Rušení v záznamu", "Interference in the record")], [colors.gold, "fs/2"]])}
    <details class="acq-assumptions"><summary>${tr("Jak model počítá a co zjednodušuje", "Model equations and assumptions")}</summary>
      <p>${tr("„Analogový“ signál je syntetický svod II s rušením o amplitudě 0,3 mV, počítaný na 10 kHz. Antialiasingový filtr je Butterworthova dolní propust 4. řádu s mezní frekvencí 0,4 · fs. Převodník bere okamžité hodnoty v násobcích 1/fs, kvantování se neuvažuje. Při nadvzorkování se záznam filtruje Butterworthovou dolní propustí 150 Hz vpřed i vzad a pak se ponechá každý n-tý vzorek. Frekvence, na kterou se rušení složí, je |f − k · fs| pro nejbližší celé k.",
        "The “analog” signal is a synthetic lead II with 0.3 mV interference, computed at 10 kHz. The anti-aliasing filter is a 4th-order Butterworth low-pass with cutoff 0.4 · fs. The converter takes instantaneous values at multiples of 1/fs; quantisation is ignored. With oversampling the record is filtered forwards and backwards by a 150 Hz Butterworth low-pass and then every n-th sample is kept. The frequency the interference folds to is |f − k · fs| for the nearest integer k.")}</p>
    </details>
    <p class="source">${tr("Podklady · Exam Topics, okruh 11 · skripta, kapitola Vzorkování a komprese · Analog Devices AN-2003. Hodnoty jsou zvolené pro výukový model.",
      "Course material · Exam Topics, topic 11 · study guide chapter on sampling and compression · Analog Devices AN-2003. Values are chosen for the teaching model.")}</p>
  </section>`;
  const $ = id => root.querySelector("#smp-" + id);
  const buttons = root.querySelectorAll("[data-smp-experiment]");
  const hz = value => fmt(value, 0) + " Hz";
  let active;
  const settings = () => ({
    rate: rates[Number($("rate").value)], interference: Number($("interference").value),
    antiAlias: $("aa").checked, decimate: $("dec").checked,
  });
  const update = () => {
    const state = settings();
    const canDecimate = state.rate > outputRate && state.rate % outputRate === 0;
    $("dec").disabled = !canDecimate;
    if (!canDecimate) $("dec").checked = state.decimate = false;
    const model = samplingSnapshot(state);
    $("rate-value").value = hz(state.rate);
    $("rate").setAttribute("aria-valuetext", hz(state.rate));
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.smpExperiment === active &&
      Object.entries(presets[active].settings).every(([key, value]) => state[key] === value))));
    $("metrics").innerHTML =
      metric(tr("Nyquistova frekvence záznamu", "Nyquist frequency of the record"), hz(model.recordRate / 2)) +
      metric(tr("Skutečná frekvence rušení", "True interference frequency"), hz(state.interference)) +
      metric(tr("V záznamu se objeví na", "Appears in the record at"), hz(model.fold)) +
      metric(tr("Amplituda rušení v záznamu", "Interference amplitude in the record"), fmt(100 * model.remaining / hum, model.remaining / hum < .01 ? 2 : 0) + " %");
    const parts = [];
    if (state.antiAlias) parts.push(tr(`Antialiasingový filtr s mezní frekvencí ${hz(model.cutoff)} zeslabil rušení před ADC přibližně na ${fmt(100 * gain(state.interference, model.cutoff), 1)} %.`,
      `The anti-aliasing filter with a ${hz(model.cutoff)} cutoff weakened the interference before the ADC to about ${fmt(100 * gain(state.interference, model.cutoff), 1)} %.`));
    if (model.decimated) parts.push(tr(`ADC vzorkoval ${hz(state.rate)}, takže rušení ${hz(state.interference)} leželo pod Nyquistovou frekvencí ${hz(state.rate / 2)} a zachytilo se na své skutečné frekvenci. Digitální dolní propust ho pak zeslabila na ${fmt(100 * model.remaining / hum, 2)} % a teprve potom se vzorky zředily na ${hz(outputRate)}.`,
      `The ADC sampled at ${hz(state.rate)}, so the ${hz(state.interference)} interference lay below the ${hz(state.rate / 2)} Nyquist frequency and was captured at its true frequency. The digital low-pass then cut it to ${fmt(100 * model.remaining / hum, 2)} % and only then were the samples thinned to ${hz(outputRate)}.`));
    else if (state.interference === model.recordRate / 2) parts.push(tr(`Rušení ${hz(state.interference)} leží přesně na Nyquistově frekvenci. Na periodu připadají jen dva vzorky, takže z něj zbude podle fáze cokoli od plné amplitudy po nulu.`,
      `The ${hz(state.interference)} interference sits exactly at the Nyquist frequency. Only two samples fall on each period, so depending on phase anything from full amplitude to nothing is left.`));
    else if (model.aliased) parts.push(tr(`Rušení ${hz(state.interference)} leží nad Nyquistovou frekvencí ${hz(model.recordRate / 2)}. Vzorky z něj nejde odlišit od složky ${hz(model.fold)}, a ta${model.fold <= 150 ? " leží přímo v pásmu EKG" : ""}. Po vzorkování už to žádný digitální filtr nespraví.`,
      `The ${hz(state.interference)} interference lies above the ${hz(model.recordRate / 2)} Nyquist frequency. The samples cannot tell it from a ${hz(model.fold)} component${model.fold <= 150 ? ", which lies right in the ECG band" : ""}. After sampling no digital filter can undo this.`));
    else parts.push(tr(`Rušení ${hz(state.interference)} leží pod Nyquistovou frekvencí ${hz(model.recordRate / 2)}, v záznamu zůstane na své skutečné frekvenci a dá se odstranit digitálně (třeba pásmovou zádrží 50 Hz).`,
      `The ${hz(state.interference)} interference lies below the ${hz(model.recordRate / 2)} Nyquist frequency, stays at its true frequency in the record and can be removed digitally (for example with a 50 Hz notch).`));
    if (state.rate < 250) parts.push(tr("Při fs pod 250 Hz se zkreslí i samotné EKG: vzorky nezachytí špičku R ani strmé hrany QRS.",
      "Below 250 Hz the ECG itself is distorted: the samples miss the R peak and the steep QRS edges."));
    $("copy").textContent = parts.join(" ");
    const x = $("window").value === "qrs" ? [.43, .51] : [0, duration];
    const step = 1 / model.recordRate;
    const sparse = model.recordRate <= 300 || x[1] - x[0] < .1;
    plot($("time"), { series: [
      { values: model.analog, step: 1 / analogRate, color: analogTint, width: 1 },
      { values: heart, step: 1 / analogRate, color: colors.blue, dashed: true, width: 1.2 },
      { values: model.values, step, color: colors.accent },
      ...(sparse ? [{ values: model.values, step, color: colors.accent, dots: true }] : []),
    ], x, y: [-.75, 1.45], paper: x[1] - x[0] > .5 });
    const top = Math.max(1.15 * state.interference, Math.min(1.15 * state.rate / 2, 1100), 200);
    const inRecord = model.remaining;
    const atInput = hum * (state.antiAlias ? gain(state.interference, model.cutoff) : 1);
    plot($("spectrum"), {
      series: [
        { times: [state.interference, state.interference], values: [0, atInput], color: colors.gray, width: 3 },
        { times: [state.interference], values: [atInput], color: colors.gray, dots: true },
        { times: [model.fold, model.fold], values: [0, inRecord], color: colors.alternate, width: 3 },
        { times: [model.fold], values: [inRecord], color: colors.alternate, dots: true },
      ],
      x: [0, top], y: [0, .36], xLabel: tr("Frekvence [Hz]", "Frequency [Hz]"), yLabel: tr("Amplituda [mV]", "Amplitude [mV]"),
      bands: [{ from: 0, to: 150, color: "var(--chart-accent-band)" }],
      events: [{ time: model.recordRate / 2, color: colors.gold, label: "fs/2" },
        ...(model.decimated ? [{ time: state.rate / 2, color: colors.gray, label: tr("fs/2 převodníku", "ADC fs/2"), lane: 1 }] : [])],
    });
  };
  const select = id => {
    active = id;
    const { rate, interference, antiAlias, decimate } = presets[id].settings;
    $("rate").value = rates.indexOf(rate);
    $("interference").value = String(interference);
    $("aa").checked = antiAlias;
    $("dec").checked = decimate;
    $("window").value = "full";
    $("prompt").textContent = presets[id].prompt;
    update();
  };
  buttons.forEach(button => { button.onclick = () => select(button.dataset.smpExperiment); });
  $("rate").oninput = $("interference").onchange = $("aa").onchange = $("dec").onchange = $("window").onchange = update;
  select("mains");
}
