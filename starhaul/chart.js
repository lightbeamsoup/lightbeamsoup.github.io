import { rate, loadList } from "./cargo-panel.js?v=15";
import { defensesAt } from "./defenses.js?v=15";
import { sectors, total, ships, number, route, plotFlight } from "./game.js?v=15";
import { planetKeys } from "./colonies.js?v=15";
import { port } from "./ports.js?v=10";
import { region, wormhole } from "./regions.js";
import { gateNetwork } from "./courses.js?v=15";
import { gateTurns } from "./gates.js?v=15";
import { observationLabel } from "./intel.js?v=10";
import { icon } from "./icons.js";
import { planetIcon } from "./creation.js";

// Never use the trade specialization as a proxy for a planet. A charted
// sector gets a planet only when the report contains a real settled orbit.
function sectorSprite(id) {
  const first = planetKeys(state.planets, id)[0];
  if (first) return planetIcon(state.planets[first].worldClass) + ".png";
  const dock = port(id);
  if (dock === "hub") return "planet-station.png";
  if (dock === "base") return "bastion.svg";
  if (dock === "trade") return "commercial.svg";
  if (sectors[id].kind === "belt") return "planet-belt.png";
  return state.outposts?.[id] ? "outpost.png" : "waypoint.svg";
}

export const planet = (id, known = true) =>
  !known ? '<span class="mystery">?</span>' : `<img alt="" src="assets/${sectorSprite(id)}">`;

export function panorama(id) {
  const sprite = sectorSprite(id);
  const variant = sectors[id].kind;
  return `<div class="sector-scene trade-${variant}" style="--sky:${(id * 17) % 100}% ${(id * 31) % 100}%">
    ${sprite === "waypoint.svg" ? "" : planet(id)}
    ${port(id) ? '<img class="shuttle" src="assets/hauler.png" alt="">' : ""}
    ${variant === "belt" ? '<img class="debris" src="assets/planet-belt.png" alt="">' : ""}
  </div>`;
}

export const $ = (sel) => document.querySelector(sel);
const field = $("#field"),
  nodes = $("#nodes"),
  chart = $("#chart");
const dots = [...Array(55)]
  .map(
    (_, i) =>
      `<i style="left:${(i * 713) % 97}%;top:${(i * i * 302) % 103}%;animation-delay:-${i * 0.31}s"></i>`,
  )
  .join("");
$("#space").innerHTML = dots;
let state,
  selected,
  zoom = 1,
  center = { x: 0, y: 0 },
  renderedCenter,
  dragged = false,
  legend = false;
const coords = new Map();
const factor = () => Math.min(chart.clientWidth / 985, chart.clientHeight / 765, 1.45) * zoom;
const clamp = (v, b) => Math.max(-b, Math.min(b, v));
const small = () => chart.clientWidth < 600;
function position() {
  const f = factor();
  const sx = chart.clientWidth / 2 - center.x * f;
  const sy = chart.clientHeight / 2 - center.y * f - 8;
  nodes.style.transform = `translate(${Math.round(sx)}px,${Math.round(sy)}px)`;
  $("#space").style.transform = `translate(${-center.x * 0.015}px,${-center.y * 0.015}px)`;
}
const services = { hub: "Star dock", trade: "Trading port", base: "Military base" };
const hazards = {
  safe: "Safe",
  frontier: "Moderate risk",
  calm: "Calm · Low risk",
  hot: "Hot · High risk",
};
// Two interlocking pixel arms circle a dark aperture. The same glyph serves
// both ends so a shortcut never reads as another permanent jump lane.
const arm = `
  <path fill="#8461ff" d="M1 9H0V7H1V5H2V4H4V3H6V2H11V3H14V5H16V8H14V10H12V7H10V6H7V7H5V8H3V11H1Z"/>
  <path fill="#f7a6ff" d="M1 8V6H2V5H3V4H5V3H10V4H7V5H5V6H3V8Z"/>
  <path fill="#6dd8ff" d="M5 7V6H7V5H11V6H13V7H14V10H12V8H11V7H9V6H7V7Z"/>
  <path fill="#faffff" d="M10 6H12V7H13V9H12V8H11V7H10ZM14 0H15V1H16V2H15V3H14V2H13V1H14Z"/>`;
