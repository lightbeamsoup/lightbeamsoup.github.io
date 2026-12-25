// Store one observation per sector in the observing pilot's save. Reports from
// other pilots are combined only at read time and never republished as our own.
export function observe(world, id, now, method, directory, pilot, rules) {
  const { sectors, quotes, enemy, traffic, colonies, outpost } = rules;
  const seen = { mapped: [id] };
  const result = { at: now, method };
  if (sectors[id].kind !== "belt" && sectors[id].kind !== "empty")
    result.stock = quotes(world, id, now).map((q) => q.stock);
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

export function sensorView(player, world, now, pilot, chart, social, directory, rules, coverage) {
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
  consider(pilot, player.relayArchive);
  for (const other of directory) {
    if (other.name === pilot || !social.friends.includes(other.name)) continue;
    // Corporation mates refresh already known sectors automatically. Direct
    // allies only contribute when they have opted in to sharing their charts.
    if (!social.corp.members.includes(other.name) && !world.social.charts["@" + other.name]) continue;
    consider(other.name, typeof other.intel === "string" ? JSON.parse(other.intel) : other.intel);
  }
  // Build each live report from this request's world and roster. Nothing
  // from a remote installation is written back into a shareable chart.
  for (const id of coverage.active) {
    if (id === location) continue;
    reports.delete(id); // Reinsert after dated reports so live observations win timestamp ties.
    reports.set(id, { report: observe(world, id, now, "relay", directory, pilot, rules), by: pilot });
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
    if (method === "relay") {
      intel[id].sources = coverage.sites[id];
      intel[id].job = rules.contract(id, world, now);
    }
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
  // Add private balances only after merging public observations.
  const live = new Set([location, ...coverage.active]);
  Object.assign(outposts, rules.outpost({ mapped: [...live] }, world, now, pilot, rules.sectors));
  for (const id of live) {
    if (rules.sectors[id].kind === "belt")
      mines[id] = Math.max(0, Math.ceil(((world.mines[id] || 0) - now) / 1000));
  }
  for (const id of chart) if (world.claims[id]) claims[id] = world.claims[id];
  // Older saves can have more installations than live slots and no saved visits.
  const unreportedSites = Object.keys(world.outposts ?? {})
    .filter((id) => world.outposts[id].owner === pilot && !outposts[id])
    .map(Number);
  return { intel, markets, claims, mines, threats, traffic, planets, outposts, unreportedSites };
}

export const isLive = (report) => report?.method === "local" || report?.method === "relay";

export function sourceLabel(sites) {
  return [sites.colony && "Colony", sites.mine && "Asteroid mine", sites.post && "Trading post"]
    .filter(Boolean)
    .join(" + ");
}

export function observationLabel(report, now) {
  if (!report) return "No report yet";
  if (report.method === "local") return "Live · Your sector";
  if (report.method === "relay") return "Live · " + sourceLabel(report.sources);
  const seconds = Math.max(0, Math.floor((now - report.at) / 1000));
  const age =
    seconds < 60
      ? seconds + "s"
      : seconds < 3600
        ? Math.floor(seconds / 60) + "m"
        : seconds < 86400
          ? Math.floor(seconds / 3600) + "h"
          : Math.floor(seconds / 86400) + "d";
  const method = { visit: "Visit", scan: "Scan", probe: "Probe", archive: "Last feed" }[report.method];
  return method + " · " + report.by + " · " + age + " ago";
}
