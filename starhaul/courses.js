import { wormhole } from "./regions.js";
import { planetSector } from "./planets.js?v=7";
import { gateTurns } from "./gates.js?v=15";

// Planet IDs distinguish up to five endpoints in one sector. Keep inbound
// links for the chart, but only a permitted departure is a routing edge.
export function gateNetwork(gates = []) {
  const network = new Map();
  function add(from, to, fromName, toName, depart, arrive) {
    const id = planetSector(from);
    if (!network.has(id)) network.set(id, []);
    network.get(id).push({ from, to, fromName, toName, depart, arrive, target: planetSector(to) });
  }
  for (const { a, b, aName, bName, fromA = true, fromB = true } of gates) {
    if (!fromA && !fromB) continue;
    add(a, b, aName, bName, fromA, fromB);
    add(b, a, bName, aName, fromB, fromA);
  }
  return network;
}

// Integer turn costs let us process a small queue for each arrival time.
// Only an explicit crossing from a local gate can survey an unknown exit.
export function courseTree(sectors, origin, chart, jumpTurns, target, gates) {
  const known = new Set(chart);
  const network = gateNetwork(gates);
  const previous = new Map(),
    gateTo = new Map(),
    times = new Map([[origin, 0]]);
  const queues = [[origin]];
  for (let t = 0; t < queues.length; t++) {
    for (const id of queues[t] ?? []) {
      if (times.get(id) !== t) continue;
      if (id === target) return { times, previous, gateTo };
      const visit = (to, cost, gate) => {
        const arrival = t + cost;
        if (arrival >= (times.get(to) ?? Infinity)) return;
        previous.set(to, id);
        times.set(to, arrival);
        if (gate) gateTo.set(to, { from: gate.from, to: gate.to });
        else gateTo.delete(to);
        (queues[arrival] ??= []).push(to);
      };
      for (const to of sectors[id].links) if (known.has(to) || to === target) visit(to, jumpTurns);
      const exit = wormhole(id);
      if (exit && known.has(exit)) visit(exit, jumpTurns + 1);
      for (const gate of network.get(id) ?? [])
        if (gate.depart && known.has(gate.target)) visit(gate.target, gateTurns, gate);
    }
  }
  return { times, previous, gateTo };
}

export function fastestCourse(sectors, origin, target, chart, jumpTurns, gates) {
  const { times, previous, gateTo } = courseTree(sectors, origin, chart, jumpTurns, target, gates);
  if (!times.has(target)) return { path: [], turns: 0, crossings: 0 };
  const course = { path: [target], turns: times.get(target), crossings: 0 };
  for (let to = target; to !== origin; to = previous.get(to)) {
    const from = previous.get(to);
    if (gateTo.has(to)) {
      (course.gateLegs ??= {})[to] = gateTo.get(to);
      course.crossings++;
    } else if (wormhole(from) === to) course.crossings++;
    course.path.unshift(from);
  }
  return course;
}
