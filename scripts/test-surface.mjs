import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { deformation, strain } from "../src/sim/mechanics.js";
import { anatomicalSurface, anatomicalIndex, surface } from "../src/sim/scene.js";

// The renderer stores positions in Float32, in mm. Ignore tiny overlaps
// within numerical tolerance, along with point and edge-only contacts.
const epsilon = Number(process.env.DVK_SURFACE_EPSILON ?? 0.00002);
assert(epsilon > 0 && Number.isFinite(epsilon));
const planeEpsilon = 1e-10;
const cellSize = 4;
const before = process.argv.includes("--before");
const read = (file) =>
  readFile(new URL("../assets/sim/" + file, import.meta.url));

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (v) => Math.hypot(...v);

function triangle(points, ids, id) {
  const edges = points.map((p, i) => sub(points[(i + 1) % 3], p));
  const normal = cross(edges[0], edges[1]);
  const area2 = norm(normal);
  return {
    id,
    ids,
    points,
    edges,
    normal: area2 > epsilon * epsilon ? normal.map((x) => x / area2) : null,
    low: points[0].map((_, j) => Math.min(...points.map((p) => p[j]))),
    high: points[0].map((_, j) => Math.max(...points.map((p) => p[j]))),
  };
}

function distances(a, b) {
  return a.points.map((p) => {
    const distance = dot(b.normal, sub(p, b.points[0]));
    return Math.abs(distance) <= planeEpsilon ? 0 : distance;
  });
}

// Test the in-plane separating axes from the edges of both triangles.
// Require positive overlap along each axis for a coplanar area intersection.
function coplanarOverlap(a, b) {
  return [a, b].every(({ normal, edges }) =>
    edges.every((edge) => {
      const axis = cross(normal, edge);
      const pa = a.points.map((p) => dot(axis, sub(p, a.points[0])));
      const pb = b.points.map((p) => dot(axis, sub(p, a.points[0])));
      return (
        Math.min(Math.max(...pa), Math.max(...pb)) -
          Math.max(Math.min(...pa), Math.min(...pb)) >
        epsilon * norm(axis)
      );
    }),
  );
}

// Project the triangle's cut by the other plane onto their intersection line.
function cutInterval(tri, d, axis, origin) {
  const projected = tri.points.map((p) => dot(axis, sub(p, origin)));
  const cut = [];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    if (d[i] === 0) cut.push(projected[i]);
    if (d[i] * d[j] < 0)
      cut.push(
        projected[i] + ((projected[j] - projected[i]) * d[i]) / (d[i] - d[j]),
      );
  }
  return [Math.min(...cut), Math.max(...cut)];
}

function intersection(a, b) {
  if (!a.normal || !b.normal) return null;
  const da = distances(a, b);
  const aLow = Math.min(...da),
    aHigh = Math.max(...da);
  if (aLow > 0 || aHigh < 0) return null;
  const db = distances(b, a);
  const bLow = Math.min(...db),
    bHigh = Math.max(...db);
  if (bLow > 0 || bHigh < 0) return null;
  if (aHigh === 0 && aLow === 0 && bHigh === 0 && bLow === 0)
    return coplanarOverlap(a, b) ? "coplanar" : null;

  // A noncoplanar pair with a common topological edge meets on that edge.
  if (a.ids.filter((id) => b.ids.includes(id)).length >= 2) return null;
  const aStraddles = aLow < 0 && aHigh > 0;
  const bStraddles = bLow < 0 && bHigh > 0;
  if (!aStraddles && !bStraddles) return null;

  const axis = cross(a.normal, b.normal);
  const length = norm(axis);
  if (length <= 1e-12) return null;
  const unit = axis.map((x) => x / length);
  const [a0, a1] = cutInterval(a, da, unit, a.points[0]);
  const [b0, b1] = cutInterval(b, db, unit, a.points[0]);
  if (Math.min(a1, b1) - Math.max(a0, b0) <= epsilon) return null;
  return aStraddles && bStraddles ? "transverse" : "edge-face";
}

