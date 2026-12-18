"""Fit field C to the original development templates exported by fit-field.mjs."""

import argparse
import json
import os
from pathlib import Path

os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"

import numpy as np
from scipy.optimize import differential_evolution


def smoothstep(t):
    u = np.clip(t, 0, 1)
    return u * u * (3 - 2 * u)


def qrs_metrics(leads, observations, measured_amplitudes):
    # The same multilead slope-and-centroid procedure as in scan-field.py.
    energy = np.sum((leads[:, :, 6:] - leads[:, :, :-6]) ** 2, axis=1)
    peaks = np.argmax(energy[:, 60:150], axis=1) + 63
    centers = []
    for group, peak in enumerate(peaks):
        window = np.arange(peak - 45, peak + 46)
        weights = energy[group, window - 3]
        centers.append(round(np.sum(weights * window) / np.sum(weights)))
    windows = np.concatenate([
        np.stack([leads[g, :, p - 50:p + 56] for g, p in enumerate(anchors)])
        for anchors in (peaks, centers)
    ])
    windows_centered = windows - windows.mean(axis=2, keepdims=True)
    observed_centered = observations - observations.mean(axis=2, keepdims=True)
    correlations = np.sum(windows_centered * observed_centered, axis=2) / (
        np.linalg.norm(windows_centered, axis=2)
        * np.linalg.norm(observed_centered, axis=2)
    )
    amplitudes = np.ptp(windows, axis=2)
    return abs(amplitudes - measured_amplitudes), correlations, peaks, centers


def fit(source):
    groups = source["groups"]
    if (
        len(groups) != 6
        or any(group["holdout"] or group["projection"] != 0 for group in groups)
        or {len(group["ids"]) for group in groups} != {24}
        or len({record for group in groups for record in group["ids"]}) != 72
        or len(source["models"]) != 3
    ):
        raise ValueError("Expected only the six original development template groups")
    points = np.array(source["electrodes"][:10])
    position, moment, timing = (
        np.array([list(zip(*model))[column] for model in source["models"]])
        for column in range(3)
    )
    observations = np.array([
        [lead["observed"][20:126] for lead in group["byLead"]] for group in groups
    ]) / 1000
    amplitudes = np.array([
        [lead["measuredAmp"] for lead in group["byLead"]] for group in groups
    ]) / 1000
    separation = points[None, None, :, :] - position[:, :, None, :]

    x, y, z = points.T
    anterior = (
        smoothstep((z - 65) / 30)
        * smoothstep((110 - abs(y)) / 80)
        * np.exp(-0.5 * ((x + 34.6) / 64.5) ** 2)
    )
    lateral = (
        smoothstep((x - 32) / 84)
        * smoothstep((80 - abs(y)) / 50)
        * smoothstep((z + 112) / 88)
    )
    anterior_offset = anterior[None, None, :, None] * [20.6, -20.5, -21]

    def dipole(displacement):
        return (
            16000
            * np.sum(displacement * moment[:, :, None, :], axis=-1)
            * (1500 + np.sum(displacement ** 2, axis=-1)) ** -1.5
        )

    def evaluate(parameters):
        dx, dy, dz, gain = parameters
        corrected = separation + lateral[None, None, :, None] * [dx, dy, dz]
        coefficients = (1 + gain * lateral) * (
            (1 - anterior) * dipole(corrected)
            + anterior * 1.92 * dipole(corrected + anterior_offset)
        )
        potential = np.einsum("gde,gdt->get", coefficients, timing, optimize=True)
        ra, la, ll = (potential[:, electrode] for electrode in range(3))
        wilson = (ra + la + ll) / 3
        leads = np.stack([
            la - ra, ll - ra, ll - la,
            1.5 * (ra - wilson), 1.5 * (la - wilson), 1.5 * (ll - wilson),
            *(potential[:, electrode] - wilson for electrode in range(4, 10)),
        ], axis=1)
        return qrs_metrics(leads, observations, amplitudes)

    base_error, base_rho, base_peaks, base_centers = evaluate(np.zeros(4))
    lateral_leads = np.s_[:, 9:12]

    def objective(parameters):
        error, rho, peaks, centers = evaluate(parameters)
        error_growth = error[lateral_leads] - base_error[lateral_leads]
        rho_drop = np.maximum(base_rho - rho - 0.015, 0)
        return (
            np.mean(error[lateral_leads])
            + 0.20 * np.mean(np.maximum(error_growth - 0.055, 0))
            + 0.55 * np.mean(rho_drop)
            + 0.50 * np.mean(rho_drop[lateral_leads])
            + 0.004 * np.mean(np.abs(peaks - base_peaks))
            + 0.004 * np.mean(np.abs(np.subtract(centers, base_centers)))
            + 0.035 * np.mean((parameters / [30, 25, 30, 0.4]) ** 2)
        )

    result = differential_evolution(
        objective,
        [(-25, 20), (-20, 20), (-25, 25), (-0.2, 0.60)],
        popsize=7,
        maxiter=45,
        seed=821,
        polish=False,
    )
    rounded = np.array([round(value, digits) for value, digits in zip(result.x, [1, 1, 1, 3])])
    error, rho, peaks, centers = evaluate(rounded)
    print("C (dx, dy, dz, gain):", rounded)
    print("B objective, C objective:", objective(np.zeros(4)), objective(rounded))
    print("B and C mean absolute errors V4–V6 (mV):")
    print(np.round(base_error[lateral_leads].mean(axis=0), 3))
    print(np.round(error[lateral_leads].mean(axis=0), 3))
    print("C errors V4–V6 by alignment and group (mV):")
    print(np.round(error[lateral_leads], 3))
    print("C minus B correlation V4–V6:")
    print(np.round((rho - base_rho)[lateral_leads], 3))
    print("C minus B peak, centroid (samples):", peaks - base_peaks, np.subtract(centers, base_centers))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="JSON exported by fit-field.mjs")
    fit(json.loads(parser.parse_args().input.read_text()))
