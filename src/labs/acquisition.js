import { language } from "../shared/i18n.js";
import { bounds, canvas, colors, fmt, legend, metric, plot } from "../shared/plot.js";
import { sample, sinus } from "./rhythms.js";

const loc = (cs, en) => language === "en" ? en : cs;
const rate = 1000;
const step = 1 / rate;
const supply = 3.3;
const loopGain = 9;
const signal = sample(sinus(2), "II", 0, 1.7, rate);
const mains = signal.map((_, i) => Math.sin(2 * Math.PI * 50 * i * step));
const experiments = {
  standard: {
    title: loc("Výchozí stav", "Starting point"),
    prompt: loc("Vypni DRL a sleduj, jak se změní brum u těla, na vstupech zesilovače i na výstupu.", "Turn off DRL and compare the hum at the body, the amplifier inputs, and the output."),
    settings: { hum: 30, mismatch: 1, cmrr: 60, gain: 500, drl: true, center: true },
  },
  common: {
    title: loc("Konečné CMRR", "Finite CMRR"),
    prompt: loc("Při vyvážených elektrodách zvyš CMRR z 30 na 60 dB. Porovnej průnik zesilovačem a diferenciální signál před ním.", "With balanced electrodes, raise CMRR from 30 to 60 dB. Compare amplifier leakage and the differential signal at its input."),
    settings: { hum: 50, mismatch: 0, cmrr: 30, gain: 500, drl: false, center: true },
  },
  electrodes: {
    title: loc("Nevyvážené elektrody", "Electrode imbalance"),
    prompt: loc("Zkus ještě zvýšit už tak vysoké CMRR. Pak zapni DRL nebo vyrovnej elektrody. Která změna nejvíc sníží rušení?", "Try raising the already high CMRR. Then enable DRL or balance the electrodes. Which change reduces interference most?"),
    settings: { hum: 50, mismatch: 2, cmrr: 100, gain: 500, drl: false, center: true },
  },
  virtual: {
    title: loc("Virtuální zem", "Virtual ground"),
    prompt: loc("Přepni referenci z 0 V na 1,65 V a najdi zachráněné záporné výchylky. Pak zvyš zesílení a sleduj i horní mez.", "Switch the reference from 0 V to 1.65 V and find the restored negative deflections. Then increase gain and check the upper limit."),
    settings: { hum: 0, mismatch: 0, cmrr: 80, gain: 800, drl: false, center: false },
  },
};

export function acquisitionSnapshot({ hum, mismatch, cmrr, gain, drl, center }) {
  const reference = center ? supply / 2 : 0;
  const bodyPeak = hum / (1 + (drl ? loopGain : 0));
  const conversionPeak = bodyPeak * mismatch / 100;
  const amplifierPeak = bodyPeak * 10 ** (-cmrr / 20);
  let clipped = 0;
  const openLoop = [], body = [], plus = [], minus = [], differential = [], inputEquivalent = [], ideal = [], output = [];
  signal.forEach((value, i) => {
    const carrier = mains[i];
    const common = bodyPeak * carrier;
    const inputDifference = value + conversionPeak * carrier;
    const observed = inputDifference + amplifierPeak * carrier;
    const voltage = reference + gain * observed / 1000;
    openLoop.push(hum * carrier);
    body.push(common);
    plus.push(common + inputDifference / 2);
    minus.push(common - inputDifference / 2);
    differential.push(inputDifference);
    inputEquivalent.push(observed);
    ideal.push(reference + gain * value / 1000);
    output.push(Math.min(supply, Math.max(0, voltage)));
    if (voltage > supply || voltage < 0) clipped++;
  });
  return { reference, bodyPeak, conversionPeak, amplifierPeak, clipped, openLoop, body, plus, minus, differential, inputEquivalent, ideal, output };
}

function range(name, label, min, max, increment) {
  return `<label class="acq-slider" for="acq-sim-${name}">
    <span>${label} <output id="acq-sim-${name}-value" for="acq-sim-${name}"></output></span>
    <input id="acq-sim-${name}" type="range" min="${min}" max="${max}" step="${increment}">
  </label>`;
}

