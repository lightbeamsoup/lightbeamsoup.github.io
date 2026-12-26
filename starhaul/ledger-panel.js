import { goods, sectors } from "./game.js?v=12";
import { resultLabel, saleFigures, tradeLimit } from "./ledger.js?v=12";
import { receiptLimit } from "./traffic.js?v=12";
import { icon } from "./icons.js";
import { button, money } from "./ui.js";

export function profitLine(profit) {
  const tone = profit > 0 ? "gain" : profit < 0 ? "loss" : "";
  return `<span class="trade-result ${tone}">${resultLabel(profit)}</span>`;
}

export function salePreview(p, good, qty, total) {
  const { cost, profit } = saleFigures(p, good, qty, total);
  return `<div class="sale-preview" aria-live="polite">
    <span>${cost == null ? "Older cargo" : "Paid " + money(cost)}</span>${profitLine(profit)}
  </div>`;
}

export function tradeLink(p) {
  const last = p.trades?.find((t) => t.side === "sell");
  return button(
    "ledger",
    icon("scroll-text", 16) +
      "Trade history" +
      (last ? `<span>Last · ${profitLine(last.profit)}</span>` : "") +
      icon("chevron-right", 16),
    "secondary wide trade-link",
  );
}

function entry({ at, good, qty, sector, source, side, total, cost, profit }) {
  const time = new Date(at).toISOString();
  const sale = side === "sell";
  return `<li>
    <div><b>${sale ? "Sold" : "Bought"} ${qty} × ${goods[good]}</b>
      <small>${sectors[sector].name} #${sector} · ${source}</small>
      <time datetime="${time}">${time.slice(5, 10)} · ${time.slice(11, 16)} UTC</time>
    </div>
    <div>${sale ? profitLine(profit) : `<span>Paid ${money(total)}</span>`}
      ${sale ? `<small>Sale ${money(total)}</small><small>Cost ${cost == null ? "—" : money(cost)}</small>` : ""}
    </div>
  </li>`;
}

export function tradeHistory(state) {
  const rows = [...(state.player.trades ?? [])];
  // Only a pilot's own live reports include private receipts. Collecting
  // the resulting cash isn't a second sale.
  for (const [sector, site] of Object.entries(state.outposts ?? {})) {
    for (const r of site.receipts ?? []) {
      rows.push({ ...r, sector, side: "sell", source: "Post · " + r.buyer, total: r.price * r.qty });
    }
  }
  rows.sort((a, b) => b.at - a.at);
  const sales = rows.filter((t) => t.side === "sell");
  const known = sales.filter((t) => t.profit != null);
  const net = known.reduce((sum, t) => sum + t.profit, 0);
  return `<div class="trade-summary">
    <div>Realized P&amp;L ${known.length ? profitLine(net) : "<span>—</span>"}</div>
    <small>${known.length} of ${sales.length} recent sales with known cost</small>
  </div>
  <p class="muted">Last ${tradeLimit} ship trades and up to ${receiptLimit} sales per live trading post. Older cargo with unknown cost is excluded from P&amp;L.</p>
  ${state.hostile ? "" : button("trade", icon("arrow-left-right", 16) + "Back to trade", "secondary wide")}
  ${rows.length ? `<ol class="trade-history">${rows.map(entry).join("")}</ol>` : "<p>Buy or sell cargo to start your trade history.</p>"}
  <p class="muted">Profit is the sale price less what you paid for those units, oldest first. Mined and harvested goods cost 0 cr. Ship and colony expenses are excluded.</p>`;
}
