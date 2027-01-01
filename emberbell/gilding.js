import {
  recipes,
  enchantments,
  gildingOptions,
  gildingPrices,
  materials,
  preview,
} from "./game.js?v=11";

// Preview this same piece with the new memory active. Use final rewards
// so a bonus already supplied by a companion never looks like extra loot.
export function gildingForecast(s, it, rid, hero, trip) {
  const slot = recipes[it.rid].slot;
  const heroes = s.heroes.map((h, i) => ({
    ...h,
    gear: {
      ...h.gear,
      [slot]: i === hero ? it.id : h.gear[slot] === it.id ? null : h.gear[slot],
    },
  }));
  const items = s.items.map((x) =>
    x.id === it.id
      ? { ...x, learned: [...(x.learned || []), rid], enchant: rid }
      : x,
  );
  const before = preview({ ...s, heroes }, trip);
  const after = preview({ ...s, heroes, items }, trip);
  const changes = [];
  const delta = (n) => (n > 0 ? "+" : "−") + Math.abs(n);
  for (const key of new Set([
    ...Object.keys(before.reward),
    ...Object.keys(after.reward),
  ])) {
    const n = (after.reward[key] || 0) - (before.reward[key] || 0);
    if (n) changes.push(delta(n) + " " + materials[key] + " on clear");
  }
  if (rid === 6 && !after.traits.Mark)
    changes.push("Needs Mark for extra loot");
  if (rid === 6 && after.traits.Mark && !changes.length)
    changes.push("First material bonus already covered");
  if (before.power !== after.power)
    changes.push(delta(after.power - before.power) + " power");
  for (const trait of Object.keys(after.traits)) {
    if (before.traits[trait] !== after.traits[trait])
      changes.push((after.traits[trait] ? "+" : "−") + trait);
  }
  return { before, after, changes };
}

