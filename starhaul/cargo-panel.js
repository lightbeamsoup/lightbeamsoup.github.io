import { capacity, cargoCount, goods, hasPort, sectors } from "./game.js?v=15";
import { cargoRows } from "./cargo.js?v=15";
import { button, go, money } from "./ui.js";
import { icon } from "./icons.js";
import { reportStamp } from "./services.js?v=15";

const cargoIcons = ["box", "package", "activity", "gem"];
export const pinLimit = 3;
const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const rate = (offer) => "+" + format.format(offer.perTurn) + " cr/turn";
export const loadList = (offer) => offer.items.map(({ good, qty }) => qty + " × " + goods[good]).join(" · ");

function averageLabel(row) {
  return row.known < row.qty ? "Cost unknown" : "Avg " + format.format(row.average) + " cr";
}

export function marketNames(p) {
  const rows = cargoRows(p);
  return goods.map((name, i) => {
    const row = rows.find((r) => r.good === i);
    const paid = row ? `<small>${averageLabel(row)}</small>` : "";
    return `<span class="market-good cargo-${i}">${icon(cargoIcons[i], 17)}<span>${name}${paid}</span></span>`;
  });
}

function manifest(p, rows, filter) {
  const used = cargoCount(p);
  const slots = capacity(p);
  const segments = rows
    .map(({ good, qty }) => `<span class="cargo-${good}" style="width:${(100 * qty) / slots}%"></span>`)
    .join("");
  const partial = rows.some((row) => row.known < row.qty);
  const total = rows.reduce((sum, row) => sum + (row.cost ?? 0), 0);
  const interactive = rows.length > 1;
  const lines = rows.map(({ good, qty, known, cost, average }) => {
    const avg = average === null ? "Unknown" : format.format(average) + " cr";
    const amount = cost === null ? `${known}/${qty} priced` : money(cost);
    const content = `<span>${icon(cargoIcons[good], 18)}<b>${qty} ×</b> ${goods[good]}</span>
      <span>${avg}</span><span>${amount}</span>`;
    return interactive
      ? `<button class="cargo-line cargo-${good}" data-do="focuscargo-${good}" aria-pressed="${filter === good}">${content}</button>`
      : `<div class="cargo-line cargo-${good}">${content}</div>`;
  });
  return `<div class="hold-meter">
      <div class="row"><b>${used} / ${slots} loaded</b><span>${slots - used} free</span></div>
      <div class="hold-bar" aria-hidden="true">${segments}</div>
    </div>
    ${
      used
        ? `<div class="cargo-line cargo-labels"><span>In hold</span><span>Avg paid</span><span>Total</span></div>
      ${lines.join("")}
      <div class="row cargo-cost">
        ${interactive ? (filter === null ? "Select a row to filter ports" : button("focuscargo-all", "Show all cargo", "link")) : ""}
        ${!partial ? "<span>Paid " + money(total) + "</span>" : ""}
      </div>
      ${partial ? '<p class="muted">Some older units have no recorded cost. Averages use priced units only. Sales that include unpriced units stay out of estimates.</p>' : ""}`
        : "<p>Your hold is empty. Buy cargo at a port, mine an asteroid belt or load provisions from a colony to compare buyers.</p>"
    }`;
}

function localSales(offer) {
  return `<section class="local-sales">
    <div class="row"><b>Here · 0 turns</b><span>+${money(offer.profit)} profit</span></div>
    ${offer.items
      .map(({ good, qty, profit }) =>
        button(
          "reviewcargo-" + good,
          `<span>Review ${qty} × ${goods[good]}</span><b>+${money(profit)}</b>${icon("chevron-right", 14)}`,
          "wide",
        ),
      )
      .join("")}
    </section>`;
}

function destination(state, offer, rank) {
  const { id, turns, profit, raider } = offer;
  const warn = turns > state.turns;
  const duration = turns + (turns === 1 ? " turn" : " turns");
  return go(
    id,
    `<span class="cargo-rank">${rank}</span>
    <span class="cargo-destination">
      <span><b>${sectors[id].name} #${id}</b><strong>${rate(offer)}</strong></span>
      <span>${loadList(offer)}</span>
      <span>+${money(profit)} profit · ${duration}${warn ? " · More turns needed" : ""}</span>
      ${reportStamp(state, id)}
      ${raider ? '<span class="danger">Raider reported on route</span>' : ""}
    </span>${icon("chevron-right", 16)}`,
    "cargo-option wide",
  );
}

export function cargoPanel(state, plan, filter, pins) {
  const p = state.player;
  const rows = cargoRows(p);
  const { here, routes } = plan;
  const showRoutes = rows.length > 0;
  const options = routes
    .slice(0, 5)
    .map((offer, i) => destination(state, offer, i + 1))
    .join("");
  const local = !state.hostile && here;
  return `${manifest(p, rows, filter)}
    ${local ? localSales(here) : ""}
    ${
      showRoutes
        ? `<div class="cargo-heading"><h3>${icon("route", 17)}Best ports</h3>
      <button data-do="cargopins" aria-pressed="${pins}">${icon("map-pin", 15)}Map pins ${pins ? "on" : "off"}</button></div>
      <small class="cargo-caption">${filter === null ? "All cargo" : goods[filter]} · Estimated profit per travel turn</small>
      ${options || '<p class="muted">No profitable route in your current reports. Visit more ports, scan nearby sectors or send a probe.</p>'}
      ${options ? '<p class="muted">Select a port to plot a course. Estimates use the most profitable quantities at last reported prices. Prices can change before arrival.</p>' : button("ship-sensors", "Open sensors", "secondary wide")}`
        : ""
    }
    ${hasPort(p.sector) && !state.hostile ? button("planner", icon("route", 16) + "Plan a purchase", "secondary wide") : ""}
    ${hasPort(p.sector) && !state.hostile ? button("trade", icon("arrow-left-right", 16) + "Trade at " + sectors[p.sector].name, "secondary wide") : ""}
    ${button("ledger", icon("scroll-text", 16) + "Trade history", "secondary wide")}`;
}

export function cargoSummary(p) {
  const rows = cargoRows(p);
  return `<button data-do="cargo" class="hold-link wide">
    <span>${icon("boxes", 17)} Cargo hold · ${cargoCount(p)} / ${capacity(p)}${icon("chevron-right", 15)}</span>
    ${rows
      .map(
        (row) =>
          `<span class="cargo-${row.good}">${icon(cargoIcons[row.good], 15)}${row.qty} × ${goods[row.good]}<small>${averageLabel(row)}</small></span>`,
      )
      .join("")}</button>`;
}

export function cargoEstimate(offer) {
  if (!offer) return "";
  return button(
    "cargo",
    `<span><b>Est. +${money(offer.profit)} profit</b>
    ${offer.turns ? rate(offer) : "Here · 0 turns"}</span>
    <small>${loadList(offer)}</small>`,
    "cargo-estimate wide",
  );
}
