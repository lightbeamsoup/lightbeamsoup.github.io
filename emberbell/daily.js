import {
  recipes,
  rank,
  ranks,
  quests,
  level,
  materials,
  quote,
} from "./game.js?v=12";
import { readyRewards } from "./journal.js?v=12";

const trades = [...new Set(recipes.map((r) => r.skill))];
const choices = {
  quality: ["First craft", "+5 base quality on your first craft or reforge."],
  refund: [
    "Save a staple",
    "Get one staple back on your first Careful craft if the recipe uses one.",
  ],
};

// A normal craft locks the choice but leaves a Careful refund available.
export function specialty(s, skill) {
  const unlocked = trades.includes(skill) && rank(s.skills[skill]) >= 2;
  const choice = s.specialty?.[skill],
    used = s.used?.[skill];
  const editable = unlocked && !s.closed && !used;
  const spent = choice === "quality" ? !!used : used === "careful";
  const label = choices[choice]?.[0];
  let status = "Specialty at rank 2";
  if (unlocked) {
    if (!choice)
      status = editable
        ? "Choose before crafting"
        : used
          ? "Crafted today · Choose at dawn"
          : "Choose at dawn";
    else
      status =
        label +
        " · " +
        (spent
          ? "Used today"
          : s.closed
            ? "Ready at dawn"
            : choice === "refund"
              ? "Ready for Careful"
              : "Ready");
  }
  return {
    skill,
    unlocked,
    editable,
    choice,
    label,
    spent,
    status,
    needsChoice: editable && !choice,
  };
}

// Read the shop's actual day. A clock change, reopening a tab or looking at
// the checklist never ticks a box, advances a day or writes to a save.
export function dailyPlan(s) {
  const specialties = trades
    .map((skill) => specialty(s, skill))
    .filter((t) => t.unlocked);
  const pending = specialties.filter((t) => t.needsChoice);
  const filled = s.orders.filter((o) => o.done).length;
  const open = s.orders.length - filled;
  const refresh =
    rank(s.skills.Commerce) >= 2 && !s.refreshed && open && !s.closed;
  const excess = Math.max(0, s.work - 2);
  const routine = [];
  if (s.day === 1)
    routine.push({
      id: "rescue",
      title: "Rescue Neri",
      hint: s.cleared
        ? "Orchard Lane freed"
        : "Free first trip · returns immediately",
      done: !!s.cleared,
    });
  routine.push(
    {
      id: "orders",
      title: "Fill an order",
      done: filled > 0,
      hint:
        `${filled}/${s.orders.length} filled` +
        (refresh
          ? " · 1 refresh available"
          : open && !s.closed && s.cleared + filled < 8
            ? " · +1 luck per order"
            : ""),
    },
    {
      id: "forge",
      title: "Use spare work",
      done: !excess,
      hint:
        `${s.work} left · ` +
        (excess
          ? excess + " will expire"
          : s.work
            ? s.work === 1
              ? "Carries over"
              : "Both carry over"
            : "All spent"),
    },
    {
      id: "shelf",
      title: "Stock the shelf",
      done: s.shelf.length > 0,
      hint: s.shelf.length + "/3 listed · Sales settle at dawn",
    },
    {
      id: "dispatch",
      title: s.closed ? "Shop closed" : "Dispatch or rest",
      done: s.closed,
      hint: s.closed
        ? s.trips.length
          ? s.trips.length +
            (s.trips.length === 1 ? " party away" : " parties away")
          : "Resting tonight"
        : "Last step · closes your shop",
    },
  );
  // Gaining rank 2 by crafting can leave a trade locked until tomorrow.
  // Display its lock, without asking the player to complete an impossible task.
  const total =
    specialties.filter((t) => t.choice || !s.used?.[t.skill]).length +
    routine.length;
  const done =
    specialties.filter((t) => t.choice).length +
    routine.filter((t) => t.done).length;
  return { specialties, pending, routine, done, total };
}

