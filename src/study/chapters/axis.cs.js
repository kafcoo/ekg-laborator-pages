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
  title: "Elektrická osa srdce",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">Cardiac axis. Relationship between anatomical and electrical heart axis. Determination of cardiac axis. Evaluation of cardiac axis inclination and its deviation. The effect of breathing on the inclination of the heart axis.</p></details>

<h2>Směr srdce a směr vzruchu</h2>
<p>Když se na srdce podíváš zepředu, můžeš si představit šipku od jeho báze k hrotu. Tím si znázorníš <strong>anatomickou osu</strong> (<i>anatomical axis</i>), tedy směr dlouhé osy daný uložením orgánu. Ta obvykle míří dolů a doleva z pohledu vyšetřovaného. <strong>Elektrická osa</strong> (<i>electrical axis</i>) popisuje průměrný výsledný směr elektrické aktivity při depolarizaci komor. V této otázce ji určujeme ve frontální rovině z komplexu QRS.</p>
<p>Během QRS vznikají v různých částech komor elektrické příspěvky a jejich součet se mění s postupem vzruchu. V <a href="#skripta/6">kapitole 6</a> jsme sledovali, jak hrot okamžitého vektoru opisuje smyčku. Elektrická osa celý průběh QRS shrne jedním směrem. Obvykle také míří dolů a doleva, protože o výsledku při běžné aktivaci silně rozhoduje hmota levé komory. Změní-li se pořadí aktivace, například při stimulaci z hrotu pravé komory, může se výsledný směr výrazně změnit, i když srdce zůstane stejně uložené.</p>

<h2>Jak číst průměty v končetinových svodech</h2>
<p>Šest končetinových svodů tvoří ve frontální rovině hexaxiální systém (<i>hexaxial reference system</i>). Svod I ukazuje ke kladnému pólu na levé paži a má 0°. Kladný směr aVF k levé noze má +90°. Při pohledu zepředu je tedy kladný směr I vpravo na obrázku a úhly rostou po směru hodinových ručiček. Čím víc vektor míří ke kladnému pólu svodu, tím větší kladný průmět má. Opačný směr dává záporný průmět a kolmý směr téměř nulový.</p>
<p>Pro rychlý odhad v každém svodu odečti velikost záporných výchylek Q a S od výšky R, vždy vzhledem k místní izoelektrické linii. Chybějící výchylka přispívá nulou. Výsledek R − |Q| − |S| je odhad <strong>výsledné výchylky QRS</strong> (<i>net QRS deflection</i>). Samotné R může stačit u jednoznačně kladného komplexu s malými zápornými složkami. Pro výpočet při různých šířkách výchylek je přesnější použít časový integrál napětí nad a pod izolinií v celém společném okně QRS. Kladné a záporné plochy se odečítají a výsledek má jednotku mV·ms.</p>

<h2>Rychlý odhad, zpřesnění a hodnocení</h2>
<p>Nejprve porovnej znaménka výsledných výchylek v I a aVF. Dvě kladné hodnoty ukazují mezi 0° a +90°. Kladné I a záporné aVF ukazují mezi −90° a 0°. V tom případě přidej svod II, jehož kladný směr je +60°. Jeho kolmice na této straně kruhu leží na −30°. Je-li II kladný, osa leží mezi −30° a 0°. Je-li záporný, leží mezi −90° a −30°. Záporné I s kladným aVF ukazuje mezi +90° a +180°, dvě záporné hodnoty do zbývajícího sektoru od −180° do −90°. Při nulovém průmětu leží směr na hranici a rozhodne polarita druhého svodu.</p>
<figure>
<svg viewBox="-178 -158 356 316" role="img" aria-label="Hexaxiální systém. Osa I míří doprava, aVF dolů. Běžný rozsah je minus 30 až plus 90 stupňů, levá odchylka minus 90 až minus 30, pravá plus 90 až plus 180, extrémní minus 180 až minus 90.">
${sector(-30, 90, "chart-accent")}
${sector(-90, -30, "chart-blue")}
${sector(90, 180, "chart-blue")}
${sector(-180, -90, "chart-accent")}
<g fill="currentColor" text-anchor="middle">${spokes}
<g paint-order="stroke" stroke="var(--card)" stroke-width="3" stroke-linejoin="round">
<text x="66" y="37">Běžná</text>
<text x="38" y="-62">Levá</text>
<text x="-65" y="27">Pravá</text>
<text x="-38" y="-53">Extrémní</text></g>
<text x="-137" y="25">±180°</text><text x="0" y="-117">−90°</text>
</g><circle r="3" fill="currentColor"/><path d="M0 -104V0" stroke="var(--muted)" stroke-dasharray="3 5"/>
</svg>
<figcaption>Hroty označují kladné směry jednotlivých svodů, přerušované úseky jejich záporné směry. Hranice běžné osy jsou −30° a +90°. Levá odchylka sahá od −30° k −90°, pravá od +90° k +180° a extrémní od −180° k −90°. Směry +180° a −180° označují tentýž bod.</figcaption>
</figure>
<p>Uvnitř zvoleného kvadrantu hledej svod s téměř vyrovnaným kladným a záporným QRS. Osa je přibližně kolmá na tento <strong>izoelektrický svod</strong> (<i>isoelectric lead</i>). Ze dvou kolmých směrů vyber ten, který souhlasí se znaménky v sousedních svodech. Výrazně kladný QRS ve svodu podobného směru a převážně záporný QRS v opačném směru odhad podpoří. Pokud jsou komplex nebo izolinie nejasné, pomůže změřit několik reprezentativních stahů se stejnou kalibrací. Velmi malé projekce dávají nejistý úhel.</p>
<p>Pro zkoušku používáme hranice podle přednášky. Uvnitř běžného rozmezí může být osa blíž vodorovné nebo svislé. Odchylka může doprovázet změnu hmoty komor či poruchu vedení. Sama o sobě neurčí příčinu, protože směr závisí i na poloze srdce a způsobu jeho aktivace.</p>

