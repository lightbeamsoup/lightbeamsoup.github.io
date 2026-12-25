import { relayLink } from "./relay-panel.js?v=11";
import { button, img, money } from "./ui.js";
import { icon } from "./icons.js";
import {
  armor,
  capacity,
  cargoCount,
  daily,
  rangeFor,
  goods,
  scannerPrice,
  ships,
  upgrades,
  upgradeCost,
} from "./game.js?v=11";
import { fighterCap, fighterRating } from "./escorts.js?v=10";
import { port } from "./ports.js?v=10";
import { escortPanel, gates, shipButton } from "./flight-panel.js?v=11";
import {
  repairPanel,
  isBase,
  isYard,
  portBanner,
  routeLink,
  stockPanel,
  surveyPanel,
} from "./services.js?v=11";

export const shipSections = {
  overview: ["Overview", "rocket", "fuel"],
  upgrades: ["Upgrades", "wrench", "upgrades"],
  supplies: ["Supplies", "boxes", "supply"],
  fleet: ["Fleet", "orbit", "upgrades"],
  sensors: ["Sensors", "radar", "navigation"],
};

export function serviceShortcuts(id) {
  const link = (section, label, asset, local) =>
    button(
      "ship-" + section,
      img(asset) + `<span>${label}${local ? "" : icon("route", 13)}</span>`,
      "secondary",
    );
  return `<div class="ship-links" role="group" aria-label="Ship services">
    ${link("overview", "Ship & repair", "ship", true)}
    ${link("upgrades", "Upgrades", "map-yard", isYard(id))}
    ${link("supplies", "Supplies", "fighters", isBase(id))}
  </div>`;
}

function serviceAccess(state, kind) {
  const id = state.player.sector;
  const here = kind === "yard" ? isYard(id) : isBase(id);
  if (!here) {
    const name = kind === "yard" ? "a star dock" : "a military base or star dock";
    const route = routeLink(state, kind);
    return `<div class="service-route"><p>Available at ${name}. ${route ? "Select a port to plot the route." : "Explore nearby sectors to find a route."}</p>${route}</div>`;
  }
  return state.hostile
    ? `<div class="service-route"><p>A raider is blocking service here. Fight or evade to dock.</p>${button("combat", "Review encounter", "secondary wide")}</div>`
    : "";
}

function upgradeList(state) {
  const p = state.player;
  const canInstall = isYard(p.sector) && !state.hostile;
  const stats = {
    hold: [capacity(p), capacity(p) + 10, "cargo slots"],
    drive: [rangeFor(p), rangeFor(p) + 1, "jumps of probe range"],
    plating: [armor(p), armor(p) + 2, "armor"],
  };
  function install(part, cost) {
    const short = cost - p.credits;
    return `<div class="install">${button("upgrade-" + part, (canInstall ? "Install · " : "") + money(cost), "secondary", !canInstall || short > 0)}
      ${short > 0 ? `<small>${money(short)} short</small>` : ""}</div>`;
  }
  return `${serviceAccess(state, "yard")}
    <p class="fleet-note">Upgrades apply to every ship you fly.</p>
    ${Object.entries(upgrades)
      .map(([key, [label]]) => {
        const level = p[key] ?? 0;
        const [now, next, unit] = stats[key];
        const change = level === 3 ? now + " " + unit : now + " → " + next + " " + unit;
        const rating = fighterRating(p);
        const strength =
          key === "plating"
            ? `<small>${rating}%${level === 3 ? "" : " → " + (rating + 5) + "%"} fighter rating</small>`
            : "";
        return `<div class="row upgrade">
        <div><b>${label}</b> <span class="ship-level">Lv ${level}/3</span><small>${change}</small>${strength}</div>
        ${level === 3 ? '<span class="fitted">Max level</span>' : install(key, upgradeCost(level))}
      </div>`;
      })
      .join("")}
    <div class="row upgrade"><div><b>Sector scanner</b><small>Scan all neighbors for 1 turn</small></div>
    ${p.scanner ? button("ship-sensors", "Open sensors", "secondary") : install("scanner", scannerPrice)}</div>
    ${button("ship-fleet", icon("rocket", 16) + "Compare ships", "link wide")}`;
}

function fleet(state) {
  const p = state.player;
  return `${serviceAccess(state, "yard")}
    <p class="fleet-note">Ships you own stay in your hangar. Stats include your upgrades.</p>
    ${ships
      .map(
        (s, i) => `<div class="ship-row row">${img(s.asset)}<div><b>${s.name}</b> · ${s.role}
    <small>${s.hold + p.hold * 10} cargo · ${s.turns} turn${s.turns === 1 ? "" : "s"} / jump</small>
    <small>${s.berths} berths · ${armor(p, s)} armor · ${fighterCap(i)} fighters · ${fighterRating({ ...p, ship: i })}% rating</small></div>
    ${shipButton(state, i, isYard(p.sector))}</div>`,
      )
      .join("")}
    ${button("ranks", "View flagship ranks", "link wide")}`;
}

function overview(state, ferry) {
  const p = state.player;
  return `${repairPanel(state)}
    <p class="muted">${state.turns} of ${daily} turns left. ${ships[p.ship].turns} per jump. Wormholes cost 1 extra turn. Resets at midnight UTC.</p>
    ${escortPanel(p, isYard(p.sector))}
    <div class="ship-more">${button("guide-supply", "How escorts work", "link")}${button("ship-supplies", "Get fighters", "link")}</div>
    ${gates(state)}
    ${ferry()}
    <h3>Cargo · ${cargoCount(p)} / ${capacity(p)}</h3>
    ${goods.map((item, i) => `<p class="row">${item}<b>${p.cargo[i]}</b></p>`).join("")}
    ${port(p.sector) ? button("trade", "Trade cargo", "secondary wide") : ""}`;
}

export function shipPanel(state, section, ferry) {
  const controls = Object.entries(shipSections)
    .map(
      ([key, [title, symbol]]) =>
        `<button data-do="ship-${key}" aria-pressed="${section === key}">${icon(symbol, 18)}${title}</button>`,
    )
    .join("");
  const panel = {
    overview: () => overview(state, ferry),
    upgrades: () => upgradeList(state),
    supplies: () => serviceAccess(state, "base") + stockPanel(state),
    fleet: () => fleet(state),
    sensors: () => relayLink(state) + surveyPanel(state) + gates(state),
  };
  return `<div class="ship-tabs" role="group" aria-label="Ship menu">${controls}</div>
    ${portBanner(state.player)}
    ${panel[section]()}`;
}
