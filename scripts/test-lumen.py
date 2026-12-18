"""Measure sampled render coordinates against original KCL Torso 3 tetrahedra.

Run next to app/ and the two preprocessed NumPy arrays, passing CSV from
sample-lumen.mjs. SciPy supplies the spatial index; containment is barycentric.
"""
import argparse
from itertools import groupby
import os
from pathlib import Path
import sys
import numpy as np
from scipy.spatial import cKDTree

ROOT = Path(os.environ.get("DVK_CT_DIR", Path(__file__).resolve().parents[2]))
TAGS = [(9, 15, 22, 19, 24), (20, 16, 25), (24, 17, 11), (25, 18, 14)]
POOLS = [22, 20, 24, 25]
STRAINS = [None, [-.2] * 4, [.08] * 4] + [
    [.08 if mask & (1 << j) else -.2 for j in range(4)]
    for mask in range(1, 15)
]
FLOWS = [1, 250, 650]
SPREADS = [0, .6, 1]

def smooth(a):
    a = np.clip(a, 0, 1)
    return a * a * (3 - 2 * a)

def deform(points, strain):
    if strain is None:
        return points
    gates = [([-25, -18, -6], 15), ([12,-2,-34], 11), ([4,33,8], 10), ([1,17,-19],8)]
    centres = [[-47,-5,-13], [-12,8,-47], [0,-12,21], [28,-7,-2]]
    mobile = np.prod([smooth((np.linalg.norm(points - a, axis=1) - r - 1) / 20) for a, r in gates], axis=0)
    numerator = np.zeros_like(points)
    denominator = np.full(len(points), .045)
    for j, centre in enumerate(centres):
        delta = points - centre
        d2 = np.sum(delta ** 2, axis=1)
        weight = np.exp(-d2 / (690 if j < 2 else 910)) * smooth((4900 - d2) / 2400)
        denominator += weight
        if j < 2:
            delta[:, 1] *= .78
        else:
            long = np.array([.52, -.52, .678])
            delta -= .38 * (delta @ long)[:, None] * long
        numerator += weight[:, None] * delta * strain[j]
    return points + (mobile / denominator)[:, None] * numerator

def inside(queries, tets, tags):
    centres = tets.mean(axis=1)
    bound = np.max(np.linalg.norm(tets - centres[:, None, :], axis=2), axis=1)
    basis = (tets[:, 1:] - tets[:, :1]).transpose(0, 2, 1)
    valid = abs(np.linalg.det(basis)) > 1e-10
    inverse = np.linalg.inv(basis[valid])
    first = tets[valid, 0]
    tags = tags[valid]
    centres = centres[valid]
    bound = bound[valid]
    tree = cKDTree(centres)
    result = np.zeros(len(queries), dtype=int)
    max_bound = np.max(bound)
    for offset in range(0, len(queries), 2048):
        xyz = queries[offset:offset+2048]
        # An exterior result requires checking every tetrahedron whose bounding
        # sphere could contain the sample. The 16 nearest are just a fast path.
        ids = tree.query(xyz, k=16)[1]
        weights = np.einsum("...ij,...j->...i", inverse[ids], xyz[:, None, :] - first[ids])
        hit = (weights.min(axis=2) >= -1e-7) & (weights.sum(axis=2) <= 1 + 1e-7)
        contains = np.any(hit, axis=1)
        out = result[offset:offset+len(xyz)]
        out[contains] = tags[ids[contains, hit[contains].argmax(axis=1)]]
        misses = np.flatnonzero(~contains)
        for k, candidates in zip(misses, tree.query_ball_point(xyz[misses], max_bound)):
            ids = np.asarray(candidates, dtype=int)
            ids = ids[np.linalg.norm(xyz[k] - centres[ids], axis=1) <= bound[ids] + 1e-7]
            weights = np.einsum("...ij,...j->...i", inverse[ids], xyz[k] - first[ids])
            hit = (weights.min(axis=1) >= -1e-7) & (weights.sum(axis=1) <= 1 + 1e-7)
            if np.any(hit):
                out[k] = tags[ids[hit][0]]
    return result

def boundary(mesh):
    faces = np.sort(np.concatenate([mesh[:, face] for face in
        ([0,1,2], [0,1,3], [0,2,3], [1,2,3])]), axis=1)
    faces, counts = np.unique(faces, return_counts=True, axis=0)
    return faces[counts == 1]

def wall_hits(xyz, radii, triangles):
    centres = triangles.mean(axis=1)
    bounds = np.max(np.linalg.norm(triangles - centres[:, None, :], axis=2), axis=1)
    tree = cKDTree(centres)
    a, b, c = triangles.transpose(1, 0, 2)
    result = np.zeros(len(xyz), dtype=bool)
    for offset in range(0, len(xyz), 2048):
        pts, size = xyz[offset:offset+2048], radii[offset:offset+2048]
        candidates = tree.query_ball_point(pts, size + np.max(bounds))
        i = np.repeat(np.arange(len(pts)), [len(x) for x in candidates])
        if len(i) == 0:
            continue
        j = np.concatenate(candidates).astype(int)
        close = np.linalg.norm(pts[i] - centres[j], axis=1) < size[i] + bounds[j]
        i, j = i[close], j[close]
        p, r = pts[i], size[i]
        u, v, w = b[j] - a[j], c[j] - a[j], p - a[j]
        n = np.cross(u, v)
        norm = np.sum(n * n, axis=1)
        valid = norm > 1e-14
        norm[~valid] = 1
        z = np.sum(w * n, axis=1)
        alpha = np.sum(np.cross(w, v) * n, axis=1)
        beta = np.sum(np.cross(u, w) * n, axis=1)
        hit = valid & (alpha >= 0) & (beta >= 0) & (alpha + beta <= norm) & (z*z < r*r*norm)
        for x, y in ((a[j], b[j]), (b[j], c[j]), (c[j], a[j])):
            d = y - x
            t = np.clip(np.sum((p - x) * d, axis=1) /
                        np.maximum(1e-14, np.sum(d*d, axis=1)), 0, 1)
            hit |= np.sum((p - x - t[:, None] * d)**2, axis=1) < r*r
        result[offset + i[hit]] = True
    return result

