const silhouette = `
<path d="M167 47C158 41 156 32 156 22C156 8 166 1 180 1C194 1 204 8 204 22C204 32 202 41 193 47
L195 58Q202 62 220 65Q236 69 243 83C252 98 250 115 253 127L263 151L266 169Q266 178 261 181L256 174L254 184Q250 188 247 182L244 173L242 158L232 135Q224 118 226 106
L216 130Q211 148 219 169Q225 192 219 217L213 248L213 285L219 296Q221 303 212 304H197Q192 304 193 296L194 280L188 248L184 216L180 191
L176 216L172 248L166 280L167 296Q168 304 163 304H148Q139 303 141 296L147 285L147 248L141 217Q135 192 141 169Q149 148 144 130L134 106
Q136 118 128 135L118 158L116 173L113 182Q110 188 106 184L104 174L99 181Q94 178 94 169L97 151L107 127C110 115 108 98 117 83Q124 69 140 65Q158 62 165 58Z"
fill="var(--chart-blue-band)" stroke="var(--muted)" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M168 47Q180 56 192 47M160 66Q175 71 180 68Q185 71 200 66M180 69V102M137 83Q145 74 157 76M223 83Q215 74 203 76
M152 116Q164 123 172 120M208 116Q196 123 188 120M146 167Q153 177 171 181L180 191L189 181Q207 177 214 167
M153 224Q159 219 165 224M195 224Q201 219 207 224" fill="none" stroke="var(--muted)" stroke-width="1.2" stroke-linecap="round" opacity=".53"/>
`;

const anteriorHeart = `<path d="M180 110Q181 98 194 98Q203 99 205 106L200 112
C212 116 216 135 207 146C198 144 185 139 177 129Q168 119 173 112Q176 108 180 110Z" fill="var(--accent-surface)" stroke="var(--accent)" stroke-width="1.6"/>
<path d="M173 113L169 101M193 111Q190 106 193 103M198 115Q202 127 200 137" fill="none" stroke="var(--accent)" stroke-width="1.4" stroke-linecap="round"/>`;

const dot = (x, y, color, hidden = false) => `<circle cx="${x}" cy="${y}" r="5.6" fill="${hidden ? "var(--card)" : color}" stroke="${hidden ? color : "currentColor"}" stroke-width="${hidden ? 2 : 1.5}"${hidden ? ' stroke-dasharray="2 2"' : ""}/>`;
const arrow = (id, color) => `<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8Z" fill="${color}"/></marker>`;

