import { profitLine } from "./ledger-panel.js?v=11";
import { isLive } from "./intel.js?v=10";
import { capacity, cargoCount, goods, sectors } from "./game.js?v=11";
import { buildPrices, maxAskingPrice, oreHours, siteLimits, siteType, storage } from "./outposts.js?v=11";
import { button, go, img, money } from "./ui.js";
import { buyerHours, receiptLimit, localBids } from "./traffic.js?v=11";

function priceEditor(site) {
  return `<details id="post-editor">
    <summary>Set prices <small>Credits per unit</small></summary>
    <form id="post-prices" data-revision="${site.revision}">
      <p>Set a price from 1 to 9,999 credits. Lower prices attract more passing crews. Set a price above their maximum to reserve goods for pilots.</p>
      ${goods
        .map(
          (name, i) => `<label><span>${name}
          <small>${site.bids[i] ? "NPCs pay up to " + money(site.bids[i]) : "No NPC demand here"}</small></span>
          <input type="number" name="price${i}" inputmode="numeric" value="${site.prices[i]}" min="1" max="${maxAskingPrice}" required>
        </label>`,
        )
        .join("")}
      <button type="submit" class="primary wide">Save prices</button>
    </form>
  </details>`;
}

export function outpostPrice(form, target) {
  return {
    type: "outpost",
    op: "prices",
    target,
    revision: Number(form.dataset.revision),
    prices: goods.map((_, i) => Number(form.elements.namedItem("price" + i).value)),
  };
}

function ledger(site, now) {
  const wait = Math.ceil((site.nextBuyerAt - now) / 60_000);
  const buyers = wait > 0 ? "NPC sales resume in " + wait + " min" : "Open for NPC trade";
  const rows = site.receipts.map(({ buyer, npc, good, price, qty, at, profit }) => {
    const time = new Date(at).toISOString();
    return `<div class="post-receipt">
      <span><b>${buyer}</b> · ${npc ? "NPC" : "Pilot"}<small>${qty} × ${goods[good]} at ${money(price)}</small></span>
      <span>Sale ${money(qty * price)}${profitLine(profit)}<time datetime="${time}">${time.slice(5, 10)} ${time.slice(11, 16)} UTC</time></span>
    </div>`;
  });
  return `<h3>Recent sales <small>${site.receipts.length} / ${receiptLimit}</small></h3>
    <small class="post-status">${buyers}</small>
    ${rows.join("") || '<p class="muted">Your latest sales to passing crews and pilots appear here.</p>'}`;
}

function listings(site, p, owner, here, free) {
  const used = site.stock.reduce((sum, n) => sum + n, 0);
  const space = storage.post - used;
  return (
    `<h3>Goods for sale <small>${used} / ${storage.post}</small></h3>` +
    goods
      .map((name, i) => {
        const qty = site.stock[i],
          price = site.prices[i];
        function transfer(op, verb, max) {
          const order = (n) =>
            button(
              `outpost-${op}-${i}-${n}`,
              verb + " " + n + (op === "buy" ? " · " + money(price * n) : ""),
              "secondary",
              n > max,
            );
          return order(1) + order(max > 1 ? Math.min(max, 5) : 5);
        }
        const actions = !here
          ? ""
          : owner
            ? transfer("list", "List", Math.min(space, p.cargo[i])) +
              transfer("take", "Take", Math.min(free, qty))
            : transfer("buy", "Buy", Math.min(qty, free, Math.floor(p.credits / price)));
        const reserved = site.bids && price > site.bids[i];
        return `<section class="post-item">
        <p class="row"><span><b>${name}</b><small>${qty} listed · ${p.cargo[i]} in hold</small></span>
        <span>${money(price)}${reserved ? "<small>Pilots only</small>" : ""}</span></p>
        ${actions ? `<div class="unit-actions">${actions}</div>` : ""}
      </section>`;
      })
      .join("")
  );
}

