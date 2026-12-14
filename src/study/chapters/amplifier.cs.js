export default {
  title: "Instrumentační zesilovač, virtuální zem a DRL",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">Instrumentation amplifier (function, construction, characteristics, virtual ground) and driven right-leg circuit.</p></details>

<h2>Na obou vstupech je skoro totéž</h2>
<p>Představ si, že oba vodiče přivedou na vstup napětí kolem 100 mV a rozdíl mezi nimi je jen 1 mV. Když se oba potenciály v rytmu síťového brumu společně zvednou, rozdíl se při ideálním odečtení nezmění. Obyčejné zesílení jednoho vstupu by zvedlo i jeho velkou rušivou složku. <strong>Instrumentační zesilovač</strong> (<i>instrumentation amplifier</i>, INA) vybere malý rozdíl přímo na vstupu měřicího řetězce.</p>
<p>Napětí u₊ a u₋ měříme vůči stejnému uzlu. <strong>Rozdílové napětí</strong> (<i>differential-mode voltage</i>) je rozdíl vstupů a <strong>souhlasné napětí</strong> (<i>common-mode voltage</i>) je jejich průměr. Jeden vstup je o polovinu rozdílu nad průměrem, druhý o stejnou hodnotu pod ním.</p>
<p class="equation">u<sub>d</sub> = u₊ − u₋<br>u<sub>cm</sub> = (u₊ + u₋)/2</p>
<p>Všechna tato napětí jsou ve voltech. Do u<sub>d</sub> patří i rozdílové rušení nebo rozdíl půlčlánkových napětí elektrod. Zesilovač vybírá způsob, jakým se napětí objeví na vstupech. O jeho biologickém původu rozhodují podmínky snímání.</p>

<h2>Tři operační zesilovače ve dvou stupních</h2>
<p>První dva operační zesilovače (OZ, <i>operational amplifiers</i>) snímají přes neinvertující vstupy. Mají vysokou <strong>vstupní impedanci</strong> (<i>input impedance</i>) a odebírají z elektrod velmi malý proud. Tím snižují úbytky na jejich kontaktních impedancích. Současně poskytují nízkoimpedanční výstupy a proud do odporů následujícího stupně dodávají samy. Tyto odpory tedy přímo nezatěžují elektrody.</p>
<figure id="zapojeni-ina">
<svg viewBox="0 0 416 304" role="img" aria-label="OZ1 přijímá u minus, OZ2 u plus, oba na neinvertujících vstupech. Každý má odpor Rf z výstupu na invertující vstup a mezi invertujícími vstupy je RG. Horní výstup a vede přes R3 na minus OZ3, dolní b přes R3 na plus. Z minus vede R4 na výstup, z plus R4 na Vref.">
<g stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round">
<path d="M75 26v74l57-37Z M75 205v74l57-37Z M324 121v74l57-37Z"/>
<path d="M30 45h45M30 260h45 M75 81H62v49m0 43v51h13
M132 63h38v-51h-20m-43 0H62v69
M132 242h38v51h-20m-43 0H62v-69
M170 63h25v77h16m42 0h71
M170 242h25v-66h16m42 0h71
M278 140V93h23m42 0h50v65
M278 176v47h23m42 0h42
M381 158h23"/>
<rect x="54" y="130" width="16" height="43"/><rect x="107" y="4" width="43" height="16"/><rect x="107" y="285" width="43" height="16"/>
<rect x="211" y="132" width="42" height="16"/><rect x="211" y="168" width="42" height="16"/>
<circle cx="27" cy="45" r="3"/><circle cx="27" cy="260" r="3"/><circle cx="388" cy="223" r="3"/><circle cx="407" cy="158" r="3"/>
<rect x="301" y="85" width="42" height="16"/><rect x="301" y="215" width="42" height="16"/>
</g>
<g fill="currentColor" font-size="17">
<circle cx="62" cy="81" r="3"/><circle cx="62" cy="224" r="3"/><circle cx="170" cy="63" r="3"/><circle cx="170" cy="242" r="3"/><circle cx="278" cy="140" r="3"/><circle cx="278" cy="176" r="3"/><circle cx="393" cy="158" r="3"/>
<text x="7" y="50">u₋</text><text x="7" y="265">u₊</text>
<text x="79" y="50">+</text><text x="79" y="86">−</text>
<text x="79" y="229">−</text><text x="79" y="265">+</text>
<text x="328" y="145">−</text><text x="328" y="181">+</text>
<text x="91" y="68" font-size="13">OZ1</text><text x="91" y="247" font-size="13">OZ2</text><text x="338" y="163" font-size="13">OZ3</text>
<text x="120" y="40">R<tspan baseline-shift="sub" font-size="12">f</tspan></text>
<text x="120" y="275">R<tspan baseline-shift="sub" font-size="12">f</tspan></text>
<text x="21" y="157">R<tspan baseline-shift="sub" font-size="12">G</tspan></text>
<text x="177" y="53">a</text><text x="177" y="232">b</text>
<text x="221" y="124">R₃</text><text x="221" y="204">R₃</text>
<text x="311" y="76">R₄</text><text x="311" y="248">R₄</text>
<text x="351" y="210">V<tspan baseline-shift="sub" font-size="12">ref</tspan></text>
<text x="398" y="148">u<tspan baseline-shift="sub" font-size="12">o</tspan></text>
</g></svg>
<figcaption>Najdi zápornou zpětnou vazbu od výstupu každého OZ k jeho vstupu −. Odpor R<sub>G</sub> spojuje dva invertující uzly prvního stupně. Plné tečky označují vodivé uzly, prázdné kruhy vnější svorky. OZ3 odečte výstup a od výstupu b a přičte pracovní referenci V<sub>ref</sub>. Obrázek slouží k výkladu funkce obvodu.</figcaption>
</figure>
<p>Záporná zpětná vazba udržuje na invertujících vstupech prvních dvou OZ prakticky stejná napětí jako na jejich neinvertujících vstupech. Při shodných vstupních napětích je úbytek na R<sub>G</sub> nulový. Výstupy a a b proto sledují společnou změnu se zesílením jedna. Při rozdílu vstupů teče přes R<sub>G</sub> proud o velikosti |u<sub>d</sub>|/R<sub>G</sub> v ampérech. Proud prochází i oběma odpory R<sub>f</sub>. Jejich úbytky zvětší rozdíl mezi a a b. Třetí OZ je <strong>diferenční stupeň</strong> (<i>difference amplifier</i>). Odečte b − a a v ideálním případě tím zruší vše, co je na obou výstupech stejné.</p>
<p class="equation">b − a = (1 + 2R<sub>f</sub>/R<sub>G</sub>) · u<sub>d</sub><br>
u<sub>o</sub> − V<sub>ref</sub> = (R₄/R₃) · (b − a)</p>
<p>a, b, u<sub>o</sub> a V<sub>ref</sub> jsou napětí ve voltech. R<sub>f</sub> jsou dva shodné odpory zpětné vazby vstupních OZ, R<sub>G</sub> nastavuje jejich rozdílové zesílení a páry R₃ a R₄ nastavují zesílení výstupního stupně. Všechny odpory jsou v ohmech a jejich poměry jsou bezrozměrné. Celkové ideální zesílení je součin zesílení obou stupňů, tedy (1 + 2R<sub>f</sub>/R<sub>G</sub>) · R₄/R₃. Pokud R<sub>G</sub> odpojíme, vstupní OZ se stanou sledovači napětí i pro rozdílovou složku.</p>

<h2>Konečné potlačení souhlasného napětí</h2>
<p><strong>CMRR</strong> (<i>common-mode rejection ratio</i>) porovnává, kolikrát se na výstupu projeví volt rozdílového napětí proti voltu souhlasného napětí. A<sub>d</sub> je rozdílové a A<sub>cm</sub> souhlasné napěťové zesílení, obě ve V/V. Používáme velikost poměru a vyjadřujeme ji v decibelech.</p>
<p class="equation">CMRR<sub>dB</sub> = 20 log₁₀ |A<sub>d</sub>/A<sub>cm</sub>|</p>
<p><strong>Příklad.</strong> Nechť u₊ = 100,5 mV a u₋ = 99,5 mV. Dostaneme u<sub>d</sub> = 1 mV a u<sub>cm</sub> = 100 mV. Při A<sub>d</sub> = 100 by užitečná výstupní výchylka vůči V<sub>ref</sub> byla 100 mV. CMRR 80 dB znamená poměr 10 000, takže |A<sub>cm</sub>| = 100/10 000 = 0,01. Souhlasná složka se projeví výstupní chybou o velikosti 1 mV, po přepočtu na vstup 10 µV. V tomto příkladu jde o 1 % užitečné výchylky. Výpočet platí v lineárním rozsahu zesilovače a pro CMRR na frekvenci uvažovaného rušení.</p>
<p>Při nepřesném poměru R₄/R₃ v jedné větvi se OZ3 oběma vstupy zabývá s různou vahou. Pak zůstane část signálu i při a = b. Jiná chyba vznikne už před zesilovačem. Různé impedance kontaktů spolu s konečnou impedancí vstupů a kapacitami kabelů zeslabí původně souhlasné napětí na každé straně jinak. Vzniklý rozdíl zesílí i ideální INA. Právě proto mají vedle vysokého CMRR obvodu smysl vysoká vstupní impedance a podobné impedance elektrod. Ani vysoké CMRR samo nezajistí měření, pokud velké souhlasné napětí posune vstupy mimo pracovní rozsah. Při porovnání zesilovačů sleduj, při jakém zesílení a frekvenci výrobce CMRR uvádí. Pro potlačení síťového brumu je důležitá hodnota kolem 50 Hz.</p>

<h2>Virtuální zem jako pracovní střed</h2>
<p>Na snímcích 38–41 znamená <strong>virtuální zem</strong> (<i>virtual ground</i>) stabilní nenulovou referenci. Při jednopólovém napájení ji lze vytvořit odporovým děličem s vyrovnávacím OZ, který udrží tuto úroveň při zatížení. Volba V<sub>ref</sub> přibližně v polovině napájení dá prostor kladným i záporným výchylkám EKG vůči referenci. Pojem <i>virtuální zkrat</i> u OZ popisuje přibližnou rovnost napětí vstupů při záporné zpětné vazbě a má jiný význam.</p>
<figure>
<svg viewBox="0 0 360 142" role="img" aria-label="Napájecí rozsah 0 až 3,3 voltu. Křivka je soustředěná kolem pracovní reference 1,65 voltu a kmitá nahoru i dolů.">
<path d="M105 23H342M105 119H342" stroke="var(--line)" stroke-width="2"/>
<path d="M105 71H342" stroke="var(--muted)" stroke-dasharray="4 4"/>
<path d="M105 71h30q7-11 14 0h17l6 9 9-45 8 55 6-19h24q18-20 36 0h87" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
<g fill="currentColor"><text x="14" y="28">3,3 V</text><text x="14" y="76">1,65 V</text><text x="14" y="124">0 V</text><text x="259" y="60">V<tspan baseline-shift="sub" font-size="11">ref</tspan></text></g>
</svg>
<figcaption>Výchylka pod přerušovanou čáru je záporná vzhledem k V<sub>ref</sub>. Její absolutní napětí vůči obvodové zemi může být stále kladné. Od napájecích mezí musí obvodu zbývat pracovní rezerva.</figcaption>
</figure>
<p><strong>Zem obvodu</strong> (GND) je zvolený nulový uzel elektroniky. <strong>Ochranné uzemnění</strong> (PE) je součást ochrany elektrického zařízení. <strong>Referenční elektroda</strong> představuje kontakt s tělem. Podle konstrukce může definovat pracovní potenciál těla přes pasivní vazbu nebo sloužit k aktivní korekci (například RL u DRL). Vztažný potenciál samotného svodu může být naproti tomu složený z měřicích elektrod, jako je Wilsonova svorka. V<sub>ref</sub> na schématu označuje referenci uvnitř elektroniky.</p>

<h2>Jak DRL zmenší souhlasné napětí už na vstupu</h2>
<p><strong>Driven Right Leg</strong> (DRL, někdy RLD) využívá toho, že průměr dvou symetricky zesílených vstupů zachovává souhlasnou složku a protisměrné rozdílové příspěvky se v něm vyruší. Stejné odpory R<sub>S</sub> přivedou oba bufferované signály do sumačního členu. Sumační uzel invertujícího OZ je zpětnou vazbou udržovaný na V<sub>ref</sub>. Proudy dvěma stejnými odpory se sčítají, takže výstup reaguje na odchylku průměru obou napětí od V<sub>ref</sub>. Když se průměr zvedne, jeho výstup klesne. Přes elektrodu RL se výstup projeví na potenciálu těla a posune vstupní napětí opačným směrem, čímž se uzavře <strong>záporná zpětná vazba</strong> (<i>negative feedback</i>).</p>
<figure id="zapojeni-drl">
<svg viewBox="0 0 360 292" role="img" aria-label="Výstupy vstupních zesilovačů a a b vedou ze dvou svorek přes stejné odpory RS na minus DRL. Odpor RF spojuje uzel minus s výstupem. Plus je připojen přímo na Vref. Výstup přes RP a elektrodu RL ovlivňuje potenciál těla. Dvě přerušované šipky od těla k a a b představují zpětné snímání.">
<defs><marker id="drl-sensing-tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--chart-blue)"/></marker></defs>
<g stroke="currentColor" stroke-width="1.9" fill="none" stroke-linejoin="round">
<path d="M193 83V167L262 125Z M70 73H91M131 73h22v33H193M70 111H91M131 111h22v-5
M171 106V36H213M255 36h31v89M262 125H327V153M327 195v57h-43M160 144h33"/>
<rect x="91" y="65" width="40" height="16"/><rect x="91" y="103" width="40" height="16"/>
<rect x="213" y="28" width="42" height="16"/><rect x="319" y="153" width="16" height="42"/>
<circle cx="66" cy="73" r="4"/><circle cx="66" cy="111" r="4"/><circle cx="156" cy="144" r="4"/>
<rect x="128" y="231" width="156" height="42" rx="8" fill="var(--accent-surface)"/>
</g>
<g fill="none" stroke="var(--chart-blue)" stroke-width="1.8" stroke-dasharray="4 4">
<path d="M128 252H25V73H59" marker-end="url(#drl-sensing-tip)"/>
<path d="M25 111H59" marker-end="url(#drl-sensing-tip)"/>
</g>
<g fill="currentColor" font-size="16">
<circle cx="153" cy="106" r="3.1"/><circle cx="171" cy="106" r="3.1"/><circle cx="286" cy="125" r="3.1"/>
<circle cx="302" cy="252" r="4.3" fill="var(--card)" stroke="currentColor" stroke-width="1.6"/>
<text x="66" y="61" text-anchor="middle">a</text><text x="66" y="136" text-anchor="middle">b</text>
<text x="111" y="58" text-anchor="middle">R<tspan baseline-shift="sub" font-size="11">S</tspan></text>
<text x="111" y="96" text-anchor="middle">R<tspan baseline-shift="sub" font-size="11">S</tspan></text>
<text x="234" y="19" text-anchor="middle">R<tspan baseline-shift="sub" font-size="11">F</tspan></text>
<text x="201" y="111">−</text><text x="201" y="149">+</text><text x="222" y="130" font-size="14">DRL</text>
<text x="145" y="149" text-anchor="end">V<tspan baseline-shift="sub" font-size="11">ref</tspan></text>
<text x="311" y="181" text-anchor="end">R<tspan baseline-shift="sub" font-size="11">P</tspan></text>
<text x="302" y="238" text-anchor="middle">RL</text><text x="206" y="257" text-anchor="middle">Potenciál těla</text>
<text x="39" y="185" fill="var(--chart-blue)" font-size="14">Snímání přes elektrody</text>
<text x="39" y="204" fill="var(--chart-blue)" font-size="14">a vstupní OZ</text>
</g></svg>
<figcaption><strong>Dvě zpětné vazby.</strong> R<sub>F</sub> vede z výstupu na invertující vstup OZ a uzavírá místní vazbu. Sériový R<sub>P</sub> omezuje proud do elektrody RL. Přerušované šipky vyjadřují návrat změny potenciálu těla do obou měřicích větví. Jde o výukové schéma principu. Zapojení pro připojení k člověku vyžaduje samostatný návrh ochrany, izolace a ověření stability.</figcaption>
</figure>
<p class="equation">u<sub>DRL</sub> − V<sub>ref</sub> = −(2R<sub>F</sub>/R<sub>S</sub>) · [(a + b)/2 − V<sub>ref</sub>]</p>
<p>Vztah platí pro ideální OZ a dva stejné R<sub>S</sub>. Při růstu průměru se výstup pohne opačně. Vliv R<sub>P</sub>, kontaktu s tělem a frekvence se promítá do zisku celé vnější smyčky.</p>
<p>DRL snižuje souhlasné napětí, které musí potlačit INA, a tím i množství rušení, jež se při nerovných impedancích může změnit na rozdílové. Účinek závisí na frekvenci, zesílení a stabilitě smyčky. Skutečný přístroj musí řešit i omezení proudu a elektrickou bezpečnost pacientské části. Už vzniklé rozdílové rušení, například skok u jedné elektrody, vyžaduje řešení u zdroje.</p>
<p><a href="#snimani/9/skripta">Sledovat souhlasný signál a DRL v laboratoři snímání →</a></p>

<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 1, otázka 9. ECG acquisition, snímky 15–26, 34–41 a 60.<br>
<strong>Doplnění</strong> · Analog Devices, <a href="https://www.analog.com/media/en/technical-documentation/data-sheets/ad8220.pdf#page=25">AD8220 – příklad řetězce a DRL</a>. Texas Instruments, <a href="https://www.ti.com/lit/an/sbaa188b/sbaa188b.pdf">Improving Common-Mode Rejection Using the Right-Leg Drive Amplifier</a>, zejména schémata vazeb a smyčky na s. 4–6.</p>
<section><h2>Osnova ústní odpovědi · 7 minut</h2>
<ol>
<li><strong>1 min · Dva vstupy.</strong> Uveď rozdíl a průměr napětí a vysvětli, proč užitečný rozdíl vybíráme už na vstupu.</li>
<li><strong>2 min · Tři OZ.</strong> Nakresli vstupní stupeň s R<sub>G</sub> a diferenční výstup. Vysvětli vysokou vstupní impedanci a nastavení zesílení.</li>
<li><strong>1½ min · CMRR.</strong> Napiš vztah v dB, spočítej příklad a rozliš chybu odporových poměrů od nevyvážených kontaktů.</li>
<li><strong>1 min · Reference.</strong> Vysvětli pracovní střed napájení, GND, ochrannou zem a úlohu referenční elektrody.</li>
<li><strong>1½ min · DRL.</strong> Popiš snímání průměru, inverzi a uzavření záporné zpětné vazby přes tělo.</li>
</ol></section>`
};