const vortex = `<svg class="vortex" aria-hidden="true" viewBox="0 0 18 18" shape-rendering="crispEdges">
  <path fill="#0b0827" d="M1 6H3V4H15V6H17V12H15V14H3V12H1Z"/>
  ${arm}<g transform="rotate(180 9 9)">${arm}</g></svg>`;
export const wormholeIcon = () => vortex;
// A mint ring with amber pylons identifies a constructed planetary link.
export const planetGateIcon = () =>
  `<svg class="vortex planet-vortex" aria-hidden="true" viewBox="0 0 18 18" shape-rendering="crispEdges">
    <path fill="#147e7d" d="M5 1H13V3H15V5H17V13H15V15H13V17H5V15H3V13H1V5H3V3H5Z"/>
    <path fill="#6cf4ce" d="M6 2H12V4H14V6H16V12H14V14H12V16H6V14H4V12H2V6H4V4H6Z"/>
    <path fill="#0d2c46" d="M6 5H12V6H13V12H12V13H6V12H5V6H6Z"/>
    <path fill="#fdd373" d="M0 7H5V11H0ZM13 7H18V11H13ZM7 0H11V3H7ZM7 15H11V18H7Z"/>
    <path fill="#e2fffb" d="M8 6H10V8H12V10H10V12H8V10H6V8H8Z"/>
  </svg>`;
const bossPin = (stale) =>
  `<span class="boss-pin${stale ? " stale" : ""}" aria-hidden="true">${icon("crosshair", 16)}</span>`;
const riskIcon = (danger) =>
  danger === "calm" || danger === "hot" ? `<span class="risk ${danger}" aria-hidden="true"></span>` : "";
const sectorSize = { hub: 88, trade: 68, base: 78, belt: 78, empty: 42 };
const badge = (asset) => `<img alt="" src="assets/${asset}.png">`;
const serviceIcon = (type) => (type ? badge("map-" + type) : icon("pickaxe", 14));
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function elapsed(at) {
  if (!Number.isFinite(at)) return "";
  const mins = Math.max(0, Math.floor(((state.serverTime ?? Date.now()) - at) / 60000));
  if (mins < 60) return mins ? mins + "m" : "<1m";
  return mins < 1440 ? Math.floor(mins / 60) + "h" : Math.floor(mins / 1440) + "d";
}

// Compute distances along charted lanes once per map, excluding voluntary
// wormhole passages. Scanned islands may have no known route from the ship.
function jumpDistances(start, mapped) {
  const distances = new Map([[start, 0]]);
  for (const [id, steps] of distances) {
    for (const next of sectors[id].links) {
      if (mapped.has(next) && !distances.has(next)) distances.set(next, steps + 1);
    }
  }
  return distances;
}
const jumps = (count) => count + (count === 1 ? " jump" : " jumps");

