import { einthovenFigure, frankElectrodesFigure, frankVectorFigure } from "./lead-figures.js";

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
  title: "EKG svody a vektorkardiografie",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">Lead systems for ECG recording (standard twelve-lead ECG, bipolar limb leads according to Einthoven, Bayle's six-axis hexaxial system, Unipolar augmented limb leads according to Goldberger, unipolar chest leads). Vectorcardiography, Frank's orthogonal shunt system.</p></details>

<h2>Jeden stah, několik pohledů</h2>
<p>Představ si, že ve stejném okamžiku vidíš na jednom řádku EKG vysokou kladnou výchylku, na druhém zápornou a na třetím téměř rovnou čáru. Všechny tři řádky přitom zachycují tentýž děj. Rozdíl způsobuje směr, ze kterého každý svod elektrickou aktivitu srdce sleduje.</p>
<p>Při šíření vzruchu vzniká v okolí srdečních buněk elektrické pole. Tělní tekutiny a tkáně vedou proud, takže i mezi různými místy na povrchu těla lze naměřit malé napětí. Účinky mnoha současně aktivních buněk můžeme pro názornost shrnout do jediné šipky, <strong>okamžitého srdečního vektoru</strong>. Její délka a směr se během stahu mění.</p>
<p>Každý svod má svou osu a kladný pól. V tomto zjednodušeném modelu vidíme průmět šipky na osu svodu. Když šipka míří ke kladnému pólu, výchylka je kladná. Když míří opačně, je záporná. Při kolmém směru je průmět nulový, i když je samotná šipka dlouhá. Proto z malého napětí v jednom svodu ještě nemůžeme usoudit, že je elektrická aktivita slabá.</p>

<h2>Jak deset elektrod vytvoří dvanáct svodů</h2>
<p><strong>Elektroda</strong> (<i>electrode</i>) je fyzický kontakt s tělem. <strong>Svod</strong> (<i>lead</i>) určuje, které dva potenciály odečítáme a v jakém pořadí. Stejná elektroda tak může vstupovat do výpočtu několika svodů.</p>
<p>Na končetinách jsou čtyři elektrody. Pravou paži označíme R (RA), levou paži L (LA) a levou dolní končetinu F (LL). Jejich potenciály používáme při výpočtu svodů. Čtvrtá elektroda na pravé dolní končetině (RL, N) obvykle pomáhá potlačit souhlasné rušení. Do rovnic svodů přímo nevstupuje. Dalších šest elektrod leží na hrudníku.</p>
<p>Ze tří končetinových potenciálů získáme tři bipolární a tři zesílené unipolární svody. Každá hrudní elektroda přidá jeden další pohled. Celkem tedy dostaneme <strong>3 + 3 + 6 = 12 svodů</strong>. Některé nesou vzájemně odvoditelnou informaci, ale každý ji ukazuje v jiném směru.</p>

<h2>Einthovenův trojúhelník</h2>
<p>Pomyslným spojením obou paží a levé dolní končetiny vznikne trojúhelník. Jeho strany představují tři bipolární končetinové svody (<i>bipolar limb leads</i>). U každého odečítáme potenciál záporné elektrody od potenciálu kladné. Písmena v rovnicích teď označují potenciály naměřené ve stejném okamžiku.</p>
${einthovenFigure}
<p>Z R do F se dostaneme přímo po straně II, nebo přes L po stranách I a III. Při součtu se potenciál L vyruší. Tak vzniká <strong>Einthovenův zákon</strong>.</p>
<p class="equation">I + III = (L − R) + (F − L) = F − R = II</p>
<p><strong>Příklad.</strong> V jednom okamžiku naměříme ve svodu I hodnotu +0,6 mV a ve svodu II hodnotu +0,4 mV. Svod III tedy ukáže 0,4 − 0,6 = −0,2 mV. Záporné znaménko říká, že potenciál na levé noze je v tu chvíli nižší než na levé paži. Vždy porovnáváme stejný časový okamžik. Vrcholy v různých svodech mohou nastat v různý čas.</p>

