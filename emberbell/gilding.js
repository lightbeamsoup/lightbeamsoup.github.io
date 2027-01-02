import {
  recipes,
  routes,
  enchantments,
  imprintView,
  gildCost,
  transferCost,
  transferPreview,
  materials,
  preview,
} from "./game.js?v=12";
import { inspectTrip } from "./synergies.js?v=12";

const name = (rid) => rid == null ? "Empty" : enchantments[rid].name;
const tier = (rid) => ["", "I", "II", "III", "IV", "V"][recipes[rid].tier];
const isGold = (it, rid) => it.gilded?.includes(rid);
const label = (it, rid) => (isGold(it, rid) ? "✦ " : "") + name(rid);

function difference(before, after) {
  const changes = [];
  const delta = (n) => (n > 0 ? "+" : "−") + Math.abs(n);
  for (const key of new Set([
    ...Object.keys(before.reward),
    ...Object.keys(after.reward),
  ])) {
    const n = (after.reward[key] || 0) - (before.reward[key] || 0);
    if (n) changes.push(delta(n) + " " + materials[key] + " on clear");
  }
  if (before.power !== after.power)
    changes.push(delta(after.power - before.power) + " power");
  for (const trait of Object.keys(after.traits)) {
    if (before.traits[trait] !== after.traits[trait])
      changes.push((after.traits[trait] ? "+" : "−") + trait);
  }
  return changes;
}

// Hold the wearer, other gear and route constant. Compare final rewards so
// bonuses capped by another item or a companion show their actual net effect.
export function gildingForecast(s, it, rid, hero, trip, gilded = isGold(it, rid)) {
  const slot = recipes[it.rid].slot;
  const heroes = s.heroes.map((h, i) => ({
    ...h,
    gear: {
      ...h.gear,
      [slot]: i === hero ? it.id : h.gear[slot] === it.id ? null : h.gear[slot],
    },
  }));
  const withPiece = (piece) => ({
    ...s, heroes, items: s.items.map((x) => x.id === it.id ? piece : x),
  });
  const before = preview(withPiece(it), trip);
  const { preview: after, links } = inspectTrip(withPiece({
    ...it,
    learned: [...new Set([...(it.learned || []), rid])],
    enchant: rid,
    gilded: [...(it.gilded || []).filter((x) => x !== rid), ...(gilded ? [rid] : [])],
  }), trip);
  const changes = difference(before, after);
  if (rid === 6 && !after.traits.Mark)
    changes.push("Needs Mark for extra loot");
  else if (rid === 6 && !changes.length && !gilded)
    changes.push("First material bonus already covered");
  const hint = links.find((x) => x.title === name(rid) && (!x.active || x.redundant));
  return { before, after, changes, hint: hint?.detail };
}

