import { materials, quests, routes } from "./game.js?v=12";

const materialKeys = new Map(
  Object.entries(materials).map(([key, name]) => [name, key]),
);
const symbols = {
  iron: "Anvil",
  ashwood: "TreePine",
  linen: "Package",
  herb: "Sprout",
  cinder: "Flame",
  silk: "Sparkles",
  dew: "Moon",
  copper: "Coins",
  thread: "Feather",
};
function quantities(text) {
  return text
    .split(", ")
    .map((item) => {
      const m = /^(\d+) × (.+)$/.exec(item);
      return (
        m && { count: Number(m[1]), name: m[2], key: materialKeys.get(m[2]) }
      );
    })
    .filter(Boolean);
}

// The saved log records actual results, including supplies, extra drops and
// setbacks. Never recalculate them from today's equipment or current draft.
export function summarize(lines) {
  const trips = [],
    skills = [];
  let trip,
    gold = 0,
    sold = 0,
    returned = 0,
    work = 0,
    delivery = 0;
  for (const line of lines) {
    const result = /^(.+?) · (Cleared|Setback) · (.+) \+(\d+) XP$/.exec(line);
    if (result) {
      const route = routes.findIndex((r) => r.name === result[1]);
      trip = {
        route,
        place: result[1],
        cleared: result[2] === "Cleared",
        names: result[3].split(" & "),
        xp: Number(result[4]),
        loot: [],
        used: [],
      };
      trips.push(trip);
      continue;
    }
    // Only the shelf section before the expeditions can contain sales.
    const sale = !trip && / sold for (\d+)g\.$/.exec(line);
    const points = /^Work points · (\d+) daily \+ (\d+) banked$/.exec(line);
    const skill = /^(\w+) earned a new skill point\.$/.exec(line);
    if (sale) {
      sold++;
      gold += Number(sale[1]);
    } else if (!trip && line.endsWith(" returned to stock.")) returned++;
    else if (points) work = Number(points[1]) + Number(points[2]);
    else if (line.startsWith("Village delivery · ")) {
      delivery = quantities(line.slice("Village delivery · ".length)).reduce(
        (sum, m) => sum + m.count,
        0,
      );
    } else if (skill) skills.push(skill[1]);
    else if (trip) {
      if (line.startsWith("Found ")) trip.loot = quantities(line.slice(6));
      if (line === routes[trip.route]?.first) trip.first = line;
      const prep = /Preparation adds \+(\d+) power/.exec(line);
      if (prep) trip.prep = Number(prep[1]);
      const used = /^\w+ used (.+)\.$/.exec(line);
      if (used) trip.used.push(used[1]);
    }
  }
  return { trips, skills, gold, sold, returned, work, delivery };
}

export function morningBrief(
  s,
  {
    btn,
    icon,
    face,
    matSprite,
    esc,
    go,
    scenes,
    district,
    quest,
    storyLink,
    reportHighlights,
    briefImprints = () => "",
  },
) {
  const { trips, skills, gold, sold, returned, work, delivery } = summarize(
    s.report,
  );
  function result(t) {
    const portraits = t.names
      .map((name) => s.heroes.find((h) => h.name === name))
      .filter(Boolean)
      .map(face)
      .join("");
    const loot = t.loot
      .map(
        (m) =>
          `<span>${symbols[m.key] ? icon(symbols[m.key], 16) : matSprite(m.key)}<b>${m.count}</b> ${esc(m.name)}</span>`,
      )
      .join("");
    const notes = [
      t.prep && `+${t.prep} power on the next attempt`,
      t.used.length && "Used " + t.used.map(esc).join(", "),
    ].filter(Boolean);
    return `<article class="briefTrip">
      <div class="view ${scenes[district(t.route)]}">
        <span class="pairFaces">${portraits}</span>
        <div><h3>${esc(t.place)}</h3><small>${esc(t.names.join(" & "))} · +${t.xp} XP</small></div>
        <strong class="${t.cleared ? "won" : "missed"}">${icon(t.cleared ? "CircleCheck" : "Shield", 14)}${t.cleared ? "Cleared" : "Setback"}</strong>
      </div>
      ${loot ? `<div class="briefLoot">${loot}</div>` : ""}
      ${notes.length ? `<small>${notes.join(" · ")}</small>` : ""}
      ${t.first ? `<p>${esc(t.first)}</p>` : ""}
    </article>`;
  }
  const stats = [
    sold && icon("Coins", 16) + `+${gold}g · ${sold} sold`,
    returned && icon("Store", 16) + returned + " returned",
    delivery && icon("Package", 16) + "+" + delivery + " supplies",
    work && icon("Zap", 16) + work + " work",
  ].filter(Boolean);
  const notices = [
    skills.length
      ? btn(
          icon("Star", 17) +
            (skills.length === 1
              ? "<span>Skill point · "
              : "<span>Skill points · ") +
            esc(skills.join(", ")) +
            "</span>" +
            icon("ChevronRight", 15),
          () => go(3),
          "briefLink text",
        )
      : "",
    briefImprints(),
    ...s.report.map(storyLink),
    ...quests
      .filter(
        (q) => s.cleared > q.route && !s.heroes.some((h) => h.name === q.name),
      )
      .map((q) =>
        btn(
          icon("Users", 17) +
            "<span>" +
            q.name +
            "’s quest</span>" +
            icon("ChevronRight", 15),
          () => quest(q.name),
          "briefLink text",
        ),
      ),
  ].join("");
  const summary = trips.length || stats.length;
  return `<div class="morningBrief">
    ${trips.map(result).join("")}
    ${stats.length ? `<div class="briefStats">${stats.map((label) => `<span>${label}</span>`).join("")}</div>` : ""}
    ${notices ? `<div class="briefNews">${notices}</div>` : ""}
    <details class="fullReport" ${summary ? "" : "open"}>
      <summary>${icon("ScrollText", 17)}${trips.length ? "Full report & synergies" : "Full report"}${icon("ChevronDown", 16)}</summary>
      <div class="stack">${s.report.map((line) => `<div class="event">${esc(line)}</div>`).join("")}${reportHighlights()}</div>
    </details>
  </div>`;
}