<h2>Goldbergerovy svody a šest os</h2>
<p>Co změnit, když chceme pohled směrem k jedné končetině místo podél strany trojúhelníku? Zvolenou končetinu použijeme jako kladný pól a za referenci vezmeme průměr potenciálů zbývajících dvou. Tak vznikají Goldbergerovy zesílené unipolární svody (<i>augmented limb leads</i>).</p>
<p class="equation">aVR = R − (L + F)/2<br>aVL = L − (R + F)/2<br>aVF = F − (R + L)/2</p>
<p>Slovo unipolární označuje jednu průzkumnou elektrodu. Druhý pól pořád potřebujeme, jen ho vytváříme výpočtem. Písmeno „a“ znamená <i>augmented</i>. Vynecháním průzkumné elektrody z průměru získáme o polovinu větší napětí než při použití průměru všech tří potenciálů.</p>
<p>Když všech šest os posuneme do společného středu a zachováme jejich směr, vznikne <strong>Bayleyho hexaxiální systém</strong> (<i>hexaxial reference system</i>). Ukazuje elektrickou aktivitu ve frontální rovině, tedy při pohledu zepředu.</p>
<figure>
<svg viewBox="-180 -175 360 350" role="img" aria-label="Kladné směry os ve frontální rovině. I nula stupňů, II 60, III 120, aVL minus 30, aVR minus 150 a aVF 90 stupňů.">
<circle r="104" fill="none" stroke="var(--line)"/>
<g fill="currentColor" text-anchor="middle">${frontal}</g><circle r="4" fill="currentColor"/></svg>
<figcaption>Plná šipka ukazuje kladný směr, přerušovaná čára záporný. Vektor mířící dolů ve směru aVF je kolmý na svod I. V aVF proto čekáme velkou kladnou výchylku a v I téměř nulovou.</figcaption>
</figure>
<p><a href="#svody/6/skripta">Vyzkoušet průměty v laboratoři svodů →</a></p>

<h2>Hrudní svody a Wilsonova svorka</h2>
<p>Zepředu těžko rozlišíme, jak velká část vektoru míří dopředu nebo dozadu. Proto doplňujeme šest hrudních svodů (<i>precordial leads</i>), které sledují srdce především v horizontální rovině. Představ si příčný řez hrudníkem a pohled shora.</p>
<p>Všechny hrudní svody používají stejnou referenci, <strong>Wilsonovu centrální svorku</strong> (<i>Wilson central terminal</i>). Její potenciál W = (R + L + F)/3 se mění s časem. Slouží jako společná vztažná hodnota. Například svod V1 zaznamená potenciál první hrudní elektrody zmenšený o W.</p>
<p>V1 a V2 leží ve čtvrtém mezižebří po stranách hrudní kosti, V1 vpravo a V2 vlevo. V4 leží v pátém mezižebří vlevo na čáře vedené středem klíční kosti. Polohu V3 pak určíme v polovině spojnice V2 a V4. Ve stejné výšce jako V4 pokračujeme k V5 na přední a V6 na střední podpažní čáře. Od V1 k V6 se tím pohled postupně přesouvá od pravého okraje hrudní kosti k levému boku.</p>

