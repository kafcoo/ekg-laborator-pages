const beats = [
  { p: 0.2, qrs: 0.36 },
  { p: 1.0, qrs: 1.24 },
  { p: 1.8, qrs: null },
  { p: 2.6, qrs: 2.76 },
];
const x = seconds => 63 + 87.1875 * seconds;

export default {
  title: "ECG recording and arrhythmias",
  body: `
<details><summary>Full exam question</summary>
<p lang="en">Measurement of ECG and arrhythmology. Extrasystoles and blockages (principle of origin - yes, manifestations on ECG - yes, "recognition" in the sense of determining a specific blockage from an ECG recording - no). Laddergram (the principle of its construction and the meaning of its use).</p></details>

<h2>Which site initiated the beat, and where did it conduct?</h2>
<p>In normal <strong>sinus rhythm</strong>, the sinoatrial (SA) node initiates the impulse. Depolarisation spreads through the atria and produces the P wave. Conduction normally slows at the atrioventricular (AV) node. The bundle of His, bundle branches and Purkinje fibres then distribute the impulse through the ventricles, producing the QRS. The PR interval, also called the PQ interval, runs from the beginning of P to the beginning of QRS, even when there is no visible Q wave. It spans the time between the onset of atrial activation and the onset of ventricular activation. The <a href="#skripta/4">chapter on the conduction system</a> reviews the normal route.</p>
<p>To assess a rhythm, look at spacing between P waves, spacing between QRS complexes and the relationship between the two. Is a P wave earlier than expected? Does a QRS follow it, and if so, after what delay? Has QRS morphology changed as well? These clues suggest whether the origin, timing or conduction of the impulse has changed. Check electrode contact and inspect another lead if needed. Motion artefact can obscure a P wave or produce a sharp deflection resembling a QRS.</p>

<h2>A premature beat interrupts the expected timing</h2>
<p>A <strong>premature beat</strong>, or extrasystole, occurs when a region of the heart activates before the next regular impulse would reach it. With enhanced automaticity, an ectopic focus reaches threshold by itself before the expected beat. With triggered activity, an additional depolarisation during or after the preceding action potential may reach threshold and initiate another impulse. With <em>re-entry</em>, a previous wave returns through a circuit to tissue that has recovered from its refractory period and activates it again. Timing is decisive. An escape beat occurs after a delay when the expected impulse is absent or fails to conduct.</p>
<p>A <strong>premature atrial complex</strong> (PAC) arises in the atrium outside the sinus node. The atria activate in a different direction, producing an early P wave that often has a different shape. It can merge with the previous T wave. If the impulse conducts along the normal route, the QRS is usually narrow. If AV conduction is still refractory, the early P wave may have no following QRS. If only one bundle branch is refractory, a wide QRS can occur despite the atrial origin. Relating the early P wave to what follows explains all three possibilities.</p>
<p>A <strong>premature junctional beat</strong> arises near the AV junction. The impulse can travel down to the ventricles and back up to the atria. A retrograde P wave is often negative in the inferior leads and can occur before, within or after the QRS depending on the relative conduction speeds. Atrial and junctional premature beats are supraventricular because they originate above the ventricles.</p>
<p>A <strong>premature ventricular complex</strong> (PVC) starts within a ventricle. Activation often travels more slowly from its focus through working myocardium, so the QRS is early, wide and differently shaped. No preceding P wave triggers it. A sinus P wave can still occur independently and may be hidden in the deflection. The direction of subsequent repolarisation can also change. The lecture distinguishes, for example, single premature beats, couplets and bigeminy, in which regular and premature beats alternate.</p>

<h2>Why a premature beat can be followed by a longer pause</h2>
<p>Suppose regular R peaks are expected at 0 s, 0.8 s and 1.6 s. A PVC occurs at 0.5 s. If the sinus node keeps its rhythm and the impulse for the beat near 0.8 s encounters a still-refractory conduction system or ventricles, the next conducted sinus beat arrives near 1.6 s. Two original beat periods elapse between the normal QRS before the PVC and the normal QRS after it. This is a <strong>full compensatory pause</strong>. The short interval in this example is 0.5 s and the long one is 1.1 s.</p>
<figure>
<svg viewBox="0 0 360 197" role="img" aria-label="Premature ventricular complex with a full compensatory pause. Normal QRS peaks occur at 0 and 1.6 seconds. A wide premature complex occurs at 0.5 seconds and the regular QRS expected at 0.8 seconds is absent.">
<g fill="none" stroke="var(--muted)">
<path d="M24 70H338M31 111H295M31 104V119M113.5 104V119M295 104V119"/>
<path d="M163 49V97" stroke-dasharray="3 4"/>
</g>
<g fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round">
<path d="M24 70l3 3 4-28 3 35 5-10h8q10-14 20 0M271 70q5-10 10 0h8l2 3 4-28 3 35 5-10h8q10-14 20 0"/>
<path d="M101 70Q106 62 113.5 41Q119 42 122 68Q127 86 136 74q8 6 14-4"/>
</g>
<g fill="currentColor" font-size="14">
<text x="113.5" y="27" text-anchor="middle">PVC</text><text x="173" y="47">Expected QRS</text>
<text x="72" y="133" text-anchor="middle">0.5 s</text><text x="204" y="133" text-anchor="middle">1.1 s</text>
<text x="31" y="166" text-anchor="middle">0</text><text x="113.5" y="166" text-anchor="middle">0.5</text>
<text x="163" y="166" text-anchor="middle">0.8</text><text x="295" y="166" text-anchor="middle">1.6</text><text x="340" y="188" text-anchor="end">Time (s)</text>
</g>
<path d="M31 147H338m-307-4v8m82.5-8v8m49.5-8v8m132-8v8" fill="none" stroke="var(--muted)"/>
</svg>
<figcaption><strong>Model example of a full compensatory pause.</strong> The wide PVC is early. The sinus QRS expected at 0.8 s is absent. The next normal QRS is at 1.6 s, so the two intervals together span two original periods. The example uses an illustrative voltage scale to show the timing of ventricular complexes.</figcaption>
</figure>
<p>An atrial or junctional impulse often reaches the sinus node and resets its next discharge, so the two intervals add up to less than two periods. This is an incomplete compensatory pause. A ventricular impulse can also conduct retrogradely and reset the sinus rhythm under some conditions. A PVC can also fit between two conducted sinus beats without a missing QRS. This is an interpolated PVC.</p>

<h2>Conduction block changes how impulses cross between levels</h2>
<p>A <strong>conduction block</strong> slows or prevents conduction, for example because of refractoriness, altered conduction tissue function or tissue injury. In <strong>sinoatrial block</strong>, the SA node generates an impulse, but conduction out to the atria is delayed or sometimes fails. In first-degree block, the surface ECG cannot reveal the SA exit time because the node's discharge is usually invisible. When conduction fails in second-degree block, the expected P wave is absent, usually along with its QRS. In second-degree block the delay from generation to exit can vary before the blocked impulse (type I) or remain roughly constant for conducted impulses (type II). In type I, the spacing between P waves changes before the pause. With complete exit block, sinus impulses do not activate the atria, and an escape rhythm may take over. Impaired conduction within the atria can lengthen the P wave or alter its shape.</p>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">AV block</th><th scope="col">Mechanism and ECG appearance</th></tr></thead>
<tbody>
<tr><th scope="row">First degree</th><td>Every atrial impulse reaches the ventricles, with a delay. Each P is followed by a QRS, but the PR interval is prolonged, above 200 ms in adults.</td></tr>
<tr><th scope="row">Second degree, Mobitz I</th><td>In a typical Wenckebach sequence, conduction takes progressively longer until one impulse fails to conduct. Progressively longer PR intervals precede a P without a QRS, and the next conducted PR interval is shorter again.</td></tr>
<tr><th scope="row">Second degree, Mobitz II</th><td>An impulse fails to conduct without preceding progressive prolongation. With a regular atrial rhythm, the PR intervals of conducted beats before and after the dropped beat are equal. The block is usually in the His–Purkinje system. With 2&nbsp;:&nbsp;1 conduction, conducted and blocked P waves alternate. There is only one PR interval in each cycle, so the pattern alone cannot establish the Mobitz type.</td></tr>
<tr><th scope="row">Third degree</th><td>No atrial impulses reach the ventricles. A slower escape focus sustains ventricular activity. P waves and QRS complexes have independent rhythms and the interval between them varies.</td></tr>
</tbody>
</table>
</div>
<p>In <strong>bundle branch block</strong>, the impulse reaches the ventricles, but one ventricle activates late via a detour through myocardium. Complete bundle branch block widens the QRS and changes its shape. A <em>fascicular block</em> in a branch of the left bundle alters the left ventricular activation sequence and can shift the electrical axis. The lecture also covers pre-excitation. An accessory pathway allows early activation of part of the ventricle, as in Wolff–Parkinson–White (WPW) pre-excitation, which produces a short PR interval and a slurred QRS onset, the delta wave.</p>

<h2>A ladder diagram connects P waves, conduction and QRS</h2>
<p>Draw a <strong>ladder diagram</strong> (laddergram) below the ECG on the same horizontal time axis. The three levels represent the atria, the AV conduction region and the ventricles. Project the start of P down to the atrial row and the start of QRS down to the ventricular row. A slanted line shows the inferred pathway. The farther right a line travels between rows, the longer the conduction time. A cross marks a blocked impulse before it reaches its target row. For retrograde conduction, the line rises from below while time continues to run to the right.</p>
<figure>
<svg viewBox="0 0 360 253" role="img" aria-label="Teaching ECG and laddergram of a Wenckebach sequence. The first impulse conducts in 160 milliseconds and the second in 240 milliseconds. The third P wave is blocked and the fourth conducts in 160 milliseconds again.">
<path d="M63 43H342M63 105H342M63 139H342M63 173H342M63 200H342" stroke="var(--line)" fill="none"/>
<g fill="currentColor" font-size="15"><text x="5" y="46">ECG</text><text x="5" y="107">Atria</text><text x="5" y="141">AV</text><text x="5" y="175">Ventricles</text><text x="342" y="241" text-anchor="end">Time (s)</text></g>
${[0, 0.8, 1.6, 2.4, 3.2].map(t => `<path d="M${x(t)} 196v8" stroke="var(--muted)"/><text x="${x(t)}" y="218" fill="currentColor" text-anchor="middle">${t}</text>`).join("")}
${beats.map(({ p, qrs }) => {
  const px = x(p);
  const end = qrs === null ? px + 13 : x(qrs);
  return `<path d="M${px} 43V105${qrs === null ? "" : `M${end} 43V173`}" fill="none" stroke="var(--muted)" stroke-dasharray="2 4" opacity=".65"/>
<path d="M${px} 43q4 -11 8 0" fill="none" stroke="var(--accent)" stroke-width="2"/>
<path d="M${px} 105L${end} ${qrs === null ? 139 : 173}" fill="none" stroke="var(--chart-blue)" stroke-width="2.5"/>
<circle cx="${px}" cy="105" r="3" fill="var(--chart-blue)"/>
${qrs === null ? `<path d="M${end - 4} 135l8 8m-8 0l8 -8" stroke="currentColor" stroke-width="2"/>` :
`<path d="M${end} 43l2 4 3 -27 4 34 3 -11h4q7 -16 16 0" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>
<circle cx="${end}" cy="173" r="3" fill="var(--chart-blue)"/>`}`;
}).join("")}
</svg>
<figcaption>Teaching diagram of a Wenckebach sequence. ECG amplitudes are schematic. The first conduction time is 160 ms, the second is 240 ms, the third P wave stops at the AV level without a QRS, and the fourth conducts in 160 ms again. Vertical guides align the same instants in both parts of the figure.</figcaption>
</figure>
<p>The diagram represents a mechanism that could explain the observed timing. Internal conduction cannot be seen directly on a surface ECG. In the figure, for example, the third P wave arrives on time yet fails to activate the ventricles. With a blocked PAC, the P wave would arrive early. The <a href="#atlas/13/skripta">rhythm atlas</a> shows ECG traces and diagrams for different mechanisms.</p>

<section><h2>Oral exam outline · 7 minutes</h2><ol>
<li><strong>1 min · Normal rhythm.</strong> Describe how P arises, what the PR delay represents and how the ventricles activate. State what you look for when assessing rhythm.</li>
<li><strong>2 min · Premature beats.</strong> Explain the mechanisms and compare atrial, junctional and ventricular origins. Use the timing example to derive the full compensatory pause.</li>
<li><strong>2½ min · Conduction blocks.</strong> Explain the AV block degrees and the two types of second-degree block. Compare what happens to P or QRS in SA and bundle branch block.</li>
<li><strong>1½ min · Laddergram.</strong> Draw the three levels, align P and QRS with their respective times and show delayed, blocked and retrograde conduction.</li>
</ol></section>
<p class="references"><strong>Sources</strong> · MPA-DVK – Exam Topics, p. 2, question 13. Arytmologie (Arrhythmias), slides 2–32 (rhythm and premature beats), 33–61 (SA and AV blocks), 62–80 (bundle branches and fascicles), 81–84 (pre-excitation).<br>
<strong>Further reading</strong> · <a href="https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block">MSD Manual – AV block</a>, <a href="https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/ventricular-premature-beats-vpb">premature ventricular beats</a>. <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2017.10.054">AHA/ACC/HRS – Mechanisms of ventricular arrhythmias</a>. The laddergram is an original teaching illustration.</p>`
};
