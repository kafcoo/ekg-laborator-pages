import { checks } from "./checks.js";
import { defaults, electrodes, limits, preset } from "./model.js";

const msd =
  "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/";
const sources = {
  sinus: [
    "Merck Manual · Overview of Arrhythmias",
    "https://www.merckmanuals.com/en-ca/professional/cardiovascular-disorders/overview-of-arrhythmias-and-conduction-disorders/overview-of-arrhythmias?media=print",
  ],
  av: ["MSD Manual · Atrioventricular Block", msd + "atrioventricular-block"],
  branch: [
    "MSD Manual · Bundle Branch Block and Fascicular Block",
    msd + "bundle-branch-block-and-fascicular-block",
  ],
  pac: [
    "StatPearls · Premature Atrial Contractions",
    "https://www.ncbi.nlm.nih.gov/sites/books/NBK559204/",
  ],
  pvc: [
    "Merck Manual · Ventricular Premature Beats",
    "https://www.merckmanuals.com/en-CA/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/ventricular-premature-beats-vpb",
  ],
  af: ["MSD Manual · Atrial Fibrillation", msd + "atrial-fibrillation"],
  flutter: ["MSD Manual · Atrial Flutter", msd + "atrial-flutter"],
  vt: [
    "MSD Manual · Ventricular Tachycardia",
    msd + "ventricular-tachycardia-vt",
  ],
  vf: [
    "MSD Manual · Ventricular Fibrillation",
    msd + "ventricular-fibrillation-vf",
  ],
  wpw: [
    "MSD Manual · Wolff–Parkinson–White Syndrome",
    msd + "wolff-parkinson-white-wpw-syndrome",
  ],
  mi: [
    "ESC/ACC/AHA/WHF · Fifth Universal Definition of MI (2026)",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC13523810/",
  ],
  hypertrophy: [
    "AHA/ACCF/HRS · ECG Changes Associated With Cardiac Chamber Hypertrophy",
    "https://www.jacc.org/doi/10.1016/j.jacc.2008.12.015",
  ],
};

const card = (source, model, clinical, limit) => ({
  source: sources[source],
  model,
  clinical,
  limit,
});

