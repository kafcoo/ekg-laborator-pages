// B7 · Ruční práh vs adaptivní: the integrated signal of the synthetic noisy record
// (data/qrs-noisy.json, the same one the QRS lab uses) is thresholded by a fixed level and by
// a simple adaptive level. Optional slow amplitude changes are applied to the record, and the
// detections are scored against the known R positions with the shared matchPeaks().
import { language } from "../shared/i18n.js";
import { matchPeaks } from "../shared/analysis.js";
import { bounds, canvas, colors, fmt, legend, plot } from "../shared/plot.js";

const tr = (cs, en) => language === "en" ? en : cs;
const refractory = 200;  // ms, no second detection this soon after the previous one
const lag = 100;         // ms, mean delay of the integration peak behind the R wave
const memory = 4;        // adaptive level = mean of this many last detected peaks
const tolerance = 100;   // ms, same pairing tolerance as the QRS lab
const gains = {
  plain: () => 1,
  fade: (t, duration) => 1.3 - .8 * t / duration,
  breath: t => 1 + .4 * Math.sin(2 * Math.PI * .2 * t),
};

let loading;
function load() {
  loading ??= fetch("data/qrs-noisy.json").then(response => {
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
  }).catch(error => { loading = undefined; throw error; });
  return loading;
}

const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const peakWithin = (values, from, span) => {
  let best = from;
  for (let i = from; i < Math.min(values.length, from + span); i++) if (values[i] > values[best]) best = i;
  return best;
};

// Slides over the signal; `levelAt(i, found)` gives the threshold at sample i given the peaks found so far.
function detect(values, levelAt) {
  const found = [], threshold = new Float64Array(values.length);
  let last = -Infinity;
  for (let i = 0; i < values.length; i++) {
    threshold[i] = levelAt(i, found);
    if (i - last < refractory || values[i] <= threshold[i]) continue;
    const peak = peakWithin(values, i, 150);
    found.push({ index: peak, value: values[peak] });
    last = peak;
  }
  return { times: found.map(item => item.index - lag), threshold };
}

// "100 %" = the usual integration peak of a normal QRS in the unmodified record.
const typicalPeak = data => median(data.ref.map(r => Math.max(...data.mwi.slice(r + 50, r + 250))));

export function thresholdSnapshot(data, { record, fixed, adaptive }) {
  const duration = data.mwi.length / 1000;
  const gain = i => gains[record](i / 1000, duration);
  const signal = data.input.map((value, i) => value * gain(i));
  // Band-pass, derivative and squaring are homogeneous, so a slowly varying gain g scales the
  // integrated signal by about g squared.
  const mwi = data.mwi.map((value, i) => value * gain(i) ** 2);
  const typical = typicalPeak(data);
  const fixedLevel = fixed / 100 * typical;
  const initial = Math.max(...mwi.slice(0, 2000));
  const byFixed = detect(mwi, () => fixedLevel);
  const byAdaptive = detect(mwi, (i, found) => {
    const recent = found.slice(-memory);
    const level = recent.length ? recent.reduce((sum, item) => sum + item.value, 0) / recent.length : initial;
    let factor = 1;
    if (recent.length >= 2) {
      // Search-back rule: after a gap longer than 1.66 × the mean RR the level is halved.
      const meanRR = (recent.at(-1).index - recent[0].index) / (recent.length - 1);
      if (i - recent.at(-1).index > 1.66 * meanRR) factor = .5;
    }
    return adaptive / 100 * level * factor;
  });
  const score = detections => {
    const { pairs, falsePositives, missed } = matchPeaks(data.ref, detections, tolerance);
    return { tp: pairs.length, fp: falsePositives.length, fn: missed.length, falsePositives, missed, pairs,
      detections, se: 100 * pairs.length / data.ref.length, ppv: detections.length ? 100 * pairs.length / detections.length : NaN };
  };
  return { duration, signal, mwi, typical, fixedLevel, fixed: { ...score(byFixed.times), threshold: byFixed.threshold },
    adaptive: { ...score(byAdaptive.times), threshold: byAdaptive.threshold } };
}

const records = () => ({
  plain: tr("Původní záznam · stálá amplituda", "Original record · constant amplitude"),
  fade: tr("Amplituda klesá (zhoršený kontakt elektrody)", "Amplitude falls (worsening electrode contact)"),
  breath: tr("Amplituda kolísá s dýcháním (±40 %)", "Amplitude varies with breathing (±40 %)"),
});

