import { defensesAt } from "./defenses.js?v=6";
import { sectors, total, ships, number, route } from "./game.js?v=6";
import { planetKeys } from "./colonies.js?v=6";
import { port } from "./ports.js?v=6";
import { observationLabel } from "./intel.js";
import { icon } from "./icons.js";

export const planet = (id, known = true) =>
  !known ? '<span class="mystery">?</span>' : `<img alt="" src="assets/${"planet-" + sectors[id].kind}.png">`;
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
const services = { hub: "Hub", trade: "Trading port", yard: "Shipyard", base: "Military base" };
const sectorSize = { haven: 78, purple: 118, station: 82, ice: 58, lava: 67, green: 61, belt: 78 };
const badge = (asset) => `<img alt="" src="assets/${asset}.png">`;
const serviceIcon = (type) => (type ? badge("map-" + type) : icon("pickaxe", 14));
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function elapsed(at) {
  if (!Number.isFinite(at)) return "";
  const mins = Math.max(0, Math.floor(((state.serverTime ?? Date.now()) - at) / 60000));
  if (mins < 60) return mins ? mins + "m" : "&lt;1m";
  return mins < 1440 ? Math.floor(mins / 60) + "h" : Math.floor(mins / 1440) + "d";
}

// Uncharted neighbors get only their public sector number. Never infer remote
// ship positions from the online list or the moving civilian schedules.
function sectorDetails(id, known, here, shared, friends) {
  const name = known ? sectors[id].name : "Uncharted";
  const lines = [name + " · Sector " + number(id)];
  if (!known) return { name, lines };
  const type = port(id),
    report = state.intel?.[id];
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
  const survey = !here && (method === "scan" || method === "probe") ? method : "";
  lines.push(
    [services[type] || "Mining belt", here && "Your ship", shared && "Shared chart"]
      .filter(Boolean)
      .join(" · "),
  );
  if (!here && report) {
    const when = Number.isFinite(report.at) ? new Date(report.at).toUTCString().slice(5, 22) + " UTC" : "";
    lines.push("Last report · " + when, observationLabel(report, state.serverTime));
  } else if (!here) lines.push(danger || traffic.length ? "Last known contacts" : "No report yet");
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
    const clock = !here
      ? `<span class="report-age">${icon("clock-3", 12)}${!compact && contacts.length < 3 ? age : ""}</span>`
      : "";
    marks += `<span class="map-contacts ${here ? "" : "ghost"}">${clock}${contacts.join("")}</span>`;
  }
  if (survey)
    marks += `<span class="survey-mark">${icon(survey === "probe" ? "satellite-dish" : "radar", 14)}</span>`;
  if (site)
    marks += `<span class="site-mark">${badge(site.type === "mine" ? "rig-badge" : "post-badge")}</span>`;
  if (colonies)
    marks += `<span class="colony-mark">${fortified ? badge("defense-badge") : icon("orbit", 14)}${colonies}</span>`;
  return marks;
}

function chartNode(id, f, scale, mapped, shared, friends) {
  const p = state.player,
    s = sectors[id];
  const known = mapped.has(id),
    here = id === p.sector,
    target = id === selected;
  const info = sectorDetails(id, known, here, shared.has(id), friends);
  const { name, lines, type, survey } = info;
  const base = known ? sectorSize[s.kind] : 42;
  const radius = here ? 52 : Math.min(base / 2, 38);
  const detailed = here || target,
    showName = detailed || f > 0.31;
  const overview = f < 0.27 && !detailed;
  const classes = [
    "node",
    known ? s.kind : "unknown",
    shared.has(id) && "shared",
    survey,
    info.danger && "dangerous",
    here && "here",
    target && "target",
    overview && "overview",
  ];
  const service = type || "mine";
  const label = known
    ? `<span class="node-label port-${service}">
    ${showName ? `<span class="map-name">${here ? icon("map-pin", 14) : ""}${name}</span>` : ""}
    <span class="map-port">${serviceIcon(type)}${f >= 0.62 ? services[type] || "Mining belt" : ""}</span>
  </span>`
    : "";
  return `<button class="${classes.filter(Boolean).join(" ")}" data-id="${id}" aria-label="${escape(lines.join("\n"))}"
    style="left:${s.x * f}px;top:${s.y * f}px;--sprite:${base * scale}px;--offset:${(here ? 56 : radius + 8) * scale}px;--edge:${radius * scale}px;--ring:${104 * scale}px;--unit:${scale}">
    ${here ? '<span class="reticle"></span>' : ""}
    ${planet(id, known)}
    ${here ? `<img src="assets/${ships[p.ship].asset}.png" class="craft" alt="">` : ""}
    ${known && !overview ? markers(info, here, detailed, f < 0.62) : ""}
    ${label}
    </button>`;
}