const renderEinthovenFigure = tr => `
<figure id="einthoven-postava">
<svg viewBox="0 0 360 412" role="img" aria-label="${tr("Přední pohled na pacienta. R na pravém zápěstí je vlevo, L na levém je vpravo, F leží u levého kotníku a N u pravého. Tři tečkované spojnice převádějí R, L, F do vrcholů modelu kolem srdce. Svod I jde z R do L, II z R do F, III z L do F.", "Front view of the patient. R at the right wrist appears on the left, and L at the left wrist on the right. F is near the left ankle and N near the right. Three dotted lines map R, L and F to the vertices of the triangle around the heart. Lead I runs from R to L, II from R to F and III from L to F.")}">
<defs>${arrow("ein-arrow", "var(--accent)")}</defs>
<g fill="currentColor" text-anchor="middle" font-size="15"><text x="89" y="21">${tr("Pravá strana", "Right side")}</text><text x="271" y="21">${tr("Levá strana", "Left side")}</text></g>
<g transform="translate(0 28)">
${silhouette}
${anteriorHeart}
<path d="M196 120l39 13h37" fill="none" stroke="var(--muted)"/>
<text x="277" y="138" fill="currentColor" font-size="14">${tr("srdce", "heart")}</text>
<g fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="3 4">
<path d="M106 159L112 84M254 159L248 84M203 279L180 202"/>
</g>
<path d="M112 84H248L180 202Z" fill="var(--chart-accent-band)" stroke="var(--accent)" stroke-width="1" opacity=".87"/>
<g fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#ein-arrow)">
<path d="M123 84H237"/><path d="M118 94L174 192"/><path d="M242 94L186 192"/>
</g>
<g fill="var(--card)" stroke="var(--accent)" stroke-width="1.5">
<circle cx="112" cy="84" r="10"/><circle cx="248" cy="84" r="10"/><circle cx="180" cy="202" r="10"/>
</g>
<g fill="currentColor" text-anchor="middle" font-size="13">
<text x="112" y="88.5">R</text><text x="248" y="88.5">L</text><text x="180" y="206.5">F</text>
<text x="180" y="77">I</text><text x="130" y="133">II</text><text x="231" y="154">III</text>
</g>
<g fill="none" stroke="var(--muted)" stroke-width="1.2">
<path d="M58 159h42m160 0h42M99 279h47m63 0h38"/>
</g>
${dot(106,159,"#d95055")}${dot(254,159,"#edcb4b")}${dot(203,279,"#36aa76")}${dot(152,279,"#1b1a1e")}
<g fill="currentColor" font-size="15" font-weight="750">
<text x="53" y="164" text-anchor="end">R / RA</text><text x="307" y="164">L / LA</text>
<text x="94" y="284" text-anchor="end">N / RL</text><text x="252" y="284">F / LL</text>
</g>
</g>
<rect x="14" y="345" width="332" height="62" rx="8" fill="var(--accent-surface)"/>
<g text-anchor="middle" fill="currentColor" font-size="15" font-weight="700">
<text x="70" y="369">R− → L+</text><text x="180" y="369">R− → F+</text><text x="290" y="369">L− → F+</text>
<text x="70" y="391">I = L − R</text><text x="180" y="391">II = F − R</text><text x="290" y="391">III = F − L</text>
</g>
</svg>
<figcaption><strong>${tr("Elektrody a osy svodů.", "Electrodes and lead axes.")}</strong>${tr(" Barevné body označují místa kontaktu na končetinách podle IEC (R červená, L žlutá, F zelená, N černá). Tečkované spojnice přiřazují měřicí elektrody k vrcholům rovnostranného modelu kolem srdce. Šipka vede od záporného pólu ke kladnému. N/RL leží mimo trojúhelník a v běžném zapojení pomáhá omezovat souhlasné rušení, například přes obvod DRL.", " Coloured dots mark the limb contacts according to IEC (R red, L yellow, F green, N black). Dotted lines map the recording electrodes to the vertices of the equilateral model around the heart. Each arrow runs from the negative to the positive pole. N/RL stands outside the triangle. In a typical setup it helps reduce common-mode interference, for example via a driven right leg (DRL) circuit.")}</figcaption>
</figure>`;

