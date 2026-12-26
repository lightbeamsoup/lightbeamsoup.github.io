import { wormhole } from "./regions.js";

// Integer turn costs let us process a small queue for each arrival time.
// Only an explicit crossing from a local gate can survey an unknown exit.
export function courseTree(sectors, origin, chart, jumpTurns, target) {
  const known = new Set(chart);
  const previous = new Map(),
    times = new Map([[origin, 0]]);
  const queues = [[origin]];
  for (let t = 0; t < queues.length; t++) {
    for (const id of queues[t] ?? []) {
      if (times.get(id) !== t) continue;
      if (id === target) return { times, previous };
      const visit = (to, extra) => {
        const arrival = t + jumpTurns + extra;
        if (arrival >= (times.get(to) ?? Infinity)) return;
        previous.set(to, id);
        times.set(to, arrival);
        (queues[arrival] ??= []).push(to);
      };
      for (const to of sectors[id].links) if (known.has(to) || to === target) visit(to, 0);
      const exit = wormhole(id);
      if (exit && known.has(exit)) visit(exit, 1);
    }
  }
  return { times, previous };
}

export function fastestCourse(sectors, origin, target, chart, jumpTurns) {
  const { times, previous } = courseTree(sectors, origin, chart, jumpTurns, target);
  if (!times.has(target)) return { path: [], turns: 0, crossings: 0 };
  const turns = times.get(target);
  const path = [target];
  while (path[0] !== origin) path.unshift(previous.get(path[0]));
  return { path, turns, crossings: turns - (path.length - 1) * jumpTurns };
}
