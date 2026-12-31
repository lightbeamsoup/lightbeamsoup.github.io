import { currentVersion, releases, releaseNotes } from "./updates.js?v=16";
import { topics } from "./manual-topics.js?v=16";
import { serviceDestination } from "./services.js?v=15";
import { icon } from "./icons.js";
import { img } from "./ui.js";
import { ships } from "./game.js?v=15";
import { fighterCap } from "./escorts.js?v=10";
import { worldClasses } from "./worlds.js";
import { planetIcon } from "./creation.js";

// Keep the shortcuts to navigation only. Looking something up should never spend a turn or credits.
const guides = {
  updates: ["emblem", "update updates log release notes versions changelog patch what’s new"],
  start: ["ship", "beginner tutorial basics start money", ["trade", "Open Trade"]],
  upgrades: [
    "map-yard",
    "upgrade shipyard hangar buy ships switch engine storage armour scanner",
    ["ship-upgrades", "Open upgrades"],
    ["ship-fleet", "Compare ships"],
  ],
  supply: [
    "fighters",
    "military supplies buy fighters weapon escort equipment",
    ["ship-supplies", "Get supplies"],
    ["ship-overview", "Manage escorts"],
  ],
  fuel: ["ship", "refuel rescue stranded stuck tank gas repair", ["ship-overview", "Turn costs & repairs"]],
  ports: [
    "map-hub",
    "where dock nearest services yard directory find port military base haven hub route map",
  ],
  navigation: [
    "turns",
    "travel probes routes warp exploration sector map reset time intel scanner sensors wormholes",
    ["ship-sensors", "Open sensors"],
  ],
  wormholes: [
    "raider",
    "planetary wormholes pair gates boss raiders hunt reports portal transit link",
    ["bosses", "Boss reports"],
    ["colonies", "Planets"],
  ],
  coverage: [
    "post-badge",
    "relay reports monitor live coverage remote holdings sectors feeds switch",
    ["coverage", "Live sectors"],
  ],
  trade: [
    "cargo",
    "sell buy market prices cargo hold contracts money mining trade post average profit per turn routes planner max profit",
    ["cargo", "Cargo hold"],
    ["trade", "Open Trade"],
    ["contract", "Local contract"],
  ],
  planets: [
    "class-temperate",
    "colonists passengers growth genesis production build settlement terraforming classes",
    ["colonies", "Open Planets"],
    ["ship-supplies", "Get supplies"],
  ],
  defenses: [
    "citadel",
    "defense defence defend attacks factory bombard industrial manufacture make production mines shields siege capture conquest breach",
    ["colonies", "Open Planets"],
    ["log", "Defense reports"],
  ],
  combat: [
    "raider",
    "pirate piracy bounty reputation prestige flagship enemies death hull destruction recovery",
    ["ranks", "Open Ranks"],
    ["ship-fleet", "Open fleet"],
  ],
  crew: ["npc1", "mail messages boards corp alliances multiplayer friends", ["board", "Open BBS"]],
  account: [
    "pilot",
    "login sign in recover account lost forgot password codes",
    ["profile", "Pilot profile"],
  ],
};
const references = {
  upgrades: ships.map((s, i) => [
    s.asset,
    s.name + " · " + s.role,
    `${s.hold} cargo · ${s.berths} berths · ${s.armor} armor · ${fighterCap(i)} fighters · ${s.turns} turn${s.turns === 1 ? "" : "s"} per jump`,
  ]),
  planets: Object.entries(worldClasses).map(([id, t]) => [
    planetIcon(id),
    t.code + " · " + t.name,
    `${t.trait}. One provision per farm every ${t.hours} hours.`,
  ]),
};
const words = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const index = topics.map(({ id, title, summary, sections }) => ({
  main: words([title, id === "updates" ? "v" + currentVersion : summary, guides[id][1]].join(" ")),
  text: words([...sections, ...(references[id] || [])].flat().join(" ")),
}));

