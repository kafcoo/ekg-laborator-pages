import assert from "node:assert/strict";
import {
  CT_NETWORK_DEFAULTS as defaults,
  ctActivationAt,
  ctGraph,
  simulateCtNetwork,
} from "../src/sim/ctNetwork.js";

const key = (a, b) => `${Math.min(a, b)}:${Math.max(a, b)}`;
const edgeLengths = new Map(
  ctGraph.edges.map(([a, b], i) => [key(a, b), ctGraph.lengths[i]]),
);
const gate = new Set(ctGraph.gateEdges.map(([a, b]) => key(a, b)));
const n = ctGraph.points.length;
assert.equal(n, ctGraph.sourceIds.length);
assert.equal(n, new Set(ctGraph.sourceIds).size);
assert.equal(edgeLengths.size, ctGraph.edges.length);
assert.ok(gate.size > 1 && [...gate].every((edge) => edgeLengths.has(edge)));
assert.ok(ctGraph.lengths.every((length) => length > 0 && length < 1));
assert.ok(
  ctGraph.points.every(
    (p) =>
      Math.abs(
        p.reduce(
          (axial, c, i) =>
            axial + (c - ctGraph.centre[i]) * ctGraph.longAxis[i],
          0,
        ),
      ) <=
      ctGraph.halfWidthMm + 0.0002,
  ),
);

function verifyArrivals(result) {
  const eventsByNode = result.histories.map(() => []);
  for (const event of result.events) {
    const { node, time, from, wave, stimulus } = event;
    const history = eventsByNode[node];
    if (history.length)
      assert.ok(time >= history.at(-1).time + result.erp[node]);
    if (stimulus !== null) {
      assert.equal(from, null);
      assert.equal(node, ctGraph.stimulus);
    } else {
      const travel = edgeLengths.get(key(from, node)) / result.speed;
      assert.ok(Number.isFinite(travel));
      assert.ok(
        eventsByNode[from].some(
          (parent) =>
            parent.wave === wave &&
            Math.abs(time - travel - parent.time) < 1e-8,
        ),
      );
      if (result.cut !== null && time >= result.cut)
        assert.ok(!gate.has(key(from, node)));
    }
    history.push(event);
  }
  assert.deepEqual(
    result.histories,
    eventsByNode.map((events) => events.map(({ time }) => time)),
  );
  for (const block of result.blocks) {
    if (block.reason === "cut") {
      assert.ok(
        gate.has(key(block.from, block.node)) && block.time >= result.cut,
      );
    } else {
      assert.ok(block.time < block.readyAt);
    }
  }
  return eventsByNode;
}

const s1 = simulateCtNetwork();
verifyArrivals(s1);
assert.ok(s1.histories.every((h) => h.length === 1));
assert.equal(s1.returns.length, 0);
assert.equal(ctActivationAt(s1, ctGraph.stimulus, -0.01), -Infinity);
assert.equal(ctActivationAt(s1, ctGraph.stimulus, 0), 0);

const induced = simulateCtNetwork({ s2: defaults.s2 });
const activations = verifyArrivals(induced);
assert.ok(induced.stimuli[1].captured);
assert.deepEqual(
  induced.returnEvents.map(({ winding }) => winding),
  [-1, -2, -3],
);
assert.deepEqual(
  induced.returns.map((t) => t.toFixed(2)),
  ["575.14", "959.98", "1344.82"],
);
assert.ok(
  induced.blocks.some(
    ({ node, from, time, wave, reason }) =>
      wave === "S2" &&
      reason === "refractory" &&
      time < defaults.s2 + 20 &&
      induced.erp[node] >= defaults.s2 &&
      induced.erp[node] > induced.erp[from],
  ),
);

// Trace each completed return to S2 on real edges. Summed principal-angle
// steps independently check that these are laps, including subsequent laps.
for (const ret of induced.returnEvents) {
  let event = ret,
    angle = 0,
    distance = 0;
  while (event.from !== null) {
    const { node, from, time } = event;
    const length = edgeLengths.get(key(from, node));
    const delta = ctGraph.angles[node] - ctGraph.angles[from];
    angle += Math.atan2(Math.sin(delta), Math.cos(delta));
    distance += length;
    event = activations[from].find(
      (parent) => Math.abs(time - length / induced.speed - parent.time) < 1e-8,
    );
  }
  assert.equal(event.stimulus, "S2");
  assert.ok(Math.abs(angle / (2 * Math.PI) - ret.winding) < 1e-8);
  assert.ok(Math.abs(distance / induced.speed - ret.time + defaults.s2) < 1e-8);
}
assert.equal(
  ctActivationAt(induced, ctGraph.stimulus, induced.returns[0] - 0.001),
  defaults.s2,
);
assert.equal(
  ctActivationAt(induced, ctGraph.stimulus, induced.returns[0]),
  induced.returns[0],
);

const stopped = simulateCtNetwork({ s2: defaults.s2, cut: defaults.cut });
verifyArrivals(stopped);
assert.deepEqual(stopped.returns, induced.returns.slice(0, 1));
assert.deepEqual(
  stopped.events.filter((e) => e.time < defaults.cut),
  induced.events.filter((e) => e.time < defaults.cut),
);
assert.equal(
  stopped.blocks.find(({ reason }) => reason === "cut")?.time.toFixed(2),
  "736.75",
);
assert.ok(stopped.events.at(-1).time < 740);

for (const [extra, captured] of [
  [{ s2: 144 }, false],
  [{ s2: 229 }, true],
  [{ gradient: 0 }, true],
]) {
  const result = simulateCtNetwork({ s2: defaults.s2, ...extra });
  assert.equal(result.stimuli[1].captured, captured);
  assert.equal(result.returns.length, 0);
}
assert.throws(() => simulateCtNetwork({ speed: 0 }), RangeError);
console.log(
  "CT network: source geometry, event causality, refractory blocks, three full laps and delayed interruption verified.",
);