// Uncharted neighbors can be marked with a known boss lead. Never infer
// other contacts from the online list or the moving civilian schedules.
function sectorDetails(id, known, here, { mapped, shared, friends, distances, steps, network, usedGates }) {
  const name = known ? sectors[id].name : "Uncharted";
  const lines = [name + " · Sector " + number(id)];
  if (!known) return { name, lines };
  const type = port(id),
    report = state.intel?.[id];
  const area = region(id),
    exit = wormhole(id);
  const links = network.get(id) ?? [];
  const plotted = links.filter((link) => usedGates.has(link.from));
  const crossing =
    exit && Math.abs(steps.get(id) - steps.get(exit)) === 1 && !plotted.some((link) => link.target === exit);
  const inbound = crossing && steps.get(id) > steps.get(exit);
  const site = state.outposts?.[id];
  const worlds = planetKeys(state.planets, id).map((key) => state.planets[key]);
  const fortified = worlds.some((c) => defensesAt(c).total > 0);
  const pilots = new Set(report?.pilots);
  if (here) for (const other of state.online) if (other.sector === id) pilots.add(other.name);
  pilots.delete(state.name);
  const allies = [...pilots].filter((pilot) => friends.has(pilot));
  const rivals = [...pilots].filter((pilot) => !friends.has(pilot));
  const traffic = state.traffic?.[id] || [];
  const danger = here ? state.hostile?.name : report?.enemy || (state.threats.includes(id) ? "Raider" : "");
  const method = report?.method;
  const survey = !here && ["scan", "probe", "relay"].includes(method) ? method : "";
  const distance = distances.has(id) ? jumps(distances.get(id)) + " by lane" : "No known lane route";
  lines.push(
    [
      services[type] || (sectors[id].kind === "belt" ? "Mining belt" : "Open space"),
      here ? "Your ship" : distance,
      shared.has(id) && "Shared chart",
    ]
      .filter(Boolean)
      .join(" · "),
    area.name + " · " + hazards[area.danger],
  );
  if (exit) {
    const destination = mapped.has(exit) ? sectors[exit].name : "Uncharted";
    const direction = inbound ? " from " : " → ";
    lines.push(
      (crossing ? "Plotted wormhole" : "Wormhole") + direction + destination + " · Sector " + number(exit),
    );
    const legs = mapped.has(exit) ? route({ sector: id }, exit, state.chart).length - 1 : 0;
    if (legs > 0) lines.push("Between endpoints · " + jumps(legs) + " by lane");
  }
  for (const { from, fromName, toName, target, depart, arrive } of links) {
    const direction = depart ? (arrive ? " ↔ " : " → ") : " ← ";
    lines.push(
      (usedGates.has(from) ? "Plotted planetary wormhole" : "Planetary wormhole") +
        " · " +
        (fromName ?? name) +
        direction +
        (toName ?? sectors[target].name) +
        " #" +
        target +
        (depart ? " · " + gateTurns + " turns" : " · Arrival only"),
    );
  }
  if (method === "relay") lines.push(observationLabel(report, state.serverTime));
  else if (!here && report) {
    const when = Number.isFinite(report.at) ? new Date(report.at).toUTCString().slice(5, 22) + " UTC" : "";
    lines.push("Last report · " + when, observationLabel(report, state.serverTime));
  } else if (!here) lines.push(danger || traffic.length ? "Last known contacts" : "No sector survey yet");
  if (danger) lines.push("Hostile · " + danger);
  if (allies.length) lines.push("Friendly · " + allies.join(", "));
  if (rivals.length) lines.push("Rivals · " + rivals.join(", "));
  if (traffic.length) lines.push("Civilian · " + traffic.map((ship) => ship.name).join(", "));
  if (site) lines.push(site.name + " · " + site.owner);
  if (worlds.length) {
    lines.push(worlds.length + (worlds.length === 1 ? " colony" : " colonies"));
    for (const c of worlds)
      lines.push(c.name + " · " + c.owner + (defensesAt(c).total > 0 ? " · Fortified" : ""));
  }
  return {
    name,
    lines,
    type,
    risk: area.danger,
    exit,
    crossing,
    inbound,
    links,
    plotted,
    site,
    colonies: worlds.length,
    fortified,
    survey,
    danger,
    age: elapsed(report?.at),
    allied: allies.length,
    rival: rivals.length,
    civilians: traffic.length,
  };
}

