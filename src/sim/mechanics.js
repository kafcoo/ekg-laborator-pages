// Display deformation in KCL Torso 3 coordinates (mm). The 0D simulation is
// the only source of chamber volumes. This field is not a tissue solver.
export const valves = [
  [[-25, -18, -6], [0.705, -0.304, 0.641], 15, 3],
  [[12, -2, -34], [0.588, 0.029, 0.808], 11, 2],
  [[4, 33, 8], [0.007, 0.763, -0.647], 10, 3],
  [[1, 17, -19], [-0.837, 0.538, 0.102], 8, 3],
];
// Rounded centroids from the four sets of cavity samples (RA, LA, RV, LV).
const centres = [
  [-47, -5, -13],
  [-12, 8, -47],
  [0, -12, 21],
  [28, -7, -2],
];
const rest = [52, 52, 130, 130];
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export function strain(val, enabled) {
  return enabled
    ? rest.map((v, j) =>
        Math.max(-0.2, Math.min(0.08, (val(23 + j) / v) ** 0.26 - 1)),
      )
    : null;
}

// Continuous blend in space: adjacent tissues, streamlines, blood pools and
// vessel roots all get *the same* displacement at the same reference point.
function coefficients(x, y, z, out, i) {
  let mobile = 1;
  for (const [[a, b, c], , r] of valves) {
    mobile *= smooth(
      (Math.sqrt((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) - r - 1) / 20,
    );
  }
  let sum = 0.045;
  for (let j = 0; j < 4; j++) {
    const centre = centres[j],
      dx = x - centre[0],
      dy = y - centre[1],
      dz = z - centre[2];
    const d2 = dx * dx + dy * dy + dz * dz;
    const weight =
      Math.exp(-d2 / (j < 2 ? 690 : 910)) * smooth((4900 - d2) / 2400);
    sum += weight;
    // Keep shortening along the long axis smaller than radial deformation.
    const along = j < 2 ? 0 : 0.38 * (0.52 * dx - 0.52 * dy + 0.678 * dz);
    out[i + j] = weight * (dx - 0.52 * along);
    out[i + 4 + j] = weight * (j < 2 ? 0.78 * dy : dy + 0.52 * along);
    out[i + 8 + j] = weight * (dz - 0.678 * along);
  }
  for (let k = i; k < i + 12; k++) out[k] *= mobile / sum;
}
function blend(a, i, s) {
  return a[i] * s[0] + a[i + 1] * s[1] + a[i + 2] * s[2] + a[i + 3] * s[3];
}
const scratch = new Float64Array(12);
export function movePoint(v, s) {
  if (!s) return v;
  coefficients(v.x, v.y, v.z, scratch, 0);
  v.x += blend(scratch, 0, s);
  v.y += blend(scratch, 4, s);
  v.z += blend(scratch, 8, s);
  return v;
}

export function deformation(restPositions) {
  const weights = new Float32Array(restPositions.length * 4);
  for (let i = 0; i < restPositions.length; i += 3)
    coefficients(
      restPositions[i],
      restPositions[i + 1],
      restPositions[i + 2],
      weights,
      i * 4,
    );
  return (positions, s) => {
    if (!s) {
      positions.set(restPositions);
      return;
    }
    for (let i = 0; i < positions.length; i++)
      positions[i] = restPositions[i] + blend(weights, i * 4, s);
  };
}

// Accumulate unnormalised triangle cross products directly in the indexed
// buffers. Preserve the lighting correction of the smoothed CT at rest.
function normals(g, correction) {
  const pos = g.attributes.position.array,
    n = g.attributes.normal.array,
    f = g.index.array;
  n.fill(0);
  for (let i = 0; i < f.length; i += 3) {
    const a = 3 * f[i],
      b = 3 * f[i + 1],
      c = 3 * f[i + 2];
    const ux = pos[b] - pos[a],
      uy = pos[b + 1] - pos[a + 1],
      uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a],
      vy = pos[c + 1] - pos[a + 1],
      vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    n[a] += x;
    n[a + 1] += y;
    n[a + 2] += z;
    n[b] += x;
    n[b + 1] += y;
    n[b + 2] += z;
    n[c] += x;
    n[c + 1] += y;
    n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    let x = n[i],
      y = n[i + 1],
      z = n[i + 2];
    let inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    if (correction) {
      x = x * inv + correction[i];
      y = y * inv + correction[i + 1];
      z = z * inv + correction[i + 2];
      inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    }
    n[i] = x * inv;
    n[i + 1] = y * inv;
    n[i + 2] = z * inv;
  }
}

// Bind once per geometry. Always start from the rest mesh so scrubbing,
// A/B comparison and enabling/disabling motion are independent of frame rate.
export function bindMotion(g) {
  const { position, normal } = g.attributes;
  const original = position.array.slice(),
    restNormals = normal.array.slice();
  let apply,
    last = null,
    correction;
  function update(s) {
    if (last === s || (last && s && last.every((x, j) => x === s[j]))) return;
    if (!apply) {
      apply = deformation(original);
      normals(g, null);
      correction = new Float32Array(restNormals.length);
      for (let i = 0; i < correction.length; i++)
        correction[i] = restNormals[i] - normal.array[i];
      g.computeBoundingSphere();
      g.boundingSphere.radius += 15;
    }
    apply(position.array, s);
    position.needsUpdate = true;
    if (s) {
      normals(g, correction);
    } else normal.array.set(restNormals);
    normal.needsUpdate = true;
    last = s;
  }
  update.rest = original;
  return update;
}

// Causal display response parameterised by instantaneous forward flow.
// Closed leaflets share one centre and adjacent edges coincide.
export function opening(q, j) {
  if (q <= 0) return 0;
  const scale = j < 2 ? 125 : 320;
  return Math.sqrt(q / (q + scale));
}
export const tipRatio = 0.83;
export function leaflet(r, count, u, a, open) {
  const d = r * (1 - u + u * open * tipRatio);
  const scallop = Math.cos((a * count) / 2);
  const z =
    r *
    (u * open * 0.94 -
      Math.sin(Math.PI * u) * (0.09 + 0.08 * scallop) * (1 - open) -
      0.08 * u * (1 - open));
  return [d * Math.cos(a), d * Math.sin(a), z];
}
