import { region, wormhole } from "./regions.js";
import { exportsAt } from "./commerce.js";
import { observationLabel } from "./intel.js?v=9";
import { fighterCap, escortPreview } from "./escorts.js";
import { reclaimCost } from "./recovery-yard.js";
import { wormholeIcon } from "./chart.js?v=9";
import { fuelCost, goods, sectors, ships, lastStandTurns } from "./game.js?v=9";
import { button, go, img, money } from "./ui.js";
import { icon } from "./icons.js";

const levels = { safe: "Protected", frontier: "Moderate risk", calm: "Low risk", hot: "High risk" };
export function regionLine(id) {
  const { name, danger } = region(id);
  return `<div class="region-line ${danger}">${name} · ${levels[danger]}${danger === "hot" ? " · +250 cr bounty" : ""}</div>`;
}
export function gatePanel(state, id) {
  const exit = wormhole(id);
  if (!exit) return "";
  const p = state.player;
  const label = state.chart.includes(exit) ? sectors[exit].name : "sector";
  const turns = ships[p.ship].turns + 1;
  const action =
    id === p.sector
      ? button(
          "wormhole-" + exit,
          `Cross · ${fuelCost(p)} fuel · ${turns} turns`,
          "secondary wide",
          p.fuel < fuelCost(p) || state.turns < turns,
        )
      : "";
  return `<section class="gate-card"><b>${wormholeIcon()} Wormhole to ${label} #${exit}</b>${action}</section>`;
}
export function gates(state) {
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
export function exportLine(id) {
  const names = exportsAt(sectors[id]).map((i) => goods[i]);
  return names.length ? `<p class="cargo-list">Exports · ${names.join(" · ")}</p>` : "";
}

// Charted producers may be located before any price is known. Stock, offers
// and prices come exclusively from the latest observation.
export function sources(state, good) {
  const p = state.player,
    known = new Set(state.chart);
  const distances = new Map([[p.sector, 0]]),
    rows = [];
  for (const [id, distance] of distances) {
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
    for (const n of [...sectors[id].links, wormhole(id)])
      if (known.has(n) && !distances.has(n)) distances.set(n, distance + 1);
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
  const cap = fighterCap(p.ship);
  const wing = escortPreview({ ...p, escort: true }, 100);
  return `<section class="flight-wing">
   <div class="row"><div>${img("fighters")}<b>Escort · ${p.escort ? "On" : "Off"}</b></div>
   ${button(p.escort ? "escort-off" : "escort-on", p.escort ? "Stand down" : "Use fighters", "secondary", !p.escort && !p.fighters)}</div>
   <small>${p.fighters ?? 0} / ${cap} aboard · ${wing.launched} can launch · ${p.wear ?? 0}/50 wear</small>
   ${atYard && p.reserveFighters ? button("reload", "Load reserves · " + p.reserveFighters + " stored", "secondary wide", p.fighters >= cap) : ""}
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
    fee = reclaimCost(s);
  return `<div class="duel">${img(s.asset)}${img("raider")}</div>
 <h3 class="danger">50% chance of losing your ship</h3>
 <p>Spend ${lastStandTurns} turns. A win leaves you with 1 hull and earns ${money(state.hostile.bounty)}. Defeat destroys your ${s.name} and all freight. Colonists evacuate safely. You keep your credits, surviving equipment and colonies.</p>
 <p>After defeat you restart at Haven in a free Kestrel. ${fee ? "Reclaim your " + s.name + " at any shipyard for " + money(fee) + "." : ""}</p>
 ${button("combat", "Back to safer options", "secondary wide")}
 ${button("riskShip", "Risk my " + s.name + " · " + lastStandTurns + " turns", "wide danger", state.turns < lastStandTurns)}`;
}
