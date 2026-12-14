const traces = [
  ["Čisté EKG", () => 0],
  ["Síťový brum", t => 4 * Math.sin(2 * Math.PI * 50 * t)],
  ["Kolísání izolinie", t => 10 * Math.sin(2 * Math.PI * 0.6 * t)],
  ["Svalové rušení", t => Math.exp(-((t - 1.06) ** 2) / 0.055) *
    (6 * Math.sin(2 * Math.PI * 26 * t) + 4 * Math.sin(2 * Math.PI * 35 * t))],
  ["Pohyb elektrody", t => t < 0.96 ? 0 : 17 * Math.exp(-(t - 0.96) / 0.24)],
];

function tracePath(offset, interference) {
  return Array.from({ length: 801 }, (_, sample) => {
    const t = sample / 400;
    const phase = t % 0.8;
    const wave = (center, width) => Math.exp(-(((phase - center) / width) ** 2));
    const ecg = 4 * wave(0.13, 0.035) - 4 * wave(0.273, 0.012) +
      23 * wave(0.3, 0.015) - 6 * wave(0.329, 0.016) + 7 * wave(0.52, 0.075);
    return `${sample ? "L" : "M"}${(20 + 160 * t).toFixed(2)} ${(offset - ecg - interference(t)).toFixed(2)}`;
  }).join("");
}

const waveforms = traces.map(([label, interference], index) => {
  const offset = 58 + 68 * index;
  return `<text x="20" y="${offset - 40}">${label}</text>
    <path d="M20 ${offset}H340" stroke="var(--line)"/>
    <path d="${tracePath(offset, interference)}" fill="none" stroke="var(--accent)" stroke-width="1.5"/>`;
}).join("");

const chain = [
  ["Srdce → tkáně → elektrody", "Rozdíl potenciálů na povrchu"],
  ["Instrumentační zesilovač", "Malé zesílení · útlum souhlasné složky"],
  ["Horní propust", "Omezení posunu izolinie a offsetu"],
  ["Další zesílení", "Využití rozsahu převodníku"],
  ["Dolní propust", "Analogové omezení pásma před ADC"],
  ["A/D převodník → digitální záznam", "Vzorkování a kvantování"],
];