function markers(info, here, detailed, compact) {
  const { allied, rival, civilians, danger, site, colonies, fortified, survey, age } = info;
  const contacts = [
    !here && danger && `<span class="hostile-contact">${badge("raider")}</span>`,
    allied &&
      `<span class="ally-contact">${icon("users", 14)}${compact && allied === 1 ? "" : allied}</span>`,
    rival &&
      `<span class="rival-contact">${icon("crosshair", 14)}${compact && rival === 1 ? "" : rival}</span>`,
    civilians &&
      (detailed || !compact || !(danger || allied || rival)) &&
      `<span class="civilian-contact">${badge("traffic-badge")}${civilians > 1 ? civilians : ""}</span>`,
  ].filter(Boolean);
  let marks = "";
  if (here && danger) marks += '<img class="raider" src="assets/raider.png" alt="">';
  if (contacts.length) {
    const dated = !here && survey !== "relay";
    const clock = dated
      ? `<span class="report-age">${icon("clock-3", 12)}${!compact && contacts.length < 3 ? escape(age) : ""}</span>`
      : "";
    marks += `<span class="map-contacts ${dated ? "ghost" : ""}">${clock}${contacts.join("")}</span>`;
  }
  if (survey)
    marks += `<span class="survey-mark">${icon(survey === "relay" ? "radio" : survey === "probe" ? "satellite-dish" : "radar", 14)}</span>`;
  if (site)
    marks += `<span class="site-mark">${badge(site.type === "mine" ? "rig-badge" : "post-badge")}</span>`;
  if (colonies)
    marks += `<span class="colony-mark">${fortified ? badge("defense-badge") : icon("orbit", 14)}${colonies}</span>`;
  return marks;
}

function gateMark(info, f) {
  const { exit } = info;
  const first = info.plotted?.[0] ?? info.links?.[0];
  if (!first && !exit) return "";
  let gateLabel = "";
  if (f >= 0.85) {
    if (first && !info.crossing) {
      const arrow = first.depart ? (first.arrive ? "↔" : "→") : "←";
      const count = info.links.length > 1 ? " +" + (info.links.length - 1) : "";
      gateLabel = `<b>${arrow} ${number(first.target)}${count}</b>`;
    } else gateLabel = `<b>${info.inbound ? "←" : "→"} ${number(exit)}</b>`;
  }
  return `<span class="wormhole-mark${first ? " planetary" : ""}">${exit ? vortex : ""}${first ? planetGateIcon() : ""}${gateLabel}</span>`;
}

function chartNode(id, f, scale, chartData) {
  const p = state.player,
    s = sectors[id];
  const known = chartData.mapped.has(id),
    here = id === p.sector,
    target = id === selected;
  const info = sectorDetails(id, known, here, chartData);
  const { name, lines, type, survey, risk, exit } = info;
  const boss = chartData.reports.get(id);
  if (boss)
    lines.splice(
      1,
      0,
      here && state.hostile?.boss
        ? "Boss raider · " + state.hostile.name
        : "Boss report · " +
            boss.name +
            " · " +
            elapsed(boss.at) +
            " ago" +
            (boss.stale ? " · May have moved" : ""),
    );
  const rank = known ? (state.cargoPins?.findIndex((offer) => offer.id === id) ?? -1) : -1;
  const offer = rank >= 0 && state.cargoPins[rank];
  if (offer) lines.splice(1, 0, "Cargo #" + (rank + 1) + " · Est. " + rate(offer), loadList(offer));
  const base = !known ? 42 : info.colonies ? 68 : sectorSize[type || s.kind];
  const radius = here ? 52 : Math.min(base / 2, 38);
  const detailed = here || target,
    showName = detailed || f > 0.31;
  const overview = f < 0.27 && !detailed;
  const classes = [
    "node",
    known ? s.kind : "unknown",
    known && chartData.shared.has(id) && "shared",
    (exit || info.links?.length) && "passage",
    (info.crossing || info.plotted?.length) && "crossing",
    survey,
    info.danger && "dangerous",
    here && "here",
    target && "target",
    overview && "overview",
    offer && "cargo-port",
  ];
  const service = type || (s.kind === "belt" ? "mine" : "empty");
  const label = known
    ? `<span class="node-label port-${service}">
    ${showName ? `<span class="map-name">${here ? icon("map-pin", 14) : ""}${name}${riskIcon(risk)}</span>` : ""}
    ${
      overview && (info.site || info.colonies || service === "empty")
        ? `<span class="map-port">${planet(id)}</span>`
        : service === "empty"
          ? ""
          : `<span class="map-port">${serviceIcon(type)}${f >= 0.62 ? services[type] || "Mining belt" : ""}${!showName ? riskIcon(risk) : ""}</span>`
    }
  </span>`
    : "";
  return `<button class="${classes.filter(Boolean).join(" ")}" data-id="${id}" aria-label="${escape(lines.join("\n"))}"
    style="left:${s.x * f}px;top:${s.y * f}px;--sprite:${base * scale}px;--offset:${(here ? 56 : radius + 8) * scale}px;--edge:${radius * scale}px;--ring:${104 * scale}px;--unit:${scale}">
    ${here ? '<span class="reticle"></span>' : ""}
    ${overview && known ? "" : planet(id, known)}
    ${here ? `<img src="assets/${ships[p.ship].asset}.png" class="craft" alt="">` : ""}
    ${known && !overview ? markers(info, here, detailed, f < 0.62) : ""}
    ${boss ? bossPin(boss.stale) : ""}
    ${gateMark(info, f)}
    ${label}
    ${offer ? `<span class="port-rank" aria-hidden="true">${rank + 1}</span>` : ""}
    </button>`;
}

