const traces = [
  ["Clean ECG", () => 0],
  ["Power-line interference", t => 4 * Math.sin(2 * Math.PI * 50 * t)],
  ["Baseline wander", t => 10 * Math.sin(2 * Math.PI * 0.6 * t)],
  ["Muscle noise", t => Math.exp(-((t - 1.06) ** 2) / 0.055) *
    (6 * Math.sin(2 * Math.PI * 26 * t) + 4 * Math.sin(2 * Math.PI * 35 * t))],
  ["Electrode motion", t => t < 0.96 ? 0 : 17 * Math.exp(-(t - 0.96) / 0.24)],
];

function tracePath(offset, interference) {
  return Array.from({ length: 801 }, (_, sample) => {
    const t = sample / 400;
    const phase = t % 0.8;
    const wave = (center, width) => Math.exp(-(((phase - center) / width) ** 2));
    const ecg = 4 * wave(0.13, 0.035) - 4 * wave(0.273, 0.012) +
      23 * wave(0.3, 0.015) - 6 * wave(0.329, 0.016) + 7 * wave(0.52, 0.075);
    return `${sample ? "L" : "M"}${(20 + 160 * t).toFixed(2)} ${(offset - ecg - interference(t)).toFixed(2)}`;
  }).join("");
}

const waveforms = traces.map(([label, interference], index) => {
  const offset = 58 + 68 * index;
  return `<text x="20" y="${offset - 40}">${label}</text>
    <path d="M20 ${offset}H340" stroke="var(--line)"/>
    <path d="${tracePath(offset, interference)}" fill="none" stroke="var(--accent)" stroke-width="1.5"/>`;
}).join("");

const chain = [
  ["Heart → tissue → electrodes", "Potential difference at the surface"],
  ["Instrumentation amplifier", "Low gain · common-mode rejection"],
  ["High-pass filter", "Reduces baseline drift and offset"],
  ["Further amplification", "Uses the converter's input range"],
  ["Low-pass filter", "Analogue bandwidth limiting before ADC"],
  ["ADC → digital recording", "Sampling and quantisation"],
];

