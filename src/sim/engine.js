import {
  step,
  sinusPeriod, escapePeriod, vtPeriod,
  recoveryDelay,
  template,
  leads,
  rightDelay,
  leftDelay,
} from "./model.js";
export const channels = [
  ...leads,
  "X",
  "Y",
  "Z",
  "RA ml",
  "LA ml",
  "RV ml",
  "LV ml",
  "RA mmHg",
  "LA mmHg",
  "RV mmHg",
  "LV mmHg",
  "Ao mmHg",
  "PA mmHg",
  "TV ml/s",
  "MV ml/s",
  "PV ml/s",
  "AV ml/s",
];
const pulse = (age, width) =>
  age > 0 && age < width ? Math.sin((Math.PI * age) / width) ** 2 : 0;

// Dimensionless time-varying ventricular activation. The early pressure
// rise, slower systolic recruitment and relaxation are model assumptions.
// The shape is shared by the 0D ventricle and the volume-weighted CT nodes.
export const systolicScale = (period) =>
  Math.min(1.1, Math.max(0.6, Math.pow(period / 834, 0.55)));
export const driveWidth = 446;
export function ventricularDrive(age, scale = 1) {
  const t = age / scale;
  const a = 0.228;
  if (t <= 0 || t >= driveWidth) return 0;
  if (t < 326) {
    const x = Math.max(0, (t - 36) / 290);
    const rise = t < 52 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 52) : 1;
    return (rise * a) / (a + (1 - a) * (1 - x) ** 2.26);
  }
  return 0.5 + 0.5 * Math.cos((Math.PI * (t - 326)) / 120);
}
const measurementKey = (c) =>
  JSON.stringify([c.swap, c.pos, c.sigma, c.projection ?? 0]);
