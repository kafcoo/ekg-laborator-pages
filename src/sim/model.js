import { fieldC } from "./fieldC.js";
import { fieldB } from "./fieldB.js";
import {
  activationShiftAt,
  diseaseAt,
  hypertrophyAt,
  recoveryShiftAt,
} from "./disease.js";
// Coordinates in mm. Positive axes point left, superior and anterior.
export const sites = [
  "RA",
  "LA",
  "LL",
  "RL",
  "V1",
  "V2",
  "V3",
  "V4",
  "V5",
  "V6",
  "V7",
  "V8",
  "V9",
  "V3R",
  "V4R",
  "V5R",
  "V6R",
  "+",
  "−",
];
export const electrodes = [
  [-168, 80, -25],
  [149, 80, -25],
  [76, -118, 73],
  [-99, -118, 77],
  [-33, 0, 101],
  [2, 0, 102],
  [30, -12, 97],
  [59, -25, 88],
  [106, -25, 78],
  [149, -25, -14],
  [130, -25, -113],
  [65, -25, -190],
  [14, -25, -201],
  [-68, -12, 97],
  [-100, -25, 94],
  [-148, -25, 74],
  [-182, -25, -16],
  [70, 10, 87],
  [-63, 6, 98],
];
export const leads = [
  "I",
  "II",
  "III",
  "aVR",
  "aVL",
  "aVF",
  ...sites.slice(4, 17),
  "Δ",
];
export const cases = [
  "Sinus",
  "Brady",
  "Tachy",
  "AV I",
  "AV II · Wenckebach",
  "AV II · Mobitz II",
  "AV III",
  "RBBB",
  "LBBB",
  "LAFB",
  "LPFB",
  "PAC",
  "PVC",
  "Bigeminy",
  "Trigeminy",
  "AF",
  "Flutter",
  "VT",
  "VF",
  "WPW",
  "Ischemia",
  "Infarct",
  "LVH",
  "RVH",
];
export const preset = [
  {},
  { hr: 46 },
  { hr: 122 },
  { av: 260 },
  { avMode: 1 },
  { avMode: 2 },
  { avMode: 3 },
  { r: 0 },
  { l: 0 },
  { fasc: 1 },
  { fasc: 2 },
  { extra: 1 },
  { extra: 2 },
  { extra: 2, every: 2 },
  { extra: 2, every: 3 },
  { rh: 1 },
  { rh: 2 },
  { rh: 3 },
  { rh: 4 },
  { wpw: 1, av: 95 },
  { lesion: 1 },
  { lesion: 2 },
  { mass: 160 },
  { rmass: 180 },
];
export const defaults = {
  hr: 72,
  av: 160,
  r: 100,
  l: 100,
  vel: 100,
  erp: 240,
  avMode: 0,
  rh: 0,
  fasc: 0,
  extra: 0,
  every: 4,
  coupling: 58,
  focus: 0,
  lesion: 0,
  wpw: 0,
  mass: 100,
  rmass: 100,
  force: 100,
  pulmonaryZ: 0,
  pesp: 0,
  res: 100,
  compliance: 100,
  sigma: 100,
  swap: 0,
  pos: electrodes,
};
export const limits = {
  hr: [35, 180],
  av: [70, 350],
  r: [0, 100],
  l: [0, 100],
  vel: [60, 140],
  erp: [150, 380],
  every: [2, 8],
  coupling: [35, 85],
  mass: [70, 200],
  rmass: [70, 200],
  force: [50, 150],
  pulmonaryZ: [0, 30],
  pesp: [0, 20],
  res: [55, 165],
  compliance: [60, 160],
  sigma: [60, 160],
  avMode: [0, 3],
  rh: [0, 4],
  fasc: [0, 2],
  extra: [0, 2],
  focus: [0, 1],
  lesion: [0, 2],
  wpw: [0, 1],
  swap: [0, 3],
};
export function check(c) {
  if (
    !c ||
    (c.projection !== undefined && ![0, 1, 2].includes(c.projection)) ||
    (c.origin != null &&
      (!Array.isArray(c.origin) ||
        c.origin.length !== 3 ||
        c.origin.some((v) => !Number.isFinite(v) || Math.abs(v) > 100))) ||
    !Array.isArray(c.pos) ||
    c.pos.length !== sites.length ||
    !c.pos.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 3 &&
        p.every((x) => Number.isFinite(x) && Math.abs(x) < 300),
    )
  )
    return false;
  return Object.entries(limits).every(
    ([k, [a, b]]) =>
      ((k === "pulmonaryZ" || k === "pesp") && c[k] === undefined) ||
      Number.isInteger(c[k]) && c[k] >= a && c[k] <= b,
  );
}
export function conflict(c) {
  return conflictReason(c) !== null;
}
export function conflictReason(c) {
  if (!c.r && !c.l) return "bundles";
  if (c.rh && c.extra) return "rhythmEctopy";
  if (c.wpw && c.avMode) return "wpwAv";
  if (c.rh && c.avMode) return "rhythmAv";
  if (c.fasc && !c.l) return "leftFascicle";
  if (c.rh && c.wpw) return "rhythmWpw";
  return null;
}
export const sinusPeriod = (c) => Math.ceil(60000 / c.hr / step) * step;
// Junctional escape rhythm of complete AV block: 40–60/min, narrow QRS (lecture 01, slide 47).
export const escapePeriod = 1350;
export const vtPeriod = 340;
export function timingCautions(c) {
  const cautions = [];
  const period = sinusPeriod(c);
  // Fixed settings only. Wenckebach adds 42 ms between successive
  // candidates in a group. The pause to the next group is 2*period - 84.
  const spacing = c.avMode === 1 ? period + 42 : period;
  if ((!c.rh && c.avMode !== 3 && c.erp > spacing) || (c.rh === 3 && c.erp > vtPeriod))
    cautions.push("rateErp");
  if (c.extra === 2) {
    const nativePeriod = c.avMode === 3 ? escapePeriod : period;
    const pvcDelay = Math.ceil((nativePeriod * c.coupling) / (100 * step)) * step;
    if (pvcDelay < c.erp) cautions.push("pvcErp");
  }
  return cautions;
}
export const clamp = (v, l = 0, h = 1) => Math.max(l, Math.min(v, h));
export const rightDelay = (c) => 78 * (1 - c.r / 100),
  leftDelay = (c) => 86 * (1 - c.l / 100);