// Kept in model.js preset order. The numeric result comes from checks.js.
export const evidence = [
  card(
    "sinus",
    [
      "Ve svodu II sleduj pořadí P, QRS a T a pravidelné rozestupy mezi komplexy.",
      "In lead II, follow the P–QRS–T sequence and the regular spacing between complexes.",
    ],
    [
      "P odpovídá depolarizaci síní, QRS depolarizaci komor a T jejich repolarizaci.",
      "P represents atrial depolarization, QRS ventricular depolarization, and T ventricular repolarization.",
    ],
    [
      "Předloha má pevný rytmus. Variabilita při dýchání a normální rozptyl tvarů v populaci jsou mimo rozsah modelu.",
      "The preset uses a fixed rhythm. Respiratory variability and the normal range of waveforms across people are outside its scope.",
    ],
  ),
  card(
    "sinus",
    [
      "Porovnej delší vzdálenost mezi komplexy QRS se Sinusem a sleduj P před každým QRS.",
      "Compare the longer spacing between QRS complexes with Sinus and look for a P wave before each QRS.",
    ],
    [
      "U dospělých se pomalý sinusový rytmus může objevit například ve spánku nebo u sportovců.",
      "In adults, a slow sinus rhythm may occur during sleep or in trained athletes.",
    ],
    [
      "Frekvence je nastavená přímo. Model nepopisuje příčiny zpomalení.",
      "The rate is set directly. The model does not represent why the rhythm slows.",
    ],
  ),
  card(
    "sinus",
    [
      "Porovnej kratší vzdálenost mezi komplexy QRS se Sinusem a sleduj zachovaný převod vln P.",
      "Compare the shorter spacing between QRS complexes with Sinus and follow the preserved conduction of P waves.",
    ],
    [
      "Rychlejší sinusový rytmus se běžně objevuje při námaze a může doprovázet onemocnění.",
      "A faster sinus rhythm commonly occurs during exertion and can accompany illness.",
    ],
    [
      "Model zvyšuje frekvenci přímo. Nezahrnuje autonomní odpověď na námahu ani horečku.",
      "The model raises the rate directly. It omits autonomic responses to exercise and fever.",
    ],
  ),
  card(
    "av",
    [
      "Mezi P a QRS je oproti Sinusu větší odstup. Každý síňový impulz se převede.",
      "The gap from P to QRS is longer than in Sinus. Every atrial impulse conducts.",
    ],
    [
      "AV blok I. stupně má v povrchovém EKG PR nad 200 ms při převodu 1 : 1.",
      "First-degree AV block has a surface ECG PR interval over 200 ms with 1:1 conduction.",
    ],
    [
      "AV čas modelu je rozdíl časů událostí. PR na EKG měříme od začátku P do začátku QRS.",
      "Model AV timing is the difference between event timestamps. Surface PR is measured from P onset to QRS onset.",
    ],
  ),
  card(
    "av",
    [
      "Sleduj tři převody s rostoucí prodlevou, po nich vlnu P bez QRS a nový cyklus s kratší prodlevou.",
      "Follow three beats with increasing conduction delay, then a P wave without a QRS, followed by a new cycle with a shorter delay.",
    ],
    [
      "Tento vzorec ukazuje zjednodušenou Wenckebachovu periodu (stejné přírůstky PR). Klasická perioda má přírůstky postupně menší a RR se před pauzou zkracuje.",
      "This sequence illustrates a simplified Wenckebach periodicity (equal PR increments). In the classic form the increments shrink and the RR interval shortens before the pause.",
    ],
    [
      "Model opakuje pevný cyklus. Poměr převodu i růst PR mohou v klinickém záznamu kolísat.",
      "The model repeats a fixed cycle. Conduction ratios and PR increments can vary on clinical recordings.",
    ],
  ),
  card(
    "av",
    [
      "Každá třetí P zůstane bez QRS. U převedených stahů sleduj stejnou prodlevu.",
      "Every third P wave lacks a QRS. Look for an unchanged conduction delay on conducted beats.",
    ],
    [
      "U vzorce Mobitz II nastává výpadek bez předchozího prodlužování PR.",
      "In the Mobitz II pattern, a beat drops without preceding PR prolongation.",
    ],
    [
      "Pevný převod 3 : 2 je vybraný příklad. Při izolovaném převodu 2 : 1 samotná pravidelnost PR typ nerozliší.",
      "A fixed 3:2 ratio illustrates one example. With isolated 2:1 conduction, PR regularity alone cannot distinguish the type.",
    ],
  ),
  card(
    "av",
    [
      "Porovnej dvě časové řady. Vlny P běží rychleji a postupně mění polohu vůči komplexům QRS.",
      "Compare two event sequences. P waves run faster and shift position relative to the QRS complexes.",
    ],
    [
      "Při úplném AV bloku se žádný síňový impulz nepřevede a komory aktivuje pomalejší náhradní rytmus z AV junkce (úzký QRS) nebo z komory (široký QRS).",
      "In complete AV block, no atrial impulse conducts, and a slower escape rhythm from the AV junction (narrow QRS) or the ventricle (wide QRS) activates the ventricles.",
    ],
    [
      "Náhradní rytmus z AV junkce (úzký QRS, 40–60/min) je v modelu pevně načasovaný. Únik z komory by měl širší QRS a pomalejší frekvenci (20–40/min), ten model nepopisuje.",
      "The model uses a fixed junctional escape timing (narrow QRS, 40–60/min). An escape from the ventricle would have a wider QRS and a slower rate (20–40/min), which the model does not represent.",
    ],
  ),
  card(
    "branch",
    [
      "Porovnej pozdní aktivaci pravé komory a závěr QRS ve svodech V1, I a V6 s předvolbou Sinus.",
      "Compare late right ventricular activation and the terminal QRS in V1, I and V6 with Sinus.",
    ],
    [
      "Úplná blokáda pravého raménka u dospělých rozšiřuje QRS a typicky mění závěrečnou výchylku ve V1 a laterálních svodech.",
      "Complete right bundle branch block in adults widens QRS and typically changes its terminal deflection in V1 and lateral leads.",
    ],
    [
      "Model zpožďuje aktivaci pravé komory. Ve výchozím přenosu se tvar QRS ve V2 liší od malé srovnávací skupiny PTB-XL (4 záznamy).",
      "The model delays right ventricular activation. In the baseline transfer, the QRS shape in V2 differs from the small PTB-XL comparison group (4 records).",
    ],
  ),
  card(
    "branch",
    [
      "Porovnej pozdější aktivaci levé komory a šířku QRS proti Sinusu. Zkontroluj také polaritu v I, V1 a V6.",
      "Compare delayed left ventricular activation and QRS width with Sinus. Also inspect polarity in I, V1 and V6.",
    ],
    [
      "Pro úplnou blokádu levého raménka je typický široký QRS, převážně negativní ve V1 a se širokým R v laterálních svodech.",
      "Complete left bundle branch block typically has a wide QRS, predominantly negative in V1, with a broad R in lateral leads.",
    ],
    [
      "Model zpožďuje aktivaci levé komory. Ve výchozím přenosu zůstává Q v I a V6. Ve V1, V5 a V6 má T stejnou polaritu jako hlavní výchylka QRS.",
      "The model delays left ventricular activation. In the baseline transfer, Q waves persist in I and V6. In V1, V5 and V6, T has the same polarity as the main QRS deflection.",
    ],
  ),
  card(
    "branch",
    [
      "Porovnej změnu směru QRS se Sinusem ve svodech I a aVF.",
      "Compare the change in QRS direction with Sinus in leads I and aVF.",
    ],
    [
      "Blokáda levého předního fasciklu typicky posune osu doleva. Hodnotí se i tvar komplexu v končetinových svodech.",
      "Left anterior fascicular block typically shifts the axis leftward. Limb-lead morphology also matters.",
    ],
    [
      "Model přidává regionální zpoždění a mění svislou složku zdrojů. Odhad osy odpovídá očekávanému směru. Šířka naměřená z modelu zůstává pod 120 ms, jak se u blokády fascikulu očekává. Léze a hypertrofie mění jen elektrický obraz, ne stah a oběh.",
      "The model adds a regional delay and changes the vertical source component. The axis estimate agrees with the expected direction. The measured model width stays below 120 ms, as expected for a fascicular block. Lesions and hypertrophy change only the electrical picture, not contraction or circulation.",
    ],
  ),
  card(
    "branch",
    [
      "Porovnej změnu směru QRS se Sinusem ve svodech I a aVF.",
      "Compare the change in QRS direction with Sinus in leads I and aVF.",
    ],
    [
      "Blokáda levého zadního fasciklu typicky vede k pravé ose. U klinické interpretace je třeba zhodnotit i jiné příčiny pravé osy.",
      "Left posterior fascicular block typically produces a rightward axis. Clinical interpretation also considers other causes of right axis deviation.",
    ],
    [
      "Regionální zpoždění a změna zdrojů (svislé i boční složky) zde ilustrují posun osy doprava, v modelu asi na +117°. Klinickou hranici osy je třeba posuzovat zvlášť. Léze a hypertrofie mění jen elektrický obraz, ne stah a oběh.",
      "Regional delay and an adjustment of the vertical and lateral source components illustrate the rightward shift, to about +117° in the model. The clinical axis threshold is a separate criterion. Lesions and hypertrophy change only the electrical picture, not contraction or circulation.",
    ],
  ),
  card(
    "pac",
    [
      "Hledej síňovou aktivaci, která přijde před očekávaným dalším sinusovým impulzem.",
      "Look for atrial activation ahead of the next expected sinus impulse.",
    ],
    [
      "Síňová extrasystola se obvykle projeví časnou P odlišného tvaru. Může se převést na komory, případně zůstat blokovaná.",
      "A premature atrial beat usually produces an early P wave with a different shape. It may conduct to the ventricles or be blocked.",
    ],
    [
      "Zvolené ektopické ložisko je pevné. Přestavení sinusového rytmu je zjednodušené. Při krátké vazbě může zůstat komorová odpověď blokovaná.",
      "The ectopic origin is fixed. Sinus reset is simplified. Short coupling may block ventricular conduction.",
    ],
  ),
  card(
    "pvc",
    [
      "Sleduj předčasnou komorovou aktivaci s tvarem odlišným od sinusového QRS.",
      "Look for premature ventricular activation with a shape distinct from the sinus QRS.",
    ],
    [
      "Komorová extrasystola obvykle vytváří časný, široký QRS bez příčinné vlny P.",
      "A premature ventricular beat usually produces an early, wide QRS without a causal P wave.",
    ],
    [
      "Model má při zvoleném prahu šířku 140 ms, tedy nad 120 ms jako u komorové extrasystoly. Předvolba ponechá sinusový rytmus a vynechá odpověď komor na následující P. Ukazuje jeden typ kompenzační pauzy.",
      "The threshold width is 140 ms, above 120 ms as expected for a ventricular extrasystole. This preset keeps sinus timing but suppresses the ventricular response to the next P, illustrating one type of compensatory pause.",
    ],
  ),
  card(
    "pvc",
    [
      "Po každém převedeném sinusovém stahu hledej komorovou extrasystolu.",
      "Look for a ventricular premature beat after each conducted sinus beat.",
    ],
    [
      "Komorová bigeminie je opakované střídání jednoho sinusového stahu a jedné extrasystoly.",
      "Ventricular bigeminy is the repeated alternation of a sinus beat and a ventricular premature beat.",
    ],
    [
      "Pravidelné střídání vychází z předem nastaveného vkládání extrasystol.",
      "The regular alternation comes from scheduled insertion of premature beats.",
    ],
  ),
  card(
    "pvc",
    [
      "Po dvou převedených sinusových stazích hledej komorovou extrasystolu.",
      "Look for a ventricular premature beat after two conducted sinus beats.",
    ],
    [
      "V tomto vzorci komorové trigeminie je každý třetí komorový stah extrasystolou.",
      "In this pattern of ventricular trigeminy, every third ventricular beat is premature.",
    ],
    [
      "Pravidelné trojice vycházejí z předem nastaveného rozvrhu a refrakterity modelu.",
      "The repeating groups of three follow the model's schedule and refractory rule.",
    ],
  ),
  card(
    "af",
    [
      "Sleduj nepravidelné rozestupy QRS a kolísající základní linii bez organizovaných vln P.",
      "Look for irregular QRS spacing and a fluctuating baseline without organized P waves.",
    ],
    [
      "U fibrilace síní se organizované P ztrácejí a komorová odpověď bývá nepravidelně nepravidelná.",
      "Atrial fibrillation lacks organized P waves and usually has an irregularly irregular ventricular response.",
    ],
    [
      "Nepravidelnost generuje pseudonáhodný časovač a síňový signál vytváří fázové pole. Mechanismus šíření a selekce impulzů v AV uzlu jsou zjednodušené.",
      "A seeded random timer generates the irregularity and a phase field produces the atrial signal. Propagation and AV nodal filtering are simplified.",
    ],
  ),
  card(
    "flutter",
    [
      "Sleduj dva pravidelné síňové impulzy na jednu komorovou aktivaci.",
      "Look for two regular atrial impulses per ventricular activation.",
    ],
    [
      "Typický flutter síní často vede v poměru 2 : 1. Flutterové vlny mohou v dolních svodech tvořit pilovitý vzor.",
      "Typical atrial flutter often conducts at 2:1. Flutter waves can form a sawtooth pattern in the inferior leads.",
    ],
    [
      "Model plánuje převod 2 : 1 a používá vlastní tvar síňového signálu. Kruhový reentry okruh a typické pilovité vlny zůstávají schematické.",
      "The model schedules 2:1 conduction and uses a custom atrial waveform. The re-entry circuit and characteristic sawtooth waves remain schematic.",
    ],
  ),
  card(
    "vt",
    [
      "Porovnej rychlé opakující se komorové komplexy a zvlášť načasovanou síňovou aktivitu.",
      "Compare the rapid, repeating ventricular complexes and the independently timed atrial activity.",
    ],
    [
      "Monomorfní komorová tachykardie mívá opakující se široké komplexy. AV disociace, je-li patrná, podporuje komorový původ.",
      "Monomorphic ventricular tachycardia tends to have repeating wide complexes. AV dissociation, when present, supports a ventricular origin.",
    ],
    [
      "Model opakuje aktivaci z jednoho ohniska. Zachycené a splynulé stahy ani proměnlivá hemodynamika VT zde nejsou modelovány.",
      "The model repeats activation from one focus. Capture beats, fusion beats, and the range of VT hemodynamics are outside its scope.",
    ],
  ),
  card(
    "vf",
    [
      "Na křivce sleduj nepravidelné kmity bez opakovaných QRS. V průtocích sleduj útlum pulzní ejekce.",
      "Look for irregular oscillations without recurring QRS complexes. In the flow plots, follow the loss of pulsatile ejection.",
    ],
    [
      "Fibrilace komor má neuspořádaný elektrický obraz a postrádá účinné stahy komor.",
      "Ventricular fibrillation has a disorganized electrical pattern and lacks effective ventricular contractions.",
    ],
    [
      "Signál tvoří fázové pole. Časové úseky simulace jsou bloky výpočtu, bez významu komorových stahů.",
      "A phase field generates the signal. Simulation segments are computational blocks with no meaning as ventricular beats.",
    ],
  ),
  card(
    "wpw",
    [
      "Porovnej s předvolbou Sinus kratší čas k aktivaci komor a časnou část komplexu QRS.",
      "Compare the shorter time to ventricular activation and the early QRS with Sinus.",
    ],
    [
      "Při manifestní preexcitaci jsou charakteristické krátký PR a počáteční pozvolný náběh QRS, delta vlna.",
      "Manifest pre-excitation characteristically shows a short PR and a slurred initial QRS upstroke, the delta wave.",
    ],
    [
      "Model zkracuje odstup a upravuje aktivaci a šířku dílčích impulzů. Jde o analogii preexcitace s omezeným tvarem delta vlny.",
      "The model shortens the delay and adjusts activation and source pulse width. This is a pre-excitation analogy with limited delta-wave fidelity.",
    ],
  ),
  card(
    "mi",
    [
      "Porovnej odchylku mezi QRS a T ve svodech II, V5 a aVR při stejném měřítku.",
      "Compare the deflection between QRS and T in leads II, V5, and aVR at the same scale.",
    ],
    [
      "Ischemie může měnit ST nebo T. Význam závisí na svodu, sousedních svodech, vývoji a klinickém kontextu.",
      "Ischemia can alter ST or T. Interpretation depends on the lead, neighboring leads, evolution, and clinical context.",
    ],
    [
      "V části levé komory je aktivace pomalejší, místní zotavení od aktivace kratší a po QRS vzniká samostatná složka poranění. Časný pokles je ukázkou pro toto nastavení svodů. Léze a hypertrofie mění jen elektrický obraz, ne stah a oběh.",
      "A left ventricular region activates later, recovers sooner after local activation, and contributes a separate post-QRS injury component. The downward deflection illustrates this lead arrangement. Lesions and hypertrophy change only the electrical picture, not contraction or circulation.",
    ],
  ),
  card(
    "mi",
    [
      "Oproti Sinusu porovnej R a pozdější kladnou výchylku ve V5.",
      "Compare the V5 R wave and later positive deflection with Sinus.",
    ],
    [
      "Po prodělaném infarktu může jizva ovlivnit komorový komplex i repolarizaci. Klinická interpretace závisí na dalších nálezech.",
      "A healed infarct scar can affect the ventricular complex and repolarization. Clinical interpretation depends on other findings.",
    ],
    [
      "Jádro jizvy je elektricky neaktivní. Na přechodu do okolní tkáně jsou zdroje postupně silnější a aktivace i zotavení jsou opožděné. Léze a hypertrofie mění jen elektrický obraz, ne stah a oběh. Jizva tedy v modelu „nestahuje méně“.",
      "The scar core is electrically inactive. Sources gradually gain strength toward the surrounding myocardium, and activation and recovery are delayed in the border zone. Lesions and hypertrophy change only the electrical picture, not contraction or circulation. The scar therefore does not “contract less” in the model.",
    ],
  ),
  card(
    "hypertrophy",
    [
      "Při stejném měřítku porovnej amplitudu komorového signálu se Sinusem.",
      "At the same scale, compare ventricular signal amplitude with Sinus.",
    ],
    [
      "Hypertrofie levé komory může zvětšit voltáž v některých svodech a měnit repolarizaci.",
      "Left ventricular hypertrophy can increase voltage in some leads and alter repolarization.",
    ],
    [
      "Model zesiluje zdroje především při volné stěně levé komory a mírně zpožďuje jejich aktivaci. Jde o elektrickou aproximaci při pevné geometrii. Voltáž ve V5 vzroste asi o 60 %; absolutní hodnoty v mV jsou modelové, klinická kritéria v mV (například Sokolow–Lyon) na model nepřenášej. Léze a hypertrofie mění jen elektrický obraz, ne stah a oběh.",
      "The model mainly strengthens sources near the LV free wall and slightly delays their activation. It represents the electrical effect on a fixed geometry. The V5 voltage rises by about 60 %; the absolute mV values belong to the model, so do not apply clinical mV criteria (such as Sokolow–Lyon) to it. Lesions and hypertrophy change only the electrical picture, not contraction or circulation.",
    ],
  ),
  card(
    "hypertrophy",
    [
      "Porovnej příspěvek pravé komory k QRS se Sinusem, zejména v pravých hrudních svodech.",
      "Compare the right ventricular contribution to QRS with Sinus, especially in right precordial leads.",
    ],
    [
      "Hypertrofie pravé komory může vychylovat síly QRS doprava a dopředu, projevy se však liší.",
      "Right ventricular hypertrophy can shift QRS forces rightward and anteriorly, though patterns vary.",
    ],
    [
      "Model zvýrazňuje pravou přední část volné stěny. Místní síly zesílí a stočí se doprava a dopředu, takže R ve V1 převládne nad S a osa se posune doprava. Jde o elektrickou aproximaci při pevné geometrii. Léze a hypertrofie mění jen elektrický obraz, ne stah a oběh.",
      "The model emphasizes the right anterior free wall. Local electrical forces increase and point more rightward and anteriorly, so R dominates S in V1 and the axis shifts right. It represents the electrical effect on a fixed geometry. Lesions and hypertrophy change only the electrical picture, not contraction or circulation.",
    ],
  ),
];

