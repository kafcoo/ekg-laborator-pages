import { einthovenFigureEn as einthovenFigure, frankElectrodesFigureEn as frankElectrodesFigure, frankVectorFigureEn as frankVectorFigure } from "./lead-figures.js";

const axes = [["I",0],["II",60],["III",120],["aVR",-150],["aVL",-30],["aVF",90]];
const frontal = axes.map(([name,angle])=>{
  const x = Math.cos(angle*Math.PI/180), y = Math.sin(angle*Math.PI/180);
  return `<g transform="rotate(${angle})">
    <path d="M-104 0H0" stroke="var(--muted)" stroke-dasharray="4 5"/>
    <path d="M0 0H104" stroke="var(--accent)" stroke-width="2.5"/>
    <path d="M104 0l-10 -5v10Z" fill="var(--accent)"/></g>
    <text x="${144*x}" y="${144*y+5}">${name} ${angle}°</text>`;
}).join("");

export default {
  title: "ECG leads and vectorcardiography",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">Lead systems for ECG recording (standard twelve-lead ECG, bipolar limb leads according to Einthoven, Bayle's six-axis hexaxial system, Unipolar augmented limb leads according to Goldberger, unipolar chest leads). Vectorcardiography, Frank's orthogonal shunt system.</p></details>

<h2>One heartbeat, several views</h2>
<p>Imagine looking at an ECG and seeing a high positive deflection on one trace, a negative one on a second and an almost flat line on a third, all at the same instant. All three record the same event. What changes is the direction from which each lead sees the heart's electrical activity.</p>
<p>As an impulse spreads, it creates an electric field around the cardiac cells. Body fluids and tissues conduct current, so a small voltage can be measured between points on the body surface. To visualise the combined effect of many simultaneously active cells, we can represent it as a single arrow, the <strong>instantaneous cardiac vector</strong>. Its length and direction change as the beat progresses.</p>
<p>Each lead has an axis with a positive pole. In this simplified model, we see the projection of the arrow onto that axis. If the arrow points towards the positive pole, the deflection is positive. If it points away, the deflection is negative. At right angles, the projection is zero even if the arrow itself is long. A small voltage in one lead therefore tells us little about the strength of the activity by itself.</p>

<h2>How ten electrodes produce twelve leads</h2>
<p>An <strong>electrode</strong> is a physical contact with the body. An ECG <strong>lead</strong> specifies which two potentials are subtracted and in what order. The same electrode can therefore contribute to several leads.</p>
<p>Four electrodes are placed on the limbs. Label the right arm R (RA), left arm L (LA) and left leg F (LL). Their potentials enter the lead equations. The fourth electrode, on the right leg (RL, N), usually helps reduce common-mode interference and does not enter the lead equations directly. Six more electrodes sit on the chest.</p>
<p>The three limb potentials yield three bipolar leads and three augmented unipolar leads. Each chest electrode adds another view, for a total of <strong>3 + 3 + 6 = 12 leads</strong>. Some carry information that can be derived from other leads, but each displays it from a different direction.</p>

<h2>Einthoven's triangle</h2>
<p>Imaginary lines joining the two arms and the left leg form a triangle. Its sides represent the three <strong>bipolar limb leads</strong>. For each lead, subtract the negative electrode's potential from the positive electrode's potential. The letters in the equations denote potentials measured at the same instant.</p>
${einthovenFigure}
<p>To get from R to F, take either side II directly or sides I and III via L. In the sum, L cancels. This gives <strong>Einthoven's law</strong>.</p>
<p class="equation">I + III = (L − R) + (F − L) = F − R = II</p>
<p><strong>Worked example.</strong> At a given instant, lead I reads +0.6 mV and lead II reads +0.4 mV. Lead III therefore reads 0.4 − 0.6 = −0.2 mV. The negative sign means the potential at the left leg is lower than that at the left arm at that instant. Always use measurements from the same time. Peaks in different leads can occur at different times.</p>

<h2>Goldberger's leads and the six axes</h2>
<p>To look towards a single limb instead of along a side of the triangle, make that limb the positive pole and use the mean potential of the other two limbs as the reference. This gives Goldberger's <strong>augmented limb leads</strong>.</p>
<p class="equation">aVR = R − (L + F)/2<br>aVL = L − (R + F)/2<br>aVF = F − (R + L)/2</p>
<p><em>Unipolar</em> refers to a single exploring electrode. A second pole is still required and is formed by calculation. The <em>a</em> stands for <em>augmented</em>. Excluding the exploring electrode from the average yields a voltage one-half larger than the voltage obtained from the average of all three potentials.</p>
<p>Move all six axes to a common centre while keeping their directions, and you obtain <strong>Bayley's hexaxial reference system</strong>. It shows the electrical activity in the frontal plane, as viewed from the front.</p>
<figure>
<svg viewBox="-180 -175 360 350" role="img" aria-label="Positive axis directions in the frontal plane. I is 0 degrees, II 60, III 120, aVL minus 30, aVR minus 150 and aVF 90 degrees.">
<circle r="104" fill="none" stroke="var(--line)"/>
<g fill="currentColor" text-anchor="middle">${frontal}</g><circle r="4" fill="currentColor"/></svg>
<figcaption>Solid arrows show the positive direction and dashed lines the negative direction. A downward vector along aVF is perpendicular to lead I. Expect a large positive deflection in aVF and almost none in lead I.</figcaption>
</figure>
<p><a href="#svody/6/skripta">Try the projections in the ECG leads lab →</a></p>

<h2>Precordial leads and the Wilson central terminal</h2>
<p>A front view gives little information about how much of the vector points forwards or backwards. The six <strong>precordial leads</strong> mainly view the heart in the horizontal plane. Imagine a cross-section through the chest viewed from above.</p>
<p>All precordial leads use the <strong>Wilson central terminal</strong> as a reference. Its potential W = (R + L + F)/3 varies with time. For example, lead V1 records the potential of the first chest electrode minus W.</p>
<p>V1 and V2 are at the fourth intercostal space on either side of the sternum, V1 on the right and V2 on the left. V4 is at the fifth left intercostal space on the midclavicular line. Place V3 midway between V2 and V4. At the same height as V4, place V5 at the anterior axillary line and V6 at the midaxillary line. From V1 to V6, the viewpoint moves from the right sternal border to the left side of the chest.</p>

<h2>From a time trace to a spatial loop</h2>
<p>On a standard ECG, the horizontal axis is time and the vertical axis is voltage. <strong>Vectorcardiography</strong> (VCG) follows the movement of the tip of the cardiac vector over time. Imagine the arrow starting at the same point at every instant while its tip traces a path.</p>
<h2>How Frank obtains three spatial components</h2>
<p>The <strong>Frank orthogonal lead system</strong> uses seven electrodes. Five lie in the same transverse plane, at the level of the fifth intercostal space at the sternum in the original routine setup. H sits on the back of the neck at the level of the upper shoulder line, about 1 cm to the right of the posterior midline in the original setup. F sits on the left lower leg between the knee and ankle.</p>
${frankElectrodesFigure}
<p>Three perpendicular lines between pairs of electrodes on the skin do not by themselves guarantee perpendicular measurement directions inside the chest. The response depends on the heart's position, the shape of the chest and current conduction through tissue. Frank added recording sites so that their potentials could be combined and the effects of individual variation reduced. For X, for example, the system uses a weighted average of A and C against I. The smaller contribution from C helps rotate the measurement direction towards the transverse axis. After sensitivity equalisation, lead X is given, for example, by 0.610·V<sub>A</sub> + 0.171·V<sub>C</sub> − 0.781·V<sub>I</sub>. A shift common to all three potentials cancels because the weights sum to zero.</p>
<p>Resistors in the input branches set the weights of the individual potentials. <strong>Shunt resistors</strong> across the X and Y outputs form voltage dividers with the network's output resistances. They attenuate the two more sensitive leads to the sensitivity of Z. A vector of the same magnitude aligned in turn with each axis should give roughly the same deflection. The electrode weights set the directions, and the shunts equalise the amplitudes.</p>
<p class="equation">7 potentials → weighted differences → sensitivity-matched X, Y, Z components</p>
<p><strong>Signs in Frank's original system.</strong> +X points towards the patient's left, +Y towards the feet and +Z towards the back. Malmivuo and Plonsey use different axis names and reverse some directions. The figures here use Frank's directions throughout.</p>
<p>At each instant, X, Y and Z specify one point. Connecting the points in time order produces a spatial loop. Each projection retains two coordinates. The QRS loop from ventricular depolarisation is usually the largest. The smaller P loop shows atrial depolarisation and the T loop shows ventricular repolarisation. Atrial repolarisation usually overlaps the larger ventricular activity.</p>
${frankVectorFigure}
<p>The standard twelve-lead ECG uses ten electrodes to display twelve voltage traces against time, including local views from the chest. Frank's system combines seven recording electrodes into three approximately orthogonal components of comparable sensitivity to reconstruct the spatial loop.</p>
<p>At the beginning we compared three deflections at the same instant. The vectorcardiogram represents that instant as one point on a spatial loop. Draw a line from the origin to the point to recover the original arrow.</p>

<section><h2>Oral exam outline · 7 minutes</h2>
<ol>
<li><strong>1 min · Principle.</strong> Distinguish an electrode from a lead. Use one vector to explain the sign and size of the projection.</li>
<li><strong>1 min · Einthoven.</strong> Draw the triangle, mark the polarity and derive II = I + III.</li>
<li><strong>1½ min · Goldberger.</strong> Derive aVF, explain augmentation and draw the six axes in the frontal plane.</li>
<li><strong>1½ min · Precordial leads.</strong> Describe V1–V6, the Wilson central terminal and the horizontal plane. Count the electrodes and leads.</li>
<li><strong>2 min · Vectorcardiography.</strong> Explain Frank's seven electrodes, the resistor network, the X, Y and Z components and the formation of loops.</li>
</ol></section>
<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 1, question 6. Lead systems and vectorcardiography, slides 2–17 and 18–24, with Frank's system on slide 23.<br>
<strong>Further reading</strong> · Malmivuo and Plonsey, Bioelectromagnetism,
<a href="https://www.bem.fi/book/15/15.htm">ch. 15 – ECG leads</a> and
<a href="https://www.bem.fi/book/16/16.htm">§ 16.3.1 – Frank's system</a>. <a href="https://doi.org/10.1161/01.cir.13.5.737">Frank, Circulation (1956), pp. 738 and 741–742</a>.</p>`
};
