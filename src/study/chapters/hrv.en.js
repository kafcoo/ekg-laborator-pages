const intervals = [760, 840, 840, 760, 800, 860, 810, 750];
const timeX = seconds => 53 + seconds * 42;
const intervalY = nn => 220 - (nn - 700) * 0.48;
let elapsed = 0;
const tachogram = intervals.map(nn => {
  elapsed += nn;
  return [timeX(elapsed / 1000), intervalY(nn)];
});
const rPeaks = [timeX(0), ...tachogram.map(([x]) => x)];

const poincare = [790, 815, 836, 847, 865, 840, 850, 822, 810, 789, 773, 755, 767, 753, 780, 792];
const nextIntervals = poincare.slice(1).map((next, index) => [
  77 + (poincare[index] - 720) * 1.15,
  216 - (next - 720) * 1.15,
]);

export default {
  title: "Heart rate variability",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">Heart rate variability. Reasons for heart rhythm variability and the diagnostic significance of the presence of heart variability. HRV evaluation parameters (calculation principle - yes, output format {is it a number or a graph (including axis labels) or a diagram?} - yes, formulas - no, algorithms - no, diagnostic significance of specific numerical results - no).</p></details>

<h2>The same average rate can hide different rhythms</h2>
<p><strong>Heart rate variability</strong> (HRV) describes how much the intervals between normal beats vary. Two people can have similar mean heart rates, yet one person's beat intervals may change more than the other's. One interval gives the rate at that instant. HRV requires a sequence of intervals and describes how their lengths vary.</p>
<p>The sinus node responds continuously to the autonomic nervous system. Sympathetic activity usually accelerates firing, while parasympathetic activity through the vagus nerve slows it and can change it rapidly from beat to beat. During quiet breathing, intervals typically shorten on inspiration and lengthen on expiration. This <strong>respiratory sinus arrhythmia</strong> (RSA) is an example of physiological regulation. The baroreflex also contributes. When blood pressure rises, receptors in some arterial walls sense the increased stretch. The reflex increases parasympathetic action on the heart and lengthens the intervals between beats. Posture, exercise, sleep, age, stress and medication also influence HRV. Variability shows that sinus rhythm is continually adapting. Under comparable conditions, HRV can serve as one marker of autonomic regulation or help assess risk after myocardial infarction, as discussed in the lecture.</p>

<h2>From R waves to a heart rate tachogram</h2>
<p>Locate the R waves and subtract successive timestamps. Each difference is an <strong>RR interval</strong>. An <strong>NN (normal-to-normal) interval</strong> is the interval between consecutive normal sinus beats. In a clean sinus recording, the RR and NN series coincide. If the detector misses an R wave, two intervals merge into one long interval. A false detection splits an interval. A premature beat can produce a short and then a long RR interval through a different mechanism from ordinary sinus variation. Check the detections against the ECG, mark ectopy and artefacts, and use reliable segments or documented corrections for analysis. A gap after excluding a beat cannot be treated as a valid NN interval.</p>
<figure>
<svg viewBox="0 0 360 268" role="img" aria-label="Example ECG with nine normal beats and two marked RR intervals, which are also NN intervals. The tachogram below shows eight interval lengths in milliseconds against time in seconds. Each point is placed at the time of the second R wave of the pair.">
<path d="M53 72H336M53 115V220H336" fill="none" stroke="var(--muted)"/>
<g fill="currentColor" font-size="16">
<text x="53" y="18">Model ECG</text><text x="53" y="111">NN (ms)</text><text x="335" y="260" text-anchor="end">Time (s)</text>
${[700, 800, 900].map(value => `<path d="M53 ${intervalY(value)}H335" stroke="var(--line)" stroke-dasharray="4 4"/><text x="46" y="${intervalY(value) + 5}" text-anchor="end">${value}</text>`).join("")}
${[0, 2, 4, 6].map(t => `<path d="M${timeX(t)} 220v5" stroke="var(--muted)"/><text x="${timeX(t)}" y="243" text-anchor="middle">${t}</text>`).join("")}
</g>
<g stroke="var(--chart-blue)" stroke-width="1.25" fill="none">
${rPeaks.slice(0, 3).map((xp,i) => `<path d="M${xp} 40V48 M${xp} 54V${i > 0 ? tachogram[i-1][1] : 82}" stroke-dasharray="3 3"/>`).join("")}
<path d="M${rPeaks[0]} 44H${rPeaks[2]}"/>
</g>
<g fill="var(--chart-blue)" font-size="13">
<text x="${(rPeaks[0] + rPeaks[1]) / 2}" y="37" text-anchor="middle">RR₁</text>
<text x="${(rPeaks[1] + rPeaks[2]) / 2}" y="37" text-anchor="middle">RR₂</text>
</g>
<g fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linejoin="round">
${rPeaks.map(xp => `<path d="M${xp-8} 72q2-6 4 0h2.4l.7 4 .9-21 1 24 1.2-7h4q4-8 8 0"/>`).join("")}
<polyline points="${tachogram.map(point => point.join(",")).join(" ")}"/>
</g>
${tachogram.map(([px, py]) => `<circle cx="${px}" cy="${py}" r="3.2" fill="var(--accent)"/>`).join("")}
</svg>
<figcaption><strong>From two R waves to a single point.</strong> All beats are normal in this example, so the marked RR intervals are also NN intervals. The first is 760 ms and the second 840 ms. Vertical guides link the closing R wave to the point for the corresponding interval length. The connecting line helps show their order. A tachogram can alternatively use interval index on the x-axis.</figcaption>
</figure>

<h2>Time-domain measures and the histogram</h2>
<p>Compare the NN series 760, 760, 840, 840 ms and 760, 840, 760, 840 ms. Both have a mean of 800 ms and the same values around the mean, so they have the same standard deviation of NN intervals (SDNN). In the second series, however, every consecutive pair changes by 80 ms. Its root mean square of successive differences (RMSSD) is therefore larger. SDNN summarises overall spread, while RMSSD captures rapid changes between neighbours.</p>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">Output</th><th scope="col">Input, principle and units</th></tr></thead>
<tbody>
<tr><th scope="row">Mean NN and mean heart rate</th><td>The arithmetic mean of the NN lengths is in ms. The rates corresponding to each interval can also be averaged, in beats/min. Both outputs are numbers. Taking the reciprocal of the mean interval, with the appropriate unit conversion, generally gives a different result from averaging the instantaneous rates.</td></tr>
<tr><th scope="row">SDNN, SD of heart rate</th><td>The standard deviation of all NN lengths is a number in ms. The set of instantaneous rates likewise yields a standard deviation in beats/min.</td></tr>
<tr><th scope="row">RMSSD</th><td>The root mean square of differences between neighbouring NN intervals gives more weight to larger changes. The result is a number in ms.</td></tr>
<tr><th scope="row">NN50, pNN50</th><td>NN50 counts adjacent pairs that differ by more than 50 ms in either direction. pNN50 expresses this count as a percentage. The lecture divides by the number of NN intervals, while the lab uses the number of adjacent pairs.</td></tr>
<tr><th scope="row">SDANN, SDNN index</th><td>Both use five-minute segments of a long recording. SDANN is the standard deviation of the segment means. The SDNN index is the mean of the within-segment standard deviations. Both are numbers in ms.</td></tr>
<tr><th scope="row">Histogram, triangular index, TINN</th><td>The histogram plots counts of NN intervals (y-axis) against interval length (x-axis, ms). The total count divided by the height of the tallest bar gives a dimensionless triangular index that depends on the bin width. TINN is the base width of the triangle fitted to the histogram, a number in ms.</td></tr>
</tbody>
</table>
</div>

<h2>The spectrum shows how quickly interval length changes</h2>
<p>The input is the NN series and the time of each interval. Those times are unevenly spaced. To estimate the spectrum on a regular time grid, the lecture uses interpolation. If you used beat index in place of time, the frequency axis would be in cycles per beat. The power spectrum has frequency in Hz on the x-axis and <strong>power spectral density</strong> in ms²/Hz on the y-axis. Band power is the area under the curve within the band boundaries. A large area means greater fluctuation over the corresponding range of periods.</p>
<figure>
<svg viewBox="0 0 360 185" role="img" aria-label="Illustrative HRV spectrum. The horizontal axis is frequency in hertz and the vertical axis is power spectral density in squared milliseconds per hertz. Boundaries between VLF, LF and HF are at 0.04 and 0.15 hertz. HF ends at 0.40 hertz.">
<rect x="57" y="37" width="27" height="90" fill="var(--accent-surface)"/>
<rect x="84" y="37" width="74" height="90" fill="var(--chart-accent-band)"/>
<rect x="158" y="37" width="168" height="90" fill="var(--accent-surface)"/>
<path d="M57 37V127H326M84 37V127M158 37V127" stroke="var(--muted)" stroke-width="1" fill="none"/>
<path d="M57 106Q68 84 80 103T100 103Q118 55 138 93T183 112Q207 105 224 78T253 93Q278 121 326 122" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
<g fill="currentColor" font-size="15" text-anchor="middle"><text x="70" y="53" font-size="12">VLF</text><text x="121" y="53">LF</text><text x="240" y="48">HF</text>
<text x="55" y="148">0</text><text x="86" y="148">0.04</text><text x="158" y="148">0.15</text><text x="326" y="148">0.40</text>
<text x="326" y="174" text-anchor="end">Frequency (Hz)</text><text x="57" y="23" text-anchor="start">Power spectral density (ms²/Hz)</text></g>
</svg>
<figcaption>Teaching spectrum with an illustrative vertical scale. The lecture defines very low frequency (VLF) from 0 to 0.04 Hz, low frequency (LF) from 0.04 to 0.15 Hz and high frequency (HF) from 0.15 to 0.40 Hz. VLF needs a sufficiently long segment for a meaningful estimate. A slow trend can strongly influence the estimate.</figcaption>
</figure>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">Spectral output</th><th scope="col">Principle and units</th></tr></thead>
<tbody>
<tr><th scope="row">Peak frequency</th><td>Location of the maximum within VLF, LF or HF. The result is a number in Hz for that band.</td></tr>
<tr><th scope="row">Absolute and total power</th><td>Areas in the individual bands and across the full spectrum under analysis. Both are numbers in ms².</td></tr>
<tr><th scope="row">Relative and normalised power</th><td>Relative power is the percentage of total power in a band. Normalised LF and HF use total power minus VLF as the denominator and are reported in normalised units (n.u.).</td></tr>
<tr><th scope="row">LF/HF</th><td>LF power divided by HF power. A dimensionless number.</td></tr>
</tbody>
</table>
</div>
<p>HF often reflects vagal modulation driven by breathing. With slow breathing, however, the respiratory peak can move into LF. The baroreflex and both branches of the autonomic nervous system also influence LF. LF/HF therefore describes a ratio between two bands whose physiological interpretation depends in part on breathing and recording conditions.</p>

<h2>The geometry of successive pairs and other nonlinear views</h2>
<p>A <strong>Poincaré plot</strong> places NN(n) on the x-axis and the following interval NN(n+1) on the y-axis, both in ms. When successive intervals are equal, the point lies on the diagonal. SD1 is the standard deviation of the projections perpendicular to the diagonal. It describes the width of the cloud associated with changes between neighbours. SD2 is the standard deviation of projections along the diagonal. Both are numbers in ms. A higher SD2 corresponds to a broader range of pairs of similarly long intervals.</p>
<figure>
<svg viewBox="0 0 360 283" role="img" aria-label="Teaching Poincaré plot. Both axes have the same scale in milliseconds. Arrow SD1 is perpendicular to the diagonal and arrow SD2 runs along it.">
<defs><marker id="hrv-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto-start-reverse"><path d="M0 0L6 3L0 6Z" fill="var(--chart-blue)"/></marker></defs>
<path d="M77 32V216H261" stroke="var(--muted)" fill="none"/>
<path d="M77 216L261 32" stroke="var(--muted)" stroke-dasharray="4 4" fill="none"/>
<g fill="var(--accent)">${nextIntervals.map(([px, py]) => `<circle cx="${px}" cy="${py}" r="3"/>`).join("")}</g>
<g stroke="var(--chart-blue)" stroke-width="2" marker-start="url(#hrv-tip)" marker-end="url(#hrv-tip)">
<path d="M137 156L201 92"/><path d="M151 106L187 142"/>
</g>
<g fill="currentColor" font-size="16"><text x="77" y="16">NN(n+1) (ms)</text><text x="262" y="267" text-anchor="end">NN(n) (ms)</text>
<text x="219" y="92">SD2</text><text x="194" y="154">SD1</text>
${[720, 800, 880].map(value => {
  const offset = (value - 720) * 1.15;
  return `<path d="M${77 + offset} 216v5M72 ${216 - offset}h5" stroke="var(--muted)"/>
<text x="${77 + offset}" y="241" text-anchor="middle">${value}</text>
<text x="62" y="${221 - offset}" text-anchor="end">${value}</text>`;
}).join("")}</g>
</svg>
<figcaption>Plot of model NN pairs. The arrows schematically show the directions in which the width and length of the point cloud are measured. Both axes have the same scale.</figcaption>
</figure>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">Output</th><th scope="col">Input, principle and units</th></tr></thead>
<tbody>
<tr><th scope="row">ApEn, SampEn</th><td>Approximate entropy (ApEn) and sample entropy (SampEn) assess how often similar short segments of the NN series remain similar after extension. SampEn excludes self-matches, while ApEn includes them. Each method produces a dimensionless number that describes irregularity.</td></tr>
<tr><th scope="row">DFA, α₁ and α₂</th><td>Detrended fluctuation analysis (DFA) starts from accumulated deviations of NN intervals from their mean and examines fluctuations after removing a local trend. The plot places segment length (number of beats) on x and fluctuation magnitude (in ms) on y, both on logarithmic axes. The slopes over shorter and longer scales are dimensionless numbers.</td></tr>
<tr><th scope="row">Correlation dimension D₂</th><td>States constructed from several NN intervals form a point cloud. Examine how the number of nearby pairs of states increases as the allowed distance grows. The scaling of this count with distance gives a dimensionless estimate of dimension.</td></tr>
<tr><th scope="row">Recurrence plot</th><td>A matrix of similarities between states constructed from the NN series. Both axes index states in time order. A marked point means the two states match within the chosen tolerance. A diagonal segment shows that the states continue along a similar trajectory.</td></tr>
<tr><th scope="row">Recurrence measures</th><td>REC is the percentage of marked points. DET is the percentage of marked points belonging to sufficiently long diagonals. Lmean and Lmax are the mean and longest diagonal lengths in beats. Divergence is the reciprocal of the longest diagonal, in beats⁻¹. ShanEn summarises the diversity of diagonal lengths as a dimensionless number.</td></tr>
</tbody>
</table>
</div>
<p><a href="#hrv/14/skripta">Compare the tachogram, spectrum and other outputs in the HRV lab →</a></p>

<section><h2>Oral exam outline · 7 minutes</h2><ol>
<li><strong>1½ min · Origin of variability.</strong> Distinguish heart rate and HRV and describe autonomic influences and breathing. Explain the potential diagnostic significance of finding variability.</li>
<li><strong>1 min · Input.</strong> Derive RR intervals, explain NN intervals and detection errors, and describe the tachogram axes.</li>
<li><strong>1½ min · Time domain.</strong> Compare SDNN and RMSSD using the two series and explain how to read the histogram.</li>
<li><strong>1½ min · Spectrum.</strong> Describe the axes, bands and power, and the limitations of LF/HF.</li>
<li><strong>1½ min · Other outputs.</strong> Draw the axes and both directions on the Poincaré plot. Distinguish the numerical entropy and dimension measures from the DFA graph and recurrence plot.</li>
</ol></section>
<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 2, question 14. HRV, slides 2–14 (physiology and input), 16 and 19–26 (time domain and histogram), 17 and 27–31 (spectrum), 18 and 32–47 (nonlinear methods).<br>
<strong>Further reading</strong> · <a href="https://doi.org/10.1016/j.cmpb.2013.07.024">Tarvainen et al. – Kubios HRV</a> (lecture source, slide 48), and <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3576706/">Billman – Limitations of LF/HF</a>.</p>`
};
