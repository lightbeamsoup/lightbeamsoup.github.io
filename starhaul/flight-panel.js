import { region, wormhole } from "./regions.js";
import { exportsAt } from "./commerce.js?v=10";
import { observationLabel } from "./intel.js?v=10";
import { fighterCap, fighterRating } from "./escorts.js?v=10";
import { reclaimCost } from "./recovery-yard.js?v=11";
import { wormholeIcon, planetGateIcon } from "./chart.js?v=15";
import { destinations } from "./services.js?v=15";
import { gateNetwork } from "./courses.js?v=15";
import { gateTurns } from "./gates.js?v=15";
import { hasPort, goods, sectors, ships, lastStandTurns } from "./game.js?v=15";
import { button, go, img, money } from "./ui.js";
import { icon } from "./icons.js";

const levels = { safe: "Protected", frontier: "Moderate risk", calm: "Low risk", hot: "High risk" };
export function regionLine(id) {
  const { name, danger } = region(id);
  return `<div class="region-line ${danger}">${name} · ${levels[danger]}${danger === "hot" ? " · +250 cr bounty" : ""}</div>`;
}
function naturalGate(state, id) {
  const exit = wormhole(id);
  if (!exit) return "";
  const p = state.player;
  const label = state.chart.includes(exit) ? sectors[exit].name : "sector";
  const turns = ships[p.ship].turns + 1;
  const action =
    id === p.sector
      ? button("wormhole-" + exit, `Cross · ${turns} turns`, "secondary wide", state.turns < turns)
      : "";
  return `<section class="gate-card"><b>${wormholeIcon()} Wormhole to ${label} #${exit}</b>${action}</section>`;
}
export function gatePanel(state, id) {
  const links = gateNetwork(state.gates).get(id) ?? [];
  const panels = links.map(({ from, to, fromName, toName, target, depart, arrive }) => {
    const title =
      (fromName ?? "Planet") + (depart ? (arrive ? " ↔ " : " → ") : " ← ") + (toName ?? sectors[target].name);
    const direction = depart ? (arrive ? "Two-way" : "One-way departure") : "Arrival only";
    const action =
      depart && id === state.player.sector
        ? button(
            "transit-" + from + "-" + to,
            "Transit · " + gateTurns + " turns",
            "secondary wide",
            !!state.hostile || state.turns < gateTurns,
          )
        : "";
    return `<section class="gate-card planet-gate">
      <b>${planetGateIcon()} ${title}</b>
      <small>${direction} · ${sectors[target].name} #${target}</small>
      ${action}</section>`;
  });
  return naturalGate(state, id) + panels.join("");
}

