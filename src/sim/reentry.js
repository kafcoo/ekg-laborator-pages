const columns = 60;
const lanes = 5;
const circumferenceMm = 240;
const stimulusColumn = 0;
const blockColumn = 42;
const slowColumns = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
const regionalErpMs = 65;
const frontMs = 24;
const ticksPerMs = 10;
const probeLane = Math.floor(lanes / 2);
const idAt = (column, lane) => column * lanes + lane;

export const REENTRY_DEFAULTS = Object.freeze({
  protocol: "induce",
  erpMs: 200,
  speedMps: 0.5,
  couplingMs: 230,
  blockMs: 800,
  durationMs: 2200,
});

export const REENTRY_LIMITS = Object.freeze({
  erpMs: Object.freeze({ min: 100, max: 360, step: 5 }),
  speedMps: Object.freeze({ min: 0.25, max: 1.25, step: 0.05 }),
  couplingMs: Object.freeze({ min: 90, max: 650, step: 5 }),
  blockMs: Object.freeze({ min: 0, max: 4000, step: 10 }),
  durationMs: Object.freeze({ min: 0, max: 6000, step: 10 }),
});

const cells = Array.from({ length: columns * lanes }, (_, id) => {
  const column = Math.floor(id / lanes);
  const lane = id % lanes;
  const angle = (column * 2 * Math.PI) / columns;
  const radius = 0.62 + lane * 0.085;
  return Object.freeze({
    id,
    column,
    lane,
    angle,
    radius,
    x: radius * Math.sin(angle),
    y: -radius * Math.cos(angle),
    erpOffsetMs: slowColumns.includes(column) ? regionalErpMs : 0,
  });
});

export const REENTRY_GEOMETRY = Object.freeze({
  cells: Object.freeze(cells),
  columns,
  lanes,
  stimulusColumn,
  blockColumn,
  slowColumns,
  circumferenceMm,
  probeCellId: idAt(stimulusColumn, probeLane),
});

const neighbors = cells.map(({ column, lane }) => {
  const edges = [
    { cellId: idAt((column + 1) % columns, lane), step: 1 },
    { cellId: idAt((column + columns - 1) % columns, lane), step: -1 },
  ];
  if (lane > 0) edges.push({ cellId: idAt(column, lane - 1), step: 0 });
  if (lane < lanes - 1) edges.push({ cellId: idAt(column, lane + 1), step: 0 });
  return edges;
});

function bounded(value, key) {
  const { min, max } = REENTRY_LIMITS[key];
  return Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : REENTRY_DEFAULTS[key];
}

