import { isLive } from "./intel.js?v=9";
import { capacity, cargoCount, goods, sectors } from "./game.js?v=9";
import { buildPrices, oreHours, siteLimits, siteType, storage } from "./outposts.js?v=9";
import { button, go, img, money } from "./ui.js";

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
        return `<section>
        <p class="row"><b>${name}</b><small>${qty} listed · ${p.cargo[i]} in hold</small><span>${money(price)}</span></p>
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
      ? '<p class="muted">Solo posts store cargo. Log in to trade with other pilots.</p>'
      : "";
  if (!site) {
    const cost = buildPrices[type];
    const count = state.coverage
      ? Object.values(state.coverage.sites).filter((s) => s[type]).length
      : Object.values(state.outposts ?? {}).filter((s) => s.owner === state.name && s.type === type).length;
    const limit = siteLimits[type];
    const desc = mine
      ? `Start with 1 iron ore. The drill adds 1 every ${oreHours} hours, even offline. Return here to load up to ${storage.mine} ore.`
      : `List up to ${storage.post} cargo units at fixed prices. Other pilots can buy while you’re offline. Return to withdraw goods or collect sale proceeds.`;
    return (
      head +
      `<p>${desc}</p>${solo}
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
      ? `<p>List cargo from your hold for other pilots or take unsold goods back.</p>${solo}
      ${
        here
          ? button("outpost-collect", "Collect " + money(site.cash), "primary wide", !site.cash)
          : live
            ? `<p>Sales balance · <b>${money(site.cash)}</b>. Visit to collect.</p>`
            : `<p>Visit to check and collect sale proceeds.</p>`
      }`
      : "<p>Buy directly from the operator at fixed prices. The local port trades separately.</p>") +
    (!here ? travel : "") +
    listings(site, p, owner, here, free)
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