export function outpostPanel(state, id) {
  const p = state.player;
  if (id <= 7 || !(state.chart ?? p.mapped).includes(id))
    return "<p>Explore beyond the core to find an outpost site.</p>";
  const here = p.sector === id;
  const live = here || isLive(state.intel?.[id]);
  const site = state.outposts?.[id];
  const type = siteType(sectors[id]);
  const mine = type === "mine";
  const owner = site?.owner === state.name;
  const free = capacity(p) - cargoCount(p);
  const head = `<div class="row agent">${img(mine ? "drill" : "outpost")}
    <div><b>${mine ? "Asteroid mine" : "Trading post"}</b>
    <small>${sectors[id].name}${site ? " · Operated by " + site.owner : ""}</small></div></div>
    <div class="row balance">${money(p.credits)}<span>${free} cargo slots free</span></div>`;
  const travel = go(id, "Plot route to " + sectors[id].name, "secondary wide");
  const solo =
    !state.season && !mine
      ? '<p class="muted">Solo mode includes NPC sales. Log in to trade with other pilots.</p>'
      : "";
  if (!site) {
    const cost = buildPrices[type];
    const count = state.coverage
      ? Object.values(state.coverage.sites).filter((s) => s[type]).length
      : Object.values(state.outposts ?? {}).filter((s) => s.owner === state.name && s.type === type).length;
    const limit = siteLimits[type];
    const desc = mine
      ? `Start with 1 iron ore. The drill adds 1 every ${oreHours} hours, even offline. Return here to load up to ${storage.mine} ore.`
      : `Price up to ${storage.post} cargo units. Pilots and passing NPCs can buy while you’re offline. Return to withdraw goods or collect sale proceeds.`;
    const forecast =
      !mine && here
        ? "<h3>Local NPC budgets</h3>" +
          localBids(sectors, id)
            .map((bid, i) =>
              bid ? `<p class="row post-bid">${goods[i]}<small>Up to ${money(bid)} each</small></p>` : "",
            )
            .join("")
        : "";
    return (
      head +
      `<p>${desc}</p>${solo}${forecast}
      <p class="muted">One outpost per sector. You operate ${count} of ${limit} ${mine ? "asteroid mines" : "trading posts"}. No colony required.</p>
      ${here ? button("outpost-build", "Build " + (mine ? "mine" : "trading post") + " · " + money(cost), "primary wide", p.credits < cost || count >= limit) : travel}`
    );
  }
  if (mine) {
    const ore = site.stock[0];
    const load = Math.min(ore, free);
    const minutes = Math.max(1, Math.ceil((site.nextAt - state.serverTime) / 60000));
    return (
      head +
      `<div class="row basic">Stored iron ore<b>${ore} / ${storage.mine}</b></div>
      <p>Produces 1 iron ore every ${oreHours} hours. ${!live ? "Visit for current inventory." : site.nextAt ? "Next unit in " + minutes + " min." : "Storage is full."}</p>
      ${
        !owner
          ? '<p class="muted">Only the operator can load ore. You can still mine the belt.</p>'
          : here
            ? button(
                "outpost-take-0-" + load,
                load ? "Load " + load + " iron ore" : free ? "No ore ready" : "Cargo hold full",
                "primary wide",
                !load,
              )
            : ""
      }
      ${!here ? travel : ""}`
    );
  }
  return (
    head +
    (owner
      ? `<p>Passing NPCs buy on arrival, up to one order every ${buyerHours} hours. Pilots can buy any time.</p>${solo}
      ${
        here
          ? button("outpost-collect", "Collect " + money(site.cash), "primary wide", !site.cash)
          : live
            ? `<p>Sales balance · <b>${money(site.cash)}</b>. Visit to collect.</p>`
            : `<p>Visit to check and collect sale proceeds.</p>`
      }`
      : "<p>Buy cargo at the operator’s asking price. These prices are per unit.</p>") +
    (!here ? travel : "") +
    (owner && here ? priceEditor(site) : "") +
    listings(site, p, owner, here, free) +
    (owner && live ? ledger(site, state.serverTime) : "")
  );
}

export function outpostCommand(command, state, id) {
  const [, op, good, qty] = command.split("-");
  const action = { type: "outpost", target: id, op };
  const site = state.outposts?.[id];
  if (op !== "build") action.revision = site?.revision;
  if (good !== undefined) {
    action.good = Number(good);
    action.qty = Number(qty);
    if (op === "buy") action.price = site?.prices[action.good];
  }
  return action;
}
