import { conquestPanel, confirmConquest } from "./conquest-panel.js?v=15";
import { attackReport, bombPanel, confirmBomb, industrialStatus } from "./industry-panel.js?v=15";
import { buildCost, planetSector } from "./colonies.js?v=15";
import { ships, number } from "./game.js?v=15";
import { fighterCap } from "./escorts.js?v=10";
import {
  defenses,
  defensesAt,
  fighterSlots,
  equipment,
  unitCap,
  battery,
  raidForecast,
  raidTurns,
  shieldHours,
} from "./defenses.js?v=15";
import { icon } from "./icons.js";
import { button, go, img, money } from "./ui.js";

const unitNames = { fighters: "Fighters", mines: "Mines" };
const sprite = { fighters: "fighters", mines: "field" };

export function defenseLink(c, owner, ally) {
  const { fighters, mines } = defenses(c);
  return button(
    "defense",
    img("defense-badge") +
      `<span>${owner ? "Manage defenses" : ally ? "Reinforce ally" : "Defenses & conquest"}<small>Fighters ${fighters} · Mines ${mines} · Citadel ${c.citadel}</small></span>` +
      icon("chevron-right", 17),
    "defense-link wide",
  );
}

function loadout(c, p, editable, owner) {
  const d = defenses(c);
  const rows = Object.entries(equipment).map(([unit, spec]) => {
    const count = d[unit],
      aboard = p[unit] ?? 0,
      cap = unit === "fighters" ? fighterCap(p.ship) : unitCap,
      max = unit === "fighters" ? fighterSlots(c) : spec.slots + c.citadel;
    const effect = unit === "mines" ? "one fires per raid if needed" : "per 5 fighters, rounded up";
    const put = Math.min(max - count, aboard);
    const take = Math.min(count, cap - aboard);
    return `<section class="garrison">
      ${img(sprite[unit])}
      <div><div class="row"><b>${unitNames[unit]}</b><strong>${count} / ${max}</strong></div>
      <small>+${spec.strength} defense · ${effect}</small>
      <small>Aboard your ship · ${aboard} / ${cap}</small></div>
      ${
        editable
          ? `<div class="unit-actions transfer-units">
        ${button("deploy-" + unit, "Deploy 1", "secondary", count >= max || !aboard)}
        ${put > 1 ? button("deploy-" + unit + "-" + put, "Deploy " + put, "secondary") : ""}
        ${owner ? button("recall-" + unit, "Recall 1", "secondary", !count || aboard >= cap) : ""}
        ${owner && take > 1 ? button("recall-" + unit + "-" + take, "Recall " + take, "secondary") : ""}
      </div>`
          : ""
      }
    </section>`;
  });
  const cost = buildCost("citadel", c.citadel);
  const build = editable && cost;
  const affordable = build && cost.cargo.every((n, i) => n <= p.cargo[i]) && cost.credits <= p.credits;
  return (
    rows.join("") +
    `
    <section class="garrison">
    ${img("citadel")}
    <div><div class="row"><b>Citadel</b><strong>Lv ${c.citadel} / 3</strong></div>
    <small>+${battery} defense, +5 fighter slots and +1 mine slot per level. Level 3 unlocks a 5,200 cr treasury and a wormhole endpoint.</small></div>
    ${
      build
        ? `<div class="build-action"><small>Requires ${cost.cargo[2]} microchips and ${cost.cargo[3]} nova crystal</small>
      ${button("reinforce", (c.citadel ? "Upgrade" : "Build") + " · " + money(cost.credits), "secondary wide", !affordable)}</div>`
        : ""
    }
    </section>`
  );
}

function raidDetails(c, state, here) {
  const p = state.player,
    ship = ships[p.ship];
  const r = raidForecast(c, ship);
  const reason = c.siege
    ? "Raids paused during siege."
    : !here
      ? "Travel here to raid this colony."
      : defenses(c).protectedUntil > state.serverTime
        ? "Protected from raids."
        : c.cash < 2
          ? "No loot in this treasury."
          : state.turns < raidTurns
            ? "Not enough turns."
            : p.hull <= r.damage
              ? "Repair your ship before raiding."
              : "";
  return `<h3>Treasury raid</h3>
    <div class="row basic">${ship.name} · ${r.power} power<b>${r.blocked ? "Repelled" : money(r.loot) + " loot"}</b></div>
    <p>${r.damage} hull damage · ${raidTurns} turns${r.mineUsed ? " · 1 mine would fire" : ""}</p>
    ${button("review", reason || "Review raid", "secondary wide", !!reason)}`;
}

