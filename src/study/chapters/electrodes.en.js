export default {
  title: "ECG electrodes and the electrode–skin interface",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">Electrodes for ECG recording. Types and material composition of electrodes. Properties of Ag-AgCl electrodes and the surrogate electrical circuit of the Ag-AgCl electrode-skin interface. Motion artifact and half-cell voltage. Instrumentation of electrodes on the patient's body.</p></details>

<h2>Ions on one side, electrons on the other</h2>
<p>An electrode picks up voltage at the body surface. Ions carry charge in tissue and conductive gel, while electrons carry current in the cable and metal contact. At their interface, charge can cross through an electrochemical reaction or accumulate at the surface. The interface therefore affects the magnitude and shape of the recorded voltage. It also introduces its own DC potential even if the amplifier input draws very little current.</p>
<figure>
<svg viewBox="0 0 360 211" role="img" aria-label="Cross-section of a gel electrode, from the cable and metal Ag layer through the AgCl layer and chloride gel to the skin surface and tissue. The adhesive rim secures the backing.">
<path d="M101 12v26" stroke="currentColor" stroke-width="3"/><rect x="89" y="34" width="24" height="13" rx="3" fill="var(--chart-blue)"/>
<rect x="22" y="47" width="221" height="25" rx="5" fill="var(--accent-surface)" stroke="var(--muted)"/>
<path d="M72 72h81v16H72Z" fill="var(--chart-blue)" stroke="var(--muted)"/>
<path d="M72 88h81v15H72Z" fill="var(--accent-surface)" stroke="var(--accent)"/>
<path d="M72 103h81l30 49H47Z" fill="var(--chart-accent-band)" stroke="var(--accent)"/>
<path d="M22 72h25v80H22ZM183 72h60v80h-60Z" fill="var(--accent-surface)" opacity=".8"/>
<path d="M22 152h221v39H22Z" fill="var(--accent-surface)" stroke="var(--muted)"/>
<path d="M22 164h221" stroke="var(--muted)" stroke-dasharray="4 4"/>
<g fill="currentColor"><text x="116" y="23">Cable</text><text x="254" y="66">Backing</text>
<text x="254" y="85">Ag</text><text x="254" y="104">AgCl</text><text x="254" y="133">Gel</text>
<text x="254" y="162">Skin</text><text x="254" y="190">Tissue</text><text x="98" y="135">Cl⁻</text>
<text x="213" y="121" text-anchor="middle" font-size="12">adhesive</text><text x="213" y="136" text-anchor="middle" font-size="12">rim</text></g>
<path d="M157 79h85m-85 16h85m-69 33h14m55 0h5" stroke="var(--muted)" fill="none"/>
</svg>
<figcaption>Section through a typical gel electrode. The layers are highlighted and their thicknesses are illustrative. Follow the path from ionically conductive tissue and gel through AgCl to electronically conductive Ag. The adhesive rim holds the backing and helps stabilise the contact area.</figcaption>
</figure>

<h2>Materials and polarisation</h2>
<p>A <strong>wet electrode</strong> typically contains metallic silver, a silver chloride layer and a water-based gel containing chloride ions. The gel fills surface irregularities and creates a more reproducible conductive path to the skin. A disposable self-adhesive type may have a foam backing that conforms to the surface and reduces relative movement. Drying changes contact properties. <strong>Dry electrodes</strong> can use stainless steel or conductive fabric. Their contact depends more strongly on pressure, actual contact area and skin moisture. A <strong>capacitive electrode</strong> uses a conductive surface separated from the body by a dielectric such as an insulating layer. The voltage is picked up through capacitive coupling. An <strong>active electrode</strong> has a buffer or preamplifier near the sensing surface, providing a lower output impedance for transmission down the cable. A passive electrode has no electronics at the contact. This distinction concerns the electronics and can be combined with any of the material categories.</p>
<p>In an ideally <strong>polarisable</strong> electrode, charge cannot cross the interface through a reaction. Current changes the stored charge and therefore the voltage. The contact behaves as a capacitor. In an ideally <strong>non-polarisable</strong> electrode, a reversible reaction can transfer charge with very little change in voltage. Real electrodes show both effects. Ag/AgCl approximates the second case because its reversible reaction permits transfer between metal and electrolyte with small changes in potential.</p>

<h2>The reversible reaction and half-cell potential</h2>
<p>During reduction, AgCl accepts an electron from the metal to form metallic Ag and a chloride ion in the electrolyte. In the reverse direction, Ag combines with a chloride ion to form AgCl and returns an electron to the metal.</p>
<p class="equation">AgCl(s) + e⁻ ⇌ Ag(s) + Cl⁻(aq)</p>
<p>The notation s denotes a solid, aq a dissolved ion and e⁻ an electron. Charge on the metal surface and the compensating ions in the adjacent electrolyte form an <strong>electrical double layer</strong>. The interface can briefly store energy like a capacitor through a change in its charge. The <strong>half-cell potential</strong> describes the equilibrium potential for the electrode in a given electrolyte. For Ag/AgCl it depends, among other factors, on chloride ion activity and temperature. With two electrodes, we observe the difference between their potentials. Two similar, stable contacts give a smaller difference and hence a smaller DC offset at the amplifier input.</p>
<p>Slide 50 gives 0.8 V. This is approximately the standard potential of the Ag⁺/Ag couple. For the AgCl/Ag couple, the standard value is about <strong>+0.222 V relative to the standard hydrogen electrode</strong> at 25 °C and unit chloride activity. A single half-cell value cannot determine the offset between two contacts on the skin. That offset varies with the material, gel condition and local conditions at each site.</p>

<h2>What the equivalent circuit elements represent</h2>
<figure>
<svg viewBox="0 0 360 168" role="img" aria-label="Between the metal and the body surface is R2 in parallel with C, in series with R1 and the half-cell voltage source E. The source polarity is shown with plus towards the metal.">
<g stroke="currentColor" fill="none" stroke-width="1.8">
<circle cx="17" cy="87" r="3"/><circle cx="342" cy="87" r="3"/>
<path d="M20 87h30M50 118V56h52m12 0h53v62M167 87h24m44 0h37m10 0h57m-289 31h37m44 0h36"/>
<path d="M102 44v24m12-24v24M272 73v28m10-22v16"/>
<rect x="87" y="110" width="44" height="16"/><rect x="191" y="79" width="44" height="16"/>
</g>
<g fill="currentColor"><circle cx="50" cy="87" r="3"/><circle cx="167" cy="87" r="3"/>
<text x="108" y="33" text-anchor="middle">C</text><text x="109" y="151" text-anchor="middle">R₂</text>
<text x="213" y="69" text-anchor="middle">R₁</text><text x="278" y="126" text-anchor="middle">E</text><text x="251" y="80">+</text><text x="293" y="80">−</text>
<text x="13" y="49">Metal</text><text x="318" y="68">Body</text></g>
</svg>
<figcaption>Single-contact model from slides 51 and 53. Follow the current split between R₂ and C and the shared series path through R₁. E represents the DC offset source. The lecture model places its positive pole on the metal side, so E = V(+) − V(−) in the orientation shown. Each recording electrode has its own set of elements.</figcaption>
</figure>
<p><strong>R₁</strong> represents the series resistance of the electrolyte and conductive path. Slide 53 models tissue resistance R<sub>T</sub> separately. <strong>R₂</strong> represents charge transfer via the reversible reaction, and <strong>C</strong> is the double-layer capacitance. <strong>E</strong> is the half-cell source in volts. For small AC changes around equilibrium, take E as constant. R₁, R₂ and C determine the impedance. When the voltage changes slowly, little current passes through the capacitor and the R₂ branch dominates. At higher frequencies the magnitude of the capacitive impedance falls and more current flows through C.</p>
<p class="equation">Z(f) = R₁ + R₂ / (1 + j·2πfR₂C)</p>
<p>Z is complex impedance in ohms, R₁ and R₂ are in ohms, C is in farads, f is in hertz and j is the imaginary unit. The product R₂C is a time constant in seconds. Using the illustrative values from slide 51, R₁ = 2 kΩ, R₂ = 10 kΩ and C = 10 µF, the model's impedance approaches 12 kΩ at very low frequencies and 2 kΩ at high frequencies. The two branches have equal impedance magnitude at f = 1/(2πR₂C) ≈ 1.59 Hz. Actual values depend on contact area, material, gel, skin condition and pressure.</p>

<h2>How electrode movement produces a false deflection</h2>
<p>Two processes occur together during motion. Skin deformation and changes in pressure alter the conducting area and impedance. Movement at the interface also disrupts the equilibrium charge distribution and temporarily changes the contact potential. If the voltage at one electrode rises while the other stays constant, their difference changes even if the cardiac signal is identical. The wanted ECG can then shift or be obscured by the transient.</p>
<figure>
<svg viewBox="0 0 360 176" role="img" aria-label="At rest, both contact potentials are steady. When motion occurs, the first rises and slowly returns, while the second stays constant. Their difference contains an artefact.">
<path d="M24 49H338m-314 42H338m-314 54H338" stroke="var(--line)"/>
<path d="M142 24v132" stroke="var(--muted)" stroke-dasharray="4 4"/>
<path d="M24 49h118v-20c25 0 27 20 85 20h111M24 91h314" stroke="var(--chart-blue)" stroke-width="2.4" fill="none"/>
<path d="M24 145h118v-20c25 0 27 20 85 20h111" stroke="var(--accent)" stroke-width="2.4" fill="none"/>
<g fill="currentColor"><text x="24" y="37">Contact 1</text><text x="24" y="80">Contact 2</text>
<text x="24" y="133">Difference</text><text x="151" y="19">Motion</text><text x="310" y="168">Time</text></g>
</svg>
<figcaption>Model with time running left to right. Compare the change at the first contact with the difference below. The second contact does not cancel the change. The diagram shows the contact contribution and its transient after motion in isolation.</figcaption>
</figure>
<p>The high input impedance explained in <a href="#skripta/9">chapter 9</a> limits current and hence the changing voltage drop across R₁ and R₂. Similar impedance at both contacts also limits conversion of common-mode hum to differential interference. Even an ideal amplifier cannot use the differential voltage alone to tell a wanted beat from a motion-induced change in E. <a href="#skripta/8">Chapter 8</a> explains why such a step is difficult to filter out.</p>

<h2>Electrode preparation and placement</h2>
<p>Stable recordings require clean, dry skin and intact, hydrated gel. Depending on the skin condition and the instructions for the electrode, removing hair at the site or gently preparing the surface can help. A self-adhesive backing limits pressure changes. Reusable electrodes can be held by tape or a suitable holder with conductive paste. Leave cable slack and provide strain relief so that cable movement does not shift the electrode. Relaxed, supported limbs also reduce muscle noise.</p>
<p>In a standard diagnostic ECG, the right-arm and left-arm electrodes (RA and LA) lie near the wrists, and the right-leg and left-leg electrodes (RL and LL) near the ankles. V1 and V2 sit in the fourth intercostal space on either side of the sternum, V4 in the fifth intercostal space at the left midclavicular line, and V3 between V2 and V4. V5 and V6 sit at V4 height on the anterior and midaxillary lines respectively. <a href="#skripta/6">Chapter 6</a> describes the exact positions and the leads they produce. Document any change in electrode position so that recordings can be compared.</p>
<p><a href="#snimani/10/skripta">Explore contact impedance in the ECG acquisition lab →</a></p>

<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 1, question 10. ECG acquisition, slides 45–57 and 62–66. Šum v EKG (ECG noise), slides 11–14 and 26–31.<br>
<strong>Further reading</strong> · Neil Townsend, <a href="https://www.robots.ox.ac.uk/~neil/teaching/lectures/med_elec/notes2.pdf">ECG Instrumentation</a>, section on electrodes and the contact model. IUPAC, <a href="https://publications.iupac.org/analytical_compendium/Cha01sec310.pdf#page=7">standard potential of Ag/AgCl</a>, and OpenStax, <a href="https://openstax.org/books/chemistry-2e/pages/l-standard-electrode-half-cell-potentials">table of standard potentials, including Ag⁺/Ag</a>.</p>
<section><h2>Oral exam outline · 7 minutes</h2>
<ol>
<li><strong>1 min · Electrode function.</strong> Explain ionic and electronic conduction. Compare gel, dry, capacitive and active designs.</li>
<li><strong>1½ min · Ag/AgCl.</strong> Describe the layers, reversible reaction, double layer, polarisation and half-cell potential.</li>
<li><strong>2 min · Equivalent circuit.</strong> Draw E, R₁ and R₂ ∥ C. Explain current paths at low and high frequencies.</li>
<li><strong>1½ min · Motion.</strong> Link changes in potential and impedance to a step in the differential signal. Explain why high INA input impedance and similar contacts help.</li>
<li><strong>1 min · Recording on the body.</strong> Describe skin preparation, fixation, gel and electrode placement.</li>
</ol></section>`
};
