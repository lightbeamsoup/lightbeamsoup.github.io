import { leadApproach } from "./bosses.js?v=15";
import { gateNetwork } from "./courses.js?v=15";
import { gateCost, gateTurns } from "./gates.js?v=15";
import { hasPort, sectors, ships } from "./game.js?v=15";
import { planetSector } from "./planets.js?v=7";
import { region } from "./regions.js";
import { button, go, img, money } from "./ui.js";
import { icon } from "./icons.js";

const pairs = (state) => state.player.wormholePairs ?? 0;
const arrow = () => icon("chevron-right", 16);
const vortex = '<span class="pair-vortex" aria-hidden="true"></span>';
const sectorName = (key) => sectors[planetSector(key)].name + " #" + planetSector(key);

function age(report, now) {
  const minutes = Math.max(0, Math.floor((now - report.at) / 60000));
  if (!minutes) return "just now";
  if (minutes < 60) return minutes + "m ago";
  if (minutes < 1440) return Math.floor(minutes / 60) + "h " + (minutes % 60) + "m ago";
  return Math.floor(minutes / 1440) + "d ago";
}

export function bossLink(state) {
  const count = state.bossReports?.length ?? 0;
  return button(
    "bosses",
    icon("crosshair", 17) + "Boss reports" + (count ? " · " + count : "") + arrow(),
    "secondary wide boss-link",
  );
}

export function sectorLead(state, id) {
  const r = state.bossReports?.find((report) => report.sector === id);
  if (!r || id === state.player.sector) return "";
  return button(
    "bosses",
    icon("crosshair", 17) +
      `<span>${r.name} · Boss lead<small>${age(r, state.serverTime)}${r.stale ? " · May have moved" : ""}</small></span>` +
      arrow(),
    "wide boss-link lead",
  );
}

function lead(state, report) {
  const p = state.player;
  const { sector, name, source, stale } = report;
  const edge = leadApproach(sectors, p.sector, state.chart, sector, state.gates, ships[p.ship].turns);
  const here = sector === p.sector;
  const local = here && state.hostile?.name === name;
  const destination = sector === edge || edge == null ? "Plot lead" : "Scout via #" + edge;
  const desc = state.chart.includes(sector) ? sectors[sector].name + " · " : "";
  const status = here
    ? local
      ? "In sector"
      : "No current contact"
    : stale
      ? "May have moved"
      : "Last sighting";
  return `<article class="boss-lead">
    <div class="row"><b>${name}</b><strong>#${sector}</strong></div>
    <small>${desc}${region(sector).name} · ${status}</small>
    <div class="row"><small>${source === "port" ? "Port" : "Raider"} · ${age(report, state.serverTime)}</small>
      ${here ? (local ? button("combat", "Encounter", "link") : "") : go(edge ?? sector, destination + arrow(), "link")}</div>
  </article>`;
}

export function bossPanel(state) {
  const reports = state.bossReports ?? [];
  return `<div class="pair-banner boss-banner">${img("raider")}<div><b>Hunt the five</b><small>Defeat a boss for a wormhole pair and a credit bounty.</small></div></div>
  <div class="row balance">Pairs held · ${pairs(state)}${button("colonies", "Planets" + arrow(), "open-hold")}</div>
  <p class="muted">${hasPort(state.player.sector) ? "This port broadcasts sightings from an hour ago." : "Visit a port for new sightings."} Defeat any raider to get current positions. Bosses move one jump every four hours.</p>
  ${reports.map((r) => lead(state, r)).join("") || "<p>No sightings on file. Defeated bosses return after six hours.</p>"}
  ${reports.length ? '<p class="muted">A lead plots a course without spending turns. For uncharted targets, scout from the suggested edge of your map.</p>' : ""}`;
}