export default {
  title: "ECG acquisition and interference suppression",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">Useful and disturbing component in ECG recording: origin, characteristic properties (amplitude, frequency, repetitive patterns). Ways to suppress distortions and noise in ECG recording. Block diagram of chaining of amplifiers and filters for ECG acquisition. Noise in ECG and methods of its removal, modification of limb leads in order to suppress noise.</p></details>

<h2>From the heart's electrical activity to voltage at the skin</h2>
<p>As an impulse travels through the heart muscle, neighbouring regions are at different stages of depolarisation and repolarisation. This produces currents and an electric field detectable at the body surface because the tissues conduct electricity. Two electrodes sense potentials at different sites, and the lead specifies the difference and its polarity. The trace combines the activity of many cells as seen from a particular direction. <a href="#skripta/5">Chapter 5</a> explains the action potential of a single cell, and <a href="#skripta/6">chapter 6</a> covers lead directions.</p>
<p>The ECG acquisition lecture gives a typical differential voltage of <strong>0.4 to 3 mV</strong> and an indicative R-wave amplitude of 1 mV. Both the size and sign of a deflection vary among leads in the same person. In regular sinus rhythm, the P–QRS–T sequence repeats. Because beat intervals and shape can vary, the ECG is quasi-periodic. At 60 beats per minute, the pattern repeats about once per second, or at 1 Hz. Within a beat, the lecture places substantial T-wave components around 1–2 Hz and QRS components around 10 Hz and above. Accurately capturing steep edges or small notches also requires higher frequencies.</p>

<h2>Recognising what has entered the recording</h2>
<p>The wanted component carries information about cardiac activity. <strong>Noise</strong> here includes anything that degrades the measurement, from regular hum to irregular muscle potentials. An <strong>artefact</strong> arises from recording conditions or errors and can resemble a true change in the ECG. Examples include a step after a cable is pulled or an apparent change in the ST segment caused by a filter. Look at shape, timing and frequency content. Compare interference with the signal at the same point in the chain. Slide 25 puts the body's common-mode electromagnetic interference in the tens of mV, while the wanted difference between the electrodes is only a few mV. Only the portion converted to differential voltage or passed by the amplifier's finite common-mode rejection appears in the lead. Even slight hum can conceal a small P wave. Compare baseline wander with ST height and spikes from electromyographic (EMG) noise or contact movement with QRS amplitude. There is no single amplitude for these disturbances because they depend on motion, muscle tension and contact quality.</p>
<figure>
<svg viewBox="0 0 360 383" role="img" aria-label="The same model ECG shown clean and with power-line interference, slow baseline drift, muscle activity and an abrupt shift in electrode contact. The horizontal axis runs from 0 to 2 seconds.">
<g fill="currentColor">${waveforms}
<text x="20" y="376" text-anchor="middle">0</text><text x="180" y="376" text-anchor="middle">1</text><text x="340" y="376" text-anchor="end">2 s</text></g>
<path d="M20 357H340m-320 -4v8m160 -8v8m160 -8v8" fill="none" stroke="var(--muted)"/>
</svg>
<figcaption>Model traces on the same time scale. Look for tight, regular ripples from power-line interference, slow rise and fall of the baseline, a burst of irregular-looking muscle activity and a sudden contact shift that settles back. The vertical voltage scale is illustrative.</figcaption>
</figure>

<h2>Four common sources of interference and how to reduce them</h2>
<p><strong>Power-line interference</strong> is approximately sinusoidal, at about 50 Hz in Europe, with a period of 20 ms. It produces a narrow spectral peak and sometimes harmonics. The mains electric field couples capacitively to the body and cables. Changes in magnetic flux can also induce voltage in loops of wire. Measures include moving away from the source, keeping cable loops small, using the manufacturer's shielding, matching contact impedances and using an instrumentation amplifier and a driven right leg (DRL) circuit. A narrow band-stop or <em>notch filter</em> can suppress residual interference. It also removes some ECG content around 50 Hz and can ring after a steep QRS.</p>
<p><strong>Baseline wander</strong> shifts whole beats up and down. According to the lecture, it can extend to around 3 Hz. With breathing, chest motion changes the position of the heart and the conductivity of tissues. Perspiration and slow changes at the electrode–skin interface add drift. Stable, uniform contact and a relaxed position help. During processing, a high-pass filter can reduce drift, or the slowly varying baseline can be estimated and subtracted. A cutoff that is too high or an unsuitable high-pass phase response can distort the ST segment and T wave in particular. A baseline estimate can also affect the wanted signal if the wrong reference points are chosen.</p>
<p><strong>Electromyographic noise</strong> (EMG noise) arises from activation of skeletal muscles, for example during tremor, fist clenching or exercise. In the time trace it appears as rapid, irregular deflections, often in distinct bursts. Its broad spectrum overlaps P–QRS–T. In the lecture examples, resting recordings show stronger content above 100 Hz, while exercise interference can extend down to around 10 Hz. A comfortable position with supported limbs or a suitable choice of workload can help. A low-pass filter smooths some EMG noise, but it also lowers the R peak and smooths sharp details. Averaging similar beats reduces random contamination at the cost of information about individual beats.</p>
<p>A <strong>motion artefact</strong> can begin with a step or spike and then gradually settle. Pulling on a cable or moving an electrode changes both the contact impedance and the voltage at the interface. The slow component adds drift, while a sharp edge has a broad spectrum that may reach the 1–15 Hz range or be mistaken for an R peak. A stable electrode pad and secured cable reduce the underlying cause. If contact is lost or the trace clips, it is worth correcting the recording conditions and taking a new recording. Strong filtering of the step can also suppress the QRS. Interpolation yields only an estimate. Likewise, a short pulse from nearby high-power equipment can corrupt part of a beat.</p>
<figure>
<svg viewBox="0 0 360 170" role="img" aria-label="Schematic overlap on a logarithmic frequency axis. Drift extends into the low-frequency ECG range. Power-line interference lies at 50 Hz within the ECG band, and EMG noise spans a broad range.">
<g stroke-width="5" stroke-linecap="round">
<path d="M112 29H284" stroke="var(--accent)"/><path d="M95 56H200" stroke="var(--chart-blue)"/>
<path d="M260 74v18" stroke="var(--chart-blue)"/><path d="M225 109H330" stroke="var(--chart-blue)" stroke-dasharray="6 5"/>
</g>
<path d="M101 50l-7 6 7 6" fill="none" stroke="var(--chart-blue)" stroke-width="2.5"/>
<path d="M95 133H333m-206 -4v8m49 -8v8m49 -8v8m35 -8v8m34 -8v8" stroke="var(--muted)" fill="none"/>
<g fill="currentColor"><text x="16" y="34">ECG</text><text x="16" y="61">Drift</text><text x="16" y="88">Hum</text><text x="16" y="114">EMG</text>
<g text-anchor="middle"><text x="127" y="154">0.1</text><text x="176" y="154">1</text><text x="225" y="154">10</text><text x="260" y="154">50</text><text x="294" y="154">250</text></g><text x="332" y="154">Hz</text></g>
</svg>
<figcaption>Approximate ranges on a logarithmic frequency axis. Amplitude is unspecified. Notice how the hum marker sits inside the ECG band. Drift also extends below the left edge of the plot, and the EMG range varies with recording conditions. No single frequency boundary can separate the wanted signal from interference.</figcaption>
</figure>

<h2>Why the order of the stages matters</h2>
<figure>
<svg viewBox="0 0 360 417" role="img" aria-label="The chain runs from the body and electrodes through an instrumentation amplifier, a high-pass filter, further amplification and an analogue low-pass filter to the analogue-to-digital converter. A branch from the input stage leads back to the body through the DRL circuit.">
<g text-anchor="middle" fill="currentColor">${chain.map(([label, detail], i) => {
  const y = 8 + i * 70;
  return `<rect x="21" y="${y}" width="${i < 2 ? 257 : 318}" height="51" rx="8" fill="var(--accent-surface)" stroke="var(--line)"/>
  <text x="${i < 2 ? 150 : 180}" y="${y + 20}" font-size="17">${label}</text><text x="${i < 2 ? 150 : 180}" y="${y + 39}" fill="var(--muted)" font-size="${i < 2 ? 13 : 15}">${detail}</text>
  ${i < chain.length - 1 ? `<path d="M${i === 0 ? 150 : 180} ${y + 55}v10m-4 -4 4 4 4 -4" stroke="var(--accent)" stroke-width="2" fill="none"/>` : ""}`;
}).join("")}</g>
<path d="M278 105H317V82M317 53V34H280m7-5-7 5 7 5" fill="none" stroke="var(--chart-blue)" stroke-width="1.8" stroke-dasharray="4 3"/>
<rect x="294" y="53" width="46" height="29" rx="6" fill="var(--chart-blue-band)" stroke="var(--chart-blue)"/>
<text x="317" y="72" text-anchor="middle" fill="var(--chart-blue)" font-size="14">DRL</text>
<text x="329" y="39" fill="currentColor" font-size="12">RL</text>
</svg>
<figcaption>Analogue chain from slide 35, with the DRL loop added from slide 26. Note the split gain around the high-pass filter and the low-pass filter before analogue-to-digital conversion. The DRL forms its own feedback loop at the input, and depending on the design, a notch filter can sit in the analogue or digital stage.</figcaption>
</figure>
<p>The input <strong>instrumentation amplifier</strong> loads the electrodes as little as possible, amplifies the difference and rejects voltage common to both inputs. Alongside the ECG, the differential signal contains a DC offset from the electrode pair. The initial gain in the lecture example is therefore only 5×. Once a <strong>high-pass filter</strong> reduces the offset, a further 25× gain makes use of the converter's range. This preserves headroom for the input voltage. If the first stage exceeds its operating range and clips, later filters cannot restore the original values.</p>
<p>An analogue <strong>low-pass filter</strong> attenuates components above the wanted band and helps prevent <strong>aliasing</strong>, in which high frequencies appear at lower ones after sampling. At 500 samples per second, for example, a 350 Hz component appears identical to a 150 Hz component of the appropriate phase. A digital filter cannot then tell which frequency was originally present. The analogue-to-digital converter (ADC) maps instantaneous voltages to numbers at regular intervals. Digital processing works on the information that survived acquisition.</p>
<p><strong>Choosing bandwidth for the purpose.</strong> A representative resting diagnostic bandwidth for adults is 0.05–150 Hz. In infants, an upper cutoff of 250 Hz can help preserve fast detail. Slides 11 and 28 of the hardware lecture also give other limits (a 0.01 Hz lower cutoff and a 125 Hz upper cutoff for adults). This chapter follows the recommendation cited in <i>Šum v EKG</i> (ECG noise) and its interpretation in the expert consensus. A narrower band, such as approximately 0.5–40 Hz for rhythm monitoring, is a compromise for seeing beats. Diagnostic recordings also need to preserve slow segments and small details. Question 12 covers the choice of digital filters in more depth.</p>

<h2>When the person needs to move during recording</h2>
<p>During exercise or ambulatory monitoring, moving limb electrodes closer to the torso can reduce electrode motion. In the <strong>Mason–Likar</strong> modification, the arm electrodes move below the clavicles and the left leg electrode moves to the left anterior axillary line between the costal margin and iliac crest. The chest electrodes remain in standard positions. Limb potentials change, which can affect QRS amplitude and shape as well as the Wilson reference for the chest leads. Record the modified placement. Consistent placement matters when comparing serial diagnostic ECGs.</p>
<p><a href="#filtrace/8/skripta">Compare traces and filter effects in the lab →</a><br>
<a href="#snimani/8/skripta">Explore the full measurement chain in the ECG acquisition lab →</a></p>

<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 1, question 8. ECG acquisition, slides 2–7, 9–18, 22–35 and 63–68. Šum v EKG (ECG noise), slides 6–38, 40–50 and 60–71.<br>
<strong>Further reading</strong> · Kligfield et al., <a href="https://pubmed.ncbi.nlm.nih.gov/17349896/">AHA/ACCF/HRS – ECG technology</a>, and <a href="https://academic.oup.com/eurheartjsupp/article/19/suppl_D/D190/3792745">ANMCO/AIIC/SIT consensus – Diagnostic bandwidth and recording fidelity</a>.</p>
<section><h2>Oral exam outline · 7 minutes</h2>
<ol>
<li><strong>1 min · Wanted signal.</strong> Explain where surface voltage comes from, its typical size and repetition, and how the fast QRS differs from the slower T wave.</li>
<li><strong>2 min · Interference.</strong> For hum, drift, EMG and motion, give the cause, size relative to ECG, time and frequency signatures, and ways to reduce it.</li>
<li><strong>2 min · Measurement chain.</strong> Draw the stages. Justify the split gain, the high-pass filter and analogue protection against aliasing.</li>
<li><strong>1 min · Bandwidth choice.</strong> Compare diagnostic ECG and rhythm monitoring. Explain how filtering affects ST and QRS.</li>
<li><strong>1 min · Electrode placement.</strong> Describe the Mason–Likar modification, its benefit and the consequences for comparing recordings.</li>
</ol></section>`
};