const experiments = () => ({
  stable: { title: tr("Stálá amplituda", "Constant amplitude"), settings: { record: "plain", fixed: 50, adaptive: 50 },
    prompt: tr("Když se amplituda QRS nemění, stačí kterýkoli práh mezi hladinou šumu a špičkami QRS. Oba detektory najdou stejné stahy a jeden široký, slabý komplex (kolem 8 s) nenajde ani jeden z nich.",
      "When the QRS amplitude does not change, any threshold between the noise level and the QRS peaks will do. Both detectors find the same beats, and neither finds the one wide, weak complex (around 8 s).") },
  low: { title: tr("Příliš nízký práh", "Threshold too low"), settings: { record: "plain", fixed: 10, adaptive: 20 },
    prompt: tr("Práh těsně nad šumem přijme i vlny T a rušení. Přibývají falešné detekce (FP), klesá PPV. Citlivost zůstává vysoká.",
      "A threshold just above the noise accepts T waves and interference as well. False detections (FP) pile up and PPV drops. Sensitivity stays high.") },
  high: { title: tr("Příliš vysoký práh", "Threshold too high"), settings: { record: "plain", fixed: 120, adaptive: 80 },
    prompt: tr("Pevný práh nad všemi špičkami nenajde nic (FN), citlivost klesne k nule. Adaptivní práh je vždy jen podíl z úrovně posledních stahů, takže se přizpůsobil a stahy dál nachází.",
      "A fixed threshold above all peaks finds nothing (FN) and sensitivity drops to zero. The adaptive threshold is only ever a fraction of the level of the latest beats, so it adjusted and keeps finding beats.") },
  fade: { title: tr("Klesající amplituda", "Falling amplitude"), settings: { record: "fade", fixed: 50, adaptive: 50 },
    prompt: tr("Amplituda klesla během záznamu zhruba na třetinu. Pevný práh, který na začátku vyhovoval, postupně ztrácí stahy. Adaptivní práh klesá s nimi. Zkus pevný práh snížit: začne chytat šum.",
      "The amplitude falls to about a third over the record. A fixed threshold that suited the start loses beats one after another. The adaptive threshold falls with them. Try lowering the fixed threshold: it starts picking up noise.") },
  breath: { title: tr("Dýchání ±40 %", "Breathing ±40 %"), settings: { record: "breath", fixed: 40, adaptive: 40 },
    prompt: tr("Amplituda kolísá s dechem (přehnaně, ve skutečnosti bývá změna menší). Žádný pevný práh nevyhovuje celému záznamu. Adaptivní je jen o málo lepší: průměruje 4 poslední špičky, takže při změně amplitudy během několika stahů zaostává. Praktické detektory proto přidávají zpětné dohledání a odhad hladiny šumu.",
      "The amplitude varies with breathing (exaggerated, the real change is usually smaller). No fixed threshold suits the whole record. The adaptive one is only slightly better: it averages the last 4 peaks, so it lags when the amplitude changes within a few beats. Practical detectors therefore add search-back and a noise-level estimate.") },
});