<h2>Řešený příklad z jednoho komplexu QRS</h2>
<p>Ve svodu I naměříme R = 1,00 mV, |Q| = 0,05 mV a |S| = 0,15 mV. Ve svodu II naměříme R = 0,85 mV, |Q| = 0,05 mV a |S| = 0,10 mV. Pro tento výukový příklad budeme výsledné výchylky považovat za průměty jednoho vektoru v ideálním Einthovenově modelu.</p>
<ol>
<li><strong>Změř průměty.</strong> I dává +0,80 mV a II +0,70 mV. Kladná I ukazuje k levé straně vyšetřovaného.</li>
<li><strong>Sestroj vektor.</strong> Od společného středu odměř +0,80 podél osy I a +0,70 podél osy II, obojí ve stejném měřítku. Oběma body veď kolmici k jejich ose. Průsečík je hrot šipky a její počátek leží ve středu soustavy.</li>
<li><strong>Spočítej úhel.</strong> Vodorovná složka x je průmět v I, tedy +0,80 mV. Svislá složka y je kladná dolů. Průmět v II splňuje 0,70 = x cos 60° + y sin 60°. Po dosazení dostaneme y = (0,70 − 0,40) / sin 60° ≈ +0,346 mV. Proto α = atan2(y, x) ≈ <strong>+23,4°</strong>. Funkce atan2 použije znaménka obou složek a určí správný kvadrant.</li>
<li><strong>Ověř výsledek.</strong> Svod III má úhel +120°. Z vypočtených složek vyjde −0,40 + 0,30 = −0,10 mV, stejně jako II − I v tomto modelu. Goldbergerův svod aVF odpovídá II − I/2, tedy +0,30 mV. Kladné I i aVF potvrzují kvadrant a slabý záporný III souhlasí s úhlem o něco menším než kolmých +30°. Hodnota +23,4° leží v běžném rozmezí.</li>
</ol>
<figure>
<svg viewBox="0 0 360 229" role="img" aria-label="Grafická konstrukce ve stejném měřítku na osách I a II. Kolmice z průmětu I plus 0,80 milivoltu a II plus 0,70 milivoltu se protnou v hrotu výsledného vektoru s úhlem plus 23,4 stupně.">
<defs><marker id="axis-example-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>
<path d="M57 81H321l-8 -4m8 4l-8 4M73 46L160 197l0 -9m0 9l-8 -4" fill="none" stroke="var(--muted)" stroke-width="1.5"/>
<path d="M205 81V129.5L142 165.9" fill="none" stroke="var(--chart-blue)" stroke-width="2" stroke-dasharray="4 4"/>
<path d="M205 90H196V81M149.8 161.4l-4.5 -7.8l-7.8 4.5" fill="none" stroke="var(--chart-blue)"/>
<path d="M147 81A54 54 0 0 1 142.6 102.5" fill="none" stroke="var(--accent)" stroke-width="2"/>
<path d="M93 81L205 129.5" fill="none" stroke="var(--accent)" stroke-width="3" marker-end="url(#axis-example-tip)"/>
<g fill="currentColor">
<circle cx="93" cy="81" r="3"/><circle cx="205" cy="81" r="4"/><circle cx="142" cy="165.9" r="4"/>
<text x="266" y="69">I · 0°</text><text x="175" y="202">II · +60°</text>
<text x="177" y="62">+0,80 mV</text><text x="52" y="177">+0,70 mV</text>
<text x="149" y="99" font-size="14">+23,4°</text><text x="218" y="138">Osa QRS</text></g></svg>
<figcaption>Přerušované čáry vedou kolmo od odměřených průmětů k hrotu červené šipky. Úhel měříme od svodu I po směru hodinových ručiček.</figcaption>
</figure>
<p>Amplitudový postup s R − |Q| − |S| dává přibližný úhel, protože vrcholy v různých svodech nemusí ležet ve stejném okamžiku. Kontrola rovnici svodů ověřuje pro průměty zkonstruovaného vektoru. Einthovenova rovnice platí přesně pro současné napětí, a díky linearitě také pro integrál přes stejné časové okno. Pro přímý výpočet z dvojice I a aVF v ideálním modelu je třeba zohlednit rozdílnou citlivost os. Platí y = 2·aVF/√3. Volba dvou stejně škálovaných bipolárních svodů I a II tento krok obchází.</p>
<p><a href="#svody/7/skripta">Otevřít laboratoř svodů a nastavit osu přibližně na +23° →</a></p>