function legendKey() {
  const row = (symbol, text) => `<div><span>${symbol}</span>${text}</div>`;
  return `<div class="key" tabindex="0" aria-label="Galaxy map legend">
    <h3>Regions &amp; passages</h3>
    ${row(riskIcon("calm"), "Calm · Low risk")}${row(riskIcon("hot"), "Hot · High risk")}
    ${row(vortex, "Wormhole")}${row(planetGateIcon(), "Planetary link")}
    ${row("<i></i>", "Jump route")}${row(bossPin(false), "Boss report")}
    <p>Pink rings mark plotted crossings. Mint lines trace planetary links at ${gateTurns} turns each. Hover or hold to see exits and the age of boss reports.</p>
    <h3>Facilities</h3>
    ${Object.entries(services)
      .map(([key, label]) => row(serviceIcon(key), label))
      .join("")}
    ${row('<img src="assets/waypoint.svg" alt="">', "Open space")}
    ${row(badge("class-temperate"), "Settled planet")}
    ${row('<b class="port-rank">1</b>', "Cargo buyer")}
    <p>Mint pins rank your top three ports by estimated cargo profit per turn. Open Cargo to filter or hide them.</p>
    ${row(icon("pickaxe", 16), "Mining belt")}${row(badge("rig-badge"), "Asteroid mine")}
    ${row(badge("post-badge"), "Trading post")}${row(icon("orbit", 16) + "3", "Colony count")}
    ${row(badge("defense-badge"), "Fortified colony")}
    <h3>Contacts</h3>
    ${row(badge(ships[state.player.ship].asset), "Your ship")}${row(badge("raider"), "Hostile ship")}
    ${row('<b class="ally-contact">' + icon("users", 16) + "</b>", "Friendly pilot")}
    ${row('<b class="rival-contact">' + icon("crosshair", 16) + "</b>", "Rival pilot")}
    ${row(badge("traffic-badge"), "Civilian ship")}${row(icon("clock-3", 15), "Last sighting")}
    ${row('<b class="relay">' + icon("radio", 16) + "</b>", "Live sector")}
    <p>Dashed contact badges show past sightings. Hover or hold a sector for its report time.</p>
    <h3>Navigation</h3>
    ${row('<b class="probe">' + icon("satellite-dish", 16) + "</b>", "Probed")}
    ${row('<b class="scan">' + icon("radar", 16) + "</b>", "Scanned")}
    ${row('<b class="shared-ring"></b>', "Shared chart")}${row("?", "Uncharted")}
  </div>`;
}