const frankColor = "var(--chart-blue)";
const renderFrankElectrodesFigure = tr => `
<figure id="frank-elektrody">
<svg viewBox="0 0 360 616" role="img" aria-label="${tr("Přední pohled s elektrodami I na pravém a A na levém boku, E vpředu uprostřed, C šikmo k levému boku, M vzadu uprostřed, H vzadu na šíji mírně vpravo a F na levém bérci. Příčný řez shora ukazuje polohy I vpravo, A vlevo, E vpředu, M vzadu a C 45 stupňů od E směrem k A.", "Front view with I on the right side, A on the left side, E at the front midline, C towards the left side, M at the back midline, H just right of the midline at the back of the neck, and F on the left lower leg. A transverse view from above shows I on the right, A on the left, E in front, M behind and C at 45 degrees from E towards A.")}">
<g fill="currentColor">
<text x="180" y="21" text-anchor="middle" font-size="17">${tr("Rozmístění elektrod", "Electrode placement")}</text>
<text x="58" y="50" text-anchor="middle" font-size="14">${tr("Pravá strana", "Right side")}</text>
<text x="302" y="50" text-anchor="middle" font-size="14">${tr("Levá strana", "Left side")}</text>
</g>
<g transform="translate(0 40)">
${silhouette}
<path d="M112 118H248" stroke="var(--chart-blue)" stroke-dasharray="4 4"/>
<g fill="none" stroke="var(--muted)" stroke-width="1.25">
<path d="M171 59H110l-15 17H55M140 118H104l-12-11H54M180 118v-20l-16-13h-24M193 118l15 29h34M206 118l16-20h35M220 118h31l13 17h45M202 277h61"/>
</g>
${dot(171,59,frankColor,true)}${dot(140,118,frankColor)}${dot(180,118,frankColor)}
${dot(193,118,frankColor,true)}${dot(206,118,frankColor)}${dot(220,118,frankColor)}${dot(202,277,frankColor)}
<g fill="currentColor" font-size="14">
<text x="49" y="81" text-anchor="end">H</text><text x="49" y="112" text-anchor="end">I</text>
<text x="135" y="90" text-anchor="end">E</text><text x="247" y="153">M</text><text x="262" y="103">C</text>
<text x="314" y="140">A</text><text x="268" y="282">F</text>
</g>
</g>
<path d="M16 365H344" stroke="var(--line)"/>
<g text-anchor="middle" fill="currentColor">
<text x="180" y="390" font-size="17">${tr("Příčný řez hrudníkem shora", "Cross-section viewed from above")}</text>
<text x="180" y="415" font-size="14">${tr("Vpředu", "Anterior")}</text>
<text x="180" y="607" font-size="14">${tr("Vzadu", "Posterior")}</text>
<text x="35" y="530" font-size="14">${tr("Pravá", "Right")}</text><text x="325" y="530" font-size="14">${tr("Levá", "Left")}</text>
</g>
<path d="M180 442C137 439 76 471 76 505C76 545 127 576 180 577C233 576 284 546 284 505C284 471 222 439 180 442Z" fill="var(--chart-blue-band)" stroke="var(--muted)" stroke-width="1.6"/>
<path d="M162 495C149 468 124 471 103 493C91 506 103 537 124 546C143 553 155 533 162 521Z
M224 485C237 477 257 487 266 501C276 521 256 545 231 550C211 553 199 535 212 516Q224 504 224 485Z"
fill="var(--card)" stroke="var(--muted)" stroke-width="1.2" opacity=".76"/>
<path d="M178 473C191 466 212 477 215 493C216 513 191 533 174 522C156 510 158 486 178 473Z" fill="var(--accent-surface)" stroke="var(--accent)" stroke-width="1.6"/>
<ellipse cx="180" cy="557" rx="14" ry="9" fill="var(--card)" stroke="var(--muted)"/>
<path d="M180 442V577M76 505H284M180 505L230 455" stroke="var(--muted)" stroke-width="1.2" stroke-dasharray="4 4"/>
<circle cx="180" cy="505" r="2.5" fill="var(--muted)"/>
<path d="M180 468A37 37 0 0 1 206.16 478.84" fill="none" stroke="var(--chart-blue)" stroke-width="1.8"/>
<text x="202" y="463" fill="var(--chart-blue)" font-size="12">45°</text>
${dot(180,442,frankColor)}${dot(230,455,frankColor)}${dot(284,505,frankColor)}
${dot(76,505,frankColor)}${dot(180,577,frankColor)}
<g fill="currentColor" font-size="15" text-anchor="middle" font-weight="750">
<text x="180" y="434">E</text><text x="243" y="451">C</text><text x="298" y="510">A</text>
<text x="62" y="510">I</text><text x="180" y="594">M</text>
</g>
</svg>
<figcaption><strong>${tr("Pět elektrod v jedné výšce, dvě mimo ni.", "Five electrodes at one level and two outside that plane.")}</strong>${tr(" E a M leží vpředu a vzadu na střední čáře. I je na pravé a A na levé střední podpažní čáře. C leží v příčném řezu 45° od E směrem k levému boku. Prázdné kruhy v předním pohledu vyznačují skryté elektrody M na zádech a H na šíji. F je na levém bérci. Srdce v řezu vyznačuje růžová plocha mezi plícemi.", " E and M lie on the front and back midlines. I lies on the right midaxillary line and A on the left midaxillary line. In cross-section, C lies 45° from E towards the left side. Open circles in the front view mark the hidden electrodes M on the back and H at the back of the neck. F is on the left lower leg. The pink area between the lungs represents the heart.")}</figcaption>
</figure>`;

// All four views use the same cubic curve and the same highlighted instant.
const trajectory = [
  [[0, 0, 0], [8, -9, -15], [27, 8, -13], [54, 41, 22]],
  [[54, 41, 22], [84, 68, 34], [18, 87, 43], [0, 0, 0]],
];
const loop = project => trajectory.map(([start, ...points], index) =>
  `${index === 0 ? "M" + project(start) : ""}C${points.map(project).join(" ")}`).join("");
const instant = trajectory[0][3];