function detect(positions, indices) {
  assert(positions.every(Number.isFinite));
  const vertices = Array.from({ length: positions.length / 3 }, (_, i) =>
    Array.from(positions.subarray(3 * i, 3 * i + 3)),
  );
  const origin = vertices[0].map(
    (_, j) =>
      Math.floor(
        vertices.reduce((low, v) => Math.min(low, v[j]), Infinity) / cellSize,
      ) - 1,
  );
  const size = vertices[0].map(
    (_, j) =>
      Math.floor(
        vertices.reduce((high, v) => Math.max(high, v[j]), -Infinity) /
          cellSize,
      ) +
      2 -
      origin[j],
  );

  const possible = new Map(),
    hits = new Map();
  let degenerate = 0;
  let candidates = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const ids = Array.from(indices.subarray(i, i + 3));
    const a = triangle(
      ids.map((id) => vertices[id]),
      ids,
      i / 3,
    );
    if (!a.normal) {
      degenerate++;
      continue;
    }
    const from = a.low.map(
      (value, j) => Math.floor((value - epsilon) / cellSize) - origin[j],
    );
    const to = a.high.map(
      (value, j) => Math.floor((value + epsilon) / cellSize) - origin[j],
    );
    a.from = from;
    for (let z = from[2]; z <= to[2]; z++) {
      for (let y = from[1]; y <= to[1]; y++) {
        for (let x = from[0]; x <= to[0]; x++) {
          const key = x + size[0] * (y + size[1] * z);
          let bucket = possible.get(key);
          if (!bucket) {
            bucket = [];
            possible.set(key, bucket);
          }
          for (const b of bucket) {
            // Visit each pair in the first cell of its shared grid span only.
            if (
              x !== Math.max(from[0], b.from[0]) ||
              y !== Math.max(from[1], b.from[1]) ||
              z !== Math.max(from[2], b.from[2])
            )
              continue;
            if (
              a.low.some(
                (v, j) =>
                  v > b.high[j] + epsilon || b.low[j] > a.high[j] + epsilon,
              )
            )
              continue;
            candidates++;
            const kind = intersection(a, b);
            if (kind) hits.set(`${b.id}:${a.id}`, kind);
          }
          bucket.push(a);
        }
      }
    }
  }
  return { hits, degenerate, candidates };
}

function verifyDetector() {
  const base = [
    [0, 0, 0],
    [4, 0, 0],
    [0, 4, 0],
  ];
  const a = triangle(base, [0, 1, 2], 0);
  const cases = [
    [
      "transverse",
      [
        [1, 1, -1],
        [1, 1, 1],
        [1, 2, 0],
      ],
      [3, 4, 5],
    ],
    [
      "transverse",
      [
        [0, 0, 0],
        [1, 2, -1],
        [1, 2, 1],
      ],
      [0, 4, 5],
    ],
    [
      "coplanar",
      [
        [1, 1, 0],
        [2, 1, 0],
        [1, 2, 0],
      ],
      [3, 4, 5],
    ],
    [
      "coplanar",
      [
        [0, 0, 0],
        [4, 0, 0],
        [1, 1, 0],
      ],
      [0, 1, 5],
    ],
    [
      "edge-face",
      [
        [1, 1, 0],
        [1, 2, 0],
        [1, 2, 1],
      ],
      [3, 4, 5],
    ],
    [
      null,
      [
        [1, 1, 0],
        [1, 2, -1e-6],
        [1, 2, -1],
      ],
      [3, 4, 5],
    ],
    [
      null,
      [
        [1, 1, 1],
        [2, 1, 1],
        [1, 2, 1],
      ],
      [3, 4, 5],
    ],
    [
      null,
      [
        [3, 3, 0],
        [5, 3, 0],
        [3, 5, 0],
      ],
      [3, 4, 5],
    ],
    [
      null,
      [
        [0, 0, 0],
        [4, 0, 0],
        [0, -4, 0],
      ],
      [0, 1, 5],
    ],
    [
      null,
      [
        [0, 0, 0],
        [4, 0, 0],
        [0, 0, 4],
      ],
      [0, 1, 5],
    ],
    [
      null,
      [
        [0, 0, 0],
        [1, -2, -1],
        [1, -2, 1],
      ],
      [0, 4, 5],
    ],
    [
      null,
      [
        [1, 1, 0],
        [2, 1, 0],
        [3, 1, 0],
      ],
      [3, 4, 5],
    ],
  ];
  for (const [expected, points, ids] of cases) {
    const b = triangle(points, ids, 1);
    assert.equal(intersection(a, b), expected, JSON.stringify(points));
    assert.equal(intersection(b, a), expected, JSON.stringify(points));
    const vertices = base.slice();
    points.forEach((point, i) => {
      vertices[ids[i]] = point;
    });
    // Sparse vertex IDs need explicit slots in the indexed buffer.
    const indexed = new Float32Array((Math.max(...ids, 2) + 1) * 3);
    vertices.forEach((point, i) => indexed.set(point, 3 * i));
    const result = detect(indexed, new Uint32Array([0, 1, 2, ...ids]));
    assert.equal(result.hits.get("0:1") ?? null, expected);
    if (expected) assert.equal(result.hits.size, 1);
  }
  // An overlap spanning the grid boundary must be counted only once.
  const positions = new Float32Array([
    -8, -8, 0, 8, -8, 0, 0, 8, 0, -8, 0, -1, 8, 0, -1, 0, 0, 2,
  ]);
  const result = detect(positions, new Uint32Array([0, 1, 2, 3, 4, 5]));
  assert.equal(result.candidates, 1);
  assert.equal(result.hits.get("0:1"), "transverse");
}

