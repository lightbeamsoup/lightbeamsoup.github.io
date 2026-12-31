import { fighterCap } from "./escorts.js?v=10";
import { courseTree } from "./courses.js?v=15";
import { supplies, sectors, probePath, rangeFor, ships, repairCost } from "./game.js?v=15";
import { port } from "./ports.js?v=10";
import { torpedoPrice } from "./colonies.js?v=15";
import { button, img, money, go } from "./ui.js";
import { icon } from "./icons.js";
import { isLive, observationLabel } from "./intel.js?v=10";

export const portNames = {
  hub: "Star dock",
  base: "Military base",
  yard: "Star dock",
  trade: "Trading port",
};
export const isBase = (id) => ["base", "hub"].includes(port(id));
export const isYard = (id) => port(id) === "hub";

export function reportStamp(state, id) {
  const report = state.intel?.[id];
  if (!report) return '<div class="stamp missing">No report · Visit or scout to update</div>';
  const date = new Date(report.at);
  return `<time class="stamp ${isLive(report) ? "local" : ""}" datetime="${date.toISOString()}" title="${date.toLocaleString()}">${icon("satellite-dish", 14)} ${observationLabel(report, state.serverTime)}</time>`;
}

// Rank supply stops by flight time so directions and the plotted course
// agree even for ships that can jump more cheaply than a fixed-price link.
export function* destinations(state) {
  const { player, chart, gates } = state;
  const origin = player.sector;
  yield [origin, 0];
  const { previous, times } = courseTree(sectors, origin, chart, ships[player.ship].turns, undefined, gates);
  const steps = new Map([[origin, 0]]);
  for (const [id] of [...times].sort((a, b) => a[1] - b[1])) {
    if (id === origin) continue;
    const distance = steps.get(previous.get(id)) + 1;
    steps.set(id, distance);
    yield [id, distance];
  }
}

export function serviceDestination(state, kind) {
  const available = kind === "yard" ? isYard : kind === "base" ? isBase : port;
  for (const [id, steps] of destinations(state)) {
    if (!available(id)) continue;
    const place = sectors[id].name + " #" + id;
    const label = steps ? place + " · " + steps + " jump" + (steps === 1 ? "" : "s") : place;
    return { id, label, here: !steps };
  }
  return null;
}

export function routeLink(state, kind) {
  const target = serviceDestination(state, kind);
  if (!target || target.here) return "";
  const label = kind === "fuel" ? "Repair" : portNames[kind];
  return go(target.id, `${label} · ${target.label} ${icon("chevron-right", 15)}`, "secondary wide");
}

export function repairPanel(state) {
  const p = state.player,
    cost = repairCost(p),
    here = port(p.sector);
  return `<div class="row upgrade"><div><b>Hull integrity · ${p.hull}%</b><small>${100 - p.hull} damage</small></div>${here ? button("repair", "Repair · " + money(cost), "secondary", !cost || p.credits < cost) : ""}</div>
    ${!here ? '<p class="muted">Repair at any port or friendly citadel.</p>' + routeLink(state, "fuel") : ""}`;
}

export function seedButton(state) {
  return isBase(state.player.sector)
    ? button(
        "torpedo",
        "Buy Seed torpedo · " + money(torpedoPrice),
        "secondary wide",
        state.player.credits < torpedoPrice || !!state.hostile,
      )
    : '<p class="muted">Buy Seed torpedoes at a military base or star dock.</p>' + routeLink(state, "base");
}

