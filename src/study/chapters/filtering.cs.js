// Idealized amplitude models with half-power gain at the marked edges.
const shape = ratio => 1 / Math.hypot(1, ratio);
const bandRatio = (f, low, high) => (f * f - low * high) / ((high - low) * f);
const filterPanels = [
  ["Horní propust", 0.005, 0.5, [[0.05, "0,05"]], f => shape(0.05 / f)],
  ["Dolní propust", 15, 1500, [[150, "150"]], f => shape(f / 150)],
  ["Pásmová propust", 0.1, 400, [[1, "1"], [40, "40"]], f => shape(bandRatio(f, 1, 40))],
  ["Zádrž brumu", 44, 57, [[49, "49"], [51, "51"]], f => shape(1 / bandRatio(f, 49, 51))],
].map(([label, low, high, edges, response], index) => {
  const x = f => 31 + 126 * Math.log(f / low) / Math.log(high / low);
  const y = amplitude => 105 - 64 * amplitude;
  const half = y(Math.SQRT1_2);
  const curve = Array.from({ length: 161 }, (_, i) => {
    const f = low * (high / low) ** (i / 160);
    return `${i === 0 ? "M" : "L"}${x(f).toFixed(2)} ${y(response(f)).toFixed(2)}`;
  }).join("");
  return `<g transform="translate(${(index % 2) * 180} ${Math.floor(index / 2) * 150})">
  <text x="16" y="21" fill="currentColor" font-size="15">${label}</text>
  <path d="M31 36V105H159M31 41H157" fill="none" stroke="var(--line)"/>
  <path d="M31 ${half}H157" stroke="var(--muted)" stroke-dasharray="3 3"/>
  <path d="${curve}" fill="none" stroke="var(--accent)" stroke-width="2.2"/>
  <g fill="currentColor" font-size="13">
  <text x="25" y="45" text-anchor="end">1</text><text x="25" y="110" text-anchor="end">0</text>
  ${edges.map(([f, tick]) => `<path d="M${x(f)} ${half}V106" stroke="var(--muted)" stroke-dasharray="3 3"/><circle cx="${x(f)}" cy="${half}" r="3" fill="var(--accent)"/><text x="${x(f)}" y="124" text-anchor="middle">${tick}</text>`).join("")}
  <text x="159" y="123" text-anchor="end">Hz</text>
  </g></g>`;
}).join("");

