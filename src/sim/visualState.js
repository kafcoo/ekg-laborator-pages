import { recoveryShiftAt } from "./disease.js";
import { step, delay, phase } from "./model.js";

// An AV dot is a schematic of the final 28 ms before a conducted V event.
// Look ahead in the computed frame, never infer conduction from PR alone.
export function pathProgress(frame, t, atrial, ventricular) {
  const conducted = frame.ev.find(
    (e) =>
      e.t >= t &&
      e.t <= t + 28 &&
      e.kind === "v" &&
      e.avFrom != null &&
      e.avFrom <= t,
  );
  const phase = (event, span) => {
    if (!event || event.t > t || t > event.t + span) return null;
    return (t - event.t) / span;
  };
  return {
    atrial: atrial?.kind === "p" && !atrial.ectopic ? phase(atrial, 85) : null,
    av: conducted ? (t - conducted.t + 28) / 28 : null,
    ventricular: ventricular?.kind === "v" ? phase(ventricular, 70) : null,
  };
}

export function valveOpen(q) {
  return q > 0;
}

// Flow at sample i advances the circulation from i to i+1.
// A particle at i must only include completed integration steps.
export function forwardVolume(flow, i) {
  let amount = 0;
  if (!valveOpen(flow[i])) return amount;
  for (let k = i - 1; k >= 0 && valveOpen(flow[k]); k--)
    amount += (flow[k] * step) / 1000;
  return amount;
}

// A new beat can start while parts of the preceding one are still recovering.
// Keep the most recent *local* arrival, not just the most recent global event.
// Reuse the output record across vertices. The input events are chronological.
export function localActivation(
  events,
  log,
  t,
  tag,
  x,
  y,
  z,
  travel,
  septum,
  out,
) {
  const atrial = tag < 30;
  out.age = -Infinity;
  out.recovery = Infinity;
  out.config = null;
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i],
      age = t - e.t;
    if (age < 0 || t >= e.until) continue;
    if (age >= 720) break;
    const c = log[e.idx].c;
    if (e.kind === "vf" || e.kind === "af") {
      if (age < 600 && !out.config) {
        out.age = 90 * phase(x, y, z, t) + 25;
        out.recovery = atrial ? 140 : Infinity;
        out.config = c;
      }
      break;
    }
    const local =
      age - delay(tag, x, y, z, c, e.ectopic ? "pac" : e.kind, travel, septum);
    if (local < 0 || (out.config && local >= out.age)) continue;
    out.age = local;
    out.recovery = atrial ? 140 : e.recovery + recoveryShiftAt(tag, x, y, z, c);
    out.config = c;
  }
  return out;
}