export function createGilding({
  state, btn, icon, action, show, note, sprite, craft, title, coin, item, listed,
  detail, compareContext, comparisonOptions, wirePreview, partyFor, esc,
}) {
  const chevron = icon("ChevronRight", 17);
  const locked = (it) => state().closed || !!listed(it);
  const transferReady = () => state().cleared >= 17;
  const piece = (it) => title(it) + " · #" + it.id;
  const location = (it) => listed(it)
    ? "On shelf"
    : state().heroes.find((h) => h.gear[recipes[it.rid].slot] === it.id)?.name || "In stock";
  const count = (it, suffix = " imprints") => it.learned.length + "/5" + suffix + (it.learned.length >= 5 ? " · Full" : "");
  const progress = (n) => `<span class="imTrack" aria-hidden="true">${Array.from(
    { length: 5 }, (_, i) => `<i class="${i < n ? "won" : ""}"></i>`,
  ).join("")}</span>`;
  const learning = (it) => it.waiting != null
    ? `<small class="imNotice">${name(it.waiting)} waiting for a slot</small>`
    : it.focus != null
      ? `<small>Learning ${name(it.focus)} · ${it.progress[it.focus]}/5 clears</small>`
      : "";
  const active = (it) => it.enchant == null
    ? (it.learned.length ? "Choose an imprint" : "None active")
    : label(it, it.enchant) + " active";
  const badge = (text, cls = "") => `<span class="imBadge ${cls}">${text}</span>`;

  function menu() {
    const pieces = state().items
      .filter((it) => recipes[it.rid].slot !== "supply")
      .map((it) => imprintView(it));
    const priority = (it) => listed(it) ? 0 : it.waiting != null ? 4
      : it.learned.length && it.enchant == null ? 3 : it.freeGild.length ? 2
      : it.learned.length ? 1 : 0;
    pieces.sort((a, b) => priority(b) - priority(a));
    show("Imprints", () =>
      `<div class="imHero imAbbey"><h4>${icon("WandSparkles", 15)} At the forge</h4>
        <h3>Five clears, one imprint</h3>
        <small>Equip a piece and win five trips to learn a bonus. Reforging keeps every clear.</small></div>` +
      note("Keep five imprints. Switch the active one for free or gild a favorite to improve it permanently.") +
      (pieces.some((it) => it.freeGild.length)
        ? `<div class="imGold">✦ Each enchantment you already owned comes with a free gild.</div>` : "") +
      (transferReady()
        ? note(`Open a learned imprint to move or exchange it for ${transferCost}g.`)
        : note("Clear Mirror Abbey to transfer imprints between pieces.")) +
      (pieces.length
        ? `<div class="row"><h4>Choose equipment</h4>${coin(state().gold)}</div>` +
          `<div class="imList">${pieces.map((it) => btn(
            sprite(it.rid) + `<span><b>${piece(it)}</b>
              <small>${location(it)} · ${count(it)}${it.freeGild.length ? " · Free gild" : ""}</small>
              ${it.learned.length ? `<small class="imLive">${active(it)}</small>` : ""}
              ${learning(it)}</span>` + chevron,
            () => open(it, menu), "tile imTile",
          )).join("")}</div>`
        : btn("Forge a Magpie Pin", () => craft(6), "soft")),
    );
  }

  function offer(raw) {
    if (recipes[raw.rid].slot === "supply" || !item(raw.id)) return "";
    const it = imprintView(raw);
    return btn(
      icon("WandSparkles", 21) +
      `<span><b>Imprints · ${count(it, "")}</b>
        ${it.learned.length ? `<small class="imLive">${active(it)}</small>` : ""}
        ${learning(it)}
        ${it.freeGild.length ? '<small class="imNotice">✦ Free gild available</small>' : ""}</span>` + chevron,
      () => open(it), "gildOffer soft",
    );
  }

  function open(source, back = () => detail(item(source.id))) {
    const it = imprintView(item(source.id));
    const unfinished = Object.keys(it.progress).map(Number);
    const row = (rid) => {
      const learned = it.learned.includes(rid), live = it.enchant === rid;
      const studying = it.focus === rid, waiting = it.waiting === rid;
      const status = live ? badge("Active", "live")
        : waiting ? badge("Waiting", "wait")
        : learned ? badge("Ready")
        : badge(it.progress[rid] + "/5 clears", studying ? "study" : "");
      const caption = it.freeGild.includes(rid) ? " · Free gild"
        : isGold(it, rid) ? " · Gilded" : studying ? " · Learning" : "";
      return btn(
        sprite(rid) + `<span class="imRowText"><b>${label(it, rid)}</b>
          <small>${tier(rid)} · ${recipes[rid].name}${caption}</small>
          ${learned ? "" : progress(waiting ? 5 : it.progress[rid])}</span>` +
        status + chevron,
        () => inspect(it, rid, () => open(it, back)),
        "tile imTile" + (live ? " imOn" : studying ? " imFocus" : ""),
      );
    };
    show("Imprints", () =>
      `<div class="imHero"><div class="imHeading">${sprite(it.rid)}<div>
        <h4>Tier ${tier(it.rid)} · ${location(it)}</h4><h3>${piece(it)}</h3>
        <small>${it.name ? recipes[it.rid].name + " · " : ""}Q${it.q}</small></div></div>
        <small><b>Innate</b> · ${recipes[it.rid].effect}</small></div>` +
      (locked(it) ? note(state().closed ? "Your shop reopens at dawn." : "Take this item off the shelf to make changes.") : "") +
      (it.waiting != null
        ? `<div class="imGold"><b>Learning paused</b> · Transfer or retire an imprint to make room for ${name(it.waiting)}.</div>`
        : it.learned.length >= 5 && unfinished.length
          ? note("All five slots are full. Your next completed imprint will wait until you make room.") : "") +
      `<div class="row"><h4>${count(it)}</h4>${coin(state().gold)}</div>` +
      (it.learned.length
        ? `<div class="imList">${it.learned.map(row).join("")}</div>` +
          note("Tap to preview, activate or gild. One imprint can be active alongside the innate effect.")
        : note("Equip this piece and clear five routes to learn an imprint. Repeat trips count.")) +
      (unfinished.length || it.waiting != null
        ? `<h4>${it.waiting != null ? "Waiting for a slot" : "Training"}</h4>
            <div class="imList">${it.waiting != null ? row(it.waiting) : ""}${unfinished.map(row).join("")}</div>` +
          note("One clear trains one effect. Switch focus freely. Reforging keeps your progress and active choice.")
        : note("Every form this piece has worn has finished training.")) +
      (it.learned.length && transferReady()
        ? btn("Transfer an imprint", () => chooseDonor(it, () => open(it, back)), "soft", locked(it))
        : ""),
      back,
    );
  }


  function originText(it, rid) {
    const origin = it.origins[rid];
    if (!origin) return "";
    const parts = [];
    if (origin.id !== it.id) parts.push("From #" + origin.id);
    if (origin.firstWearer) parts.push("First carried by " + esc(origin.firstWearer));
    if (origin.route != null) {
      parts.push("Day " + origin.day);
      parts.push(esc(origin.bearer) + " at " + routes[origin.route].name);
    }
    return parts.length ? `<small>${parts.join(" · ")}</small>` : "";
  }

  function identity(it, rid, status) {
    return `<div class="imHero"><div class="imHeading">${sprite(rid)}<div>
      <h4>${status} · Tier ${tier(rid)}</h4><h3>${label(it, rid)}</h3>
      <small>${piece(it)}${it.rid === rid && !it.name ? "" : " · From " + recipes[rid].name}</small></div></div>
      ${originText(it, rid)}</div>`;
  }

  function effects(it, rid) {
    const e = enchantments[rid];
    return `<div class="imEffects"><p>${e.effect}</p>
      <div class="imGold"><b>✦ ${isGold(it, rid) ? "Gilded" : "Once gilded"}</b> · ${e.gild}</div></div>`;
  }

  function prediction(trip, before, after, changes = difference(before, after)) {
    const party = trip.heroes.map((i) => state().heroes[i].name).join(" & ");
    if (after.error) return note(after.error);
    return `<div class="forecast"><small>${trip.rest ? "Resting · " : ""}${party} · ${routes[trip.route].name}</small>
      <b>${changes.join(" · ") || "No change to power or loot"}</b>
      <small>${before.power} → ${after.power} power · ${before.chance}% → ${after.chance}% success</small></div>`;
  }

  // A trial never changes the Map draft. Comparing a gild against its basic
  // version makes the price meaningful even when another imprint is active.
  function forecast(it, rid, ctx, upgrade) {
    const draft = partyFor(ctx.hero);
    let trip = draft.route === ctx.route ? draft
      : { route: ctx.route, heroes: draft.heroes, rest: draft.rest };
    if (ctx.mat) trip = { ...trip, magpie: ctx.mat };
    const baseline = upgrade
      ? { ...it, enchant: rid }
      : it.enchant === rid ? { ...it, enchant: null } : it;
    const { before, after, changes, hint } = gildingForecast(
      state(), baseline, rid, ctx.hero, trip, upgrade || isGold(it, rid),
    );
    let picker = "";
    if (rid === 6 && after.magpieAvailable) {
      const choices = trip.route ? Object.keys(routes[trip.route].reward) : [trip.pick || "iron"];
      const chosen = after.plan.magpie || choices[0];
      picker = `<label class="imSelect">Try a reward · Set your final choice on the Map
        <select id="imTarget">${choices.map((mat) =>
          `<option value="${mat}" ${chosen === mat ? "selected" : ""}>${materials[mat]}</option>`
        ).join("")}</select></label>`;
    }
    if (hint && (rid !== 6 || after.traits.Mark)) {
      if (changes[0] === "First material bonus already covered") changes.shift();
      changes.push(esc(hint));
    }
    const basis = upgrade ? "basic effect" : baseline.enchant == null ? "empty slot" : name(baseline.enchant);
    return `<div class="imPreview"><h4>If active · vs. ${basis}</h4>${comparisonOptions(ctx)}
      ${picker}${prediction(trip, before, after, changes)}</div>`;
  }

  function preserveSelection(redraw) {
    const modal = document.querySelector("#modal");
    const scrolled = modal.scrollTop, focused = document.activeElement?.id;
    redraw();
    if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
    modal.scrollTop = scrolled;
  }

  function inspect(it, rid, back, ctx = compareContext(it), upgrade = false) {
    const learned = it.learned.includes(rid), live = it.enchant === rid;
    const waiting = it.waiting === rid, studying = it.focus === rid;
    const gold = gildCost(it, rid), short = gold - state().gold;
    const lockedHere = locked(it);
    const update = (a) => action({ id: it.id, ...a }, back);
    const status = live ? "Active" : learned ? "Imprinted" : waiting ? "Waiting" : studying ? "Learning" : "Paused";
    const redraw = (nextCtx) => preserveSelection(() => inspect(it, rid, back, nextCtx, upgrade));
    const review = () => inspect(it, rid, back, ctx);
    const cost = gold ? coin(gold) : "Free";

    function controls() {
      if (lockedHere) return note(state().closed ? "Your shop reopens at dawn." : "Take this item off the shelf to make changes.");
      if (upgrade) return (
        note(`${piece(it)} stays Q${it.q}. ${live ? "The upgrade applies immediately." : "Activate this imprint separately."} ${short > 0 ? "You need " + short + "g more." : "You’ll have " + (state().gold - gold) + "g left."} No work or materials spent.`) +
        btn(gold ? "Confirm gilding · " + cost : "Confirm free gilding",
          () => update({ type: "gildImprint", rid }), "", short > 0) +
        btn("Cancel", review, "soft")
      );
      if (waiting) return note("Move or retire a learned imprint to bind this one automatically.");
      if (!learned) return (
        `<div class="imStudy"><b>${it.progress[rid]}/5 clears</b>${progress(it.progress[rid])}</div>` +
        (it.waiting != null ? note("Free a slot to resume training.")
          : studying ? note("Equip " + title(it) + " on a successful expedition to earn another clear.")
          : btn("Focus on " + name(rid), () => update({ type: "focusImprint", rid })))
      );
      return (
        `<div class="imActions">` +
        btn(live ? "Deactivate" : "Activate", () => update({
          type: "enchant", enchant: live ? null : rid,
        }), live ? "soft" : "") +
        (isGold(it, rid) ? "" :
          btn("Gild · " + cost, () => inspect(it, rid, back, ctx, true), "soft")) +
        "</div>" +
        (it.freeGild.includes(rid) ? note("This earlier enchantment has one free gild.") : "")
      );
    }
    show(upgrade ? "Review gilding" : "Imprint", () =>
      identity(it, rid, status) +
      effects(it, rid) +
      (upgrade ? "" : controls()) +
      forecast(it, rid, ctx, upgrade) +
      (upgrade ? controls() : "") +
      (upgrade || !learned || lockedHere ? "" :
        (transferReady()
          ? btn("Transfer · " + coin(transferCost), () => recipients(it, rid, review), "soft")
          : note("Clear Mirror Abbey to transfer this imprint.")) +
        (it.waiting != null
          ? btn("Retire this imprint", () => retirement(it, rid, review, back), "text") : "")),
      upgrade ? review : back,
    );
    wirePreview((hero, route) => redraw(compareContext(it, hero, route)));
    const target = document.querySelector("#imTarget");
    if (target) target.onchange = () => redraw({ ...ctx, mat: target.value });
  }

  function retirement(it, rid, back, done) {
    show("Retire imprint?", () =>
      identity(it, rid, "Retiring") +
      `<div class="risk"><b>Permanent loss</b>${note(
        "Remove " + name(rid) + (isGold(it, rid) ? " and its gilding" : "") +
        " forever from " + piece(it) + ". No gold is returned." +
        (it.enchant === rid ? " Your active slot will be empty." : ""),
      )}</div>` +
      note(name(it.waiting) + " takes its place. You can also transfer the old imprint to another piece to keep it.") +
      btn("Keep both for now", back, "soft") +
      btn("Retire " + name(rid), () => action({
        type: "retireImprint", id: it.id, rid, confirm: true,
      }, done)),
      back,
    );
  }


  function imprintChoice(it, rid, click) {
    return btn(sprite(rid) + `<span><b>${label(it, rid)}</b>
      <small>Tier ${tier(rid)} · ${recipes[rid].name}${it.enchant === rid ? " · Active" : ""}</small>
      <small>${enchantments[rid].effect}${isGold(it, rid) ? " " + enchantments[rid].gild : ""}</small></span>` +
      chevron, click, "tile imTile");
  }

  function chooseDonor(it, back) {
    show("Transfer imprint", () =>
      note("Choose an imprint to move from " + piece(it) + ". Its gilding travels with it. Both pieces survive.") +
      it.learned.map((rid) => imprintChoice(it, rid,
        () => recipients(it, rid, () => chooseDonor(it, back)))).join(""),
      back,
    );
  }

  function recipients(it, rid, back) {
    const slot = recipes[it.rid].slot;
    const s = state();
    const candidates = s.items
      .filter((other) => other.id !== it.id && recipes[other.rid].slot === slot)
      .map((raw) => {
        const other = imprintView(raw);
        const a = { type: "transferImprint", id: it.id, rid, to: other.id };
        const options = [null, ...other.learned].filter((swap) =>
          !transferPreview(s, { ...a, swap }).error);
        return { other, a, options };
      });
    const previous = () => recipients(it, rid, back);
    const eligible = candidates.filter((entry) => entry.options.length);
    const blocked = candidates.filter((entry) => !entry.options.length);
    show("Choose recipient", () =>
      identity(it, rid, "Sending") +
      note(`Move to a Tier ${tier(rid)} or higher ${slot} for ${transferCost}g, or exchange two imprints for the same price. Each piece keeps its quality and history.`) +
      (eligible.length
        ? eligible.map(({ other, a, options }) => btn(
          sprite(other.rid) + `<span><b>${piece(other)}</b>
          <small>${location(other)} · Tier ${tier(other.rid)} · ${count(other)}</small>
          <small>${options.includes(null) ? options.length > 1 ? "Move or exchange" : "Move" : "Exchange"}</small></span>` +
          chevron,
          () => options.length === 1 && options[0] === null
            ? reviewTransfer(it, other, { ...a, swap: null }, previous)
            : exchanges(it, other, a, options, previous), "tile imTile",
        )).join("")
        : note(`No eligible ${slot} yet. Take one off the shelf or forge a second piece.`)) +
      (blocked.length ? `<details class="imBlocked"><summary>Unavailable · ${blocked.length}</summary>${
        blocked.map(({ other, a }) => note(piece(other) + " · " + transferPreview(s, a).error)).join("")
      }</details>` : ""),
      back,
    );
  }

  function exchanges(it, other, a, options, back) {
    const review = (swap) => reviewTransfer(it, other, { ...a, swap },
      () => exchanges(it, other, a, options, back));
    show("Move or exchange", () =>
      note("Send " + label(it, a.rid) + " to " + piece(other) + ".") +
      (options.includes(null)
        ? btn("Move into a free slot", () => review(null))
        : note("All five slots are full. Exchange one of the eligible imprints below.")) +
      "<h4>Choose an imprint to send back</h4>" +
      options.filter((x) => x != null)
        .map((rid) => imprintChoice(other, rid, () => review(rid))).join(""),
      back,
    );
  }

  // Both inventories and every party forecast use the same validated preview
  // that the Worker recomputes on confirmation. A selector is required when
  // an active imprint leaves, even when it was the item's only imprint.
  function reviewTransfer(it, other, a, back) {
    const s = state();
    const { from, to, error } = transferPreview(s, a);
    if (error) return show("Transfer", () => note(error) + btn("Go back", back), back);
    const mode = a.swap == null ? "move" : "exchange";
    const short = transferCost - s.gold;
    const needsChoice = (key, old, next) => a[key] === undefined &&
      old.enchant != null && !next.learned.includes(old.enchant);
    const incomplete = needsChoice("active", it, from) || needsChoice("otherActive", other, to);
    const summary = (old, next, key) => {
      const choose = needsChoice(key, old, next);
      const out = old.learned.filter((x) => !next.learned.includes(x));
      const incoming = next.learned.filter((x) => !old.learned.includes(x));
      const options = [null, ...next.learned].map((rid) =>
        `<option value="${rid ?? ""}" ${!choose && rid === next.enchant ? "selected" : ""}>${
          rid == null ? "Leave empty" : label(next, rid)
        }</option>`).join("");
      return `<article class="imSwap"><div class="imHeading">${sprite(old.rid)}
        <div><b>${piece(old)}</b><small>${location(old)} · ${old.learned.length} → ${count(next)}</small></div></div>
        ${out.map((x) => `<small class="imNotice">− ${label(old, x)}</small>`).join("")}
        ${incoming.map((x) => `<small class="imLive">+ ${label(next, x)}${old.waiting === x ? " · Waiting imprint bound" : ""}</small>`).join("")}
        <label class="imSelect">Active after transfer · Now ${label(old, old.enchant)}
          <select id="im-${key}">${choose ? '<option selected disabled>Choose or leave empty</option>' : ""}${options}</select>
        </label></article>`;
    };
    const forecasts = () => {
      if (incomplete) return note("Choose what stays active to check your party forecasts.");
      const updated = {
        ...s, items: s.items.map((x) => x.id === it.id ? from : x.id === other.id ? to : x),
      };
      const affected = new Map();
      for (const [i, hero] of s.heroes.entries()) {
        if (![it.id, other.id].includes(hero.gear[recipes[it.rid].slot])) continue;
        const trip = partyFor(i);
        affected.set(trip.heroes.join(), trip);
      }
      return affected.size
        ? [...affected.values()].map((trip) =>
            prediction(trip, preview(s, trip), preview(updated, trip))).join("")
        : note("Both pieces are in stock. Your parties are unchanged.");
    };
    show("Review " + mode, () =>
      summary(it, from, "active") + summary(other, to, "otherActive") +
      forecasts() +
      note(`${transferCost}g total · ${short > 0 ? "Short " + short + "g" : (s.gold - transferCost) + "g left"} · No work spent. Both items keep their quality and history.`) +
      btn("Confirm " + mode + " · " + coin(transferCost),
        () => action(a, () => open(to, menu)), "", incomplete || short > 0) +
      btn("Cancel", () => open(it, menu), "soft"),
      back,
    );
    for (const key of ["active", "otherActive"]) {
      const select = document.querySelector("#im-" + key);
      select.onchange = () => preserveSelection(() => reviewTransfer(it, other,
        { ...a, [key]: select.value === "" ? null : +select.value }, back));
    }
  }
  return { menu, offer, open };
}