export function mountThresholdLab(root) {
  const presets = experiments(), names = records();
  root.innerHTML = `<section class="card acq-sim threshold-lab" aria-labelledby="thr-title">
    <header class="acq-header">
      <p class="acq-kicker">${tr("Interaktivní model", "Interactive model")}</p>
      <h2 id="thr-title">${tr("Pevný a adaptivní práh", "Fixed and adaptive threshold")}</h2>
      <p>${tr("Poslední krok detektoru je rozhodnutí: je tahle špička QRS, nebo ne? Porovnej práh, který nastavíš ručně, s prahem, který se sám přizpůsobuje úrovni posledních stahů. Obě metody se počítají ze stejného integrovaného signálu a hodnotí se proti známým polohám R.",
        "The last step of a detector is a decision: is this peak a QRS or not? Compare a threshold you set by hand with one that adapts itself to the level of the latest beats. Both work on the same integrated signal and are scored against the known R positions.")}</p>
    </header>
    <p data-status role="status">${tr("Načítám záznam…", "Loading the record…")}</p>
    <div id="thr-ready" hidden>
    <div class="acq-setup">
      <div class="acq-experiments">
        <h3>${tr("Vyber pokus", "Choose an experiment")}</h3>
        <div class="acq-preset-controls">${Object.entries(presets).map(([id, test]) => `<button type="button" data-thr-experiment="${id}" aria-pressed="false">${test.title}</button>`).join("")}</div>
        <p id="thr-prompt" class="callout" aria-live="polite"></p>
      </div>
      <div class="acq-sliders">
        <label for="thr-record">${tr("Záznam", "Record")}
          <select id="thr-record">${Object.entries(names).map(([id, name]) => `<option value="${id}">${name}</option>`).join("")}</select></label>
        <label class="acq-slider" for="thr-fixed"><span>${tr("Pevný práh", "Fixed threshold")} <output id="thr-fixed-value"></output></span>
          <input id="thr-fixed" type="range" min="5" max="150" step="5" value="50"></label>
        <label class="acq-slider" for="thr-adaptive"><span>${tr("Adaptivní práh: podíl z úrovně stahů", "Adaptive threshold: fraction of the beat level")} <output id="thr-adaptive-value"></output></span>
          <input id="thr-adaptive" type="range" min="10" max="90" step="5" value="50"></label>
      </div>
    </div>
    <div class="table-wrap"><table id="thr-table" aria-live="polite"></table></div>
    <p id="thr-copy" class="callout" aria-live="polite"></p>
    <h3>${tr("EKG", "ECG")}</h3>
    ${canvas("thr-ecg", tr("Syntetické EKG s rušením a zvolenou změnou amplitudy", "Synthetic ECG with interference and the chosen amplitude change"), "short")}
    <h3>${tr("Pevný práh", "Fixed threshold")}</h3>
    ${canvas("thr-fixed-plot", tr("Integrovaný signál, pevný práh a výsledky detekce", "Integrated signal, fixed threshold and detection results"))}
    <h3>${tr("Adaptivní práh", "Adaptive threshold")}</h3>
    ${canvas("thr-adaptive-plot", tr("Integrovaný signál, adaptivní práh a výsledky detekce", "Integrated signal, adaptive threshold and detection results"))}
    ${legend([[colors.accent, tr("Správná detekce (TP)", "Correct detection (TP)")], [colors.alternate, tr("Falešná detekce (FP)", "False detection (FP)")], [colors.gray, tr("Chybějící R (FN, přerušovaná čára)", "Missed R (FN, dashed line)")], [colors.blue, tr("Integrovaný signál", "Integrated signal")], [colors.gold, tr("Práh", "Threshold")]])}
    <details class="acq-assumptions"><summary>${tr("Jak model počítá a co zjednodušuje", "Model equations and assumptions")}</summary><p id="thr-model"></p></details>
    <p class="source">${tr("Podklady · r_detecting.ipynb · Pan a Tompkins, 1985 · stejný záznam a párování jako v kartě Porovnání detekcí. Hodnoty jsou zvolené pro výukový model.",
      "Course material · r_detecting.ipynb · Pan and Tompkins, 1985 · same record and pairing as in the detection comparison card. Values are chosen for the teaching model.")}</p>
    </div>
  </section>`;
  const $ = id => root.querySelector("#thr-" + id);
  const status = root.querySelector("[data-status]");
  const buttons = root.querySelectorAll("[data-thr-experiment]");
  let data, active;
  const settings = () => ({ record: $("record").value, fixed: Number($("fixed").value), adaptive: Number($("adaptive").value) });
  const draw = () => {
    if (!data || !root.isConnected) return;
    const state = settings();
    const model = thresholdSnapshot(data, state);
    $("fixed-value").value = `${state.fixed} %`;
    $("adaptive-value").value = `${state.adaptive} %`;
    const preset = active && Object.entries(presets[active].settings).every(([key, value]) => state[key] === value);
    buttons.forEach(button => button.setAttribute("aria-pressed", String(preset && button.dataset.thrExperiment === active)));
    $("prompt").textContent = preset ? presets[active].prompt
      : tr("Vlastní nastavení. Porovnej počty TP, FP a FN obou prahů a podívej se, kde který práh chybuje.", "Custom setting. Compare the TP, FP and FN counts of both thresholds and look where each one goes wrong.");
    const pct = value => Number.isFinite(value) ? fmt(value, 0) + " %" : "—";
    const row = (name, item) => `<tr><th scope="row">${name}</th><td>${item.tp}</td><td>${item.fp}</td><td>${item.fn}</td><td>${pct(item.se)}</td><td>${pct(item.ppv)}</td></tr>`;
    $("table").innerHTML = `<thead><tr><th>${tr("Detektor", "Detector")}</th><th>TP</th><th>FP</th><th>FN</th><th>Se</th><th>PPV</th></tr></thead><tbody>${
      row(`${tr("Pevný práh", "Fixed threshold")} · ${state.fixed} %`, model.fixed)}${row(`${tr("Adaptivní práh", "Adaptive threshold")} · ${state.adaptive} %`, model.adaptive)}</tbody>`;
    const errors = item => item.fp + item.fn;
    const better = errors(model.adaptive) < errors(model.fixed) ? tr("Adaptivní práh udělal méně chyb.", "The adaptive threshold made fewer errors.")
      : errors(model.adaptive) > errors(model.fixed) ? tr("Pevný práh udělal méně chyb.", "The fixed threshold made fewer errors.")
      : tr("Oba prahy udělaly stejný počet chyb.", "Both thresholds made the same number of errors.");
    $("copy").textContent = tr(`Referenčních stahů je ${data.ref.length}. Chyby (FP + FN): pevný práh ${errors(model.fixed)}, adaptivní ${errors(model.adaptive)}. ${better}`,
      `There are ${data.ref.length} reference beats. Errors (FP + FN): fixed ${errors(model.fixed)}, adaptive ${errors(model.adaptive)}. ${better}`);
    const x = [0, model.duration];
    plot($("ecg"), { series: [{ values: model.signal, step: .001, color: colors.gray }], x, y: bounds([model.signal], .1), paper: true });
    const top = Math.max(...model.mwi) * 1.1;
    const marks = item => [
      ...item.pairs.map(([, found]) => ({ time: found / 1000, color: colors.accent, partial: true, dash: false })),
      ...item.falsePositives.map(found => ({ time: found / 1000, color: colors.alternate, partial: true, dash: false })),
      ...item.missed.map(found => ({ time: found / 1000, color: colors.gray })),
    ];
    const yLabel = tr("Integrace [(mV/s)²]", "Integration [(mV/s)²]");
    const trace = values => ({ values, step: .001, color: colors.blue });
    plot($("fixed-plot"), { series: [trace(model.mwi), { values: model.fixed.threshold, step: .001, color: colors.gold, width: 2.2 }], x, y: [0, top], yLabel, events: marks(model.fixed) });
    plot($("adaptive-plot"), { series: [trace(model.mwi), { values: model.adaptive.threshold, step: .001, color: colors.gold, width: 2.2 }], x, y: [0, top], yLabel, events: marks(model.adaptive) });
  };
  const select = id => {
    active = id;
    const { record, fixed, adaptive } = presets[id].settings;
    $("record").value = record;
    $("fixed").value = fixed;
    $("adaptive").value = adaptive;
    draw();
  };
  buttons.forEach(button => { button.onclick = () => select(button.dataset.thrExperiment); });
  $("record").onchange = $("fixed").oninput = $("adaptive").oninput = draw;
  load().then(loaded => {
    if (!root.isConnected) return;
    data = loaded;
    status.hidden = true;
    const typical = typicalPeak(data);
    $("model").textContent = tr(`Vstupem je integrovaný signál syntetického záznamu s rušením z laboratoře QRS (pásmová propust, derivace, umocnění, klouzavé okno 150 ms). Změna amplitudy se na záznam aplikuje jako pomalé zesílení g(t). Protože pásmová propust, derivace i umocnění jsou homogenní, integrovaný signál se zhruba násobí g². Detekce: první vzorek nad prahem začne kandidáta, za špičku se vezme maximum v následujících 150 ms a pak 200 ms nelze detekovat znovu. Poloha značky je špička mínus ${lag} ms (průměrné zpoždění integrace za R). Pevný práh je zvolený procentem typické špičky normálního QRS v původním záznamu (100 % ≈ ${fmt(typical, 0)} (mV/s)²). Adaptivní práh je zvolený podíl z průměru posledních ${memory} detekovaných špiček. Po mezeře delší než 1,66násobek průměrného RR se práh sníží na polovinu (zpětné dohledání). Na začátku se úroveň odhadne z prvních 2 s. TP, FP a FN se počítají funkcí párování z laboratoře QRS s tolerancí ±${tolerance} ms. Jde o výukové zjednodušení, ne o úplný Pan–Tompkins se dvěma sadami prahů.`, `The input is the integrated signal of the synthetic noisy record from the QRS lab (band-pass, derivative, squaring, 150 ms moving window). The amplitude change is applied to the record as a slow gain g(t). Because band-pass, derivative and squaring are homogeneous, the integrated signal is scaled by roughly g². Detection: the first sample above the threshold starts a candidate, the peak is the maximum in the next 150 ms, and no new detection is allowed for 200 ms. The marker position is the peak minus ${lag} ms (the mean delay of the integration behind R). The fixed threshold is set as a percentage of the usual peak of a normal QRS in the original record (100 % ≈ ${fmt(typical, 0)} (mV/s)²). The adaptive threshold is a chosen fraction of the mean of the last ${memory} detected peaks. After a gap longer than 1.66 × the mean RR the threshold is halved (search-back). At the start the level is estimated from the first 2 s. TP, FP and FN are counted with the pairing function of the QRS lab, tolerance ±${tolerance} ms. This is a teaching simplification, not a full Pan–Tompkins with two sets of thresholds.`);
    $("ready").hidden = false;
    select("stable");
  }).catch(error => {
    if (!root.isConnected) return;
    console.error(error);
    status.textContent = tr("Data se nepodařilo načíst. Ověř, že aplikaci otevíráš přes lokální HTTP server, a obnov stránku.",
      "The data could not be loaded. Make sure you open the app through a local HTTP server, and reload the page.");
  });
}