function compare(reference, measured) {
  const added = [...measured.keys()].filter((pair) => !reference.has(pair));
  return {
    added: added.length,
    removed: [...reference.keys()].filter((pair) => !measured.has(pair)).length,
    changedKind: [...measured.keys()].filter(
      (pair) =>
        reference.has(pair) && reference.get(pair) !== measured.get(pair),
    ).length,
    examples: added.slice(0, 3),
  };
}

function counts(hits) {
  const result = { transverse: 0, coplanar: 0, "edge-face": 0 };
  for (const kind of hits.values()) result[kind]++;
  return result;
}

verifyDetector();
const limits = [strain(() => 0, true)[0], strain(() => Infinity, true)[0]];
const corners = Array.from({ length: 16 }, (_, i) =>
  [0, 1, 2, 3].map((j) => limits[(i >> j) & 1]),
);
let additions = 0;
let faces = 0;
let candidates = 0;
const report = (row, measured) => {
  candidates += measured.candidates;
  console.log(
    JSON.stringify({
      ...row,
      ...counts(measured.hits),
      degenerate: measured.degenerate,
      candidates: measured.candidates,
    }),
  );
};
for (const [tag, [n, m]] of Object.entries(
  JSON.parse(await read("mesh.json")),
)) {
  const bin = await read(tag + ".bin");
  const raw = new Float32Array(bin.buffer, bin.byteOffset, 3 * n);
  const index = new Uint32Array(bin.buffer, bin.byteOffset + 12 * n, 3 * m);
  assert.equal(index.length, m * 3);
  assert(index.every((id) => id < n));

  const source = detect(raw, index);
  faces += m;
  report({ tag, state: "raw", faces: m }, source);
  if (tag === "2") continue; // Static torso is rendered directly from the asset.

  const rest =
    before && tag === "13"
      ? surface(raw, index, 0.7)
      : anatomicalSurface(+tag, raw, index);
  const drawn = before ? index : anatomicalIndex(+tag, index);
  const renderedFaces = drawn.length / 3;
  const removed = {10:18, 12:26, 13:16, 21:4};
  if (!before) {
    assert.equal(m-renderedFaces, removed[tag] || 0);
    // Opposite faces must cancel as oriented edges, without opening a hole.
    const edges = new Map();
    for(let i=0;i<drawn.length;i+=3) for(let j=0;j<3;j++) {
      const a=drawn[i+j], b=drawn[i+(j+1)%3];
      const key=Math.min(a,b)*n+Math.max(a,b);
      edges.set(key,(edges.get(key)||0)+(a<b?1:-1));
    }
    assert([...edges.values()].every(x=>x===0), "Unbalanced edges in "+tag);
  }
  const neutral = detect(rest, drawn);
  if (!before) assert.equal(neutral.hits.size,0,"Intersections in "+tag);
  const smoothChange = compare(source.hits, neutral.hits);
  additions += smoothChange.added;
  faces += renderedFaces;
  report({ tag, state: "rest", faces: renderedFaces, versusRaw: smoothChange }, neutral);

  const update = deformation(rest);
  const moved = rest.slice();
  for (const [corner, coefficients] of corners.entries()) {
    update(moved, coefficients);
    const current = detect(moved, drawn);
    const movementChange = compare(neutral.hits, current.hits);
    additions += movementChange.added;
    faces += renderedFaces;
    report(
      {
        tag,
        state: "deformed",
        corner,
        coefficients,
        faces: renderedFaces,
        versusRest: movementChange,
      },
      current,
    );
  }
}
console.log(JSON.stringify({ faces, candidates, additions }));
if (!before)
  assert.equal(
    additions,
    0,
    "New intersection pairs across smoothing and deformation",
  );
