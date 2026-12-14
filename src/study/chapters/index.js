import heartAnatomy from "./heart-anatomy.cs.js";
import heartAnatomyEn from "./heart-anatomy.en.js";
import valves from "./valves.cs.js";
import valvesEn from "./valves.en.js";
import coronary from "./coronary.cs.js";
import coronaryEn from "./coronary.en.js";
import conduction from "./conduction.cs.js";
import conductionEn from "./conduction.en.js";
import actionPotential from "./action-potential.cs.js";
import actionPotentialEn from "./action-potential.en.js";
import axis from "./axis.cs.js";
import axisEn from "./axis.en.js";
import leads from "./leads.cs.js";
import leadsEn from "./leads.en.js";
import artefacts from "./artefacts.cs.js";
import artefactsEn from "./artefacts.en.js";
import amplifier from "./amplifier.cs.js";
import amplifierEn from "./amplifier.en.js";
import electrodes from "./electrodes.cs.js";
import electrodesEn from "./electrodes.en.js";
import sampling from "./sampling.cs.js";
import samplingEn from "./sampling.en.js";
import filtering from "./filtering.cs.js";
import filteringEn from "./filtering.en.js";
import arrhythmias from "./arrhythmias.cs.js";
import arrhythmiasEn from "./arrhythmias.en.js";
import hrv from "./hrv.cs.js";
import hrvEn from "./hrv.en.js";

export const chapters = new Map([
  ["heart-anatomy", { cs: heartAnatomy, en: heartAnatomyEn }],
  ["valves", { cs: valves, en: valvesEn }],
  ["coronary", { cs: coronary, en: coronaryEn }],
  ["conduction", { cs: conduction, en: conductionEn }],
  ["action-potential", { cs: actionPotential, en: actionPotentialEn }],
  ["leads", { cs: leads, en: leadsEn }],
  ["axis", { cs: axis, en: axisEn }],
  ["artefacts", { cs: artefacts, en: artefactsEn }],
  ["amplifier", { cs: amplifier, en: amplifierEn }],
  ["electrodes", { cs: electrodes, en: electrodesEn }],
  ["sampling", { cs: sampling, en: samplingEn }],
  ["filtering", { cs: filtering, en: filteringEn }],
  ["arrhythmias", { cs: arrhythmias, en: arrhythmiasEn }],
  ["hrv", { cs: hrv, en: hrvEn }],
]);
