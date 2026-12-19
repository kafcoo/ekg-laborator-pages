// Readable links into the 3D lab: #simulator/<scenario>/<tab>.
// Kept tiny and free of model code so the 2D units can import it
// without loading the simulator. Order matches `cases` in model.js.
export const simSlugs = [
  "sinus",
  "brady",
  "tachy",
  "av1",
  "wenckebach",
  "mobitz2",
  "av3",
  "rbbb",
  "lbbb",
  "lafb",
  "lpfb",
  "pac",
  "pvc",
  "bigeminy",
  "trigeminy",
  "af",
  "flutter",
  "vt",
  "vf",
  "wpw",
  "ischemia",
  "infarct",
  "lvh",
  "rvh",
];

// Tabs a link may open. Advanced ones open the "For advanced users" group.
export const simTabs = ["heart", "ecg", "torso", "hemo", "vector", "compare", "library", "ptb", "loop", "volume", "ct"];
export const advancedTabs = new Set(["ptb", "loop", "volume", "ct"]);

// Rhythms of the 2D arrhythmia atlas that the 3D model can show.
export const atlasToSim = {
  sinus: "sinus",
  pvc: "pvc",
  pac: "pac",
  bigeminy: "bigeminy",
  av1: "av1",
  mobitz1: "wenckebach",
  mobitz2: "mobitz2",
  av3: "av3",
  rbbb: "rbbb",
  lbbb: "lbbb",
  lafb: "lafb",
  lpfb: "lpfb",
  wpw: "wpw",
};

export const simLink = (slug, tab = "heart") => `#simulator/${slug}/${tab}`;