export function stockPanel(state) {
  const p = state.player;
  const shop = isBase(p.sector);
  return `<h3>Military supplies</h3>
    ${Object.entries(supplies)
      .map(([unit, { label, price, cap }]) => {
        const n = p[unit] ?? 0;
        if (unit === "fighters") cap = fighterCap(p.ship);
        const buy = (qty) =>
          button(
            "stock-" + unit + "-" + qty,
            (qty > 1 ? "×" + qty + " · " : "Buy · ") + money(price * qty),
            "secondary",
            n + qty > cap || p.credits < price * qty || !!state.hostile,
          );
        const limit = Math.min(cap - n, Math.floor(p.credits / price));
        const bulk = unit === "fighters" ? [10, limit].filter((q) => q > 1) : cap > 3 ? [3] : [];
        return `<div class="row upgrade"><div><b>${label}</b><small>${n} / ${cap} aboard</small></div>
        ${shop ? `<div class="purchases">${buy(1)}${[...new Set(bulk)].map(buy).join("")}</div>` : money(price) + " each"}</div>`;
      })
      .join("")}
    <p class="row">Seed torpedoes <b>× ${p.torpedoes}</b>${shop ? "" : money(torpedoPrice) + " each"}</p>
    ${shop ? seedButton(state) : ""}
    <p class="muted">Carry fighters and mines to a friendly planet, then deploy them under Defenses. Bombs are expended on impact.</p>`;
}

export function surveyPanel(state) {
  const p = state.player;
  const installed = p.scanner;
  const probeRange = rangeFor(p);
  return `<h3>Reconnaissance</h3>
  ${
    installed
      ? button(
          "scan",
          icon("scan", 17) + "Scan adjacent sectors · 1 turn",
          "secondary wide",
          !state.turns || !!state.hostile,
        )
      : button("ship-upgrades", icon("wrench", 16) + "Get a sector scanner", "secondary wide")
  }
  <p class="muted">A probe surveys a route up to ${probeRange} jumps away. Pick a sector on the map or enter its number. You have ${p.probes ?? 0} aboard.</p>
  <form id="probe-form" class="ferry"><input name="to" type="number" placeholder="Sector" aria-label="Probe target sector" min="1" max="${sectors.length - 1}" required><button class="secondary" ${!(p.probes > 0) || !state.turns || state.hostile ? "disabled" : ""}>Launch probe · 1 turn</button></form>
    ${button("ship-supplies", "Get probes", "link wide")}`;
}

export function intelControls(state, id) {
  const p = state.player;
  const local = id === p.sector;
  if (state.hostile || state.intel?.[id]?.method === "relay") return "";
  const next = sectors[p.sector].links.includes(id);
  const scan =
    p.scanner && (local || next)
      ? button("scan", icon("scan", 16) + "Scan neighbors · 1 turn", "secondary wide", !state.turns)
      : "";
  const probe =
    !local && p.probes && probePath(p, id).length
      ? button("probe-" + id, `Send probe · 1 turn (${p.probes} left)`, "secondary wide", !state.turns)
      : "";
  return scan + (probe || "");
}

export function pilotLocation(state, name) {
  if (name === state.name) return state.player.sector;
  const location = Object.keys(state.intel).find((id) => state.intel[id].pilots.includes(name));
  return location ? +location : null;
}

export function sightings(state) {
  const rows = Object.entries(state.intel)
    .flatMap(([id, report]) => report.pilots.map((name) => ({ id: +id, name, report })))
    .sort((a, b) => b.report.at - a.report.at);
  return `<h3>Pilot sightings</h3>${
    rows
      .map(({ id, name, report }) =>
        go(
          id,
          `<span><b>${name}</b> · ${sectors[id].name}<small>${observationLabel(report, state.serverTime)}</small></span>${icon("chevron-right", 16)}`,
          "row colony-row",
        ),
      )
      .join("") ||
    '<p class="muted">No sightings yet. Visit, scan or probe a sector to check for other pilots.</p>'
  }`;
}

export function portBanner(p) {
  const type = port(p.sector);
  const ship = ships[p.ship];
  const station =
    sectors[p.sector].name + " · " + (type === "hub" ? "All services" : portNames[type] || "No port");
  return `<div class="service-sign">${img(ship.asset)}<div><b>${ship.name}</b><small>${station}</small></div><strong>${money(p.credits)}</strong></div>`;
}
