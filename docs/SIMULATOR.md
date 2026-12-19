# DVK · 3D laboratoř

## Co to je

Experimentální 3D model srdce a trupu (KCL Torso 3, data z CT). Na jednom místě propojuje šíření vzruchu srdcem, 12 svodů EKG a oběh s PV smyčkami. V menu je označený „beta“ (experimentální model). Je to výukový model, ne klinický nástroj. Podrobná historie vývoje a čísla z validací jsou v [archivu](archiv/SIMULATOR-vyvojovy-denik.md).

Kód je v `src/sim/`. Časová osa má krok 2 ms. Po načtení je první sinusový stah zastavený v čase 210 ms.

## Jak začít

- Otevři **3D laboratoř** v menu nebo adresu `#simulator`.
- Nad scénou je pruh **Začni tady** se třemi kroky: **Sinus** → **▶** (přehrát) → **RBBB** a ve **12 svodech** porovnej V1 se sinusem. Pruh lze skrýt a znovu otevřít tlačítkem „Začni tady“.
- Z jednotek vedou odkazy tvaru `#simulator/<scénář>/<záložka>`, například `#simulator/rbbb/ecg`. Chybí-li záložka, otevře se Srdce. Seznam je v `src/sim/links.js`.
  - Scénáře: `sinus`, `brady`, `tachy`, `av1`, `wenckebach`, `mobitz2`, `av3`, `rbbb`, `lbbb`, `lafb`, `lpfb`, `pac`, `pvc`, `bigeminy`, `trigeminy`, `af`, `flutter`, `vt`, `vf`, `wpw`, `ischemia`, `infarct`, `lvh`, `rvh`.
  - Záložky: `heart`, `ecg`, `torso`, `hemo`, `vector`, `compare`, `library`; pokročilé `ptb`, `loop`, `volume`, `ct`.
- Atlas arytmií nabízí „Tento rytmus ve 3D“ pro rytmy, které model umí (sinus, PVC, PAC, bigeminie, AV bloky, RBBB, LBBB, LAFB, LPFB, WPW).

### Záložky

- **Srdce** – anatomie, řez, krev (průtoky a chlopně), vzruch (barevná mapa aktivace a převodní systém). Tažením model otočíš.
- **12 svodů** – EKG ve 12 svodech, rozklad svodu („Proč má svod tuto výchylku?“), měření mezi dvěma body, krokování po tepech.
- **Hrudník** – povrchová mapa potenciálů (BSPM), přemístění elektrod.
- **Oběh** – tlaky, objemy, průtoky, PV smyčky a fáze srdečního cyklu. Kliknutí na fázi přesune kurzor v čase.
- **VCG** – vektor ve třech průmětech.
- **A/B** – dvě větve vedle sebe na společné stupnici. Změna ve větvi B se hned porovná se sinem v A.
- **Knihovna** – uložené pokusy, JSON, CSV, PNG a sdílený odkaz.
- **Pro pokročilé** (nad rámec přednášek, pro zvídavé): **QRS · PTB-XL** (porovnání s databází), **Reentry** (prstenec, S1–S2, ERP), **Komory CT** (síť uvnitř obou komor, PVC s vazbou) a **CT · okruh** (okruh v pásu svaloviny).

### Knihovna a sdílení

IndexedDB ukládá poslední pokus, pojmenované experimenty a volitelné rozložení v daném prohlížeči. Webová verze vytvoří odkaz s parametry právě upravované větve. JSON obsahuje verzi, čas a historii nastavení obou větví, signály se po načtení přepočítají. CSV obsahuje zvolené okno historie po 2 ms (sloupec `AV ml/s` je průtok aortální chlopní). PNG zachytí aktuální graf, PDF používá tisk prohlížeče. Před novým pokusem si důležitý stav pojmenuj. Návrat v čase je standardně o pět minut, pokus trvá nejvýš hodinu. Hodina při kroku 2 ms v obou větvích může zabrat přes 1 GB, pro předání je úspornější JSON.

## Scénáře a parametry

