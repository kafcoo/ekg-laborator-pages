// B5 · Posun spektra VSD a filtr na svahu: a Gaussian emission band that shifts by a few nm
// per 100 mV of depolarization, a band-pass emission filter at a chosen wavelength, and the
// resulting relative change of transmitted light (ΔF/F). The filter on the slope gives a few
// percent; on the peak the signal nearly vanishes. Numbers are teaching values.
import { language } from "../shared/i18n.js";
import { canvas, colors, fmt, legend, metric, plot } from "../shared/plot.js";

const tr = (cs, en) => language === "en" ? en : cs;
const peak = 620;        // nm, emission maximum at rest (membrane-bound styryl dye, order of magnitude)
const sigma = 45;        // nm, width of the emission band
const shiftPer100 = -3;  // nm per +100 mV: depolarization shifts the emission toward shorter wavelengths
const rest = -85;        // mV
const band = 30;         // nm, full width of the emission filter
const grid = Array.from({ length: 421 }, (_, i) => 440 + i); // 440–860 nm, 1 nm

const shiftAt = voltage => shiftPer100 * (voltage - rest) / 100;
const emission = (wavelength, voltage) => Math.exp(-.5 * ((wavelength - peak - shiftAt(voltage)) / sigma) ** 2);
const total = grid.reduce((sum, wavelength) => sum + emission(wavelength, rest), 0);
// Share of the total emitted light that passes a band-pass filter centred at `centre`.
const passed = (centre, voltage) => grid.reduce((sum, wavelength) =>
  Math.abs(wavelength - centre) <= band / 2 ? sum + emission(wavelength, voltage) : sum, 0) / total;

export function vsdSnapshot({ voltage, centre }) {
  const f0 = passed(centre, rest), f = passed(centre, voltage);
  return { shift: shiftAt(voltage), f0, f, change: f0 > 0 ? 100 * (f - f0) / f0 : NaN };
}
export const sensitivity = (centre, voltage) => vsdSnapshot({ voltage, centre }).change;

// Ventricular action potential as in the model card above, sampled every millisecond.
const apTimes = [0, 70, 72, 82, 100, 190, 245, 278, 325, 400];
const apValues = [-87, -87, -65, 30, 11, 5, -9, -62, -87, -87];
const potential = Array.from({ length: 401 }, (_, ms) => {
  const k = apTimes.findIndex((time, i) => ms >= time && ms <= apTimes[i + 1]);
  return apValues[k] + (apValues[k + 1] - apValues[k]) * (ms - apTimes[k]) / (apTimes[k + 1] - apTimes[k]);
});

const experiments = () => ({
  peak: { title: tr("Filtr na vrcholu · 620 nm", "Filter on the peak · 620 nm"), settings: { voltage: 20, centre: 620 },
    prompt: tr("Filtr leží na vrcholu emise. Posun spektra vezme světlo z jedné strany vrcholu a stejně velkou část přidá na druhé, takže propuštěná intenzita se skoro nezmění. Signál je téměř nulový, i když světla je nejvíc.",
      "The filter sits on the emission peak. The shift takes light from one side of the peak and adds about as much on the other, so the transmitted intensity hardly changes. The signal is almost zero although there is the most light.") },
  red: { title: tr("Červený svah · 670 nm", "Red slope · 670 nm"), settings: { voltage: 20, centre: 670 },
    prompt: tr("Filtr leží na dlouhovlnném svahu. Spektrum se při depolarizaci posune ke kratším vlnám, takže filtr propustí méně světla: ΔF/F je záporné a řádově v jednotkách procent.",
      "The filter sits on the long-wavelength slope. On depolarization the spectrum moves to shorter wavelengths, so the filter passes less light: ΔF/F is negative and of the order of a few percent.") },
  blue: { title: tr("Modrý svah · 570 nm", "Blue slope · 570 nm"), settings: { voltage: 20, centre: 570 },
    prompt: tr("Na krátkovlnném svahu je to naopak: posun přisune k filtru víc světla, ΔF/F je kladné. Znaménko signálu tedy závisí na tom, na které straně vrcholu filtr leží.",
      "On the short-wavelength slope it is the other way round: the shift brings more light to the filter and ΔF/F is positive. The sign of the signal therefore depends on which side of the peak the filter sits.") },
  tail: { title: tr("Daleko na svahu · 720 nm", "Far out on the slope · 720 nm"), settings: { voltage: 20, centre: 720 },
    prompt: tr("Čím dál na svah, tím větší relativní změna, ale tím méně světla filtr propustí (sleduj F₀). Málo fotonů znamená větší šum, takže se hledá kompromis mezi strmostí svahu a jasem.",
      "The further out on the slope, the larger the relative change, but the less light the filter passes (watch F₀). Few photons mean more noise, so a compromise between steepness and brightness is sought.") },
});