function legendKey() {
  const row = (symbol, text) => `<div><span>${symbol}</span>${text}</div>`;
  return `<div class="key" tabindex="0" aria-label="Galaxy map legend">
    <h3>Facilities</h3>
    ${Object.entries(services)
      .map(([key, label]) => row(serviceIcon(key), label))
      .join("")}
    ${row(icon("pickaxe", 16), "Mining belt")}${row(badge("rig-badge"), "Asteroid mine")}
    ${row(badge("post-badge"), "Trading post")}${row(icon("orbit", 16) + "3", "Colony count")}
    ${row(badge("defense-badge"), "Fortified colony")}
    <h3>Contacts</h3>
    ${row(badge(ships[state.player.ship].asset), "Your ship")}${row(badge("raider"), "Hostile ship")}
    ${row('<b class="ally-contact">' + icon("users", 16) + "</b>", "Friendly pilot")}
    ${row('<b class="rival-contact">' + icon("crosshair", 16) + "</b>", "Rival pilot")}
    ${row(badge("traffic-badge"), "Civilian ship")}${row(icon("clock-3", 15), "Last sighting")}
    <p>Dashed contact badges show past sightings. Hover or hold a sector for its report time.</p>
    <h3>Navigation</h3>
    ${row('<b class="probe">' + icon("satellite-dish", 16) + "</b>", "Probed")}
    ${row('<b class="scan">' + icon("radar", 16) + "</b>", "Scanned")}
    ${row('<b class="shared-ring"></b>', "Shared chart")}${row("?", "Uncharted")}
    ${row("<i></i>", "Jump route")}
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
  const path = route(p, selected, state.chart);
  const steps = new Map(path.map((id, i) => [id, i]));
  for (const id of mapped) {
    for (const dest of sectors[id].links) {
      visible.add(dest);
      if (mapped.has(dest) && id > dest) continue;
      const start = sectors[id],
        end = sectors[dest];
      const marked = Math.abs(steps.get(id) - steps.get(dest)) === 1;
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
  const labelScale = Math.max(small() || f < 0.55 ? 11 : 13, Math.min(17, 15 * scale));
  nodes.style.setProperty("--label-size", labelScale + "px");
  nodes.classList.toggle("compact", f < 0.62);
  nodes.classList.toggle("distant", f <= 0.31);
  nodes.innerHTML =
    `<svg class="lanes" width="1" height="1">${edges.join("")}</svg>` +
    [...visible].map((id) => chartNode(id, f, scale, mapped, shared, friends)).join("");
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
  if (focus || old !== state.player.sector) {
    const s = sectors[focus ? id : state.player.sector];
    center = { x: s.x, y: s.y };
    nodes.classList.add("flying");
  }
  render();
  if (old && old !== state.player.sector) {
    const s = sectors[old],
      e = sectors[state.player.sector];
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      $(".craft").animate(
        [
          { translate: `${(s.x - e.x) * factor()}px ${(s.y - e.y) * factor()}px`, filter: "brightness(3)" },
          { translate: "0 0" },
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
      center.x = clamp(center.x - dx / factor(), 4550);
      center.y = clamp(center.y - dy / factor(), 3500);
      position();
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
