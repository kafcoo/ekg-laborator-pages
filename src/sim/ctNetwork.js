import { ctMeshStrip } from "./ctGraph.js";

const TAU = 2 * Math.PI;
const wrap = (angle) => ((angle + Math.PI + TAU) % TAU) - Math.PI;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const smoothstep = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
const edgeKey = (a, b) => `${Math.min(a, b)}:${Math.max(a, b)}`;

export const CT_NETWORK_DEFAULTS = Object.freeze({
  s2: 190,
  cut: 700,
  duration: 1600,
  speed: 0.35,
  baseErp: 145,
  gradient: 85,
});

const erpProfile = ctMeshStrip.angles.map((angle) => {
  const a = wrap(angle);
  return smoothstep((a - 0.025) / 0.22) * smoothstep((0.72 - a) / 0.3);
});

const gate = new Set(ctMeshStrip.gateEdges.map(([a, b]) => edgeKey(a, b)));
const lengths = ctMeshStrip.edges.map(([a, b]) => {
  const p = ctMeshStrip.points[a],
    q = ctMeshStrip.points[b];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
});

export const ctGraph = {
  ...ctMeshStrip,
  lengths,
  erpProfile,
  erp: erpProfile.map(
    (u) => CT_NETWORK_DEFAULTS.baseErp + CT_NETWORK_DEFAULTS.gradient * u,
  ),
};

const neighbours = ctGraph.points.map(() => []);
for (const [i, [a, b]] of ctGraph.edges.entries()) {
  const span = ctGraph.angles[b] - ctGraph.angles[a];
  const winding = Math.round((wrap(span) - span) / TAU);
  const cut = gate.has(edgeKey(a, b));
  neighbours[a].push({ node: b, length: lengths[i], winding, cut });
  neighbours[b].push({ node: a, length: lengths[i], winding: -winding, cut });
}

class ArrivalQueue {
  items = [];
  order = 0;

  static before(a, b) {
    return a.time < b.time || (a.time === b.time && a.order < b.order);
  }

  push(event) {
    const items = this.items;
    event.order = this.order++;
    let i = items.length;
    items.push(event);
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!ArrivalQueue.before(event, items[parent])) break;
      items[i] = items[parent];
      i = parent;
    }
    items[i] = event;
  }

  pop() {
    const items = this.items;
    const first = items[0],
      tail = items.pop();
    if (items.length === 0) return first;
    let i = 0;
    while (i * 2 + 1 < items.length) {
      let child = i * 2 + 1;
      if (
        child + 1 < items.length &&
        ArrivalQueue.before(items[child + 1], items[child])
      )
        child++;
      if (!ArrivalQueue.before(items[child], tail)) break;
      items[i] = items[child];
      i = child;
    }
    items[i] = tail;
    return first;
  }
}

/** Times are in ms, lengths in mm, and speed in mm/ms (numerically m/s).
 *  Null s2 gives the S1 control, null cut leaves the strip continuous.
 *  An interruption stops all cross-section traversals arriving at or after cut.
 */
export function simulateCtNetwork({
  s2 = null,
  cut = null,
  duration = CT_NETWORK_DEFAULTS.duration,
  speed = CT_NETWORK_DEFAULTS.speed,
  baseErp = CT_NETWORK_DEFAULTS.baseErp,
  gradient = CT_NETWORK_DEFAULTS.gradient,
} = {}) {
  for (const [key, val, min, max] of [
    ["duration", duration, 1, 10000],
    ["speed", speed, 0.05, 2],
    ["baseErp", baseErp, 25, 800],
    ["gradient", gradient, 0, 400],
    ["s2", s2 ?? 0, 0, 10000],
    ["cut", cut ?? 0, 0, 10000],
  ]) {
    if (!Number.isFinite(val) || val < min || val > max) {
      throw new RangeError(`Invalid CT network ${key}: ${val}`);
    }
  }

  const erp = erpProfile.map((u) => baseErp + gradient * u);
  const histories = ctGraph.points.map(() => []);
  const readyAt = ctGraph.points.map(() => -Infinity);
  const queue = new ArrivalQueue();
  const events = [],
    blocks = [],
    returns = [],
    returnEvents = [],
    stimuli = [];
  const completed = new Set();
  const { stimulus } = ctGraph;
  const pace = (time, label) => {
    queue.push({
      node: stimulus,
      time,
      from: null,
      stimulus: label,
      wave: label,
      winding: 0,
    });
  };
  pace(0, "S1");
  if (s2 !== null && s2 <= duration) pace(s2, "S2");

  while (queue.items.length) {
    const attempt = queue.pop();
    const { node, time, from, wave, winding } = attempt;
    const label = attempt.stimulus ?? null;
    const blockedByCut = attempt.cut && cut !== null && time >= cut;
    const refractory = time < readyAt[node];
    if (label) {
      stimuli.push({ node, time, label, captured: !refractory });
    }
    if (blockedByCut || refractory) {
      blocks.push({
        node,
        time,
        from,
        wave,
        stimulus: label,
        reason: blockedByCut ? "cut" : "refractory",
        readyAt: readyAt[node],
      });
      continue;
    }

    histories[node].push(time);
    readyAt[node] = time + erp[node];
    const activation = { node, time, from, stimulus: label, wave, winding };
    events.push(activation);
    if (node === stimulus && from !== null && winding !== 0) {
      const key = `${wave}:${winding}`;
      if (!completed.has(key)) {
        completed.add(key);
        returns.push(time);
        returnEvents.push(activation);
      }
    }

    for (const edge of neighbours[node]) {
      const arrival = time + edge.length / speed;
      if (edge.node === from || arrival > duration) continue;
      queue.push({
        node: edge.node,
        time: arrival,
        from: node,
        wave,
        winding: winding + edge.winding,
        cut: edge.cut,
      });
    }
  }

  return {
    histories,
    events,
    blocks,
    returns,
    returnEvents,
    stimuli,
    erp,
    duration,
    cut,
    s2,
    speed,
  };
}

/** Latest activation at the selected time, or -Infinity if still unactivated. */
export function ctActivationAt(result, node, time) {
  const history = result.histories[node];
  let low = 0,
    high = history.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (history[middle] <= time) low = middle + 1;
    else high = middle;
  }
  return history[low - 1] ?? -Infinity;
}
