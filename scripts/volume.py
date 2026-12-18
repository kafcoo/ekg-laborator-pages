"""Coarsen the ventricular myocardium of KCL Torso 3.

Requires NumPy and SciPy. Run python3 scripts/volume.py from the app directory.
Input is the same KCL data and coordinate transform used by scripts/ct.py.
Shuang Qian and Martin Bishop, https://doi.org/10.5281/zenodo.7253863, CC BY 4.0.
"""
import argparse
import base64
from itertools import combinations
import json
from pathlib import Path

import numpy as np
from scipy.sparse import block_diag, coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree

TAGS = (34, 35)
LONGITUDINAL = .82  # mm/ms
TRANSVERSE = .46
INTERFACE_TIME = .05
PACING = {
    34: [[4, 0, 9], [11, -17, 24], [26, -34, 32], [-15, -15, 21]],
    35: [[7, 0, 0], [20, -10, 8], [30, -28, 10], [22, 9, -14]],
}
FOCUS = [-37, -17, 18]


def boundary_faces(tets):
    faces = np.sort(tets[:, list(combinations(range(4), 3))].reshape(-1, 3), axis=1)
    # The source mesh has fewer than 2^21 vertices.
    a, b, c = faces.astype("u8").T
    keys = (a << 42) | (b << 21) | c
    unique, counts = np.unique(keys, return_counts=True)
    return unique[counts == 1]


def face_vertices(keys):
    return np.unique(np.concatenate([keys >> 42, (keys >> 21) & 0x1fffff, keys & 0x1fffff]))


def sparse_graph(n, edges, times):
    a, b = edges.T
    return coo_matrix((np.tile(times, 2), (np.r_[a, b], np.r_[b, a])), shape=(n, n)).tocsr()


