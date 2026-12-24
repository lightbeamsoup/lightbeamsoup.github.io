import { defensesAt } from "./defenses.js?v=4";
import { sectors, total, ships, number, route } from "./game.js?v=4";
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
function render() {
  if (!state) return;
  const p = state.player,
    current = p.sector,
    mapped = new Set(state.chart),
    shared = new Set(state.social.shared);
  const visible = new Set(mapped);
  const edges = [];
  const f = factor();
  const size = Math.max(0.09, Math.min(1.5, Math.pow(f, 0.78)));
  const scale = small() ? Math.min(0.92, size) : size;
  const path = route(p, selected, state.chart);
  for (const id of mapped) {
    for (const dest of sectors[id].links) {
      visible.add(dest);
      if (mapped.has(dest) && id > dest) continue;
      const start = sectors[id],
        end = sectors[dest];
      const marked =
        path.includes(id) && path.includes(dest) && Math.abs(path.indexOf(id) - path.indexOf(dest)) === 1;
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
  const labelScale = Math.max(small() ? 11 : 13, Math.min(17, 15 * scale));
  const showNames = f > 0.31;
  nodes.style.setProperty("--label-size", labelScale + "px");
  nodes.innerHTML =
    `<svg class="lanes" width="1" height="1">${edges.join("")}</svg>` +
    [...visible]
      .map((id) => {
        const s = sectors[id],
          known = mapped.has(id),
          here = id === current;
        const colony = state.planets[id];
        const site = state.outposts?.[id],
          crews = state.traffic?.[id];
        const fortified = colony && defensesAt(colony).total > 0;
        const danger = state.threats.includes(id);
        const others = state.online.filter((o) => o.sector === id && o.name !== state.name);
        const name = known ? s.name : "Uncharted";
        const hint =
          name +
          " · Sector " +
          number(id) +
          (here ? " · Your ship" : "") +
          (shared.has(id) ? " · Shared chart" : "") +
          (colony ? " · " + colony.name + (fortified ? " (fortified)" : "") : "") +
          (site ? " · " + site.name : "") +
          (crews ? " · Civilian ships " + crews.length : "") +
          (others.length ? " · " + others.map((o) => o.name).join(", ") : "");
        const base = known
          ? { haven: 78, purple: 118, station: 82, ice: 58, lava: 67, green: 61, belt: 78 }[s.kind]
          : 42;
        const radius = known ? Math.min(base * 0.5, 38) : 21;
        const showLabel = known && (here || id === selected || showNames);
        return `<button class="node ${shared.has(id) ? "shared" : ""} ${here ? "here" : ""} ${known ? s.kind : "unknown"} ${selected === id ? "target" : ""}"
        style="left:${s.x * f}px;top:${s.y * f}px;--sprite:${base * scale}px;--offset:${(here ? 56 : radius + 10) * scale}px;--ring:${104 * scale}px;--unit:${scale}"
        data-id="${id}" aria-label="${hint}" title="${hint}">
        ${here ? '<span class="reticle"></span>' : ""}
        ${planet(id, known)}
        ${here ? `<img src="assets/${ships[p.ship].asset}.png" class="craft" alt="">` : ""}
        ${danger ? `<img class="raider" src="assets/raider.png" alt="Hostile ship">` : ""}
        ${colony ? `<span class="colony-mark" title="${colony.name}">${fortified ? '<img src="assets/defense-badge.png" alt="Fortified">' : icon("orbit", 15)}</span>` : ""}
        ${site ? `<span class="site-mark" title="${site.name}"><img src="assets/${site.type === "mine" ? "rig-badge" : "post-badge"}.png" alt=""></span>` : ""}
        ${crews && (scale >= 0.6 || here || id === selected) ? `<span class="traffic-mark" title="${crews.map((c) => c.name).join(", ")}"><img src="assets/traffic-badge.png" alt=""></span>` : ""}
        ${showLabel ? `<span class="node-label">${here ? icon("map-pin", labelScale) : ""}${name}</span>` : ""}
        ${others.length && known ? `<span class="other-pilots">${icon("users", 13)}${others.length}</span>` : ""}
        </button>`;
      })
      .join("");
  position();
  $("#progress").innerHTML =
    `<strong>${p.mapped.length}</strong> / ${total.toLocaleString("en-US")} sectors mapped${shared.size ? '<span class="shared-count"> + ' + shared.size + " shared</span>" : ""}`;
  $("#tools").innerHTML =
    `<div class="tool-group">${tool("minus", "Zoom out", zoom <= 0.12)}<button data-do="reset" title="Reset zoom">${Math.round(zoom * 100)}%</button>${tool("plus", "Zoom in", zoom >= 2.8)}</div>${tool("locate-fixed", "Center on ship")}`;
  $("#expand").innerHTML = tool(
    document.body.classList.contains("full") ? "minimize" : "maximize",
    "Toggle map view",
  );
  $("#legend").innerHTML = `${
    legend
      ? `<div class="key">
    <div><img src="assets/ship.png" alt="">Your ship</div>
    <div><img src="assets/planet-lava.png" alt="">Trade port</div>
    <div><img src="assets/planet-belt.png" alt="">Mining belt</div>
    <div><span>${icon("orbit", 16)}</span>Colony</div>
    <div><img src="assets/defense-badge.png" alt="">Fortified colony</div>
    <div><img src="assets/traffic-badge.png" alt="">Civilian ship</div>
    <div><img src="assets/rig-badge.png" alt="">Asteroid mine</div>
    <div><img src="assets/post-badge.png" alt="">Trading post</div>
    <div><span class="shared-ring"></span>Shared chart</div>
    <div><span>?</span>Uncharted</div>
    <div><i></i>Jump route</div></div>`
      : ""
  }
    <button data-do="legend" aria-expanded="${legend}">${icon("map", 16)}Legend ${icon("chevron-down", 14)}</button>`;
}
function tool(action, hint, disabled = false) {
  return `<button title="${hint}" aria-label="${hint}" data-do="${action}" ${disabled ? "disabled" : ""}>${icon(action, 19)}</button>`;
}
export function setChart(next, id, focus = false) {
  const old = state?.player.sector;
  state = next;
  selected = id;
  if (focus || old !== state.player.sector) {
    const s = sectors[state.player.sector];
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
    render();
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
  field.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (!coords.size) dragged = false;
    coords.set(e.pointerId, [e.clientX, e.clientY]);
    nodes.classList.remove("flying");
  });
  field.addEventListener("pointermove", (e) => {
    const last = coords.get(e.pointerId);
    if (!last) return;
    const dx = e.clientX - last[0],
      dy = e.clientY - last[1];
    if (!dragged && Math.hypot(dx, dy) < 4) return;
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
    field.addEventListener(event, (e) => coords.delete(e.pointerId));
  field.addEventListener("click", (e) => {
    if (dragged && e.detail) return;
    const node = e.target.closest("[data-id]");
    if (node) {
      if (document.body.classList.contains("full")) mapControl("minimize");
      select(Number(node.dataset.id));
    } else select(state.player.sector);
  });
}
