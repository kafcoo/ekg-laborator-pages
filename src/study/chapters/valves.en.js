export default {
  title: "Heart valves, the cardiac cycle and blood flow",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">Anatomy and function of heart valves during the cardiac cycle, auscultation sites, valve replacement with artificial valves. Circulation of blood through the heart.</p></details>

<h2>Pressure determines the direction of flow</h2>
<p>When a ventricle contracts, its pressure rises. Blood could flow either forwards into the artery or back into the atrium. The four heart valves ensure that each contraction opens the path to the artery and closes the path back to the atrium. Opening and closing are largely passive. Each valve responds to which side has the higher pressure, and pressure changes as the heart fills and the muscle contracts.</p>
<p>The <strong>atrioventricular (AV) valves</strong> lie at the ventricular inlets. The tricuspid valve is on the right and the bicuspid mitral valve is on the left. Their leaflets attach to a fibrous ring. The chordae tendineae run from the papillary muscles to the edges and ventricular surfaces of the leaflets. As a ventricle contracts, the papillary muscles also contract and tighten the chordae. Blood pressure presses the leaflets together, and the taut chordae keep them from prolapsing into the atrium. Damage to a papillary muscle can therefore cause a leak even if the leaflets themselves are intact.</p>
<p>The <strong>semilunar valves</strong> close the ventricular outlets. The pulmonary valve lies between the right ventricle and the pulmonary trunk, and the aortic valve between the left ventricle and the aorta. Each typically has three pocket-shaped cusps. During ejection, the flow pushes them towards the outflow wall. Once ventricular pressure falls below arterial pressure, blood briefly moves backwards, fills the pockets and presses their edges together. The shape of the cusps and the pressure difference thus provide closure.</p>

<h2>One cardiac cycle</h2>
<p>The cardiac cycle repeats from one beat to the next. Here, systole and diastole refer to ventricular contraction and relaxation. A relaxed ventricle starts to fill as soon as its pressure falls below atrial pressure. Most blood enters passively through the open AV valve. At the end of diastole, atrial contraction tops up the ventricle. Its outflow valve remains closed during filling because arterial pressure exceeds ventricular pressure.</p>
<p>At the start of systole, ventricular pressure exceeds atrial pressure and closes the AV valve. Closure and vibration of surrounding structures produce the <strong>first heart sound, S1</strong>. Arterial pressure still exceeds ventricular pressure, so both valves are closed. Contraction raises the pressure while the volume stays constant. This is <strong>isovolumetric contraction</strong>. Ejection begins once ventricular pressure exceeds arterial pressure and the outflow valve opens.</p>
<p>When the ventricle relaxes and its pressure falls below arterial pressure, the outflow valve closes. Closure of the aortic and pulmonary valves is associated with the <strong>second heart sound, S2</strong>. Ventricular pressure initially remains higher than atrial pressure. All valves are therefore closed again, this time while pressure falls. This <strong>isovolumetric relaxation</strong> ends when the AV valve opens and the next filling phase begins.</p>
<figure>
<svg viewBox="0 0 330 198" role="img" aria-label="Cardiac cycle phases and valve states. AV valves open during filling and outflow valves open during ejection. All valves are closed during isovolumetric contraction and relaxation.">
<rect x="4" y="34" width="322" height="152" rx="8" fill="var(--chart-blue-band)"/>
<path d="M4 72H326M4 110H326M4 148H326M112 34V186M215 34V186" fill="none" stroke="var(--muted)" stroke-opacity=".5"/>
<g fill="currentColor">
<text x="12" y="23">Phase</text>
<text x="12" y="58">Filling</text><text x="12" y="86">Isovolumetric</text><text x="12" y="105">contraction</text>
<text x="12" y="134">Ejection</text><text x="12" y="162">Isovolumetric</text><text x="12" y="181">relaxation</text>
</g>
<g fill="currentColor" text-anchor="middle">
<text x="163" y="23">AV valves</text><text x="270" y="23">Outflow valves</text>
<text x="163" y="58" fill="var(--accent)">open</text><text x="270" y="58">closed</text>
<text x="163" y="96">closed (S1)</text><text x="270" y="96">closed</text>
<text x="163" y="134">closed</text><text x="270" y="134" fill="var(--accent)">open</text>
<text x="163" y="172">closed</text><text x="270" y="172">closed (S2)</text>
</g></svg>
<figcaption>Read from top to bottom. After relaxation, the cycle returns to filling. The sounds mark the transition into each isovolumetric phase. S1 marks the start of ventricular systole and S2 the start of ventricular diastole.</figcaption>
</figure>
<p>Compare the three pressures during left ventricular ejection. Ventricular pressure is higher than aortic pressure, so blood flows out. It is also higher than atrial pressure, so the mitral valve stays shut. The same logic applies on the right, where pressures are lower. The diagram shows the same sequence for each ventricle, although valve opening and closure occur at slightly different times on the two sides.</p>

<h2>Tracing the flow of blood</h2>
<p>Blood returns from the body <strong>through the superior and inferior venae cavae to the right atrium</strong>. It passes through the tricuspid valve into the right ventricle. From the inlet it continues through the smooth outflow tract (<i>conus arteriosus</i>) and through the pulmonary valve into the pulmonary trunk. The right and left pulmonary arteries carry it to the lungs, where it releases carbon dioxide and takes up oxygen in the capillaries. It then starts its return to the left side of the heart.</p>
<p>From the lungs, blood usually flows <strong>through four pulmonary veins into the left atrium</strong>. It passes through the mitral valve into the inlet of the left ventricle. During systole it travels through the outflow tract (<i>vestibulum aortae</i>) and the aortic valve into the ascending aorta, then on to the body. The pulmonary arteries therefore carry deoxygenated blood and the pulmonary veins carry oxygenated blood. Arteries and veins are defined by the direction of flow relative to the heart.</p>
<figure>
<svg viewBox="0 0 360 326" role="img" aria-label="The route of blood through the body, venae cavae, right atrium, tricuspid valve, right ventricle, pulmonary valve, pulmonary arteries, lungs, pulmonary veins, left atrium, mitral valve, left ventricle, aortic valve and aorta, then back to the body.">
<defs>
<marker id="blood-low" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--chart-blue)"/></marker>
<marker id="blood-high" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--accent)"/></marker>
</defs>
<g fill="var(--plot)" stroke="var(--muted)">
<rect x="131" y="12" width="98" height="32" rx="8"/><rect x="131" y="278" width="98" height="32" rx="8"/>
</g>
<g fill="var(--chart-blue-band)" stroke="var(--chart-blue)">
<rect x="16" y="87" width="144" height="33" rx="8"/><rect x="16" y="180" width="144" height="33" rx="8"/>
</g>
<g fill="var(--chart-accent-band)" stroke="var(--accent)">
<rect x="200" y="87" width="144" height="33" rx="8"/><rect x="200" y="180" width="144" height="33" rx="8"/>
</g>
<g fill="none" stroke="var(--chart-blue)" stroke-width="2.1" marker-end="url(#blood-low)">
<path d="M131 28H88V84"/><path d="M88 121V177"/><path d="M88 214V294H128"/>
</g>
<g fill="none" stroke="var(--accent)" stroke-width="2.1" marker-end="url(#blood-high)">
<path d="M229 294H272V216"/><path d="M272 179V123"/><path d="M272 86V28H232"/>
</g>
<g fill="var(--card)">
<rect x="25" y="139" width="126" height="20" rx="4"/><rect x="209" y="139" width="126" height="20" rx="4"/>
<rect x="27" y="226" width="122" height="20" rx="4"/><rect x="211" y="48" width="122" height="20" rx="4"/>
</g>
<g text-anchor="middle" fill="currentColor">
<text x="180" y="33" font-size="16">Body</text><text x="180" y="299" font-size="16">Lungs</text>
<text x="88" y="109">Right atrium</text><text x="88" y="202">Right ventricle</text>
<text x="272" y="109">Left ventricle</text><text x="272" y="202">Left atrium</text>
<text x="88" y="154">Tricuspid valve</text><text x="272" y="154">Mitral valve</text>
<text x="88" y="241">Pulmonary valve</text><text x="272" y="63">Aortic valve</text>
</g>
<g fill="currentColor" font-size="13">
<text x="76" y="58" text-anchor="end">Venae<tspan x="76" dy="15">cavae</tspan></text><text x="285" y="43">Aorta</text>
<text x="100" y="259">Pulmonary<tspan x="100" dy="16">arteries</tspan></text><text x="260" y="259" text-anchor="end">Pulmonary<tspan x="260" dy="16">veins</tspan></text>
</g>
</svg>
<figcaption><strong>The pulmonary and systemic circulations form one continuous loop.</strong> Follow the arrows from the body to the right heart, through the lungs to the left heart, then through the aorta back to the body. Blue represents blood with a lower oxygen content, and pink represents blood with a higher oxygen content. The diagram arranges the chambers in flow order.</figcaption>
</figure>
<p><a href="#anatomie/2/skripta">Follow blood flow and valve movement in the anatomy lab →</a></p>