export function simulateReentry(options = {}) {
  const config = {
    protocol: ["control", "induce", "terminate"].includes(options.protocol)
      ? options.protocol
      : REENTRY_DEFAULTS.protocol,
    erpMs: Math.round(bounded(options.erpMs, "erpMs")),
    speedMps: bounded(options.speedMps, "speedMps"),
    couplingMs: Math.round(bounded(options.couplingMs, "couplingMs")),
    blockMs: Math.round(bounded(options.blockMs, "blockMs")),
    durationMs: Math.round(bounded(options.durationMs, "durationMs")),
  };
  const cellSpacingMm = circumferenceMm / columns;
  const tangentialTicks = Math.round(
    (cellSpacingMm * ticksPerMs) / config.speedMps,
  );
  const radialTicks = Math.round(
    (cellSpacingMm * ticksPerMs) / (0.65 * config.speedMps),
  );
  const cutTick =
    config.protocol === "terminate" ? config.blockMs * ticksPerMs : Infinity;
  const endTick = config.durationMs * ticksPerMs;
  const activationTimesMs = cells.map(() => []);
  const localErpMs = cells.map((cell) => config.erpMs + cell.erpOffsetMs);
  const lastActivationTicks = cells.map(() => -Infinity);
  const queue = [];
  const events = [];
  const returnTimesMs = [];
  let lastActivationMs = null;
  let lastCutHitMs = null;
  let hasPendingArrivals = false;

  function record(type, timeMs, cell, arrival = null) {
    events.push({
      type,
      timeMs,
      cellId: cell.id,
      column: cell.column,
      wave: arrival?.wave ?? null,
      fromColumn: arrival?.fromId == null ? null : cells[arrival.fromId].column,
    });
  }

  function enqueue(tick, arrival) {
    if (tick > endTick) {
      hasPendingArrivals = true;
      return;
    }
    if (!queue[tick]) queue[tick] = [];
    queue[tick].push(arrival);
  }

  function stimulate(timeMs, wave) {
    enqueue(timeMs * ticksPerMs, {
      cellId: idAt(stimulusColumn, probeLane),
      wave,
      distance: 0,
      fromId: null,
      step: 0,
    });
  }

  stimulate(0, "S1");
  if (config.protocol !== "control") stimulate(config.couplingMs, "S2");

  for (let tick = 0; tick <= endTick; tick += 1) {
    const timeMs = tick / ticksPerMs;
    if (tick === cutTick)
      record("cut", timeMs, cells[idAt(blockColumn, probeLane)]);
    if (!queue[tick]) continue;

    // Evaluate coincident arrivals together, including the two fronts at a collision.
    const arrivalsByCell = new Map();
    for (const arrival of queue[tick]) {
      if (!arrivalsByCell.has(arrival.cellId))
        arrivalsByCell.set(arrival.cellId, []);
      arrivalsByCell.get(arrival.cellId).push(arrival);
    }

    for (const [cellId, arrivals] of arrivalsByCell) {
      const cell = cells[cellId];
      const isProbe = cell.lane === probeLane;
      const ageTicks = tick - lastActivationTicks[cellId];
      const incoming =
        arrivals.find((arrival) => arrival.fromId === null) ?? arrivals[0];
      if (cell.column === blockColumn && tick >= cutTick) {
        lastCutHitMs = timeMs;
        if (isProbe) record("cut-block", timeMs, cell, incoming);
        continue;
      }

      if (ageTicks < localErpMs[cellId] * ticksPerMs) {
        // Report propagation failures ahead of a front, excluding its own recent wake.
        if (isProbe && incoming.fromId === null) {
          record("stimulus-blocked", timeMs, cell, incoming);
        } else if (isProbe && ageTicks > radialTicks) {
          record("refractory-block", timeMs, cell, incoming);
        }
        continue;
      }

      activationTimesMs[cellId].push(timeMs);
      lastActivationTicks[cellId] = tick;
      lastActivationMs = timeMs;
      if (isProbe && incoming.fromId === null)
        record("stimulus", timeMs, cell, incoming);
      if (
        isProbe &&
        cell.column === stimulusColumn &&
        Math.abs(incoming.distance) >= columns
      ) {
        returnTimesMs.push(timeMs);
        record("return", timeMs, cell, incoming);
      }

      const collision =
        arrivals.some(({ step }) => step === 1) &&
        arrivals.some(({ step }) => step === -1);
      if (isProbe && collision) record("collision", timeMs, cell, incoming);
      for (const edge of neighbors[cellId]) {
        if (arrivals.some(({ fromId }) => fromId === edge.cellId)) continue;
        const arrivalTick =
          tick + (edge.step === 0 ? radialTicks : tangentialTicks);
        enqueue(arrivalTick, {
          cellId: edge.cellId,
          wave: incoming.wave,
          distance: incoming.distance + edge.step,
          fromId: cellId,
          step: edge.step,
        });
      }
    }
  }

  const findEvent = (type) =>
    events.find((event) => event.type === type)?.timeMs ?? null;
  const initialBlockMs =
    events.find(
      (event) =>
        event.type === "refractory-block" &&
        event.wave === "S2" &&
        event.fromColumn === stimulusColumn,
    )?.timeMs ?? null;
  const metrics = {
    firstReturnMs: returnTimesMs[0] ?? null,
    returnTimesMs,
    completedLaps: returnTimesMs.length,
    lastActivationMs,
    collisionMs: findEvent("collision"),
    initialBlockMs,
    firstCutHitMs: findEvent("cut-block"),
    terminationMs:
      !hasPendingArrivals &&
      returnTimesMs.length > 0 &&
      lastCutHitMs !== null &&
      lastCutHitMs >= lastActivationMs
        ? lastCutHitMs
        : null,
    lapTimeMs: (columns * tangentialTicks) / ticksPerMs,
    wavelengthMm: (config.erpMs * cellSpacingMm * ticksPerMs) / tangentialTicks,
  };
  return {
    config,
    geometry: REENTRY_GEOMETRY,
    activationTimesMs,
    localErpMs,
    events,
    metrics,
  };
}

function lastActivationAt(history, timeMs) {
  let lo = 0;
  let hi = history.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (history[mid] <= timeMs) lo = mid + 1;
    else hi = mid;
  }
  return history[lo - 1] ?? null;
}

export function sampleReentry(result, requestedMs) {
  const timeMs = Number.isFinite(requestedMs)
    ? Math.max(0, Math.min(requestedMs, result.config.durationMs))
    : 0;
  const lastActivationMs = result.activationTimesMs.map((history) =>
    lastActivationAt(history, timeMs),
  );
  const agesMs = lastActivationMs.map((last) =>
    last === null ? Infinity : timeMs - last,
  );
  const states = agesMs.map((age, id) => {
    if (
      result.config.protocol === "terminate" &&
      timeMs >= result.config.blockMs &&
      cells[id].column === blockColumn
    )
      return 3;
    if (age < frontMs) return 1;
    if (age < result.localErpMs[id]) return 2;
    return 0;
  });
  return { timeMs, states, agesMs, lastActivationMs };
}