function diagram() {
  const block = (number, title, copy, id) => `<div class="acq-block">
    <span class="acq-block-index" aria-hidden="true">${number}</span><strong>${title}</strong>
    <span>${copy}</span><b id="${id}"></b></div>`;
  return `<div class="acq-flow" aria-label="${loc("Schéma signálové cesty", "Signal path diagram")}">
    ${block(1, loc("Tělo", "Body"), loc("EKG a indukovaný 50Hz brum", "ECG and induced 50 Hz hum"), "acq-sim-body-node")}
    ${block(2, loc("Dvě snímací elektrody", "Two sensing electrodes"), loc("V₊ a V₋ vůči referenci", "V₊ and V₋ relative to the reference"), "acq-sim-electrode-node")}
    ${block(3, loc("Instrumentační zesilovač", "Instrumentation amplifier"), loc("Zesílí rozdíl V₊ − V₋", "Amplifies the difference V₊ − V₋"), "acq-sim-amp-node")}
    ${block(4, loc("Analogový výstup", "Analog output"), loc("Rozsah modelu 0 až 3,3 V", "Model range 0 to 3.3 V"), "acq-sim-ref-node")}
  </div>
  <div class="acq-feedback" id="acq-sim-feedback">
    <div><strong>${loc("Záporná zpětná vazba DRL", "DRL negative feedback")}</strong> <b id="acq-sim-drl-state"></b></div>
    <svg class="drl-loop" viewBox="0 0 450 224" role="img" aria-label="${loc("Smyčka DRL ze dvou vstupů přes průměr a inverzi zpět k tělu","DRL loop from two inputs through averaging and inversion back to the body")}">
      <defs><marker id="drl-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path fill="var(--chart-blue)" d="M0 0L10 5 0 10Z"/></marker></defs>
      <rect x="10" y="26" width="90" height="174" rx="18"/>
      <text x="55" y="56">${loc("Tělo","Body")}</text>
      <text id="acq-sim-loop-body" x="55" y="83"/>
      <path class="drl-line" d="M100 48 H316 M100 112 H316"/>
      <text x="127" y="38">V₊</text><text x="127" y="102">V₋</text>
      <path class="drl-amp" d="M318 18 L318 140 L395 80Z"/>
      <text x="332" y="54">+</text><text x="332" y="118">−</text>
      <text x="351" y="85">G</text>
      <path class="drl-line" d="M395 80 H440"/><text x="419" y="68">Vₒ</text>
      <circle cx="181" cy="48" r="4"/><circle cx="256" cy="112" r="4"/>
      <path class="drl-tap" d="M181 48 V72 H205 M256 112 V88 H237"/>
      <rect x="199" y="61" width="43" height="36" rx="6"/><text x="220" y="85">μ</text>
      <path class="drl-line" d="M220 97 V149"/>
      <text x="371" y="146" class="drl-avg">μ = (V₊ + V₋)/2</text>
      <g class="drl-return">
        <rect x="160" y="150" width="121" height="45" rx="8"/>
        <text x="220" y="178">${loc("Inverze","Inversion")} ×9</text>
        <path class="drl-line" d="M160 173 H101"/>
        <text x="128" y="161">RL</text>
      </g>
      <text x="363" y="173" id="acq-sim-loop-return"/>
      <text x="363" y="193" class="drl-avg">${loc("zpětná vazba","feedback")}</text>
      <text x="219" y="217" class="drl-avg">${loc("Model amplitud při 50 Hz","Amplitude model at 50 Hz")}</text>
    </svg>
    <p>${loc("DRL snímá souhlasnou složku ze vstupů a vrací signál s opačnou polaritou přes třetí elektrodu. Virtuální zem nastavuje referenční úroveň výstupu.", "DRL senses the common-mode component at the inputs and feeds back inverted polarity through a third electrode. Virtual ground sets the output reference level.")}</p>
  </div>`;
}

