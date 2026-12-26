import { profitLine } from "./ledger-panel.js?v=12";
import { saleFigures } from "./ledger.js?v=12";
import { isLive } from "./intel.js?v=10";
import { icon } from "./icons.js";
import { button, img, money } from "./ui.js";

export function trafficPanel(state, id) {
  const contacts = state.traffic?.[id];
  if (!contacts?.length) return "";
  const p = state.player;
  const live = p.sector === id || isLive(state.intel?.[id]);
  const rows = contacts.map((ship) => {
    const { good, item, qty, pay } = ship.offer;
    const next = ship.destination === null ? "Uncharted" : "Sector " + ship.destination;
    const minutes = Math.ceil((ship.departAt - state.serverTime) / 60_000);
    const departure = live && minutes > 0 ? " · " + minutes + " min" : "";
    const local = p.sector === id && !state.hostile;
    const ready = local && !ship.claimed && p.cargo[good] >= qty;
    const action = ready ? "Sell" : local ? "Bring" : "Wants";
    const order = ship.claimed
      ? ship.filledAtPost
        ? "Bought at trading post"
        : "Order filled"
      : action + " " + qty + " × " + item + " · <strong>" + money(pay) + "</strong>";
    const detail =
      img(ship.asset) +
      `<span><b>${ship.name}</b> · ${ship.role}
        <small>${order}</small>${ready ? `<small>${profitLine(saleFigures(p, good, qty, pay).profit)}</small>` : ""}<small>${live ? "Next stop" : "Reported course"} · ${next}${departure}</small></span>`;
    if (ready)
      return button("contact-" + ship.id, detail + icon("arrow-left-right", 16), "job wide secondary");
    if (local && !ship.claimed) return button("source-" + good, detail + icon("route", 16), "job wide");
    return `<div class="job wide row">${detail}</div>`;
  });
  return `<section class="routes"><h3>${icon("satellite-dish", 17)}${live ? "Civilian ships" : "Civilian sightings"}<small>${contacts.length}</small></h3>${rows.join("")}</section>`;
}
