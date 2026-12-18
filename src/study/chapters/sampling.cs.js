const cabrera = [
  ["aVL", -30, 291, 49], ["I", 0, 290, 109], ["−aVR", 30, 306, 153],
  ["II", 60, 246, 198], ["aVF", 90, 177, 219], ["III", 120, 104, 198],
];

const sampleX = time => 28 + 26 * time;
const sampleY = time => Math.cos(2 * Math.PI * time / 8) * 23;
const sampleTrace = Array.from({ length: 121 }, (_, i) => {
  const time = i / 10;
  return `${i === 0 ? "M" : "L"}${sampleX(time)} ${-sampleY(time)}`;
}).join("");
const samples = (step, offset) => Array.from({ length: 12 / step + 1 }, (_, i) => {
  const time = i * step;
  return `<circle cx="${sampleX(time)}" cy="${offset - sampleY(time)}" r="3.1"/>`;
}).join("");

export default {
  title: "Vzorkování, komprese a Cabrerovo uspořádání",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">ECG acquisition from the point of view of software signal processing. Oversampling (principle, reason). Difference between lossy and lossless compression of ECG recording. Standard display of leads (EKG strip) and Cabrera format. Correlation of the anatomical position of the heart and leads when displaying the ECG in the Cabrera format. Reason for using -aVR.</p></details>

<h2>Ze spojitého napětí vzniká posloupnost čísel</h2>
<p>Při snímání EKG nás zajímá, jak se mění malé rozdíly potenciálů mezi elektrodami. Analogová část je zesílí a omezí rychlé složky, které by vadily při vzorkování. <strong>A/D převodník</strong> (<i>analog-to-digital converter</i>, ADC) pak v pravidelných okamžicích odečte hodnotu napětí a přiřadí jí nejbližší dostupný číselný kód. První operace je <strong>vzorkování</strong> v čase, druhá <strong>kvantování</strong> amplitudy. Časový krok určuje vzorkovací frekvence, velikost kroku mezi kódy závisí na rozsahu a nominální bitové hloubce převodníku. Například při 500 vzorcích za sekundu uplynou mezi dvěma vzorky 2 ms bez ohledu na počet bitů ADC.</p>
<p>Software potřebuje znát časovou stupnici, převod kódů na mV a přiřazení kanálů ke svodům. Ze synchronních hodnot může dopočítat odvozené svody. Podle účelu pak připraví zvlášť křivku pro posouzení tvaru a signál pro měření intervalů nebo detekci QRS. Třeba detektor si může zvýraznit ostré změny, i když takto upravená křivka už není vhodná pro měření amplitudy. Na začátek řetězce navazuje <a href="#skripta/8">kapitola o snímání a rušení</a>.</p>

<h2>Proč potřebujeme rezervu nad dvojnásobkem pásma</h2>
<p>Podle vzorkovacího teorému lze ideálně rekonstruovat pásmově omezený signál, je-li vzorkovací frekvence větší než dvojnásobek jeho nejvyšší frekvence. Polovina vzorkovací frekvence je <strong>Nyquistova frekvence</strong>. U EKG se řídíme obsahem křivky, včetně rychlých hran QRS. Samotná tepová frekvence říká, jak často se stah opakuje, a ke stanovení potřebného vzorkování nestačí.</p>
<p>Při 500 vzorcích/s je Nyquistova frekvence 250 Hz. Kdyby do převodníku prošlo rušení o 480 Hz, odečty by vypadaly jako složka o 20 Hz. Tento <strong>aliasing</strong> vznikne už při vzorkování. Digitální filtr pak samotnou složku 20 Hz nerozliší od skutečné složky EKG stejné frekvence. Proto patří analogová antialiasingová dolní propust před ADC. Pro zachování pásma do 150 Hz ponechává vzorkování při 500 Hz prostor mezi 150 a 250 Hz, v němž může skutečný analogový filtr postupně přejít z propustného do zádržného pásma.</p>

<h2>Nadvzorkování, filtrace a decimace</h2>
<p><strong>Nadvzorkování</strong> (<i>oversampling</i>) znamená, že ADC odebírá vzorky podstatně rychleji, než vyžaduje užitečné pásmo nebo konečná výstupní frekvence. Rychlejší odběr posune Nyquistovu frekvenci výš a ponechá analogovému filtru více místa pro útlum. Interpolace naopak dopočítává mezilehlé hodnoty z měření, která už máme. Dokáže zjemnit časovou mřížku pro zobrazení, ale sama z ní další měření nevytvoří. V digitální části pak můžeme přesněji vymezit požadované pásmo. Výsledný záznam nemusíme uchovávat ve vysoké frekvenci.</p>
<p>Představ si malou změnu napětí skoro na hranici dvou kódů. Když okolní šum způsobí, že část odečtů padne na nižší a část na vyšší kód, jejich průměr může ležet mezi oběma úrovněmi. Čím častěji padne vyšší kód, tím blíž k němu průměr leží. Obecně digitální dolní propust zachovává užitečné pomalé změny a odstraňuje část rychlých chyb. Při přibližně bílém a nekorelovaném kvantizačním šumu připadá po rychlejším vzorkování na stejné užitečné pásmo menší část celkového šumového výkonu. Teprve po filtraci provedeme <strong>decimaci</strong> (<i>decimation</i>) a ponecháme například každý čtvrtý výstupní vzorek. Vynechat vzorky bez předchozího útlumu složek nad novou Nyquistovou frekvencí by způsobilo další aliasing.</p>
<p><strong>Příklad.</strong> Vzorkujeme při 2&nbsp;000 Hz, digitálně zachováme pásmo EKG do 150 Hz, dostatečně potlačíme složky od 250 Hz výše a snížíme frekvenci čtyřikrát na 500 Hz. Ve srovnání s odběrem při 500 Hz a stejným výsledným pásmem vychází při ideálním modelu bílého kvantizačního šumu čtvrtinový výkon tohoto šumu v pásmu, tedy zlepšení asi o 6 dB neboli ekvivalent jednoho efektivního bitu. Mezivýsledky i výstup musí mít dostatečnou číselnou přesnost. Pokud všechny vzorky slabého signálu končí ve stejném kódu nebo převládá drift, zkreslení či rušení uvnitř pásma, očekávaný přínos se nedostaví. Nominální bitová hloubka ADC je dána hardwarem.</p>

<figure>
<svg viewBox="0 0 360 224" role="img" aria-label="Stejný modelový analogový signál v horním panelu vzorkovaný každé 2 milisekundy při 500 hertzech a ve spodním panelu každou půl milisekundu při 2000 hertzech.">
<g fill="currentColor" font-size="16"><text x="28" y="21">500 Hz · krok 2 ms</text><text x="28" y="108">2 000 Hz · krok 0,5 ms</text></g>
<path d="M28 66H340M28 153H340M28 188H340" stroke="var(--muted)" stroke-opacity=".75"/>
<g fill="none" stroke="var(--muted)" stroke-dasharray="3 3">
<path d="${sampleTrace}" transform="translate(0 66)"/><path d="${sampleTrace}" transform="translate(0 153)"/>
</g>
<g fill="var(--accent)">${samples(2, 66)}${samples(0.5, 153)}</g>
<g fill="currentColor" text-anchor="middle" font-size="14">
${[0, 4, 8, 12].map(t => `<path d="M${sampleX(t)} 184v8" stroke="var(--muted)"/><text x="${sampleX(t)}" y="209">${t}</text>`).join("")}
<text x="315" y="222" font-size="13">čas (ms)</text>
</g></svg>
<figcaption><strong>Čtyřikrát hustší skutečný odběr.</strong> Body vyznačují hodnoty odečtené z téhož analogového průběhu. Přerušovaná křivka je model vstupu a svislé měřítko je ilustrační. Při návratu z 2 000 na 500 Hz se nejprve filtruje a teprve poté vezme každý čtvrtý vzorek filtrovaného signálu.</figcaption>
</figure>

<h2>Komprese zachovává vzorky, nebo připouští změnu</h2>
<p>Ukládáme-li všech dvanáct svodů po dobu 10 sekund při 500 vzorcích/s a 16 bitech na vzorek, potřebujeme 12 × 10 × 500 × 2 = 120&nbsp;000 B neboli 120 kB bez hlavičky. Dlouhodobý záznam, archiv mnoha měření nebo přenos po pomalém spoji dávají důvod data komprimovat. Jde o kódování záznamu. Decimace naproti tomu mění časovou mřížku signálu.</p>
<p><strong>Bezeztrátová komprese</strong> (<i>lossless compression</i>) obnoví každou uloženou hodnotu přesně. Můžeme uložit výchozí hodnotu a pak rozdíly mezi sousedními vzorky. Malé rozdíly se často opakují a dostanou kratší kódy. Výhodou je možnost původní vzorky znovu změřit nebo analyzovat. U hodně zašuměného záznamu se rozdíly předpovídají hůř, takže úspora zpravidla klesá.</p>
<p><strong>Ztrátová komprese</strong> (<i>lossy compression</i>) může popsat tvar úseku několika výraznými složkami a slabší složky zaokrouhlit nebo zahodit. Dosáhne větší úspory za cenu přibližné rekonstrukce. I chyba, která je v průměru malá, může zasáhnout nízkou vlnu P, zářez v QRS nebo úroveň ST. U záznamu určeného k měření tvaru proto hodnotíme vedle úspory dat i zachování amplitud a časových údajů.</p>

<h2>Jak vzniká řada Cabrera</h2>
<p>Běžný výpis dvanáctisvodového EKG řadí končetinové svody do skupin I, II, III a aVR, aVL, aVF, hrudní pak V1 až V6. Jeden běžný formát je mřížka tří řádků a čtyř sloupců, případně s delším rytmovým proužkem. Na vodorovné ose se čte čas, svisle napětí, typicky s měřítky 25 mm/s a 10 mm/mV. Z rozvržení a časových značek poznáme, které úseky jsou na výpisu časově zarovnané. Každý končetinový svod promítá děj ve frontální rovině na svou osu. Hrudní svody sledují aktivitu převážně v rovině horizontální.</p>
<p>V <strong>Cabrerově uspořádání</strong> (<i>Cabrera sequence</i>) si představíme pohled na pacienta zepředu. Osa I míří k jeho levé paži a má 0°. Kladné úhly rostou směrem dolů. Začneme pohledem aVL (−30°) shora zleva pacienta a pokračujeme přes I (0°). Původní aVR (−150°) míří k pravému rameni pacienta. Prohodíme-li kladný a záporný pól, každý vzorek změní znaménko a kladná osa se otočí o 180°. Úhel −150° se tím změní na +30°. Nový pohled −aVR zapadne mezi I (0°) a II (+60°). Dolů pak pokračují aVF (+90°) a III (+120°). Ve výsledku přecházíme od levého horního pohledu k dolním pohledům po stejných 30°.</p>
<figure>
<svg viewBox="0 0 360 232" role="img" aria-label="Šest kladných směrů Cabrerovy řady po 30 stupních. Směr aVR minus 150 stupňů je přesně opačný k minus aVR plus 30 stupňů.">
<defs><marker id="cabrera-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>
<circle cx="177" cy="104" r="87" fill="none" stroke="var(--line)"/>
<path d="M177 104L102 61l7 10m-7 -10l12 1" stroke="var(--muted)" stroke-width="2" stroke-dasharray="4 3" fill="none"/>
<g fill="currentColor" text-anchor="middle" font-size="17">
<text x="61" y="46">aVR −150°</text>
${cabrera.map(([name, angle, x, y]) => `<path d="M177 104h87" transform="rotate(${angle} 177 104)" stroke="var(--accent)" stroke-width="2" marker-end="url(#cabrera-tip)"/><text x="${x}" y="${y}">${name} ${angle > 0 ? "+" + angle : String(angle).replace("-", "−")}°</text>`).join("")}
</g></svg>
<figcaption>Výukové schéma frontální roviny. Přerušovaný směr aVR a plný směr −aVR leží na jedné přímce. Za −aVR následují tři dolní pohledy II, aVF a III. Úhly označují osy svodů.</figcaption>
</figure>
<p>Praktická výhoda je vidět třeba při sledování změny, která je nejvýraznější v dolních pohledech. II, aVF a III jsou v posloupnosti vedle sebe a odstup mezi jejich úhly je stejný. Sousední křivky tak lze číst jako postupné změny projekce jednoho elektrického děje. Hrudní svody zůstávají V1 až V6. Srdce ani elektrody se při změně výpisu neposouvají. Podrobnější odvození poskytuje <a href="#skripta/6">kapitola o svodech</a> <a href="#snimani/11/skripta">laboratoř snímání</a> ukazuje nadvzorkování a obě pořadí lze přepínat v <a href="#svody">laboratoři svodů</a> (Řazení: Standardní / Cabrera).</p>

<section><h2>Osnova ústní odpovědi · 7 minut</h2><ol>
<li><strong>1½ min · Digitální záznam.</strong> Projdi analogový filtr, odběr vzorků a kvantování. Vysvětli alias na konkrétní frekvenci.</li>
<li><strong>2 min · Nadvzorkování.</strong> Vysvětli rezervu pro analogový filtr, šum v pásmu a pořadí digitální filtrace a decimace. Uveď podmínky zlepšení rozlišení.</li>
<li><strong>1½ min · Komprese.</strong> Odhadni objem dat, porovnej obě metody a uveď, kde se může projevit chyba rekonstrukce.</li>
<li><strong>2 min · Výpis EKG.</strong> Porovnej obě pořadí, nakresli aVR a −aVR a projdi šest Cabrerových směrů po 30°.</li>
</ol></section>
<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 1, otázka 11. ECG acquisition HW, snímky 28–35. Šum v EKG, snímek 63. Lead systems and vectorcardiography, snímky 4–17.<br>
<strong>Doplnění</strong> · <a href="https://www.analog.com/en/resources/app-notes/an-2003.html">Analog Devices AN-2003 – nadvzorkování a průměrování</a>, <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2007.01.024">AHA/ACCF/HRS – technologie, komprese a zobrazení EKG</a>.</p>`
};
