// Model measurements from scripts/test-presets.mjs, in the order of model.js cases.
export const checks = [
  [
    "V–V 834 ms, od události P ke komorové aktivaci 160 ms. Vrchol R roste ve V1–V5 z 0,124 na 0,874 mV a ve V6 je 0,670 mV.",
    "V–V 834 ms, 160 ms from the P event to ventricular activation. The R peak rises from 0.124 mV in V1 to 0.874 mV in V5 and is 0.670 mV in V6.",
  ],
  [
    "V–V 1306 ms (46/min), P → V 160 ms. První komorový komplex má při prahu 0,03 mV stejných 84 ms jako u výchozího sinu.",
    "V–V 1306 ms (46/min), P → V 160 ms. The first ventricular complex spans 84 ms at the 0.03 mV threshold, as in the baseline sinus rhythm.",
  ],
  [
    "V–V 492 ms (122/min), P → V 160 ms. Při prahu 0,03 mV zůstává šířka prvního komplexu 84 ms.",
    "V–V 492 ms (122/min), P → V 160 ms. The first complex still spans 84 ms at the 0.03 mV threshold.",
  ],
  [
    "Každá událost P má po 260 ms komorovou odpověď. V–V je 834 ms jako u výchozího sinu.",
    "Every P event has a ventricular response after 260 ms. V–V is 834 ms, as in the baseline sinus rhythm.",
  ],
  [
    "P → V se prodlouží ze 160 na 202 a 244 ms. Čtvrtá P se nepřevede a následující V–V trvá 1584 ms.",
    "P → V lengthens from 160 to 202 and 244 ms. The fourth P is blocked, and the resulting V–V interval is 1584 ms.",
  ],
  [
    "Převedené události mají P → V 160 ms. Každá třetí P se nepřevede, V–V se střídá mezi 834 a 1668 ms.",
    "Conducted events have a P → V delay of 160 ms. Every third P is blocked, and V–V alternates between 834 and 1668 ms.",
  ],
  [
    "Síňové události po 834 ms, komorové po 1350 ms (44/min, náhradní rytmus z AV junkce, úzký QRS asi 84 ms jako v sinu). Od poslední P ke druhé až páté komorové události uplyne 516, 198, 714 a 396 ms.",
    "Atrial events recur every 834 ms and ventricular events every 1350 ms (44/min, a junctional escape rhythm with a narrow QRS of about 84 ms, as in sinus rhythm). The second to fifth ventricular events follow the preceding P by 516, 198, 714 and 396 ms.",
  ],
  [
    "První komplex má při prahu 0,03 mV šířku 136 ms proti 84 ms v sinu. V koncové části je V1 kladné (vrchol +0,249 mV), I i V6 záporné.",
    "The first complex spans 136 ms at 0.03 mV versus 84 ms in sinus rhythm. At the end, V1 is positive (peak +0.249 mV) while I and V6 are negative.",
  ],
  [
    "První komplex má při prahu 0,03 mV šířku 150 ms. Jeho koncová část má opačné polarity ve V1 (minimum −0,366 mV) a V6 (maximum +0,467 mV).",
    "The first complex spans 150 ms at the 0.03 mV threshold. Its terminal portion has opposite polarities in V1 (minimum −0.366 mV) and V6 (maximum +0.467 mV).",
  ],
  [
    "Orientační osa z plochy signálu v I a aVF je −55° proti +68° v sinu. Prahová šířka komplexu je 110 ms.",
    "The angle estimated from signal areas in I and aVF is −55° versus +68° in sinus rhythm. The complex spans 110 ms at the 0.03 mV threshold.",
  ],
  [
    "Orientační osa z plochy signálu v I a aVF je +117° proti +68° v sinu. Prahová šířka komplexu je 108 ms.",
    "The angle estimated from signal areas in I and aVF is +117° versus +68° in sinus rhythm. The complex spans 108 ms at the 0.03 mV threshold.",
  ],
  [
    "Předčasná síňová událost v 2152 ms má odlišný tvar vlny P a převede se po 160 ms. Další sinusová událost P se posune na 2986 ms. Okolní intervaly V–V jsou 484 a 834 ms, dohromady méně než dvě výchozí periody. Prahová šířka QRS je 86 ms.",
    "The premature atrial event at 2152 ms produces a differently shaped P wave and conducts after 160 ms. It shifts the next sinus P event to 2986 ms. The surrounding ventricular event intervals (V–V) are 484 and 834 ms, adding up to less than two baseline cycles. The QRS spans 86 ms at the threshold.",
  ],
  [
    "Intervaly komorových událostí (V–V) kolem PVC jsou 484 a 1184 ms. Součet 1668 ms odpovídá dvěma sinusovým periodám. PVC nemá příčinnou P, při prahu 0,03 mV má šířku 140 ms (nad 120 ms) a ve V1 minimum −0,868 mV.",
    "The ventricular event intervals (V–V) around the PVC are 484 and 1184 ms. The combined 1668 ms equals two sinus cycles. The PVC has no causal P wave, spans 140 ms (above 120 ms) at 0.03 mV and reaches −0.868 mV in V1.",
  ],
  [
    "Intervaly komorových událostí (V–V) se střídají po 484 a 1184 ms. Změř vzdálenosti kladných vrcholů ve V5. Proč se jednotlivé intervaly liší, ale součet zůstává stejný? Ve V5 vychází 528 a 1140 ms, ve II 506 a 1162 ms. Kladný vrchol PVC nastává později po události V než u běžného komplexu. Obě dvojice dávají 1668 ms. Prahová šířka první extrasystoly je 140 ms.",
    "The ventricular event intervals (V–V) alternate between 484 and 1184 ms. Measure the distances between positive peaks in V5. Why do the individual intervals differ while the sum stays the same? The distances are 528 and 1140 ms in V5 and 506 and 1162 ms in II. The positive PVC peak occurs later after the V event than the peak of a normal complex. Both pairs add up to 1668 ms. The first ectopic complex spans 140 ms at the threshold.",
  ],
  [
    "Každý třetí komorový komplex je předčasný. Opakují se intervaly komorových událostí (V–V) 834, 484 a 1184 ms. První extrasystola má prahovou šířku 140 ms.",
    "Every third ventricular complex is premature. The ventricular event intervals (V–V) repeat at 834, 484 and 1184 ms. The first ectopic complex spans 140 ms at the threshold.",
  ],
  [
    "Během prvních 6,2 s nemá model samostatné události P. Komorové intervaly kolísají mezi 462 a 952 ms.",
    "The model emits no discrete P events over the first 6.2 seconds. Ventricular intervals vary from 462 to 952 ms.",
  ],
  [
    "Síňové události po 200 ms, komorové po 400 ms. Převod je 2 : 1. První síňové vychýlení v II mezi 30 a 100 ms dosahuje −0,040 až +0,116 mV.",
    "Atrial events recur every 200 ms and ventricular events every 400 ms, with 2:1 conduction. From 30 to 100 ms, the first atrial deflection in II ranges from −0.040 to +0.116 mV.",
  ],
  [
    "Komorové události po 340 ms (176/min). První komplex má při prahu 0,03 mV šířku 128 ms a minimum ve V1 −1,034 mV.",
    "Ventricular events recur every 340 ms (176/min). The first complex spans 128 ms at 0.03 mV and reaches −1.034 mV in V1.",
  ],
  [
    "II kolísá mezi −0,769 a +0,785 mV bez organizovaných stahů. Po první sekundě je průtok aortální chlopní pod 12 ml/s.",
    "Lead II varies from −0.769 to +0.785 mV without organized beats. After the first second, aortic valve flow stays below 12 mL/s.",
  ],
  [
    "P → V se zkrátí na 96 ms a prahová šířka vzroste z 84 na 122 ms. V II je po 18 ms od V napětí 0,188 mV proti 0,337 mV v sinu.",
    "P → V shortens to 96 ms, and the threshold width increases from 84 to 122 ms. Lead II measures 0.188 mV 18 ms after V versus 0.337 mV in sinus rhythm.",
  ],
  [
    "150 ms od komorové události je napětí v II −0,179 mV, ve V5 −0,149 mV a v aVR +0,116 mV. Směr odchylky se liší podle svodu.",
    "At 150 ms from the ventricular event, II is −0.179 mV, V5 is −0.149 mV, and aVR is +0.116 mV. The shift depends on the lead.",
  ],
  [
    "Ve V5 klesne vrchol R z 0,874 na 0,367 mV. Maximum v okně 204–340 ms od V klesne z 0,264 na 0,140 mV.",
    "The V5 R peak falls from 0.874 to 0.367 mV. The maximum in the 204–340 ms window after V falls from 0.264 to 0.140 mV.",
  ],
  [
    "Vrchol R ve V5 vzroste z 0,874 na 1,392 mV a minimum ve V1 klesne z −0,378 na −0,703 mV.",
    "The V5 R peak rises from 0.874 to 1.392 mV, and the V1 minimum falls from −0.378 to −0.703 mV.",
  ],
  [
    "Vrchol R ve V1 vzroste z 0,124 na 1,027 mV a minimum je jen −0,055 mV, takže R ve V1 jasně převládne nad S. Orientační osa se posune z +68° na +97°.",
    "The V1 R peak rises from 0.124 to 1.027 mV and the minimum is only −0.055 mV, so R clearly dominates S in V1. The approximate axis shifts from +68° to +97°.",
  ],
];
