function smooth(a, b, x) {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

// Widths are teaching parameters in the CT coordinates, in millimetres.
// The lesion models an inferolateral LV territory with a smooth border.
export function diseaseAt(tag, x, y, z, c) {
  if (tag !== 35 || !c.lesion) return 0;
  const radius = Math.hypot((x - 52) / 31, (y + 22) / 31, (z + 1) / 60);
  return 1 - smooth(c.lesion === 2 ? 0.57 : 0.62, 1.14, radius);
}

// Emphasise free-wall sources by chamber rather than scaling a whole chamber.
export function hypertrophyAt(tag, x, y, z, c) {
  if (tag === 35 && c.mass !== 100) {
    return (c.mass / 100 - 1) * (0.25 + 0.86 * smooth(13, 46, x));
  }
  if (tag === 34 && c.rmass !== 100) {
    const anterior = smooth(6, 30, z);
    const rightward = 1 - smooth(-19, 17, x);
    return (c.rmass / 100 - 1) * (0.38 + 1.05 * anterior * rightward);
  }
  return 0;
}

export function activationShiftAt(tag, x, y, z, c) {
  const affected = diseaseAt(tag, x, y, z, c);
  const border = 4 * affected * (1 - affected);
  return (c.lesion === 2 ? 23 * border : 7 * affected) +
    7 * Math.max(0, hypertrophyAt(tag, x, y, z, c));
}

export function recoveryShiftAt(tag, x, y, z, c) {
  const affected = diseaseAt(tag, x, y, z, c);
  if (!affected) return 0;
  return c.lesion === 2 ? 30 * 4 * affected * (1 - affected) : -48 * affected;
}