def make_chamber(points, elements, fibres, tag, pitch, surface):
    mask = elements[:, 4] == tag
    tets = elements[mask, :4]
    ids, local = np.unique(tets, return_inverse=True)
    local = local.reshape(-1, 4)
    vertices = points[ids]
    a, b = np.array(list(combinations(range(4), 2))).T
    lo, hi = np.minimum(local[:, a], local[:, b]), np.maximum(local[:, a], local[:, b])
    vectors = vertices[hi] - vertices[lo]
    # Axial information is preserved by squared projections, invariant to fibre sign.
    fibre = fibres[mask]
    length = np.linalg.norm(fibre, axis=1)
    fibre = fibre / np.where(length > 0, length, 1)[:, None]
    parallel2 = np.einsum("ijk,ik->ij", vectors, fibre) ** 2
    distance2 = np.einsum("ijk,ijk->ij", vectors, vectors)
    slowness2 = parallel2 / LONGITUDINAL**2 + np.maximum(0, distance2 - parallel2) / TRANSVERSE**2
    costs = np.maximum(1e-5, np.sqrt(slowness2))
    n = len(ids)
    keys, inverse = np.unique((lo.astype("i8") * n + hi).ravel(), return_inverse=True)
    edges = np.column_stack((keys // n, keys % n))
    times = np.bincount(inverse, costs.ravel()) / np.bincount(inverse)
    graph = sparse_graph(n, edges, times)
    count, labels = connected_components(graph, directed=False)
    assert np.isfinite(times).all()

    faces = boundary_faces(tets)
    boundary = np.searchsorted(ids, face_vertices(faces))
    endocardial = np.searchsorted(ids, face_vertices(np.intersect1d(
        faces, boundary_faces(elements[elements[:, 4] == (24 if tag == 34 else 25), :4])
    )))
    pacing = endocardial[cKDTree(vertices[endocardial]).query(PACING[tag])[1]]
    focus = boundary[cKDTree(vertices[boundary]).query(FOCUS)[1]] if tag == 34 else None

    # Start with one original CT vertex per occupied spatial bin. Labels and
    # crossing costs are then computed on the original graph, not in 3D space.
    _, cells = np.unique(np.floor(vertices / pitch), axis=0, return_inverse=True)
    sizes = np.bincount(cells)
    centres = np.column_stack([np.bincount(cells, axis) / sizes for axis in vertices.T])
    distance = np.linalg.norm(vertices - centres[cells], axis=1)
    order = np.lexsort((distance, cells))
    representatives = order[np.r_[True, np.diff(cells[order]) != 0]]
    _, component_examples = np.unique(labels, return_index=True)
    representatives = np.unique(np.concatenate((
        representatives, component_examples[~np.isin(labels[component_examples], labels[representatives])],
        pacing, np.array([focus] if focus is not None else [], dtype=int)
    )))
    travel, _, root = dijkstra(graph, indices=representatives, directed=False,
                               min_only=True, return_predecessors=True)
    assert np.isfinite(travel).all()
    owner = np.searchsorted(representatives, root)
    coarse_vertices = vertices[representatives]
    assert np.all(owner[representatives] == np.arange(len(representatives)))

    # Equal-share lumping of each tetrahedron onto its original four vertices.
    tet_xyz = vertices[local]
    mass = np.abs(np.linalg.det(tet_xyz[:, 1:] - tet_xyz[:, :1])) / 6
    vertex_mass = np.bincount(local.ravel(), np.repeat(mass / 4, 4))
    weights = np.bincount(owner, vertex_mass)
    assert np.isclose(weights.sum(), mass.sum())
    crossed = owner[edges[:, 0]] != owner[edges[:, 1]]
    coarse_edges = owner[edges[crossed]]
    coarse_times = times[crossed] + travel[edges[crossed]].sum(axis=1)

    shape = json.loads((surface / "mesh.json").read_text())[str(tag)]
    render_xyz = np.fromfile(surface / f"{tag}.bin", "<f4", count=shape[0] * 3).reshape(-1, 3)
    surface_error, surface_nearest = cKDTree(vertices[boundary]).query(render_xyz)
    surface_nodes = owner[boundary[surface_nearest]]
    stats = {
        "tetrahedra": len(tets),
        "vertices": n,
        "components": count,
        "nodes": len(representatives),
        "surfaceVertices": len(render_xyz),
        "interiorVertices": n - len(boundary),
        "nodesInInterior": int(np.count_nonzero(~np.isin(representatives, boundary))),
        "volumeMm3": round(float(mass.sum()), 2),
        "surfaceFitP95Mm": round(float(np.percentile(surface_error, 95)), 2),
        "surfaceFitMaxMm": round(float(surface_error.max()), 2),
        "surfaceNodeP95Mm": round(float(np.percentile(
            np.linalg.norm(render_xyz - coarse_vertices[surface_nodes], axis=1), 95)), 2),
        "vertexToOwnerP95Ms": round(float(np.percentile(travel, 95)), 2),
        "vertexToOwnerMaxMs": round(float(travel.max()), 2),
    }
    print(tag, stats, flush=True)
    return {
        "points": coarse_vertices, "weights": weights, "faces": faces, "ids": ids,
        "edges": coarse_edges, "times": coarse_times, "owner": owner, "travel": travel,
        "pacing": owner[pacing], "focus": owner[focus] if focus is not None else None,
        "surface": surface_nodes, "stats": stats, "graph": graph,
        "finePacing": pacing, "fineFocus": focus, "representatives": representatives,
    }


def compare_to_original(rv, lv, whole, right_ids, left_ids):
    offset = len(rv["ids"])
    fine = block_diag((rv["graph"], lv["graph"]), format="csr")
    seam = np.column_stack((right_ids, left_ids + offset))
    fine += sparse_graph(fine.shape[0], seam, np.full(len(seam), INTERFACE_TIME))
    representatives = np.r_[rv["representatives"], lv["representatives"] + offset]
    coarse_offset = len(rv["points"])
    comparisons = {}
    for name, fine_seeds, coarse_seeds in (
        ("sinus", np.r_[rv["finePacing"], lv["finePacing"] + offset],
         np.r_[rv["pacing"], lv["pacing"] + coarse_offset]),
        ("lbbb", rv["finePacing"], rv["pacing"]),
        ("rbbb", lv["finePacing"] + offset, lv["pacing"] + coarse_offset),
        ("pvc", [rv["fineFocus"]], [rv["focus"]]),
    ):
        exact = dijkstra(fine, indices=fine_seeds, min_only=True)[representatives]
        reduced = dijkstra(whole, indices=coarse_seeds, min_only=True)
        excess = reduced - exact
        # A quotient edge represents a genuine route, so reduction may slow
        # paths, but must never outrun the same directly computed fine model.
        assert excess.min() >= -1e-8
        comparisons[name] = {
            "fineMaxMs": round(float(exact.max()), 2),
            "coarseMaxMs": round(float(reduced.max()), 2),
            "excessP95Ms": round(float(np.percentile(excess, 95)), 2),
            "excessMaxMs": round(float(excess.max()), 2),
        }
    return comparisons


def pack(data, dtype):
    return base64.b64encode(np.asarray(data, dtype=dtype).tobytes()).decode("ascii")


def build(source, surface, pitch):
    points = np.load(source / "pts.npy")[:, [0, 2, 1]] * [.001, .001, -.001] - [25, 1305, 214]
    elements = np.load(source / "elem.npy", mmap_mode="r")
    fibres = np.load(source / "lon.npy", mmap_mode="r")[:, [0, 2, 1]] * [1, 1, -1]
    assert len(points) < 1 << 21 and len(elements) == len(fibres)
    rv, lv = (make_chamber(points, elements, fibres, tag, pitch, surface) for tag in TAGS)
    shared_faces = np.intersect1d(rv["faces"], lv["faces"])
    interface = face_vertices(shared_faces)
    right_ids, left_ids = (np.searchsorted(chamber["ids"], interface) for chamber in (rv, lv))
    offset = len(rv["points"])
    total = offset + len(lv["points"])
    across = np.column_stack((rv["owner"][right_ids], lv["owner"][left_ids] + offset))
    across_times = rv["travel"][right_ids] + lv["travel"][left_ids] + INTERFACE_TIME
    edges = np.vstack((rv["edges"], lv["edges"] + offset, across))
    times = np.r_[rv["times"], lv["times"], across_times]
    lo, hi = np.sort(edges, axis=1).T
    keys, inverse = np.unique(lo * total + hi, return_inverse=True)
    best = np.full(len(keys), np.inf)
    np.minimum.at(best, inverse, times)
    edges = np.column_stack((keys // total, keys % total))
    encoded_times = np.ceil(best * 100)
    whole = sparse_graph(total, edges, encoded_times / 100)
    count, labels = connected_components(whole)
    pacing = np.r_[rv["pacing"], lv["pacing"] + offset]
    reached = np.isin(labels, labels[pacing])
    coarse_xyz = np.vstack((rv["points"], lv["points"]))
    assert total < 65536 and np.max(best) < 655 and len(interface)
    assert np.all(best + 1e-9 >= np.linalg.norm(
        coarse_xyz[edges[:, 0]] - coarse_xyz[edges[:, 1]], axis=1) / LONGITUDINAL)
    rv_mass, lv_mass = rv["weights"], lv["weights"]
    stats = {
        "tags": {tag: part["stats"] for tag, part in zip(TAGS, (rv, lv))},
        "pitchMm": pitch,
        "components": count,
        "reachedNodes": int(reached.sum()),
        "reachedVolumeFraction": float(np.r_[rv_mass, lv_mass][reached].sum() / (rv_mass.sum() + lv_mass.sum())),
        "interfaceFaces": len(shared_faces),
        "interfaceVertices": len(interface),
        "interfaceEdges": int(np.count_nonzero((edges[:, 0] < offset) & (edges[:, 1] >= offset))),
        "longitudinalMmPerMs": LONGITUDINAL,
        "transverseMmPerMs": TRANSVERSE,
        "comparisonSimultaneousPacing": compare_to_original(rv, lv, whole, right_ids, left_ids),
    }
    print(total, len(edges), stats, flush=True)
    return {
        "xyz": pack(coarse_xyz, "<f4"),
        "rightCount": offset,
        "pairs": pack(edges, "<u2"),
        "times100": pack(encoded_times, "<u2"),
        "weights": pack(np.r_[rv_mass / rv_mass.sum(), lv_mass / lv_mass.sum()], "<f4"),
        "surface": {34: pack(rv["surface"], "<u2"), 35: pack(lv["surface"] + offset, "<u2")},
        "sites": {"rv": rv["pacing"].tolist(), "lv": (lv["pacing"] + offset).tolist(), "pvc": int(rv["focus"])},
        "stats": stats,
    }


def main():
    app = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", type=Path, default=app.parent)
    parser.add_argument("--surface", type=Path, default=app / "assets/sim")
    parser.add_argument("--output", type=Path, default=app / "src/sim/volumeData.js")
    parser.add_argument("--pitch", type=float, default=3.8)
    args = parser.parse_args()
    data = build(args.source, args.surface, args.pitch)
    serialized = json.dumps(data, separators=(",", ":"), allow_nan=False)
    args.output.write_text(
        "// Generated by scripts/volume.py from KCL Torso 3 (CC BY 4.0).\n"
        "// Shuang Qian and Martin Bishop, https://doi.org/10.5281/zenodo.7253863\n"
        f"export const volumeData = {serialized};\n"
    )


if __name__ == "__main__":
    main()