<h2>Proč se osa pohybuje s dechem</h2>
<p>Při nádechu se bránice stahuje a klesá. Srdce, které na ní spočívá, se s pohybem bránice a změnou prostoru v hrudníku typicky pootočí do svislejší polohy. Elektrická osa se obvykle stáčí blíž k +90°. Při výdechu se bránice zvedá, poloha srdce je vodorovnější a elektrická osa obvykle míří blíž k 0°. Posun závisí na výchozím uložení srdce. Úhel navíc může ovlivnit poloha těla i změny okolního vodivého prostředí při plnění plic.</p>
<figure>
<svg viewBox="0 0 360 202" role="img" aria-label="Při nádechu je bránice níže, hrot je níže a elektrická osa obvykle svislejší. Při výdechu je bránice výše, hrot je více stranou a elektrická osa obvykle vodorovnější.">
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
<text x="90" y="26">Nádech</text><text x="270" y="26">Výdech</text>
<text x="90" y="184">Bránice níž</text><text x="270" y="158">Bránice výš</text>
</g></svg>
<figcaption>Pohled zepředu. Přerušovaná čára vede zhruba od báze srdce k hrotu a znázorňuje anatomickou osu. Červená šipka ukazuje typickou změnu orientace elektrické osy. Modrý oblouk vyznačuje polohu bránice. Úhly jsou schematické.</figcaption>
</figure>
<p>Dech může zároveň rozhýbat izoelektrickou linii. Měříš-li výšku R proti vzdálené nebo posunuté základně, naměříš jinou amplitudu i bez změny osy. Proto při porovnávání stahů během dýchání určuj místní izolinii pro každý komplex zvlášť. Tak odlišíš změnu průmětů od chyby při odečtu.</p>

<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 1, otázka 7. Lead systems and vectorcardiography, snímky 11–12 (osa svodů), 25–43 (určení a klasifikace), 44–47 (dech, poloha a izolinie). Heart anatomy, snímky 6–11 (uložení srdce a bránice).<br>
<strong>Doplnění</strong> · <a href="https://www.bem.fi/book/15/15.htm">Bioelectromagnetism, kap. 15</a> (Einthovenovy a Goldbergerovy svody) a <a href="https://drive.uqu.edu.sa/_/nursing/files/Goldberger%E2%80%99s%20Clinical%20electrocardiography%2C%20A%20simplified%20approach%2C%20ninth%20Edition_.pdf#page=55">Goldberger’s Clinical Electrocardiography, kap. 6</a> (výsledná osa QRS).</p>
<section><h2>Osnova ústní odpovědi · 7 minut</h2>
<ol>
<li><strong>1 min · Dvě osy.</strong> Ukaž anatomickou osu a vysvětli, jak pořadí depolarizace komor určuje elektrickou osu.</li>
<li><strong>1 min · Průměty.</strong> Nakresli I a aVF. Vysvětli znaménka a způsob měření výsledné výchylky QRS.</li>
<li><strong>1½ min · Odhad a hodnocení.</strong> Urči kvadrant, využij II a téměř izoelektrický svod. Uveď hranice jednotlivých odchylek.</li>
<li><strong>2 min · Konstrukce.</strong> Odměř průměty do I a II. Sestroj kolmice, odečti úhel a ověř znaménka v dalších svodech.</li>
<li><strong>1½ min · Dýchání.</strong> Spoj posun bránice s natočením srdce a se změnou průmětů. Vysvětli, proč měřit od místní izolinie.</li>
</ol></section>`
};
