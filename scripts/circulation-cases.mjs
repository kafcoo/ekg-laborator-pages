import { limits } from "../src/sim/model.js";

const low = Object.fromEntries(
  Object.entries(limits).filter(([key]) => !["r", "l"].includes(key))
    .map(([key, range]) => [key, range[0]]),
);
// Keep these 15 configurations aligned with test-combinations.mjs (S3).
export const mobitz = { r: 0, avMode: 2 };
export const pvc = { extra: 2, lesion: 2 };
export const matrix = [
  ["RBBB + Mobitz II", mobitz],
  ["LBBB + ischemie", { l: 0, lesion: 1 }],
  ["LVH + LAFB", { mass: 160, fasc: 1 }],
  ["AF + RBBB", { rh: 1, r: 0 }],
  ["PVC + jizva", pvc],
  ["Brady + PAC", { hr: 46, extra: 1 }],
  ["Tachy + dlouhá ERP", { hr: 180, erp: 380 }],
  ["nejkratší PVC v ERP", { extra: 2, every: 2, coupling: 35, hr: 180, erp: 150 }],
  ["dlouhé AV s rychlým sinem", { hr: 180, av: 350, erp: 150 }],
  ["VT s vysokou ERP", { rh: 3, erp: 380 }],
  ["minimum průběžných parametrů + RBBB", { ...low, r: 0 }],
  ["brady, LBBB a PVC s jizvou na mezích", {
    hr: 35, av: 350, l: 0, vel: 140, erp: 380,
    extra: 2, every: 2, coupling: 85, focus: 1, lesion: 2,
    mass: 200, rmass: 200, force: 150, pulmonaryZ: 30, pesp: 20,
    res: 165, compliance: 60, sigma: 160, swap: 3,
  }],
  ["vysoká frekvence, nízký odpor a vysoká poddajnost", { hr: 180, erp: 150, res: 55, compliance: 160 }],
  ["projekce B + RBBB a Mobitz II", { projection: 1, ...mobitz }],
  ["projekce C + LBBB a ischemie", { projection: 2, l: 0, lesion: 1 }],
];