<h2>Where to listen to each valve</h2>
<p>For <em>auscultation</em>, choose the site where sound from the relevant valve is best transmitted through the chest. The aortic valve, for example, lies deeper and closer to the centre of the chest, while its auscultation site is at the <strong>second right intercostal space by the sternum</strong>. Listen to the pulmonary valve at the same level <strong>on the left sternal border</strong>. For the tricuspid valve, listen at the <strong>lower left sternal border</strong>, typically in the fourth or fifth intercostal space. The mitral area is <strong>over the apex, in the fifth left intercostal space at the midclavicular line</strong>.</p>
<figure>
<svg viewBox="0 0 330 187" role="img" aria-label="Front view of the chest. The aortic area is in the patient's second right intercostal space and the pulmonary area is opposite it on the left. The tricuspid area lies lower on the left sternal border, and the mitral area lies farther out in the fifth left intercostal space.">
<path d="M154 40Q120 28 90 40L78 56M176 40Q210 28 240 40L252 56" fill="none" stroke="var(--muted)" stroke-width="2"/>
<path d="M156 49H174V129L165 139L156 129Z" fill="var(--line)" stroke="var(--muted)"/>
<path d="M94 60Q119 64 156 68M174 68Q211 64 236 60M94 80Q119 84 156 88M174 88Q211 84 236 80M94 100Q119 104 156 108M174 108Q211 104 236 100M94 120Q119 124 156 128M174 128Q211 124 236 120M94 140Q119 144 156 148M174 148Q211 144 236 140M228 51V159" fill="none" stroke="var(--muted)" stroke-opacity=".65"/>
<g fill="var(--accent)">
<circle cx="144" cy="76" r="4"/><circle cx="187" cy="76" r="4"/><circle cx="186" cy="118" r="4"/><circle cx="228" cy="133" r="4"/>
</g>
<path d="M90 73H119L140 76M191 76L209 72H239M190 118H255M228 137V165" fill="none" stroke="var(--accent)"/>
<g fill="currentColor">
<text x="67" y="23">Right side</text><text x="188" y="23">Left side</text>
<text x="13" y="77">Aortic</text><text x="243" y="76">Pulmonary</text>
<text x="258" y="122">Tricuspid</text><text x="228" y="181" text-anchor="middle">Mitral</text>
</g></svg>
<figcaption>Right and left refer to the patient. The two sites in the second intercostal space are symmetrical about the sternum. Farther down, the tricuspid area stays near the sternum, while the mitral area shifts left towards the apex. The vertical line marks the midclavicular line.</figcaption>
</figure>

