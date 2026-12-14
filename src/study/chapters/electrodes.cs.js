export default {
  title: "Elektrody a rozhraní s pokožkou",
  body: `
<details><summary>Úplné zadání zkouškové otázky v angličtině</summary>
<p lang="en">Electrodes for ECG recording. Types and material composition of electrodes. Properties of Ag-AgCl electrodes and the surrogate electrical circuit of the Ag-AgCl electrode-skin interface. Motion artifact and half-cell voltage. Instrumentation of electrodes on the patient's body.</p></details>

<h2>Na jedné straně ionty, na druhé elektrony</h2>
<p>Napětí na povrchu těla zachytíme elektrodou (<i>electrode</i>). V tkáních a ve vodivém gelu přenášejí náboj ionty, zatímco v kabelu a kovovém kontaktu vedou proud elektrony. Na přechodu mezi oběma prostředími se náboj může přenášet elektrochemickou reakcí nebo ukládat na rozhraní. Přechod proto ovlivňuje velikost a tvar snímaného napětí. Přidává i vlastní stejnosměrný potenciál, přestože vstup zesilovače odebírá jen nepatrný proud.</p>
<figure>
<svg viewBox="0 0 360 211" role="img" aria-label="Řez gelovou elektrodou. Od kabelu a kovové vrstvy Ag přes vrstvu AgCl a gel s chloridovými ionty k povrchu kůže a tkáni. Lepicí okraj přidržuje podložku.">
<path d="M101 12v26" stroke="currentColor" stroke-width="3"/><rect x="89" y="34" width="24" height="13" rx="3" fill="var(--chart-blue)"/>
<rect x="22" y="47" width="221" height="25" rx="5" fill="var(--accent-surface)" stroke="var(--muted)"/>
<path d="M72 72h81v16H72Z" fill="var(--chart-blue)" stroke="var(--muted)"/>
<path d="M72 88h81v15H72Z" fill="var(--accent-surface)" stroke="var(--accent)"/>
<path d="M72 103h81l30 49H47Z" fill="var(--chart-accent-band)" stroke="var(--accent)"/>
<path d="M22 72h25v80H22ZM183 72h60v80h-60Z" fill="var(--accent-surface)" opacity=".8"/>
<path d="M22 152h221v39H22Z" fill="var(--accent-surface)" stroke="var(--muted)"/>
<path d="M22 164h221" stroke="var(--muted)" stroke-dasharray="4 4"/>
<g fill="currentColor"><text x="116" y="23">Kabel</text><text x="254" y="66">Podložka</text>
<text x="254" y="85">Ag</text><text x="254" y="104">AgCl</text><text x="254" y="133">Gel</text>
<text x="254" y="162">Pokožka</text><text x="254" y="190">Tkáň</text><text x="98" y="135">Cl⁻</text>
<text x="213" y="121" text-anchor="middle" font-size="12">lepicí</text><text x="213" y="136" text-anchor="middle" font-size="12">okraj</text></g>
<path d="M157 79h85m-85 16h85m-69 33h14m55 0h5" stroke="var(--muted)" fill="none"/>
</svg>
<figcaption>Řez běžnou gelovou elektrodou, vrstvy jsou zvýrazněné a jejich tloušťky jsou ilustrační. Sleduj cestu od iontově vodivé tkáně a gelu přes AgCl k elektronově vodivému Ag. Lepicí okraj drží podložku a pomáhá stabilizovat plochu kontaktu.</figcaption>
</figure>

<h2>Materiály a polarizace</h2>
<p><strong>Mokrá gelová elektroda</strong> (<i>wet electrode</i>) má běžně kovové stříbro, vrstvu chloridu stříbrného a vodný gel s chloridovými ionty. Gel vyplní nerovnosti a vytvoří opakovatelnější vodivou cestu k pokožce. Jednorázový samolepicí typ může mít pěnovou podložku, která se přizpůsobí povrchu a omezí relativní pohyb. Vysycháním gelu se vlastnosti kontaktu mění. <strong>Suché elektrody</strong> (<i>dry electrodes</i>) používají například nerezovou ocel nebo vodivou textilii. Jejich kontakt závisí více na přítlaku, reálné kontaktní ploše a vlhkosti kůže. <strong>Kapacitní elektroda</strong> využívá vodivou plochu oddělenou dielektrikem, například izolační vrstvou. Napětí se přenáší kapacitní vazbou. <strong>Aktivní elektroda</strong> má buffer nebo předzesilovač blízko snímací plochy, takže se po kabelu přenáší signál s nižší výstupní impedancí. Pasivní typ elektroniku u kontaktu nemá. Toto rozlišení se týká elektroniky a lze ho kombinovat s rozlišením podle materiálu.</p>
<p>U ideálně <strong>polarizovatelné</strong> (<i>polarisable</i>) elektrody neprochází náboj reakcí přes rozhraní. Proud mění uložený náboj, a tím i napětí. Kontakt se chová jako kondenzátor. U ideálně <strong>nepolarizovatelné</strong> (<i>non-polarisable</i>) elektrody může náboj přecházet vratnou reakcí s velmi malou změnou napětí. Reálné elektrody mají obě složky. Ag/AgCl se blíží druhému případu, protože vratná reakce umožňuje přenos mezi kovem a elektrolytem už při malých změnách potenciálu.</p>

<h2>Vratná reakce a půlčlánkové napětí</h2>
<p>Při redukci AgCl přijme elektron z kovu a vznikne kovové Ag a chloridový ion v elektrolytu. Při opačném směru se Ag s chloridovým iontem spojí na AgCl a elektron se vrátí do kovu.</p>
<p class="equation">AgCl(s) + e⁻ ⇌ Ag(s) + Cl⁻(aq)</p>
<p>s označuje pevnou látku, aq ion v roztoku a e⁻ elektron. Náboj na povrchu kovu a jeho kompenzace ionty v přilehlém elektrolytu tvoří <strong>elektrickou dvojvrstvu</strong> (<i>electrical double layer</i>). Rozhraní může změnou jejího náboje krátkodobě ukládat energii jako kondenzátor. <strong>Půlčlánkové napětí</strong> (<i>half-cell potential</i>) popisuje rovnovážný potenciál elektrody za daného složení elektrolytu. U Ag/AgCl závisí mimo jiné na aktivitě chloridových iontů a teplotě. Když porovnáváme dvě elektrody, pozorujeme rozdíl jejich potenciálů. Dva podobné a stabilní kontakty mají menší rozdíl a vstup zesilovače tak musí zpracovat menší stejnosměrný posun.</p>
<p>Snímek 50 uvádí 0,8 V. Tato hodnota odpovídá přibližně standardnímu potenciálu páru Ag⁺/Ag. Pro pár AgCl/Ag je standardní hodnota přibližně <strong>+0,222 V vůči standardní vodíkové elektrodě</strong> při 25 °C a jednotkové aktivitě chloridů. Z hodnoty jednoho půlčlánku nelze určit offset mezi dvěma kontakty na kůži. Ten se mění s materiálem, stavem gelu a podmínkami na obou místech.</p>

<h2>Co představují součástky náhradního obvodu</h2>
<figure>
<svg viewBox="0 0 360 168" role="img" aria-label="Mezi kovem a povrchem těla je paralelní větev R2 a C, v sérii s odporem R1 a zdrojem půlčlánkového napětí E. Plus zdroje je orientačně směrem ke kovu.">
<g stroke="currentColor" fill="none" stroke-width="1.8">
<circle cx="17" cy="87" r="3"/><circle cx="342" cy="87" r="3"/>
<path d="M20 87h30M50 118V56h52m12 0h53v62M167 87h24m44 0h37m10 0h57m-289 31h37m44 0h36"/>
<path d="M102 44v24m12-24v24M272 73v28m10-22v16"/>
<rect x="87" y="110" width="44" height="16"/><rect x="191" y="79" width="44" height="16"/>
</g>
<g fill="currentColor"><circle cx="50" cy="87" r="3"/><circle cx="167" cy="87" r="3"/>
<text x="108" y="33" text-anchor="middle">C</text><text x="109" y="151" text-anchor="middle">R₂</text>
<text x="213" y="69" text-anchor="middle">R₁</text><text x="278" y="126" text-anchor="middle">E</text><text x="251" y="80">+</text><text x="293" y="80">−</text>
<text x="13" y="69">Kov</text><text x="318" y="68">Tělo</text></g>
</svg>
<figcaption>Model jednoho kontaktu podle snímků 51 a 53. Sleduj rozdělení proudu mezi R₂ a C a společnou sériovou cestu přes R₁. Symbol E vyjadřuje stejnosměrný posun. Kladný pól je podle přednáškového modelu na straně kovu, tedy E = V(+) − V(−) ve vyznačené orientaci. Každá měřicí elektroda má vlastní sadu prvků.</figcaption>
</figure>
<p><strong>R₁</strong> představuje sériový odpor elektrolytu a vodivé cesty. Snímek 53 navíc odděluje odpor tkáně R<sub>T</sub>. <strong>R₂</strong> popisuje přenos náboje vratnou reakcí a <strong>C</strong> kapacitu dvojvrstvy. <strong>E</strong> ve voltech je půlčlánkový zdroj. Pro malé střídavé změny kolem rovnováhy uvažujeme E konstantní a impedanci určují R₁, R₂ a C. Při pomalé změně napětí projde kapacitou jen malá část proudu a převládne větev R₂. S rostoucí frekvencí klesá velikost impedance kapacity, takže proud stále více prochází přes C.</p>
<p class="equation">Z(f) = R₁ + R₂ / (1 + j·2πfR₂C)</p>
<p>Z je komplexní impedance v ohmech, R₁ a R₂ jsou v ohmech, C ve faradech, f v hertzech a j je imaginární jednotka. Součin R₂C je časová konstanta v sekundách. Pro ilustraci hodnotami ze snímku 51, R₁ = 2 kΩ, R₂ = 10 kΩ a C = 10 µF, má model při velmi nízkých frekvencích impedanci blízkou 12 kΩ. Při vysokých frekvencích se přiblíží 2 kΩ. Obě větve mají stejně velkou impedanci při f = 1/(2πR₂C) ≈ 1,59 Hz. Skutečné hodnoty se mění s plochou kontaktu, materiálem, gelem, stavem kůže a tlakem.</p>

<h2>Od posunuté elektrody k falešnému výkyvu</h2>
<p>Při pohybu působí dva děje zároveň. Deformace kůže a změna přítlaku mění vodivou plochu a impedanci. Pohyb na rozhraní také naruší rovnovážné rozložení náboje, takže se dočasně změní kontaktní potenciál. Když po pohybu napětí jedné elektrody stoupne a druhá zůstane stabilní, jejich rozdíl se změní i při stejném srdečním signálu. Užitečné EKG se pak může posunout nebo ztratit v přechodovém ději.</p>
<figure>
<svg viewBox="0 0 360 176" role="img" aria-label="Bez posunu drží oba kontaktní potenciály úroveň. V okamžiku pohybu první kontakt vystoupá a pomalu se vrací, druhý zůstává stejný. V rozdílu vznikne artefakt.">
<path d="M24 49H338m-314 42H338m-314 54H338" stroke="var(--line)"/>
<path d="M142 24v132" stroke="var(--muted)" stroke-dasharray="4 4"/>
<path d="M24 49h118v-20c25 0 27 20 85 20h111M24 91h314" stroke="var(--chart-blue)" stroke-width="2.4" fill="none"/>
<path d="M24 145h118v-20c25 0 27 20 85 20h111" stroke="var(--accent)" stroke-width="2.4" fill="none"/>
<g fill="currentColor"><text x="24" y="37">Kontakt 1</text><text x="24" y="80">Kontakt 2</text>
<text x="24" y="133">Rozdíl</text><text x="151" y="19">Posun</text><text x="310" y="168">Čas</text></g>
</svg>
<figcaption>Model s časem zleva doprava. Porovnej změnu na prvním kontaktu s rozdílem dole. Druhý kontakt změnu nevyrovná. Pro výklad je zobrazená pouze kontaktní složka a její přechod po pohybu.</figcaption>
</figure>
<p>Vysoká vstupní impedance v <a href="#skripta/9">kapitole 9</a> omezuje proud a tím i proměnlivý úbytek na R₁ a R₂. Podobná impedance obou kontaktů zároveň omezí převod souhlasného brumu na rozdílový. Ani ideální zesilovač však nedokáže podle samotného rozdílového napětí rozeznat užitečný stah od změny E způsobené pohybem. V <a href="#skripta/8">kapitole 8</a> je vidět, proč se takový skok obtížně odfiltruje.</p>

<h2>Příprava a umístění elektrod</h2>
<p>Pro stabilní měření se pracuje s čistou a suchou pokožkou a s neporušeným, hydratovaným gelem. Podle stavu kůže a doporučení pro danou elektrodu může pomoci odstranit ochlupení v místě kontaktu nebo jemně připravit povrch. Samolepicí podložka omezuje změny přítlaku, u opakovaně použitelných typů může kontakt držet páska nebo vhodný držák a vodivá pasta. Kabel se vede s rezervou a odlehčením tahu, aby jeho pohyb neposouval elektrodu. Uvolněné a podepřené končetiny navíc snižují svalové rušení.</p>
<p>Ve standardním diagnostickém EKG leží RA a LA na pažích poblíž zápěstí a RL a LL na dolních končetinách poblíž kotníků. Hrudní V1 a V2 jsou ve čtvrtém mezižebří po stranách sterna, V4 v pátém mezižebří v levé medioklavikulární čáře, V3 mezi V2 a V4 a V5 s V6 ve výšce V4 na přední a střední axilární čáře. Přesná umístění a význam svodů rozebírá <a href="#skripta/6">kapitola 6</a>. Změna polohy elektrody se dokumentuje kvůli srovnatelnosti záznamu.</p>
<p><a href="#snimani/10/skripta">Prozkoumat kontaktní impedanci v laboratoři snímání →</a></p>

<p class="references"><strong>Podklady</strong> · MPA-DVK – Exam Topics, s. 1, otázka 10. ECG acquisition, snímky 45–57 a 62–66. Šum v EKG, snímky 11–14 a 26–31.<br>
<strong>Doplnění</strong> · Neil Townsend, <a href="https://www.robots.ox.ac.uk/~neil/teaching/lectures/med_elec/notes2.pdf">ECG Instrumentation</a>, část o elektrodách a kontaktním modelu. IUPAC, <a href="https://publications.iupac.org/analytical_compendium/Cha01sec310.pdf#page=7">standardní potenciál Ag/AgCl</a>, a OpenStax, <a href="https://openstax.org/books/chemistry-2e/pages/l-standard-electrode-half-cell-potentials">tabulka standardních potenciálů včetně Ag⁺/Ag</a>.</p>
<section><h2>Osnova ústní odpovědi · 7 minut</h2>
<ol>
<li><strong>1 min · Úloha elektrody.</strong> Vysvětli iontové a elektronové vedení. Srovnej gelové, suché, kapacitní a aktivní provedení.</li>
<li><strong>1½ min · Ag/AgCl.</strong> Popiš vrstvy, vratnou reakci, dvojvrstvu, polarizaci a půlčlánkové napětí.</li>
<li><strong>2 min · Náhradní obvod.</strong> Nakresli E, R₁ a R₂ ∥ C. Popiš průchod proudu při malé a velké frekvenci.</li>
<li><strong>1½ min · Pohyb.</strong> Spoj změnu potenciálu a impedance se skokem v rozdílu. Vysvětli přínos vysoké vstupní impedance INA a podobných kontaktů.</li>
<li><strong>1 min · Snímání na těle.</strong> Popiš přípravu kůže, upevnění, gel a rozmístění elektrod.</li>
</ol></section>`
};