const keys = Object.keys(limits);

export function mountEvidence(element, tr) {
  const localize = ([cs, en]) => tr(cs, en);
  const doc = element.ownerDocument;
  Object.assign(element.style, {
    display: "grid",
    gap: "0.65rem",
    minWidth: "0",
    marginBlock: "0.75rem 0.25rem",
    lineHeight: "1.5",
    overflowWrap: "anywhere",
  });

  function section(title, content, highlight = false) {
    const row = doc.createElement("div");
    Object.assign(row.style, {
      minWidth: "0",
      padding: "0.55rem 0.8rem",
      borderInlineStart: highlight
        ? "3px solid var(--accent)"
        : "1px solid var(--accent-border)",
      borderRadius: "0.35rem",
    });
    if (highlight) row.style.background = "var(--accent-surface)";
    const label = doc.createElement("strong");
    label.style.display = "block";
    label.textContent = title;
    row.append(label, content);
    return row;
  }

  let rendered;
  return (config, standalone = true) => {
    const standardElectrodes = config.pos.every((p, i) =>
      p.every((value, j) => value === electrodes[i][j]),
    );
    const index =
      standalone && standardElectrodes && !config.origin
        ? preset.findIndex((p) =>
            keys.every((key) => config[key] === (p[key] ?? defaults[key])),
          )
        : -1;
    if (index === rendered) return;
    rendered = index;
    const entry = evidence[index];
    if (!entry) {
      element.replaceChildren(
        section(
          tr("Upravený pokus", "Modified experiment"),
          tr(
            "Dílčí testy platí pro samostatné předvolby ve výchozím nastavení elektrod. Vlastní kombinace a přechody v historii posuzuj jako experiment.",
            "The individual checks apply to standalone presets with default electrode placement. Treat custom combinations and transitions in replay history as experiments.",
          ),
        ),
      );
      return;
    }

    const [label, url] = entry.source;
    const link = doc.createElement("a");
    link.href = url;
    link.textContent = label;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const rows = [
      section(
        tr("Co sledovat", "What to look for"),
        localize(entry.model),
        true,
      ),
    ];
    if (checks[index]) {
      const measurement = section(
        tr("Dílčí měření v modelu", "Individual model check"),
        localize(checks[index]),
      );
      const method = doc.createElement("small");
      Object.assign(method.style, {
        display: "block",
        marginBlockStart: "0.35rem",
        color: "var(--muted)",
      });
      method.textContent = tr(
        "V–V je odstup dvou komorových událostí modelu, P → V je odstup modelových událostí P a V. R–R se na křivce měří mezi vrcholy R ve stejném svodu. Na výsledném EKG od V do V + 200 ms měříme šířku QRS od prvního do posledního vzorku prvního souvislého úseku, kde alespoň jeden z 12 svodů překročí v absolutní hodnotě 0,03 mV. Orientační úhel je atan2 ze součtů aVF a I od V do V + 180 ms bez korekce měřítka.",
        "V–V is the time between model ventricular events, and P → V is the time between model P and V events. On the trace, measure R–R between R peaks in the same lead. On the summed ECG from V to V + 200 ms, QRS width spans the first to last sample of the first continuous run with absolute amplitude above 0.03 mV in any of 12 leads. The approximate angle uses atan2 of the unscaled aVF and I sums from V to V + 180 ms.",
      );
      measurement.append(method);
      rows.push(measurement);
    }
    rows.push(
      section(tr("Souvislost s EKG", "ECG context"), localize(entry.clinical)),
      section(tr("Meze modelu", "Model limitations"), localize(entry.limit)),
      section(tr("Klinický zdroj", "Clinical source"), link),
    );
    element.replaceChildren(...rows);
  };
}