export function mountAcquisition(root) {
  root.innerHTML = `<section class="card acq-sim" aria-labelledby="acq-sim-title">
    <header class="acq-header">
      <p class="acq-kicker">${loc("Interaktivní model", "Interactive model")}</p>
      <h2 id="acq-sim-title">${loc("Od elektrody k výstupu zesilovače", "From electrode to amplifier output")}</h2>
      <p>${loc("Sleduj společný brum na obou vstupech i jeho přeměnu na rozdílové rušení. Pak vyzkoušej, co dokáže DRL a kde pomůže virtuální zem.", "Follow the hum shared by both inputs and its conversion into differential interference. Then explore how DRL and virtual ground affect the result.")}</p>
    </header>
    ${diagram()}
    <div class="acq-setup">
      <div class="acq-experiments">
        <h3>${loc("Vyber pokus", "Choose an experiment")}</h3>
        <div class="acq-preset-controls">${Object.entries(experiments).map(([id, test]) => `<button type="button" data-acq-experiment="${id}" aria-pressed="false">${test.title}</button>`).join("")}</div>
        <p id="acq-sim-prompt" class="callout" aria-live="polite"></p>
        <div class="acq-checks">
          <label><input id="acq-sim-drl" type="checkbox"> ${loc("Zapnout zpětnou vazbu DRL", "Enable DRL feedback")}</label>
          <label><input id="acq-sim-center" type="checkbox"> ${loc("Virtuální zem na 1,65 V", "Virtual ground at 1.65 V")}</label>
        </div>
      </div>
      <div class="acq-sliders">
        ${range("hum", loc("Brum bez DRL", "Hum without DRL"), 0, 50, 1)}
        ${range("mismatch", loc("Převod vlivem nevyvážení", "Imbalance conversion"), 0, 5, .1)}
        ${range("cmrr", "CMRR", 20, 120, 1)}
        ${range("gain", loc("Zesílení rozdílu", "Differential gain"), 100, 1500, 50)}
      </div>
    </div>
    <div id="acq-sim-metrics" class="metrics"></div>
    <div class="acq-chart-head">
      <h3>${loc("Průběhy na společné časové ose", "Waveforms on the same time axis")}</h3>
      <label for="acq-sim-window">${loc("Časové okno", "Time window")}
        <select id="acq-sim-window"><option value="full">${loc("Dva srdeční cykly", "Two cardiac cycles")}</option>
          <option value="qrs">${loc("Detail prvního QRS", "First QRS in detail")}</option></select>
      </label>
    </div>
    <div class="acq-charts">
      <section><h4>${loc("Souhlasné rušení na těle", "Body common-mode interference")}</h4>
        ${canvas("acq-sim-body", loc("Souhlasné napětí před a po zapojení DRL", "Common-mode voltage without and with the chosen DRL setting"), "short")}
        ${legend([[colors.gray, loc("Bez DRL", "Without DRL")], [colors.blue, loc("Aktuální stav", "Current setting")]])}</section>
      <section><h4>${loc("Oba vstupy zesilovače", "Both amplifier inputs")}</h4>
        ${canvas("acq-sim-inputs", loc("Napětí na kladném a záporném vstupu zesilovače", "Voltages at the positive and negative amplifier inputs"), "short")}
        ${legend([[colors.blue, "V₊"], [colors.alternate, "V₋"]])}</section>
      <section><h4>${loc("Rozdíl na vstupu a průnik CMRR", "Input difference and CMRR leakage")}</h4>
        ${canvas("acq-sim-difference", loc("Čisté EKG, napětí V plus minus V minus a signál s průnikem přes zesilovač", "Clean ECG, input voltage difference, and signal including amplifier leakage"), "short")}
        ${legend([[colors.gray, loc("V₊ − V₋", "V₊ − V₋")], [colors.alternate, loc("Včetně průniku · vztaženo na vstup", "Including leakage · input-referred")], [colors.accent, loc("Čisté EKG", "Clean ECG")]])}</section>
      <section><h4>${loc("Výstup vůči fyzické zemi", "Output relative to physical ground")}</h4>
        ${canvas("acq-sim-output", loc("Výstup zesilovače a meze signálu při zvolené virtuální zemi", "Amplifier output and voltage limits with the chosen virtual ground"), "short")}
        ${legend([[colors.gold, loc("Meze 0 a 3,3 V", "0 and 3.3 V limits")], [colors.gray, "Vref"], [colors.alternate, loc("Ideální výstup bez rušení", "Ideal output without interference")], [colors.accent, loc("Výstup modelu", "Model output")]])}</section>
    </div>
    <details class="acq-assumptions"><summary>${loc("Jak model počítá a co zjednodušuje", "Model equations and assumptions")}</summary>
      <p>${loc("Model používá syntetický svod II, sinusový brum o frekvenci 50 Hz a pevné zesílení smyčky DRL L = 9 při 50 Hz. Při zapnutí DRL dělíme amplitudu souhlasného brumu číslem 1 + L. Procento nevyvážení je podíl souhlasného napětí, který se změní na rozdílové rušení. Průnik přes zesilovač vztažený na vstup je souhlasné napětí × 10^(−CMRR/20).",
      "The model uses a synthetic lead II, sinusoidal 50 Hz hum, and a fixed DRL loop gain of L = 9 at 50 Hz. Turning on DRL divides the common-mode amplitude by 1 + L. The imbalance percentage is the fraction of the common-mode voltage converted to differential interference. Input-referred amplifier leakage equals common-mode voltage × 10^(−CMRR/20).")}</p>
      <p>${loc("Výstup je součet reference a zesíleného signálu, omezený na 0 až 3,3 V. Obě složky brumu mají v modelu stejnou fázi. Model vynechává dynamiku a bezpečnostní prvky DRL, závislost parametrů na frekvenci, omezení vstupního rozsahu i filtraci a digitalizaci. Slouží k porovnání principů.",
      "The output sums the reference voltage and the amplified signal, then limits the result to 0–3.3 V. Both hum components share the same phase in this model. It omits DRL dynamics and safety components, frequency-dependent parameters, input range limits, filtering, and digitization. It illustrates the acquisition principles.")}</p>
    </details>
    <p class="source">${loc("Podklady · ECG acquisition HW, s. 19–26 a 35–43. Hodnoty smyčky, napájení a parametrů jsou zvolené pro výukový model.", "Course material · ECG acquisition HW, pp. 19–26 and 35–43. Loop gain, supply, and parameter values are chosen for the teaching model.")}</p>
  </section>`;

  const find = id => root.querySelector("#acq-sim-" + id);
  const amplitude = value => fmt(value, 4) + " mV";
  const voltage = value => fmt(value, 2) + " V";
  const line = (values, color, dashed = false) => ({ values, step, color, dashed });
  const constant = (x, level, color, dashed = true) => ({ times: x, values: [level, level], color, dashed });
  const controls = ["hum", "mismatch", "cmrr", "gain", "drl", "center"];
  const settings = () => Object.fromEntries(controls.map(key => {
    const input = find(key);
    return [key, input.type === "checkbox" ? input.checked : Number(input.value)];
  }));
  const switches = root.querySelectorAll("[data-acq-experiment]");
  let active;
  const update = () => {
    const values = settings();
    const model = acquisitionSnapshot(values);
    const x = find("window").value === "qrs" ? [.36, .62] : [0, 1.7];
    const readouts = {
      hum: amplitude(values.hum),
      mismatch: fmt(values.mismatch, 1) + " %",
      cmrr: fmt(values.cmrr, 0) + " dB",
      gain: fmt(values.gain, 0) + "×",
    };
    for (const [name, value] of Object.entries(readouts)) {
      find(name + "-value").value = value;
      find(name).setAttribute("aria-valuetext", value);
    }
    find("loop-body").textContent = amplitude(model.bodyPeak);
    find("loop-return").textContent = amplitude(values.drl ? loopGain*model.bodyPeak : 0);
    find("body-node").textContent = amplitude(model.bodyPeak);
    find("electrode-node").textContent = loc("Převod ", "Conversion ") + amplitude(model.conversionPeak);
    find("amp-node").textContent = "CMRR " + values.cmrr + " dB";
    find("ref-node").textContent = "Vref " + voltage(model.reference);
    find("feedback").dataset.enabled = String(values.drl);
    find("drl-state").textContent = values.drl ? loc("Zapnuto", "On") : loc("Vypnuto", "Off");
    find("metrics").innerHTML =
      metric(loc("Špička brumu na těle", "Peak body hum"), amplitude(model.bodyPeak)) +
      metric(loc("Převod na rozdíl u elektrod", "Differential at electrodes"), amplitude(model.conversionPeak)) +
      metric(loc("Průnik zesilovačem na vstupu", "Input-referred amplifier leakage"), amplitude(model.amplifierPeak)) +
      metric(loc("Výstupní vzorky oříznuté v celém průběhu", "Output samples clipped across the run"), fmt(100 * model.clipped / signal.length, 1) + " %");
    const axisMV = loc("Napětí [mV]", "Voltage [mV]");
    const commonScale = Math.max(1.3, values.hum * 1.16);
    plot(find("body"), { series: [line(model.body, colors.blue), line(model.openLoop, colors.gray, true)],
      x, y: [-commonScale, commonScale], yLabel: axisMV });
    plot(find("inputs"), { series: [line(model.minus, colors.alternate, true), line(model.plus, colors.blue)],
      x, y: bounds([model.plus, model.minus]), yLabel: axisMV });
    plot(find("difference"), { series: [line(model.inputEquivalent, colors.alternate),
      line(model.differential, colors.gray, true), line(signal, colors.accent, true)],
      x, y: bounds([signal, model.differential, model.inputEquivalent]), yLabel: axisMV });
    plot(find("output"), { series: [constant(x, 0, colors.gold), constant(x, supply, colors.gold),
      constant(x, model.reference, colors.gray, false), line(model.ideal, colors.alternate, true), line(model.output, colors.accent)],
      x, y: [-.2, supply + .2], yLabel: loc("Napětí [V]", "Voltage [V]") });
  };

  const selectExperiment = id => {
    active = id;
    const preset = experiments[id];
    for (const [key, value] of Object.entries(preset.settings)) {
      const field = find(key);
      if (field.type === "checkbox") field.checked = value;
      else field.value = value;
    }
    find("window").value = "full";
    find("prompt").textContent = preset.prompt;
    switches.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.acqExperiment === id)));
    update();
  };
  switches.forEach(button => {
    button.onclick = () => selectExperiment(button.dataset.acqExperiment);
  });
  controls.forEach(key => {
    find(key).oninput = () => {
      const values = settings();
      switches.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.acqExperiment === active &&
        Object.entries(experiments[active].settings).every(([name, value]) => values[name] === value))));
      update();
    };
  });
  find("window").onchange = update;
  selectExperiment("standard");
}