export function createGilding({
  state,
  btn,
  icon,
  action,
  show,
  note,
  sprite,
  craft,
  title,
  coin,
  item,
  listed,
  detail,
  compareContext,
  comparisonOptions,
  wirePreview,
  partyFor,
}) {
  const name = (id) => enchantments[id].name;
  const options = (it) => gildingOptions(state(), it);
  function menu() {
    const s = state(),
      pieces = s.items.filter((it) => options(it).length && !listed(it));
    const available = (it) =>
      options(it).filter((x) => x.practiced && x.gold <= s.gold);
    pieces.sort((a, b) => available(b).length - available(a).length);
    show(
      "Gilding",
      () =>
        `<div class="gildIntro">${sprite(6)}<div><b>${name(6)} · ${coin(gildingPrices[1])}</b><small>Teach a Glasswing Brooch or its descendants the Magpie Pin’s gathering bonus.</small></div></div>` +
        note(
          "Craft the earlier pattern once to unlock its enchantment. Pay gold to teach it to a later piece in that line, even one made from scratch.",
        ) +
        note(
          "One active enchantment per item. Switching is free. Take listed pieces off the shelf first.",
        ) +
        (!s.mastery?.[6]
          ? btn("View Magpie Pin", () => craft(6), "soft")
          : "") +
        (pieces.length
          ? "<h4>Choose a piece</h4>" +
            pieces
              .map((it) => {
                const all = options(it),
                  ready = available(it).length;
                const hint = ready
                  ? ready + " affordable"
                  : all.some((x) => x.practiced)
                    ? "Need gold"
                    : "Craft an earlier form first";
                return btn(
                  sprite(it.rid) +
                    `<span><b>${title(it)} · #${it.id}</b><small>${all.map((o) => name(o.rid)).join(" · ")}</small><small>${s.closed ? "Closed until dawn" : hint}</small></span>` +
                    icon("ChevronRight", 17),
                  () => open(it, menu),
                  "tile",
                );
              })
              .join("")
          : note(
              "No pieces to gild yet. Start with a Glasswing Brooch or any Tier III or higher equipment with an unlearned enchantment.",
            ) + btn("View Glasswing Brooch", () => craft(14), "soft")),
    );
  }
  function open(it, back = () => detail(it)) {
    const s = state();
    const list = options(it).sort(
      (a, b) => Number(b.practiced) - Number(a.practiced) || a.gold - b.gold,
    );
    show(
      "Gild an item",
      () =>
        `<div class="intro">${sprite(it.rid)}<div><h3>${title(it)} · #${it.id}</h3><small>${it.enchant == null ? "Empty slot" : "Active · " + name(it.enchant)}</small></div></div>` +
        note(
          "Spend gold once to add a permanent option to this piece. Only one enchantment can be active at a time.",
        ) +
        list
          .map((o) => {
            const { rid, gold, practiced } = o;
            const text = !practiced
              ? "Craft " + recipes[rid].name + " first"
              : s.closed
                ? "Return at dawn"
                : s.gold < gold
                  ? "Short " + (gold - s.gold) + "g"
                  : "Review gilding";
            return `<article class="memory">${sprite(rid)}<div><b>${name(rid)}</b><small>From ${recipes[rid].name}</small></div>${coin(gold)}
          <small>${enchantments[rid].effect}</small>${btn(text, () => (practiced ? confirm(it, o, back) : craft(rid)), "small " + (practiced ? "" : "soft"), practiced && (s.closed || s.gold < gold), practiced ? "Review " + name(rid) : "View " + recipes[rid].name + " recipe")}</article>`;
          })
          .join(""),
      back,
    );
  }
  function forecast(it, rid, ctx) {
    const s = state(),
      draft = partyFor(ctx.hero);
    const trip =
      draft.route === ctx.route
        ? draft
        : { route: ctx.route, heroes: draft.heroes };
    const { before, after, changes } = gildingForecast(
      s,
      it,
      rid,
      ctx.hero,
      trip,
    );
    const party = trip.heroes.map((i) => s.heroes[i].name).join(" & ");
    return (
      comparisonOptions(ctx) +
      (after.error
        ? note(after.error)
        : `<div class="forecast"><small>If active · ${party} · ${before.chance}% → ${after.chance}%</small>
      <b>${changes.join(" · ") || "No change to power or loot on this trip."}</b></div>`)
    );
  }
  function confirm(it, option, back, ctx = compareContext(it)) {
    const { rid, gold } = option;
    show(
      "Confirm gilding",
      () =>
        `<div class="gildIntro">${sprite(rid)}<div><b>${name(rid)}</b><small>${enchantments[rid].effect}</small></div></div>` +
        note(
          "Teach " +
            title(it) +
            " (#" +
            it.id +
            ") this enchantment permanently. " +
            (it.enchant == null
              ? "The empty slot will activate it immediately."
              : name(it.enchant) +
                " will stay active. Switch for free in the item story."),
        ) +
        forecast(it, rid, ctx) +
        note(
          "No work or materials spent. Quality stays Q" +
            it.q +
            ". You’ll have " +
            (state().gold - gold) +
            " gold left.",
        ) +
        btn("Gild for " + coin(gold), () =>
          action({ type: "gild", id: it.id, rid }, () => detail(item(it.id))),
        ) +
        btn("Keep my gold", () => open(it, back), "soft"),
      () => open(it, back),
    );
    wirePreview((hero, route) =>
      confirm(it, option, back, compareContext(it, hero, route)),
    );
  }
  function offer(it) {
    const left = options(it);
    if (!left.length || !item(it.id) || listed(it)) return "";
    const next = left.find((o) => o.rid === 6);
    return btn(
      icon("WandSparkles", 20) +
        `<span><b>Gild this item</b><small>${next ? name(6) + " · " + next.gold + "g" : left.length + (left.length === 1 ? " earlier enchantment" : " earlier enchantments")}</small></span>` +
        icon("ChevronRight", 16),
      () => open(it),
      "gildOffer soft",
    );
  }
  return { menu, offer };
}