export function defensePanel(state, id) {
  const p = state.player,
    c = state.planets[id],
    owner = c.owner === state.name,
    ally = state.social.friends.includes(c.owner),
    here = p.sector === planetSector(id);
  const { protectedUntil } = defenses(c);
  const { fixed, total } = defensesAt(c);
  const observed = here ? state.serverTime : (state.intel?.[planetSector(id)]?.at ?? state.serverTime);
  const minutes = Math.ceil((protectedUntil - observed) / 60000);
  const blocks = ships.filter((ship) => raidForecast(c, ship).blocked);
  return `<button data-do="planet" class="defense-back">${icon("chevron-left", 16)}${c.name}</button>
    <div class="defense-stats">
      <div><small>Defense</small><b>${fixed}${total > fixed ? " + " + (total - fixed) : ""}</b></div>
      <div><small>Treasury</small><b>${money(c.cash)}</b></div>
      <div><small>${owner || ally ? "Credits" : "Your hull"}</small><b>${owner || ally ? money(p.credits) : p.hull + " / 100"}</b></div>
    </div>
    ${minutes > 0 ? `<p class="shield-status">${img("defense-badge")} Raid shield · ${Math.floor(minutes / 60)}h ${minutes % 60}m remaining</p>` : ""}
    ${industrialStatus(c, observed)}
    ${owner ? `<p>Your defenses fire automatically during raids. Recall fighters and unused mines to your ship.</p>` : ""}
    ${ally ? '<p class="ally-note">Allied planet · Deploy units from your ship to defend ' + c.owner + ". Only the owner may recall them.</p>" : ""}
    ${(owner || ally) && !here ? '<p class="muted">Travel here to change defenses.</p>' : ""}
    ${owner || ally ? "" : conquestPanel(c, state, here)}
    ${loadout(c, p, (owner || ally) && here, owner)}
    ${
      owner || ally
        ? `<div class="raid-preview"><b>Next raid · ${total} defense</b>
      <small>${blocks.length === ships.length ? "Stops every ship while mines last." : blocks.length ? "Stops " + blocks.map((s) => s.name).join(", ") + "." : "Reach 30 defense to stop a Kestrel."} Weaker defenses still reduce theft.</small>
      <small>Each raid activates a ${shieldHours}-hour shield. ${owner ? "Check Log for reports." : "The owner receives a private report."}</small>
      ${!c.siege ? "<small>To capture a planet, attackers must breach its defenses and return 24–48 hours later. Deploy one fighter or mine during a siege to end it.</small>" : ""}</div>`
        : raidDetails(c, state, here) + bombPanel(c, state, here)
    }`;
}

export function confirmRaid(state, id, quote) {
  const c = state.planets[id],
    p = state.player;
  if (quote.operation === "breach" || quote.operation === "conquer") return confirmConquest(state, id, quote);
  if (quote.bomb) return confirmBomb(state, id, quote);
  return `<div class="duel">${img(ships[p.ship].asset)}${icon("arrow-right")}${img("citadel")}</div>
    <p>Attack <b>${c.name}</b>, owned by ${c.owner}? Your callsign will appear in their defense log.</p>
    <div class="row basic">Your hull<b>${p.hull} → ${p.hull - quote.damage}</b></div>
    <div class="row basic">Turns<b>${state.turns} → ${state.turns - raidTurns}</b></div>
    <div class="row basic">Loot<b>${money(quote.loot)}</b></div>
    <p class="${quote.loot ? "muted" : "danger"}">${quote.loot ? "This raid adds 1 infamy and " + money(quote.bounty) + " to your bounty." : "You’ll take damage and leave empty-handed."} ${quote.mineUsed ? "One mine will detonate." : ""} The colony will be shielded for ${shieldHours} hours.</p>
    ${button("launch", "Launch raid · " + raidTurns + " turns", "primary wide")}
    ${button("defense", "Cancel", "secondary wide")}`;
}

export function defenseReports(state) {
  if (!state.reports?.length) return "";
  return `<h3>Colony reports · Private</h3>${state.reports
    .map((r) => {
      const key = r.planet ?? r.sector;
      const name = r.name || state.planets[key]?.name || "Sector " + number(r.sector);
      const approach = r.event === "breach" || r.event === "conquer";
      return `<div class="log-line defense-report">
        ${img("defense-badge")}<div><b>${name}</b> · ${r.support || attackReport(r)}
        ${r.support || r.event === "conquer" ? "" : `<small>${r.damage} hull damage dealt${r.mineUsed ? " · 1 mine used" : ""}</small>`}
        <small>${new Date(r.at).toLocaleString()}</small>
        ${
          !approach
            ? ""
            : state.player.sector === r.sector && state.planets[key]
              ? button("world-" + key, "View planet · #" + number(r.sector), "link")
              : go(r.sector, "Approach sector #" + number(r.sector), "link")
        }
        </div></div>`;
    })
    .join("")}`;
}