def route_meshes(centres_only):
    points = np.load(ROOT / "pts.npy")[:, [0, 2, 1]] * [.001, .001, -.001] - [25, 1305, 214]
    elements = np.load(ROOT / "elem.npy", mmap_mode="r")
    for j, allowed in enumerate(TAGS):
        mesh = elements[np.isin(elements[:, 4], allowed)]
        node_ids, local = np.unique(mesh[:, :4], return_inverse=True)
        local = local.reshape(-1, 4)
        tags = mesh[:, 4]
        outer = pool_outer = None
        if not centres_only:
            outer = boundary(local)
            pool_outer = boundary(local[tags == POOLS[j]])
        yield points[node_ids], local, tags, outer, pool_outer

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", help="use - to stream CSV from stdin")
    parser.add_argument("--centres-only", action="store_true")
    parser.add_argument("--baseline", action="store_true")
    args = parser.parse_args()
    meshes = list(route_meshes(args.centres_only))
    totals = np.zeros((4, 6), dtype=int)
    seen = []
    with (sys.stdin if args.csv == "-" else open(args.csv)) as stream:
        # Keep one deformation in memory even when all CSV states are piped.
        for key, lines in groupby(stream, key=lambda row: row.split(",", 1)[0]):
            s = int(key)
            if s != len(seen) or s >= len(STRAINS):
                raise ValueError(f"Unexpected deformation ID {s}")
            seen.append(s)
            report = np.loadtxt(lines, delimiter=",", ndmin=2)
            if report.shape[1] != 9 or not np.isfinite(report).all():
                raise ValueError(f"Malformed rows for deformation ID {s}")
            print("strain", s, STRAINS[s], flush=True)
            for j, (points, local, tags, outer, pool_outer) in enumerate(meshes):
                part = report[report[:, 4] == j]
                if not np.any(part[:, 1] == 0) or not np.all([
                    np.count_nonzero((part[:, 1] == q) & (part[:, 3] == rad)) == 241 * count
                    for q in FLOWS for rad, count in zip(SPREADS, [1, 24, 24])
                ]):
                    raise ValueError(f"Incomplete sampling grid for deformation {s}, route {j}")
                if args.centres_only:
                    part = part[part[:, 1] == 0]
                v = deform(points, STRAINS[s])
                xyz, radius = part[:, 5:8], part[:, 8]
                labels = inside(xyz, v[local], tags)
                q, spread, sample = part[:, 1], part[:, 3], part[:, 2]
                pool = q == 0
                pool_outside = pool & (labels != POOLS[j])
                if args.centres_only:
                    ids = np.unique(sample[pool_outside]).astype(int)
                    print("  route", j, "pool exterior ids", ids.tolist(), flush=True)
                    continue
                intersects = np.zeros(len(part), dtype=bool)
                drawn = (~pool) & (radius >= 1e-4)
                intersects[pool] = wall_hits(xyz[pool], radius[pool], v[pool_outer])
                intersects[drawn] = wall_hits(xyz[drawn], radius[drawn], v[outer])
                jet_outside = drawn & (labels == 0)
                risk = drawn & (intersects | jet_outside)
                pool_risk = pool & (intersects | pool_outside)
                counts = [drawn.sum(), jet_outside.sum(), risk.sum(),
                          pool.sum(), pool_outside.sum(), pool_risk.sum()]
                totals[j] += counts
                print("  route", j, *counts, "poolIds",
                      np.unique(sample[pool_risk]).astype(int).tolist(), flush=True)
                for flow in FLOWS:
                    for rad in SPREADS:
                        selected = (q == flow) & (spread == rad) & risk
                        if not np.any(selected):
                            continue
                        steps, hits = np.unique(sample[selected], return_counts=True)
                        print("    flow", flow, "spread", rad, "outside",
                              jet_outside[selected].sum(), "risk", selected.sum(),
                              "f:count", ", ".join(f"{i / 2:g}:{k}" for i, k in zip(steps, hits)),
                              flush=True)
                if s == 0:
                    selected = (q == 250) & (spread == 0)
                    changes = [(int(i), int(tag)) for i, tag, previous in zip(
                        sample[selected], labels[selected], np.r_[-1, labels[selected][:-1]]
                    ) if tag != previous]
                    print("    centre tissue transitions at f×2", changes, flush=True)
    if len(seen) != len(STRAINS):
        raise ValueError(f"Expected {len(STRAINS)} deformation states, saw {len(seen)}")
    if not args.centres_only:
        print("route jet_n outside risk background_n outside risk")
        for j, counts in enumerate(totals):
            print(j, *counts)
        print("total", *totals.sum(axis=0))
        if not args.baseline and totals[:, [2, 5]].any():
            raise SystemExit("Lumen clearance regression")

if __name__ == "__main__":
    main()
