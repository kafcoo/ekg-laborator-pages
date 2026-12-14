const beats = [
  { p: 0.2, qrs: 0.36 },
  { p: 1.0, qrs: 1.24 },
  { p: 1.8, qrs: null },
  { p: 2.6, qrs: 2.76 },
];
const x = seconds => 63 + 87.1875 * seconds;

export default {
  title: "Měření EKG a arytmologie",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">Measurement of ECG and arrhythmology. Extrasystoles and blockages (principle of origin - yes, manifestations on ECG - yes, "recognition" in the sense of determining a specific blockage from an ECG recording - no). Laddergram (the principle of its construction and the meaning of its use).</p></details>

<h2>Začni tím, kdo stah spustil a kam vzruch došel</h2>
<p>Při normálním <strong>sinusovém rytmu</strong> (<i>sinus rhythm</i>) vyšle sinoatriální uzel (SA) vzruch. Depolarizace se šíří síněmi a vytvoří vlnu P. V atrioventrikulárním uzlu (AV) se vedení fyziologicky zpomalí. Hisův svazek, Tawarova raménka a Purkyňova vlákna pak rozvedou vzruch po komorách, což se projeví jako QRS. Interval PQ, často značený PR, měříme od začátku P do začátku QRS, i když komplex nemá zřetelnou vlnu Q. Zahrnuje dobu od začátku aktivace síní do začátku aktivace komor. K normální cestě vzruchu se vrací <a href="#skripta/4">kapitola o převodním systému</a>.</p>
<p>Při hodnocení rytmu sledujeme časové odstupy mezi vlnami P, mezi QRS a vztah mezi oběma řadami. Je P dříve, než měla být? Následuje po ní QRS, a pokud ano, s jakým zpožděním? Změnil se i tvar QRS? Z těchto pozorování můžeme odvodit, zda se změnilo místo nebo načasování vzniku vzruchu, případně jeho vedení. Před hodnocením pomůže zkontrolovat kontakt elektrod a podle potřeby jiný svod. Pohybový artefakt může zakrýt vlnu P nebo vytvořit ostrou výchylku připomínající QRS.</p>

<h2>Extrasystola naruší očekávaný čas stahu</h2>
<p><strong>Extrasystola</strong> (<i>premature beat</i>) vzniká, když se určitá oblast srdce aktivuje dřív, než k ní má dorazit další pravidelný vzruch. Při zvýšené automacii ektopické ložisko samo dosáhne prahu dřív než při očekávaném stahu. Při spouštěné aktivitě vznikne v průběhu nebo po skončení předchozího akčního potenciálu dodatečná depolarizace, která může dosáhnout prahu a vyvolat nový vzruch. Při návratu vzruchu po okruhu (<i>re-entry</i>) se dřívější vlna vrátí do tkáně, která už se zotavila z refrakterní doby, a znovu ji aktivuje. Rozhodující je načasování. Únikový stah přijde až po prodlevě, když očekávaný vzruch chybí nebo se nepřevede.</p>
<p><strong>Síňová extrasystola</strong> (<i>premature atrial complex</i>, PAC) vychází ze síně mimo sinusový uzel. Síně se aktivují v jiném směru, a tak je P předčasná a často má jiný tvar. Někdy splyne s předcházející vlnou T. Jestliže se vzruch převede obvyklou cestou, QRS bývá úzký. Pokud je AV převod ještě refrakterní, po předčasné P může QRS chybět. Když je refrakterní jen jedno raménko, může vzniknout široký QRS i při síňovém původu. Spojení předčasné P s následným dějem pomáhá vysvětlit všechny tři možnosti.</p>
<p><strong>Junkční extrasystola</strong> vychází z oblasti AV junkce. Vzruch může současně postupovat dolů ke komorám a zpětně nahoru do síní. Retrográdní P pak bývá v dolních svodech záporná a podle rychlosti obou cest může ležet před QRS, uvnitř něj nebo za ním. Síňové a junkční extrasystoly patří mezi supraventrikulární, protože vznikají nad komorami.</p>
<p><strong>Komorová extrasystola</strong> (<i>premature ventricular complex</i>, PVC) začíná přímo v komoře. Aktivace se z ložiska často šíří pomaleji pracovním myokardem, proto je QRS časný, široký a jiného tvaru. Nemá před sebou P, která by ho vyvolala. Sinusová P přesto může proběhnout nezávisle a někdy se ve výchylce ztratí. Může se změnit i směr následné repolarizace. Přednáška rozlišuje například jednotlivé extrasystoly, dvojice a bigeminii, kdy se obvyklý a předčasný stah pravidelně střídají.</p>

<h2>Proč po předčasném stahu někdy nastane delší pauza</h2>
<p>Představ si pravidelná R v čase 0 s, 0,8 s a 1,6 s. Komorová extrasystola přijde v 0,5 s. Jestliže sinusový uzel pokračuje podle svého původního rytmu a vzruch určený pro stah kolem 0,8 s narazí na dosud refrakterní převodní systém nebo komory, další převedený sinusový stah přijde kolem 1,6 s. Od normálního QRS před extrasystolou k normálnímu QRS po ní uplynou dvě původní periody. Tomu se říká <strong>úplná kompenzační pauza</strong> (<i>full compensatory pause</i>). V našem příkladu je krátký odstup 0,5 s a dlouhý odstup 1,1 s.</p>
<figure>
<svg viewBox="0 0 360 197" role="img" aria-label="Příklad komorové extrasystoly s úplnou kompenzační pauzou. QRS normálních stahů mají vrcholy v 0 a 1,6 sekundy. Široká extrasystola je v 0,5 sekundy a očekávaný pravidelný QRS v 0,8 sekundy chybí.">
<g fill="none" stroke="var(--muted)">
<path d="M24 70H338M31 111H295M31 104V119M113.5 104V119M295 104V119"/>
<path d="M163 49V97" stroke-dasharray="3 4"/>
</g>
<g fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round">
<path d="M24 70l3 3 4-28 3 35 5-10h8q10-14 20 0M271 70q5-10 10 0h8l2 3 4-28 3 35 5-10h8q10-14 20 0"/>
<path d="M101 70Q106 62 113.5 41Q119 42 122 68Q127 86 136 74q8 6 14-4"/>
</g>
<g fill="currentColor" font-size="14">
<text x="113.5" y="27" text-anchor="middle">PVC</text><text x="173" y="47">Očekávaný QRS</text>
<text x="72" y="133" text-anchor="middle">0,5 s</text><text x="204" y="133" text-anchor="middle">1,1 s</text>
<text x="31" y="166" text-anchor="middle">0</text><text x="113.5" y="166" text-anchor="middle">0,5</text>
<text x="163" y="166" text-anchor="middle">0,8</text><text x="295" y="166" text-anchor="middle">1,6</text><text x="340" y="188" text-anchor="end">čas (s)</text>
</g>
<path d="M31 147H338m-307-4v8m82.5-8v8m49.5-8v8m132-8v8" fill="none" stroke="var(--muted)"/>
</svg>
<figcaption><strong>Úplná kompenzační pauza v modelovém příkladu.</strong> Široký komplex PVC je předčasný. V očekávaném čase 0,8 s chybí sinusový QRS. Další normální QRS je v čase 1,6 s, takže oba odstupy dohromady dají dvě původní periody. Ukázka sleduje časování komorových komplexů v ilustračním napěťovém měřítku.</figcaption>
</figure>
<p>Síňový nebo junkční vzruch často dosáhne sinusového uzlu a posune jeho další výboj, takže součet obou odstupů bývá kratší než dvě periody. Taková pauza je neúplně kompenzační. I komorový vzruch může za určitých okolností projít zpětně a sinusový rytmus přenastavit. Komorová extrasystola může také zapadnout mezi dva převedené sinusové stahy bez vynechání dalšího QRS. Pak mluvíme o interpolované extrasystole.</p>

<h2>Blokáda změní vedení mezi jednotlivými úrovněmi</h2>
<p><strong>Převodní blokáda</strong> (<i>conduction block</i>) znamená zpomalení nebo selhání vedení, například vlivem refrakternosti, změněné funkce převodní tkáně nebo jejího poškození. Při <strong>sinoatriální blokádě</strong> vznikne vzruch v SA uzlu, ale jeho výstup do síní je zpomalený nebo někdy selže. Povrchové EKG při prvním stupni dobu výstupu ze SA uzlu nezměří, protože výboj uzlu obvykle nevidíme. Při výpadku vedení ve druhém stupni chybí očekávaná P a s ní obvykle i navazující QRS. U druhého stupně může být prodleva mezi vznikem vzruchu a výstupem před výpadkem proměnlivá (typ I), nebo při převedených vzruších přibližně stálá (typ II). V prvním případě se mění i rozestupy P před pauzou. Při úplné výstupní blokádě sinusové vzruchy síně neaktivují a může nastoupit únikový rytmus. Porucha šíření uvnitř síní se může projevit prodloužením nebo změnou tvaru P.</p>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">AV blokáda</th><th scope="col">Mechanismus a jeho projev v EKG</th></tr></thead>
<tbody>
<tr><th scope="row">I. stupeň</th><td>Každý síňový vzruch dosáhne komor se zpožděním. Ke každé P patří QRS, jen PQ je prodloužený, u dospělých nad 200 ms.</td></tr>
<tr><th scope="row">II. stupeň, Mobitz I</th><td>Vedení se v typické Wenckebachově periodě postupně prodlužuje, až jeden vzruch neprojde. Po postupně delších PQ tedy přijde P bez QRS a následující převedený PQ je zase kratší.</td></tr>
<tr><th scope="row">II. stupeň, Mobitz II</th><td>Některý vzruch se nepřevede bez předchozího postupného prodlužování. Při pravidelném síňovém rytmu je PQ převedených stahů před výpadkem i po něm stejné. Blok bývá v Hisově–Purkyňově systému. Při převodu 2&nbsp;:&nbsp;1 se střídá převedená a nepřevedená P. V každém takovém cyklu je k dispozici jen jedno PQ, takže z tohoto vzorce samotného typ Mobitz určit nelze.</td></tr>
<tr><th scope="row">III. stupeň</th><td>Síňové vzruchy neprojdou ke komorám vůbec. Komory udržuje pomalejší únikový zdroj. P a QRS mají dva nezávislé časové rytmy a jejich vzájemný odstup se mění.</td></tr>
</tbody>
</table>
</div>
<p>Při <strong>blokádě Tawarova raménka</strong> dojde vzruch do komor, ale jedna komora se aktivuje opožděně oklikou přes myokard. U úplné raménkové blokády se QRS rozšíří a změní tvar. Při postižení jedné větve levého raménka (<i>fascicular block</i>) se změní pořadí aktivace levé komory a může se vychýlit elektrická osa. Přednáška vedle blokád uvádí i preexcitaci. Tam má vzruch naopak přídatnou cestu a část komory se aktivuje předčasně, například u WPW, kde se to projeví krátkým PQ a pozvolným začátkem QRS, vlnou delta.</p>

<h2>Žebříčkový diagram propojí P, převod a QRS</h2>
<p><strong>Žebříčkový diagram</strong> (<i>laddergram</i>) kreslíme pod EKG se společnou vodorovnou osou času. Tři úrovně představují síně, oblast AV převodu a komory. Začátek P svisle promítneme do řádku síní, začátek QRS do řádku komor. Šikmá spojnice ukazuje předpokládanou cestu mezi nimi. Čím dál doprava při přechodu mezi řádky dojdeme, tím déle trvalo vedení. Zablokovaná čára končí křížkem před cílovým řádkem. Při zpětném vedení směřuje zdola nahoru a čas pořád běží doprava.</p>
<figure>
<svg viewBox="0 0 360 253" role="img" aria-label="Výukový EKG a žebříčkový diagram Wenckebachovy periody. První převod trvá 160 milisekund, druhý 240 milisekund. Třetí P se nepřevede, čtvrtá se opět převede za 160 milisekund.">
<path d="M63 43H342M63 105H342M63 139H342M63 173H342M63 200H342" stroke="var(--line)" fill="none"/>
<g fill="currentColor" font-size="15"><text x="5" y="46">EKG</text><text x="5" y="107">Síně</text><text x="5" y="141">AV</text><text x="5" y="175">Komory</text><text x="342" y="241" text-anchor="end">čas (s)</text></g>
${[0, 0.8, 1.6, 2.4, 3.2].map(t => `<path d="M${x(t)} 196v8" stroke="var(--muted)"/><text x="${x(t)}" y="218" fill="currentColor" text-anchor="middle">${String(t).replace(".", ",")}</text>`).join("")}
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
<figcaption>Výuková ilustrace Wenckebachovy periody. EKG má schematickou amplitudu. První převod trvá 160 ms, druhý 240 ms, třetí P končí v úrovni AV bez QRS a čtvrtý převod opět trvá 160 ms. Svislé pomocné čáry spojují stejné okamžiky v obou částech obrázku.</figcaption>
</figure>
<p>Diagram vyjadřuje mechanismus, který by vysvětlil pozorované načasování. Vnitřní vedení z povrchového EKG přímo nevidíme. Na obrázku například třetí P vznikla v očekávaném čase, přesto komory neaktivovala. U zablokované síňové extrasystoly by naopak P dorazila předčasně. V <a href="#atlas/13/skripta">atlasu rytmů</a> lze sledovat EKG a diagram při různých mechanismech.</p>

<section><h2>Osnova ústní odpovědi · 7 minut</h2><ol>
<li><strong>1 min · Výchozí stav.</strong> Popiš vznik P, prodlevu PQ a aktivaci komor. Řekni, co sleduješ při hodnocení rytmu.</li>
<li><strong>2 min · Extrasystoly.</strong> Vysvětli mechanismy a porovnej síňový, junkční a komorový původ. Na časovém příkladu odvoď úplnou kompenzační pauzu.</li>
<li><strong>2½ min · Blokády.</strong> Vysvětli AV stupně a oba typy druhého stupně. Porovnej, co se stane s P nebo QRS při SA a raménkové blokádě.</li>
<li><strong>1½ min · Laddergram.</strong> Nakresli tři úrovně, přenes P a QRS na jejich čas a ukaž zpožděný, zablokovaný i zpětný převod.</li>
</ol></section>
<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 2, otázka 13. Arytmologie, snímky 2–32 (rytmus a extrasystoly), 33–61 (SA a AV blokády), 62–80 (raménka a fascikly), 81–84 (preexcitace).<br>
<strong>Doplnění</strong> · <a href="https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block">MSD Manual – AV blokáda</a>, <a href="https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/ventricular-premature-beats-vpb">komorové extrasystoly</a>. <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2017.10.054">AHA/ACC/HRS – mechanismy komorových arytmií</a>. Žebříčkový diagram je vlastní výukové schéma.</p>`
};
