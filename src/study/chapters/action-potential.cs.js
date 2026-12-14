export default {
  title: "Elektrická aktivita srdce a optické mapování",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">Electrical activity of the heart cell and electrical activity of the whole heart, relationship between AP and ECG. Recording of electrical activity of the isolated heart and perfusion systems. Voltage-sensitive dyes - principle and use. Motion artifact and ways to eliminate it.</p></details>

<h2>Napětí na membráně jedné buňky</h2>
<p>Když přiložíme jednu měřicí elektrodu dovnitř srdeční buňky a druhou do jejího okolí, měříme <strong>membránový potenciál</strong> (<i>membrane potential</i>), tedy potenciál uvnitř minus potenciál venku. V klidu je vnitřek pracovní komorové buňky asi o 90 mV zápornější. Uvnitř je více K⁺, venku více Na⁺ a Ca²⁺. Membrána je v klidu nejvíc propustná pro K⁺. Draslík má vlivem koncentračního rozdílu tendenci vystupovat ven, rostoucí záporný náboj uvnitř ho přitahuje zpět. Napětí se tak ustálí blízko rovnovážného potenciálu draslíku. Sodíko-draselná pumpa spotřebovává ATP a dlouhodobě udržuje koncentrační rozdíly.</p>
<p>Vzruch ze sousední buňky přivede proud přes mezerové spoje (<i>gap junctions</i>) a posune membránový potenciál k méně záporným hodnotám. Jakmile dosáhne prahu, otevře se dost napěťově řízených sodíkových kanálů, aby vstupující Na⁺ otevřel další. Tato kladná zpětná vazba spustí rychlou <strong>depolarizaci</strong> (<i>depolarization</i>). Celý průběh od vzestupu přes plató až po návrat ke klidu je <strong>akční potenciál</strong> (<i>action potential</i>, AP).</p>

<h2>Pět fází komorového akčního potenciálu</h2>
<figure>
<svg viewBox="0 0 360 224" role="img" aria-label="Membránové napětí v milivoltech proti času v milisekundách. Fáze 4 klid, 0 rychlý sodíkový vzestup, 1 krátký draslíkový pokles, 2 plató s protichůdnými proudy vápníku a draslíku, 3 draslíková repolarizace a návrat do fáze 4.">
<path d="M56 29V168H342M56 53H342M56 63H342M56 153H342" fill="none" stroke="var(--line)"/>
<path d="M56 168v5m95-5v5m95-5v5m95-5v5M51 53h5m-5 10h5m-5 90h5" fill="none" stroke="var(--muted)"/>
<path d="M56 153H78C82 153 85 143 87 111S89 58 93 53Q97 48 104 66C138 58 169 66 192 76C224 89 236 114 253 143Q262 153 281 153H341" fill="none" stroke="var(--accent)" stroke-width="3"/>
<g fill="currentColor">
<text x="7" y="20">Vₘ [mV]</text>
<g text-anchor="end"><text x="46" y="55">+10</text><text x="46" y="72">0</text><text x="46" y="157">−90</text></g>
<text x="64" y="136">4</text>
<text x="104" y="100">0 · I<tspan baseline-shift="sub" font-size="11">Na</tspan></text>
<text x="101" y="34">1 · I<tspan baseline-shift="sub" font-size="11">to</tspan></text>
<text x="171" y="47">2 · I<tspan baseline-shift="sub" font-size="11">Ca,L</tspan> / I<tspan baseline-shift="sub" font-size="11">K</tspan></text>
<text x="247" y="97">3 · I<tspan baseline-shift="sub" font-size="11">K</tspan></text>
<text x="290" y="134">4 · I<tspan baseline-shift="sub" font-size="11">K1</tspan></text>
<g text-anchor="middle"><text x="56" y="192">0</text><text x="151" y="192">100</text><text x="246" y="192">200</text><text x="341" y="192">300</text>
<text x="200" y="214">čas [ms]</text></g></g></svg>
<figcaption>Orientační průběh pracovní komorové buňky. Čísla u křivky označují fáze. Proud I<sub>K1</sub> stabilizuje klid ve fázi 4 a pomáhá dokončit fázi 3. Fáze 0 odpovídá I<sub>Na</sub>, fáze 1 proudu I<sub>to</sub> a plató souběhu I<sub>Ca,L</sub> a draslíkových proudů I<sub>K</sub>. Ve fázi 3 převažují draslíkové proudy.</figcaption>
</figure>
<p>Ve <strong>fázi 0</strong> sodíkový proud I<sub>Na</sub> dovnitř buňky během několika milisekund obrátí polaritu membrány. Sodíkové kanály se vzápětí inaktivují. Ve <strong>fázi 1</strong> k tomu přistoupí krátký draslíkový proud I<sub>to</sub> ven z buňky. Na křivce se objeví malý zářez, který se v různých částech komory liší.</p>
<p>Ve <strong>fázi 2</strong> se přítok Ca²⁺ kanály typu L (I<sub>Ca,L</sub>) přibližně vyrovná odtoku K⁺. Výsledný proud je malý a vzniká <strong>plató</strong> (<i>plateau</i>). Vstupující vápník zároveň spustí uvolnění dalšího Ca²⁺ z nitrobuněčných zásob a tím umožní kontrakci. Většina rychlých sodíkových kanálů zůstává inaktivovaná, takže buňka dlouho nemůže vyvolat další plnohodnotný vzruch. Tato refrakterní doba pomáhá oddělit jednotlivé stahy.</p>
<p>Ve <strong>fázi 3</strong> vápníkový proud slábne a převládne výstup K⁺, zejména přes proudy I<sub>Kr</sub> a I<sub>Ks</sub>. Při návratu k záporným napětím se uplatní také I<sub>K1</sub>. Tím se dokončí <strong>repolarizace</strong> (<i>repolarization</i>). Ve <strong>fázi 4</strong> drží I<sub>K1</sub> potenciál blízko klidové hodnoty. V buňkách SA uzlu se potenciál mezi vzruchy sám zvyšuje a vzestup AP závisí hlavně na vstupu Ca²⁺. Tato odlišnost umožňuje automacii popsanou v <a href="#skripta/4">kapitole 4</a>.</p>

<h2>Co jedna buňka vysvětlí o celém EKG</h2>
<p>Představ si dvě sondy těsně vedle sebe před postupujícím vzruchem. Než k nim vzruch dorazí, obě leží u klidové tkáně a jejich rozdíl je malý. Když vlna projde mezi nimi, jedna sonda je u aktivované oblasti a druhá u dosud klidové. Na rozhraní tečou proudy a v okolní tkáni vzniká rozdíl potenciálů. Když jsou obě oblasti podobně depolarizované, rozdíl se zase zmenší, přestože membránové napětí obou buněk stále leží vysoko na plató.</p>
<p><strong>Povrchové EKG</strong> (<i>surface electrocardiogram</i>, ECG) měří podobný rozdíl mezi místy na povrchu těla. Tělní tekutiny a tkáně proud vedou a příspěvky různých oblastí srdce se v daném svodu sčítají nebo ruší podle své orientace. Buněčný AP vyjadřuje změnu napětí <em>napříč jednou membránou</em>. Výchylka EKG vyjadřuje rozdíl potenciálů, který v těle vytváří <em>prostorově nerovnoměrná aktivace a zotavování</em>. Proto mají oba záznamy vlastní stupnici a jiný tvar.</p>
<figure>
<svg viewBox="0 0 360 275" role="img" aria-label="Na společné časové ose v milisekundách jsou nad sebou membránový potenciál jedné komorové buňky a napětí povrchového svodu. Rychlý vzestup AP spadá do QRS, plató probíhá přibližně při úseku ST a vlna T provází repolarizaci komor.">
<g fill="var(--chart-accent-band)"><path d="M120 32H169V224H120Z"/></g>
<g fill="var(--chart-blue-band)"><path d="M225 32H296V224H225Z"/></g>
<path d="M54 33V118H344M54 144V224H344M54 49H344M54 104H344M54 171H344M54 205H344" fill="none" stroke="var(--line)"/>
<path d="M54 224v5m58-5v5m58-5v5m58-5v5m58-5v5m58-5v5" fill="none" stroke="var(--muted)"/>
<path d="M54 104H130C136 104 136 50 141 49Q146 48 151 57C179 54 201 59 220 65C246 74 251 98 275 104H344" fill="none" stroke="var(--accent)" stroke-width="3"/>
<path d="M54 205H65C73 205 78 193 87 197Q94 200 98 205H120L127 211L139 171L151 217Q158 207 169 205H225C243 205 250 187 263 187S285 205 296 205H344" fill="none" stroke="var(--chart-blue)" stroke-width="3"/>
<g fill="currentColor">
<text x="8" y="20">AP komorové buňky [mV]</text><text x="8" y="141">Povrchové EKG [mV]</text>
<g text-anchor="end"><text x="47" y="53">+10</text><text x="47" y="109">−90</text><text x="47" y="176">+1</text><text x="47" y="210">0</text></g>
<text x="78" y="187">P</text><text x="127" y="161">QRS</text><text x="190" y="194">ST</text><text x="260" y="177">T</text>
<g text-anchor="middle"><text x="54" y="247">0</text><text x="112" y="247">100</text><text x="170" y="247">200</text><text x="228" y="247">300</text><text x="286" y="247">400</text><text x="344" y="247">500</text><text x="200" y="268">čas [ms]</text></g></g></svg>
<figcaption>Schematický stah. Svislé pásy vyznačují přibližné intervaly komorové depolarizace (QRS) a vlny T. Horní křivka sleduje jedinou vybranou buňku. Některé komorové buňky se aktivují i repolarizují dřív nebo později než ona.</figcaption>
</figure>
<p>Vlna P vzniká při depolarizaci síní, kdy sledovaná komorová buňka ještě čeká. Během QRS prochází depolarizace komorami a rychlé vzestupy jednotlivých AP nastávají v různých časech. Síně se repolarizují zhruba kolem QRS a jejich menší příspěvek obvykle překryje aktivita komor. V úseku ST je většina komor na plató, takže mezi oblastmi zbývá malý gradient. V průběhu vlny T se různé části komor vracejí ke klidu v různých časech.</p>
<p>Repolarizační vlna má vůči depolarizační při stejném směru šíření opačnou elektrickou polaritu. V mnoha svodech přesto bývá T orientovaná stejně jako hlavní výchylka QRS. Pořadí zotavení se totiž od pořadí aktivace liší, protože buňky mají různou délku AP. Oblast aktivovaná později může díky kratšímu AP skončit dříve. O výsledném znaménku rozhoduje také směr svodu, jehož projekci rozebírá <a href="#skripta/6">kapitola 6</a>.</p>

<h2>Izolované srdce potřebuje průtok koronárním řečištěm</h2>
<p>Lokální potenciál lze zaznamenat kontaktní elektrodou, membránový AP přímo intracelulární mikroelektrodou. Přísavná elektroda na povrchu snímá lokální signál, který se může podobat jednofázovému AP. Dvojice elektrod v okolní vodivé lázni zachycuje celkový <strong>elektrogram</strong> (<i>electrogram</i>) izolovaného srdce. Podobně jako u EKG záleží na poloze elektrod, ale proud se zde šíří lázní.</p>
<p><strong>Perfuze</strong> (<i>perfusion</i>) znamená průtok zásobního roztoku cévami. Okysličený roztok s ionty, zdrojem energie a pufrem přivádí látky do tkáně a odnáší metabolity. Podmínky jako teplotu, okysličení a tlak lze řídit. Výzkumník tak může sledovat třeba vliv nedostatku kyslíku na vedení vzruchu.</p>
<figure>
<svg viewBox="0 0 360 234" role="img" aria-label="V Langendorffově režimu vstupuje roztok přes aortální kanylu přímo do koronárních tepen. V režimu pracujícího srdce teče přes levou síň a komoru, které zásobí aortu i odstupy koronárních tepen.">
<defs><marker id="ap-flow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="currentColor"/></marker></defs>
<path d="M8 104H352" stroke="var(--line)"/>
<g fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#ap-flow)">
<path d="M99 62H127"/><path d="M205 62H235"/>
<path d="M96 167H124"/><path d="M236 167H265"/><path d="M307 177V199"/>
</g>
<g text-anchor="middle" fill="currentColor">
<text x="180" y="24">Langendorffova perfuze</text>
<text x="54" y="67">Zásobník</text><text x="166" y="67">Aorta</text><text x="296" y="67">Koronární tepny</text>
<text x="166" y="91">chlopeň zavřená</text>
<text x="180" y="131">Pracující srdce</text>
<text x="54" y="172">Zásobník</text><text x="180" y="164">Levá síň →</text><text x="180" y="184">levá komora</text><text x="307" y="172">Aorta</text><text x="286" y="220">Koronární tepny</text>
</g></svg>
<figcaption>Šipky sledují přívod roztoku ke koronárním tepnám. V obou režimech se roztok z koronárních žil vrací do pravé síně a odtéká ze srdce. V režimu pracujícího srdce je na výstup z aorty připojena zátěž.</figcaption>
</figure>
<p>Při <strong>Langendorffově perfuzi</strong> proudí roztok kanylou zpětně do kořene aorty. Tlak uzavře aortální chlopeň a roztok vstoupí do odstupů koronárních tepen nad ní. Srdce může bít a lze zkoumat jeho elektrickou aktivitu i bez vypuzování roztoku z levé komory. V režimu <strong>pracujícího srdce</strong> (<i>working heart</i>) přivádíme roztok do levé síně. Plní levou komoru, která ho vypuzuje do aorty proti nastavené zátěži. Přitom zásobuje i koronární řečiště. Tento režim dovoluje sledovat elektrickou aktivitu společně s čerpací prací.</p>

<h2>Od membránového napětí k obrazu</h2>
<p><strong>Optické mapování</strong> (<i>optical mapping</i>) zaznamenává průběhy AP z mnoha míst najednou. <strong>Napěťově citlivé barvivo</strong> (<i>voltage-sensitive dye</i>, VSD) se váže k membráně. Po pohlcení excitačního světla molekula vyzáří světlo o delší vlnové délce. U barviva di-4-ANEPPS elektrické pole membrány mění energetické hladiny molekuly a tím i spektrum fluorescence. U di-4-ANEPPS se při depolarizaci emisní spektrum posouvá ke kratším vlnovým délkám. Při snímání v červené části spektra tak fluorescence obvykle klesá. Znaménko změny jasu závisí na zvolené excitaci a emisním pásmu. Snímky 46 a 48 znázorňují opačný posun. Pro konkrétní barvivo a polaritu záznamu se řiď experimentálním měřením uvedeným v podkladech.</p>
<figure>
<svg viewBox="0 0 360 171" role="img" aria-label="Zdroj svítí přes excitační filtr na barvivo v membráně. Fluorescence z tkáně projde emisním filtrem do kamery.">
<defs><marker id="ap-light" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="currentColor"/></marker></defs>
<rect x="107" y="66" width="146" height="44" rx="8" fill="var(--chart-accent-band)" stroke="var(--line)"/>
<g fill="none" stroke-width="2.5" marker-end="url(#ap-light)">
<path d="M55 32V82H103" stroke="var(--chart-blue)"/>
<path d="M256 94H305V139" stroke="var(--accent)"/>
</g>
<path d="M43 57H67M293 117H317" fill="none" stroke="currentColor" stroke-width="3"/>
<g text-anchor="middle" fill="currentColor">
<text x="55" y="22">Zdroj světla</text><text x="59" y="104">Excitační</text><text x="59" y="122">filtr</text>
<text x="180" y="94">Barvivo v membráně</text>
<text x="260" y="125">Emisní</text><text x="260" y="143">filtr</text><text x="305" y="159">Kamera</text>
</g></svg>
<figcaption>Modrá cesta přivádí excitační světlo. Emisní filtr před kamerou vybírá pásmo fluorescence a potlačuje odražené excitační světlo. Fotodioda může měřit jas z jednoho místa. Rychlá kamera zachytí celou pozorovanou plochu.</figcaption>
</figure>
<p>Každý pixel dává časovou stopu jasu z malé oblasti tkáně. Sledujeme typicky relativní změnu fluorescence ΔF/F₀ vůči referenční hodnotě F₀. Převod na absolutní membránové napětí v mV by vyžadoval kalibraci. Když pro každý pixel najdeme čas nejstrmější změny jasu ve směru odpovídajícím depolarizaci, můžeme obarvit dříve a později aktivovaná místa a zobrazit šíření vzruchu. Podobně lze zkoumat délku AP a rozdíly v repolarizaci. Prostorové rozlišení omezuje optika i rozptyl světla v tkáni. Barvivo a intenzivní osvit mohou tkáň ovlivnit.</p>
<p><a href="#optika/5/skripta">Porovnat jas pixelu, mapu aktivace a pohyb v laboratoři optického mapování →</a> Výuková mapa v laboratoři hledá kladnou změnu v dodaných datech. U jiné optické sestavy nejprve ověř, zda při depolarizaci jas roste, nebo klesá.</p>

<h2>Když jas mění také pohyb</h2>
<p>Při kontrakci se pod tentýž pixel dostane jiná část tkáně. Mění se také vzdálenost a náklon povrchu vůči zdroji a detektoru. Kamera proto zaznamená změnu jasu i při stejném napětí. Tento <strong>pohybový artefakt</strong> (<i>motion artifact</i>) může překrýt plató a zkreslit odhad konce repolarizace. Je svázaný se stahem a jeho spektrum se překrývá se spektrem užitečného signálu, takže obyčejná frekvenční filtrace obě složky spolehlivě neoddělí.</p>
<p>Mechanická fixace zmenší pohyb, ale může tkáň deformovat. Farmakologické rozpojení excitace a kontrakce, například blebbistatinem, omezí stah a dovolí sledovat elektrický vzruch. Změní však mechanické podmínky pokusu. Když chceme zachovat stah, můžeme ve videu sledovat stejné místo i při jeho posunu. Poměr dvou optických kanálů (<i>ratiometry</i>) pak potlačí část změn, které zvyšují či snižují oba jasy současně. Přednáška ukazuje i analýzu nezávislých komponent (ICA), která hledá oddělené zdroje ve více spektrálních kanálech. Výsledek závisí na tom, nakolik se pohyb a napětí v kanálech projeví odlišně a nakolik vyhovují předpokladům metody.</p>

<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 1, otázka 5. Optical mapping, snímky 2–16 (AP, EKG a snímání), 17–23 (perfuze), 28–52 (optika), 53–65 (pohyb a ICA).<br>
<strong>Doplnění</strong> · <a href="https://onlinelibrary.wiley.com/doi/full/10.1002/ctm2.530">Ventricular voltage-gated ion channels</a> (iontové proudy),
<a href="https://www.bem.fi/book/06/06.htm">Bioelectromagnetism, kap. 6</a> (srdeční zdroje a EKG) ,
<a href="https://doi.org/10.1152/ajpheart.2000.279.3.H1421">Knisley a kol. (2000) – posun spektra di-4-ANEPPS</a> a
<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7456775/">Cardiac optical mapping – State-of-the-art and future challenges</a> (snímání a korekce pohybu).</p>
<section><h2>Osnova ústní odpovědi · 7 minut</h2>
<ol>
<li><strong>2 min · Buňka.</strong> Vysvětli klidový potenciál a práh. Nakresli AP a přiřaď fázím hlavní proudy.</li>
<li><strong>1½ min · Celé srdce.</strong> Vysvětli rozdíl mezi membránovým napětím a povrchovým svodem. Propoj P, QRS, ST a T s ději v tkáni.</li>
<li><strong>1½ min · Izolované srdce.</strong> Odliš lokální záznam a elektrogram z lázně. Popiš cestu roztoku v obou perfuzních systémech.</li>
<li><strong>1 min · Optika.</strong> Popiš excitaci a emisi barviva, filtr, kameru a vznik mapy aktivace.</li>
<li><strong>1 min · Pohyb.</strong> Vysvětli, proč pohyb mění jas, a srovnej fixaci, utlumení stahu a zpracování signálů.</li>
</ol></section>`
};