<h2>What valve replacement addresses</h2>
<p>With <strong>stenosis</strong>, the valve opens incompletely and blood must pass through a narrowed opening. In aortic stenosis, for example, the left ventricle must generate more pressure to maintain the same flow. With <strong>regurgitation</strong>, some blood flows back through a leaking valve. Mitral regurgitation occurs during systole when left ventricular pressure exceeds left atrial pressure. When replacement is needed, the new valve should restore adequate forward flow and close reliably.</p>
<p><strong>Mechanical valves</strong> are durable, and their moving parts respond to pressure much like natural leaflets. In the historical ball-in-cage design, blood pushes the ball into the cage and flows around it. A tilting-disc valve opens a single disc during outflow. A bileaflet valve opens two semicircular plates to create three flow openings. Thrombi can form on the artificial surfaces and in regions of disturbed flow. Mechanical replacement therefore requires long-term, usually lifelong, anticoagulation with a vitamin K antagonist.</p>
<p><strong>Bioprosthetic valves</strong> may use a treated porcine valve or leaflets made from bovine pericardium. The bioprosthesis itself usually requires no lifelong anticoagulation, but its tissue wears over time and may calcify. The lecture gives a rough lifespan of 10–15 years. Durability depends on the prosthesis and the patient's age. Researchers in tissue engineering are exploring ways to manufacture a scaffold, for example by 3D printing, that cells can populate to form living tissue capable of remodelling.</p>

<section><h2>Oral exam outline · 7 minutes</h2>
<ol>
<li><strong>1½ min · Anatomy.</strong> Name the four valves and the two groups. Explain the role of the chordae and the pocket shape of the outflow cusps.</li>
<li><strong>2 min · Cycle.</strong> Use the pressure differences to work out when each valve opens. Cover filling, the two isovolumetric phases, ejection and both sounds.</li>
<li><strong>1 min · Flow.</strong> Trace blood from the venae cavae through the lungs to the aorta and name the valves along the route.</li>
<li><strong>1 min · Auscultation.</strong> Identify all four sites and explain why they differ from the anatomical positions of the valves.</li>
<li><strong>1½ min · Replacements.</strong> Distinguish stenosis from regurgitation. Compare prostheses in terms of mechanics, thrombosis and durability. Mention tissue engineering.</li>
</ol></section>
<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 1, question 2. Heart anatomy, slide 12 (auscultation), 22–25 (valves and cycle), 26–30 (replacements), 31 and 40–41 (flow).<br>
<strong>Further reading</strong> · <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle">OpenStax, § 19.3 – Cardiac cycle</a>,
<a href="https://www.ncbi.nlm.nih.gov/books/NBK596723/">Open RN, ch. 9 – Auscultation sites</a>,
<a href="https://academic.oup.com/eurheartj/article/46/44/4635/8234488">ESC/EACTS (2025) – Valve replacement</a>,
<a href="https://pubmed.ncbi.nlm.nih.gov/38238246/">3D printing of heart valves – Review</a>.</p>`
};