function drawLegend() {
  const box = $("#legend");
  if (!box.childElementCount)
    box.innerHTML = `<button data-do="legend" aria-expanded="false">${icon("map", 16)}Legend ${icon("chevron-down", 14)}</button>`;
  box.querySelector("button").setAttribute("aria-expanded", String(legend));
  if (legend && box.dataset.ship !== String(state.player.ship)) {
    box.querySelector(".key")?.remove();
    box.dataset.ship = state.player.ship;
  }
  if (legend && !box.querySelector(".key")) box.insertAdjacentHTML("beforeend", legendKey());
  if (!legend) box.querySelector(".key")?.remove();
}

// Keep a margin around the viewport for labels and smooth drags. The route
// always uses the entire chart, even when most sectors are off screen.
const panMargin = 144;
function render() {
  if (!state) return;
  hideTip();
  const p = state.player,
    current = p.sector,
    mapped = new Set(state.chart),
    shared = new Set(state.social.shared),
    friends = new Set(state.social.friends);
  const visible = new Set(mapped);
  const edges = [];
  const f = factor();
  const size = Math.max(0.09, Math.min(1.5, Math.pow(f, 0.78)));
  const scale = small() ? Math.min(0.92, size) : size;
  const { path, gateLegs } = plotFlight(p, selected, state.chart, state.gates);
  const steps = new Map(path.map((id, i) => [id, i]));
  const usedGates = new Set(Object.values(gateLegs ?? {}).flatMap(({ from, to }) => [from, to]));
  const reports = new Map((state.bossReports ?? []).map((report) => [report.sector, report]));
  if (state.hostile?.boss) reports.set(current, state.hostile);
  const chartData = {
    mapped,
    shared,
    friends,
    steps,
    reports,
    usedGates,
    network: gateNetwork(state.gates),
    distances: jumpDistances(current, mapped),
  };
  const width = (chart.clientWidth / 2 + 2 * panMargin) / f;
  const height = (chart.clientHeight / 2 + 2 * panMargin) / f;
  const inView = (start, end = start) =>
    Math.min(start.x, end.x) <= center.x + width &&
    Math.max(start.x, end.x) >= center.x - width &&
    Math.min(start.y, end.y) <= center.y + height &&
    Math.max(start.y, end.y) >= center.y - height;
  renderedCenter = { ...center };
  for (const id of mapped) {
    for (const dest of sectors[id].links) {
      visible.add(dest);
      if (mapped.has(dest) && id > dest) continue;
      const start = sectors[id],
        end = sectors[dest];
      const marked = Math.abs(steps.get(id) - steps.get(dest)) === 1;
      if (!marked && !inView(start, end)) continue;
      const mode = marked
        ? "follow"
        : !mapped.has(dest)
          ? "uncharted"
          : current === id || current === dest
            ? "active"
            : "explored";
      edges.push(
        `<line x1="${start.x * f}" y1="${start.y * f}" x2="${end.x * f}" y2="${end.y * f}" class="${mode}"/>`,
      );
    }
  }
  for (const [index, to] of path.entries()) {
    if (!gateLegs?.[to]) continue;
    const start = sectors[path[index - 1]];
    const end = sectors[to];
    edges.push(
      `<line class="planet-leg" x1="${start.x * f}" y1="${start.y * f}" x2="${end.x * f}" y2="${end.y * f}"/>`,
    );
  }
  const nearby = [...visible].filter(
    (id) => id === current || id === selected || steps.has(id) || inView(sectors[id]),
  );
  const labelScale = Math.max(small() || f < 0.55 ? 11 : 13, Math.min(17, 15 * scale));
  nodes.style.setProperty("--label-size", labelScale + "px");
  nodes.classList.toggle("compact", f < 0.62);
  nodes.classList.toggle("distant", f <= 0.31);
  nodes.innerHTML =
    `<svg class="lanes" width="1" height="1">${edges.join("")}</svg>` +
    nearby.map((id) => chartNode(id, f, scale, chartData)).join("");
  position();
  const surveyed = Math.max(0, mapped.size - shared.size - p.mapped.length);
  $("#progress").innerHTML =
    `<strong>${p.mapped.length}</strong> / ${total.toLocaleString("en-US")} sectors mapped${surveyed ? '<span class="survey-count"> + ' + surveyed + " surveyed</span>" : ""}${shared.size ? '<span class="shared-count"> + ' + shared.size + " shared</span>" : ""}`;
  $("#tools").innerHTML =
    `<div class="tool-group">${tool("minus", "Zoom out", zoom <= 0.12)}<button data-do="reset" title="Reset zoom">${Math.round(zoom * 100)}%</button>${tool("plus", "Zoom in", zoom >= 2.8)}</div>${tool("locate-fixed", "Center on ship")}`;
  $("#expand").innerHTML = tool(
    document.body.classList.contains("full") ? "minimize" : "maximize",
    "Toggle map view",
  );
  drawLegend();
}

