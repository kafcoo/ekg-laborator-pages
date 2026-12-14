export default {
  title: "Převodní systém srdce a centra automacie",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">The conduction system of the heart, its anatomy and physiology. Heart pacemakers and heart rates.</p></details>

<h2>Proč na pořadí záleží</h2>
<p>Aby komory účinně vypudily krev, musí být nejdřív naplněné. Síně proto dostanou pokyn ke stahu dřív a obě komory se aktivují krátce po nich. Tuto posloupnost vytváří <strong>převodní systém srdce</strong> (<i>cardiac conduction system</i>). Je tvořen specializovanými srdečními svalovými buňkami. Některé umějí vzruch samy vytvořit, jiné ho rychle rozvádějí a další jeho šíření na správném místě zpomalují. Vzruch je změna napětí na membráně buněk, která se přenáší na sousední buňky. Když dorazí k pracovnímu myokardu, jeho elektrická aktivace spustí s malým zpožděním mechanický stah.</p>

<h2>Od sinoatriálního uzlu přes obě síně</h2>
<p><strong>Sinoatriální uzel</strong> (<i>sinoatrial node</i>, SA) leží vysoko v pravé síni u ústí horní duté žíly. Jeho buňky se po každém vzruchu postupně samy přibližují k prahovému napětí. Tento pomalý vzestup membránového potenciálu se označuje jako spontánní diastolická depolarizace (<i>spontaneous diastolic depolarization</i>). Po dosažení prahu vznikne nový vzruch a přenese se na okolní svalovinu. Díky této <strong>automacii</strong> (<i>automaticity</i>) srdce vytváří rytmus samo. Autonomní nervový systém upravuje jeho rychlost. Sympatikus dosažení prahu urychluje, parasympatikus prostřednictvím bloudivého nervu rytmus zpomaluje.</p>
<p>Vzruch ze SA uzlu se šíří myokardem pravé síně. Do levé síně přechází zejména <strong>Bachmannovým svazkem</strong> (<i>Bachmann’s bundle</i>), širokým svalovým spojením v horní přední části síní. Díky tomu se aktivují obě síně s malým časovým odstupem. Směrem k atrioventrikulárnímu uzlu přednáška popisuje tři <strong>internodální dráhy</strong> (<i>internodal pathways</i>): přední Jamesovu, střední Wenckebachovu a zadní Thörelovu. V lidském srdci je vhodné chápat je jako tradičně popisované přednostní směry vedení síňovou svalovinou. Jejich vymezení jako samostatných svazků specializovaných buněk je sporné.</p>

<h2>Brána mezi síněmi a komorami</h2>
<p><strong>Atrioventrikulární uzel</strong> (<i>atrioventricular node</i>, AV) leží nízko v pravé síni při přepážce, v blízkosti ústí koronárního sinu a septálního cípu trojcípé chlopně. Šíření signálu se v něm zpomalí. Buňky jsou menší a jejich elektrické propojení i průběh depolarizace se liší od rychle vedoucích vláken komor. Čas získaný pomalým převodem dovolí síním dokončit stah a doplnit komory před jejich systolou. Uzel při velmi rychlé síňové aktivitě také omezuje počet vzruchů, které se mohou převést dál.</p>
<p>Vazivový skelet kolem chlopenních otvorů elektricky odděluje pracovní svalovinu síní a komor. Normální spojení tvoří převodní osa <strong>AV uzel–Hisův svazek</strong>. Uzel vzruch přebírá a zpomaluje, pronikající část Hisova svazku (<i>bundle of His</i>) jej vede skrz vazivovou bariéru k horní části mezikomorové přepážky. Odtud už může pokračovat organizovaně do obou komor. U některých lidí existuje navíc přídatná dráha (<i>accessory pathway</i>), která může převést vzruch mimo fyziologickou trasu.</p>

<h2>Rychlé rozvedení vzruchu po komorách</h2>
<figure>
<svg viewBox="0 0 330 292" role="img" aria-label="Pohled zepředu na otevřené srdce. SA uzel u horního okraje pravé síně aktivuje obě síně a vzruch dosáhne AV uzlu nízko při přepážce. Odtud Hisův svazek projde vazivovou rovinou a dělí se na pravé a levé Tawarovo raménko. Purkyňova síť vede aktivaci k pracovnímu myokardu obou komor.">
<defs><marker id="conduction-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>
<path d="M47 120Q15 102 37 53Q55 21 135 49L149 63Q192 27 241 51Q272 71 251 120Z" fill="var(--plot)" stroke="var(--muted)"/>
<path d="M50 132Q70 203 194 252C251 277 287 245 269 192L250 132Z" fill="var(--plot)" stroke="var(--muted)"/>
<path d="M149 63V120M149 132Q152 195 210 257" fill="none" stroke="var(--muted)" stroke-dasharray="4 4"/>
<path d="M30 126H264" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 4"/>
<g fill="currentColor">
<text x="35" y="23">Pravá síň</text><text x="188" y="23">Levá síň</text>
<text x="36" y="86">SA</text><text x="157" y="116">AV</text><text x="175" y="146">His</text>
<text x="67" y="169">Pravé</text><text x="178" y="164">Levé</text>
<text x="251" y="178" font-size="13">LAF</text><text x="270" y="216" font-size="13">LPF</text>
<text x="166" y="283" text-anchor="middle">Purkyňova vlákna</text>
</g>
<g fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#conduction-tip)">
<path d="M56 59Q122 38 210 67"/>
<path d="M57 63Q79 94 138 106" stroke-dasharray="4 4"/>
<path d="M150 109V151"/>
<path d="M151 151Q136 178 166 221Q125 215 107 190"/>
<path d="M196 205Q211 166 248 181"/><path d="M196 205Q226 250 260 219"/>
</g>
<path d="M151 151Q176 178 196 205M144 209L128 205M131 207L120 213M118 201L101 200M215 179L220 170M226 177L233 170M221 231L217 241M235 237L239 245" fill="none" stroke="var(--accent)" stroke-width="1.5"/>
<g fill="var(--accent)"><circle cx="54" cy="61" r="5"/><circle cx="150" cy="107" r="5"/></g>
</svg>
<figcaption>Při pohledu zepředu je pravá strana člověka vlevo na obrázku. Horní oblouk ukazuje převod do levé síně přes Bachmannův svazek, přerušovaná šipka směr síňové aktivace k AV uzlu. Vodorovná přerušovaná čára vyznačuje vazivovou rovinu. Pod ní se vzruch šíří pravým a levým Tawarovým raménkem. Dvě větve levého raménka představují přední fascikl (LAF) a zadní fascikl (LPF). Krátké koncové větve znázorňují Purkyňovu síť.</figcaption>
</figure>
<p>Hisův svazek se u horní části mezikomorové přepážky dělí na <strong>pravé a levé Tawarovo raménko</strong> (<i>right and left bundle branches</i>). Pravé běží po pravé straně přepážky a rozvádí vzruch do pravé komory. Levé sestupuje po levé straně a v základním členění podle přednášky se dělí na <strong>přední a zadní fascikl</strong> (<i>left anterior and left posterior fascicles</i>). Přední rozvádí aktivaci především do přední a horní oblasti levé komory, zadní převážně do její dolní a zadní oblasti. Prostorové dráhy jsou ve schématu promítnuty do jednoho pohledu. V podrobnějším členění se popisují i septální vlákna nebo septální fascikl.</p>
<p>Na raménka navazuje síť <strong>Purkyňových vláken</strong> (<i>Purkinje fibers</i>) pod endokardem. Vedení v této síti je rychlé, takže se aktivace dostane k mnoha místům komorové stěny během krátké doby. Z vnitřních vrstev pak pokračuje směrem k povrchu. Aktivace začíná mimo jiné v přepážce a brzy zasahuje oblasti u hrotu, odkud se šíří do dalších částí komor. Komory se proto stahují koordinovaně. Pokud se vedení jedním raménkem zablokuje, aktivace jeho oblasti musí dorazit pomaleji z druhé komory přes pracovní myokard. Na EKG se při úplné blokádě raménka typicky mění tvar i šířka QRS.</p>

<h2>Kdo udává rytmus, když první centrum selže</h2>
<p>Podle přednášky počítej s těmito orientačními frekvencemi. SA uzel je <strong>primární centrum</strong> (<i>primary pacemaker</i>) a běžný klidový sinusový rytmus dospělého má přibližně <strong>60–100/min</strong>. <strong>Sekundární centrum</strong> v oblasti AV junkce (AV uzel a přilehlá část převodního systému) může při výpadku vyššího vedení vytvořit junkční únikový rytmus kolem <strong>40–60/min</strong>. <strong>Terciární centrum</strong> v distálním systému His–Purkyňova vlákna může převzít aktivaci komor přibližně při <strong>20–40/min</strong>.</p>
<p>Za běžného rytmu rychlejší SA uzel vyšle další vzruch dřív, než pomalejší centrum dosáhne vlastního prahu. Opakovaná aktivace rychlejším rytmem potlačuje jeho spontánní činnost (<i>overdrive suppression</i>). Pokud sinusový vzruch včas nevznikne nebo se nedostane až do komor, po pauze může zasáhnout nejrychlejší dostupné nižší centrum. Například při úplném AV bloku mohou síně dál sledovat SA uzel, zatímco komory si vytvářejí vlastní pomalejší únikový rytmus. Každý oddíl tedy může v téže chvíli pracovat s jinou frekvencí.</p>
<p>Na povrchovém EKG odpovídá vlna P depolarizaci síní a komplex QRS depolarizaci komor. Interval PR od začátku P do začátku QRS zahrnuje vedení síněmi, zpomalení v AV uzlu i vedení k začátku komorové aktivace. Případná malá vlna Q v některých svodech může vznikat v důsledku počáteční aktivace mezikomorové přepážky. Formulaci na snímku 49 proto zpřesni tak, že Hisův svazek komorovou aktivaci spouští převodem vzruchu dál a povrchové EKG zachytí až výraznější souhrnnou aktivitu komorového myokardu.</p>
<p><a href="#vedeni/4/skripta">Sledovat šíření vzruchu v laboratoři převodního systému →</a></p>

<section><h2>Osnova ústní odpovědi · 7 minut</h2>
<ol>
<li><strong>1 min · Princip.</strong> Vysvětli, proč mají síně předběhnout komory, a odliš elektrickou aktivaci od stahu.</li>
<li><strong>1½ min · Síně.</strong> Najdi SA uzel u horní duté žíly. Popiš vznik vzruchu, Bachmannův svazek a cesty k AV uzlu.</li>
<li><strong>1½ min · AV spojení.</strong> Uveď polohu AV uzlu, význam jeho zpoždění a průchod Hisova svazku vazivovým skeletem.</li>
<li><strong>1½ min · Komory.</strong> Projdi raménka, levé fascikly a Purkyňovu síť. Vysvětli rychlou koordinovanou aktivaci a vztah ke QRS.</li>
<li><strong>1½ min · Automacie.</strong> Uveď 60–100, 40–60 a 20–40/min, vysvětli převahu nejrychlejšího centra a popiš příklad únikového rytmu.</li>
</ol></section>
<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 1, otázka 4. Heart anatomy, snímky 40–43 (koordinace a přehled), 44–48 (síně, AV uzel, rytmy), 49–54 (Hisův svazek, raménka, fascikly a Purkyňova vlákna).<br>
<strong>Doplnění</strong> · <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/19-2-cardiac-muscle-and-electrical-activity">OpenStax, § 19.2 – automacie, vedení a EKG</a>,
<a href="https://journals.physiology.org/doi/full/10.1152/advan.00029.2023">Internodal conduction pathways – přehled anatomických důkazů</a>,
<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6931474/">Left bundle branch block – anatomie fasciklů</a>,
<a href="https://journals.physiology.org/doi/full/10.1152/advan.00105.2016">Cardiac electrophysiology – septální aktivace a vlna Q</a>.</p>`
};
