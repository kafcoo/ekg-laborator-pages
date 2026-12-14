const axes = [["I", 0], ["II", 60], ["III", 120], ["aVR", -150], ["aVL", -30], ["aVF", 90]];
const point = (angle, radius) => {
  const rad = angle * Math.PI / 180;
  return [radius * Math.cos(rad), radius * Math.sin(rad)].map(value => value.toFixed(2)).join(" ");
};
const sector = (start, end, color) =>
  `<path d="M0 0L${point(start, 104)}A104 104 0 0 1 ${point(end, 104)}Z" fill="var(--${color}-band)" stroke="var(--line)"/>`;
const spokes = axes.map(([lead, angle]) => `<g transform="rotate(${angle})">
  <path d="M-104 0H0" stroke="var(--muted)" stroke-dasharray="3 5"/>
  <path d="M0 0H104" stroke="var(--muted)"/>
  <path d="M104 0l-8 -4v8Z" fill="currentColor"/>
  </g><text transform="translate(${point(angle, 130)})" y="5">${lead} ${String(angle).replace("-", "−")}°</text>`).join("");

export default {
  title: "The cardiac electrical axis",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">Cardiac axis. Relationship between anatomical and electrical heart axis. Determination of cardiac axis. Evaluation of cardiac axis inclination and its deviation. The effect of breathing on the inclination of the heart axis.</p></details>

<h2>The direction of the heart and the direction of activation</h2>
<p>Looking at the heart from the front, imagine an arrow from the base to the apex. This represents the <strong>anatomical axis</strong>, the direction of the long axis set by the position of the organ. It usually points down and to the patient's left. The <strong>cardiac electrical axis</strong> describes the mean resultant direction of electrical activity during ventricular depolarisation. For this exam question, determine it in the frontal plane from the QRS complex.</p>
<p>During the QRS, different regions of the ventricles contribute to the electrical signal, and the sum changes as the impulse spreads. In <a href="#skripta/6">chapter 6</a>, we saw how the tip of the instantaneous vector traces a loop. The electrical axis summarises the entire QRS as one direction. It too usually points down and to the left because left ventricular mass strongly shapes the result during normal activation. If the sequence changes, as when pacing from the right ventricular apex, the resultant direction can change substantially while the heart stays in the same position.</p>

<h2>Reading projections in the limb leads</h2>
<p>The six limb leads form the frontal-plane hexaxial reference system. Lead I points towards the positive pole on the left arm and is assigned 0°. Positive aVF points towards the left leg at +90°. Viewed from the front, the positive direction of I therefore points to the right of the page, and angles increase clockwise. The closer the vector points to a lead's positive pole, the larger its positive projection. The opposite direction gives a negative projection, and a perpendicular direction gives almost zero.</p>
<p>For a quick estimate in each lead, subtract the magnitudes of the negative Q and S deflections from the height of R, all measured relative to the local isoelectric line. An absent deflection contributes zero. The result R − |Q| − |S| estimates the <strong>net QRS deflection</strong>. R alone may suffice for a clearly positive complex with small negative components. When deflection widths vary, a more accurate calculation integrates voltage above and below baseline over the same full QRS window. The positive and negative areas offset one another and the result is in mV·ms.</p>

<h2>Quick estimate, refinement and interpretation</h2>
<p>Start by comparing the signs of the net deflections in I and aVF. Two positive values put the axis between 0° and +90°. Positive I with negative aVF puts it between −90° and 0°. In this case, add lead II, whose positive direction is +60°. Its perpendicular on this side of the circle lies at −30°. If II is positive, the axis lies between −30° and 0°. If II is negative, it lies between −90° and −30°. Negative I with positive aVF puts the axis between +90° and +180°. Two negative values give the remaining sector from −180° to −90°. A zero projection puts the axis on a boundary, and the other lead's polarity resolves the direction.</p>
<figure>
<svg viewBox="-178 -158 356 316" role="img" aria-label="Hexaxial reference system. Lead I points to the right on the page and aVF downwards. Normal range is minus 30 to plus 90 degrees, left deviation minus 90 to minus 30, right deviation plus 90 to plus 180, and extreme deviation minus 180 to minus 90.">
${sector(-30, 90, "chart-accent")}
${sector(-90, -30, "chart-blue")}
${sector(90, 180, "chart-blue")}
${sector(-180, -90, "chart-accent")}
<g fill="currentColor" text-anchor="middle">${spokes}
<g paint-order="stroke" stroke="var(--card)" stroke-width="3" stroke-linejoin="round">
<text x="66" y="37">Normal</text>
<text x="38" y="-62">Left</text>
<text x="-65" y="27">Right</text>
<text x="-38" y="-53">Extreme</text></g>
<text x="-137" y="25">±180°</text><text x="0" y="-117">−90°</text>
</g><circle r="3" fill="currentColor"/><path d="M0 -104V0" stroke="var(--muted)" stroke-dasharray="3 5"/>
</svg>
<figcaption>Arrowheads mark the positive directions of the leads, and dashed segments their negative directions. The normal axis extends from −30° to +90°. Left axis deviation extends from −30° to −90°, right axis deviation from +90° to +180° and extreme axis deviation from −180° to −90°. The directions +180° and −180° are the same point.</figcaption>
</figure>
<p>Within the selected quadrant, look for a lead with nearly balanced positive and negative QRS contributions. The axis is approximately perpendicular to this <strong>isoelectric lead</strong>. Choose the perpendicular direction that agrees with the signs in neighbouring leads. A strongly positive QRS in a similar direction and a predominantly negative QRS in the opposite direction support the estimate. If the complex or baseline is unclear, measure several representative beats at the same calibration. Very small projections yield an uncertain angle.</p>
<p>Use the lecture's boundaries for the exam. Within the normal range, the axis can be closer to horizontal or to vertical. Deviation may accompany a change in ventricular mass or a conduction abnormality. The direction also depends on the position of the heart and the pattern of activation, so the axis alone cannot establish the cause.</p>

<h2>Worked example from one QRS complex</h2>
<p>In lead I, measure R = 1.00 mV, |Q| = 0.05 mV and |S| = 0.15 mV. In lead II, measure R = 0.85 mV, |Q| = 0.05 mV and |S| = 0.10 mV. For this example, treat the net deflections as projections of one vector in the ideal Einthoven model.</p>
<ol>
<li><strong>Measure the projections.</strong> I gives +0.80 mV and II gives +0.70 mV. Positive I points towards the patient's left.</li>
<li><strong>Construct the vector.</strong> From the common origin, measure +0.80 along axis I and +0.70 along axis II at the same scale. Draw a perpendicular from each point to its own axis. Their intersection is the arrow tip, and the arrow starts at the origin.</li>
<li><strong>Calculate the angle.</strong> The horizontal component x is the lead I projection, +0.80 mV. The vertical component y is positive downwards. The lead II projection satisfies 0.70 = x cos 60° + y sin 60°. Substitution gives y = (0.70 − 0.40) / sin 60° ≈ +0.346 mV. Hence α = atan2(y, x) ≈ <strong>+23.4°</strong>. The function atan2 uses the signs of both components to select the correct quadrant.</li>
<li><strong>Check the result.</strong> Lead III has an angle of +120°. The calculated components give −0.40 + 0.30 = −0.10 mV, which also equals II − I in this model. Goldberger lead aVF equals II − I/2, or +0.30 mV. Positive I and aVF confirm the quadrant, and the small negative III agrees with an angle slightly below the perpendicular direction of +30°. The value +23.4° is in the normal range.</li>
</ol>
<figure>
<svg viewBox="0 0 360 229" role="img" aria-label="Graphical construction using the same scale on axes I and II. Perpendiculars drawn from the I projection of plus 0.80 millivolts and the II projection of plus 0.70 millivolts meet at the tip of the resultant vector, at an angle of plus 23.4 degrees.">
<defs><marker id="axis-example-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>
<path d="M57 81H321l-8 -4m8 4l-8 4M73 46L160 197l0 -9m0 9l-8 -4" fill="none" stroke="var(--muted)" stroke-width="1.5"/>
<path d="M205 81V129.5L142 165.9" fill="none" stroke="var(--chart-blue)" stroke-width="2" stroke-dasharray="4 4"/>
<path d="M205 90H196V81M149.8 161.4l-4.5 -7.8l-7.8 4.5" fill="none" stroke="var(--chart-blue)"/>
<path d="M147 81A54 54 0 0 1 142.6 102.5" fill="none" stroke="var(--accent)" stroke-width="2"/>
<path d="M93 81L205 129.5" fill="none" stroke="var(--accent)" stroke-width="3" marker-end="url(#axis-example-tip)"/>
<g fill="currentColor">
<circle cx="93" cy="81" r="3"/><circle cx="205" cy="81" r="4"/><circle cx="142" cy="165.9" r="4"/>
<text x="266" y="69">I · 0°</text><text x="175" y="202">II · +60°</text>
<text x="177" y="62">+0.80 mV</text><text x="52" y="177">+0.70 mV</text>
<text x="149" y="99" font-size="14">+23.4°</text><text x="218" y="138">QRS axis</text></g></svg>
<figcaption>Dashed lines lead perpendicularly from the measured projections to the tip of the red arrow. Measure the angle clockwise from lead I.</figcaption>
</figure>
<p>The amplitude method R − |Q| − |S| estimates the angle because peaks in different leads need not occur at the same instant. The check confirms the lead equation for the constructed vector's projections. Einthoven's equation holds exactly for simultaneous voltages and, by linearity, for integrals over the same time window. A direct calculation using I and aVF in the ideal model must account for the difference in axis sensitivity: y = 2·aVF/√3. Using the equally scaled bipolar leads I and II avoids this step.</p>
<p><a href="#svody/7/skripta">Open the ECG leads lab and set the axis to about +23° →</a></p>

<h2>Why the axis moves with breathing</h2>
<p>During inspiration, the diaphragm contracts and descends. As the diaphragm moves and space within the chest changes, the heart resting on it typically rotates to a more vertical position. The electrical axis usually moves towards +90°. On expiration, the diaphragm rises, the heart lies more horizontally and the electrical axis usually moves towards 0°. The shift depends on the initial position of the heart. Body position and changes in the surrounding conductive medium as the lungs fill can also affect the angle.</p>
<figure>
<svg viewBox="0 0 360 202" role="img" aria-label="On inspiration the diaphragm and apex are lower and the electrical axis is typically more vertical. On expiration the diaphragm rises, the apex shifts farther to the side and the electrical axis is usually more horizontal.">
<defs>
<path id="axis-heart" d="M-22 -13C-29 -31 -7 -41 3 -25C19 -43 34 -26 30 -9C27 7 11 26 3 35C-6 28 -23 5 -22 -13Z"/>
<marker id="axis-breath-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker>
</defs>
<path d="M180 11V191" stroke="var(--line)"/>
<path d="M12 159Q86 128 165 159M195 131Q272 99 348 131" fill="none" stroke="var(--chart-blue)" stroke-width="2.5"/>
<g fill="var(--chart-accent-band)" stroke="var(--muted)" stroke-width="1.5">
<use href="#axis-heart" transform="translate(89 95) rotate(-17)"/>
<use href="#axis-heart" transform="translate(270 73) rotate(-58)"/>
</g>
<path d="M81 72L103 122M243 69L297 94" fill="none" stroke="var(--muted)" stroke-dasharray="4 3" stroke-width="2"/>
<g fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#axis-breath-tip)">
<path d="M75 81L92 119"/><path d="M244 77L283 90"/>
</g>
<g fill="currentColor" text-anchor="middle">
<text x="90" y="26">Inspiration</text><text x="270" y="26">Expiration</text>
<text x="90" y="184">Diaphragm lower</text><text x="270" y="158">Diaphragm higher</text>
</g></svg>
<figcaption>Front view. The dashed line runs roughly from the base to the apex and represents the anatomical axis. The red arrow shows the typical change in orientation of the electrical axis. The blue arc marks the diaphragm. The angles are schematic.</figcaption>
</figure>
<p>Breathing can also shift the isoelectric line. Measuring R height against a distant or displaced baseline changes the apparent amplitude even if the axis has stayed the same. When comparing beats during breathing, identify the local baseline separately for each complex. This helps distinguish changes in projection from measurement error.</p>

<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 1, question 7. Lead systems and vectorcardiography, slides 11–12 (lead axes), 25–43 (axis estimation and classification), 44–47 (breathing, position and baseline). Heart anatomy, slides 6–11 (heart and diaphragm position).<br>
<strong>Further reading</strong> · <a href="https://www.bem.fi/book/15/15.htm">Bioelectromagnetism, ch. 15</a> (Einthoven and Goldberger leads), and <a href="https://drive.uqu.edu.sa/_/nursing/files/Goldberger%E2%80%99s%20Clinical%20electrocardiography%2C%20A%20simplified%20approach%2C%20ninth%20Edition_.pdf#page=55">Goldberger’s Clinical Electrocardiography, ch. 6</a> (mean QRS axis).</p>
<section><h2>Oral exam outline · 7 minutes</h2>
<ol>
<li><strong>1 min · Two axes.</strong> Show the anatomical axis and explain how the sequence of ventricular depolarisation determines the electrical axis.</li>
<li><strong>1 min · Projections.</strong> Draw I and aVF. Explain the signs and how to measure the net QRS deflection.</li>
<li><strong>1½ min · Estimate and interpretation.</strong> Find the quadrant and use II and a nearly isoelectric lead. Give the boundaries for the deviations.</li>
<li><strong>2 min · Construction.</strong> Measure the projections in I and II. Draw the perpendiculars, read the angle and confirm lead polarities.</li>
<li><strong>1½ min · Breathing.</strong> Link diaphragm movement to heart rotation and changes in projection. Explain why to measure from the local baseline.</li>
</ol></section>`
};