// Conditional opportunities stay outside the daily count. Add unlocks here
// so new content only appears when the keeper can actually use it.
export function opportunities(s) {
  if (s.closed) return [];
  const points = s.heroes.reduce(
    (sum, h) => sum + level(h.xp, s.cleared) - h.points[0] - h.points[1],
    0,
  );
  const gifts = readyRewards(s).length;
  return [
    points && {
      id: "party",
      title: "Train adventurers",
      hint: points + (points === 1 ? " unspent point" : " unspent points"),
      glyph: "Users",
    },
    gifts && {
      id: "journal",
      title: "Collect journal rewards",
      hint: gifts + " ready · Free",
      glyph: "BookOpen",
    },
    ...quests
      .filter(
        (q) => s.cleared > q.route && !s.heroes.some((h) => h.name === q.name),
      )
      .map((q) => ({
        id: "recruit",
        name: q.name,
        title: "Recruit " + q.name,
        hint: "View quest",
        glyph: "Heart",
      })),
    s.cleared >= 2 &&
      !s.workbench &&
      s.gold >= 150 && {
        id: "bench",
        title: "Upgrade workbench",
        hint: "150 gold · +1 daily work",
        glyph: "Anvil",
      },
  ].filter(Boolean);
}

const chooseLabel = (t) =>
  (t.choice ? "Change " : "Choose ") + t.skill + " specialty";

