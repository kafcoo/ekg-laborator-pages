// Idealized amplitude models with half-power gain at the marked edges.
const shape = ratio => 1 / Math.hypot(1, ratio);
const bandRatio = (f, low, high) => (f * f - low * high) / ((high - low) * f);
const filterPanels = [
  ["High-pass", 0.005, 0.5, [[0.05, "0.05"]], f => shape(0.05 / f)],
  ["Low-pass", 15, 1500, [[150, "150"]], f => shape(f / 150)],
  ["Band-pass", 0.1, 400, [[1, "1"], [40, "40"]], f => shape(bandRatio(f, 1, 40))],
  ["Power-line notch", 44, 57, [[49, "49"], [51, "51"]], f => shape(1 / bandRatio(f, 49, 51))],
].map(([label, low, high, edges, response], index) => {
  const x = f => 31 + 126 * Math.log(f / low) / Math.log(high / low);
  const y = amplitude => 105 - 64 * amplitude;
  const half = y(Math.SQRT1_2);
  const curve = Array.from({ length: 161 }, (_, i) => {
    const f = low * (high / low) ** (i / 160);
    return `${i === 0 ? "M" : "L"}${x(f).toFixed(2)} ${y(response(f)).toFixed(2)}`;
  }).join("");
  return `<g transform="translate(${(index % 2) * 180} ${Math.floor(index / 2) * 150})">
  <text x="16" y="21" fill="currentColor" font-size="15">${label}</text>
  <path d="M31 36V105H159M31 41H157" fill="none" stroke="var(--line)"/>
  <path d="M31 ${half}H157" stroke="var(--muted)" stroke-dasharray="3 3"/>
  <path d="${curve}" fill="none" stroke="var(--accent)" stroke-width="2.2"/>
  <g fill="currentColor" font-size="13">
  <text x="25" y="45" text-anchor="end">1</text><text x="25" y="110" text-anchor="end">0</text>
  ${edges.map(([f, tick]) => `<path d="M${x(f)} ${half}V106" stroke="var(--muted)" stroke-dasharray="3 3"/><circle cx="${x(f)}" cy="${half}" r="3" fill="var(--accent)"/><text x="${x(f)}" y="124" text-anchor="middle">${tick}</text>`).join("")}
  <text x="159" y="123" text-anchor="end">Hz</text>
  </g></g>`;
}).join("");

