const intervals = [760, 840, 840, 760, 800, 860, 810, 750];
const timeX = seconds => 53 + seconds * 42;
const intervalY = nn => 220 - (nn - 700) * 0.48;
let elapsed = 0;
const tachogram = intervals.map(nn => {
  elapsed += nn;
  return [timeX(elapsed / 1000), intervalY(nn)];
});
const rPeaks = [timeX(0), ...tachogram.map(([x]) => x)];

const poincare = [790, 815, 836, 847, 865, 840, 850, 822, 810, 789, 773, 755, 767, 753, 780, 792];
const nextIntervals = poincare.slice(1).map((next, index) => [
  77 + (poincare[index] - 720) * 1.15,
  216 - (next - 720) * 1.15,
]);

export default {
  title: "Variabilita srdeční frekvence",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">Heart rate variability. Reasons for heart rhythm variability and the diagnostic significance of the presence of heart variability. HRV evaluation parameters (calculation principle - yes, output format {is it a number or a graph (including axis labels) or a diagram?} - yes, formulas - no, algorithms - no, diagnostic significance of specific numerical results - no).</p></details>

<h2>Stejný průměr může skrývat různý rytmus</h2>
<p><strong>Variabilita srdeční frekvence</strong> (<i>heart rate variability</i>, HRV) popisuje, jak kolísají délky intervalů mezi normálními stahy. Dva lidé mohou mít podobnou průměrnou tepovou frekvenci, ale u jednoho se mezery mezi stahy mění víc než u druhého. Délka jednoho intervalu udává rychlost rytmu v daném okamžiku. HRV potřebuje posloupnost intervalů a sleduje jejich proměnlivost.</p>
<p>Sinusový uzel průběžně reaguje na autonomní nervový systém. Sympatikus jeho výboje obvykle zrychluje, parasympatikus prostřednictvím bloudivého nervu je zpomaluje a dokáže je měnit rychle mezi jednotlivými stahy. Při klidném dýchání se intervaly typicky zkracují při nádechu a prodlužují při výdechu. Tato <strong>respirační sinusová arytmie</strong> (<i>respiratory sinus arrhythmia</i>, RSA) je příkladem fyziologické regulace. K proměnlivosti přispívá také baroreflex. Když stoupne krevní tlak, receptory ve stěnách některých tepen zaznamenají větší roztažení. Reflex zesílí parasympatické působení na srdce a prodlouží intervaly mezi stahy. HRV ovlivňuje i poloha těla, fyzická zátěž, spánek, věk, stres a léky. Přítomnost variability ukazuje, že se sinusový rytmus průběžně přizpůsobuje. Za srovnatelných podmínek lze HRV využít jako jeden z ukazatelů autonomní regulace nebo například při hodnocení rizika po infarktu, jak uvádí přednáška.</p>

<h2>Od R vln k tachogramu</h2>
<p>Najdeme časy R vln a odečteme sousední časy. Každý rozdíl je <strong>RR interval</strong>. <strong>NN interval</strong> (<i>normal-to-normal</i>) je interval mezi dvěma po sobě jdoucími normálními sinusovými stahy. Při čistém sinusovém záznamu se obě posloupnosti shodují. Pokud detektor přeskočí R vlnu, dva intervaly se spojí do jednoho dlouhého. Falešná detekce naopak interval rozštěpí. Extrasystola může vytvořit krátký a následně dlouhý RR, přestože jde o jiný mechanismus než kolísání sinusového rytmu. Proto ověřujeme detekce na EKG, označujeme ektopii a artefakty a pro analýzu používáme spolehlivé úseky nebo zdokumentované opravy. Mezeru po vyřazení stahu nesmíme zaměnit za platný NN interval.</p>
<figure>
<svg viewBox="0 0 360 268" role="img" aria-label="Ukázkové EKG s devíti normálními stahy a dvěma vyznačenými RR neboli NN intervaly. Navazující tachogram ukazuje osm délek intervalů v milisekundách proti času v sekundách. Každý bod leží v čase pravé R vlny.">
<path d="M53 72H336M53 115V220H336" fill="none" stroke="var(--muted)"/>
<g fill="currentColor" font-size="16">
<text x="53" y="18">Modelové EKG</text><text x="53" y="111">NN (ms)</text><text x="335" y="260" text-anchor="end">čas (s)</text>
${[700, 800, 900].map(value => `<path d="M53 ${intervalY(value)}H335" stroke="var(--line)" stroke-dasharray="4 4"/><text x="46" y="${intervalY(value) + 5}" text-anchor="end">${value}</text>`).join("")}
${[0, 2, 4, 6].map(t => `<path d="M${timeX(t)} 220v5" stroke="var(--muted)"/><text x="${timeX(t)}" y="243" text-anchor="middle">${t}</text>`).join("")}
</g>
<g stroke="var(--chart-blue)" stroke-width="1.25" fill="none">
${rPeaks.slice(0, 3).map((xp,i) => `<path d="M${xp} 40V48 M${xp} 54V${i > 0 ? tachogram[i-1][1] : 82}" stroke-dasharray="3 3"/>`).join("")}
<path d="M${rPeaks[0]} 44H${rPeaks[2]}"/>
</g>
<g fill="var(--chart-blue)" font-size="13">
<text x="${(rPeaks[0] + rPeaks[1]) / 2}" y="37" text-anchor="middle">RR₁</text>
<text x="${(rPeaks[1] + rPeaks[2]) / 2}" y="37" text-anchor="middle">RR₂</text>
</g>
<g fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linejoin="round">
${rPeaks.map(xp => `<path d="M${xp-8} 72q2-6 4 0h2.4l.7 4 .9-21 1 24 1.2-7h4q4-8 8 0"/>`).join("")}
<polyline points="${tachogram.map(point => point.join(",")).join(" ")}"/>
</g>
${tachogram.map(([px, py]) => `<circle cx="${px}" cy="${py}" r="3.2" fill="var(--accent)"/>`).join("")}
</svg>
<figcaption><strong>Od dvou R vln k jednomu bodu.</strong> Všechny stahy jsou v ukázce normální, proto jsou vyznačené RR zároveň NN. První délka je 760 ms, druhá 840 ms. Svislice vedou od koncové R vlny k bodu s délkou příslušného intervalu. Čára mezi body pomáhá sledovat jejich pořadí. Alternativní tachogram může mít na ose x pořadí intervalů.</figcaption>
</figure>

<h2>Časové ukazatele a histogram</h2>
<p>Porovnej NN řady 760, 760, 840, 840 ms a 760, 840, 760, 840 ms. Mají stejný průměr 800 ms a stejné hodnoty kolem průměru, tedy i stejné SDNN. Ve druhé řadě ale každý sousední pár změní délku o 80 ms. Proto je RMSSD větší. První ukazatel shrnuje celkovou rozptýlenost délek, druhý zachycuje rychlé změny v jejich pořadí.</p>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">Výstup</th><th scope="col">Vstup, princip a jednotka</th></tr></thead>
<tbody>
<tr><th scope="row">Průměr NN a průměrná frekvence</th><td>Z NN délek získáme aritmetický průměr v ms. Z frekvencí přiřazených intervalům můžeme získat jejich průměr v tepech/min. Oba výstupy jsou čísla a převrácení průměrného intervalu obecně nedá stejný výsledek jako průměr okamžitých frekvencí.</td></tr>
<tr><th scope="row">SDNN, SD frekvence</th><td>Směrodatná odchylka všech NN délek je číslo v ms. Ze souboru okamžitých frekvencí lze obdobně získat směrodatnou odchylku v tepech/min.</td></tr>
<tr><th scope="row">RMSSD</th><td>Kvadratický průměr změn mezi sousedními NN zvýrazní větší skoky. Výsledkem je číslo v ms.</td></tr>
<tr><th scope="row">NN50, pNN50</th><td>NN50 je počet sousedních dvojic s rozdílem větším než 50 ms bez ohledu na znaménko. pNN50 je tento počet v procentech. Přednáška jej vztahuje k počtu NN intervalů, laboratoř k počtu sousedních dvojic.</td></tr>
<tr><th scope="row">SDANN, SDNN index</th><td>Z pětiminutových úseků dlouhého záznamu. SDANN je směrodatná odchylka průměrů úseků, SDNN index je průměr směrodatných odchylek uvnitř úseků. Oba jsou čísla v ms.</td></tr>
<tr><th scope="row">Histogram, trojúhelníkový index, TINN</th><td>Graf počtů NN (osa y) podle délky (osa x v ms). Počet všech NN vydělený výškou nejvyššího sloupce dává bezrozměrný index, který závisí na šířce tříd. TINN je šířka základny trojúhelníku proloženého histogramem, číslo v ms.</td></tr>
</tbody>
</table>
</div>

<h2>Spektrum ukáže, jak rychle se mění délka intervalů</h2>
<p>Vstupem je řada NN s časy jejich výskytu. Ty nejsou rovnoměrně rozložené. Pro běžný odhad spektra na pravidelné časové mřížce přednáška používá interpolaci. Kdybychom místo času použili jen pořadí stahu, výsledná osa by vyjadřovala cykly na stah. Výkonové spektrum má na ose x frekvenci v Hz a na ose y <strong>spektrální hustotu výkonu</strong> v ms²/Hz. Výkon v pásmu je plocha pod křivkou mezi jeho hranicemi. Velká plocha znamená větší kolísání v daném rozsahu period.</p>
<figure>
<svg viewBox="0 0 360 185" role="img" aria-label="Ilustrační spektrum HRV. Osa x frekvence v hertzech, osa y spektrální hustota výkonu v milisekundách čtverečních na hertz. Hranice VLF, LF a HF jsou 0,04 a 0,15 hertzu, HF končí na 0,40 hertzu.">
<rect x="57" y="37" width="27" height="90" fill="var(--accent-surface)"/>
<rect x="84" y="37" width="74" height="90" fill="var(--chart-accent-band)"/>
<rect x="158" y="37" width="168" height="90" fill="var(--accent-surface)"/>
<path d="M57 37V127H326M84 37V127M158 37V127" stroke="var(--muted)" stroke-width="1" fill="none"/>
<path d="M57 106Q68 84 80 103T100 103Q118 55 138 93T183 112Q207 105 224 78T253 93Q278 121 326 122" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
<g fill="currentColor" font-size="15" text-anchor="middle"><text x="70" y="53" font-size="12">VLF</text><text x="121" y="53">LF</text><text x="240" y="48">HF</text>
<text x="55" y="148">0</text><text x="86" y="148">0,04</text><text x="158" y="148">0,15</text><text x="326" y="148">0,40</text>
<text x="326" y="174" text-anchor="end">frekvence (Hz)</text><text x="57" y="23" text-anchor="start">hustota výkonu (ms²/Hz)</text></g>
</svg>
<figcaption>Výukové spektrum s ilustrační svislou stupnicí. VLF sahá v přednášce od 0 do 0,04 Hz, LF od 0,04 do 0,15 Hz a HF od 0,15 do 0,40 Hz. VLF potřebuje pro smysluplný odhad dostatečně dlouhý úsek. Pomalý trend může jeho odhad výrazně ovlivnit.</figcaption>
</figure>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">Výstup ze spektra</th><th scope="col">Princip a jednotka</th></tr></thead>
<tbody>
<tr><th scope="row">Vrcholová frekvence</th><td>Poloha maxima křivky uvnitř VLF, LF či HF. Číslo v Hz pro dané pásmo.</td></tr>
<tr><th scope="row">Absolutní a celkový výkon</th><td>Plochy v jednotlivých pásmech a v celém vyhodnocovaném spektru. Čísla v ms².</td></tr>
<tr><th scope="row">Relativní a normalizovaný výkon</th><td>Relativní výkon je podíl pásma na celku v procentech. Normalizované LF a HF se vztahují k celku po odečtení VLF a uvádějí se v normalizovaných jednotkách (n.u.).</td></tr>
<tr><th scope="row">LF/HF</th><td>Výkon LF dělený výkonem HF. Bezrozměrné číslo.</td></tr>
</tbody>
</table>
</div>
<p>HF často zachycuje dýcháním řízenou vagovou modulaci. Při pomalém dýchání se ale respirační vrchol může přesunout do LF. Na LF působí také baroreflex a oba oddíly autonomního systému. LF/HF proto popisuje poměr dvou pásem a jeho fyziologická interpretace závisí mimo jiné na dýchání a podmínkách měření.</p>

<h2>Geometrie dvojic a další nelineární pohledy</h2>
<p><strong>Poincarého diagram</strong> vynáší délku NN(n) na osu x a délku následujícího NN(n+1) na osu y, obě v ms. Když jsou sousední intervaly stejné, bod leží na diagonále. SD1 je směrodatná odchylka průmětů bodů kolmo k diagonále a vyjadřuje šířku oblaku spojenou se změnami mezi sousedy. SD2 je směrodatná odchylka průmětů podél diagonály. Oba výstupy jsou čísla v ms. Větší SD2 odpovídá širšímu rozpětí dvojic podobně dlouhých intervalů.</p>
<figure>
<svg viewBox="0 0 360 283" role="img" aria-label="Výukový Poincarého diagram. Stejné měřítko obou os v milisekundách. Šipka SD1 je kolmá k diagonále a šipka SD2 leží podél diagonály.">
<defs><marker id="hrv-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto-start-reverse"><path d="M0 0L6 3L0 6Z" fill="var(--chart-blue)"/></marker></defs>
<path d="M77 32V216H261" stroke="var(--muted)" fill="none"/>
<path d="M77 216L261 32" stroke="var(--muted)" stroke-dasharray="4 4" fill="none"/>
<g fill="var(--accent)">${nextIntervals.map(([px, py]) => `<circle cx="${px}" cy="${py}" r="3"/>`).join("")}</g>
<g stroke="var(--chart-blue)" stroke-width="2" marker-start="url(#hrv-tip)" marker-end="url(#hrv-tip)">
<path d="M137 156L201 92"/><path d="M151 106L187 142"/>
</g>
<g fill="currentColor" font-size="16"><text x="77" y="16">NN(n+1) (ms)</text><text x="262" y="267" text-anchor="end">NN(n) (ms)</text>
<text x="219" y="92">SD2</text><text x="194" y="154">SD1</text>
${[720, 800, 880].map(value => {
  const offset = (value - 720) * 1.15;
  return `<path d="M${77 + offset} 216v5M72 ${216 - offset}h5" stroke="var(--muted)"/>
<text x="${77 + offset}" y="241" text-anchor="middle">${value}</text>
<text x="62" y="${221 - offset}" text-anchor="end">${value}</text>`;
}).join("")}</g>
</svg>
<figcaption>Výukový diagram z modelových dvojic NN. Šipky ukazují směry měření šířky a délky bodového oblaku schematicky. Měřítko je na obou osách stejné.</figcaption>
</figure>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">Výstup</th><th scope="col">Vstup, princip a jednotka</th></tr></thead>
<tbody>
<tr><th scope="row">ApEn, SampEn</th><td>Z NN řady hodnotí, jak často podobné krátké úseky zůstávají podobné i po prodloužení. SampEn při hledání podobných úseků vynechává porovnání úseku se sebou samým, ApEn je zahrnuje. Výstupem je u každé metody bezrozměrné číslo vyjadřující nepravidelnost.</td></tr>
<tr><th scope="row">DFA, α₁ a α₂</th><td>Z nahromaděných odchylek NN od jejich průměru sledujeme kolísání po odečtení místního trendu. Graf má na ose x délku segmentu (počet stahů) a na y velikost kolísání (v ms), obě osy jsou logaritmické. Sklony pro kratší a delší měřítka jsou bezrozměrná čísla.</td></tr>
<tr><th scope="row">Korelační dimenze D₂</th><td>Stavy sestavené z více NN tvoří oblak. Zkoumáme, jak přibývá blízkých dvojic stavů při zvětšování vzdálenosti. Rychlost růstu počtu blízkých dvojic vůči měřítku dává bezrozměrný odhad dimenze.</td></tr>
<tr><th scope="row">Rekurentní diagram</th><td>Matice podobnosti stavů vytvořených z NN řady. Na obou osách je pořadí stavu v čase. Vyznačený bod říká, že si dva stavy odpovídají v rámci zvolené tolerance. Diagonální úsek ukazuje podobné pokračování.</td></tr>
<tr><th scope="row">Ukazatele rekurence</th><td>REC je procento vyznačených bodů, DET procento těchto bodů tvořících dostatečně dlouhé diagonály. Lmean a Lmax jsou průměrná a nejdelší délka diagonál ve stazích, divergence je převrácená nejdelší délka ve stazích⁻¹. ShanEn shrnuje různorodost délek diagonál bezrozměrným číslem.</td></tr>
</tbody>
</table>
</div>
<p><a href="#hrv/14/skripta">Porovnat tachogram, spektrum a další výstupy v laboratoři HRV →</a></p>

<section><h2>Osnova ústní odpovědi · 7 minut</h2><ol>
<li><strong>1½ min · Původ variability.</strong> Rozliš frekvenci a HRV, popiš autonomní vliv a dýchání. Uveď, proč přítomnost variability může mít diagnostický význam.</li>
<li><strong>1 min · Vstup.</strong> Získej RR, vysvětli NN a chyby detekce. Popiš osy tachogramu.</li>
<li><strong>1½ min · Časová oblast.</strong> Porovnej SDNN a RMSSD na dvou řadách a ukaž, co se dá vyčíst z histogramu.</li>
<li><strong>1½ min · Spektrum.</strong> Popiš osy, pásma, výkon a omezení LF/HF.</li>
<li><strong>1½ min · Další výstupy.</strong> Nakresli osy Poincarého grafu a oba směry. Odliš číselné výstupy entropie a dimenze od grafu DFA a rekurentního diagramu.</li>
</ol></section>
<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 2, otázka 14. HRV, snímky 2–14 (fyziologie a vstup), 16 a 19–26 (čas a histogram), 17 a 27–31 (spektrum), 18 a 32–47 (nelineární metody).<br>
<strong>Doplnění</strong> · <a href="https://doi.org/10.1016/j.cmpb.2013.07.024">Tarvainen a kol. – Kubios HRV</a> (zdroj přednášky, snímek 48), <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3576706/">Billman – omezení LF/HF</a>.</p>`
};