export function findTopics(search) {
  const terms = words(search)
    .split(" ")
    .filter(
      (word) =>
        !["a", "an", "the", "for", "to", "get", "my", "i", "do", "how", "where", "can", "and", "is"].includes(
          word,
        ),
    );
  if (!terms.length) return topics;
  const score = ({ main, text }) =>
    terms.reduce((sum, t) => sum + (main.includes(t) ? 2 : text.includes(t) ? 1 : -Infinity), 0);
  return topics
    .map((topic, i) => ({ topic, score: score(index[i]) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.topic);
}

function topicList(matches) {
  return (
    matches
      .map(
        ({ id, title, summary }) =>
          `<button class="manual-item" data-topic="${id}">${img(guides[id][0])}<span><b>${title}</b><small>${summary}</small></span>${icon("chevron-right", 16)}</button>`,
      )
      .join("") || '<p class="no-matches">No topics found. Try “repair”, “fighters” or “planets”.</p>'
  );
}

function shortcut([cmd, label], primary = false) {
  return `<button data-open="${cmd}" class="${primary ? "primary" : "secondary"}">${label}${icon("arrow-right", 15)}</button>`;
}

const directory = [
  ["yard", "Shipyard", "Ships, upgrades and scanners", "upgrades"],
  ["base", "Military base", "Fighters, mines, probes, bombs and Seed torpedoes", "supplies"],
  ["fuel", "Any port", "Hull repairs and trade", "overview"],
];
function portDirectory(state) {
  return directory
    .map(([kind, title, description, section]) => {
      const dest = state && serviceDestination(state, kind);
      const action = dest?.here
        ? ["ship-" + section, "Open here"]
        : dest
          ? ["sector-" + dest.id, "Plot route"]
          : null;
      return `<div class="row agent basic">${img("map-" + (kind === "fuel" ? "trade" : kind))}
      <div><b>${title}</b><small>${description}</small>
      ${state ? `<small class="destination">${dest?.label || "No route charted"}</small>` : ""}</div>
      ${action ? shortcut(action) : ""}</div>`;
    })
    .join("");
}

function article(topic, state) {
  const { id, title, sections } = topic;
  const [asset, , ...actions] = guides[id];
  const extra = references[id];
  return `<article>
    <div class="manual-heading">${img(asset)}<h2 tabindex="-1">${title}</h2></div>
    ${id === "updates" ? releaseNotes(releases) : id === "ports" ? portDirectory(state) : state ? `<div class="manual-links">${actions.map((a, i) => shortcut(a, i === 0)).join("")}</div>` : ""}
    ${id === "updates" ? "" : sections.map(([heading, body]) => `<h3>${heading}</h3><p>${body}</p>`).join("")}
    ${
      extra
        ? `<h3>${id === "upgrades" ? "Ships before upgrades" : "Planet classes"}</h3>
      ${extra
        .map(
          ([art, name, description]) =>
            `<div class="row agent basic">${img(art)}<div><b>${name}</b><small>${description}</small></div></div>`,
        )
        .join("")}`
        : ""
    }
    </article>`;
}

// A separate dialog preserves the underlying screen, including unfinished forms.
export function createManual(dialog, navigate, changed) {
  let query, selected, listTop, state;
  const bar = (detail) => `<div class="manual-title row">
    ${detail ? `<button class="manual-back" data-topics>${icon("chevron-left", 17)}All topics</button>` : `<h2>${icon("book-open", 22)}Flight manual</h2>`}
    <button type="button" aria-label="Close help" data-dismiss>${icon("x", 20)}</button></div>`;

  function list() {
    dialog.innerHTML = `${bar(false)}
      <div class="manual-content">
        <input type="search" aria-label="Search flight manual" placeholder="Search upgrades, trade, planets…" maxlength="80" autocomplete="off">
        ${state ? `<div class="manual-links jump-links">${shortcut(["ship-upgrades", "Upgrades"])}${shortcut(["ship-supplies", "Supplies"])}${shortcut(["ship-overview", "Ship & repair"])}</div>` : ""}
        <div class="manual-list" aria-live="polite"></div>
      </div>`;
    const input = dialog.querySelector("input");
    input.value = query;
    const filter = () => {
      query = input.value;
      dialog.querySelector(".manual-list").innerHTML = topicList(findTopics(query));
    };
    filter();
    input.addEventListener("input", filter);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") dialog.querySelector("[data-topic]")?.click();
    });
    dialog.scrollTop = listTop;
    if (selected) dialog.querySelector(`[data-topic="${selected}"]`)?.focus({ preventScroll: true });
  }

  function detail(id) {
    const topic = topics.find((t) => t.id === id);
    if (!topic) return list();
    selected = id;
    dialog.innerHTML = bar(true) + article(topic, state);
    dialog.scrollTop = 0;
    dialog.querySelector("article h2").focus({ preventScroll: true });
  }
  dialog.addEventListener("click", (event) => {
    const item = event.target.closest("button");
    if (item?.hasAttribute("data-dismiss")) dialog.close();
    else if (item?.hasAttribute("data-topics")) list();
    else if (item?.dataset.topic) {
      listTop = dialog.scrollTop;
      detail(item.dataset.topic);
    } else if (item?.dataset.open) {
      dialog.close();
      navigate(item.dataset.open);
    } else if (event.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      )
        dialog.close();
    }
  });
  dialog.addEventListener("close", changed);
  return (id, game) => {
    if (dialog.open) return;
    state = game;
    query = "";
    selected = null;
    listTop = 0;
    if (id) detail(id);
    else list();
    dialog.showModal();
    changed();
  };
}
