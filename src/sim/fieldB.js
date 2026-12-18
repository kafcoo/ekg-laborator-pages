// Alternate educational lead field. Dimensions and coordinates are in mm.
const smoothstep = (x) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};

const potential = (x, y, z, v) => {
  return (
    (16000 * (x * v[0] + y * v[1] + z * v[2])) /
    Math.pow(1500 + x * x + y * y + z * z, 1.5)
  );
};

export function fieldB(point, src, v) {
  const [px, py, pz] = point;
  const x = px - src[1],
    y = py - src[2],
    z = pz - src[3];

  // Fade the correction away from the anterior surface and outside the chest.
  const gate =
    smoothstep((pz - 65) / 30) * smoothstep((110 - Math.abs(py)) / 80);
  if (gate === 0) return potential(x, y, z, v);
  const weight = gate * Math.exp(-0.5 * ((px + 34.6) / 64.5) ** 2);
  // Blend with an effective inward sampling position. The physical electrodes
  // stay at their model coordinates and use the same common lead references.
  return (
    (1 - weight) * potential(x, y, z, v) +
    weight *
      1.92 *
      potential(x + 20.6 * weight, y - 20.5 * weight, z - 21 * weight, v)
  );
}
