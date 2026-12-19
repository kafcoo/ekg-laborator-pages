# Licence obsahu a cizích souborů

*English summary below.*

| Co | Licence |
|---|---|
| **Zdrojový kód** (`src/`, `styles/`, `scripts/`, `games/`, `build.mjs`, `index.html`), pokud níž není uvedeno jinak | MIT, viz [`LICENSE`](LICENSE) |
| **Výukové texty**: skripta, zkouškové otázky, jednotky, testy, výklady a popisky v aplikaci, `docs/` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.cs). Lze je sdílet a upravovat i pro výuku, s uvedením autora a odkazu na tento repozitář. |
| **Ilustrace srdce** `assets/heart-cutaway.svg` (a její použití v Převodním systému a Anatomii) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), autoři Wapcaplet, Stenemo, Jmarchn ([Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Diagram_of_the_human_heart_(no_labels).svg)) |
| **Geometrie trupu a srdce** `assets/sim/` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), Shuang Qian a Martin Bishop, King's College London, *Whole Torso Computational Models* (KCL Torso 3), [doi 10.5281/zenodo.7253863](https://doi.org/10.5281/zenodo.7253863) |
| **Odvozené statistiky PTB-XL** `src/sim/ptbData.js` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), Wagner et al., PTB-XL 1.0.3, PhysioNet, [doi 10.13026/kfzx-aw45](https://doi.org/10.13026/kfzx-aw45) |
| **Odvozené tepy LUDB** `src/sim/ludbData.js` | [ODC-By 1.0](src/sim/LICENSE-LUDB.txt), Kalyakulina et al., LUDB 1.0.1, PhysioNet, [doi 10.1109/ACCESS.2020.3029211](https://doi.org/10.1109/ACCESS.2020.3029211) |
| **Three.js** `src/sim/three.js` (a v hře z CDN) | MIT, Three.js Authors, viz [`src/sim/LICENSE-three.txt`](src/sim/LICENSE-three.txt) |
| **Písma ve hře** (Titan One, Rubik, načítaná z CDN) | SIL Open Font License 1.1 |
| **Záznamy ze cvičení MPC-DVK** `data/` (EKG, RR, filtrace, optické mapování izolovaného srdce) | **Nejsou pod licencí tohoto repozitáře.** Pocházejí z výuky předmětu MPC-DVK (VUT FEKT) a práva zůstávají jejich autorům. Zde jsou použité jen pro výukové účely. Pro jiné použití je potřeba souhlas autorů. |

Podrobný původ dat 3D laboratoře (výběr záznamů, zpracování, citace) je v [`docs/SIMULATOR.md`](docs/SIMULATOR.md).

## English summary

- Source code: MIT (see `LICENSE`).
- Teaching texts (study guide, exam answers, units, tests, explanations, `docs/`): CC BY 4.0.
- Third-party files keep their own licences: heart illustration CC BY-SA 4.0 (Wikimedia Commons), KCL Torso 3 geometry CC BY 4.0, PTB-XL statistics CC BY 4.0, LUDB beats ODC-By 1.0, Three.js MIT, game fonts SIL OFL 1.1.
- Seminar recordings in `data/` come from the MPC-DVK course (Brno University of Technology) and are **not** covered by this repository's licences. They are included for teaching only.
