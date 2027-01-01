import {
  recipes,
  materials as names,
  canBuy,
  shortages,
  prices,
  quote,
  routes,
  pinLimit,
} from "./game.js?v=11";

const count = (record) => Object.keys(record).length;
const statuses = {
  ready: ["CircleCheck", "Ready"],
  buy: ["ShoppingBasket", "Buy"],
  missing: ["Gem", "Missing"],
  locked: ["Lock", "Locked"],
  pinned: ["Star", "Pinned"],
};

// One recipe at a time. A future shopping trip, refund or projected loot
// does not count as stock. Careful and Refine matter inside the recipe.
export function availability(s, rid, opts = {}) {
  const r = recipes[rid],
    plan = quote(s, rid, opts);
  const { missing, buy, cost } = shortages(s, plan.cost);
  const gather = Object.keys(missing).filter((m) => !buy[m]);
  const short = Math.max(0, cost + plan.gold - s.gold);
  const make = (kind, label) => ({
    rid,
    from: opts.from,
    kind,
    label,
    missing,
    buy,
    cost,
    short,
    plan,
    gather,
  });
  if (r.unlock > s.cleared)
    return make("locked", "Clear " + routes[r.unlock - 1].name);
  if (s.closed) return make("locked", "Closed until dawn");
  if (s.work < plan.work)
    return make(
      "locked",
      s.work ? "Need " + plan.work + " work" : "Out of work",
    );
  if (gather.length)
    return make(
      "missing",
      "Need " +
        (gather.length === 1
          ? missing[gather[0]] + " " + names[gather[0]]
          : gather.length + " materials"),
    );
  if (short) return make("missing", "Short " + short + "g");
  if (cost) return make("buy", "Buy for " + cost + "g");
  if (plan.error) return make("locked", plan.error);
  return make("ready", "Ready");
}

// Any eligible parent gives the same material discount. Never claim a new
// piece can be made for the lower price or silently spend an heirloom.
export function bestOption(s, rid, opts = {}) {
  const fresh = availability(s, rid, opts),
    r = recipes[rid];
  if (
    opts.from ||
    fresh.kind === "ready" ||
    fresh.kind === "locked" ||
    !r.parents.length
  )
    return fresh;
  const source = s.items.find(
    (it) => r.parents.includes(it.rid) && !s.shelf.some((e) => e.id === it.id),
  );
  if (!source) return fresh;
  const reforge = availability(s, rid, { ...opts, from: source.id });
  return reforge.kind === "ready" ||
    (reforge.kind === "buy" &&
      (fresh.kind !== "buy" || reforge.cost < fresh.cost))
    ? reforge
    : fresh;
}

export function pinnedNeeds(s) {
  const totals = {};
  for (const { rid, from } of s.pins || []) {
    for (const [key, n] of Object.entries(quote(s, rid, { from }).cost))
      totals[key] = (totals[key] || 0) + n;
  }
  return { totals, ...shortages(s, totals) };
}

