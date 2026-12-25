// Store one observation per sector in the observing pilot's save. Reports from
// other pilots are combined only at read time and never republished as our own.
export function observe(world, id, now, method, directory, pilot, rules) {
  const { sectors, quotes, enemy, traffic, colonies, outpost } = rules;
  const seen = { mapped: [id] };
  const result = { at: now, method };
  if (sectors[id].kind !== "belt") result.stock = quotes(world, id, now).map((q) => q.stock);
  const foe = enemy(id, { sector: 0, ship: 0 }, world, now);
  if (foe) result.enemy = foe.name;
  const pilots = directory.filter((p) => p.sector === id && p.name !== pilot).map((p) => p.name);
  if (pilots.length) result.pilots = pilots;
  const system = colonies(seen, world, now);
  if (Object.keys(system).length) result.planets = system;
  const site = outpost(seen, world, now, null, sectors)[id];
  if (site) result.site = site;
  const ships = traffic({ mapped: [id, ...sectors[id].links] }, world, now, pilot, sectors)[id];
  if (ships) result.traffic = ships;
  return result;
}

export function sensorView(player, world, now, pilot, chart, social, directory, rules) {
  const visible = new Set(chart);
  const location = player.sector;
  const reports = new Map();
  function consider(name, records) {
    if (!records) return;
    for (const [key, report] of Object.entries(records)) {
      const id = +key;
      if (id === location || !visible.has(id)) continue;
      if (!reports.has(id) || reports.get(id).report.at < report.at) reports.set(id, { report, by: name });
    }
  }
  consider(pilot, player.intel);
  for (const other of directory) {
    if (other.name === pilot || !social.friends.includes(other.name)) continue;
    // Corporation mates refresh already known sectors automatically. Direct
    // allies only contribute when they have opted in to sharing their charts.
    if (!social.corp.members.includes(other.name) && !world.social.charts["@" + other.name]) continue;
    consider(other.name, typeof other.intel === "string" ? JSON.parse(other.intel) : other.intel);
  }
  reports.set(location, {
    report: observe(world, location, now, "local", directory, pilot, rules),
    by: pilot,
  });
  const markets = {},
    mines = {},
    claims = {},
    threats = [],
    traffic = {},
    planets = {},
    outposts = {},
    intel = {};
  const latest = new Map(),
    civilians = new Map();
  const newer = (map, key, info) => {
    if (!map.has(key) || map.get(key).at <= info.at) map.set(key, info);
  };
  for (const [id, { report: r, by }] of reports) {
    const { at, method } = r;
    intel[id] = { at, by, method, pilots: [], enemy: r.enemy ?? null };
    if (r.stock) markets[id] = r.stock.map((stock, i) => rules.quote(stock, i, id));
    if (r.enemy) threats.push(id);
    if (r.planets) Object.assign(planets, r.planets);
    if (r.site) outposts[id] = r.site;
    for (const name of r.pilots ?? []) if (name !== pilot) newer(latest, name, { id, at });
    if (by !== pilot && method === "visit" && !r.departed) newer(latest, by, { id, at });
    for (const ship of r.traffic ?? []) newer(civilians, ship.shipId, { id, at, ship });
  }
  for (const [name, { id }] of latest) intel[id].pilots.push(name);
  for (const { id, ship } of civilians.values())
    (traffic[id] ??= []).push({
      ...ship,
      destination: visible.has(ship.destination) ? ship.destination : null,
    });
  // The only live commercial balance is the owner's local post. Shared
  // snapshots never contain posted funds or any pilot's inventory.
  if (outposts[location])
    outposts[location] = rules.outpost({ mapped: [location] }, world, now, pilot, rules.sectors)[location];
  if (rules.sectors[location].kind === "belt")
    mines[location] = Math.max(0, Math.ceil(((world.mines[location] || 0) - now) / 1000));
  for (const id of chart) if (world.claims[id]) claims[id] = world.claims[id];
  // Pilots with older saves still know the locations of their installations.
  // Do not invent a visit timestamp or reveal current stock and production.
  const unreportedSites = Object.keys(world.outposts ?? {})
    .filter((id) => world.outposts[id].owner === pilot && !outposts[id])
    .map(Number);
  return { intel, markets, claims, mines, threats, traffic, planets, outposts, unreportedSites };
}

export function observationLabel(report, now) {
  if (!report) return "No report yet";
  if (report.method === "local") return "Live · Your sector";
  const seconds = Math.max(0, Math.floor((now - report.at) / 1000));
  const age =
    seconds < 60
      ? seconds + "s"
      : seconds < 3600
        ? Math.floor(seconds / 60) + "m"
        : seconds < 86400
          ? Math.floor(seconds / 3600) + "h"
          : Math.floor(seconds / 86400) + "d";
  const method = { visit: "Visit", scan: "Scan", probe: "Probe" }[report.method];
  return method + " · " + report.by + " · " + age + " ago";
}
