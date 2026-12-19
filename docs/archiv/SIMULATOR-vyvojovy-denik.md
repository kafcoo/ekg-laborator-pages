> Archivovaný vývojový deník 3D laboratoře (do 19. 12. 2026). Aktuální návod: [SIMULATOR.md](../SIMULATOR.md).

# DVK · 3D laboratoř

V aplikaci otevři **3D laboratoř** nebo použij fragment `#simulator`. Model je výukový a experimentální. Časová osa má krok 2 ms. Po načtení je první sinusový stah zastavený v čase 210 ms.

**Nově** v záložce **Komory CT** můžeš vyvolat předčasný vzruch a sledovat, jak se projeví v obou komorách, ve svodech a v tlacích. Začni s PVC, zaškrtni Porovnat se sinem a změň vazbu z 370 na 70 ms. V hlavní simulaci je u posledních čtyř scénářů dostupná Mapa změn svaloviny. QRS · PTB-XL ukazuje všechna tři pole a 152 záznamů.

V panelu [12 svodů a LUDB](#porovnání-s-ludb) porovnáš časování před a po úpravě modelu. V záložce Oběh klikni na fázi srdečního cyklu a prohlédni si ve stejném čase průtok, EKG a objem komory.

## Zobrazení EKG

Výchozí mřížka zachovává poměr [standardního EKG](https://www.ncbi.nlm.nih.gov/sites/books/NBK549803/) při 25 mm/s a 10 mm/mV. Jeden malý čtverec představuje 40 ms a 0,1 mV. Fyzická velikost na monitoru závisí na displeji. Volba 50 mm/s umožňuje prohlížet podrobnosti jednoho stahu, citlivost 5 mm/mV pomáhá při vysokých výchylkách. Symbol ↕ upozorňuje na ořez. Vlastní časové okno a svislý rozsah zůstávají dostupné při volbě Vlastní.

Kliknutím na křivku posuneš společný kurzor. Žlutá čára označuje čas právě zobrazený ve 3D. Vpravo od ní je předpočítaný průběh. Posuv EKG mění jen měřítko, ovladač 0,25× u tlačítka přehrávání určuje rychlost simulace.

## Prohlídka srdce

- **Anatomie** zobrazí měnící se tvar srdce a popisky viditelných struktur. Tažením model otočíš. Ve Vrstvách můžeš samostatně skrýt plicnici nebo zvolit Celé cévy pro zobrazení vzdálenějších úseků včetně sestupné aorty. Základní pohled tlumí vzdálené konce cév.
- **Řez** začíná příčným řezem v poloze −8 mm. Vyber čelní, boční nebo příčnou rovinu a posuň ji uvnitř srdce. Poloha je relativní k počátku modelu. Rovina se otáčí společně se srdcem. Výplň stěn využívá průseky s CT povrchy. Tlačítko **Krev v řezu** zapne nebo vypne pohyb krvinek a stěn přímo ve zvolené rovině.
- **Krev** zprůhlední srdeční stěny. Ovladače **Plnění** a **Vypuzení** zastaví čas u nejbližšího následujícího maxima průtoku přes mitrální a aortální chlopeň. Ve čtyřech polích se zobrazují okamžité průtoky v ml/s. Kulatá značka zobrazuje poměrné otevření chlopně. Kliknutím na ni přeskočíš na další místní maximum příslušného průtoku. [Kontrola proudnic a cípů](PROUDNICE-DVK.md) uvádí příklady a meze přesnosti. V režimu A/B ukazují hodnoty větve B. Kladné průtoky menší než 1 ml/s mají označení „<1 ml/s“. Zavřeno znamená nulový průtok v modelu.
- **Vzruch** obnoví barevnou mapu aktivace a převodní systém. Změny zobrazení ponechávají experiment i jeho čas beze změny. Pohyb na AV dráze znázorňuje posledních 28 ms před skutečně převedenou komorovou aktivací. U předvolby Wenckebach se na druhém tepu podívej na interval 1 008 až 1 036 ms. U nepřevedené P značka neproběhne. Model nezobrazuje samostatnou přídatnou dráhu WPW ani jednotlivé síňové impulzy při fibrilaci síní.

## První experimenty

1. **Blokáda pravého raménka.** Zvol Nový pokus, A/B a RBBB. Stiskni Další QRS. V A zůstane sinus, v B je pozdější aktivace pravé komory. Zkus ještě 60 ms navíc posuvníkem. Na V1 porovnej pozdní kladnou výchylku, na I a V6 zápornou. V režimu 12 svodů má spodní řádek delší časové okno.
2. **Přemístění V1.** Po novém pokusu otevři Hrudník a zapni BSPM. Zvol V1 a klikni na povrch trupu. Tažením otáčíš model. Při stejné aktivitě se změní měřené napětí, zatímco mapa na těle zůstává stejná. Vlastní svod Δ měří rozdíl míst + a −. Pro zobrazení přídavných svodů rozbal Grafy a rozložení.
3. **Nepřevedená P.** Zvol Nový pokus, AV II · Mobitz II a Oběh. Projdi třetí síňový impulz okolo 1,67 s. Po něm v tomto příkladu nenásleduje QRS ani vypuzení z levé komory. Panely ukazují EKG, tlaky, objem, průtoky a PV smyčky. Hodnoty SV, EF a CO se odvozují z posledního dokončeného stahu.
4. **Vlastní ložisko.** V expertním režimu povol umístění ložiska a klikni na komoru. Fialový bod označí začátek modelové PVC. Další stahy přehraj tlačítkem ▶. Zvolený okamžik zásahu zachová již spuštěné aktivace.
5. **Historie.** Po návratu v čase první změna vytvoří B. Další zásah v B nahradí budoucí zásahy této varianty. Zpět k A zahodí B. Před novým pokusem si důležitý stav pojmenuj v Knihovně. Návrat je standardně možný o pět minut, maximální délka jednoho pokusu je hodina. Větev má limit 1 000 změn.

## Zkus pohyb stěny a časné PVC

1. V základním sinu vyber **Krev** a potom **Krev v řezu**. Porovnej 182 a 460 ms. Sleduj změnu tvaru komor vůči prstencům chlopní. Tlačítkem **Stahy** ve vrstvách můžeš pohyb stěn vypnout.
2. V **Oběhu** mají průtok aortou a plicnicí společnou stupnici. Číslo v popisku udává její horní hranici. Rozsah vychází z celého právě vypočteného úseku a obou větví. Po přepočtu delšího úseku se může změnit.
3. Přes **Knihovna → JSON** načti soubor **Casne-PVC.json**, otevři **A/B** a stiskni **Vzruch**. V A běží sinus, v B je časná komorová extrasystola s vazbou 35 % periody. Počáteční čas je 452 ms. Krokováním po 2 ms sleduj šíření od fialového bodu. Vzdálená část komory si ponechá barvu předchozího zotavení až do místního příchodu nového vzruchu nebo do konce zobrazovaného zotavení.

### Co znamená pohyb v obraze

Objemy z oběhu 0D řídí plynulou deformaci odvozenou od polohy čtyř dutin v CT. Stejnému výchozímu bodu odpovídá stejný posun ve stěně, v krevní náplni i na cévě. U prstenců se pohyb utlumí a prstence zůstávají pevné. Otevření cípů je názorná funkce dopředného průtoku. Poloha ložiska vybraného při stahu se uloží v původních souřadnicích CT.

Pohyb není měřený z časové série CT ani řešený pomocí napětí ve svalovině. Z geometrie neodečítej objem, ejekční frakci či plochu ústí. K číselnému porovnání slouží grafy a hodnoty oběhu. Model stále počítá EKG v referenční geometrii. Barva hlavního modelu ukazuje poslední místní příchod vzruchu, kdežto záložka Komory CT používá vlastní historii prostorové sítě.

## Místní přejímka S8

Samostatné HTML bylo obnoveno z Git zálohy, sestaveno v čisté složce a testováno v češtině a angličtině s blokovanými HTTP/S požadavky. Rozsah ověření, reference a podmínky jsou v S8-PREJIMKA.md. Souhrn otevřených kontrol je v STABILIZACE-DVK.md.

## Přenos

V Knihovně určuje volba **Historie** rozsah, ve kterém můžeš posouvat kurzor a který se uloží do CSV. Je-li kurzor při ručním zkrácení historie příliš daleko v minulosti, přesune se na nejstarší dostupný okamžik. Při načtení uloženého pokusu se naopak rozsah podle potřeby rozšíří, aby se zachoval uložený čas. Při zapnutí hodinového záznamu se výběr kratšího okna dočasně vypne.

CSV vzniká na pozadí po 30 sekundách. Při delším výpočtu uvidíš na tlačítku procenta. Opuštění simulátoru rozpracovaný export ukončí. Nový pokus se počítá od začátku. Hodina při kroku 2 ms v obou větvích může zabrat přes 1 GB. Pro předání celého pokusu k dalším úpravám je úspornější JSON.

- IndexedDB ukládá poslední pokus, pojmenované experimenty a volitelné rozložení v daném prohlížeči. Webová verze vytvoří odkaz s parametry právě upravované větve.
- JSON obsahuje verzi, čas a historii nastavení obou větví. Signály se po importu přepočítají. Pro přenos ze samostatného HTML použij JSON.
- CSV obsahuje zvolené okno historie do posledního dosaženého času, po 2 ms. Sloupec `AV ml/s` je průtok aortální chlopní. PNG zachytí aktuální graf a viditelné modely. PDF využívá dialog tisku prohlížeče.
- Záznam ukládá parametry, ne kopie každého snímku. Worker uchovává kontrolní stavy po pěti sekundách včetně front událostí a stavu oběhu. Při změně časové osy obnoví společnou minulost. Předběžný výpočet slučuje blízké zdroje s podobným časem aktivace. Na export výsledků počkej do dokončení výpočtu.

### Ovládání grafů a mapy

Kliknutím na časovou křivku EKG, tlaku, objemu, průtoku nebo složky XYZ přesuneš kurzor. U smyčky tlak–objem a prostorových průmětů vektoru vodorovná osa čas nevyjadřuje. Ve 3D pohledu můžeš tažením otočit model. Na dotykovém displeji lze stránkou svisle posouvat i přes časový graf Komor CT.

Mapa změn svaloviny používá vlastní barvy. Když ručně zapneš průtok nebo vypneš aktivaci, mapa a její legenda se vypnou. Při otevření jiného pokusu se vypne režim umisťování ohniska kliknutím. Pokud zrušíš výběr všech svodů, zůstane zaškrtnutý svod II.

## Geometrie a výpočty

[Shuang Qian a Martin Bishop, Whole Torso Computational Models, verze 1.0, 2022](https://doi.org/10.5281/zenodo.7253863). Soubor KCL_torso3.zip, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Náhled autorů](https://cemrg.co.uk/models/). Archiv má 1 353 199 bodů a 7 668 479 tetraedrů. Repozitář obsahuje pouze upravená data. Výběr tkání vynechává samostatné prvky implantátu. Anatomické přiřazení oblastí 23, 21, 34, 35 k RA, LA, RV, LV je pracovní interpretace podle polohy, sousednosti, objemu a přítomnosti vláken.

Povrch získáme z hraničních trojúhelníků a zjednodušíme. Vykreslení navíc používá tři dvojice vyhlazovacích kroků s omezením posunu na 0,45 mm u svaloviny a 0,7 mm u velkých cév. Tato úprava nemění průběh EKG. U RV a LV je 95. percentil vzdálenosti původních povrchových uzlů od nejbližšího nového uzlu přibližně 1,08 a 0,86 mm. Tento údaj neměří přesnost segmentace. Výchozí CT je statické. Dráhy, koronární větve, chlopně, stahy a částice průtoku jsou schematické.

Stěna plicnice (12) sousedí s lumen 11, které přes oblast chlopně 17 navazuje na pravou komoru. Stěna aorty (13) sousedí s lumen 14, které přes oblast 18 navazuje na levou komoru. [Schéma krevního oběhu NHLBI](https://www.nhlbi.nih.gov/health/heart/blood-flow) vysvětluje směry toku. Sytá červená v levém srdci a tmavší odstín v pravém označují obě strany oběhu. Saturace se nepočítá. Čtyři náplně dutin a dráhy proudění vycházejí z geometrie CT. Erytrocyty jsou výrazně zvětšené a jejich pohyb při otevřené chlopni závisí na integrálu průtoku. Jednotlivé částice slouží jako značky pohybu a nelze je sledovat jako buňky v celém oběhu.

Graf hran původní sítě používá směr vláken v komorách pro vážení průchodu. Dijkstrův algoritmus poskytuje relativní časy od zvolených počátků a od septa. Výpočet je kombinuje s regionálním odhadem. Přibližně 0,5 % uzlů levé síně mimo hlavní komponentu dostává poslední normalizovaný čas. Soubor sources.json reprezentuje 244 objemově vážených oblastí. Elektrické zdroje používají odhadované směry, časové obálky a regularizované dipóly v homogenním vodiči. Lokální EKG ani BSPM nejsou plným řešením vodivosti všech tkání. Srovnej [metodu polí svodů openCARP](https://opencarp.org/documentation/examples/02_ep_tissue/09_leadfield).

Oběh spojuje osm oddílů objemovou bilancí s časově proměnnou elastancí dutin, odpory a jednosměrnými chlopněmi. Výchozí objemy a tlaky jsou didaktické. U předvolby sinus vychází odhad trvání QRS 84 ms, u RBBB 136 ms. Model počítá samostatné směry dipólů pro aktivaci a zotavení a zohledňuje pozdější aktivaci části bazální oblasti. Pro výchozí sinus ověřujeme také progresi R přes hrudní svody a přechod mezi V3 a V4. Jde o výukový příklad, jednotlivé skutečné záznamy se liší. Starší JSON se přepočítá na současném modelu. Proudění uvnitř dutin se neřeší prostorově. Při fibrilaci používáme ilustrativní fázové pole. Infarkt a ischemie mění lokální příspěvek zdrojů, hypertrofie jejich váhy. Chybí buněčná simulace reentry, individuální anatomické změny a úplné ověření proti měřeným záznamům. Rozsahy ovladačů jsou technické meze modelu.

## Kontroly a opakování

Dílčí testy podle [MSD – EKG](https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiovascular-tests-and-procedures/electrocardiography), [blokády ramének](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/bundle-branch-block-and-fascicular-block) a [AV blokády](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block) popisují pouze zvolené znaky. U všech 24 předvoleb se kontrolují číselné výsledky, vztahy mezi svody a objemová bilance. Žádná předvolba nemá úplné odborné ověření.

```sh
npm run build
node scripts/verify.mjs
node scripts/test-sim.mjs
node scripts/test-cycle.mjs
node scripts/test-ludb.mjs
node scripts/test-ptb.mjs
node scripts/test-field.mjs
node scripts/test-ct-network.mjs
node scripts/test-ct-signal.mjs
node scripts/test-presets.mjs
node scripts/test-reentry.mjs
node scripts/test-volume.mjs
node scripts/test-coupled.mjs
node scripts/test-visual-state.mjs
node scripts/test-mechanics.mjs
node scripts/test-csv.mjs
node scripts/bench-sim.mjs 21
node scripts/verify-sim.cjs
node scripts/offline-sim.mjs DVK-3D.html
node scripts/verify-labs.cjs DVK-3D.html
node scripts/verify-stability.cjs DVK-3D.html
```

Test rozhraní používá projektový WebKit. V macOS dodrž místní pravidla pro spuštění WebKitu. Pro samostatný převod dat použij Python 3.12, NumPy 2.3.3, SciPy a fast-simplification 0.2.0 a spusť `python3 scripts/ct.py cesta/KCL_torso3.zip`. Běžný build Python nepotřebuje. Three.js 0.170.0 se dodává lokálně s licencí v src/sim/LICENSE-three.txt.

Krevní náplně, trasy a výchozí pozice krvinek lze znovu připravit příkazem `python3 scripts/flowpaths.py cesta/KCL_torso3.zip` s dodatečnou knihovnou scikit-image. Tři vypsané deklarace patří na začátek `src/sim/flow3d.js`.

## Rozklad svodu

Kliknutím na bod křivky zastavíš čas a otevřeš panel **Proč má svod tuto výchylku?**. Panel ukáže rozdíl vstupních potenciálů po případné záměně kabelů. U hrudních svodů používá jako referenci průměr tří končetinových potenciálů. RA zde označuje elektrodu pravé ruky. Barevné sloupce ukazují, jak se příspěvky síní a komor v daném svodu sčítají nebo ruší. Rozklad je možný díky modelu. Ze samotného naměřeného svodu se takto určit nedá.

Zkus u výchozího sinu čas 210 ms a přepni v panelu mezi II, aVR a V1. Srdce i okamžik zůstávají stejné. Liší se měřicí dvojice a tím i výsledná výchylka. Při A/B se obě varianty zobrazují vedle sebe na společné stupnici.

Orientační porovnání s prvními 10 sekundami školního svodu II spustíš příkazem `node scripts/compare-lead.mjs Porovnani-II.svg`. Graf obsahuje mediánové tepy zarovnané podle R a normalizované na jeho výšku. Neslouží k ověření absolutního napětí ani k ověření všech svodů.

## Svod II · model a školní záznam

Otevři panel nad křivkami. **Podle měření** použije pro samostatnou sinusovou simulaci interval RR 1 046 ms, nejbližší krok k mediánu 1 046,5 ms. **Výchozí sinus** vrátí původní interval 834 ms. Přepnutí nemění právě zkoumanou větev A ani B.

Tlačítka S, R a T umístí kurzor na příslušný extrém měřeného mediánového tepu, zaokrouhlený na 2 ms. Můžeš také kliknout na graf nebo použít posuvník. Δ je model minus měření v násobcích amplitudy R. Pásmo mezi kvartily vyjadřuje rozptyl hodnot devíti zarovnaných tepů, nikoli meze správnosti modelu. R → T je vzdálenost mezi vrcholy, nikoli interval QT.

Výchozí sinus má v této ukázce korelaci 0,890 a vrchol T přichází o 22 ms dříve. Po přizpůsobení frekvence vychází korelace 0,854 a vrchol T o 6 ms později. Přesná velikost rozdílu závisí na zpracování signálu, volbě okna a konkrétním záznamu. Z jediného příkladu nelze odvodit obecnou korekci.

## Jak předchozí rytmus ovlivní vlnu T

V Knihovně importuj soubor Pamet-rytmu.json. Otevři A/B a rozbal rozklad svodu II. Pokus je zastaven v 15,430 s. Větev A běží od začátku na 120/min. Větev B v čase 5 s zrychlila z 60 na 120/min. Obě větve mají nyní interval mezi aktivacemi komor 500 ms a stejně načasované QRS. V rozkladu porovnej příspěvky komor. Posuň čas na další tepy a sleduj postupné sbližování vln T.

| Veličina v čase 15,430 s | A | B |
|---|---:|---:|
| Poslední interval komor | 500 ms | 500 ms |
| Interval odvozený z vyhlazené frekvence | 500 ms | 867 ms |
| Modelové zpoždění zotavení | 188 ms | 248 ms |

Zpoždění je parametr jednotlivých zdrojů vůči místní aktivaci. QT se měří od začátku QRS do konce T. Zpoždění v tomto panelu proto nelze použít jako QT, QTc ani přesný čas vrcholu T ve svodu. Interval komor vychází z událostí simulátoru, nikoli z detekce vrcholů R.

Po každé přijaté komorové aktivaci se aktualizuje exponenciálně vyhlazená frekvence s časovou konstantou 60 s. Výchozí odhad závisí na zvoleném rytmu. Při fibrilaci komor se paměť vynuluje. Princip pomalé adaptace popisují [studie ambulantních záznamů](https://pubmed.ncbi.nlm.nih.gov/21496165/) a [přehled metod QT/RR](https://pmc.ncbi.nlm.nih.gov/articles/PMC6931730/). Přenos na zpoždění místních zdrojů je vlastní výuková aproximace bez klinické validace.

### Krokování po tepech

V panelu „Proč má svod tuto výchylku?“ zastaví **Předchozí tep** a **Další tep** přehrávání na začátku aktivace komor. V A/B se oba kurzory posouvají podle větve B. Šedé tlačítko znamená, že v dostupném výpočtu tímto směrem není další rozlišitelný tep nebo se data ještě počítají. Samostatné tlačítko **Další QRS** míří 50 ms za začátek aktivace.

Zapni **Zachovat odstup**, pokud chceš porovnat napětí ve stejném čase od aktivace komor. V pokusu Pamet-rytmu.json se z 15,430 s dostaneš na 15,930 s. Oba okamžiky jsou 270 ms po aktivaci ve větvi B. Vrchol T se přitom může posouvat. Kliknutím na křivku si zvolíš jiný odstup. Pokud je sousední cyklus příliš krátký, krok v daném směru se zablokuje. Pro návrat na začátky aktivací volbu vypni.

### Měření mezi dvěma body

V rozkladu svodu vyber **Připnout bod**. Fialová přerušovaná čára označí výchozí čas. Kliknutím na jinou část křivky nebo krokováním posuň žlutý kurzor. Δt a ΔU vždy znamenají aktuální hodnotu minus připnutou. V A/B se napětí odečítají v každé větvi samostatně. Můžeš změnit svod i posunout graf mimo výchozí bod. Tlačítko **Odepnout** měření ukončí.

V pokusu Pamet-rytmu.json připni bod v 15,430 s a bez zachování odstupu klikni na **Předchozí tep**. Ve svodu II uvidíš Δt −270 ms, ve větvi A změnu −0,204 mV a v B −0,332 mV. Měření má časový krok 2 ms. Připnutý bod je dočasný a při změně parametrů simulace, větvení nebo otevření pokusu se zruší.

Pod měřením najdeš také rozdíly v malých čtverečcích. Δt čti vodorovně, ΔU svisle. Záporné hodnoty znamenají posun vlevo nebo dolů. Při posuvu 25 mm/s odpovídá 270 ms vzdálenosti 6,75 čtverečku, při 50 mm/s je to 13,50. Ve vlastním měřítku se přepočet skryje.

### Ruční odečet frekvence

Připni bod na vrcholu R a klikni na jiný vrchol R ve stejném svodu a stejné větvi. V nabídce **Počet intervalů R–R mezi kurzory** zvol počet celých intervalů od 1 do 10. Například od prvního do třetího vrcholu jsou dva intervaly. Při vzdálenosti 1 000 ms tak vychází ruční odhad R–R 500 ms a frekvence 120 tepů/min. Po přesunutí kurzoru zkontroluj počet intervalů. Aplikace vrcholy sama nevyhledává. Výpočet používá absolutní vzdálenost kurzorů a při novém připnutí se vypne.

## Fáze srdečního cyklu v simulátoru

Panel načítá v záložce Oběh časové řady obou komor ze stejného 0D modelu jako grafy. Při větvení zobrazuje větev A i B. Barevné úseky jsou úměrné délce fáze. Klepnutí na řádek přesune simulátor na změnu průtoku, která danou fázi zahájila.

V tomto jednosměrném modelu značí kladný průtok otevřenou chlopeň. Čtyři fáze vymezují uzavření plnicí chlopně, otevření výtokové chlopně, její uzavření a opětovné otevření plnicí chlopně. Cyklus končí dalším uzavřením plnicí chlopně. Při vzorkování po 2 ms lze určit první vzorek nového stavu. EDV je objem při uzavření plnicí chlopně, ESV při uzavření výtokové chlopně. Tepový objem je EDV − ESV a EF je podíl tepového objemu a EDV.

Panel zobrazuje úplnou čtveřici, pokud posloupnost průtokových stavů pokračuje do další ejekce a mezi začátky ejekcí je jedna zaznamenaná aktivace komor. Časy tedy lze číst i před koncem právě zobrazeného tepu, pokud již pracovní okno obsahuje potřebné navazující vzorky. Na konci okna se může zobrazit předchozí úplný cyklus. Při komorové fibrilaci a nepravidelném pořadí chlopňových událostí panel vysvětlí, proč cyklus chybí. Jde o výukové výsledky 0D modelu s jednosměrnými chlopněmi se setrvačností.

V základním sinu začíná komorová událost v 160 ms, mitrální průtok ustane v 190 ms a výtok aortou trvá od 228 do 524 ms. Kliknutím na **Maximum výtoku** přejdeš v prvním cyklu na 340 ms vlevo nebo 276 ms vpravo. Předchozí V–V je interval mezi dvěma komorovými aktivacemi, který končí aktivací před začátkem výtoku. Pomlčka označuje chybějící předchozí interval. Vedle V–V je tlak v kořeni aorty nebo v plicnici při prvním kladném výtoku. V předvolbě Mobitz II zkus časy 2,744 s a 5,246 s. Viz [pauzy a srovnání CT](PAUZY-CT-DVK.md). Horní přehled Oběhu a karta levé komory používají stejný cyklus. Minutový výdej je přepočet jednoho tepu. U dlouhého AV intervalu může průtok ustat už před komorovou aktivací. Délka bezprůtokové fáze proto nemusí odpovídat délce svalové kontrakce. Viz [Physiology, Cardiac Cycle](https://www.ncbi.nlm.nih.gov/books/NBK459327/) a [kontrola oběhu](HEMODYNAMIKA-DVK.md). Tabulku scénářů vytvoříš příkazem `node scripts/test-hemodynamics.mjs Hemodynamika.csv`.

**Před výtokem** ukazuje tlak od prvního do posledního vzorku bez výtoku po předchozí ejekci. Ve výchozím nastavení jsou **Impedance plicnice** i **Potenciace po PVC** nulové. V expertním režimu zkus 20 dyn·s/cm⁵ pro plicnici nebo 15 % pro první běžný stah po PVC. Druhý dostane polovinu přírůstku. Komory CT mají samostatnou volbu Zc plicnice. [Tři pokusy A/B a jejich omezení](TLAK-ZC-PESP-DVK.md) popisují soubory Pauza.json, Plicnice.json a Potenciace.json.

## Porovnání s LUDB

Nad grafem rozbal **12 svodů · model a 15 záznamů LUDB**. Zkus záznam 187 ve svodu II. Tlačítky Původní a Upravený porovnej, jak se změnilo načasování vlny T. Rozbal přehled RMSE a klikni na některý hrudní svod. Pak vyber záznam 195, kde se časová chyba naopak zvětšila. Panel pracuje s předpočítanými průběhy a nezasahuje do běžícího experimentu.

| Skupina | Počet tepů | Medián absolutní chyby R → T před úpravou | Po úpravě | Zhoršení |
|---|---:|---:|---:|---:|
| Deset kalibračních záznamů | 77 | 59 ms | 10 ms | 0 z 10 |
| Pět kontrolních záznamů | 38 | 34 ms | 28 ms | 2 z 5 |

Z pěti kontrolních záznamů mají po změně všechny dřívější modelový vrchol T. Chyby v pořadí ID 187, 193, 195, 198 a 199 činí −2, −6, −45, −34 a −28 ms. Jde o malou kontrolní skupinu ze stejné databáze. Její výsledky jsme viděli před dokončením úpravy. Pro odvození koeficientu se použilo pouze prvních deset záznamů. Zkouška není zaslepená ani klinická. Časová chyba jednoho vrcholu nic nezaručuje o přesnosti amplitudy nebo celého QRS.

**Metoda.** Z 200 hlaviček LUDB 1.0.1 vyhovělo 15 podmínce, že výčet diagnóz obsahuje pouze sinusový rytmus a normální osu. Pořadí je číselné podle ID. Anotace komplexu ve II se zpřesní na lokální maximum v okolí ±24 ms. Pro každý úplný tep se vezme následující anotovaný vrchol T do 500 ms. U každého záznamu se vyhodnotí medián časů R → T. Model má periodu zaokrouhlenou na 2 ms a hledá kladné maximum II v okně 140 až 360 ms po R. Referenční zpoždění zotavení při 72/min se změnilo z 298 na 243 ms odečtením mediánu chyb dělených odmocninou z poměru periody k 833,33 ms. Ostatní části vztahu včetně mezí 185 a 355 ms zůstaly zachované. Mimo pozorované RR 806 až 1 107 ms a u patologií jde o extrapolaci. Čas zotavení ovlivňuje i mapu a 3D.

**Křivky.** Všech 12 svodů má společný počátek v R svodu II. Mediánová izolinie v úseku −76 až −52 ms se odečítá pro každý tep a svod. Průběhy od −250 do +440 ms se ukládají v µV a zobrazují v mV. Zachované amplitudy se mezi osobami liší. RMSE je odmocnina průměrné čtvercové odchylky přes 346 vzorků. Při společném vyhodnocení všech 12 svodů klesl medián RMSE pěti kontrolních záznamů z 0,1118 na 0,1014 mV. Školní panel oproti tomu normalizuje amplitudu podle R.

**Zdroj a opakování.** Odvozené mediány vznikly z [Kalyakulina et al., Lobachevsky University Electrocardiography Database 1.0.1, PhysioNet](https://physionet.org/content/ludb/1.0.1/) pod licencí [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/). [Popis databáze](https://doi.org/10.1109/ACCESS.2020.3029211). Samostatné HTML obsahuje odvozené křivky, bez demografických údajů. Po rozbalení archivu spusť z kořene projektu `node scripts/ludb.mjs /cesta/k/rozbalene-databazi src/sim/ludbData.js`. Skript ověřuje SHA-256 čtených souborů podle manifestu databáze. Běžné testy ani spuštění aplikace nevyžadují archiv.

## Srovnání QRS s PTB-XL

V záložce **QRS · PTB-XL** vyber Sinus, RBBB nebo LBBB a klikni na svod v přehledu. Nech vybráno Vývoj a Výchozí pole. Zkus LBBB a V2. Přepni mezi největším sklonem a těžištěm změn. Čas nula se posune. Korelace se výrazně zvýší, ale modelová amplituda zůstane nízká. Klikni do grafu pro odečet mV. Panel má vlastní čas a nemění parametry A/B.

### Výběr a postup

[Wagner et al., PTB-XL 1.0.3, PhysioNet, 2022](https://physionet.org/content/ptb-xl/1.0.3/) · [DOI](https://doi.org/10.13026/kfzx-aw45) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). V aplikaci jsou nově vypočtené skupinové statistiky, mediány a kvartily. Původní záznamy se do HTML ani do zdrojové složky aplikace nekopírují.

- Pro vývoj vybral skript 24 osob v každé ze tří skupin. Výběr zahrnuje věk 18 až 90 let, příznak lidské kontroly, kód SR s hodnotou 0 podle konvence databáze a výhradně ještě jeden kód NORM, CRBBB nebo CLBBB s hodnotou 100. Pole pro vybrané artefakty, extrasystoly a stimulátor musela být prázdná. To nezaručuje bezchybný signál. Pořadí určuje SHA-256 textu dvk1- následovaného identifikátorem EKG. Pacienti se neopakují. Zastoupení skupin nevypovídá o jejich výskytu v populaci.
- Z každého desetisekundového záznamu při 500 Hz se automaticky hledala výrazná maxima součtu čtverců změn napětí ve 12 svodech za 12 ms. Práh je 22 % z 99,5. percentilu a minimální odstup 320 ms. Z obou okrajů se vynechalo 240 ms. Výsledkem vývojového výběru je 812 oken, z toho 280 pro NORM, 263 pro CRBBB a 269 pro CLBBB. U záznamu 05871 měly detekované intervaly rozsah 594–1 122 ms. Záznam zůstal ve výběru. Detektor nemá ruční anotace každého tepu.
- Pro každý záznam se počítá samostatná výchozí předvolba s periodou podle mediánu odstupů detekovaných QRS zaokrouhlenou na 2 ms. Výchozí pole se podle PTB-XL nedolaďovalo. Pole B používá vývojovou sadu popsanou níže. Oba průběhy procházejí stejnou detekcí. Všechny svody mají společnou časovou nulu buď v maximu změn, nebo v časovém těžišti energie změn v okolí ±90 ms. Po odečtení mediánu mezi −128 a −98 ms se nejprve vytvoří mediánový tep každého záznamu, potom mediány a kvartily napříč osobami. Vodorovná osa je v ms, svislá v mV.
- V okně −100 až +110 ms se z každého páru vypočítá rozdíl mezi maximem a minimem, absolutní chyba tohoto rozpětí a Pearsonovo r. Tabulka CSV uvádí mediány po osobách. Rozdíl dvou mediánů se nemusí rovnat mediánu párových rozdílů. Okno není anotovaná délka QRS. Tvar i pořadí výchylek ovlivňují obě zarovnání.

### Výchozí pole ve V2 na vývojové sadě

| Skupina | Zarovnání | Rozpětí měření | Rozpětí modelu | Medián absolutní chyby | Medián r |
|---|---|---:|---:|---:|---:|
| Sinus | Maximum | 1,512 mV | 0,561 mV | 0,951 mV | 0,675 |
| RBBB | Maximum | 1,169 mV | 0,460 mV | 0,709 mV | −0,241 |
| LBBB | Maximum | 2,736 mV | 0,564 mV | 2,172 mV | 0,150 |
| LBBB | Těžiště | 2,843 mV | 0,564 mV | 2,279 mV | 0,829 |

Jedna geometrie trupu a zjednodušené dipóly nedokážou zachytit rozdíly mezi jednotlivými lidmi. Nové měření ukazuje především problém s nízkým rozpětím hrudních svodů V1–V3. U RBBB ve V2 zůstává r záporné i při použití těžiště. Hodnocení se vztahuje jen na vybrané záznamy a metriky. Model není klinicky validovaný.

### Opakování

Z kořene projektu spusť `python3 scripts/select-ptb.py CESTA` nad složkou s ptbxl_database.csv verze 1.0.3. Potom spusť `python3 scripts/select-holdout.py CESTA`. Poté spusť `python3 scripts/select-fresh.py CESTA`. Soubory sample.json, holdout.json a fresh.json obsahují relativní cesty. Ve stejné složce musí být SHA256SUMS.txt a soubory .hea a .dat pod records500 podle seznamu. Příkaz `node scripts/ptb.mjs CESTA src/sim/ptbData.js` ověří manifest a připraví data pro oba způsoby zarovnání. Příkaz `node scripts/test-ptb.mjs PTB-XL.csv` zkontroluje otisk zdrojů, hodnoty a rozměry a zapíše tabulku. Test ověřuje otisk vstupního kódu včetně model.js, engine.js, disease.js, fieldB.js a fieldC.js. Po jejich úpravě je třeba přepočítat snímek PTB-XL.

## Karty scénářů

Pod výběrem scénáře otevři **Scénář · důkazy a omezení**. Karta uvádí pozorování v modelu, čísla z regresních testů, klinickou souvislost, omezení a odborný odkaz. Po vlastní úpravě, posunu elektrod nebo přechodu v historii se referenční čísla skryjí. Samostatnou předvolbu získáš přes Nový pokus a výběr scénáře. Uvedené hodnoty platí pro výchozí model a nejsou automatickým měřením rozehraného pokusu. Podrobnosti jsou v KONTROLA-SCENARU.md. Žádné kartě není přidělen status úplného ověření pro výuku.

## Reentry

Zvol **Jeden podnět** a sleduj obě čela. Poté zvol **Vyvolat reentry** a projdi tlačítka Lokální blok, Střet vln a Návrat. Na mapě pod okruhem můžeš kliknout na čas a úsek. Kliknutím na konkrétní uzel vybereš řadu a sondu. Tlačítko **Otestovat 113 odstupů** přepočítá protokol S1 a S2 s aktuální rychlostí a ERP. V základním nastavení se při 90 až 195 ms druhý podnět nezachytí, při 200 až 260 ms se vzruch opakovaně vrací a při 265 až 650 ms se v zobrazeném okně nevrací. Jde o výsledky na mřížce po 5 ms, nikoli přesné hranice pro skutečné srdce. Třetí protokol ukazuje efekt přerušení. Experiment nemění původní VT ani VF v 3D modelu.


Model používá prstenec s nevodivým středem. Tkáň reprezentuje 300 uzlů v 60 sloupcích a pěti soustředných řadách. Podél každé řady odpovídá oběh dráze 240 mm. Vykreslené poloměry jsou schematické. Jediný bod stimulu je ve střední řadě v horním sloupci. Aktivace naplánuje příchod k sousedům v obvodovém a příčném směru. Příčná rychlost odpovídá 65 % nastavené obvodové rychlosti. Časy příchodu mají rozlišení 0,1 ms.

Uzel se aktivuje, když od jeho poslední aktivace uplynula alespoň jeho efektivní refrakterní doba (ERP). Osm sloupců po směru hodinových ručiček od stimulu má ERP delší o 65 ms. Obvodová rychlost je v tomto úseku stejná jako ve zbytku prstence. Dva současné příchody z opačných obvodových směrů aktivují uzel jednou a v obvodovém směru dál nepokračují. Model přenáší identitu stimulu a počítá prošlé obvodové kroky, aby rozpoznal úplný návrat k výchozímu bodu.

Anatomické reentry potřebuje jednosměrnou blokádu k indukci a dostatek času, aby se před vracejícím se čelem zotavila tkáň v okruhu. V homogenním úseku lze délku refrakterního úseku odhadnout jako λ = v × ERP. V modelu se pro ukazatel λ používá základní ERP a rychlost odpovídající časovému kroku. Úsek s ERP delší o 65 ms může vyvolat blok i při kratší základní λ. Úplná nevodivá čára přes prstenec demonstruje přerušení dráhy. [Přehled mechanismů arytmií](https://pmc.ncbi.nlm.nih.gov/articles/PMC3164530/) · [Konsenzus HRS/EHRA/APHRS/LAHRS, oddíl 2.2](https://pmc.ncbi.nlm.nih.gov/articles/PMC7223859/)

### Výsledky při základním nastavení

| Protokol | Pozorování |
| --- | --- |
| Kontrola, jen S1 | Dvě čela jednoho vzruchu se na protější straně setkají ve 240 ms ve střední řadě. Každý uzel se aktivuje právě jednou. |
| Indukce, S2 v 230 ms | Při prvním příchodu v 238 ms je tkáň vpravo od stimulu ještě refrakterní. Levým ramenem čelo projde. První návrat po úplném oběhu nastane v 710 ms, další návraty v 1190, 1670 a 2150 ms. |
| Ukončení, přerušení v 800 ms | První návrat je v 710 ms. Čelo dorazí k přerušení ve střední řadě v 854 ms, v poslední řadě v 878,6 ms. Další oběh nevznikne. |
| Příliš časný S2 v 190 ms | Bod stimulu je ještě refrakterní. |
| Pozdní S2 ve 300 ms | Obě ramena vedou. Čela S2 se setkají a zaniknou. |
| ERP 245 ms, rychlost 1,25 m/s, S2 v 270 ms | V pravém rameni vznikne jednosměrná blokáda, ale oběh trvá jen 192 ms. Vracející se vlna narazí na refrakterní tkáň v bodě stimulace. |

Stavy tkáně se při libovolném čase čtou z místních záznamů aktivace. U čerstvě aktivovaného uzlu se čelo zvýrazňuje 24 ms kvůli čitelnosti. Jde o výukový model excitačního děje s prahovou ERP a konstantní rychlostí. Napětí na membráně, iontové proudy a závislost rychlosti na době zotavení se zde nesimulují.

Kontrola výpočtu běží příkazem `node scripts/test-reentry.mjs` z kořene projektu.

## 4B · pole B a kontrolní skupina

V záložce QRS · PTB-XL vyber **Kontrola · 36**, LBBB a V2. Střídej Výchozí pole a Experimentální pole B. Nastavení tohoto panelu je nezávislé na rozehraném pokusu. V hlavním simulátoru zkus import **Pole-LBBB.json** přes Knihovnu a poté A/B. Větve se liší pouze přenosem na elektrody. Po změně modelu se starší JSON přepočítají. Starší konfigurace bez volby přenosu používají výchozí pole.

Původních 72 osob posloužilo pro vývoj hladké prostorové korekce hlavně nad pravou přední částí trupu. Používá vážený součet původního potenciálu a potenciálu v efektivním vzorkovacím bodě. Nejde o skutečné posunutí elektrod ani výpočet vodivosti plic a dalších tkání. Vliv korekce mimo přední oblast plynule mizí. Výchozí končetinové elektrody zůstávají beze změny. Poloha přemístěné elektrody určuje citlivost podle stejného vztahu.

Po vyloučení všech vývojových pacientů se stejnými kritérii vybralo 12 dalších osob na skupinu podle SHA-256 textu dvk-blind-v1- a identifikátoru EKG. V kontrolní sadě je 129, 129 a 128 detekovaných oken. Použita byla stejná verze PTB-XL, nejde o další nezávislé pracoviště. Parametry byly určeny před prvním vyhodnocením kontrolních svodů. Kontrolní výsledky již známe a nelze je znovu použít jako zaslepený test pro další ladění.

| Kontrolní skupina | V1–V3 výchozí → B | V4–V6 výchozí → B |
|---|---:|---:|
| Sinus | 0,895 → 0,431 mV | 0,384 → 0,296 mV |
| RBBB | 0,577 → 0,316 mV | 0,301 → 0,409 mV |
| LBBB | 1,845 → 0,968 mV | 0,292 → 0,397 mV |

Jde o aritmetický průměr tří svodových mediánů absolutní chyby rozpětí při zarovnání na největší sklon. Ve V2 při LBBB mělo měření 2,919 mV, model 0,564 a pole B 1,388 mV. U RBBB a LBBB se boční svody jako skupina zhoršily. Při zarovnání na těžiště a LBBB navíc průměr ze tří mediánů korelací ve V1–V3 klesl z 0,708 na 0,523. Proto je B experimentální. Karty scénářů se vztahují pouze na výchozí pole.

Původní hledání kandidáta lze zopakovat příkazy `node scripts/fit-field.mjs /cesta/input.json` a `python3 scripts/scan-field.py /cesta/input.json` s NumPy a SciPy. Do hledání se předávají jen skupinové průběhy vývojové sady. Diferenciální evoluce se seedem 821 zohledňuje rozpětí i tvar v obou zarovnáních. Použitá varianta ponechává izotropní jádro a hodnotu 1500 v jeho jmenovateli. Šest konstant najdeš ve fieldB.js. Skript pro plné vyhodnocení následně počítá samostatně každý záznam.

## 5B · PAC a PVC

Importuj **PAC-PVC.json** a otevři A/B. Čas 2,312 s zachycuje začátek obou komorových událostí. V A začíná předčasná síňová aktivace v 2,152 s, vytvoří odlišnou P a posune další sinusovou P na 2,986 s. Komorové intervaly 484 a 834 ms mají součet 1 318 ms. V B je předčasná aktivace komor bez příčinné P. Sinusová P v 2,502 s zůstává, další komorová událost přijde v 3,496 s. Součet 484 a 1 184 ms odpovídá dvěma výchozím periodám. V rozkladu svodu lze krokovat mezi aktivacemi podle B.

PAC má pevný ektopický počátek. Při krátké vazbě může být převod blokován. U PVC model předvádí případ s plnou kompenzační pauzou prostřednictvím vynechání příští komorové odpovědi. [Popis možných pauz a jejich výjimek](https://www.ncbi.nlm.nih.gov/sites/books/NBK547713/). Reálné mechanismy vedení nejsou úplně modelovány. U úplné AV blokády jsou náhradní komorové impulzy časovány samostatně. Výskyt extrasystol respektuje nastavení vazby a refrakterity.

## 6B a 6C · CT okruh a signál z části svaloviny

V **CT · okruh** porovnej Jen S1, S1 + S2 a Přerušení. Tlačítka s časy přesunou kurzor na první 2ms vzorek v okamžiku události nebo po něm. Kliknutím na pás změníš sondu. Přepni Detail pásu, otáčej modelem, zkus odstup S2 140, 190 a 240 ms. Zkus také nulové prodloužení ERP při S2 v 190 ms. Tlačítko Obnovit hodnoty vrátí základní průběh.

- Výpočet používá největší spojenou část pásu širokého 4,4 mm na rozhraní oblastí CT 35 a 25. Poloha vychází z hlavní osy objemu levé komory. Zůstalo 2 421 uzlů a 6 728 původních hran. Průsvitné stěny jsou orientační. Podle délky hrany a rychlosti se událost zařadí do časové fronty. Další aktivace je možná až po místní ERP. Návrat se započítá při dosažení stimulačního bodu po skutečném oběhu kolem osy.
- Základní ERP je 145 ms a přidané zpoždění zotavení lokálně až 85 ms. Jde o zadaný gradient. V modelu se při 0,35 m/s a S2 v 190 ms vrátí čelo v časech 575,1, 960,0 a 1 344,8 ms. Od 700 ms lze zablokovat 18 hran napříč pásem. První vlna dorazí k této překážce v 736,8 ms a další úplný návrat nenastane.
- Stav uzlu po aktivaci hladce stoupá během 8 ms a na konci ERP opět klesá. Rozdíl stavů na hraně vytváří směrový dipól v jejím středu. Z potenciálů na standardních místech elektrod vzniká všech 12 svodů. Přerušené hrany přestanou přispívat. Předpočítané koeficienty byly ověřeny přímým součtem po hranách. [Princip polí svodů](https://opencarp.org/documentation/examples/02_ep_tissue/09_leadfield) je zde použit ve zjednodušeném vodiči.
- CSV obsahuje čas v ms a 12 sloupců v relativních jednotkách. Zobrazovaná hodnota je tisícinásobek součtu děleného celkovým počtem hran. Nemá fyzikální kalibraci v mV. Signál vyjadřuje jen příspěvek malého pásu, bez zbytku myokardu a bez tlakového oběhu. Samostatný experiment neřídí původní předvolby VT a VF. Záložka Reentry s 300 uzly je nadále dostupná jako jednodušší příklad.

Geometrie je odvozená z výše citovaného KCL Torso 3. Skript `python3 scripts/ct-network.py /cesta/KCL_torso3.zip` ověří MD5 a obnoví soubor ctGraph.js. Číselné kontroly obsahují test-ct-network.mjs a test-ct-signal.mjs.

## 4C · boční hrudní svody

V **QRS · PTB-XL** vyber **Nová kontrola · 44**, LBBB, V5 a zarovnání na maximální sklon. Pod křivkou najdeš současně odchylku rozpětí a korelaci pro A, B i C. Ve V5 se medián absolutní chyby při přechodu z B na C zvýšil z 0,354 na 0,585 mV. Pro porovnání na živé časové ose načti v Knihovně **Pole-BC.json** a otevři A/B. Levá větev používá pole B a pravá C při stejném RBBB.

Pole C vychází z B. Podle polohy elektrody plynule mění její efektivní vzdálenost od dipólu a zesílení v levé boční části hrudníku. Na výchozích končetinových elektrodách a V1–V3 dává přesně stejný výsledek jako B. Parametry pocházejí ze skupinových šablon 72 vývojových záznamů [PTB-XL 1.0.3](https://physionet.org/content/ptb-xl/1.0.3/). Pro opakování použij export fit-field.mjs z části 4B a `python3 scripts/fit-lateral.py /cesta/input.json`. Jde o empirickou korekci. Vodivosti jednotlivých tkání hrudníku se tu nepočítají.

Po vyloučení všech 108 předchozích osob vybral skript při původních kritériích dalších 44 pacientů v pořadí podle SHA-256 z dvk-newfield-v1- a ID záznamu. Po uzavření parametrů následovalo vyhodnocení 507 oken. Tabulka ukazuje aritmetický průměr tří svodových mediánů absolutní chyby rozpětí V4–V6 v mV. Nižší hodnota znamená menší chybu rozpětí. Tvar křivky se posuzuje zvlášť.

| Skupina | Osoby | Okna | B · sklon | C · sklon | B · těžiště | C · těžiště |
|---|---:|---:|---:|---:|---:|---:|
| NORM | 20 | 240 | 0,328 | 0,320 | 0,317 | 0,294 |
| CRBBB | 4 | 44 | 0,581 | 0,495 | 0,582 | 0,498 |
| CLBBB | 20 | 223 | 0,375 | 0,473 | 0,380 | 0,473 |

Čtyři osoby u CRBBB stačí jen k orientaci. Okna téhož pacienta nejsou nezávislá. Protože u CLBBB chyba stoupla v obou zarovnáních, zůstávají B a C volitelné. Výchozí pole je A. Všechny tři soubory osob už byly vyhodnoceny.

## 5C · prostorové změny svaloviny

Načti **Ischemie-Jizva.json**, otevři porovnání a zapni **Mapa změn svaloviny**. Oba modely používají stejnou geometrii. Barva znázorňuje místní váhu změny. Tlačítko **Vzruch** obnoví časový průběh. Podrobnosti, zdroje a kontrolní odečty jsou v [kontrole scénářů](KONTROLA-SCENARU.md).

- U ischemie se v dolní a boční oblasti levé komory místně opožďuje a zeslabuje aktivace, zkracuje se interval do zotavení a přidává se široká složka poranění.
- Infarct představuje vyhojenou jizvu. Fialové jádro nepřispívá k elektrickému zdroji. V okolní zóně je vedení zpomalené a zotavení posunuté. Průběh akutního infarktu zde není modelován.
- LVH a RVH mění váhu zdrojů volné stěny. RVH ovlivňuje i jejich orientaci. Stěna se v 3D nezvětšuje. Model nemá individuální koronární povodí ani diagnostické prahy.

## 6D · síť uvnitř obou komor

Záložka **Komory CT** používá celý zastoupený objem komorové svaloviny z [KCL Torso 3, Shuang Qian a Martin Bishop](https://doi.org/10.5281/zenodo.7253863), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Oproti CT okruhu se vzruch může šířit také uvnitř stěny a mezi komorami.

Generátor `python3 scripts/volume.py CESTA` potřebuje NumPy, SciPy a původní pts.npy, elem.npy a lon.npy. Z 1 734 848 tetraedrů vytvoří 5 707 reprezentantů při rozteči 3,8 mm. Uvnitř stěny leží 2 763 uzlů. Z 34 928 spojů jich 539 překračuje rozhraní komor. Časy cest po původní síti zohledňují směry vláken. Předpokládané rychlosti jsou 0,82 mm/ms podél a 0,46 mm/ms napříč. Povrch se barví podle příslušného uzlu stejné komory.

Redukce prodlužuje cesty. Při porovnání nejrychlejších tras se stejnými zdroji bez refrakterity byl 95. percentil dodatečného zpoždění 12,35 ms při současném buzení obou komor a 34,04 ms z ohniska PVC. Výstupy převodního systému jsou zadané. Při blokádě chybějí na příslušné straně. Doby od první po poslední aktivaci v modelu jsou 120,43 ms pro sinus, 155,33 ms pro LBBB a 157,77 ms pro RBBB. Tyto údaje popisují šíření po síti. Šířku QRS je třeba měřit ze signálu.

## 6E · propojení vzruchu, svodů a oběhu

**Řez** natočí komory kolmo k příčné rovině −8 mm. Zapni **Krev** a tažením si prohlédni dutiny. **Výchozí pohled** vrátí čelní pohled na rovinu řezu a zruší sondu. Vypnutím řezu se vrátíš k natočení před řezem. Čas a zvolený protokol se nemění. Sonda měří na povrchu komor. Plocha řezu sama o sobě neposkytuje měření uvnitř stěny.

1. V **Komory CT** zvol PVC při ERP 240 ms a vazbě 370 ms. První pravidelný komorový podnět je v čase 160 ms, druhý v 960 ms a PVC ve 1 330 ms. Podnět se rozšíří z pravé komory do levé za celkových 251,79 ms. Kliknutím na povrch komory vybereš nejbližší vrchol zasaženého trojúhelníku. Bílá značka ukazuje místo odběru a pod modelem se vypíšou časy uzlu, který určuje barvu tohoto vrcholu. Žlutá označuje čelo šíření.
2. Zapni **Porovnat se sinem**. Přerušovaná tyrkysová stopa A je sinus, oranžová B je pokus. Model vlevo ukazuje pokus. Každý svod má vlastní symetrický rozsah společný pro obě křivky. Kliknutí do svodu nastaví čas.
3. Přepni graf na **Oběh a PV** a sleduj tlaky, objemy, průtoky a fáze chlopní. Změň zpoždění stahu z 28 na 50 ms. Mechanická odezva se posune, elektrické křivky zůstanou stejné.
4. Změň vazbu na 70 ms. Ohnisko je ještě refrakterní a obě křivky se překryjí. Při 650 ms se předčasný vzruch střetne s další pravidelnou aktivací. Pravidelné podněty pokračují po 800 ms. Hlavní scénář PVC naproti tomu používá vlastní pravidla pro pauzu.

Výpočet sčítá rozdíly stavů sousedních uzlů ve směru hran s váhou podle objemu tkáně a počtu spojů. Pole A/B/C promítá tyto zdroje na elektrody. Svody jsou pouze **komorový příspěvek v relativních jednotkách bez vlny P**. Zesílení 20 slouží k zobrazení. Pro pozadí metody viz [openCARP a svodová pole](https://opencarp.org/documentation/examples/02_ep_tissue/09_leadfield).

Každá aktivace spustí po nastavitelném zpoždění mechanický impuls s postupným zesílením a relaxací. Základní délka 446 ms se mění s periodou. Průměr vážený objemem řídí elastanci každé komory v osmidílném oběhu. Konstantní zpoždění je výukové zjednodušení [elektromechanické vazby](https://pmc.ncbi.nlm.nih.gov/articles/PMC2913183/). Pohyb povrchu i proudění částic jsou schematické.

Jde o samostatný třísekundový pokus s krokem 2 ms. CSV uloží aktivní pokus v 1 501 vzorcích s časem, 12 svody, 14 oběhovými veličinami a oběma mechanickými vstupy. Dlouhá historie, JSON hlavního simulátoru a regionální změny 5C se do této sítě zatím nepřenášejí. Výpočet není klinicky kalibrovaný.

## Omezení po prvním průchodu S1 a S2

[Audit proudnic](S1-PROUDNICE.md) popisuje čtyři vykreslené dráhy a význam velikosti a hustoty částic. [Audit 12 svodů](S2-EKG.md) ukazuje odchylky amplitudy v pravých hrudních svodech, tvaru RBBB ve V2 a počátku QRS a polarity T u LBBB. Scénáře zůstávají výukovými aproximacemi. [Časování](S2-CASOVANI.md) dokumentuje opravu překryvu AF a VF při návratu do stejného rytmu.

## Druhý průchod S1–S3

Při odmítnutí kombinace aplikace zobrazí konkrétní důvod. Dlouhá refrakterita může potlačit některé aktivace i při povoleném nastavení. Trvalé upozornění vysvětluje kolizi u pravidelného sinu, VT a krátce vázané PVC. Podrobnosti jsou v [matici kombinací](S3-KOMBINACE.md).

[Protokol EKG](S2-OVERENI.md) popisuje změnu náběhu flutteru, modelový odhad QT a zamítnuté úpravy LBBB. Vykreslení [povrchů](S1-POVRCH.md) vynechává duplicitní stěny a [výplň](S1-DEFORMACE.md) používá menší značky v deseti rizikových polohách. Nastavení 0D oběhu se nezměnilo.

## Výpadky v hlavním modelu po S8

V nastavení zkus Mobitz II, 180/min, AV 160 ms a ERP 380 ms. Posuň kurzor na 668 ms. První P v 0 ms vedla k V v 160 ms. P v 334 ms měla vyvolat V v 494 ms. Od poslední V uplynulo 334 ms, což je méně než ERP. P v 668 ms vynechá už pravidlo AV. Při ERP 334 ms druhá V projde. Tato ostrá hranice je vlastnost algoritmu s krokem 2 ms. Samotný poměr P a V neurčuje klinický typ blokády.

Upozornění na možný konflikt předpokládá stálé nastavení. Po výpočtu se pro každou větev ukáže poslední příklad každého důvodu v právě vypočteném okně od poslední změny do kurzoru. Čas za šipkou označuje neúspěšný pokus. Při souběhu má přednost pravidlo AV, poté potlačení odpovědi po přijaté PVC a nakonec komorová ERP. PAC může obnovit síňové časování i bez přijaté V. Nepřijatý komorový podnět nespouští stah, síň i doznívající předchozí stah mohou dál ovlivňovat tlaky. U AV III únikové stahy nemají zdroj v P. Vysvětlení se počítá znovu při načtení JSON.

### Kdy přestává časování navazovat

Při změně rytmu nebo režimu AV během pokusu vyznačuje oranžová přerušovaná čára nový začátek časování na časových grafech. Hranice obou větví se v porovnání překrývají, časy v upozornění mají značku A nebo B. Zásah má přednost i před převodem splatným ve stejném kroku. Čekající převody, plán extrasystol, jejich čítače a zesílení po PVC se ruší. Nové pravidlo začíná hned. Při přechodu mezi sinusovými režimy tak vznikne nová P i krátce po původní. Neměř přes hranici pravidelnost rytmu. Samotná změna zpoždění AV nebo frekvence ponechá již naplánovaný převod nebo nejbližší sinusový termín. ERP se čte v okamžiku pokusu o aktivaci.

U změny ze sinu na Mobitz II ve 100 nebo 160 ms zanikne čekající V ze začátku pokusu. Ve 162 ms původní V v 160 ms již proběhla. Nový kandidát v 322 ms je při výchozí ERP 240 ms příliš časný. Přijatá V dál určuje zotavení a načasování stahu. Dříve spuštěné šablony P a V dobíhají. Mechanická aktivace síně však vychází jen z poslední síňové události a nový impuls ji může přerušit. Oběh se neinicializuje znovu. Blokové šablony AF/VF se při restartu ukončují, VF ruší komorový pohon. Symbol na AV dráze ukazuje pouze posledních 28 ms skutečně dokončeného převodu. Po změně budoucího průběhu se tedy může zpětně změnit i tato značka před hranicí.

### Jak číst kontrolní čísla

| Údaj | Postup a meze |
|---|---|
| P → V | Čas přijaté V minus čas zdrojové P podle avFrom. U WPW se zvlášť ověřuje plán 95 ms zaokrouhlený na 96 ms. V AF schází jednotlivá P. Únik a PVC nemají příčinnou P. [PR na EKG](https://pmc.ncbi.nlm.nih.gov/articles/PMC1122394/) začíná první výchylkou P a končí začátkem QRS. |
| V–V a R–R | Rozdíl časů přijatých komorových událostí oproti rozdílu poloh R ve stejném svodu. Karty používají pro svůj příklad kladné maximum ve II a V5 včetně okrajů V až V + 140 ms. Jiné tvary mohou vyžadovat jiný postup. |
| Šířka na kartách | Složené EKG, prvních 12 svodů, od V do V + 200 ms. Poslední minus první vzorek prvního souvislého úseku s alespoň jedním absolutním napětím > 30 µV. Jediný vzorek pod prahem nebo přesně na prahu úsek ukončí. test-sim.mjs v Knihovně používá pro dvě konkrétní křivky okno 160–346 ms. |
| Orientační úhel na kartách | Zaokrouhlený atan2(Σ aVF, Σ I) ve stupních, součet vzorků výsledného EKG od první V do V + 180 ms včetně. Pevné okno může zahrnout jiné složky. |
| Audit S2 | test-ecg-audit.mjs odečte po svodech medián P − 90 až P − 30 ms, hodnotí třetí V v okně −4 až +196 ms, prahy ≥ 20/30/50 µV v některém z 12 svodů. Skupina končí před rozestupem zásahů > 16 ms. Pro osu použije plochy při 30 µV a násobí aVF faktorem 2/√3. Proto může dát jiný úhel. |
| QT a QTc v S2 | test-recovery.mjs používá čtvrtou V, její izolovanou šablonu 0–718 ms a první až poslední vzorek s absolutní amplitudou ≥ 10/20/30 µV v kterémkoli ze 12 svodů. Mezery uvnitř se počítají. Sloupec RR_ms je zde pravidelné V–V, bez detekce R. QT v ms dělíme druhou (Bazett) či třetí (Fridericia) odmocninou intervalu v sekundách. Jde o demonstraci korekcí. [AHA/ACCF/HRS](https://www.ahajournals.org/doi/10.1161/CIRCULATIONAHA.108.191096) popisují jejich omezení včetně vlivu frekvence. |

Například pro sinus při 72/min vychází při 20 µV na izolované šabloně 368 ms (4–372 ms), samostatně ve II a V5 366 ms. Na celé křivce stejné pravidlo dosáhne až na pravý okraj okna, protože zahrnuje i další P. Takový výsledek nelze vydávat za klinické QT. Časy jsou na mřížce po 2 ms.