export function createStockroom({
  state,
  btn,
  icon,
  action,
  show,
  go,
  sprite,
  note,
  craft,
  materials,
  market,
  pickSource,
  viewRoute,
  coin,
  title,
  matSprite,
}) {
  const pinFor = (rid) => state().pins?.find((p) => p.rid === rid);
  const pinStar = () => icon("Star", 15);
  function badge(entry, pinned = false) {
    const { kind, label, from } = entry;
    const symbol = icon(statuses[kind][0], 14);
    return `<span class="stockBadge ${kind}">${pinned ? pinStar() : symbol}${from ? "Reforge · " : ""}${label}</span>`;
  }
  function stamp(rid, opts) {
    const e = opts
      ? availability(state(), rid, opts)
      : bestOption(state(), rid);
    return badge(e, !!pinFor(rid));
  }
  function overall() {
    const s = state();
    const byKind = { ready: [], buy: [], missing: [], pinned: [] };
    for (let rid = recipes.length - 1; rid >= 0; rid--) {
      const choice = bestOption(s, rid);
      byKind[choice.kind]?.push(choice);
    }
    byKind.pinned = (s.pins || []).map((p) => availability(s, p.rid, p));
    return byKind;
  }
  function board() {
    const s = state(),
      all = overall(),
      paused = s.closed || !s.work;
    return (
      `<div class="stockTabs${paused ? " paused" : ""}">` +
      (paused
        ? `<span>${icon("Moon", 16)}${s.closed ? "Shop closed" : "No work left"} · Plan for dawn</span>`
        : "") +
      Object.entries(all)
        .map(([kind, entries]) => {
          if (paused && kind !== "pinned") return "";
          const [glyph, name] = statuses[kind];
          return btn(
            `<span>${icon(glyph, 17)}${entries.length}</span>${name}`,
            () => open(kind),
            "stockTab " + kind,
            false,
            name + " · " + entries.length + " recipes",
          );
        })
        .join("") +
      "</div>"
    );
  }
  function openEntry(entry, exact) {
    if (!entry.from) return craft(entry.rid);
    if (!exact) return pickSource(entry.rid);
    craft(entry.rid, { from: entry.from });
  }
  function listEntry(e, exact) {
    const s = state(),
      r = recipes[e.rid],
      it = e.from && s.items.find((x) => x.id === e.from);
    const source =
      it && exact ? `<small>From ${title(it)} · #${it.id}</small>` : "";
    let detail = count(e.missing) ? materials(e.missing) : "Materials in stock";
    if (e.kind === "missing" && e.gather.length === 1)
      detail = e.cost
        ? "Also buy " + materials(e.buy) + " · " + e.cost + "g"
        : "";
    const label = `${sprite(e.rid)}<span><b>${r.name}</b>${source}${badge(e)}${detail ? "<small>" + detail + "</small>" : ""}</span>${icon("ChevronRight", 16)}`;
    const remove =
      exact && !s.closed
        ? btn(
            icon("X", 16),
            () => action({ type: "unpin", rid: e.rid }, () => open("pinned")),
            "circle",
            false,
            "Unpin " + r.name,
          )
        : "";
    return `<div class="stockEntry">${btn(label, () => openEntry(e, exact), "tile")}${remove}</div>`;
  }
  function sourceRow(mat, n) {
    const s = state(),
      stock = s.mats[mat] || 0;
    const need = n - stock;
    const ready = need <= 0;
    const text = `<span>${matSprite(mat)}<b>${names[mat]}</b></span><strong>${stock}/${n}</strong>`;
    if (ready)
      return `<div class="needLine stocked">${text}${icon("CircleCheck", 16)}</div>`;
    const store = canBuy(s, mat);
    const options = routes
      .map((r, i) => ({ i, n: r.reward[mat] }))
      .filter((r) => r.n);
    const best =
      options.filter((r) => r.i <= s.cleared).sort((a, b) => b.n - a.n)[0] ||
      options[0];
    const label = store
      ? `Market · ${prices[mat] * need}g`
      : best
        ? routes[best.i].name +
          (best.i > s.cleared ? " · Locked" : " · +" + best.n)
        : "Expedition";
    const line = `<span class="needLine">${text}${icon("ChevronRight", 16)}</span><small>${need} short · ${label}</small>`;
    return btn(
      line,
      () => (store ? market(() => open("pinned")) : viewRoute(best.i)),
      "needSource",
    );
  }
  function pinSummary() {
    const s = state(),
      { totals, missing, cost } = pinnedNeeds(s);
    return (
      `<h4>${count(missing) ? "Shopping & gathering" : "Materials in stock"}</h4><div class="needList">${Object.entries(
        totals,
      )
        .sort(([a], [b]) => !!missing[b] - !!missing[a])
        .map(([m, n]) => sourceRow(m, n))
        .join("")}</div>` +
      (cost
        ? note(
            "<b>Market total · " +
              cost +
              "g</b>" +
              (cost > s.gold ? " · Short " + (cost - s.gold) + "g" : ""),
          )
        : "") +
      note(
        "One of each pin. Stock is shared. Crafting the item removes its pin.",
      )
    );
  }
  function open(kind = "pinned") {
    const pinned = kind === "pinned",
      entries = overall()[kind];
    const heading = {
      pinned: "Pinned recipes",
      ready: "Ready to craft",
      buy: "Buy to craft",
      missing: "Missing supplies",
    }[kind];
    show(heading, () => {
      if (!entries.length)
        return (
          note(
            pinned
              ? "Open a recipe and tap Pin. Track up to " +
                  pinLimit +
                  " fresh crafts or reforges across days."
              : "No recipes match this group today.",
          ) + btn("Browse the forge", () => go(1))
        );
      const intro = pinned
        ? pinSummary()
        : note(
            "All unlocked tiers, one recipe at a time. Reforge prices require an existing item. Tap to review before spending.",
          );
      let tier = 0;
      return (
        intro +
        (pinned ? `<h4>Plans · ${entries.length} / ${pinLimit}</h4>` : "") +
        entries
          .map((e) => {
            const r = recipes[e.rid],
              head =
                tier !== r.tier && !pinned ? `<h4>Tier ${r.tier}</h4>` : "";
            tier = r.tier;
            return head + listEntry(e, pinned);
          })
          .join("")
      );
    });
  }
  function recipe(e, opts, resume) {
    const s = state(),
      { rid, from } = e;
    const pin = pinFor(rid),
      here = pin && pin.from === from;
    const conflict =
      from && s.pins?.some((x) => x.from === from && x.rid !== rid);
    const full = !pin && s.pins?.length >= pinLimit;
    const label = here ? "Unpin" : pin ? "Update pin" : "Pin";
    const toggle = () =>
      action(
        here ? { type: "unpin", rid } : { type: "pin", rid, from },
        resume(),
      );
    const control = s.closed
      ? ""
      : full || conflict
        ? btn("Manage pins", () => open(), "text")
        : btn(
            pinStar() + label,
            toggle,
            "soft stockPin" + (here ? " on" : ""),
            false,
            label + " " + recipes[rid].name,
          );
    const better =
      !from && e.kind !== "ready" && e.kind !== "locked"
        ? bestOption(s, rid, opts)
        : null;
    const why = s.closed
      ? ""
      : conflict
        ? "This piece is pinned for a different reforge."
        : full
          ? "Unpin a recipe to make room."
          : "";
    return (
      `<div class="stockLine">${badge(e)}${control}</div>` +
      (why ? note(why) : "") +
      (better?.from
        ? note(
            "<b>Reforge instead</b> · " +
              (better.cost
                ? "Buy supplies for " + better.cost + "g."
                : "You have all the materials."),
          )
        : "")
    );
  }
  function shortage(e, opts, resume) {
    if (!count(e.missing)) return "";
    const s = state(),
      { rid, from, buy, cost, plan, gather, short } = e;
    const purchase =
      !gather.length && cost && !s.closed && s.cleared >= recipes[rid].unlock;
    const noteGold = plan.gold ? " · " + plan.gold + "g for Refine" : "";
    const text =
      (gather.length
        ? "Gather " +
          materials(Object.fromEntries(gather.map((k) => [k, e.missing[k]])))
        : "") +
      (cost
        ? (gather.length ? "<br>" : "") +
          "Market · " +
          materials(buy) +
          " · " +
          cost +
          "g" +
          noteGold
        : "");
    const checkout = () =>
      action(
        { type: "supplies", rid, from, refine: opts.refine, cost },
        resume(),
      );
    return `<div class="shortage"><small>${text}</small>${purchase ? (short ? `<b>Need ${short} more gold</b>` : btn("Buy missing supplies " + coin(cost), checkout, "wide small")) : ""}</div>`;
  }
  function pinLink() {
    const s = state();
    if (!s.pins?.length) return "";
    const { missing } = pinnedNeeds(s);
    return btn(
      pinStar() +
        `<span><b>Pinned recipes · ${s.pins.length}</b><small>${count(missing) ? "Need " + materials(missing) : "All materials in stock"}</small></span>` +
        icon("ChevronRight", 15),
      () => open(),
      "pinLink soft",
    );
  }
  function routeHint(reward) {
    const needs = pinnedNeeds(state()).missing;
    const matches = Object.keys(reward).filter((m) => needs[m]);
    if (!matches.length) return "";
    return `<small class="routeNeeds">${pinStar()}${matches.map((m) => names[m]).join(" · ")}</small>`;
  }
  return { stamp, board, open, recipe, shortage, pinLink, routeHint };
}