Scénářů je 24: sinus, bradykardie, tachykardie, AV blok I., Wenckebach, Mobitz II, AV blok III., RBBB, LBBB, LAFB, LPFB, PAC, PVC, bigeminie, trigeminie, fibrilace a flutter síní, VT, VF, WPW, ischemie, infarkt (jizva), LVH a RVH. Pod výběrem scénáře je karta **Scénář · důkazy a omezení** (pozorování v modelu, čísla z testů, klinická souvislost, odborný odkaz). Texty a čísla karet prošla odbornou kontrolou proti přednáškám a literatuře (prosinec 2026), model ale není klinicky validovaný.

Hlavní parametry: frekvence SA, AV zpoždění, vedení pravým a levým raménkem (v %), ERP, vazba a četnost extrasystol, umístění ložiska (expertní režim), posun elektrod, rychlost přehrávání (0,25×) a měřítko EKG (25 nebo 50 mm/s, 5 nebo 10 mm/mV). Výchozí mřížka odpovídá [standardnímu EKG](https://www.ncbi.nlm.nih.gov/sites/books/NBK549803/): malý čtverec je 40 ms a 0,1 mV. Rozsahy ovladačů jsou technické meze modelu.

## Původ dat a licence

**Geometrie.** [Shuang Qian a Martin Bishop, Whole Torso Computational Models, verze 1.0, 2022](https://doi.org/10.5281/zenodo.7253863). Soubor KCL_torso3.zip, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Náhled autorů](https://cemrg.co.uk/models/). Archiv má 1 353 199 bodů a 7 668 479 tetraedrů. Repozitář obsahuje pouze upravená data. Výběr tkání vynechává samostatné prvky implantátu. Anatomické přiřazení oblastí 23, 21, 34, 35 k RA, LA, RV, LV je pracovní interpretace podle polohy, sousednosti, objemu a přítomnosti vláken. Povrch vzniká z hraničních trojúhelníků a zjednodušení (`python3 scripts/ct.py cesta/KCL_torso3.zip`, Python 3.12, NumPy 2.3.3, SciPy, fast-simplification 0.2.0). Krevní náplně a trasy se obnoví příkazem `python3 scripts/flowpaths.py cesta/KCL_torso3.zip` (navíc scikit-image). Okruh v pásu obnoví `python3 scripts/ct-network.py /cesta/KCL_torso3.zip` (ověří MD5, obnoví ctGraph.js), síť komor `python3 scripts/volume.py CESTA` (potřebuje pts.npy, elem.npy a lon.npy; z 1 734 848 tetraedrů vzniká 5 707 reprezentantů při rozteči 3,8 mm). Běžný build Python nepotřebuje. Three.js 0.170.0 je lokálně s licencí v `src/sim/LICENSE-three.txt`.

**LUDB.** Odvozené mediány vznikly z [Kalyakulina et al., Lobachevsky University Electrocardiography Database 1.0.1, PhysioNet](https://physionet.org/content/ludb/1.0.1/) pod licencí [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/). [Popis databáze](https://doi.org/10.1109/ACCESS.2020.3029211). Z 200 hlaviček vyhovělo 15 podmínce, že výčet diagnóz obsahuje pouze sinusový rytmus a normální osu. Pořadí je číselné podle ID. Anotace komplexu ve II se zpřesní na lokální maximum v okolí ±24 ms, pro každý úplný tep se vezme následující anotovaný vrchol T do 500 ms a vyhodnotí se medián R → T. Deset kalibračních záznamů (77 tepů) posloužilo k úpravě referenčního zpoždění zotavení při 72/min z 298 na 243 ms. Pět kontrolních záznamů (ID 187, 193, 195, 198, 199; 38 tepů) vidělo vývoj před dokončením úpravy, zkouška není zaslepená ani klinická. Medián absolutní chyby R → T: kalibrace 59 → 10 ms, kontrola 34 → 28 ms. Křivky všech 12 svodů mají společný počátek v R svodu II, izolinie z úseku −76 až −52 ms, okno −250 až +440 ms v µV. Samostatné HTML obsahuje odvozené křivky bez demografických údajů. Opakování: `node scripts/ludb.mjs /cesta/k/rozbalene-databazi src/sim/ludbData.js` (ověřuje SHA-256 podle manifestu). Mimo pozorované RR 806 až 1 107 ms a u patologií jde o extrapolaci.

**PTB-XL.** [Wagner et al., PTB-XL 1.0.3, PhysioNet, 2022](https://physionet.org/content/ptb-xl/1.0.3/) · [DOI 10.13026/kfzx-aw45](https://doi.org/10.13026/kfzx-aw45) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). V aplikaci jsou nově vypočtené skupinové statistiky, mediány a kvartily. Původní záznamy se do HTML ani do zdrojové složky nekopírují.
- Vývojová sada: 24 osob na skupinu (NORM, CRBBB, CLBBB). Kritéria: věk 18 až 90 let, příznak lidské kontroly, kód SR s hodnotou 0 podle konvence databáze a výhradně ještě jeden kód NORM, CRBBB nebo CLBBB s hodnotou 100. Pole pro vybrané artefakty, extrasystoly a stimulátor musela být prázdná (to nezaručuje bezchybný signál). Pořadí určuje SHA-256 textu `dvk1-` + identifikátor EKG. Pacienti se neopakují. Zastoupení skupin nevypovídá o výskytu v populaci.
- Detekce: z desetisekundových záznamů při 500 Hz se hledala maxima součtu čtverců změn napětí ve 12 svodech za 12 ms; práh 22 % z 99,5. percentilu, minimální odstup 320 ms, vynecháno 240 ms z obou okrajů. Vývojový výběr dal 812 oken (280 NORM, 263 CRBBB, 269 CLBBB). Záznam 05871 měl intervaly 594–1 122 ms a ve výběru zůstal. Detektor nemá ruční anotace každého tepu.
- Zarovnání: společná časová nula v maximu změn nebo v těžišti energie změn v okolí ±90 ms; izolinie z mediánu −128 až −98 ms; mediánový tep záznamu, potom mediány a kvartily napříč osobami. Metriky v okně −100 až +110 ms: rozpětí (max − min), absolutní chyba rozpětí a Pearsonovo r (mediány po osobách). Okno není anotovaná délka QRS.
- Kontrolní sada (pole B): po vyloučení všech vývojových pacientů 12 dalších osob na skupinu podle SHA-256 textu `dvk-blind-v1-` + ID EKG; 129, 129 a 128 oken. Stejná verze PTB-XL, tedy ne nezávislé pracoviště. Parametry byly určeny před prvním vyhodnocením, výsledky už nelze použít jako zaslepený test. Pole B vzniklo na 72 osobách (vážený součet původního potenciálu a potenciálu v efektivním vzorkovacím bodě, hlavně pravá přední část trupu). Hledání: `node scripts/fit-field.mjs /cesta/input.json` a `python3 scripts/scan-field.py /cesta/input.json` (diferenciální evoluce, seed 821; šest konstant ve fieldB.js).
- Nová kontrola (pole C): po vyloučení všech 108 předchozích osob dalších 44 pacientů podle SHA-256 textu `dvk-newfield-v1-` + ID záznamu, 507 oken (NORM 20 osob/240 oken, CRBBB 4/44, CLBBB 20/223). Pole C vychází z B a upravuje boční hrudní svody V4–V6 (parametry ze šablon 72 vývojových záznamů; `python3 scripts/fit-lateral.py /cesta/input.json`). Průměr tří svodových mediánů chyby rozpětí V4–V6 (B → C, zarovnání na sklon): NORM 0,328 → 0,320, CRBBB 0,581 → 0,495, CLBBB 0,375 → 0,473 mV. U CLBBB se chyba zhoršila, proto jsou B a C jen volitelná experimentální pole a výchozí je A.
- Opakování: `python3 scripts/select-ptb.py CESTA`, potom `select-holdout.py CESTA` a `select-fresh.py CESTA` nad složkou s ptbxl_database.csv 1.0.3. Soubory sample.json, holdout.json a fresh.json mají relativní cesty, ve stejné složce musí být SHA256SUMS.txt a soubory .hea a .dat pod records500. Dál `node scripts/ptb.mjs CESTA src/sim/ptbData.js` a `node scripts/test-ptb.mjs PTB-XL.csv`. Test hlídá otisk vstupního kódu (model.js, engine.js, disease.js, fieldB.js, fieldC.js), po jejich úpravě je nutné přepočítat snímek PTB-XL.

**Další zdroje.** Odborné odkazy ve kartách scénářů jsou v `src/sim/evidence.js` (MSD/Merck Manuals, NCBI Bookshelf, PMC, [JACC, doi 10.1016/j.jacc.2008.12.015](https://www.jacc.org/doi/10.1016/j.jacc.2008.12.015)). Princip polí svodů: [openCARP](https://opencarp.org/documentation/examples/02_ep_tissue/09_leadfield). Reentry: [přehled mechanismů](https://pmc.ncbi.nlm.nih.gov/articles/PMC3164530/) a [konsenzus HRS/EHRA/APHRS/LAHRS, oddíl 2.2](https://pmc.ncbi.nlm.nih.gov/articles/PMC7223859/). Adaptace QT na frekvenci: [ambulantní záznamy](https://pubmed.ncbi.nlm.nih.gov/21496165/), [přehled QT/RR](https://pmc.ncbi.nlm.nih.gov/articles/PMC6931730/). Další: [NHLBI – krevní oběh](https://www.nhlbi.nih.gov/health/heart/blood-flow), [Physiology, Cardiac Cycle](https://www.ncbi.nlm.nih.gov/books/NBK459327/), [PR na EKG](https://pmc.ncbi.nlm.nih.gov/articles/PMC1122394/), [elektromechanická vazba](https://pmc.ncbi.nlm.nih.gov/articles/PMC2913183/), [AHA/ACCF/HRS](https://www.ahajournals.org/doi/10.1161/CIRCULATIONAHA.108.191096), [pauzy po extrasystolách](https://www.ncbi.nlm.nih.gov/sites/books/NBK547713/), [MSD – EKG](https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiovascular-tests-and-procedures/electrocardiography), [blokády ramének](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/bundle-branch-block-and-fascicular-block), [AV blokády](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block).

## Meze modelu

- Jedna geometrie trupu a zjednodušené dipóly. Absolutní napětí (mV) jsou modelová a neodpovídají konkrétnímu člověku. Lokální EKG ani BSPM nejsou plným řešením vodivosti tkání.
- Léze (ischemie, jizva) a hypertrofie (LVH, RVH) mění jen elektrický obraz. Oběh, stěna ani velikost srdce se podle nich nemění. Akutní infarkt model neřeší.
- Hodnoty ERP, rychlosti vedení, doby QRS a QT jsou výukové. QT a QTc z modelu nejsou klinické měření.
- Pohyb stěn, chlopně a částice krve jsou schematické. CT je statické, pohyb není měřen z časové série CT ani počítán z napětí ve svalovině. Z geometrie neodečítej objem, EF ani plochu ústí.
- Oběh je 0D model (osm oddílů, jednosměrné chlopně). Proudění uvnitř dutin se neřeší. Fibrilace jsou ilustrativní.
- Model nezobrazuje samostatnou dráhu WPW ani jednotlivé síňové impulzy při fibrilaci síní. Reentry je prahový model s konstantní rychlostí, bez iontových proudů.
- Pole B a C pro hrudní svody jsou empirické korekce. Žádná předvolba nemá úplné ověření proti měřeným záznamům a model není klinicky validovaný.
- Reentry, CT okruh a Komory CT jsou nad rámec přednášek. Neřídí původní scénáře VT a VF.
- Na mobilu 3D funguje, ale je náročné. Plnohodnotný mobilní zážitek není cílem.

## Kontroly

Po `npm run build` (kontroly rozhraní běží nad sestaveným `dist/`, které si samy zpřístupní přes lokální server; používají WebKit přes `scripts/launch-webkit.cjs`):

```sh
npm run build
node scripts/test-sim.mjs
node scripts/verify-sim.cjs
node scripts/verify-controls.cjs
node scripts/verify-resilience.cjs
```

Další číselné testy jsou v `scripts/test-*.mjs` (například `test-ptb.mjs`, `test-reentry.mjs`, `test-ct-network.mjs`). Podrobnou historii vývoje, validační čísla a výsledky auditů najdeš v [archivovaném deníku](archiv/SIMULATOR-vyvojovy-denik.md).