export default {
  title: "ECG filtering and adaptive interference cancellation",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">ECG filtering - types of filters and specific values of filter cut-off frequencies, including reasoning for setting these specific values. The principle, properties and reason for using adaptive filtering of the ECG recording (but not the algorithms of adaptive filters).</p></details>

<h2>Start with what the trace needs to show</h2>
<p>When the baseline slowly rises and falls with breathing, the reference for measuring the ST segment also moves. Power-line interference adds a fast, regular ripple. Muscle activity often produces irregular broadband noise that hides small waves. These three effects differ in frequency content, so they call for different filters. <a href="#skripta/8">Chapter 8</a> explains where interference comes from and how to reduce it at acquisition.</p>
<p>Baseline drift has most of its energy at low frequencies. The lecture gives components in the 0–3 Hz range for respiration and motion, depending on how quickly the person moves. Power-line interference is near 50 Hz in Europe and 60 Hz in some countries. Harmonics may also appear. Muscle noise (EMG) spans a broad band that overlaps the ECG itself. An abrupt change in contact has slow and fast components. A filter may respond to a sharp step with a transient that further alters the original recording.</p>

<h2>What each filter passes</h2>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">Type</th><th scope="col">Example cutoffs and purpose</th></tr></thead>
<tbody>
<tr><th scope="row">High-pass</th><td>0.05 Hz for routine diagnostic recording. Attenuates the DC component and very slow changes. A higher 0.5 Hz cutoff for rhythm monitoring reduces drift more, but can change ST and T when using a conventional causal filter.</td></tr>
<tr><th scope="row">Low-pass</th><td>150 Hz for diagnostic morphology in adults. Suppresses higher frequencies while retaining most fast details. For rhythm monitoring, 35–40 Hz removes more fast interference at the cost of smoothing the QRS.</td></tr>
<tr><th scope="row">Band-pass</th><td>For example, 1–40 Hz in the analogue circuit from the lecture or around 5–15 Hz in a QRS detection branch. Attenuates both ends of the spectrum, including slow waves and high-frequency details of the wanted signal.</td></tr>
<tr><th scope="row">Band-stop</th><td>A narrow notch around 50 Hz, for example with cutoffs of 49–51 Hz in the practical exercise. Targets mains hum and also attenuates wanted ECG content near 50 Hz.</td></tr>
</tbody>
</table>
</div>

<figure>
<svg viewBox="0 0 360 303" role="img" aria-label="Four model magnitude responses. High-pass with a cutoff at 0.05 Hz, low-pass at 150 Hz, band-pass at 1 and 40 Hz, and a narrow notch at 49 and 51 Hz. Dots mark the 3 decibel drop.">
<path d="M180 11V289M12 139H348" fill="none" stroke="var(--line)"/>
${filterPanels}
</svg>
<figcaption><strong>What attenuation looks like.</strong> The vertical axis is the ratio of output to input amplitude |H(f)|. A value of 1 means the input passes at full amplitude. A dot and the dashed horizontal line mark the 3 dB cutoff in these models (about 0.707 of the original amplitude). Each panel has its own logarithmic frequency axis, with the notch panel zoomed in around 50 Hz.</figcaption>
</figure>

<h2>Justifying the cutoff frequencies</h2>
<p><strong>Diagnostic recording.</strong> The aim is to preserve gradual changes as well as short deflections. The 0.05 Hz lower cutoff corresponds to a period of 20 seconds. This keeps slower components in the band, allowing the ST segment and T wave to retain their shape. The trade-off is that some respiration-related drift passes as well. After recording, a slow trend can be estimated from suitable isoelectric segments and subtracted. An overly flexible estimate can capture and remove real physiological changes too. In adults, choose an upper cutoff of approximately 150 Hz because the high-frequency components preserve sharp edges and subtle QRS notches and improve amplitude measurements. The lecture also gives an older 100 Hz limit and notes that some paediatric recordings need up to 250 Hz because some deflections are shorter.</p>
<p><strong>Slides 44 and 46 give different figures.</strong> Slide 44 gives the usual diagnostic band starting at 0.05 Hz. Slide 46 quotes 0.5 Hz as the routine AHA setting, while the original recommendation specifies 0.05 Hz. It permits a higher lower cutoff up to 0.67 Hz with suitable digital filtering that introduces no phase distortion and meets fidelity requirements. The illustration on slide 48 shows how a conventional 0.5 Hz high-pass filter can flatten the baseline while creating an apparent ST shift in the same beat.</p>
<p><strong>Rhythm monitoring.</strong> To see the timing and regularity of beats, a lower cutoff near 0.5 Hz and an upper cutoff around 35–40 Hz can be practical. The higher lower cutoff attenuates respiration-related wander, and the lower upper cutoff reduces some EMG. Slide 71 gives 35 Hz as an example of a muscle filter with an acceptable impact on QRS for that purpose, and 25 Hz for rhythm alone. Lowering the upper cutoff trades some peaks, notches and QRS amplitude accuracy for a calmer trace. EMG below the cutoff remains. Such a bandwidth is mainly useful for monitoring rhythm.</p>
<p><strong>QRS detection.</strong> A band around 5–15 Hz is a classic design example for emphasising QRS energy before detection. Pan and Tompkins implemented a passband at approximately 5–12 Hz at the 3 dB points. The lower cutoff suppresses drift and much of the slower P- and T-wave content, while the upper cutoff reduces fast EMG and hum. QRS energy also lies outside this band, so its morphology changes. The main aim of the detector is reliable beat timing. Account for the detector delay or refine the beat time using the original trace.</p>
<p><strong>Power-line interference.</strong> A narrow notch centred on the actual mains frequency retains more nearby components than a low-pass filter set below 50 Hz. A notch that is too narrow may miss interference that has drifted slightly, while a wider one affects more of the QRS. A very selective filter can ring briefly after a sharp change. Reduce interference during recording first and apply a notch as warranted by its strength and the purpose of the measurement.</p>

<h2>Amplitude and phase jointly determine shape</h2>
<p>The magnitude response tells you how strongly a filter attenuates each frequency. The cutoff lies in the transition between bands. Its exact definition depends on the design, and the examples shown use a 3 dB drop. The phase response determines how each component shifts in time. An equal delay for all components shifts the trace in time. The shape stays the same if their amplitude ratios are also preserved. Different delays change how the components align and therefore change the shape, particularly at the QRS-to-ST transition. Forward–backward processing can eliminate phase shift in a completed recording. It changes the resulting attenuation and requires care at the ends of the record.</p>

<h2>When adaptive filtering helps</h2>
<p>A fixed filter uses the same coefficients throughout the recording. But electrode movement can change the amplitude and phase of mains hum. Given a <strong>reference signal</strong> that tracks the same interference and contains as little ECG as possible, the filter can estimate how the interference in that reference entered the measured channel. It subtracts this estimate from the noisy ECG. The difference is both the output and the <strong>error signal</strong> used to adapt the coefficients. The filter looks for a component in the difference that is related to the reference and updates its estimate accordingly.</p>
<figure>
<svg viewBox="0 0 360 218" role="img" aria-label="Noisy ECG enters the subtractor. An adaptive filter uses the reference to estimate the interference, which is subtracted. The output feeds back to adjust the coefficients.">
<defs><marker id="adaptive-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>
<rect x="22" y="146" width="147" height="43" rx="8" fill="var(--accent-surface)" stroke="var(--line)"/>
<circle cx="238" cy="61" r="18" fill="none" stroke="var(--muted)" stroke-width="2"/>
<g fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#adaptive-tip)">
<path d="M31 61H219"/><path d="M256 61H329"/><path d="M95 121V145"/><path d="M169 167H238V80"/>
<path d="M319 61V204H95V190" stroke-dasharray="5 4"/>
</g>
<circle cx="319" cy="61" r="3.4" fill="var(--accent)"/>
<g fill="currentColor" font-size="16"><text x="30" y="46">ECG + noise</text><text x="231" y="67">Σ</text><text x="201" y="52">+</text><text x="247" y="95">−</text>
<text x="264" y="45">Output e</text><text x="60" y="112">Reference</text><text x="35" y="173">Adaptive filter</text><text x="252" y="136">Noise</text><text x="252" y="155">estimate</text></g>
</svg>
<figcaption>Adaptive interference cancellation. The solid path goes from the reference to the estimate and subtraction. The dashed path feeds error e back to adjust the filter. The output contains the ECG and any interference that remains.</figcaption>
</figure>
<p>An independently measured mains field could serve as the reference. If the reference is weakly correlated with the interference, the estimate will be of little use. If the reference includes real ECG activity, subtraction can also suppress part of the wanted signal. The filter needs time to adapt to a rapid change. The advantage is that it can follow changing interference selectively, including interference within a band where a broad fixed notch would remove useful components.</p>
<p><a href="#filtrace/12/skripta">Compare filters on an ECG in the filtering lab →</a></p>

<section><h2>Oral exam outline · 7 minutes</h2><ol>
<li><strong>1 min · Interference.</strong> Relate drift, hum and EMG to their spectral content.</li>
<li><strong>2½ min · Types and cutoffs.</strong> Explain high-pass, low-pass, band-pass, band-stop and the 50 Hz notch. For each, say what it removes from the interference and from the ECG.</li>
<li><strong>1½ min · Purpose and shape.</strong> Compare diagnostic bandwidth, rhythm monitoring and detection. Explain how amplitude and phase affect QRS and ST.</li>
<li><strong>2 min · Adaptation.</strong> Draw the reference, estimate and subtraction. Describe the error signal and the value and limitations of the reference.</li>
</ol></section>
<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 2, question 12. Šum v EKG (ECG noise), slides 6–38, 39–71 and 87–90. ECG acquisition HW, slides 38–43. Practical exercise ecg_filtering_student.ipynb.<br>
<strong>Further reading</strong> · <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2007.01.024">AHA/ACCF/HRS – ECG cutoffs and fidelity</a>, <a href="https://doi.org/10.1109/TBME.1985.325532">Pan and Tompkins – QRS detection</a>.</p>`
};