export default {
  title: "Snímání EKG a potlačení rušení",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">Useful and disturbing component in ECG recording: origin, characteristic properties (amplitude, frequency, repetitive patterns). Ways to suppress distortions and noise in ECG recording. Block diagram of chaining of amplifiers and filters for ECG acquisition. Noise in ECG and methods of its removal, modification of limb leads in order to suppress noise.</p></details>

<h2>Od elektrické aktivity srdce k napětí na kůži</h2>
<p>Když se srdečním svalem šíří vzruch, sousední oblasti jsou v různých fázích depolarizace a repolarizace. Vznikají proudy a elektrické pole, které se přes vodivé tkáně projeví i na povrchu těla. Dvě elektrody snímají potenciály v různých místech a svod určuje jejich rozdíl a polaritu. Výsledný průběh je souhrnem elektrické aktivity mnoha buněk viděné z určitého směru. Průběh akčního potenciálu jediné buňky vysvětluje <a href="#skripta/5">kapitola 5</a> a směry měření rozebírá <a href="#skripta/6">kapitola 6</a>.</p>
<p>Přednáška ECG acquisition udává typické rozdílové napětí <strong>0,4 až 3 mV</strong> a jako orientační amplitudu vlny R uvádí 1 mV. U stejného člověka se velikost i znaménko výchylky mění podle svodu. Při pravidelném sinusovém rytmu se opakuje sled P–QRS–T. Intervaly mezi stahy i jejich tvar mohou kolísat, proto je EKG kvaziperiodické. Při 60 stazích za minutu se vzor opakuje přibližně jednou za sekundu. To odpovídá 1 Hz, zatímco uvnitř jednotlivého stahu má podle přednášky vlna T výrazné složky kolem 1–2 Hz a komplex QRS kolem 10 Hz i výše. Strmá hrana či drobný zářez vyžaduje k věrnému zachycení také vyšší frekvence.</p>

<h2>Jak poznat, co se do záznamu přimíchalo</h2>
<p>Užitečnou složku tvoří informace o činnosti srdce. <strong>Šum</strong> (<i>noise</i>) zde označuje příměs, která měření zhoršuje, od pravidelného brumu po nepravidelné svalové potenciály. <strong>Artefakt</strong> (<i>artefact</i>) je projev podmínek či chyby snímání, který může připomínat skutečnou změnu EKG. Patří sem například skok po zatažení za kabel nebo zdánlivá změna ST úseku způsobená filtrem. Při posuzování sleduj tvar, čas výskytu a frekvenční obsah. Velikost rušení posuzuj proti signálu v témže místě řetězce. Snímek 25 uvádí u elektromagnetického rušení souhlasné napětí těla až v řádu desítek mV, zatímco užitečný rozdíl mezi elektrodami je v jednotkách mV. Do výsledného svodu se z brumu promítne jen část, která se projeví jako rozdílové napětí nebo projde konečným potlačením zesilovače. I malý brum může skrýt nízkou vlnu P. Kolísání izolinie posuzuj proti výšce úseku ST a špičky EMG či skoky kontaktu proti velikosti QRS. Jejich amplituda závisí na pohybu, svalovém napětí a kvalitě kontaktu, takže ji nelze přiřadit k jedné pevné hodnotě.</p>
<figure>
<svg viewBox="0 0 360 383" role="img" aria-label="Stejné modelové EKG čisté a s brumem, pomalým driftem, svalovou aktivitou a skokem kontaktu. Vodorovná osa 0 až 2 sekundy.">
<g fill="currentColor">${waveforms}
<text x="20" y="376" text-anchor="middle">0</text><text x="180" y="376" text-anchor="middle">1</text><text x="340" y="376" text-anchor="end">2 s</text></g>
<path d="M20 357H340m-320 -4v8m160 -8v8m160 -8v8" fill="none" stroke="var(--muted)"/>
</svg>
<figcaption>Modelové průběhy ve stejném časovém měřítku. Sleduj husté pravidelné zvlnění brumu, pomalý vzestup a pokles izolinie, nepravidelně vypadající úsek svalové aktivity a náhlý skok kontaktu s návratem. Svislé měřítko napětí je ilustrační.</figcaption>
</figure>

<h2>Čtyři časté situace a jejich řešení</h2>
<p><strong>Síťový brum</strong> (<i>power-line interference</i>) má přibližně sinusový průběh, v Evropě kolem 50 Hz, tedy s periodou 20 ms. Ve spektru má úzkou špičku, někdy i harmonické. Elektrické pole sítě se kapacitně váže na tělo a kabely. Změny magnetického toku navíc indukují napětí ve smyčce vodičů. Pomáhá vzdálení zdroje, malé smyčky kabelů, stínění určené výrobcem, podobná impedance kontaktů, instrumentační zesilovač a DRL. Zbylý brum lze potlačit úzkou pásmovou zádrží (<i>notch filter</i>). Zádrž odebere i část EKG kolem 50 Hz a po strmém QRS může dokmitávat.</p>
<p><strong>Kolísání izolinie</strong> (<i>baseline wander</i>) zvedá a snižuje celé stahy. Podle přednášky může zasahovat přibližně do 3 Hz. Při dýchání se hýbe hrudník a mění poloha srdce i vodivost tkání. Pocení a pomalé změny na rozhraní elektrody a kůže přidávají drift. Pomůže rovnoměrný, stabilní kontakt a uvolněná poloha. Při zpracování lze použít horní propust nebo odhadnout pomalu proměnnou izolinii a odečíst ji. Příliš vysoká mez či nevhodná fázová charakteristika horní propusti zkreslí zejména ST úsek a vlnu T. I odhad izolinie může zasáhnout užitečný signál, pokud vychází ze špatně určených klidových bodů.</p>
<p><strong>Svalové rušení</strong> (<i>electromyographic noise</i>, EMG) vzniká při aktivaci kosterních svalů, například při třesu, zaťaté pěsti nebo zátěži. V čase má podobu nepravidelných rychlých výchylek, často v ohraničených shlucích. Spektrum je široké a překrývá P–QRS–T. V ukázkách přednášky má při klidovém snímání výraznější obsah nad 100 Hz, při zátěži může zasahovat už od oblasti kolem 10 Hz. Pomáhá pohodlná poloha s podepřenými končetinami nebo vhodná volba zátěže. Dolní propust vyhladí část EMG, současně sníží vrchol R a vyhladí ostré detaily. Průměrování podobných stahů omezí náhodnou příměs za cenu ztráty informací o jednotlivých stazích.</p>
<p><strong>Pohybový artefakt</strong> (<i>motion artefact</i>) může začít skokem či špičkou a skončit pozvolným ustálením. Tahem za kabel nebo posunem elektrody se mění kontaktní impedance i napětí rozhraní. Pomalá část se promítne do driftu, rychlá hrana má široké spektrum a může zasáhnout i oblast kolem 1–15 Hz nebo se vydávat za vrchol R. Stabilní podložka elektrody a zajištěný kabel omezí příčinu. Při ztrátě kontaktu či oříznutí průběhu má smysl po úpravě podmínek pořídit nový záznam. Silná filtrace skoku může potlačit i QRS a interpolace poskytne jen odhad. Podobně může krátký impulz z okolního výkonového zařízení znehodnotit část stahu.</p>
<figure>
<svg viewBox="0 0 360 170" role="img" aria-label="Schematický překryv na logaritmické ose. Drift zasahuje do nízké oblasti EKG, brum leží na 50 Hz uvnitř pásma, EMG pokrývá širokou oblast.">
<g stroke-width="5" stroke-linecap="round">
<path d="M112 29H284" stroke="var(--accent)"/><path d="M95 56H200" stroke="var(--chart-blue)"/>
<path d="M260 74v18" stroke="var(--chart-blue)"/><path d="M225 109H330" stroke="var(--chart-blue)" stroke-dasharray="6 5"/>
</g>
<path d="M101 50l-7 6 7 6" fill="none" stroke="var(--chart-blue)" stroke-width="2.5"/>
<path d="M95 133H333m-206 -4v8m49 -8v8m49 -8v8m35 -8v8m34 -8v8" stroke="var(--muted)" fill="none"/>
<g fill="currentColor"><text x="16" y="34">EKG</text><text x="16" y="61">Drift</text><text x="16" y="88">Brum</text><text x="16" y="114">EMG</text>
<g text-anchor="middle"><text x="127" y="154">0,1</text><text x="176" y="154">1</text><text x="225" y="154">10</text><text x="260" y="154">50</text><text x="294" y="154">250</text></g><text x="332" y="154">Hz</text></g>
</svg>
<figcaption>Orientační rozsahy na logaritmické ose, bez údaje o amplitudě. Všimni si, že čára brumu leží uvnitř pásma EKG. Drift zasahuje i pod levou hranici obrázku a rozsah EMG se mění s podmínkami. Rozhraní mezi užitečným signálem a rušením proto nelze vést jedinou frekvenční hranicí.</figcaption>
</figure>

<h2>Proč na pořadí bloků záleží</h2>
<figure>
<svg viewBox="0 0 360 417" role="img" aria-label="Řetězec od těla a elektrod přes instrumentační zesilovač, horní propust, další zesílení a analogovou dolní propust do A/D převodníku. Z horní části vstupního stupně vede větev přes DRL zpět k tělu.">
<g text-anchor="middle" fill="currentColor">${chain.map(([label, detail], i) => {
  const y = 8 + i * 70;
  return `<rect x="21" y="${y}" width="${i < 2 ? 257 : 318}" height="51" rx="8" fill="var(--accent-surface)" stroke="var(--line)"/>
  <text x="${i < 2 ? 150 : 180}" y="${y + 20}" font-size="17">${label}</text><text x="${i < 2 ? 150 : 180}" y="${y + 39}" fill="var(--muted)" font-size="${i < 2 ? 13 : 15}">${detail}</text>
  ${i < chain.length - 1 ? `<path d="M${i === 0 ? 150 : 180} ${y + 55}v10m-4 -4 4 4 4 -4" stroke="var(--accent)" stroke-width="2" fill="none"/>` : ""}`;
}).join("")}</g>
<path d="M278 105H317V82M317 53V34H280m7-5-7 5 7 5" fill="none" stroke="var(--chart-blue)" stroke-width="1.8" stroke-dasharray="4 3"/>
<rect x="294" y="53" width="46" height="29" rx="6" fill="var(--chart-blue-band)" stroke="var(--chart-blue)"/>
<text x="317" y="72" text-anchor="middle" fill="var(--chart-blue)" font-size="14">DRL</text>
<text x="329" y="39" fill="currentColor" font-size="12">RL</text>
</svg>
<figcaption>Příklad analogového řetězce podle snímku 35, smyčka DRL je doplněná podle snímku 26. Sleduj rozdělení zesílení kolem horní propusti a umístění dolní propusti před A/D převodem. DRL působí samostatnou zpětnou vazbou na vstupu a podle konstrukce může být v analogové nebo digitální části také zádrž brumu.</figcaption>
</figure>
<p>Vstupní <strong>instrumentační zesilovač</strong> (<i>instrumentation amplifier</i>) zatěžuje elektrody co nejméně, zesiluje rozdíl a potlačuje napětí společné oběma vstupům. Rozdíl však vedle EKG obsahuje i stejnosměrný posun od dvojice elektrod. Proto je první zesílení v přednáškovém příkladu jen 5×. Po omezení offsetu <strong>horní propustí</strong> (<i>high-pass filter</i>) následuje další zesílení 25×, aby se využil rozsah převodníku. Tento postup chrání rezervu pro vstupní napětí. Kdyby se první stupeň dostal mimo pracovní rozsah a ořízl průběh, další filtr původní hodnoty neobnoví.</p>
<p>Analogová <strong>dolní propust</strong> (<i>low-pass filter</i>) tlumí složky nad užitečným pásmem a před převodem omezuje <strong>aliasing</strong>, tedy přeložení vysokých frekvencí na zdánlivě nízké. Například při 500 vzorcích za sekundu se složka 350 Hz po vzorkování projeví stejně jako složka 150 Hz s odpovídající fází. Digitální filtr už jejich původ nerozliší. A/D převodník (<i>ADC</i>) převádí okamžité napětí na čísla v pravidelných intervalech. Digitální úpravy pak pracují s tím, co se podařilo zachovat při snímání.</p>
<p><strong>Volba pásma podle účelu.</strong> Pro diagnostický klidový záznam je orientační pásmo 0,05–150 Hz u dospělých. U kojenců může být pro věrnost rychlých detailů vhodná horní mez 250 Hz. HW přednáška na snímcích 11 a 28 uvádí i jiná čísla (dolní mez 0,01 Hz a horní mez 125 Hz u dospělých). Zde vycházíme z doporučení citovaného v přednášce Šum v EKG a z jeho výkladu v odborném konsenzu. Užší pásmo, například přibližně 0,5–40 Hz pro monitorování rytmu, je kompromis pro viditelnost stahů. U diagnostického záznamu záleží i na pomalých úsecích a drobných výkyvech. Podrobnější volba digitálních filtrů patří k otázce 12.</p>

<h2>Když se při záznamu musí člověk hýbat</h2>
<p>Při zátěži nebo ambulantním monitorování lze omezit pohyb elektrod jejich přesunutím blíže k trupu. V modifikaci <strong>Mason–Likar</strong> se snímací elektrody z paží přesunou pod klíční kosti a levá dolní elektroda na levou přední podpažní čáru mezi žeberní oblouk a kyčelní hřeben. Hrudní elektrody zůstávají ve standardních polohách. Změní se však snímané potenciály končetin, s nimi amplitudy a tvar QRS i Wilsonova reference hrudních svodů. Proto se upravené rozmístění v záznamu označuje a pro sériové srovnání diagnostických EKG záleží na shodném rozmístění.</p>
<p><a href="#filtrace/8/skripta">Porovnat průběhy a vliv filtrů v laboratoři →</a><br>
<a href="#snimani/8/skripta">Projít celý měřicí řetězec v laboratoři snímání →</a></p>

<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 1, otázka 8. ECG acquisition, snímky 2–7, 9–18, 22–35 a 63–68. Šum v EKG, snímky 6–38, 40–50 a 60–71.<br>
<strong>Doplnění</strong> · Kligfield a kol., <a href="https://pubmed.ncbi.nlm.nih.gov/17349896/">AHA/ACCF/HRS – technologie EKG</a> a <a href="https://academic.oup.com/eurheartjsupp/article/19/suppl_D/D190/3792745">konsenzus ANMCO/AIIC/SIT – diagnostické pásmo a věrnost záznamu</a>.</p>
<section><h2>Osnova ústní odpovědi · 7 minut</h2>
<ol>
<li><strong>1 min · Užitečný signál.</strong> Vysvětli vznik napětí na povrchu, typickou velikost, opakování a rozdíl mezi rychlým QRS a pomalejší T.</li>
<li><strong>2 min · Rušení.</strong> U brumu, driftu, EMG a pohybu uveď příčinu, velikost vůči EKG, časový a frekvenční projev a způsob omezení.</li>
<li><strong>2 min · Měřicí řetězec.</strong> Nakresli bloky. Zdůvodni rozdělené zesílení, horní propust a analogovou ochranu před aliasingem.</li>
<li><strong>1 min · Volba pásma.</strong> Porovnej diagnostické EKG a monitorování rytmu. Vysvětli vliv filtrace na ST a QRS.</li>
<li><strong>1 min · Rozmístění elektrod.</strong> Uveď úpravu Mason–Likar, její přínos a důsledek pro srovnatelnost záznamů.</li>
</ol></section>`
};
