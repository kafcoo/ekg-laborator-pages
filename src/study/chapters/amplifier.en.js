export default {
  title: "Instrumentation amplifier, virtual ground and driven right leg",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">Instrumentation amplifier (function, construction, characteristics, virtual ground) and driven right-leg circuit.</p></details>

<h2>Almost the same voltage at both inputs</h2>
<p>Imagine two wires each delivering about 100 mV to the input, with only 1 mV between them. If both potentials rise together with mains hum, ideal subtraction leaves the difference unchanged. Amplifying a single input would also boost its large interference component. An <strong>instrumentation amplifier</strong> (INA) extracts the small difference at the input of the measurement chain.</p>
<p>Voltages u₊ and u₋ use the same reference node. The <strong>differential voltage</strong> is the difference of the inputs, and the <strong>common-mode voltage</strong> is their mean. One input is half the difference above the mean, and the other is the same amount below it.</p>
<p class="equation">u<sub>d</sub> = u₊ − u₋<br>u<sub>cm</sub> = (u₊ + u₋)/2</p>
<p>All these voltages are in volts. The differential voltage u<sub>d</sub> also includes differential interference or differences in electrode half-cell potentials. The amplifier selects voltages by how they appear at its inputs. Their biological origin depends on the measurement conditions.</p>

<h2>Three operational amplifiers in two stages</h2>
<p>The first two operational amplifiers (op-amps) sense the signal at their non-inverting inputs. Their high <strong>input impedance</strong> draws very little current from the electrodes, reducing voltage drops across the contact impedances. Their low-impedance outputs supply current to the next stage's resistors, so those resistors do not directly load the electrodes.</p>
<figure id="zapojeni-ina">
<svg viewBox="0 0 416 304" role="img" aria-label="Op-amp A1 receives u minus and A2 receives u plus, both at their non-inverting inputs. Each has a resistor Rf from output to inverting input, with RG joining the two inverting inputs. Upper output a passes through R3 to the minus input of A3, and lower output b through R3 to its plus input. R4 connects the minus input to the output, and a second R4 connects plus to Vref.">
<g stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round">
<path d="M75 26v74l57-37Z M75 205v74l57-37Z M324 121v74l57-37Z"/>
<path d="M30 45h45M30 260h45 M75 81H62v49m0 43v51h13
M132 63h38v-51h-20m-43 0H62v69
M132 242h38v51h-20m-43 0H62v-69
M170 63h25v77h16m42 0h71
M170 242h25v-66h16m42 0h71
M278 140V93h23m42 0h50v65
M278 176v47h23m42 0h42
M381 158h23"/>
<rect x="54" y="130" width="16" height="43"/><rect x="107" y="4" width="43" height="16"/><rect x="107" y="285" width="43" height="16"/>
<rect x="211" y="132" width="42" height="16"/><rect x="211" y="168" width="42" height="16"/>
<circle cx="27" cy="45" r="3"/><circle cx="27" cy="260" r="3"/><circle cx="388" cy="223" r="3"/><circle cx="407" cy="158" r="3"/>
<rect x="301" y="85" width="42" height="16"/><rect x="301" y="215" width="42" height="16"/>
</g>
<g fill="currentColor" font-size="17">
<circle cx="62" cy="81" r="3"/><circle cx="62" cy="224" r="3"/><circle cx="170" cy="63" r="3"/><circle cx="170" cy="242" r="3"/><circle cx="278" cy="140" r="3"/><circle cx="278" cy="176" r="3"/><circle cx="393" cy="158" r="3"/>
<text x="7" y="50">u₋</text><text x="7" y="265">u₊</text>
<text x="79" y="50">+</text><text x="79" y="86">−</text>
<text x="79" y="229">−</text><text x="79" y="265">+</text>
<text x="328" y="145">−</text><text x="328" y="181">+</text>
<text x="91" y="68" font-size="13">A1</text><text x="91" y="247" font-size="13">A2</text><text x="338" y="163" font-size="13">A3</text>
<text x="120" y="40">R<tspan baseline-shift="sub" font-size="12">f</tspan></text>
<text x="120" y="275">R<tspan baseline-shift="sub" font-size="12">f</tspan></text>
<text x="21" y="157">R<tspan baseline-shift="sub" font-size="12">G</tspan></text>
<text x="177" y="53">a</text><text x="177" y="232">b</text>
<text x="221" y="124">R₃</text><text x="221" y="204">R₃</text>
<text x="311" y="76">R₄</text><text x="311" y="248">R₄</text>
<text x="351" y="210">V<tspan baseline-shift="sub" font-size="12">ref</tspan></text>
<text x="398" y="148">u<tspan baseline-shift="sub" font-size="12">o</tspan></text>
</g></svg>
<figcaption>Find the negative feedback path from each op-amp output to its − input. R<sub>G</sub> connects the two inverting nodes of the first stage. Solid dots mark electrical junctions, and open circles mark external terminals. A3 subtracts output a from output b and adds the operating reference V<sub>ref</sub>. The circuit is shown to illustrate its operating principle.</figcaption>
</figure>
<p>Negative feedback holds the inverting inputs of the first two op-amps at virtually the same voltages as their non-inverting inputs. With identical input voltages, the drop across R<sub>G</sub> is zero. Outputs a and b therefore follow the common change with unity gain. If the inputs differ, a current of magnitude |u<sub>d</sub>|/R<sub>G</sub> in amperes flows through R<sub>G</sub>. It also flows through both R<sub>f</sub> resistors. Their voltage drops enlarge the difference between a and b. The third op-amp forms a <strong>difference amplifier</strong>. It takes b − a, ideally cancelling any signal common to both outputs.</p>
<p class="equation">b − a = (1 + 2R<sub>f</sub>/R<sub>G</sub>) · u<sub>d</sub><br>
u<sub>o</sub> − V<sub>ref</sub> = (R₄/R₃) · (b − a)</p>
<p>a, b, u<sub>o</sub> and V<sub>ref</sub> are voltages in volts. R<sub>f</sub> denotes each of the two matching feedback resistors of the input op-amps. R<sub>G</sub> sets their differential gain, and the R₃ and R₄ pairs set the output stage gain. Resistances are in ohms and their ratios are dimensionless. The ideal overall gain is the product of the stage gains, (1 + 2R<sub>f</sub>/R<sub>G</sub>) · R₄/R₃. Disconnecting R<sub>G</sub> makes the input op-amps act as voltage followers for the differential component as well.</p>

<h2>Common-mode rejection is finite</h2>
<p>The <strong>common-mode rejection ratio</strong> (CMRR) compares the output response to one volt of differential voltage with the response to one volt of common-mode voltage. A<sub>d</sub> is differential voltage gain and A<sub>cm</sub> is common-mode voltage gain, both in V/V. The magnitude of their ratio is expressed in decibels.</p>
<p class="equation">CMRR<sub>dB</sub> = 20 log₁₀ |A<sub>d</sub>/A<sub>cm</sub>|</p>
<p><strong>Worked example.</strong> Let u₊ = 100.5 mV and u₋ = 99.5 mV. Then u<sub>d</sub> = 1 mV and u<sub>cm</sub> = 100 mV. With A<sub>d</sub> = 100, the wanted output deflection relative to V<sub>ref</sub> is 100 mV. A CMRR of 80 dB corresponds to a ratio of 10,000, so |A<sub>cm</sub>| = 100/10,000 = 0.01. The common-mode component produces a 1 mV output error, equivalent to 10 µV referred to the input. In this example, the error is 1% of the wanted deflection. The calculation applies within the amplifier's linear range and uses the CMRR at the frequency of the interference.</p>
<p>If the R₄/R₃ ratio differs between branches, A3 applies different weights to its two inputs. Some signal remains even when a = b. Another error arises before the amplifier. Unequal contact impedances, finite input impedances and cable capacitances can attenuate an originally common-mode voltage by different amounts on each side. Even an ideal INA amplifies the resulting difference. High input impedance and similar electrode impedances therefore matter alongside high CMRR. Large common-mode voltage can also push the inputs outside their operating range even with high CMRR. When comparing amplifiers, check the gain and frequency used to specify CMRR. For suppressing mains hum, the value around 50 Hz matters.</p>

<h2>Virtual ground as an operating midpoint</h2>
<p>On slides 38–41, <strong>virtual ground</strong> means a stable, nonzero reference. With a single supply, it can be created with a resistor divider and an op-amp buffer that holds that level under load. Choosing V<sub>ref</sub> near mid-supply provides room for both positive and negative ECG swings relative to the reference. The op-amp term <em>virtual short</em> describes a different idea, the approximate equality of input voltages under negative feedback.</p>
<figure>
<svg viewBox="0 0 360 142" role="img" aria-label="Supply range from 0 to 3.3 volts. The waveform is centred on the 1.65 volt operating reference and swings above and below it.">
<path d="M105 23H342M105 119H342" stroke="var(--line)" stroke-width="2"/>
<path d="M105 71H342" stroke="var(--muted)" stroke-dasharray="4 4"/>
<path d="M105 71h30q7-11 14 0h17l6 9 9-45 8 55 6-19h24q18-20 36 0h87" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
<g fill="currentColor"><text x="14" y="28">3.3 V</text><text x="14" y="76">1.65 V</text><text x="14" y="124">0 V</text><text x="259" y="60">V<tspan baseline-shift="sub" font-size="11">ref</tspan></text></g>
</svg>
<figcaption>A deflection below the dashed line is negative relative to V<sub>ref</sub>. Its absolute voltage relative to circuit ground can still be positive. The circuit requires operating headroom from the supply rails.</figcaption>
</figure>
<p><strong>Circuit ground</strong> (GND) is the chosen zero-voltage node of the electronics. <strong>Protective earth</strong> (PE) is part of the equipment's electrical protection. A <strong>reference electrode</strong> makes contact with the body. Depending on the design, it can set the body's operating potential through a passive connection or provide active correction (for example, RL in a DRL circuit). The reference potential for a lead can also be formed from measurement electrodes, as in the Wilson central terminal. V<sub>ref</sub> in the diagram is the reference inside the electronics.</p>

<h2>How driven right leg reduces common-mode voltage at the input</h2>
<p>A <strong>driven right leg</strong> circuit (DRL, also RLD) uses the fact that averaging two symmetrically amplified inputs preserves their common-mode component while the opposite differential contributions cancel. Identical R<sub>S</sub> resistors feed the two buffered signals to a summing stage. Negative feedback holds the inverting op-amp's summing node at V<sub>ref</sub>. Currents in the two matching resistors add, so the output responds to the difference between their mean voltage and V<sub>ref</sub>. When the mean rises, the output falls. Via the RL electrode, the output influences the body potential and shifts the input voltages in the opposite direction, closing the <strong>negative feedback</strong> loop.</p>
<figure id="zapojeni-drl">
<svg viewBox="0 0 360 292" role="img" aria-label="Buffered outputs a and b pass from their terminals through identical RS resistors to the minus input of the DRL amplifier. RF connects this node to the output, while the plus input connects to Vref. The output influences body potential through RP and the RL electrode. Two dashed arrows from the body to a and b represent the return through sensing.">
<defs><marker id="drl-sensing-tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--chart-blue)"/></marker></defs>
<g stroke="currentColor" stroke-width="1.9" fill="none" stroke-linejoin="round">
<path d="M193 83V167L262 125Z M70 73H91M131 73h22v33H193M70 111H91M131 111h22v-5
M171 106V36H213M255 36h31v89M262 125H327V153M327 195v57h-43M160 144h33"/>
<rect x="91" y="65" width="40" height="16"/><rect x="91" y="103" width="40" height="16"/>
<rect x="213" y="28" width="42" height="16"/><rect x="319" y="153" width="16" height="42"/>
<circle cx="66" cy="73" r="4"/><circle cx="66" cy="111" r="4"/><circle cx="156" cy="144" r="4"/>
<rect x="128" y="231" width="156" height="42" rx="8" fill="var(--accent-surface)"/>
</g>
<g fill="none" stroke="var(--chart-blue)" stroke-width="1.8" stroke-dasharray="4 4">
<path d="M128 252H25V73H59" marker-end="url(#drl-sensing-tip)"/>
<path d="M25 111H59" marker-end="url(#drl-sensing-tip)"/>
</g>
<g fill="currentColor" font-size="16">
<circle cx="153" cy="106" r="3.1"/><circle cx="171" cy="106" r="3.1"/><circle cx="286" cy="125" r="3.1"/>
<circle cx="302" cy="252" r="4.3" fill="var(--card)" stroke="currentColor" stroke-width="1.6"/>
<text x="66" y="61" text-anchor="middle">a</text><text x="66" y="136" text-anchor="middle">b</text>
<text x="111" y="58" text-anchor="middle">R<tspan baseline-shift="sub" font-size="11">S</tspan></text>
<text x="111" y="96" text-anchor="middle">R<tspan baseline-shift="sub" font-size="11">S</tspan></text>
<text x="234" y="19" text-anchor="middle">R<tspan baseline-shift="sub" font-size="11">F</tspan></text>
<text x="201" y="111">−</text><text x="201" y="149">+</text><text x="222" y="130" font-size="14">DRL</text>
<text x="145" y="149" text-anchor="end">V<tspan baseline-shift="sub" font-size="11">ref</tspan></text>
<text x="311" y="181" text-anchor="end">R<tspan baseline-shift="sub" font-size="11">P</tspan></text>
<text x="302" y="238" text-anchor="middle">RL</text><text x="206" y="257" text-anchor="middle">Body potential</text>
<text x="39" y="185" fill="var(--chart-blue)" font-size="14">Sensing via electrodes</text>
<text x="39" y="204" fill="var(--chart-blue)" font-size="14">and input op-amps</text>
</g></svg>
<figcaption><strong>Two feedback paths.</strong> R<sub>F</sub> runs from the output to the inverting op-amp input and closes the local loop. The series resistor R<sub>P</sub> limits current to the RL electrode. Dashed arrows show how the change in body potential feeds back into both measurement branches. This diagram illustrates the principle. Equipment connected to people requires a separate protection and isolation design and stability verification.</figcaption>
</figure>
<p class="equation">u<sub>DRL</sub> − V<sub>ref</sub> = −(2R<sub>F</sub>/R<sub>S</sub>) · [(a + b)/2 − V<sub>ref</sub>]</p>
<p>The expression assumes an ideal op-amp and two identical R<sub>S</sub> resistors. As the mean increases, the output moves in the opposite direction. R<sub>P</sub>, body contact and frequency all affect the gain of the outer loop.</p>
<p>DRL reduces the common-mode voltage the INA must reject and hence the amount of interference that unequal impedances can convert into differential voltage. Its effect depends on frequency, gain and loop stability. A real device must also address current limiting and electrical safety on the patient side. Interference that is already differential, such as a contact step at one electrode, needs to be addressed at its source.</p>
<p><a href="#snimani/9/skripta">Follow the common-mode signal and DRL in the acquisition lab →</a></p>

<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 1, question 9. ECG acquisition, slides 15–26, 34–41 and 60.<br>
<strong>Further reading</strong> · Analog Devices, <a href="https://www.analog.com/media/en/technical-documentation/data-sheets/ad8220.pdf#page=25">AD8220 – Example signal chain and DRL</a>. Texas Instruments, <a href="https://www.ti.com/lit/an/sbaa188b/sbaa188b.pdf">Improving Common-Mode Rejection Using the Right-Leg Drive Amplifier</a>, especially the coupling and feedback diagrams on pp. 4–6.</p>
<section><h2>Oral exam outline · 7 minutes</h2>
<ol>
<li><strong>1 min · Two inputs.</strong> Give the voltage difference and mean and explain why the wanted difference is extracted at the input.</li>
<li><strong>2 min · Three op-amps.</strong> Draw the input stage with R<sub>G</sub> and the difference stage. Explain high input impedance and how gain is set.</li>
<li><strong>1½ min · CMRR.</strong> Write the expression in dB, work through the example and distinguish resistor-ratio errors from unbalanced contacts.</li>
<li><strong>1 min · References.</strong> Explain the mid-supply reference, circuit ground, protective earth and the role of the reference electrode.</li>
<li><strong>1½ min · DRL.</strong> Describe sensing the mean, inverting it and closing the negative feedback loop through the body.</li>
</ol></section>`
};
