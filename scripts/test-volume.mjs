import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { volumeGraph as graph, simulateVolume, volumeActivationAt } from "../src/sim/volume.js";

const mesh = JSON.parse(readFileSync(new URL("../assets/sim/mesh.json", import.meta.url)));
assert.equal(graph.stats.components, 1);
assert.equal(graph.stats.reachedNodes, graph.points.length);
assert.equal(graph.stats.reachedVolumeFraction, 1);
assert.ok(graph.points.length < 6000);
assert.equal(graph.points.length, graph.tags.length);
assert.equal(graph.points.length, graph.weights.length);
assert.equal(graph.edges.length, graph.edgeTimes.length);

const neighbours = graph.points.map(() => []);
const uniquePairs = new Set();
let interfaceEdges = 0;
for (const [i, [a, b]] of graph.edges.entries()) {
  const key = `${a}:${b}`;
  assert.ok(a >= 0 && a < b && b < graph.points.length && !uniquePairs.has(key));
  uniquePairs.add(key);
  const travel = graph.edgeTimes[i];
  const distance = Math.hypot(...graph.points[a].map((x, axis) => x - graph.points[b][axis]));
  assert.ok(travel > 0 && travel + 1e-4 >= distance / graph.stats.longitudinalMmPerMs);
  neighbours[a].push([b, Math.round(travel * 100)]);
  neighbours[b].push([a, Math.round(travel * 100)]);
  if (graph.tags[a] !== graph.tags[b]) interfaceEdges++;
}
assert.equal(interfaceEdges, graph.stats.interfaceEdges);
assert.ok(interfaceEdges > 0);

for (const tag of [34, 35]) {
  const mapping = graph.surfaceNodes[tag];
  assert.equal(mapping.length, mesh[tag][0]);
  assert.ok(mapping.every((id) => graph.tags[id] === tag));
  let mass = 0;
  graph.tags.forEach((value, i) => {
    if (value !== tag) return;
    assert.ok(graph.weights[i] > 0);
    mass += graph.weights[i];
  });
  assert.ok(Math.abs(mass - 1) < 1e-6);
  assert.ok(graph.stats.tags[tag].nodesInInterior > 0);
}

function checkLocalPropagation(result) {
  const captured = new Set(result.stimuli.filter((s) => s.captured)
    .map((s) => `${s.node}:${Math.round(s.time * 100)}`));
  const historyTicks = result.histories.map((history) => history.map((time) => Math.round(time * 100)));
  for (const [node, history] of historyTicks.entries()) {
    for (const [i, tick] of history.entries()) {
      assert.ok(tick >= 0 && tick <= result.duration * 100);
      if (i > 0) assert.ok(tick - history[i - 1] >= Math.round(result.erp[node] * 100));
      assert.ok(captured.has(`${node}:${tick}`) || neighbours[node].some(
        ([source, travel]) => historyTicks[source].includes(tick - travel),
      ), `missing stimulus or plausible local parent for ${node} at ${tick / 100} ms`);
    }
  }
}

const baseline = simulateVolume();
assert.deepEqual(simulateVolume(), baseline);
assert.deepEqual(baseline.events.map((beat) => beat.time), [0, 800, 1600, 2400]);
assert.ok(baseline.histories.every((history) => history.length === 4));
assert.ok(baseline.events.every((beat) => beat.captured && beat.activated === graph.points.length));
assert.ok(baseline.events[0].last > 80 && baseline.events[0].last < 160);
assert.equal(volumeActivationAt(baseline, graph.sites.lv[0], -1), -Infinity);
assert.equal(volumeActivationAt(baseline, graph.sites.lv[0], 801), 800);
checkLocalPropagation(baseline);
for (const [protocol, delayedTag] of [["lbbb", 35], ["rbbb", 34]]) {
  const delayed = simulateVolume({ protocol });
  assert.ok(delayed.stimuli.every(({ node }) => graph.tags[node] !== delayedTag));
  assert.ok(delayed.events[0].byTag[delayedTag].first > delayed.events[0].first);
  assert.ok(delayed.events[0].last > baseline.events[0].last + 20);
  assert.ok(delayed.histories.every((history) => history.length === 4));
  const lateExits = simulateVolume({ protocol, delay: 50, duration: 300 });
  assert.equal(lateExits.stimuli.filter(({ node }) => graph.tags[node] === delayedTag).length, 4);
  assert.ok(lateExits.stimuli.every((s) => graph.tags[s.node] !== delayedTag || s.time >= 50));
  checkLocalPropagation(delayed);
}

const pvcRun = simulateVolume({ protocol: "pvc" });
const pvc = pvcRun.events.find(({ kind }) => kind === "pvc");
assert.equal(pvc.time, 1170);
assert.equal(pvc.first, pvc.time);
assert.equal(pvc.byTag[34].first, pvc.time);
assert.ok(pvc.byTag[35].first - pvc.time > 80);
assert.ok(pvc.captured && pvc.activated === graph.points.length);
assert.ok(pvc.last - pvc.first > baseline.events[0].last);
assert.deepEqual(pvcRun.events.filter(({ kind }) => kind === "sinus"), baseline.events);
checkLocalPropagation(pvcRun);

const premature = simulateVolume({ protocol: "pvc", coupling: 70 });
const blockedBeat = premature.events.find(({ kind }) => kind === "pvc");
assert.equal(blockedBeat.time, 870);
assert.equal(blockedBeat.captured, false);
assert.equal(blockedBeat.activated, 0);
assert.deepEqual(premature.histories, baseline.histories);
assert.equal(premature.stimuli.find(({ kind }) => kind === "pvc").captured, false);

const competing = simulateVolume({ protocol: "pvc", coupling: 650 });
assert.ok(competing.events[2].activated < graph.points.length);
assert.ok(competing.events[3].activated < graph.points.length);
checkLocalPropagation(competing);

assert.throws(() => simulateVolume({ protocol: "x" }), RangeError);
assert.throws(() => simulateVolume({ duration: Infinity }), RangeError);
console.log(`CT objem: ${graph.points.length} uzlů, ${graph.edges.length} hran, ${interfaceEdges} mezikomorových hran. Protokoly a lokální refrakterita ověřeny.`);