// One tooltip for the entire chart, clamped inside the map even at the edges.
const tip = document.createElement("div");
tip.className = "sector-tip";
tip.setAttribute("role", "tooltip");
tip.hidden = true;
chart.append(tip);
let tipTimer;
function hideTip() {
  clearTimeout(tipTimer);
  tip.hidden = true;
}
function showTip(node, touch = false) {
  hideTip();
  if (!node) return;
  tipTimer = setTimeout(
    () => {
      if (!node.isConnected || (touch && (dragged || coords.size !== 1))) return;
      if (touch) dragged = true;
      tip.textContent = node.getAttribute("aria-label");
      tip.hidden = false;
      const rect = node.getBoundingClientRect(),
        map = chart.getBoundingClientRect();
      const left = rect.left - map.left,
        right = rect.right - map.left;
      const x = right + tip.offsetWidth + 22 < map.width ? right + 14 : left - tip.offsetWidth - 14;
      const y = rect.top - map.top + (rect.height - tip.offsetHeight) / 2;
      tip.style.left = Math.max(8, Math.min(x, map.width - tip.offsetWidth - 8)) + "px";
      tip.style.top = Math.max(8, Math.min(y, map.height - tip.offsetHeight - 8)) + "px";
    },
    touch ? 410 : 250,
  );
}
function tool(action, hint, disabled = false) {
  return `<button title="${hint}" aria-label="${hint}" data-do="${action}" ${disabled ? "disabled" : ""}>${icon(action, 19)}</button>`;
}
export function setChart(next, id, focus = false) {
  const old = state?.player.sector;
  state = next;
  selected = id;
  const transit =
    old &&
    old !== state.player.sector &&
    gateNetwork(state.gates)
      .get(old)
      ?.some((link) => link.depart && link.target === state.player.sector);
  const crossing = transit || (old && wormhole(old) === state.player.sector);
  if (focus || old !== state.player.sector) {
    const s = sectors[focus ? id : state.player.sector];
    const nearby = Math.hypot(center.x - s.x, center.y - s.y) * factor() < chart.clientWidth;
    center = { x: s.x, y: s.y };
    nodes.classList.toggle("flying", nearby && !crossing);
  }
  render();
  if (old && old !== state.player.sector) {
    const s = sectors[old],
      e = sectors[state.player.sector];
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const craft = $(".craft");
      const gate = crossing && $(transit ? ".here .planet-vortex" : ".here .wormhole-mark .vortex");
      const start = gate ? gate.getBoundingClientRect() : null;
      const end = craft.getBoundingClientRect();
      const x = start ? start.x - end.x + (start.width - end.width) / 2 : (s.x - e.x) * factor();
      const y = start ? start.y - end.y + (start.height - end.height) / 2 : (s.y - e.y) * factor();
      craft.animate(
        [
          { translate: `${x}px ${y}px`, filter: "brightness(3)", scale: start ? 0.3 : 1 },
          { translate: "0 0", scale: 1 },
        ],
        { duration: 520, easing: "ease-out" },
      );
    }
  }
}
function magnify(v, x = 0, y = 0) {
  const old = factor();
  zoom = Math.max(0.12, Math.min(2.8, v));
  const diff = 1 / old - 1 / factor();
  center.x = clamp(center.x + x * diff, 4550);
  center.y = clamp(center.y + y * diff, 3500);
  nodes.classList.remove("flying");
  render();
}
export function mapControl(action) {
  if (["plus", "minus", "reset"].includes(action))
    magnify(action === "reset" ? 1 : zoom * (action === "plus" ? 1.25 : 0.8));
  if (action === "legend") {
    legend = !legend;
    drawLegend();
  }
  if (action === "maximize" || action === "minimize") {
    document.body.classList.toggle("full");
    render();
  }
  if (action === "locate-fixed") {
    zoom = 1;
    setChart(state, state.player.sector, true);
  }
}
export function initChart(select) {
  new ResizeObserver(() => render()).observe(chart);
  field.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const rect = field.getBoundingClientRect();
      magnify(
        zoom * Math.exp(clamp(-e.deltaY * 0.002, 0.22)),
        e.clientX - rect.left - rect.width / 2,
        e.clientY - rect.top - rect.height / 2,
      );
    },
    { passive: false },
  );
  field.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse" || coords.size) return;
    const node = e.target.closest("[data-id]");
    if (node && !node.contains(e.relatedTarget)) showTip(node);
  });
  field.addEventListener("pointerout", (e) => {
    const node = e.target.closest("[data-id]");
    if (node && !node.contains(e.relatedTarget)) hideTip();
  });
  field.addEventListener("focusin", (e) => {
    if (e.target.matches("[data-id]:focus-visible")) showTip(e.target);
  });
  field.addEventListener("focusout", hideTip);
  field.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    hideTip();
    if (!coords.size) dragged = false;
    if (e.pointerType === "touch") showTip(e.target.closest("[data-id]"), true);
    coords.set(e.pointerId, [e.clientX, e.clientY]);
    nodes.classList.remove("flying");
  });
  field.addEventListener("pointermove", (e) => {
    const last = coords.get(e.pointerId);
    if (!last) return;
    const dx = e.clientX - last[0],
      dy = e.clientY - last[1];
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    hideTip();
    dragged = true;
    field.setPointerCapture(e.pointerId);
    if (coords.size === 2) {
      const other = [...coords.entries()].find(([key]) => key !== e.pointerId)[1];
      const before = Math.hypot(other[0] - last[0], other[1] - last[1]);
      if (before > 1) magnify((zoom * Math.hypot(other[0] - e.clientX, other[1] - e.clientY)) / before);
    } else {
      const f = factor();
      center.x = clamp(center.x - dx / f, 4550);
      center.y = clamp(center.y - dy / f, 3500);
      if (Math.hypot(center.x - renderedCenter.x, center.y - renderedCenter.y) * f > panMargin) render();
      else position();
    }
    coords.set(e.pointerId, [e.clientX, e.clientY]);
  });
  for (const event of ["pointerup", "pointercancel", "pointerleave"])
    field.addEventListener(event, (e) => {
      hideTip();
      coords.delete(e.pointerId);
    });
  field.addEventListener("click", (e) => {
    if (dragged && e.detail) return;
    const node = e.target.closest("[data-id]");
    if (node) {
      if (document.body.classList.contains("full")) mapControl("minimize");
      select(Number(node.dataset.id));
    } else select(state.player.sector);
  });
}
