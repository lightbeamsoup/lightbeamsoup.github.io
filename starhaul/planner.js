import { capacity, cargoCount, goods, sectors } from "./game.js?v=12";
import { rate, loadList } from "./cargo-panel.js?v=14";
import { costs } from "./ledger.js?v=12";
import { reportStamp } from "./services.js?v=12";
import { icon } from "./icons.js";
import { button, go, money } from "./ui.js";

export function plannerLink(plans, reviewPort) {
  const selected = plans.find((route) => route.id === reviewPort);
  const route = selected ?? plans[0];
  const summary = route ? `<small>${loadList(route)} → ${sectors[route.id].name} #${route.id}</small>` : "";
  return button(
    "planner",
    icon("route", 19) +
      `<span><span><b>${selected ? "Planned route" : "Trade routes"}</b>
      ${route ? "<strong>" + rate(route) + "</strong>" : "Plan a purchase"}</span>${summary}</span>` +
      icon("chevron-right", 16),
    "planner-link wide",
  );
}

function purchaseRow(id, { good, qty, sellQty, cost, total }) {
  return button(
    "planbuy-" + id + "-" + good,
    `<span><b>Buy ${qty} × ${goods[good]}</b>
      <small>Pay ${money(cost)} · Sell ${sellQty} for ${money(total)}</small>
      ${sellQty > qty ? `<small>Sale includes ${sellQty - qty} already aboard</small>` : ""}
    </span>Review${icon("chevron-right", 14)}`,
    "review-buy wide",
  );
}

function planCard(state, plan, index, planned) {
  const { id, cost, profit, turns, items, raider } = plan;
  const duration = turns + (turns === 1 ? " turn" : " turns");
  return `<section class="purchase-plan">
    ${planned ? '<small class="plan-label">Planned destination</small>' : ""}
    <div class="plan-heading">
      <span><span class="cargo-rank">${index + 1}</span> Sell at ${sectors[id].name} #${id}</span>
      <strong>${rate(plan)}</strong>
    </div>
    <div class="plan-totals">${money(cost)} cost · <b>+${money(profit)} profit</b> · ${duration}</div>
    ${items.map((item) => purchaseRow(id, item)).join("")}
    <div class="plan-footer">${reportStamp(state, id)}${go(id, icon("route", 15) + "Plot route", "link")}</div>
    ${turns > state.turns ? '<small class="danger">More turns needed for this trip</small>' : ""}
    ${raider ? '<small class="danger">Raider reported on route</small>' : ""}
  </section>`;
}

function noPlans({ player, markets, hostile }, space) {
  if (hostile) return button("combat", "Resolve raider encounter", "primary wide");
  if (!space)
    return (
      "<p>Your hold is full. Sell cargo to make space for a new purchase.</p>" +
      button("cargo", "Compare buyers", "secondary wide")
    );
  const stock = markets[player.sector].filter((q) => q.buy != null && q.stock);
  if (!stock.length) return "<p>This port is sold out. Check again when supplies arrive.</p>";
  if (!stock.some((q) => q.buy <= player.credits)) return "<p>You need more credits to buy cargo here.</p>";
  return `<p>${
    Object.keys(markets).length < 2
      ? "No other port reports yet."
      : "No profitable purchase found on your charted routes."
  } Visit a port, scan nearby sectors or send a probe to get new prices.</p>
    ${button("ship-sensors", "Open sensors", "secondary wide")}`;
}

export function plannerPanel(state, plans, reviewPort) {
  const p = state.player;
  const space = capacity(p) - cargoCount(p);
  const unknown = state.markets[p.sector].some(
    (q, good) => q.buy != null && costs(p, good).some((price) => price == null),
  );
  return `<div class="row balance"><b>${money(p.credits)}</b><span>${space} slots free</span></div>
    <h3>Buy at ${sectors[p.sector].name} #${p.sector}</h3>
    ${unknown ? '<p class="muted">Goods with unpriced units aboard are excluded.</p>' : ""}
    ${
      plans.length
        ? `<p class="muted">Ranked by extra profit per one-way travel turn. Prices can change. Review each purchase separately.</p>
        ${plans
          .map((plan, index) =>
            index < 5 || plan.id === reviewPort ? planCard(state, plan, index, plan.id === reviewPort) : "",
          )
          .join("")}`
        : noPlans(state, space)
    }
    ${button("trade", "Back to market", "secondary wide")}`;
}

export function maxSaleButton(sale, player, good) {
  if (!sale) {
    const reason = costs(player, good).some((price) => price == null) ? "Cost unknown" : "No profitable sale";
    return button("maxprofit", "Max profit · " + reason, "max-sale wide", true);
  }
  return button(
    "maxprofit",
    `<b>Max profit</b> Sell ${sale.qty} of ${player.cargo[good]} <strong>+${money(sale.profit)}</strong>`,
    "max-sale wide",
  );
}
