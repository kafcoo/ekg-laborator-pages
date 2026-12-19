# EKG laboratoř pro MPC-DVK

Česko-anglická výuková aplikace k převodnímu systému, svodům, rytmům a zpracování EKG. Funguje jako průvodce předmětem: úvodní stránka **Start** vede přes 9 jednotek podle obou částí zkouškových okruhů (od anatomie po arytmie). Každá jednotka má cíle, minimum základů, klíčové pojmy CZ → EN, úkoly v laboratoři, vazbu na cvičení z Moodlu a další krok. Atlas používá syntetické rytmové proužky, filtrace měření ze cvičení a optické mapování pořízená data izolovaného srdce.

## Skripta ke zkoušce

[Česká skripta](https://kafcoo.github.io/ekg-laborator-pages/?lang=cs#skripta/1) a [English study guide](https://kafcoo.github.io/ekg-laborator-pages/?lang=en#skripta/1) pokrývají všech 14 otázek. Z kapitoly můžeš otevřít odpovídající otázku nebo laboratoř. Přepnutí jazyka zachová vybranou kapitolu.

Po sestavení aplikace spustíš kontrolu obou jazykových verzí v projektovém WebKitu příkazem `node scripts/verify-reader.mjs`.

## Spuštění

```bash
cd "04 - Web EKG laborator"   # složka s tímto README
python3 -m http.server 8765 --bind 127.0.0.1
```

Otevři [EKG laboratoř na localhostu](http://127.0.0.1:8765/). Stačí moderní prohlížeč a Python 3 pro lokální server. Data pro lekce jsou už v adresáři `data/`. Internet potřebuješ pro hru EKG Surfers a pro otevření externích zdrojů. Server zastavíš klávesami Ctrl+C.

## Struktura repozitáře

- `src/` obsahuje vstup aplikace a moduly výukových laboratoří, studijní části a sdíleného kódu.
- `styles/` obsahuje styly aplikace.
- `games/` obsahuje samostatnou stránku EKG Surfers. Z aplikace ji otevřeš na záložce **Hra EKG Surfers**. Hra načítá Three.js a písma z internetu.
- `assets/` obsahuje ilustrace a `data/` připravená měření a signály.
- `scripts/` obsahuje kontroly a skript pro obnovu výukových dat. Protokol kontroly je v `docs/`.
- Návod k 3D laboratoři (`#simulator`), původ dat a licence jsou v [docs/SIMULATOR.md](docs/SIMULATOR.md).

## Práce s lekcemi

- **Start a jednotky.** Mapa předmětu jako řetězec srdce → svody → měření → filtrace → detekce R → HRV → arytmie. Každý krok je odkaz na jednotku, jednotky na sebe navazují tlačítkem „Další jednotka“.
- **Převodní systém a anatomie.** Krokování synchronizuje vlnu aktivace ve svalovině s kurzorem na syntetickém EKG. V anatomickém řezu lze přiblížit části srdce a zjistit jejich názvy a funkce. Samostatná mapa ukazuje tok krve a stav chlopní.
- **Atlas.** Vyber libovolné dva z 28 příkladů a porovnej jejich průběhy na společné časové ose. Po vlastním rozboru otevři tabulku intervalů, detail vybraných stahů, vysvětlení a žebříčkový diagram pro první rytmus.
- **Svody a snímání.** Otoč elektrickou osu, přepni Cabrerovo pořadí a vyzkoušej vliv CMRR na průnik brumu.
- **Zpracování signálu.** Porovnej filtry, kroky výukové adaptace Pan–Tompkinsova detektoru a detekce metodou Hamilton. Tlačítko u detekce přenese zvolené značky do lekce HRV.
- **HRV a optika.** Zkus chybějící R, ektopický stah, histogram, Poincarého graf a spektrum ze syntetických NN. U kamery vyber pixel a odliš měřená data od odvozené aktivace.
- **Procvičování.** Čtyři testy A–D (z každé jednotky jedna otázka a tři souhrnné, s vysvětlením a skóre) a tři neanotované proužky.
- **Interaktivní pokusy.** Detektiv původu arytmie a detektiv osy, vzorkování a aliasing, poslechová místa a povodí koronárií, posun spektra VSD, dýchání a pásma HRV, pevný a adaptivní práh, kreslení vlastního laddergramu.
- **3D laboratoř (beta).** Experimentální model srdce v trupu, který propojuje šíření vzruchu, 12 svodů a oběh s PV smyčkami. Začíná pruhem „Začni tady“, jednotky do něj vedou odkazy. Návod a meze modelu jsou v [docs/SIMULATOR.md](docs/SIMULATOR.md).
- **Otázky ke zkoušce.** Čtrnáct rozbalovacích vzorových odpovědí v češtině a angličtině v pořadí podle zkouškových okruhů. Každá odpověď odkazuje na související lekci a uvádí použité podklady.

## Kontrola a přepočet dat

Numerické kontroly lze zopakovat příkazem `node scripts/verify.mjs` v moderním Node.js. Výsledky a omezení jsou v [protokolu kontroly](docs/PROTOKOL.md).

Při změně zdrojových dat spusť `python3 scripts/prepare_data.py` s NumPy a SciPy v prostředí, kde funguje sousední knihovna `py-ecg-detectors`. Skript čte podklady v nadřazeném adresáři a obnoví připravené soubory v `data/`. Pro běžné použití stačí příkaz ke spuštění serveru uvedený výše.

Příkaz `node build.mjs` sestaví čistou složku `dist/` pro Sites a GitHub Pages. GitHub Actions kontroluje pull requesty do větve `source`. Po nahrání změny do této větve nasadí stejný sestavený výstup na GitHub Pages, pokud kontrola projde.

Kontrola otevře všechny záložky v češtině a angličtině pod stejnou cestou jako na GitHub Pages. Ověří interní odkazy a načtení dat, obrázků, stylů a skriptů, včetně odkazů z přehledu chyb ve vložené i samostatné hře. Pro kontrolu hry používá připnutou verzi Three.js z testovacích závislostí.

```bash
npm ci
npx playwright install chromium
npm run build
npm run verify:pages
```

### Lokální WebKit na macOS

Po `npm ci` nainstaluj WebKit odpovídající projektovému Playwrightu příkazem `npx --no-install playwright install webkit`. Spouštěj ho přes projektový Playwright s výchozí cestou k prohlížeči. Jeho launcher nastaví cesty k přibalenému WebKit frameworku.

```bash
node scripts/verify-pages.cjs --webkit-smoke
```

Krátká kontrola otevře aktuální zdrojovou aplikaci na localhostu v headless WebKitu, ověří mobilní i desktopový viewport, přepne motiv a pořídí dva snímky. Nastav `DVK_SCREENSHOTS` na adresář, pokud chceš PNG uložit. Pro úplnou kontrolu sestavené aplikace spusť po buildu `PAGES_TEST_BROWSER=webkit npm run verify:pages`.

V Codexu na macOS požádej už pro první příkaz, který spouští WebKit, o schválení běhu mimo sandbox (`sandbox_permissions: "require_escalated"` u `exec_command`). Sandbox může při registraci WebKitu v AppKitu vyvolat systémový dialog i v headless režimu. Při zamítnutí schválení může uživatel spustit stejný příkaz v Terminálu. Po pádu nejprve zkontroluj nové záznamy v `~/Library/Logs/DiagnosticReports/`. Podrobnosti jsou v [hlášení Codexu #64112](https://github.com/openai/codex/issues/64112).

## Zkoušení a měření

V [otázkách](https://kafcoo.github.io/ekg-laborator-pages/?lang=cs#zkouska) vyber pořadí nebo losování. Vedle nápovědy a ústní odpovědi najdeš interaktivní model, podrobný výklad, častou chybu a doplňující úlohu. Pro odkaz na konkrétní otázku použij například `#zkouska/7`. Odkaz do lekce nastaví související pokus. V téže kartě se můžeš vrátit k rozečtené odpovědi.

Hodnocení se ukládá jen v tomto prohlížeči a sdílí se mezi češtinou a angličtinou. Dalším stisknutím vybraného hodnocení ho zrušíš. Filtr slabých míst zahrnuje volby Váhám a Zopakovat. Změny hodnocení během losování se promítnou do dalšího výběru.

Na grafech s odečtem vyber dva body kliknutím nebo šipkami a klávesou Enter. Δ udává časový odstup. Klávesa Esc měření smaže. V optické laboratoři vybere kliknutí do stopy konkrétní snímek. Grafy s odlišnými časovými základnami se měří samostatně.

Kontroly vizualizací spustíš příkazy `node scripts/verify-visual.mjs cs` a `node scripts/verify-visual.mjs en`. Pro kontrolu rozhraní po buildu spusť `node scripts/verify-browser.cjs` s projektovým Playwrightem a odpovídajícím WebKitem. Volitelná proměnná `DVK_SCREENSHOTS` určuje existující složku pro kontrolní snímky.

## Anatomické mapy a snímání

- V mapě vedení vyber zkratku v řezu nebo název dráhy. Čas se posune na odpovídající část modelového EKG. LAF a LPF jsou přední a zadní fascikl levého raménka. Schéma promítá různé anatomické roviny do jednoho pohledu.
- V anatomii spusť cyklus nebo zvol konkrétní cestu krve. Čísla propojují symboly chlopní s přehledem jejich stavu. Znázorněný žilní návrat a délky fází jsou zjednodušené.
- Ve svodech si přepni IEC a AHA, porovnej kladné a záporné vstupy a procvič všech deset míst na mapě. Rozhodující je kód elektrody.
- V simulátoru snímání porovnej vliv DRL, CMRR, nevyvážení vstupů a posunu výstupní reference. Schéma je idealizovaný model pro 50 Hz. Hodnoty ukazují chování modelu a nejsou specifikací zdravotnického přístroje.
- V detekci QRS mění posuvník toleranci při párování značek od 0 do 200 ms. Výchozí hodnota je 100 ms. Detektory samotné ani předané RR intervaly tím neměníš.

## Licence

Kód je pod licencí MIT ([LICENSE](LICENSE)), výukové texty pod CC BY 4.0. Cizí data a ilustrace mají vlastní licence a záznamy ze cvičení v `data/` licencí repozitáře pokryté nejsou. Podrobnosti jsou v [LICENSE-CONTENT.md](LICENSE-CONTENT.md).
