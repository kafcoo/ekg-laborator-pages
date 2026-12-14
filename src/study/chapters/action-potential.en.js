export default {
  title: "Cardiac electrical activity and optical mapping",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">Electrical activity of the heart cell and electrical activity of the whole heart, relationship between AP and ECG. Recording of electrical activity of the isolated heart and perfusion systems. Voltage-sensitive dyes - principle and use. Motion artifact and ways to eliminate it.</p></details>

<h2>Voltage across a single cell membrane</h2>
<p>Place one electrode inside a cardiac cell and one outside it to measure the <strong>membrane potential</strong>: the potential inside minus the potential outside. At rest, the inside of a working ventricular cell is about 90 mV more negative. K⁺ is more concentrated inside the cell, and Na⁺ and Ca²⁺ are more concentrated outside. The resting membrane is most permeable to K⁺. The concentration gradient drives K⁺ out, while the increasingly negative charge inside draws it back. The voltage settles near the potassium equilibrium potential. The sodium–potassium pump uses ATP to maintain the concentration gradients over time.</p>
<p>An impulse from an adjacent cell sends current through gap junctions and moves the membrane potential towards less negative values. At threshold, enough voltage-gated sodium channels open for incoming Na⁺ to open more channels. This positive feedback triggers rapid <strong>depolarisation</strong>. The entire sequence, from the upstroke through the plateau to the return to rest, is the <strong>action potential</strong> (AP).</p>

<h2>Five phases of the ventricular action potential</h2>
<figure>
<svg viewBox="0 0 360 224" role="img" aria-label="Membrane voltage in millivolts against time in milliseconds. Phase 4 is rest, phase 0 the rapid sodium upstroke, phase 1 a brief potassium-driven fall, phase 2 the plateau with opposing calcium and potassium currents, and phase 3 potassium-driven repolarisation back to phase 4.">
<path d="M56 29V168H342M56 53H342M56 63H342M56 153H342" fill="none" stroke="var(--line)"/>
<path d="M56 168v5m95-5v5m95-5v5m95-5v5M51 53h5m-5 10h5m-5 90h5" fill="none" stroke="var(--muted)"/>
<path d="M56 153H78C82 153 85 143 87 111S89 58 93 53Q97 48 104 66C138 58 169 66 192 76C224 89 236 114 253 143Q262 153 281 153H341" fill="none" stroke="var(--accent)" stroke-width="3"/>
<g fill="currentColor">
<text x="7" y="20">Vₘ [mV]</text>
<g text-anchor="end"><text x="46" y="55">+10</text><text x="46" y="72">0</text><text x="46" y="157">−90</text></g>
<text x="64" y="136">4</text>
<text x="104" y="100">0 · I<tspan baseline-shift="sub" font-size="11">Na</tspan></text>
<text x="101" y="34">1 · I<tspan baseline-shift="sub" font-size="11">to</tspan></text>
<text x="171" y="47">2 · I<tspan baseline-shift="sub" font-size="11">Ca,L</tspan> / I<tspan baseline-shift="sub" font-size="11">K</tspan></text>
<text x="247" y="97">3 · I<tspan baseline-shift="sub" font-size="11">K</tspan></text>
<text x="290" y="134">4 · I<tspan baseline-shift="sub" font-size="11">K1</tspan></text>
<g text-anchor="middle"><text x="56" y="192">0</text><text x="151" y="192">100</text><text x="246" y="192">200</text><text x="341" y="192">300</text>
<text x="200" y="214">Time [ms]</text></g></g></svg>
<figcaption>Representative action potential of a working ventricular cell. Numbers on the curve identify the phases. I<sub>K1</sub> stabilises the resting potential in phase 4 and helps complete phase 3. Phase 0 corresponds to I<sub>Na</sub>, phase 1 to I<sub>to</sub>, and the plateau to concurrent I<sub>Ca,L</sub> and potassium currents I<sub>K</sub>. Potassium currents dominate phase 3.</figcaption>
</figure>
<p>In <strong>phase 0</strong>, inward sodium current I<sub>Na</sub> reverses membrane polarity within a few milliseconds. Sodium channels soon inactivate. In <strong>phase 1</strong>, a transient outward potassium current, I<sub>to</sub>, develops. It leaves a small notch in the curve whose size varies across the ventricle.</p>
<p>In <strong>phase 2</strong>, Ca²⁺ entry through L-type channels (I<sub>Ca,L</sub>) roughly balances K⁺ efflux. The small net current gives rise to a <strong>plateau</strong>. Incoming calcium also triggers release of more Ca²⁺ from intracellular stores, enabling contraction. Most fast sodium channels remain inactivated, so the cell cannot generate another full impulse for an extended period. This refractory period helps keep individual contractions separate.</p>
<p>In <strong>phase 3</strong>, the calcium current weakens and K⁺ efflux predominates, mainly through I<sub>Kr</sub> and I<sub>Ks</sub>. I<sub>K1</sub> contributes as the potential returns to negative values, completing <strong>repolarisation</strong>. In <strong>phase 4</strong>, I<sub>K1</sub> holds the potential near its resting value. In sinoatrial (SA) node cells, the potential rises spontaneously between impulses and the AP upstroke depends mainly on Ca²⁺ entry. This difference enables the automaticity described in <a href="#skripta/4">chapter 4</a>.</p>

<h2>What a single cell can explain about the whole ECG</h2>
<p>Imagine two probes close together, ahead of an advancing impulse. Before the impulse arrives, both are near resting tissue and register little difference. When the wave passes between them, one probe is next to activated tissue and the other next to tissue still at rest. Currents flow at the boundary, creating a potential difference in the surrounding tissue. When both regions are depolarised to a similar extent, the difference falls again, even though the membrane potential of both cells remains high on the plateau.</p>
<p>A <strong>surface electrocardiogram</strong> (ECG) measures a similar difference between sites on the body surface. Body fluids and tissues conduct current. The contributions from different parts of the heart add or cancel in a given lead according to their orientation. A cellular AP records voltage <em>across one membrane</em>. An ECG deflection records a potential difference in the body produced by <em>spatially uneven activation and recovery</em>. This is why the traces have different voltage scales and shapes.</p>
<figure>
<svg viewBox="0 0 360 275" role="img" aria-label="A common time axis in milliseconds aligns a ventricular cell's membrane potential with the voltage in a surface lead. The rapid AP upstroke falls within the QRS, the plateau roughly coincides with the ST segment, and the T wave accompanies ventricular repolarisation.">
<g fill="var(--chart-accent-band)"><path d="M120 32H169V224H120Z"/></g>
<g fill="var(--chart-blue-band)"><path d="M225 32H296V224H225Z"/></g>
<path d="M54 33V118H344M54 144V224H344M54 49H344M54 104H344M54 171H344M54 205H344" fill="none" stroke="var(--line)"/>
<path d="M54 224v5m58-5v5m58-5v5m58-5v5m58-5v5m58-5v5" fill="none" stroke="var(--muted)"/>
<path d="M54 104H130C136 104 136 50 141 49Q146 48 151 57C179 54 201 59 220 65C246 74 251 98 275 104H344" fill="none" stroke="var(--accent)" stroke-width="3"/>
<path d="M54 205H65C73 205 78 193 87 197Q94 200 98 205H120L127 211L139 171L151 217Q158 207 169 205H225C243 205 250 187 263 187S285 205 296 205H344" fill="none" stroke="var(--chart-blue)" stroke-width="3"/>
<g fill="currentColor">
<text x="8" y="20">Ventricular cell AP [mV]</text><text x="8" y="141">Surface ECG [mV]</text>
<g text-anchor="end"><text x="47" y="53">+10</text><text x="47" y="109">−90</text><text x="47" y="176">+1</text><text x="47" y="210">0</text></g>
<text x="78" y="187">P</text><text x="127" y="161">QRS</text><text x="190" y="194">ST</text><text x="260" y="177">T</text>
<g text-anchor="middle"><text x="54" y="247">0</text><text x="112" y="247">100</text><text x="170" y="247">200</text><text x="228" y="247">300</text><text x="286" y="247">400</text><text x="344" y="247">500</text><text x="200" y="268">Time [ms]</text></g></g></svg>
<figcaption>Schematic heartbeat. The vertical bands mark the approximate intervals of ventricular depolarisation (QRS) and the T wave. The upper trace follows one selected cell. Other ventricular cells can activate and repolarise earlier or later.</figcaption>
</figure>
<p>The P wave arises as the atria depolarise while the selected ventricular cell is still at rest. During the QRS, depolarisation spreads through the ventricles and the rapid upstrokes of individual APs occur at different times. The atria repolarise around the time of the QRS, and ventricular activity usually masks their smaller contribution. During the ST segment, most ventricular cells are on the plateau, leaving little gradient between regions. During the T wave, different regions of the ventricles return to rest at different times.</p>
<p>A repolarisation wave has the opposite electrical polarity to a depolarisation wave travelling in the same direction. Even so, in many leads the T wave points in the same direction as the main QRS deflection. Recovery follows a different sequence from activation because AP duration varies across cells. A region that activates later can finish earlier if its AP is shorter. The sign of the deflection also depends on the lead direction and its projection, as described in <a href="#skripta/6">chapter 6</a>.</p>

<h2>An isolated heart needs coronary flow</h2>
<p>A contact electrode can record a local potential, while an intracellular microelectrode measures the membrane AP directly. A suction electrode on the surface records a local signal that can resemble a monophasic AP. A pair of electrodes in a surrounding conductive bath picks up an overall <strong>electrogram</strong> of the isolated heart. As with the ECG, electrode placement matters. Here, current spreads through the bath.</p>
<p><strong>Perfusion</strong> is the passage of a supply solution through blood vessels. An oxygenated solution with ions, an energy source and a buffer supplies the tissue and removes metabolites. Temperature, oxygenation and pressure can be controlled. A researcher can then observe, for example, how a lack of oxygen affects conduction.</p>
<figure>
<svg viewBox="0 0 360 234" role="img" aria-label="In Langendorff mode, the aortic cannula delivers solution directly to the coronary arteries. In working-heart mode, solution passes through the left atrium and ventricle, which supply the aorta and the coronary origins.">
<defs><marker id="ap-flow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="currentColor"/></marker></defs>
<path d="M8 104H352" stroke="var(--line)"/>
<g fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#ap-flow)">
<path d="M99 62H127"/><path d="M205 62H235"/>
<path d="M96 167H124"/><path d="M236 167H265"/><path d="M307 177V199"/>
</g>
<g text-anchor="middle" fill="currentColor">
<text x="180" y="24">Langendorff perfusion</text>
<text x="54" y="67">Reservoir</text><text x="166" y="67">Aorta</text><text x="294" y="58">Coronary<tspan x="294" dy="17">arteries</tspan></text>
<text x="166" y="91">valve closed</text>
<text x="180" y="131">Working heart</text>
<text x="54" y="172">Reservoir</text><text x="180" y="164">Left atrium →</text><text x="180" y="184">left ventricle</text><text x="307" y="172">Aorta</text><text x="286" y="220">Coronary arteries</text>
</g></svg>
<figcaption>The arrows trace the perfusate supply to the coronary arteries. In both modes, solution returns from the coronary veins to the right atrium and drains from the heart. In working-heart mode, a load is attached to the aortic outlet.</figcaption>
</figure>
<p>In <strong>Langendorff perfusion</strong>, solution flows backwards through a cannula into the aortic root. Pressure closes the aortic valve, and the solution enters the coronary arteries above it. The heart can beat and its electrical activity can be studied without the left ventricle ejecting solution. In <strong>working-heart mode</strong>, solution enters the left atrium and fills the left ventricle, which pumps it into the aorta against a set load. This also supplies the coronary circulation. This configuration lets you study electrical activity alongside the heart's pumping work.</p>

<h2>From membrane voltage to an image</h2>
<p><strong>Optical mapping</strong> records AP time courses at many sites at once. A <strong>voltage-sensitive dye</strong> (VSD) binds to the membrane. After absorbing excitation light, the molecule emits light at a longer wavelength. In di-4-ANEPPS, the membrane's electric field changes the molecule's energy levels and hence its fluorescence spectrum. During depolarisation, the dye's emission spectrum shifts towards shorter wavelengths. Fluorescence therefore usually decreases when recorded in the red portion of the spectrum. The direction of the brightness change depends on the excitation and emission bands. Slides 46 and 48 depict the opposite shift. For a particular dye and recording polarity, use the experimental measurement listed in the sources.</p>
<figure>
<svg viewBox="0 0 360 171" role="img" aria-label="Light passes through an excitation filter to the dye in the membrane. Fluorescence from the tissue passes through an emission filter to the camera.">
<defs><marker id="ap-light" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="currentColor"/></marker></defs>
<rect x="107" y="66" width="146" height="44" rx="8" fill="var(--chart-accent-band)" stroke="var(--line)"/>
<g fill="none" stroke-width="2.5" marker-end="url(#ap-light)">
<path d="M55 32V82H103" stroke="var(--chart-blue)"/>
<path d="M256 94H305V139" stroke="var(--accent)"/>
</g>
<path d="M43 57H67M293 117H317" fill="none" stroke="currentColor" stroke-width="3"/>
<g text-anchor="middle" fill="currentColor">
<text x="55" y="22">Light source</text><text x="59" y="104">Excitation</text><text x="59" y="122">filter</text>
<text x="180" y="94">Membrane dye</text>
<text x="260" y="125">Emission</text><text x="260" y="143">filter</text><text x="305" y="159">Camera</text>
</g></svg>
<figcaption>The blue path delivers excitation light. The emission filter before the camera selects the fluorescence band and suppresses reflected excitation light. A photodiode can measure brightness at one site, while a high-speed camera records the entire field of view.</figcaption>
</figure>
<p>Each pixel gives a trace of brightness over time from a small region of tissue. We typically track the relative fluorescence change ΔF/F₀ against the reference value F₀. Converting to an absolute membrane voltage in mV would require calibration. For each pixel, find the time of the steepest brightness change in the direction associated with depolarisation. Colouring earlier and later sites accordingly shows how the impulse spreads. Similar measurements can reveal AP duration and differences in repolarisation. Spatial resolution is limited by the optics and by scattering in tissue. The dye and intense illumination can themselves affect the tissue.</p>
<p><a href="#optika/5/skripta">Compare pixel brightness, the activation map and motion in the optical mapping lab →</a> The teaching map looks for a positive change in the supplied data. With a different optical setup, first check whether brightness rises or falls with depolarisation.</p>

<h2>When motion also changes brightness</h2>
<p>During contraction, a different region of tissue can move under the same pixel. The surface also changes its distance and angle relative to the source and detector. The camera can therefore record a brightness change even at constant voltage. This <strong>motion artefact</strong> can obscure the plateau and bias estimates of when repolarisation ends. It is tied to contraction and overlaps the wanted signal in frequency, so ordinary frequency filtering cannot reliably separate the two components.</p>
<p>Mechanical restraint reduces motion but can deform tissue. Pharmacological uncoupling of excitation and contraction, for example with blebbistatin, suppresses contraction so that the electrical impulse can be observed. It does change the mechanical conditions of the experiment. To retain contraction, track the same site in the video as it moves. Taking the ratio of two optical channels (<i>ratiometry</i>) suppresses some changes that raise or lower brightness in both channels together. The lecture also shows independent component analysis (ICA), which looks for separate sources in several spectral channels. Its success depends on whether motion and voltage have different effects across channels and whether the method's assumptions are met.</p>

<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 1, question 5. Optical mapping, slides 2–16 (AP, ECG and recording), 17–23 (perfusion), 28–52 (optics), 53–65 (motion and ICA).<br>
<strong>Further reading</strong> · <a href="https://onlinelibrary.wiley.com/doi/full/10.1002/ctm2.530">Ventricular voltage-gated ion channels</a> (ionic currents),
<a href="https://www.bem.fi/book/06/06.htm">Bioelectromagnetism, ch. 6</a> (cardiac sources and ECG),
<a href="https://doi.org/10.1152/ajpheart.2000.279.3.H1421">Knisley et al. (2000) – di-4-ANEPPS spectral shift</a>, and
<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7456775/">Cardiac optical mapping – State-of-the-art and future challenges</a> (recording and motion correction).</p>
<section><h2>Oral exam outline · 7 minutes</h2>
<ol>
<li><strong>2 min · Cell.</strong> Explain the resting membrane potential and threshold. Draw the AP and match each phase to its main currents.</li>
<li><strong>1½ min · Whole heart.</strong> Explain the difference between membrane voltage and a surface lead. Relate P, QRS, ST and T to events in the tissue.</li>
<li><strong>1½ min · Isolated heart.</strong> Distinguish local recording from a bath electrogram. Trace the perfusate in both systems.</li>
<li><strong>1 min · Optics.</strong> Describe dye excitation and emission, the filter, the camera and how an activation map is produced.</li>
<li><strong>1 min · Motion.</strong> Explain why motion changes brightness and compare mechanical restraint, suppression of contraction and signal processing.</li>
</ol></section>`
};