export function delay(t, x, y, z, c, kind, travel = 0, septum = 0) {
  const blend = (distance) => 0.62 * distance + 0.38 * travel;
  if (t < 30 && kind === "pac")
    return 6 + 0.72 * Math.hypot(x - 12, y + 22, z + 42);
  if (t === 23) return 6 + 52 * blend(clamp((30 - y + (x + 60) * 0.55) / 78));
  if (t === 21) return 39 + 53 * blend(clamp((x + 55 + (30 - y) * 0.36) / 102));
  const rv = t === 34;
  const localShift = activationShiftAt(t, x, y, z, c);
  if (kind === "pvc" || kind === "vt") {
    const [ox, oy, oz] = c.origin ?? [c.focus ? 44 : -19, -22, 18];
    // A ventricular extrasystole spreads cell to cell from its focus, slower
    // than the Purkinje-driven sinus beat, so its QRS is wider than 120 ms.
    return 6 + Math.hypot(x - ox, y - oy, z - oz) * (kind === "pvc" ? 1.7 : 1.34) + localShift;
  }
  const d = rv ? rightDelay(c) : leftDelay(c);
  const span = rv
    ? clamp((22 - x + z * 0.45 + 0.45 * (y + 35)) / 98)
    : clamp((x - 2 + 0.32 * (y + 28)) / 73);
  // Fascicular block adds a regional delay: 20 ms keeps the anterior block below
  // 120 ms (Surawicz 2009), 35 ms for the posterior one.
  const fasc =
    !rv && ((c.fasc === 1 && y > 0) || (c.fasc === 2 && y <= 0)) ? (c.fasc === 1 ? 20 : 35) : 0;
  const blocked = 1 - (rv ? c.r : c.l) / 100;
  const path = travel * (1 - blocked) + septum * blocked;
  const normal = (rv ? 8 : 0) + (0.65 * span + 0.35 * path) * (rv ? 64 : 77);
  // Smooth transition to later activation in the basal region. Share the
  // same delay between the surface map, chest potentials and all ECG leads.
  const late = rv ? 0 : clamp((x - 13) / 8) * clamp((y - 1) / 10);
  return (
    ((normal * (1 - late) + late * (69 + 0.18 * y + 0.08 * (x - 30))) * 100) /
      c.vel +
    d * (0.48 + 0.52 * span) +
    fasc +
    (c.wpw && x >= 25 ? 15 : 0) +
    localShift
  );
}
export function project(p) {
  const [a, b, f] = p,
    w = (a + b + f) / 3;
  return [
    b - a,
    f - a,
    f - b,
    a - (b + f) / 2,
    b - (a + f) / 2,
    f - (a + b) / 2,
    ...p.slice(4, 17).map((x) => x - w),
    p[17] - p[18],
  ];
}
export function field(point, src, v, projection = 0) {
  if (projection === 2) return fieldC(point, src, v);
  if (projection === 1) return fieldB(point, src, v);
  const x = point[0] - src[1],
    y = point[1] - src[2],
    z = point[2] - src[3];
  return (
    (16000 * (x * v[0] + y * v[1] + z * v[2])) /
    Math.pow(1500 + x * x + y * y + z * z, 1.5)
  );
}
// Educational regional dipoles. Timing depends on CT position. Directions are model assumptions.
function source(s, c, kind) {
  const [t, x, y, z, w] = s,
    at = t < 30,
    rv = t === 34;
  const d = delay(t, x, y, z, c, kind, s[5], s[6]);
  let v;
  if (at)
    v =
      kind === "pac"
        ? [-0.46, 0.8, t === 23 ? 0.49 : -0.38]
        : [0.48, -0.89, t === 23 ? 0.6 : -0.57];
  else if (kind === "pvc" || kind === "vt")
    v = [c.focus ? -1 : 1, 0.3, c.focus ? 0.6 : -0.62];
  else if (rv)
    v = [
      -0.22 - 0.64 * (1 - c.r / 100),
      -0.22 + 0.04 * (1 - c.r / 100),
      0.25 + 0.61 * (1 - c.r / 100),
    ];
  else if (x < 17) v = [-0.35, 0.17, 0.42];
  else if (y > 6) v = [-0.24, 0.95, -0.58];
  else v = [1.24, -0.98, 0.49];

  if (!at && c.fasc) v[1] += c.fasc === 1 ? 1.32 : -0.8;
  // LPFB: the lateral (leftward) component weakens as well, so the frontal axis
  // reaches the right axis range (+90° to +180°, Surawicz 2009), not just its border.
  if (!at && c.fasc === 2) v[0] -= 0.6;

  const affected = diseaseAt(t, x, y, z, c);
  const mass = hypertrophyAt(t, x, y, z, c);
  // The added RV free-wall sources shift the regional moment right and anterior,
  // enough for a dominant R in V1 and a right axis (Hancock 2009).
  if (rv && mass > 0) {
    v[0] -= 1.7 * mass;
    v[2] += 2.0 * mass;
  }
  const baseGain = (w * (at ? 0.115 : rv ? 0.58 : 2.55) * 100) / c.sigma;
  const viable = 1 - (c.lesion === 2 ? 1 : 0.12) * affected;
  const gain = baseGain * (1 + mass) * viable;
  const repol = rv ? [-0.08, -0.42, 0.24] : [0.86, -0.69, 0.55];
  if (rv) repol[2] -= 1.19 * (1 - c.r / 100);
  if (kind === "vt" || kind === "pvc")
    for (let k = 0; k < 3; k++) repol[k] = -v[k];
  return {
    s,
    d,
    v: v.map((a) => a * gain),
    at,
    repol: repol.map((a) => a * gain),
    affected,
    recoveryShift: recoveryShiftAt(t, x, y, z, c),
    injury: c.lesion === 1 && affected > 0
      ? [-0.94, 0.77, -0.44].map((a) => a * baseGain * affected * 0.19)
      : null,
  };
}
const gauss = (x, w) => Math.exp(-0.5 * (x / w) ** 2);
// A smooth phase-field illustration, no cellular re-entry solver.
// A 4.2 second periodic phase keeps block boundaries continuous.
export function phase(x, y, z, t) {
  const a = (2 * Math.PI * t) / 4200;
  return (
    Math.sin(
      24 * a + 0.085 * x - 0.052 * y + 0.72 * Math.sin(5 * a + 0.061 * z),
    ) *
      0.58 +
    Math.sin(31 * a + 0.11 * z + 0.039 * y) * 0.27 +
    Math.cos(17 * a - 0.12 * y + 0.014 * x) * 0.15
  );
}
// Shared illustrative delay relative to local activation, not QT or QTc.
export function recoveryDelay(cycle) {
  // LUDB sinus subset, lead II. See scripts/ludb.mjs for the calibration.
  return Math.round(clamp(243 * Math.sqrt((cycle * 72) / 60000), 185, 355));
}
export function wave(s, age, c, kind, offset = 0, recovery) {
  if (kind === "vf" || kind === "af")
    return age < 600 ? 0.66 * phase(s.s[1], s.s[2], s.s[3], age + offset) : 0;
  const u = age - s.d;
  if (age < 0 || u < -40 || u > 540) return 0;
  if (s.at && c.rh === 2) {
    // Smooth both the event boundary and the local polarity reversal.
    const onset = clamp(Math.min(age, u + 40) / 12);
    return onset * onset * (3 - 2 * onset) * Math.tanh(u / 10) * gauss(u, 44);
  }
  if (s.at) return clamp(age / 8) * gauss(u, 13) - 0.15 * gauss(u - 145, 37);

  if (s.recovery) {
    const center = recovery + s.recoveryShift;
    return 0.118 * gauss(u - center, u < center ? 46 : 32);
  }
  if (s.injuryCurrent) {
    // Broad post-QRS injury component relative to the model's zero baseline.
    return clamp((u - 32) / 58) * gauss(u - 118, 49);
  }
  return clamp(age / 8) * gauss(u, (c.wpw ? 15 : 8) + 1.4 * s.affected);
}
export function dipoles(src, c, kind, preview = false) {
  let list = src
    .filter((s) => s[0] < 30 === ["p", "pac", "af"].includes(kind))
    .map((s) => source(s, c, kind));
  if (preview) {
    // Merge nearby sources with similar activation times. Preserve regional
    // boundaries where the waveform changes and sum both dipole moments.
    const groups = new Map();
    for (const item of list) {
      const [tag, x, y] = item.s;
      const lesionRegion = Math.ceil(4 * item.affected);
      const region = tag === 35 ? (x < 17 ? 1 : y > 6 ? 2 : 3) : 0;
      const key = `${tag}/${region}/${lesionRegion}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    const phaseOnly = kind === "af" || kind === "vf";
    const merged = [];
    for (const group of groups.values()) {
      group.sort((a, b) => b.s[4] - a.s[4]);
      for (let i = 0; i < group.length; i++) {
        const a = group[i];
        if (!a) continue;
        const [tag, ax, ay, az, aw] = a.s;
        let partner = -1;
        // Phase varies with position. Other waves also depend on local delay.
        let distance = (phaseOnly ? 17 : 28) ** 2;
        for (let j = i + 1; j < group.length; j++) {
          const b = group[j];
          if (!b) continue;
          const [, bx, by, bz] = b.s;
          const delayDistance = phaseOnly ? 0 : 4 * (a.d - b.d);
          const score =
            (ax - bx) ** 2 +
            (ay - by) ** 2 +
            (az - bz) ** 2 +
            delayDistance ** 2;
          if (score < distance) {
            distance = score;
            partner = j;
          }
        }
        if (partner < 0) {
          merged.push(a);
          continue;
        }
        const b = group[partner];
        group[partner] = null;
        const [, bx, by, bz, bw] = b.s;
        const share = bw / (aw + bw);
        merged.push({
          ...a,
          s: [
            tag,
            ax + share * (bx - ax),
            ay + share * (by - ay),
            az + share * (bz - az),
            aw + bw,
          ],
          d: a.d + share * (b.d - a.d),
          affected: a.affected + share * (b.affected - a.affected),
          recoveryShift: a.recoveryShift + share * (b.recoveryShift - a.recoveryShift),
          injury: a.injury?.map((q, k) => q + b.injury[k]) ?? null,
          v: a.v.map((q, k) => q + b.v[k]),
          repol: a.repol.map((q, k) => q + b.repol[k]),
        });
      }
    }
    list = merged;
  }
  // Repolarisation has a different spatial orientation from the activation front.
  if (["v", "vt", "pvc"].includes(kind))
    return list.concat(
      list.map((item) => ({ ...item, recovery: true, v: item.repol })),
      list.filter((item) => item.injury).map((item) => ({
        ...item,
        injuryCurrent: true,
        v: item.injury,
      })),
    );

  return list;
}
export function points(c) {
  const p = c.pos.slice(),
    pairs = [
      [0, 0],
      [0, 1],
      [0, 2],
      [4, 5],
    ];
  const [a, b] = pairs[c.swap];
  [p[a], p[b]] = [p[b], p[a]];
  return p;
}
export const step = 2;
export function template(src, c, kind, preview, offset = 0, recovery) {
  const len = 360,
    A = Array.from({ length: len }, () => new Float64Array(sites.length + 3));
  for (const s of dipoles(src, c, kind, preview)) {
    const coeff = [
      ...points(c).map((p) => field(p, s.s, s.v, c.projection)),
      ...s.v,
    ];
    for (let i = 0; i < len; i++) {
      const k = wave(s, i * step, c, kind, offset, recovery);
      if (Math.abs(k) > 1e-6)
        for (let j = 0; j < coeff.length; j++) A[i][j] += k * coeff[j];
    }
  }
  return A.map((p) => [...project(p), ...p.slice(-3)]);
}
export function configAt(log, t) {
  for (let i = log.length - 1; i >= 0; i--) if (log[i].t <= t) return log[i].c;
  return log[0].c;
}
