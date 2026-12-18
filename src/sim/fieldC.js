import { fieldB } from "./fieldB.js";

function lateralRamp(t) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

// Educational effective lead field with a smooth left-lateral chest correction.
// The envelope is shared by all electrodes and computed from their actual position.
export function fieldC(point, src, v) {
  const [x, y, z] = point;
  const weight =
    lateralRamp((x - 32) / 84) *
    lateralRamp((80 - Math.abs(y)) / 50) *
    lateralRamp((z + 112) / 88);
  if (!weight) return fieldB(point, src, v);

  // Offset the source argument to shift the dipole separation used by field B.
  // Its anterior envelope still uses the original physical electrode coordinates.
  const effectiveSource = [
    src[0],
    src[1] + 8.4 * weight,
    src[2] + 5.8 * weight,
    src[3] - 6.6 * weight,
  ];
  return (1 + 0.201 * weight) * fieldB(point, effectiveSource, v);
}