// Eight compliant compartments: atria, ventricles, aorta, pulmonary artery, body and lung veins.
export function circuit(dt = step) {
  // Common initial state from 150 sinus cycles (834 ms, dt 2 ms).
  // Effective volumes in ml, not total blood volume of a person.
  const v = [50.227, 47.6, 91.705, 95.654, 120.502, 58.79, 723.872, 172.65];
  const p = Array(8),
    q = [97.17, 94.641, 0, 0, 0, 0, 0, 0];
  const to = [2, 3, 5, 4, 6, 7, 0, 1];
  // TV, MV, PV, AV, then four vascular connections.
  // R [mmHg s/ml], B [mmHg s²/ml²], L [mmHg s²/ml].
  // Three-element systemic and pulmonary Windkessels. Zc is in series with the valve.
  // Keep the selected total peripheral + proximal resistance unchanged.
  const z = 0.04; // mmHg s/ml
  const res = [0.008, 0.006, 0.004, 0.007 + z, 1.08, 0.058, 0.03, 0.032];
  const loss = [0.000018, 0.000022, 0.000018, 0.00004];
  const mass = [0.00018, 0.0002, 0.00035, 0.00048].map((L) => (L * 1000) / dt);
  function update(c, a, r, l) {
    const k = c.force / 100,
      co = c.compliance / 100;
    p[0] = (0.105 + 0.15 * a) * (v[0] - 6);
    p[1] = (0.165 + 0.16 * a) * (v[1] - 6);
    p[2] = (0.046 + 0.437 * r * k) * (v[2] - 10);
    p[3] = (0.072 + 2.86 * l * k) * (v[3] - 10);
    p[4] = v[4] / (1.28 * co);
    p[5] = v[5] / 4.3;
    p[6] = v[6] / 90;
    p[7] = v[7] / 16;
    // 1 mmHg = 1333.22 dyn/cm². Split the fixed pulmonary resistance.
    const zp = (c.pulmonaryZ ?? 0) / 1333.22;
    res[2] = 0.004 + zp;
    res[5] = 0.058 - zp;
    res[4] = (1.08 * c.res) / 100 - z;
    for (let i = 0; i < 8; i++) {
      const dp = p[i] - p[to[i]];
      if (i >= 4) q[i] = dp / res[i];
      else {
        // Backward step for valve flow at the current pressure gradient:
        // L (Q - Qprev)/dt + R Q + B Q² = dp. No reverse flow.
        const head = dp + mass[i] * q[i],
          linear = res[i] + mass[i];
        q[i] =
          head <= 0
            ? 0
            : (2 * head) /
              (linear + Math.sqrt(linear * linear + 4 * loss[i] * head));
      }
    }
    // Runoff sees reservoir pressure. Report aortic root pressure only
    // after solving both flows, to avoid feeding Zc back a second time.
    p[4] += z * q[3];
    p[5] += zp * q[2];
    for (let i = 0; i < 8; i++) {
      const dv = (q[i] * dt) / 1000;
      v[i] -= dv;
      v[to[i]] += dv;
    }
  }
  function advance(c, t, atr, right, left, period = 834) {
    const scale = systolicScale(period);
    update(
      c,
      c.rh === 1 || c.rh === 4 ? 0 : pulse(t - atr - 50, 204),
      ventricularDrive(t - right - 24, scale),
      ventricularDrive(t - left - 24, scale),
    );
  }
  return { advance, drive: update, v, p, q };
}
// Cache the state immediately before a time step. A changed input invalidates
// every checkpoint after the first divergent intervention.
export function run(
  src,
  log,
  start,
  end,
  preview = false,
  history = null,
  delayFn = recoveryDelay,
) {
  if (history && delayFn !== recoveryDelay)
    throw Error("Calibration requires an uncached run");
  const rows = Math.floor((end - start) / step) + 1;
  const data = channels.map(() => new Float32Array(rows)),
    ev = [],
    skipped = [],
    h = circuit();
  let seed = 8129,
    idx = 0,
    c = log[0].c,
    sa = 0,
    escape = 0,
    fibrillation = 0,
    atr = -1e5,
    muscle = [null, null],
    pending = [null, null],
    postPVC = 0,
    lastV = -1e5,
    cycle = null,
    n = 0,
    ectopy = null,
    ectopyCount = 0,
    blockedBeats = new Set(),
    queue = [],
    active = [],
    cache = new Map();
  function contraction(k, t) {
    if (pending[k] && pending[k].start <= t) {
      muscle[k] = pending[k];
      pending[k] = null;
    }
    const beat = muscle[k];
    return beat ? beat.gain * ventricularDrive(t - beat.start, beat.scale) : 0;
  }
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function emit(t, kind, timing) {
    const e = { t, kind, idx, ...timing };
    if (t >= start - 720) ev.push(e);
    active.push(e);
  }
  // Explanations for this computed window only. Never feed these to emit(),
  // the muscle, the beat counters, or the experiment log.
  function skip(t, reason, from, kind, detail) {
    if (t >= start) skipped.push({ t, idx, reason, from, kind, ...detail });
    return false;
  }
  function atrium(t, ectopic = false) {
    n++;
    atr = t;
    if (c.rh !== 1 && c.rh !== 4)
      emit(t, "p", ectopic ? { ectopic } : undefined);
    if (
      c.rh >= 3 ||
      c.avMode === 3 ||
      (c.avMode === 1 && n % 4 === 0) ||
      (c.avMode === 2 && n % 3 === 0) ||
      (c.rh === 2 && n % 2 === 0)
    ) {
      if (c.rh < 3) skip(t, "av", t, ectopic ? "pac" : "p");
      blockedBeats.delete(n);
      return;
    }
    queue.push({
      t: t + (c.wpw ? 95 : c.av) + (c.avMode === 1 ? ((n - 1) % 4) * 42 : 0),
      kind: "v",
      beat: n,
      from: c.rh === 1 ? null : t,
      source: ectopic ? "pac" : "p",
      // Only a queued atrial impulse can light the illustrative AV path.
      // No discrete P event for AF, no accessory pathway in the drawing.
      avFrom: c.rh === 1 || c.wpw ? null : t,
    });
  }
  function scheduleEctopy(t, period, beat) {
    ectopyCount++;
    if (ectopyCount < c.every - 1) return;
    ectopyCount = 0;
    ectopy = { t: t + (period * c.coupling) / 100, beat };
  }
  function vent(t, kind, hit = null) {
    const { beat = null, avFrom = null, from = null, source = kind } = hit ?? {};
    if (blockedBeats.delete(beat)) return skip(t, "postPVC", from, source);
    if (t - lastV < c.erp && kind !== "vf")
      return skip(t, "erp", from, source, { interval: t - lastV, erp: c.erp });
    // Only accepted ventricular events contribute. VF chunks have no beat interval.
    // A teaching intervention on the next two accepted native beats.
    // The PVC itself, blocked stimuli and pauses alone receive no gain.
    const bonus = kind === "v" && postPVC
      ? (c.pesp ?? 0) * (postPVC === 2 ? 1 : 0.5)
      : 0;
    postPVC = kind === "pvc" ? 2 : kind === "v" ? Math.max(0, postPVC - 1) : 0;
    if (kind === "vf") {
      cycle = null;
      emit(t, kind);
    } else {
      const interval = cycle === null ? null : t - lastV;
      if (interval === null) {
        cycle =
          kind === "vt"
            ? vtPeriod
            : c.avMode === 3
              ? escapePeriod
              : c.rh === 2
                ? 400
                : c.rh === 1
                  ? 750
                  : 60000 / c.hr;
      } else {
        // Exponentially weighted ventricular rate with 60 s memory.
        const weight = -Math.expm1(-interval / 60000);
        cycle = 1 / ((1 - weight) / cycle + weight / interval);
      }
      emit(t, kind, { interval, cycle, recovery: delayFn(cycle), avFrom, ...(bonus ? { bonus } : {}) });
    }
    lastV = t;
    if (kind === "vf") {
      pending.fill(null);
      muscle.fill(null);
    } else {
      const ectopic = kind === "pvc" || kind === "vt";
      const delays = ectopic
        ? c.focus ? [68, 0] : [0, 68]
        : [rightDelay(c), leftDelay(c)];
      // Even the longest delay (110 ms) fits inside the minimum ERP.
      // Keep the previous contraction until the new mechanical onset.
      for (let k = 0; k < 2; k++)
        pending[k] = { start: t + delays[k] + 24, scale: systolicScale(cycle), gain: 1 + bonus / 100 };
    }
    if (kind === "v" && c.rh === 0 && c.extra === 2) {
      // If another native QRS won the collision, count from that beat.
      ectopy = null;
      scheduleEctopy(t, c.avMode === 3 ? escapePeriod : sinusPeriod(c), beat);
    }
    return true;
  }
  let signature = measurementKey(c),
    measure = 0;
  let begin = 0;
  if (history) {
    const keys = log.map((e) => JSON.stringify(e));
    const prev = history.keys || [];
    let j = 0;
    while (j < keys.length && keys[j] === prev[j]) j++;
    const cutoff = Math.min(
      log[j]?.t ?? Infinity,
      history.log?.[j]?.t ?? Infinity,
    );
    const snaps = (history.snaps ??= new Map());
    for (const t of snaps.keys()) if (t >= cutoff) snaps.delete(t);
    history.log = log;
    history.keys = keys;
    for (const t of snaps.keys()) if (t <= start && t > begin) begin = t;
    if (begin) {
      const snap = structuredClone(snaps.get(begin));
      ({
        seed,
        idx,
        sa,
        escape,
        fibrillation,
        atr,
        muscle,
        pending,
        postPVC,
        lastV,
        cycle,
        n,
        ectopy,
        ectopyCount,
        blockedBeats,
        queue,
        active,
        measure,
        signature,
      } = snap);
      c = log[idx].c;
      h.v.splice(0, 8, ...snap.volumes);
      h.q.splice(0, 4, ...snap.valveFlows);
      ev.push(...active.filter((e) => e.t >= start - 720));
    }
  }
  for (let t = begin; t <= end; t += step) {
    if (history && t > 0 && t % 5000 === 0 && !history.snaps.has(t)) {
      history.snaps.set(
        t,
        structuredClone({
          seed,
          idx,
          sa,
          escape,
          fibrillation,
          atr,
          muscle,
          pending,
          postPVC,
          lastV,
          cycle,
          n,
          ectopy,
          ectopyCount,
          blockedBeats,
          queue,
          active,
          measure,
          signature,
          volumes: h.v,
          valveFlows: h.q.slice(0, 4),
        }),
      );
    }
    while (idx + 1 < log.length && log[idx + 1].t <= t) {
      const old = c;
      c = log[++idx].c;
      const next = measurementKey(c);
      if (signature !== next) {
        signature = next;
        measure = idx;
      }
      const resetRhythm = old.rh !== c.rh || old.avMode !== c.avMode;
      if (
        resetRhythm ||
        old.extra !== c.extra ||
        old.every !== c.every ||
        old.coupling !== c.coupling
      ) {
        ectopy = null;
        ectopyCount = 0;
      }
      if (resetRhythm) {
        // Phase blocks model a rhythm, not a lingering action potential.
        // Keep their earlier samples available for backwards scrubbing.
        for (const e of active)
          if ((e.kind === "af" || e.kind === "vf") && e.until == null && t < e.t + 600)
            e.until = t;
        postPVC = 0;
        for (const hit of queue) skip(t, "reset", hit.from, hit.source);
        queue = [];
        blockedBeats.clear();
        escape = t;
        fibrillation = t;
        sa = t;
        n = 0;
      }
    }
    if (c.rh === 1 && t >= fibrillation) {
      emit(t, "af");
      fibrillation = t + 600;
    }
    if (t >= sa) {
      const rr =
        c.rh === 1 ? 430 + rnd() * 640 : c.rh === 2 ? 200 : 60000 / c.hr;
      sa = t + rr;
      atrium(t);
      if (c.rh === 0 && c.extra === 1) scheduleEctopy(t, sinusPeriod(c), n);
    }
    if (c.extra === 1 && ectopy?.t <= t) {
      const { beat } = ectopy;
      ectopy = null;
      // A PAC may reset the sinus clock even when ventricular conduction fails.
      if (beat === n) {
        atrium(t, true);
        sa = t + sinusPeriod(c);
      }
    }
    if ((c.avMode === 3 || c.rh >= 3) && t >= escape) {
      vent(t, c.rh === 3 ? "vt" : c.rh === 4 ? "vf" : "v");
      escape = t + (c.rh === 3 ? vtPeriod : c.rh === 4 ? 600 : escapePeriod);
    }
    for (let j = 0; j < queue.length; )
      if (queue[j].t <= t) {
        const hit = queue.splice(j, 1)[0];
        vent(t, hit.kind, hit);
      } else j++;
    if (c.extra === 2 && ectopy?.t <= t) {
      const { beat } = ectopy;
      ectopy = null;
      // Illustrate concealed conduction: the next sinus impulse still
      // produces a P wave, while its ventricular response is withheld.
      if (vent(t, "pvc") && beat !== null) {
        const nextBeat = beat + 1;
        if (nextBeat > n || queue.some((hit) => hit.beat === nextBeat))
          blockedBeats.add(nextBeat);
      }
    }
    const i = (t - start) / step;
    // Volumes, pressures and flow all refer to t, before integrating [t,t+dt).
    if (t >= start)
      for (let k = 0; k < 4; k++) data[leads.length + 3 + k][i] = h.v[k];
    h.drive(
      c,
      c.rh === 1 || c.rh === 4 ? 0 : pulse(t - atr - 50, 204),
      contraction(0, t),
      contraction(1, t),
    );
    while (active.length && active[0].t <= t - 720) active.shift();
    if (t < start) continue;
    for (const a of active) {
      if (t >= a.until) continue;
      const kind = a.ectopic ? "pac" : a.kind;
      const offset = a.kind === "vf" || a.kind === "af" ? a.t % 4200 : 0;
      const key =
        a.idx +
        "/" +
        measure +
        "/" +
        kind +
        "/" +
        offset +
        "/" +
        (a.recovery ?? 0);
      if (!cache.has(key)) {
        const ec = log[a.idx].c;
        if (cache.size > 15) cache.clear();
        cache.set(
          key,
          template(
            src,
            {
              ...ec,
              pos: c.pos,
              swap: c.swap,
              sigma: c.sigma,
              projection: c.projection,
            },
            kind,
            preview,
            offset,
            a.recovery,
          ),
        );
      }
      const row = cache.get(key)[(t - a.t) / step];
      for (let j = 0; j < row.length; j++) data[j][i] += row[j];
    }
    let j = leads.length + 7;
    for (let k = 0; k < 6; k++) data[j++][i] = h.p[k];
    for (const k of [0, 1, 2, 3]) data[j++][i] = h.q[k];
  }
  // Include boundaries even when replay starts from a checkpoint.
  const resets = log.filter(({ t, c }, i) => i && t >= start && t <= end &&
    (c.rh !== log[i-1].c.rh || c.avMode !== log[i-1].c.avMode)).map(e => e.t);
  return { start, end, data, ev, skipped, resets, log, total: h.v.reduce((s, v) => s + v, 0) };
}