export function orbitalLink(state, key) {
  const c = state.planets[key],
    id = planetSector(key);
  const owner = c.owner === state.name;
  const here = id === state.player.sector;
  const link = gateNetwork(state.gates)
    .get(id)
    ?.find((g) => g.from === key);
  if (link) {
    const direction = link.depart ? (link.arrive ? "Two-way" : "One-way departure") : "Arrival only";
    const controls = !link.depart
      ? ""
      : here
        ? button(
            "transit-" + key + "-" + link.to,
            "Transit · " + gateTurns + " turns",
            "secondary wide",
            state.turns < gateTurns || !!state.hostile,
          )
        : go(id, "Plot to departure", "secondary wide");
    return `<section class="orbit-link"><div class="pair-banner">${vortex}<div><b>${link.toName}</b><small>${sectorName(link.to)} · ${direction}</small></div></div>
      ${link.depart && !link.arrive ? "<small>You cannot return through the far endpoint.</small>" : ""}${controls}</section>`;
  }
  if (c.gate) return '<p class="muted">Wormhole installed · Access restricted to the owner and allies.</p>';
  if (!owner) return "";
  const ready = c.citadel === 3;
  const hint = !ready ? "Requires a level 3 citadel" : !here ? "Visit to install" : "Choose a second planet";
  const label = `${vortex}<span><b>Planetary wormhole</b><small>${hint} · ${pairs(state)} ${pairs(state) === 1 ? "pair" : "pairs"} held</small></span>`;
  return here
    ? button("gateBuild", label + arrow(), "pair-banner gate-choice wide")
    : `<div class="pair-banner">${label}</div>`;
}

export function installation(state, key, other) {
  const p = state.player,
    sites = state.gateSites ?? [];
  const anchor = sites.find((c) => c.key === key);
  const end = sites.find((c) => c.key === other);
  if (!anchor || anchor.linked || planetSector(key) !== p.sector)
    return (
      "<p>This endpoint is no longer available.</p>" + button("colonies", "Open Planets", "secondary wide")
    );
  const banner = `<div class="pair-banner">${vortex}<div><b>${anchor.name}</b>
    <small>${sectorName(key)} · Citadel ${anchor.citadel} / 3</small></div></div>
    <div class="row balance">${money(p.credits)}<span>Pairs held · ${pairs(state)}</span></div>`;
  const delivery = `The ${money(gateCost)} fee includes dispatching an automated drone to deliver the other half of the pair to ${end?.name ?? "the second planet"}.`;
  const ready = (c) => c.citadel === 3 && !c.linked && planetSector(c.key) !== p.sector;
  const reason =
    anchor.citadel < 3
      ? "Upgrade this citadel to level 3."
      : !pairs(state)
        ? "Capture a wormhole pair from a boss raider."
        : p.credits < gateCost
          ? "You need " + money(gateCost - p.credits) + " more."
          : "";
  if (other) {
    if (!end || !ready(end))
      return (
        "<p>Destination changed. Choose another planet.</p>" +
        button("gateBuild", "Choose planet", "secondary wide")
      );
    return (
      banner +
      `<h3>Connect to</h3><div class="pair-banner">${vortex}<div><b>${end.name}</b><small>${sectorName(other)} · Citadel 3 / 3</small></div></div>
    <p>This permanently uses one endpoint on each planet. You and your allies can cross for ${gateTurns} turns. If either planet falls, its new owner controls departures there.</p>
    <p class="muted">Installation uses one captured wormhole pair. ${delivery} ${reason}</p>
    ${button("installGate", "Connect · " + money(gateCost), "primary wide", !!reason || !!state.hostile)}
    ${button("gateBuild", "Cancel", "secondary wide")}`
    );
  }
  const options = sites.filter((c) => c.key !== key).sort((a, b) => Number(ready(b)) - Number(ready(a)));
  return (
    banner +
    `<p>Use one captured wormhole pair to link two of your level 3 citadels in different sectors. Each planet can hold one endpoint.</p>
    <p class="muted">${delivery}</p>
    ${reason ? '<p class="danger">' + reason + "</p>" : ""}
    ${!pairs(state) ? bossLink(state) : ""}
    <h3>Your other planets</h3>
    ${options.map((c) => button("linkPlanet-" + c.key, `<span>${c.name}<small>${sectorName(c.key)} · ${c.linked ? "Linked" : planetSector(c.key) === p.sector ? "Same sector" : "Citadel " + c.citadel + " / 3"}</small></span>` + arrow(), "row colony-row", !ready(c) || !!reason)).join("") || '<p class="muted">Found another planet in a different sector first.</p>'}
    ${button("planet", "Back to planet", "secondary wide")}`
  );
}