export function createDaily({
  pins,
  state,
  btn,
  icon,
  show,
  note,
  action,
  go,
  openOrders,
  openShelf,
  tutorial,
  dispatch,
  workbenchOffer,
  recruits,
  journal,
  skillIcon,
}) {
  function options(skill, onChange, back) {
    const t = specialty(state(), skill);
    return (
      '<div class="keeperOptions">' +
      Object.entries(choices)
        .map(([choice, [name, benefit]]) => {
          const selected = t.choice === choice;
          return btn(
            `<b>${selected ? "✓ " : ""}${name}</b><small>${benefit}</small>`,
            () => {
              if (selected) back?.();
              else onChange({ type: "specialty", skill, choice });
            },
            selected ? "selected" : "soft",
            !t.editable,
            (back ? "" : skill + " · ") +
              name +
              (selected ? " · Selected" : "") +
              " · " +
              benefit,
          );
        })
        .join("") +
      "</div>"
    );
  }
  function picker(skill, back, recipe = null, skip = null) {
    const current = specialty(state(), skill);
    if (!current.editable) return back();
    let preview = "";
    if (recipe) {
      const { rid, opts } = recipe,
        s = state();
      const estimate = (choice) =>
        quote(
          { ...s, specialty: { ...s.specialty, [skill]: choice } },
          rid,
          opts,
        );
      const refund = estimate("refund").refund;
      preview = `<div class="choicePreview"><b>${recipes[rid].name}</b>
       <small>First craft · Base Q${estimate("quality").nominal}</small>
       <small>Save a staple · Base Q${estimate("refund").nominal} · ${!opts.careful ? "Refund waits for Careful" : refund ? "Returns 1 " + materials[refund] : "Uses the refund but gives nothing back"}</small></div>`;
    }
    show(
      skill + " specialty",
      () =>
        note(
          "Your first " +
            skill +
            " craft or reforge locks this choice until dawn. It stays selected on future days.",
        ) +
        options(skill, (selection) => action(selection, back), back) +
        preview +
        note(
          "Choosing is free. Only the first Careful craft can return iron, ashwood, linen or herb. Even a recipe without a staple uses that chance.",
        ) +
        (skip
          ? btn(skip.label, skip.run, "soft") +
            note("Skipping locks " + skill + " without a bonus until dawn.")
          : ""),
      back,
    );
  }
  function recipeNotice(rid, opts, q, open) {
    const s = state(),
      r = recipes[rid];
    const t = specialty(s, r.skill);
    if (!t.unlocked || r.unlock > s.cleared) return "";
    const waste =
      t.choice === "refund" &&
      !t.spent &&
      opts.careful &&
      !q.refund &&
      !s.closed;
    const title = t.needsChoice
      ? r.skill + " specialty"
      : r.skill + " · " + (t.label || "No specialty");
    const detail = s.closed
      ? "Shop closed · Choose at dawn"
      : waste
        ? "Careful will use your refund without returning a staple."
        : t.needsChoice
          ? "Pick before your first craft or reforge. It locks until dawn."
          : !t.choice
            ? "Locked today · Choose before crafting tomorrow."
            : t.spent
              ? "Used today · Resets at dawn."
              : t.choice === "quality"
                ? "+5 base quality · Locks on this craft."
                : q.refund
                  ? "Returns 1 " + materials[q.refund] + " on this craft."
                  : "Refund waits for Careful · " +
                    (t.editable
                      ? "Locks on this craft."
                      : "Choice locked today.");
    const content =
      icon(
        t.needsChoice || waste
          ? "Sparkles"
          : t.editable
            ? "CircleCheck"
            : "Lock",
        18,
      ) + `<span><b>${title}</b><small>${detail}</small></span>`;
    const style =
      "specialtyAlert " +
      (t.needsChoice || waste ? "attention" : t.editable ? "chosen" : "locked");
    return t.editable
      ? btn(
          content +
            `<strong>${t.choice ? "Change" : "Choose"}${icon("ChevronRight", 14)}</strong>`,
          open,
          style,
          false,
          chooseLabel(t),
        )
      : `<div class="${style}">${content}</div>`;
  }
  function shortcut() {
    const s = state(),
      { pending, total, done } = dailyPlan(s);
    const hint = s.closed
      ? "Shop closed · New list at dawn"
      : pending.length === 1
        ? "Choose your " + pending[0].skill + " specialty before crafting"
        : pending.length
          ? "Choose " + pending.length + " specialties before crafting"
          : !s.cleared
            ? "Start with the free rescue"
            : s.work > 2
              ? "Spend " + (s.work - 2) + " work to avoid losing it"
              : s.work
                ? "All remaining work can carry over"
                : "Review your shelf and dispatch";
    return btn(
      `<span class="bookIcon">${icon("NotebookPen", 22)}</span><span><b>Daily checklist</b><small>${hint}</small></span><span class="dayCount">${done}/${total}<progress value="${done}" max="${total}"></progress></span>${icon("ChevronRight", 16)}`,
      () => open(),
      "dailyShortcut" + (pending.length ? " attention" : ""),
      false,
      "Daily checklist",
    );
  }
  function tradeRow(t, back) {
    const body =
      icon(skillIcon(t.skill), 18) +
      `<span><b>${t.skill}</b><small>${t.status}</small></span>` +
      (t.editable
        ? `<strong>${t.choice ? "Change" : "Choose"}${icon("ChevronRight", 14)}</strong>`
        : icon("Lock", 16));
    const style =
      "dayRow " + (t.needsChoice ? "pending" : t.choice ? "checked" : "");
    return t.editable
      ? btn(body, () => picker(t.skill, back), style, false, chooseLabel(t))
      : `<div class="${style}">${body}</div>`;
  }
  function taskRow(task) {
    const s = state();
    const openTask = {
      rescue: tutorial,
      orders: openOrders,
      forge: () => go(1),
      shelf: openShelf,
      dispatch: s.closed ? dispatch : !s.cleared ? tutorial : () => go(4),
      party: () => go(3),
      bench: workbenchOffer,
      journal: () => journal.openReward(),
      recruit: () => recruits.quest(task.name),
    }[task.id];
    const active =
      task.id === "dispatch"
        ? s.cleared || s.closed
        : !s.closed && !(task.id === "rescue" && task.done);
    const body =
      (task.glyph || task.done || s.closed
        ? icon(task.glyph || (task.done ? "CircleCheck" : "Minus"), 19)
        : '<i aria-hidden="true" class="todoCircle"></i>') +
      `<span><b>${task.title}</b><small>${task.hint}</small></span>`;
    const style = "dayRow " + (task.done ? "checked" : "");
    return active
      ? btn(body + icon("ChevronRight", 16), openTask, style)
      : `<div class="${style}">${body}</div>`;
  }
  function open(back) {
    const s = state(),
      { done, total, routine, specialties } = dailyPlan(s),
      extras = opportunities(s);
    show(
      "Daily checklist",
      () => `<div class="daySheet">
      <div class="dayHead"><b>${icon(s.closed ? "Moon" : "Sun", 17)} Day ${s.day} · ${s.closed ? "Closed" : "Open"}</b><span>${done} / ${total} done</span></div>
      <progress aria-label="Daily progress" value="${done}" max="${total}"></progress>
      <h4>Before crafting</h4>
      ${note(!specialties.length ? "At rank 2 (" + ranks[1] + " XP), choose a specialty before the first craft in each trade." : s.closed ? "Choices carry over. Change them after dawn." : "Each trade locks on its first craft or reforge. Your choice carries over.")}
      ${specialties.length ? '<div class="dayRows">' + specialties.map((t) => tradeRow(t, () => open(back))).join("") + "</div>" : ""}
      <h4>Today’s shop</h4><div class="dayRows">${routine.map(taskRow).join("")}</div>
      ${pins()}
      ${extras.length ? '<h4>Also available</h4><div class="dayRows">' + extras.map(taskRow).join("") + "</div>" : ""}
      ${note("Checks update as you play. Tasks are optional. A new list starts when your shop reopens at dawn.")}
    </div>`,
      back,
    );
  }
  return { open, shortcut, options, picker, recipeNotice };
}