function naturalGates(state) {
  const entries = state.chart.filter((id) => wormhole(id));
  if (!entries.length) return "";
  return `<details class="gate-list"><summary>${wormholeIcon()} Wormhole entrances · ${entries.length}</summary>${entries
    .map((id) => {
      const exit = wormhole(id);
      return go(
        id,
        `<span>${sectors[id].name} #${id}<small>To ${state.chart.includes(exit) ? sectors[exit].name : "uncharted sector"} #${exit}</small></span>${icon("chevron-right", 15)}`,
        "row colony-row",
      );
    })
    .join("")}</details>`;
}
export function gates(state) {
  const rows = [];
  for (const [id, links] of gateNetwork(state.gates)) {
    for (const { depart, arrive, target, fromName, toName } of links) {
      if (!depart) continue;
      rows.push(
        go(
          id,
          `<span>${fromName ?? sectors[id].name} #${id}
          <small>To ${toName ?? sectors[target].name} #${target} · ${gateTurns} turns${arrive ? "" : " · One way"}</small>
        </span>${icon("chevron-right", 15)}`,
          "row colony-row",
        ),
      );
    }
  }
  const list = rows.length
    ? `<details class="gate-list planet-gate"><summary>${planetGateIcon()} Planetary entrances · ${rows.length}</summary>${rows.join("")}</details>`
    : "";
  return list + naturalGates(state);
}

export function exportLine(id) {
  const names = exportsAt(sectors[id]).map((i) => goods[i]);
  return names.length ? `<p class="cargo-list">Exports · ${names.join(" · ")}</p>` : "";
}

// Charted producers may be located before any price is known. Stock, offers
// and prices come exclusively from the latest observation.
export function sources(state, good) {
  const p = state.player;
  const rows = [];
  for (const [id, distance] of destinations(state)) {
    const item = state.markets[id]?.[good];
    const post = state.outposts?.[id];
    const listed = post?.type === "post" && post.stock[good] > 0;
    const producer = exportsAt(sectors[id]).includes(good);
    if ((id !== p.sector && producer) || listed) {
      const place = listed ? post.name : sectors[id].name;
      const avail = listed ? post.stock[good] : item?.stock;
      const price = listed ? post.prices[good] : item?.buy;
      const priceText =
        avail === undefined ? "Stock unknown" : avail ? `${avail} × ${money(price)}` : "Last seen sold out";
      rows.push({
        empty: avail === 0,
        row: go(
          id,
          `<span><b>${place}</b> · ${distance ? distance + " jump" + (distance === 1 ? "" : "s") : "Here"}<small>${priceText}</small><small>${observationLabel(state.intel[id], state.serverTime)}</small></span>${icon("chevron-right", 15)}`,
          "row colony-row",
        ),
      });
      if (rows.filter((r) => !r.empty).length >= 3) break;
    }
  }
  return `<h3>Sources · ${goods[good]}</h3>${
    rows
      .sort((a, b) => a.empty - b.empty)
      .slice(0, 3)
      .map((r) => r.row)
      .join("") || '<p class="muted">Explore or scan to find a supplier.</p>'
  }${good === 0 || good === 3 ? '<p class="muted">You can also mine this cargo in asteroid belts.</p>' : ""}`;
}

export function escortPanel(p, atYard = false) {
  const cap = fighterCap(p.ship),
    loaded = p.fighters ?? 0;
  const auto = p.escort && !p.wing;
  const order = p.escort ? (p.wing ? "Limit " + p.wing : "Auto") : "Off";
  return `<section class="flight-wing">
   <div class="row"><div>${img("fighters")}<b>Escort · ${order}</b></div>
   ${button(p.escort ? "escort-off" : "escort-on", p.escort ? "Stand down" : "Use fighters", "secondary", !p.escort && !loaded)}</div>
   <small>${loaded} / ${cap} aboard · ${fighterRating(p)}% fighter rating</small>
   ${
     loaded
       ? `<div class="wing-controls">
    <label for="wing-limit">Launch limit</label>
    <input type="number" inputmode="numeric" id="wing-limit" min="1" max="${loaded}" value="${Math.min(loaded, p.wing || loaded)}">
    ${button("wing-set", "Set", "secondary")}
    ${button("wing-0", "Auto", "secondary", auto)}
   </div>`
       : "<small>Bay empty. Load fighters at a military base, a star dock or your colony.</small>"
   }
   ${atYard && p.reserveFighters ? button("reload", "Load reserves · " + p.reserveFighters + " stored", "secondary wide", loaded >= cap) : ""}
 </section>`;
}

export function combatPanel(state) {
  const foe = state.hostile,
    p = state.player;
  if (!foe) return "<p>Sector clear.</p>";
  const e = foe.escort,
    left = p.hull - foe.damage;
  const safe = left > 0;
  const hull = safe ? left + "%" : "Lethal";
  const warning = e.through
    ? `${e.through === 1 ? "1 fighter gets" : e.through + " fighters get"} through. Your hull guns return fire.`
    : "All incoming fighters intercepted.";
  return `<section class="battle">
    ${foe.boss ? '<div class="boss-prize"><b>Boss raider</b> · Victory captures 1 wormhole pair</div>' : ""}
    <div class="duel">
      <div>${img(ships[p.ship].asset)}<b>${ships[p.ship].name}</b><small>${e.launched} launching</small></div>
      <span>VS</span>
      <div>${img("raider")}<b>${foe.name}</b><small>${e.enemy} fighters</small></div>
    </div>
    <div class="battle-outcome">
      <div><small>Interceptions</small><b>${e.intercepted} / ${e.enemy}</b></div>
      <div><small>Fighters lost</small><b>${e.lost}</b></div>
      <div><small>Hull after</small><b class="${safe ? "" : "danger"}">${hull}</b></div>
    </div>
    <p>${warning} ${foe.damage ? "Hull " + p.hull + "% → " + hull + " (−" + foe.damage + ")." : "Hull unharmed."}</p>
    ${escortPanel(p)}
    ${
      safe
        ? button("fight", "Fight · +" + money(foe.bounty) + " · +2 standing", "primary wide")
        : button("ship", hasPort(p.sector) ? "Repair at port" : "Check ship & repairs", "primary wide")
    }
    ${button("evade", "Evade · " + (state.turns > 0 ? "1 turn" : money(Math.min(120, p.credits)) + " of decoys"), "secondary wide")}
    ${safe ? "" : button("risk", "Review last stand · 50% ship loss", "wide danger", state.turns < lastStandTurns)}
    <small>Victory updates boss reports and clears this sector for 30 minutes. Evade to pass alone and keep your fighters, or jump away.</small>
  </section>`;
}
export function shipButton(state, i, docked) {
  const p = state.player,
    s = ships[i];
  if (p.wrecks?.includes(i))
    return button(
      "reclaim-" + i,
      "Reclaim · " + money(reclaimCost(s)),
      "secondary",
      !docked || p.credits < reclaimCost(s) || !!state.hostile,
    );
  const owned = p.hangar.includes(i);
  return button(
    "switch-" + i,
    p.ship === i
      ? "Flying"
      : owned
        ? "Select"
        : s.rank
          ? state.available[i]
            ? "Claim"
            : s.rank
          : (docked ? "Buy · " : "") + money(s.cost),
    "secondary",
    !docked || i === p.ship || !state.available[i] || !!state.hostile || (!owned && s.cost > p.credits),
  );
}
export function riskPanel(state) {
  const p = state.player;
  const s = ships[p.ship],
    fee = reclaimCost(s),
    lost = state.hostile.escort.lost;
  return `<div class="duel">${img(s.asset)}${img("raider")}</div>
 <h3 class="danger">50% chance of losing your ship</h3>
 <p>Spend ${lastStandTurns} turns. ${lost ? "You lose " + lost + (lost === 1 ? " fighter" : " fighters") + " either way. " : ""}A win leaves you with 1 hull and earns ${money(state.hostile.bounty)}${state.hostile.boss ? " and 1 wormhole pair" : ""}. Defeat destroys your ${s.name} and all freight. Colonists evacuate safely. You keep your credits, surviving equipment and colonies.</p>
 <p>After defeat you restart at Haven in a free Kestrel. ${fee ? "Reclaim your " + s.name + " at either star dock for " + money(fee) + "." : ""}</p>
 ${button("combat", "Back to safer options", "secondary wide")}
 ${button("riskShip", "Risk my " + s.name + " · " + lastStandTurns + " turns", "wide danger", state.turns < lastStandTurns)}`;
}