export function mountVsdSpectrum(root) {
  const presets = experiments();
  root.innerHTML = `<section class="card acq-sim vsd-spectrum" aria-labelledby="vsd-title">
    <header class="acq-header">
      <p class="acq-kicker">${tr("Interaktivní model", "Interactive model")}</p>
      <h2 id="vsd-title">${tr("Jak se napětí změní ve světlo", "How voltage turns into light")}</h2>
      <p>${tr("Napěťově citlivé barvivo při depolarizaci posune své emisní spektrum o několik nanometrů. Kamera za emisním filtrem vidí jen kousek spektra, takže posun vidí jako změnu jasu. Zkus filtr posouvat po spektru a sleduj, kde je změna největší.",
        "A voltage-sensitive dye shifts its emission spectrum by a few nanometres on depolarization. The camera behind an emission filter sees only a slice of the spectrum, so it sees the shift as a change of brightness. Slide the filter along the spectrum and watch where the change is largest.")}</p>
    </header>
    <div class="acq-setup">
      <div class="acq-experiments">
        <h3>${tr("Vyber pokus", "Choose an experiment")}</h3>
        <div class="acq-preset-controls">${Object.entries(presets).map(([id, test]) => `<button type="button" data-vsd-experiment="${id}" aria-pressed="false">${test.title}</button>`).join("")}</div>
        <p id="vsd-prompt" class="callout" aria-live="polite"></p>
      </div>
      <div class="acq-sliders">
        <label class="acq-slider" for="vsd-voltage"><span>${tr("Membránové napětí", "Membrane potential")} <output id="vsd-voltage-value"></output></span>
          <input id="vsd-voltage" type="range" min="-90" max="30" step="5" value="20"></label>
        <label class="acq-slider" for="vsd-centre"><span>${tr("Střed emisního filtru", "Emission filter centre")} <output id="vsd-centre-value"></output></span>
          <input id="vsd-centre" type="range" min="540" max="720" step="5" value="670"></label>
      </div>
    </div>
    <div id="vsd-metrics" class="metrics"></div>
    <p id="vsd-copy" class="callout" aria-live="polite"></p>
    <h3>${tr("Emisní spektrum a filtr", "Emission spectrum and filter")}</h3>
    ${canvas("vsd-spectrum", tr("Emisní spektrum barviva v klidu a při zvoleném napětí s vyznačeným pásmem filtru", "Emission spectrum of the dye at rest and at the chosen potential with the filter band marked"))}
    ${legend([[colors.blue, tr("Klidové napětí −85 mV", "Resting potential −85 mV")], [colors.accent, tr("Zvolené napětí", "Chosen potential")], ["var(--chart-gold-band)", tr("Pásmo filtru (30 nm)", "Filter band (30 nm)")]])}
    <h3>${tr("Kde na spektru je signál největší", "Where on the spectrum the signal is largest")}</h3>
    ${canvas("vsd-sensitivity", tr("Změna propuštěného světla ΔF/F pro zvolené napětí podle polohy filtru", "Change of transmitted light ΔF/F for the chosen potential as a function of filter position"), "short")}
    <h3>${tr("Optický signál při akčním potenciálu", "Optical signal during an action potential")}</h3>
    ${canvas("vsd-trace", tr("Změna jasu ΔF/F za filtrem při průchodu akčního potenciálu komorové buňky", "Change of brightness ΔF/F behind the filter during a ventricular action potential"), "short")}
    <div class="callout"><p>${tr("<b>Proč pohyb nejde odfiltrovat:</b> kontrakce mění jas tkáně ve stejných frekvencích jako akční potenciál, takže ho filtr v čase ani ve spektru neoddělí. Řeší se mimo filtraci: elektromechanickým odpojením (blebbistatin, cytochalasin D, které zastaví kontrakci a nechají akční potenciál), mechanickou fixací, nebo poměrovým měřením ve dvou pásmech, kde napětí mění signály opačně a pohyb stejně (poměr pohyb zruší).",
      "<b>Why motion cannot be filtered out:</b> contraction changes tissue brightness at the same frequencies as the action potential, so a filter separates it neither in time nor in spectrum. It is solved outside filtering: by electromechanical uncoupling (blebbistatin, cytochalasin D, which stop contraction and leave the action potential), by mechanical fixation, or by ratiometric measurement in two bands where voltage changes the signals in opposite directions and motion in the same direction (the ratio cancels motion).")}</p></div>
    <details class="acq-assumptions"><summary>${tr("Jak model počítá a co zjednodušuje", "Model equations and assumptions")}</summary>
      <p>${tr(`Emisní pásmo je Gaussova křivka s maximem ${peak} nm a šířkou σ = ${sigma} nm. Při depolarizaci se celá křivka posune ke kratším vlnám o ${-shiftPer100} nm na každých 100 mV nad klidovým napětím ${rest} mV, plocha pod ní (celková emise) se nemění. Emisní filtr je pásmová propust široká ${band} nm. Propuštěné světlo F je součet křivky v pásmu filtru, F₀ je totéž při klidovém napětí a ΔF/F = (F − F₀) / F₀. Čísla jsou obecná výuková hodnota: skutečný posun, tvar spektra, excitace i znaménko závisí na barvivu, na membráně a na tkáni (u di-4-ANEPPS jde řádově o nanometry na 100 mV a o jednotky procent ΔF/F). Signál v čase používá tvar komorového akčního potenciálu z karty výše. Přednáška (snímky 46 a 48) kreslí posun opačným směrem než tento model. Směr a znaménko závisí na barvivu, excitaci a emisním pásmu, proto se pro konkrétní měření řiď experimentálními podklady.`,
        `The emission band is a Gaussian with a maximum at ${peak} nm and width σ = ${sigma} nm. On depolarization the whole curve shifts toward shorter wavelengths by ${-shiftPer100} nm for every 100 mV above the resting potential of ${rest} mV; the area under it (total emission) does not change. The emission filter is a band-pass ${band} nm wide. The transmitted light F is the sum of the curve inside the filter band, F₀ is the same at the resting potential, and ΔF/F = (F − F₀) / F₀. The numbers are general teaching values: the real shift, spectral shape, excitation and sign depend on the dye, the membrane and the tissue (for di-4-ANEPPS the order is nanometres per 100 mV and a few percent ΔF/F). The time signal uses the shape of the ventricular action potential from the card above. The lecture (slides 46 and 48) draws the shift in the opposite direction to this model. The direction and sign depend on the dye, the excitation and the emission band, so for a specific measurement follow the experimental data.`)}</p>
    </details>
    <p class="source">${tr("Podklady · Exam Topics, okruh 5 · skripta, kapitola Optické mapování · přednáška Optical mapping, sn. 2–65. Hodnoty jsou zvolené pro výukový model.",
      "Course material · Exam Topics, topic 5 · study guide chapter on optical mapping · lecture Optical mapping, slides 2–65. Values are chosen for the teaching model.")}</p>
  </section>`;
  const $ = id => root.querySelector("#vsd-" + id);
  const buttons = root.querySelectorAll("[data-vsd-experiment]");
  let active;
  const settings = () => ({ voltage: Number($("voltage").value), centre: Number($("centre").value) });
  const draw = () => {
    const state = settings();
    const model = vsdSnapshot(state);
    $("voltage-value").value = `${state.voltage} mV`;
    $("centre-value").value = `${state.centre} nm`;
    const preset = active && Object.entries(presets[active].settings).every(([key, value]) => state[key] === value);
    buttons.forEach(button => button.setAttribute("aria-pressed", String(preset && button.dataset.vsdExperiment === active)));
    $("prompt").textContent = preset ? presets[active].prompt
      : tr("Vlastní nastavení. Sleduj, jak ΔF/F závisí na poloze filtru a jak se mění znaménko přes vrchol.", "Custom setting. Watch how ΔF/F depends on the filter position and how its sign changes across the peak.");
    const sign = value => value > 0 ? "+" : value < 0 ? "−" : "";
    const signed = value => Number.isFinite(value) ? sign(value) + fmt(Math.abs(value), 1) + " %" : "—";
    const shifted = sign(model.shift) + fmt(Math.abs(model.shift), 1) + " nm";
    $("metrics").innerHTML =
      metric(tr("Posun spektra", "Spectral shift"), shifted) +
      metric(tr("Propuštěné světlo F₀ (podíl z celku)", "Transmitted light F₀ (share of total)"), fmt(100 * model.f0, 1) + " %") +
      metric("ΔF/F", signed(model.change));
    const edge = Math.abs(state.centre - peak);
    const where = edge <= 15 ? tr("na vrcholu emise", "on the emission peak") : state.centre > peak ? tr("na červeném (dlouhovlnném) svahu", "on the red (long-wavelength) slope") : tr("na modrém (krátkovlnném) svahu", "on the blue (short-wavelength) slope");
    $("copy").textContent = state.voltage === rest
      ? tr("Napětí je rovné klidovému, spektrum se neposunulo a ΔF/F je nula. Zvyš napětí.", "The potential equals the resting one, the spectrum has not shifted and ΔF/F is zero. Raise the potential.")
      : tr(`Filtr leží ${where}. Při ${state.voltage} mV se spektrum posunulo o ${shifted} a propuštěné světlo se změnilo o ${signed(model.change)}${edge <= 15 ? ", tedy skoro vůbec" : ""}.`,
        `The filter sits ${where}. At ${state.voltage} mV the spectrum moved by ${shifted} and the transmitted light changed by ${signed(model.change)}${edge <= 15 ? ", that is hardly at all" : ""}.`);
    const lambdas = grid.filter(wavelength => wavelength >= 500 && wavelength <= 780);
    plot($("spectrum"), { series: [
      { times: lambdas, values: lambdas.map(wavelength => emission(wavelength, rest)), color: colors.blue },
      { times: lambdas, values: lambdas.map(wavelength => emission(wavelength, state.voltage)), color: colors.accent },
    ], x: [500, 780], y: [0, 1.12], xLabel: tr("Vlnová délka [nm]", "Wavelength [nm]"), yLabel: tr("Relativní emise", "Relative emission"),
    bands: [{ from: state.centre - band / 2, to: state.centre + band / 2, color: "var(--chart-gold-band)" }] });
    const centres = Array.from({ length: 91 }, (_, i) => 540 + 2 * i);
    const curve = centres.map(centre => sensitivity(centre, state.voltage));
    const low = Math.min(-2, ...curve) * 1.15, high = Math.max(2, ...curve) * 1.15;
    plot($("sensitivity"), { series: [
      { times: [540, 720], values: [0, 0], color: colors.gray, dashed: true },
      { times: centres, values: curve, color: colors.accent },
      { times: [state.centre], values: [model.change], color: colors.gold, dots: true },
    ], x: [540, 720], y: [low, high], xLabel: tr("Střed filtru [nm]", "Filter centre [nm]"), yLabel: "ΔF/F [%]",
    events: [{ time: peak, color: colors.blue, label: tr("vrchol emise", "emission peak") }] });
    const trace = potential.map(volt => vsdSnapshot({ voltage: volt, centre: state.centre }).change);
    const span = Math.max(3, ...trace.map(Math.abs)) * 1.15;
    plot($("trace"), { series: [{ values: trace, step: .001, color: colors.accent }], x: [0, .4], y: [-span, span],
      xLabel: tr("Čas [s]", "Time [s]"), yLabel: "ΔF/F [%]" });
  };
  const select = id => {
    active = id;
    const { voltage, centre } = presets[id].settings;
    $("voltage").value = voltage;
    $("centre").value = centre;
    draw();
  };
  buttons.forEach(button => { button.onclick = () => select(button.dataset.vsdExperiment); });
  $("voltage").oninput = $("centre").oninput = draw;
  select("red");
}
