const cabrera = [
  ["aVL", -30, 291, 49], ["I", 0, 290, 109], ["−aVR", 30, 306, 153],
  ["II", 60, 246, 198], ["aVF", 90, 177, 219], ["III", 120, 104, 198],
];

const sampleX = time => 28 + 26 * time;
const sampleY = time => Math.cos(2 * Math.PI * time / 8) * 23;
const sampleTrace = Array.from({ length: 121 }, (_, i) => {
  const time = i / 10;
  return `${i === 0 ? "M" : "L"}${sampleX(time)} ${-sampleY(time)}`;
}).join("");
const samples = (step, offset) => Array.from({ length: 12 / step + 1 }, (_, i) => {
  const time = i * step;
  return `<circle cx="${sampleX(time)}" cy="${offset - sampleY(time)}" r="3.1"/>`;
}).join("");

export default {
  title: "Sampling, compression and the Cabrera sequence",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">ECG acquisition from the point of view of software signal processing. Oversampling (principle, reason). Difference between lossy and lossless compression of ECG recording. Standard display of leads (EKG strip) and Cabrera format. Correlation of the anatomical position of the heart and leads when displaying the ECG in the Cabrera format. Reason for using -aVR.</p></details>

<h2>Turning continuous voltage into a sequence of numbers</h2>
<p>ECG acquisition follows small changes in the potential differences between electrodes. The analogue stage amplifies them and limits fast components that would interfere with sampling. The <strong>analogue-to-digital converter</strong> (ADC) then reads the voltage at regular instants and assigns the nearest available numeric code. The first operation is <strong>sampling</strong> in time and the second is amplitude <strong>quantisation</strong>. Sampling frequency determines the time step, while the spacing between codes depends on the converter's range and nominal bit depth. At 500 samples per second, for example, consecutive samples are 2 ms apart regardless of the ADC's bit depth.</p>
<p>Software needs the time scale, the conversion from codes to mV and the mapping of channels to leads. It can calculate derived leads from synchronised values. Depending on the purpose, it can then prepare one trace for assessing morphology and a separate signal for measuring intervals or detecting QRS complexes. A detector could emphasise sharp changes, for example, even though its processed trace is no longer suitable for amplitude measurement. The <a href="#skripta/8">chapter on acquisition and interference</a> explains the earlier stages of the chain.</p>

<h2>Why we need headroom above twice the bandwidth</h2>
<p>According to the sampling theorem, a band-limited signal can ideally be reconstructed when the sampling frequency is greater than twice its highest frequency. Half the sampling frequency is the <strong>Nyquist frequency</strong>. For an ECG, consider the content of the trace, including sharp QRS edges. Heart rate tells us how often the beat repeats and cannot determine the required sampling frequency on its own.</p>
<p>At 500 samples/s, the Nyquist frequency is 250 Hz. If 480 Hz interference reached the converter, its samples would look like those of a 20 Hz component. This <strong>aliasing</strong> occurs at sampling. A later digital filter cannot distinguish this 20 Hz component from a true ECG component at the same frequency. An analogue anti-aliasing low-pass filter therefore precedes the ADC. To preserve the band up to 150 Hz, sampling at 500 Hz leaves room between 150 and 250 Hz for the real analogue filter to make a gradual transition from passband to stopband.</p>

<h2>Oversampling, filtering and decimation</h2>
<p><strong>Oversampling</strong> means that the ADC samples substantially faster than the wanted band or final output frequency requires. Faster acquisition raises the Nyquist frequency and gives the analogue filter more room to attenuate unwanted components. Interpolation instead estimates intermediate values from existing measurements. It can refine the time grid for display without acquiring new measurements. The digital stage can then define the wanted bandwidth more precisely, and the final record need not be stored at the higher rate.</p>
<p>Imagine a small voltage change close to the boundary between two codes. If noise makes some readings fall on the lower code and some on the higher code, their mean can lie between the two levels. The more often the higher code occurs, the closer the mean gets to it. More generally, a digital low-pass filter preserves the wanted slow changes and removes some fast errors. With approximately white, uncorrelated quantisation noise, faster sampling puts a smaller share of the total noise power into the same wanted band. Only after filtering do we <strong>decimate</strong>, for example by retaining every fourth output sample. Skipping samples before suppressing components above the new Nyquist frequency would cause further aliasing.</p>
<p><strong>Worked example.</strong> Sample at 2,000 Hz, digitally preserve ECG content up to 150 Hz and sufficiently attenuate components at and above 250 Hz. Then lower the sampling frequency by a factor of four to 500 Hz. Compared with sampling at 500 Hz with the same final bandwidth, the ideal white quantisation noise model predicts one quarter of the in-band noise power. That is an improvement of about 6 dB, equivalent to one effective bit. The intermediate values and output need sufficient numerical precision. If every sample of a weak signal ends up in the same code, or if drift, distortion or in-band interference dominates, the expected benefit does not materialise. The ADC's nominal bit depth is set by the hardware.</p>

<figure>
<svg viewBox="0 0 360 224" role="img" aria-label="The same model analogue signal sampled every 2 milliseconds at 500 hertz in the upper panel and every half millisecond at 2000 hertz in the lower panel.">
<g fill="currentColor" font-size="16"><text x="28" y="21">500 Hz · 2 ms step</text><text x="28" y="108">2,000 Hz · 0.5 ms step</text></g>
<path d="M28 66H340M28 153H340M28 188H340" stroke="var(--muted)" stroke-opacity=".75"/>
<g fill="none" stroke="var(--muted)" stroke-dasharray="3 3">
<path d="${sampleTrace}" transform="translate(0 66)"/><path d="${sampleTrace}" transform="translate(0 153)"/>
</g>
<g fill="var(--accent)">${samples(2, 66)}${samples(0.5, 153)}</g>
<g fill="currentColor" text-anchor="middle" font-size="14">
${[0, 4, 8, 12].map(t => `<path d="M${sampleX(t)} 184v8" stroke="var(--muted)"/><text x="${sampleX(t)}" y="209">${t}</text>`).join("")}
<text x="315" y="222" font-size="13">Time (ms)</text>
</g></svg>
<figcaption><strong>Four times as many samples from the same analogue signal.</strong> Dots mark values read from the same waveform. The dashed curve is the model input and the vertical scale is illustrative. To go from 2,000 to 500 Hz, first filter the signal and then retain every fourth sample of the filtered result.</figcaption>
</figure>

<h2>Compression can preserve the samples exactly or allow changes</h2>
<p>Storing all twelve leads for 10 seconds at 500 samples/s and 16 bits per sample takes 12 × 10 × 500 × 2 = 120,000 B, or 120 kB, before the header. Long-term recordings, archives of many measurements and transmission over slow links give reasons to compress the data. Compression changes how a record is encoded, while decimation changes its sampling grid.</p>
<p><strong>Lossless compression</strong> restores every stored value exactly. One approach is to store the starting value and then the differences between adjacent samples. Small differences occur frequently and can be assigned shorter codes. The original measurements can then be reanalysed or measured again. Heavy noise makes differences less predictable and usually reduces the savings.</p>
<p><strong>Lossy compression</strong> can represent the shape of a segment using a few prominent components and round off or discard the weaker ones. It saves more space at the cost of approximate reconstruction. Even a small average error can affect a low P wave, a QRS notch or the ST level. For recordings used to measure morphology, assess preservation of amplitudes and timing alongside the data savings.</p>

<h2>How the Cabrera sequence is formed</h2>
<p>A standard twelve-lead ECG display groups the limb leads as I, II, III and aVR, aVL, aVF, with the chest leads V1 to V6. A common format is a grid of three rows and four columns, sometimes with a longer rhythm strip. Time runs horizontally and voltage vertically, typically at 25 mm/s and 10 mm/mV. The layout and time markers indicate which segments are aligned in time. Each limb lead projects activity in the frontal plane onto its axis. Chest leads view activity mainly in the horizontal plane.</p>
<p>For the <strong>Cabrera sequence</strong>, imagine facing the patient. Lead I points towards the patient's left arm and is assigned 0°. Positive angles increase downwards. Start with aVL (−30°), looking from the patient's upper left, then continue to I (0°). The original aVR (−150°) points towards the patient's right shoulder. Swapping the positive and negative poles flips the sign of each sample and rotates the positive axis by 180°. The angle of −150° becomes +30°. The new view, −aVR, fits between I (0°) and II (+60°). The sequence continues downwards through aVF (+90°) and III (+120°). This gives a sweep from the high left-sided view to the inferior views in equal 30° steps.</p>
<figure>
<svg viewBox="0 0 360 232" role="img" aria-label="Six positive directions of the Cabrera sequence at 30-degree intervals. The aVR direction at minus 150 degrees is exactly opposite to minus aVR at plus 30 degrees.">
<defs><marker id="cabrera-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>
<circle cx="177" cy="104" r="87" fill="none" stroke="var(--line)"/>
<path d="M177 104L102 61l7 10m-7 -10l12 1" stroke="var(--muted)" stroke-width="2" stroke-dasharray="4 3" fill="none"/>
<g fill="currentColor" text-anchor="middle" font-size="17">
<text x="61" y="46">aVR −150°</text>
${cabrera.map(([name, angle, x, y]) => `<path d="M177 104h87" transform="rotate(${angle} 177 104)" stroke="var(--accent)" stroke-width="2" marker-end="url(#cabrera-tip)"/><text x="${x}" y="${y}">${name} ${angle > 0 ? "+" + angle : String(angle).replace("-", "−")}°</text>`).join("")}
</g></svg>
<figcaption>Frontal-plane teaching diagram. The dashed aVR and solid −aVR directions lie on the same line. After −aVR, the sequence continues through the three inferior views II, aVF and III. Angles denote the lead axes.</figcaption>
</figure>
<p>The advantage is clear when a change is most prominent in the inferior views. II, aVF and III sit next to each other in the sequence with equal angular spacing. Adjacent traces then show successive changes in projection of the same electrical event. The chest leads remain V1 to V6, and the heart and electrodes stay in place when the display changes. The <a href="#skripta/6">chapter on leads</a> gives the derivation, the <a href="#snimani/11/skripta">acquisition lab</a> shows oversampling, and both display orders can be switched in the <a href="#svody">leads lab</a> (Order: Standard / Cabrera).</p>

<section><h2>Oral exam outline · 7 minutes</h2><ol>
<li><strong>1½ min · Digital recording.</strong> Trace the analogue filter, sampling and quantisation. Show aliasing using a specific frequency.</li>
<li><strong>2 min · Oversampling.</strong> Explain analogue filter headroom, in-band noise and the order of digital filtering and decimation. State the conditions for improved resolution.</li>
<li><strong>1½ min · Compression.</strong> Estimate the data volume, compare compression methods and say where reconstruction errors can appear.</li>
<li><strong>2 min · ECG display.</strong> Compare the two lead orders, draw aVR and −aVR, then trace the six Cabrera directions in 30° steps.</li>
</ol></section>
<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 1, question 11. ECG acquisition HW, slides 28–35. Šum v EKG (ECG noise), slide 63. Lead systems and vectorcardiography, slides 4–17.<br>
<strong>Further reading</strong> · <a href="https://www.analog.com/en/resources/app-notes/an-2003.html">Analog Devices AN-2003 – Oversampling and averaging</a>, <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2007.01.024">AHA/ACCF/HRS – ECG technology, compression and display</a>.</p>`
};