export default {
  title: "Filtrace EKG a adaptivní filtrace",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">ECG filtering - types of filters and specific values of filter cut-off frequencies, including reasoning for setting these specific values. The principle, properties and reason for using adaptive filtering of the ECG recording (but not the algorithms of adaptive filters).</p></details>

<h2>Nejdřív rozhodni, co chceš z křivky přečíst</h2>
<p>Když při nádechu pomalu stoupá a klesá izoelektrická linie, mění se i reference pro měření úseku ST. Když se na EKG přidá síťový brum, uvidíme rychlé pravidelné vlnění. Svalová aktivita často vytvoří nepravidelný širokopásmový šum, který zakryje malé vlny. Za všemi třemi jevy se skrývá jiný frekvenční obsah, proto na ně používáme různé filtry. Na původ rušení a jeho omezení už na vstupu navazuje <a href="#skripta/8">kapitola 8</a>.</p>
<p>Drift izolinie má energii soustředěnou u nízkých frekvencí. Přednáška uvádí u dýchání a pohybu složky v oblasti 0–3 Hz, přičemž záleží na rychlosti pohybu. Síťový brum leží v Evropě poblíž 50 Hz a v některých zemích kolem 60 Hz. Mohou se objevit i harmonické. Svalové rušení (EMG) pokrývá široké pásmo a zasahuje do frekvencí samotného EKG. Náhlý skok kontaktu má pomalou i rychlou složku. Na ostrý skok proto může filtr odpovědět přechodovým dějem, který původní záznam dále pozmění.</p>

<h2>Co propustí jednotlivé typy filtrů</h2>
<div class="table-wrap">
<table>
<thead><tr><th scope="col">Typ</th><th scope="col">Příklad mezí a účel</th></tr></thead>
<tbody>
<tr><th scope="row">Horní propust (<i>high-pass</i>)</th><td>0,05 Hz pro běžný diagnostický záznam. Tlumí stejnosměrnou složku a velmi pomalé změny. Vyšší mez 0,5 Hz při sledování rytmu výrazněji omezí drift, ale u běžného kauzálního filtru může změnit ST a T.</td></tr>
<tr><th scope="row">Dolní propust (<i>low-pass</i>)</th><td>150 Hz pro diagnostickou morfologii u dospělých. Potlačí vyšší frekvence a z velké části zachová rychlé detaily. 35–40 Hz výrazněji čistí rychlé rušení při sledování rytmu za cenu ohlazení QRS.</td></tr>
<tr><th scope="row">Pásmová propust (<i>band-pass</i>)</th><td>Například 1–40 Hz v analogovém příkladu z přednášky nebo kolem 5–15 Hz v detekční větvi QRS. Tlumí obě krajní části spektra, včetně pomalých vln a vysokofrekvenčních detailů užitečného signálu.</td></tr>
<tr><th scope="row">Pásmová zádrž (<i>band-stop</i>)</th><td>Úzká zádrž (<i>notch</i>) kolem 50 Hz, ve cvičení například s mezemi 49–51 Hz. Cílí na brum, zároveň tlumí užitečný obsah EKG v okolí 50 Hz.</td></tr>
</tbody>
</table>
</div>

<figure>
<svg viewBox="0 0 360 303" role="img" aria-label="Čtyři modelové amplitudové charakteristiky. Horní propust s mezí 0,05 Hz, dolní propust s mezí 150 Hz, pásmová propust s mezemi 1 a 40 Hz, úzká zádrž s mezemi 49 a 51 Hz. Vyznačené body odpovídají poklesu o 3 decibely.">
<path d="M180 11V289M12 139H348" fill="none" stroke="var(--line)"/>
${filterPanels}
</svg>
<figcaption><strong>Jak vypadá útlum.</strong> Na svislé ose je poměr výstupní a vstupní amplitudy |H(f)|. Hodnota 1 znamená plný průchod. Tečka a přerušovaná vodorovná čára označují v těchto modelech mez s útlumem 3 dB (asi 0,707 původní amplitudy). Každý panel má vlastní logaritmickou osu frekvence. U zádrže je okolí 50 Hz zvětšené.</figcaption>
</figure>

<h2>Jak zdůvodnit volbu mezních frekvencí</h2>
<p><strong>Diagnostický záznam.</strong> Chceme věrně zachovat pozvolné části průběhu i krátké výchylky. Dolní mez 0,05 Hz odpovídá periodě 20 sekund. V pásmu tak ponechává prostor pro pomalejší složky stahu, od kterých se odvíjí tvar ST a T. Daň za věrnost je, že část driftu způsobeného dýcháním projde. U hotového záznamu lze odhadnout pomalý trend z vhodných izoelektrických úseků a odečíst ho. Příliš pružný odhad ovšem může zachytit a odečíst také skutečné fyziologické změny. Pro horní mez volíme u dospělých přibližně 150 Hz, protože vyšší složky umožní zachovat strmé hrany a malé zářezy QRS i přesněji měřit jeho amplitudu. Přednáška uvádí také starší hranici 100 Hz a v určitých dětských záznamech potřebu pásma až k 250 Hz, protože některé výchylky jsou kratší.</p>
<p><strong>Pozor na rozdíl mezi snímky 44 a 46.</strong> Snímek 44 uvádí obvyklé diagnostické pásmo od 0,05 Hz. Snímek 46 v citaci běžného nastavení AHA uvádí 0,5 Hz, zatímco v původním doporučení stojí 0,05 Hz. Vyšší dolní mez až k 0,67 Hz je tam podmíněná vhodným digitálním filtrem bez fázového zkreslení a splněním požadavků na věrnost. Obrázek na snímku 48 ukazuje, že tradiční horní propust s mezí 0,5 Hz sice srovná izolinie, ale u stejného stahu může vytvořit zdánlivý posun ST.</p>
<p><strong>Monitorování rytmu.</strong> Pro přehled o čase a pravidelnosti stahů může být praktická dolní mez kolem 0,5 Hz a horní kolem 35–40 Hz. Vyšší dolní mez tlumí kolísání od dýchání a nižší horní mez omezí část EMG. Snímek 71 ukazuje 35 Hz jako příklad svalového filtru s přijatelným vlivem na QRS pro daný účel a 25 Hz pouze pro rytmus. Snižováním meze vyměníme část špiček, zářezů a přesnosti amplitudy QRS za klidnější křivku. EMG pod mezí přitom zůstane. Záznam s takto omezeným pásmem slouží především ke sledování rytmu.</p>
<p><strong>Detekce QRS.</strong> Pásmo okolo 5–15 Hz je klasický návrhový příklad pro zvýraznění energie QRS před detekcí. Pan a Tompkins pro tento cíl realizovali propust přibližně 5–12 Hz při poklesu o 3 dB. Dolní mez odsune drift i značnou část pomalejších vln P a T, horní mez omezí rychlé EMG i brum. QRS má energii i mimo toto pásmo, takže se tvar změní. U detektoru záleží hlavně na spolehlivém určení okamžiku stahu. Jeho zpoždění je potřeba zohlednit nebo čas stahu upřesnit na původní křivce.</p>
<p><strong>Síťový brum.</strong> Úzká zádrž kolem skutečné síťové frekvence ponechá více okolních složek než dolní propust nastavená pod 50 Hz. Příliš úzký zářez může minout mírně posunuté rušení, širší zářez zasáhne větší část QRS. Výrazně selektivní filtr může po rychlé změně dočasně zakmitat. Nejprve proto pomáhá snížit brum při snímání a zádrž nasadit podle jeho síly a účelu měření.</p>

<h2>Amplituda a fáze společně určují tvar</h2>
<p>Amplitudová charakteristika říká, jak moc filtr danou frekvenci zeslabí. Mezní frekvence leží v přechodu mezi pásmy. Její přesná definice závisí na návrhu filtru, v zobrazených příkladech ji určujeme poklesem o 3 dB. Fázová charakteristika určuje, jak se jednotlivé složky časově posunou. Z hlediska fáze stejná doba zpoždění všech složek křivku jen posune. Tvar zůstane stejný, pokud se současně zachovají poměry jejich amplitud. Když se opozdí různě, skládají se v jiných vzájemných polohách a tvar se změní. To je zvlášť důležité na přechodu z QRS do ST. Zpracování dopředu a dozadu může u hotového záznamu odstranit fázový posun, mění však výsledný útlum a vyžaduje pozornost na okrajích záznamu.</p>

<h2>Kdy má smysl adaptivní filtr</h2>
<p>Pevný filtr používá stejné koeficienty po celý záznam. Při pohybu elektrod se ale může měnit třeba amplituda a fáze brumu. Pokud máme <strong>referenční signál</strong> (<i>reference signal</i>), který sleduje stejné rušení a obsahuje pokud možno minimum EKG, filtr může odhadnout, jak se rušení z reference přeneslo do měřeného kanálu. Odhad odečte od zašuměného EKG. Rozdíl je výstup i <strong>chybový signál</strong> (<i>error signal</i>) pro přizpůsobování koeficientů. Filtr hledá v rozdílu zbytek související s referencí a upravuje svůj odhad.</p>
<figure>
<svg viewBox="0 0 360 218" role="img" aria-label="Zašuměné EKG vstupuje do rozdílu. Adaptivní filtr zpracuje referenci na odhad rušení, který se odečte. Výstup se vrací k nastavení koeficientů.">
<defs><marker id="adaptive-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>
<rect x="22" y="146" width="147" height="43" rx="8" fill="var(--accent-surface)" stroke="var(--line)"/>
<circle cx="238" cy="61" r="18" fill="none" stroke="var(--muted)" stroke-width="2"/>
<g fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#adaptive-tip)">
<path d="M31 61H219"/><path d="M256 61H329"/><path d="M95 121V145"/><path d="M169 167H238V80"/>
<path d="M319 61V204H95V190" stroke-dasharray="5 4"/>
</g>
<circle cx="319" cy="61" r="3.4" fill="var(--accent)"/>
<g fill="currentColor" font-size="16"><text x="30" y="46">EKG + rušení</text><text x="231" y="67">Σ</text><text x="201" y="52">+</text><text x="247" y="95">−</text>
<text x="264" y="45">Výstup e</text><text x="60" y="112">Reference</text><text x="35" y="173">Adaptivní filtr</text><text x="252" y="136">Odhad</text><text x="252" y="155">rušení</text></g>
</svg>
<figcaption>Výukové schéma adaptivního potlačení rušení. Plná cesta vede od reference k odhadu a odečtení. Přerušovaná cesta vrací chybu e k nastavení filtru. Výstup obsahuje EKG i případný zbytek rušení.</figcaption>
</figure>
<p>Referencí může být například nezávisle snímané síťové pole. Je-li reference s rušením slabě svázaná, odhad moc nepomůže. Dostane-li se do ní skutečné EKG, filtr může při odečtu potlačit i část užitečného signálu. Při rychlé změně potřebuje určitý čas na přizpůsobení. Výhodou je možnost sledovat měnící se rušení cíleně, třeba uvnitř pásma, kde by široká pevná zádrž odstranila i užitečné složky.</p>
<p><a href="#filtrace/12/skripta">Porovnat filtry na průběhu EKG v laboratoři →</a></p>

<section><h2>Osnova ústní odpovědi · 7 minut</h2><ol>
<li><strong>1 min · Rušení.</strong> Spoj drift, brum a EMG s jejich spektrálním obsahem.</li>
<li><strong>2½ min · Typy a meze.</strong> Vysvětli horní a dolní propust, obě pásmové varianty i 50Hz zádrž. U každé uveď, co ubude z rušení a co z EKG.</li>
<li><strong>1½ min · Účel a tvar.</strong> Porovnej diagnostické pásmo, rytmus a detekci. Vysvětli vliv amplitudy a fáze na QRS a ST.</li>
<li><strong>2 min · Adaptace.</strong> Nakresli referenci, odhad a odečet. Popiš chybový signál a přínos i omezení reference.</li>
</ol></section>
<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 2, otázka 12. Šum v EKG, snímky 6–38, 39–71 a 87–90. ECG acquisition HW, snímky 38–43. Cvičení ecg_filtering_student.ipynb.<br>
<strong>Doplnění</strong> · <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2007.01.024">AHA/ACCF/HRS – meze a věrnost EKG</a>, <a href="https://doi.org/10.1109/TBME.1985.325532">Pan a Tompkins – detekce QRS</a>.</p>`
};
