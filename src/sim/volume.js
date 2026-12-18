import { volumeData } from "./volumeData.js";

function unpack(payload, Type) {
  const bytes = Uint8Array.from(atob(payload), (character) => character.charCodeAt(0));
  return new Type(bytes.buffer);
}

const xyz = unpack(volumeData.xyz, Float32Array);
const pairs = unpack(volumeData.pairs, Uint16Array);
const ticks = unpack(volumeData.times100, Uint16Array);
const nodeCount = xyz.length / 3;
const ticksPerMs = 100;

export const volumeGraph = {
  points: Array.from({ length: nodeCount }, (_, i) => Array.from(xyz.subarray(i * 3, i * 3 + 3))),
  edges: Array.from(ticks, (_, i) => [pairs[i * 2], pairs[i * 2 + 1]]),
  edgeTimes: Float32Array.from(ticks, (t) => t / ticksPerMs),
  tags: Uint8Array.from({ length: nodeCount }, (_, i) => i < volumeData.rightCount ? 34 : 35),
  weights: unpack(volumeData.weights, Float32Array),
  surfaceNodes: Object.fromEntries(Object.entries(volumeData.surface).map(
    ([tag, data]) => [tag, unpack(data, Uint16Array)],
  )),
  sites: volumeData.sites,
  stats: volumeData.stats,
};

const neighbours = volumeGraph.points.map(() => []);
for (const [i, [a, b]] of volumeGraph.edges.entries()) {
  neighbours[a].push({ node: b, travel: ticks[i] });
  neighbours[b].push({ node: a, travel: ticks[i] });
}

// Min-heap. Insertion order breaks ties, so a scheduled stimulus takes
// precedence over a propagating arrival at the same node and instant.
class ArrivalQueue {
  items = [];
  order = 0;

  static before(a, b) {
    return a.tick < b.tick || (a.tick === b.tick && a.order < b.order);
  }

  push(arrival) {
    const { items } = this;
    arrival.order = this.order++;
    let i = items.length;
    items.push(arrival);
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!ArrivalQueue.before(arrival, items[parent])) break;
      items[i] = items[parent];
      i = parent;
    }
    items[i] = arrival;
  }

  pop() {
    const { items } = this;
    const first = items[0];
    const tail = items.pop();
    if (items.length === 0) return first;
    let i = 0;
    while (i * 2 + 1 < items.length) {
      let child = i * 2 + 1;
      if (child + 1 < items.length && ArrivalQueue.before(items[child + 1], items[child])) child++;
      if (!ArrivalQueue.before(items[child], tail)) break;
      items[i] = items[child];
      i = child;
    }
    items[i] = tail;
    return first;
  }
}

export const VOLUME_DEFAULTS = {
  protocol: "sinus",
  period: 800,
  coupling: 370,
  duration: 2600,
  delay: 0,
  erp: 240,
  pvcBeat: 1,
};

function beatAt(time, kind) {
  return {
    time, kind, captured: false, activated: 0, first: null, last: null,
    byTag: {
      34: { activated: 0, first: null, last: null, mass: 0 },
      35: { activated: 0, first: null, last: null, mass: 0 },
    },
  };
}

/**
 * All times are in milliseconds. Ventricular sinus pacing starts at zero.
 * A bundle-delay protocol removes ipsilateral pacing when delay is zero.
 * A positive delay schedules late ipsilateral exits. Tissue remains coupled.
 * PVC is an extra focal stimulus after the selected regular beat (zero-based).
 */