const perspective = ([x, y, z]) => [126 + 1.65 * x + 1.35 * z, 102 + 1.25 * y - 1.25 * z];
const planeViews = tr => [
  { title: tr("Frontální", "Frontal"), axes: ["X", "Y"], coordinates: [0, 1], x: 0, y: 0 },
  { title: tr("Horizontální", "Horizontal"), axes: ["X", "Z"], coordinates: [0, 2], x: 120, y: 0 },
  { title: tr("Sagitální", "Sagittal"), axes: ["Z", "Y"], coordinates: [2, 1], x: 240, y: 0 },
].map(({ title, axes, coordinates: [a, b], x, y }) => {
  const project = p => [36 + 0.72 * p[a], 57 + 0.72 * p[b]];
  const [u, v] = project(instant);
  return `<g transform="translate(${x} ${y})">
  <text x="60" y="22" text-anchor="middle" fill="currentColor" font-size="14">${title}</text>
  <g stroke="var(--muted)" marker-end="url(#frank-axis)">
  <path d="M12 57H96"/><path d="M36 32V120"/>
  </g>
  <g fill="currentColor" font-size="13"><text x="99" y="61">+${axes[0]}</text><text x="23" y="137">+${axes[1]}</text></g>
  <path d="${loop(project)}" fill="none" stroke="var(--accent)" stroke-width="2.1"/>
  <path d="M36 ${v}H${u}V57" fill="none" stroke="var(--chart-blue)" stroke-dasharray="3 3"/>
  <circle cx="36" cy="57" r="2.6" fill="currentColor"/><circle cx="${u}" cy="${v}" r="3.3" fill="var(--chart-blue)"/>
  </g>`;
}).join("");

const renderFrankVectorFigure = tr => `
<figure id="frank-vektor">
<svg viewBox="0 0 360 392" role="img" aria-label="${tr("Prostorová smyčka se třemi osami. Kladné X míří k levé straně pacienta, kladné Y k nohám a kladné Z k zádům. Tentýž okamžik je vyznačen v prostoru a ve frontální projekci X Y, horizontální X Z a sagitální Z Y.", "A spatial loop with three axes. Positive X points towards the patient's left, positive Y towards the feet and positive Z towards the back. The same instant is marked in space and in the frontal X Y, horizontal X Z and sagittal Z Y projections.")}">
<defs>${arrow("frank-axis", "var(--muted)")}${arrow("frank-vector", frankColor)}</defs>
<text x="180" y="22" text-anchor="middle" font-size="17" fill="currentColor">${tr("Prostorová smyčka QRS", "Spatial QRS loop")}</text>
<g stroke="var(--muted)" marker-end="url(#frank-axis)">
<path d="M59 102H299"/><path d="M126 53V216"/><path d="M78 146L205 29"/>
</g>
<g fill="currentColor" font-size="14"><text x="304" y="107">+X</text><text x="114" y="233">+Y</text><text x="209" y="43">+Z</text></g>
<path d="M126 102L${perspective([54,0,0])}L${perspective([54,0,22])}L${perspective(instant)}L${perspective([0,41,22])}L${perspective([0,41,0])}ZM${perspective([0,0,22])}L${perspective([54,0,22])}M${perspective([0,0,22])}L${perspective([0,41,22])}"
fill="none" stroke="var(--chart-blue)" stroke-dasharray="4 4" opacity=".8"/>
<path d="${loop(perspective)}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
<path d="M126 102L${perspective(instant)}" fill="none" stroke="var(--chart-blue)" stroke-width="2.5" marker-end="url(#frank-vector)"/>
<circle cx="126" cy="102" r="3" fill="currentColor"/>
<circle cx="${perspective(instant)[0]}" cy="${perspective(instant)[1]}" r="4" fill="var(--chart-blue)"/>
<path d="M21 242H339" stroke="var(--line)"/>
<g transform="translate(0 245)">${planeViews(tr)}</g>
</svg>
<figcaption><strong>${tr("Týž okamžik ze tří směrů.", "The same instant viewed from three directions.")}</strong>${tr(" Modrá šipka je okamžitý prostorový vektor. Přerušované čáry pomáhají odečíst jeho složky a modrý bod označuje tentýž okamžik ve všech třech projekcích. Ve frontálním panelu vidíme X a Y, v horizontálním X a Z a v sagitálním Z a Y. Smyčka je výukový model bez napěťové kalibrace.", " The blue arrow is the instantaneous spatial vector. Dashed lines help identify its components, and the blue point marks the same instant in all three projections. The frontal panel shows X and Y, the horizontal panel X and Z, and the sagittal panel Z and Y. The loop is a teaching model without voltage calibration.")}</figcaption>
</figure>`;

const cs = (czech, english) => czech;
const en = (czech, english) => english;
export const einthovenFigure = renderEinthovenFigure(cs);
export const einthovenFigureEn = renderEinthovenFigure(en);
export const frankElectrodesFigure = renderFrankElectrodesFigure(cs);
export const frankElectrodesFigureEn = renderFrankElectrodesFigure(en);
export const frankVectorFigure = renderFrankVectorFigure(cs);
export const frankVectorFigureEn = renderFrankVectorFigure(en);
