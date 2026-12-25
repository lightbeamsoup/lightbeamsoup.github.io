import { fighterCap } from "./escorts.js";
import { wormhole } from "./regions.js";
import {
  supplies,
  fuelCost,
  sectors,
  plotFlight,
  probePath,
  probeRange,
  ships,
  resupplyCost,
  repairCost,
} from "./game.js?v=9";
import { port, rescueCost } from "./ports.js?v=7";
import { torpedoPrice } from "./colonies.js?v=7";
import { button, img, money, go } from "./ui.js";
import { icon } from "./icons.js";
import { isLive, observationLabel } from "./intel.js?v=9";

export const portNames = { hub: "Haven hub", base: "Military base", yard: "Shipyard", trade: "Trading port" };
export const isBase = (id) => ["base", "hub"].includes(port(id));
export const isYard = (id) => ["yard", "hub"].includes(port(id));

export function reportStamp(state, id) {
  const report = state.intel?.[id];
  if (!report) return '<div class="stamp missing">No report · Visit or scout to update</div>';
  const date = new Date(report.at);
  return `<time class="stamp ${isLive(report) ? "local" : ""}" datetime="${date.toISOString()}" title="${date.toLocaleString()}">${icon("satellite-dish", 14)} ${observationLabel(report, state.serverTime)}</time>`;
}

function nearest(state, available) {
  const p = state.player;
  const seen = new Set([p.sector]),
    known = new Set(state.chart);
  const queue = [p.sector];
  for (const id of queue) {
    if (available(id)) return id;
    for (const n of [...sectors[id].links, wormhole(id)]) {
      if (!seen.has(n) && known.has(n)) {
        seen.add(n);
        queue.push(n);
      }
    }
  }
}

export function serviceDestination(state, kind) {
  const id = nearest(state, kind === "yard" ? isYard : kind === "base" ? isBase : port);
  if (!id) return null;
  const steps = plotFlight(state.player, id, state.chart).path.length - 1;
  const place = sectors[id].name + " #" + id;
  const label = steps ? place + " · " + steps + " jump" + (steps === 1 ? "" : "s") : place;
  return { id, label, here: !steps };
}

export function routeLink(state, kind) {
  const target = serviceDestination(state, kind);
  if (!target || target.here) return "";
  const label = kind === "fuel" ? "Fuel" : portNames[kind];
  return go(target.id, `${label} · ${target.label} ${icon("chevron-right", 15)}`, "secondary wide");
}

export function fuelPanel(state) {
  const p = state.player,
    cost = rescueCost(p),
    here = port(p.sector);
  const safe = Math.floor(p.fuel / fuelCost(p));
  const tug = cost !== null ? button("rescue", "Rescue · " + money(cost), "primary") : "";
  const fuel = here
    ? button(
        "refuel",
        p.fuel === 100 ? "Tank full" : "Refuel · " + money(resupplyCost(p)),
        "primary",
        p.fuel === 100 || p.credits < resupplyCost(p),
      )
    : "";
  return `<div class="row upgrade"><div><b>Fuel · ${p.fuel}/100</b><small>${safe} jumps left</small></div>${tug || fuel}</div>
    ${tug ? '<p class="muted">Emergency delivery covers one jump. If you run dry again, call another tug.</p>' : ""}
    <div class="row upgrade"><div>Hull · ${p.hull}%</div>${here ? button("repair", "Repair · " + money(repairCost(p)), "secondary", p.hull === 100 || p.credits < repairCost(p)) : ""}</div>
    ${!here ? '<p class="muted">No port here. Head for a port or a friendly citadel to resupply.</p>' + routeLink(state, "fuel") : ""}`;
}

export function seedButton(state) {
  return isBase(state.player.sector)
    ? button(
        "torpedo",
        "Buy Seed torpedo · " + money(torpedoPrice),
        "secondary wide",
        state.player.credits < torpedoPrice || !!state.hostile,
      )
    : '<p class="muted">Buy Seed torpedoes at a military base or Haven.</p>' + routeLink(state, "base");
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
        return `<div class="row upgrade"><div><b>${label}</b><small>${n} / ${cap} aboard</small></div>
        ${shop ? `<div class="purchases">${buy(1)}${cap > 3 ? buy(3) : ""}</div>` : money(price) + " each"}</div>`;
      })
      .join("")}
    <p class="row">Seed torpedoes <b>× ${p.torpedoes}</b>${shop ? "" : money(torpedoPrice) + " each"}</p>
    ${shop ? seedButton(state) : ""}
    <p class="muted">Carry fighters and mines to a friendly planet, then deploy them under Defenses. Bombs are expended on impact.</p>`;
}

export function surveyPanel(state) {
  const p = state.player;
  const installed = p.scanner;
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
    type === "hub" ? "Haven · All services" : sectors[p.sector].name + " · " + (portNames[type] || "No port");
  return `<div class="service-sign">${img(ship.asset)}<div><b>${ship.name}</b><small>${station}</small></div><strong>${money(p.credits)}</strong></div>`;
}