export function simulateVolume({
  protocol = VOLUME_DEFAULTS.protocol,
  period = VOLUME_DEFAULTS.period,
  coupling = VOLUME_DEFAULTS.coupling,
  duration = VOLUME_DEFAULTS.duration,
  delay = VOLUME_DEFAULTS.delay,
  erp: baseErp = VOLUME_DEFAULTS.erp,
  pvcBeat = VOLUME_DEFAULTS.pvcBeat,
} = {}) {
  if (!["sinus", "lbbb", "rbbb", "pvc"].includes(protocol)) {
    throw new RangeError(`Invalid volume protocol: ${protocol}`);
  }
  for (const [name, value, min, max] of [
    ["period", period, 100, 4000], ["coupling", coupling, 1, 4000],
    ["duration", duration, 1, 30000], ["delay", delay, 0, 400],
    ["erp", baseErp, 60, 800], ["pvcBeat", pvcBeat, 0, 299],
  ]) {
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError(`Invalid volume ${name}: ${value}`);
    }
  }
  if (!Number.isInteger(pvcBeat)) throw new RangeError("pvcBeat must be an integer");

  const histories = volumeGraph.points.map(() => []);
  const erp = new Float32Array(nodeCount).fill(baseErp);
  const refractoryTicks = Math.round(baseErp * ticksPerMs);
  const readyAt = new Uint32Array(nodeCount);
  const durationTicks = Math.round(duration * ticksPerMs);
  const stimuli = [];
  const events = [];
  const queue = new ArrivalQueue();
  const schedule = (beat, node, offset = 0) => {
    const tick = Math.round((beat.time + offset) * ticksPerMs);
    if (tick <= durationTicks) queue.push({ node, tick, beat, from: null });
  };
  const pace = (beat, sites, first, affected) => {
    if (affected && delay === 0) return;
    for (const [i, node] of sites.entries()) {
      schedule(beat, node, first + [0, 5, 10, 14][i] + (affected ? delay : 0));
    }
  };
  const periodTicks = Math.round(period * ticksPerMs);
  for (let tick = 0; tick <= durationTicks; tick += periodTicks) {
    const beat = beatAt(tick / ticksPerMs, "sinus");
    events.push(beat);
    pace(beat, volumeGraph.sites.lv, 0, protocol === "lbbb");
    pace(beat, volumeGraph.sites.rv, protocol === "lbbb" ? 0 : 3, protocol === "rbbb");
  }
  const pvcTick = pvcBeat * periodTicks + Math.round(coupling * ticksPerMs);
  if (protocol === "pvc" && pvcTick <= durationTicks) {
    const beat = beatAt(pvcTick / ticksPerMs, "pvc");
    events.push(beat);
    schedule(beat, volumeGraph.sites.pvc);
    events.sort((a, b) => a.time - b.time);
  }

  let blockedArrivals = 0;
  while (queue.items.length) {
    const { tick, node, beat, from } = queue.pop();
    const time = tick / ticksPerMs;
    const captured = tick >= readyAt[node];
    if (from === null) {
      stimuli.push({ time, node, kind: beat.kind, beatTime: beat.time, captured });
      beat.captured ||= captured;
    }
    if (!captured) {
      blockedArrivals++;
      continue;
    }
    readyAt[node] = tick + refractoryTicks;
    histories[node].push(time);
    beat.activated++;
    beat.first ??= time;
    beat.last = time;
    const region = beat.byTag[volumeGraph.tags[node]];
    region.activated++;
    region.first ??= time;
    region.last = time;
    region.mass += volumeGraph.weights[node];

    for (const edge of neighbours[node]) {
      const arrival = tick + edge.travel;
      if (edge.node === from || arrival > durationTicks) continue;
      if (arrival < readyAt[edge.node]) {
        blockedArrivals++;
        continue;
      }
      queue.push({ node: edge.node, tick: arrival, beat, from: node });
    }
  }

  return { protocol, period: periodTicks / ticksPerMs, duration, histories, erp, events, stimuli, blockedArrivals };
}

export function volumeActivationAt(result, node, time) {
  const history = result.histories[node];
  let low = 0;
  let high = history.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (history[middle] <= time) low = middle + 1;
    else high = middle;
  }
  return low ? history[low - 1] : -Infinity;
}