<h2>Od časové křivky k prostorové smyčce</h2>
<p>Na klasickém EKG čteme vodorovně čas a svisle napětí. <strong>Vektorkardiografie</strong> (<i>vectorcardiography</i>, VCG) sleduje, kam se během času pohybuje hrot srdečního vektoru. Představ si, že v každém okamžiku začíná šipka ve stejném bodě a její hrot zanechává stopu.</p>
<h2>Jak Frank získá tři prostorové složky</h2>
<p><strong>Frankův ortogonální svodový systém</strong> snímá sedm elektrod. Pět leží v jedné příčné rovině, v původním rutinním postupu ve výšce pátého mezižebří u sterna. H je vzadu na šíji v úrovni horní linie ramen, v originálu asi 1 cm vpravo od zadní střední čáry. F je na levém bérci mezi kolenem a kotníkem.</p>
${frankElectrodesFigure}
<p>Kolmé spojnice tří dvojic elektrod na povrchu těla samy nezaručí kolmé měřicí směry uvnitř hrudníku. Na odezvě se podílí poloha srdce, tvar hrudníku a vedení proudů tkáněmi. Frank přidal další místa snímání, aby mohl jejich potenciály kombinovat a omezit vliv rozdílů mezi lidmi. Například pro X bere vážený průměr z A a C proti I. Menší příspěvek C pomáhá natočit výsledný měřicí směr k příčné ose. Po vyrovnání citlivosti má například svod X tvar 0,610·V<sub>A</sub> + 0,171·V<sub>C</sub> − 0,781·V<sub>I</sub>. Společný posun všech tří potenciálů se díky součtu vah nula odečte.</p>
<p>Odpory ve vstupních větvích určují váhy jednotlivých potenciálů. <strong>Bočníky</strong> paralelně mezi výstupy pro X a Y tvoří s výstupními odpory sítě děliče. Zeslabí tyto dva citlivější svody na úroveň Z. Cílem je, aby stejně velký vektor postupně natočený do směru každé osy dával přibližně stejně velkou výchylku. Nastavení směrů zajišťují váhy elektrod a vyrovnání velikostí bočníky.</p>
<p class="equation">7 potenciálů → vážené rozdíly → vyrovnané složky X, Y, Z</p>
<p><strong>Znaménka podle původního Frankova systému.</strong> +X míří k levé straně pacienta, +Y k nohám a +Z k zádům. Malmivuo a Plonsey používají jiné názvy os a odlišnou orientaci některých z nich. Ve všech obrázcích zde platí uvedené Frankovy směry.</p>
<p>V každém okamžiku dávají X, Y a Z souřadnice jediného bodu. Spojením bodů v časovém pořadí vznikne prostorová smyčka. V každém průmětu zachováme dvě souřadnice. Nejvýraznější bývá smyčka QRS při depolarizaci komor. Menší smyčka P zachycuje depolarizaci síní a smyčka T repolarizaci komor. Repolarizace síní se zpravidla překrývá s výraznější aktivitou komor.</p>
${frankVectorFigure}
<p>Standardní dvanáctisvodové EKG používá deset elektrod a ukazuje dvanáct napěťových průběhů v čase, včetně místních pohledů z hrudníku. Frankův systém kombinuje sedm snímacích elektrod do tří přibližně kolmých a stejně citlivých složek pro rekonstrukci prostorové smyčky.</p>
<p>Na začátku jsme porovnávali tři různé výchylky v jednom okamžiku. Ve vektorkardiogramu témuž okamžiku odpovídá jediný bod prostorové smyčky. Spojnice počátku s tímto bodem nám vrátí původní šipku.</p>

<section><h2>Osnova ústní odpovědi · 7 minut</h2>
<ol>
<li><strong>1 min · Princip.</strong> Odliš elektrodu od svodu. Na jednom vektoru vysvětli znaménko a velikost průmětu.</li>
<li><strong>1 min · Einthoven.</strong> Nakresli trojúhelník, označ polaritu a odvoď II = I + III.</li>
<li><strong>1½ min · Goldberger.</strong> Sestav aVF, vysvětli zesílení a doplň šest os ve frontální rovině.</li>
<li><strong>1½ min · Hrudní svody.</strong> Popiš V1–V6, Wilsonovu svorku a horizontální rovinu. Sečti elektrody a svody.</li>
<li><strong>2 min · Vektorkardiografie.</strong> Vysvětli Frankových sedm elektrod, odporovou síť, složky X, Y, Z a vznik smyček.</li>
</ol></section>
<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 1, otázka 6. Lead systems and vectorcardiography, snímky 2–17 a 18–24, Frankovo zapojení na snímku 23.<br>
<strong>Doplnění</strong> · Malmivuo a Plonsey, Bioelectromagnetism,
<a href="https://www.bem.fi/book/15/15.htm">kap. 15 – svody EKG</a> a
<a href="https://www.bem.fi/book/16/16.htm">oddíl 16.3.1 – Frankův systém</a>. <a href="https://doi.org/10.1161/01.cir.13.5.737">Frank, Circulation (1956), s. 738 a 741–742</a>.</p>`
};
