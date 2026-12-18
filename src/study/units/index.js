// Course units: the nine lab modules in the order the course builds them.
// Each unit file exports { topics, chapter, cs, en } (schema in ./README.md).
import { language } from "../../shared/i18n.js";
import anatomie from "./anatomie.js";
import vedeni from "./vedeni.js";
import optika from "./optika.js";
import svody from "./svody.js";
import snimani from "./snimani.js";
import filtrace from "./filtrace.js";
import detekce from "./detekce.js";
import hrv from "./hrv.js";
import atlas from "./atlas.js";

export const units = { anatomie, vedeni, optika, svody, snimani, filtrace, detekce, hrv, atlas };
export const parts = [
  ["anatomie", "vedeni", "optika", "svody"],
  ["snimani", "filtrace", "detekce", "hrv", "atlas"],
];
export const unitOrder = parts.flat();

export function unitText(key) {
  const unit = units[key];
  return unit ? unit[language] || unit.cs : null;
}
