# EKG laboratoř pro MPC-DVK

Česká výuková aplikace k převodnímu systému, svodům, rytmům a zpracování EKG. Učivo a zdroje jsou propojené s oběma stranami zkouškových okruhů přímo v aplikaci. Atlas používá syntetické rytmové proužky, filtrace měření ze cvičení a optické mapování pořízená data izolovaného srdce.

## Spuštění

```bash
cd ekg-laborator
python3 -m http.server 8765 --bind 127.0.0.1
```

Otevři [EKG laboratoř na localhostu](http://127.0.0.1:8765/). Stačí moderní prohlížeč a Python 3 pro lokální server. Data pro lekce jsou už v adresáři `data/`. Internet potřebuješ pouze pro otevření odkazovaných externích zdrojů. Server zastavíš klávesami Ctrl+C.

## Práce s lekcemi

- **Převodní systém a anatomie.** Krokování synchronizuje vlnu aktivace ve svalovině s kurzorem na syntetickém EKG. V anatomickém řezu lze přiblížit části srdce a zjistit jejich názvy a funkce. Samostatná mapa ukazuje tok krve a stav chlopní.
- **Atlas.** Vyber libovolné dva z 28 příkladů a porovnej jejich průběhy na společné časové ose. Po vlastním rozboru otevři tabulku intervalů, detail vybraných stahů, vysvětlení a žebříčkový diagram pro první rytmus.
- **Svody a snímání.** Otoč elektrickou osu, přepni Cabrerovo pořadí a vyzkoušej vliv CMRR na průnik brumu.
- **Zpracování signálu.** Porovnej filtry, kroky výukové adaptace Pan–Tompkinsova detektoru a detekce metodou Hamilton. Tlačítko u detekce přenese zvolené značky do lekce HRV.
- **HRV a optika.** Zkus chybějící R, ektopický stah, histogram, Poincarého graf a spektrum ze syntetických NN. U kamery vyber pixel a odliš měřená data od odvozené aktivace.
- **Procvičování.** Tři neanotované proužky a 12 otázek s vysvětlením odpovědí.
- **Otázky ke zkoušce.** Čtrnáct rozbalovacích vzorových odpovědí v češtině a angličtině v pořadí podle zkouškových okruhů. Každá odpověď odkazuje na související lekci a uvádí použité podklady.

## Kontrola a přepočet dat

Numerické kontroly lze zopakovat příkazem `node verify.mjs` v moderním Node.js. Výsledky a omezení jsou v [protokolu kontroly](PROTOKOL.md).

Při změně zdrojových dat spusť `python3 prepare_data.py` s NumPy a SciPy v prostředí, kde funguje sousední knihovna `py-ecg-detectors`. Skript čte podklady v nadřazeném adresáři a obnoví připravené soubory v `data/`. Pro běžné použití stačí příkaz ke spuštění serveru uvedený výše.

Statickou distribuční složku pro Sites vytvoří příkaz `node build.mjs`.

## Zkoušení a měření

V [otázkách](https://kafcoo.github.io/ekg-laborator-pages/?lang=cs#zkouska) vyber pořadí nebo losování. Vedle nápovědy a ústní odpovědi najdeš interaktivní model, podrobný výklad, častou chybu a doplňující úlohu. Pro odkaz na konkrétní otázku použij například `#zkouska/7`. Odkaz do lekce nastaví související pokus. V téže kartě se můžeš vrátit k rozečtené odpovědi.

Hodnocení se ukládá jen v tomto prohlížeči a sdílí se mezi češtinou a angličtinou. Dalším stisknutím vybraného hodnocení ho zrušíš. Filtr slabých míst zahrnuje volby Váhám a Zopakovat. Změny hodnocení během losování se promítnou do dalšího výběru.

Na grafech s odečtem vyber dva body kliknutím nebo šipkami a klávesou Enter. Δ udává časový odstup. Klávesa Esc měření smaže. V optické laboratoři vybere kliknutí do stopy konkrétní snímek. Grafy s odlišnými časovými základnami se měří samostatně.

Kontroly vizualizací spustíš příkazy `node verify-visual.mjs cs` a `node verify-visual.mjs en`. Pro kontrolu rozhraní po buildu spusť `node verify-browser.cjs` s dostupným balíčkem playwright-core a odpovídajícím WebKitem. Volitelná proměnná DVK_SCREENSHOTS určuje existující složku pro kontrolní snímky.

## Anatomické mapy a snímání

- V mapě vedení vyber zkratku v řezu nebo název dráhy. Čas se posune na odpovídající část modelového EKG. LAF a LPF jsou přední a zadní fascikl levého raménka. Schéma promítá různé anatomické roviny do jednoho pohledu.
- V anatomii spusť cyklus nebo zvol konkrétní cestu krve. Čísla propojují symboly chlopní s přehledem jejich stavu. Znázorněný žilní návrat a délky fází jsou zjednodušené.
- Ve svodech si přepni IEC a AHA, porovnej kladné a záporné vstupy a procvič všech deset míst na mapě. Rozhodující je kód elektrody.
- V simulátoru snímání porovnej vliv DRL, CMRR, nevyvážení vstupů a posunu výstupní reference. Schéma je idealizovaný model pro 50 Hz. Hodnoty ukazují chování modelu a nejsou specifikací zdravotnického přístroje.
- V detekci QRS mění posuvník toleranci při párování značek od 0 do 200 ms. Výchozí hodnota je 100 ms. Detektory samotné ani předané RR intervaly tím neměníš.
