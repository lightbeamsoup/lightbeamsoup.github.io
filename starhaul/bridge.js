import { img, button, num, money } from "./ui.js";
import { icon } from "./icons.js";
import { cargoCount, capacity, daily, ships } from "./game.js?v=12";
import { fighterCap } from "./escorts.js?v=10";
import { unitCap } from "./defenses.js?v=10";

const stamp = (ms) =>
  ms
    ? new Date(ms).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Commissioned";
const shortTime = (ms) => (ms ? new Date(ms).toISOString().slice(11, 16) : "START");

export function instruments(state) {
  const p = state.player;
  const items = [
    ["cash", "Credits", num(p.credits), null, "ranks"],
    ["turns", "Turns", state.turns, daily, "log"],
    [ships[p.ship].asset, "Hull", p.hull + "%", null, "ship", p.hull <= 35],
    ["fighters", "Fighters", p.fighters, fighterCap(p.ship), "ship-supplies", !p.fighters],
    ["cargo", "Cargo", cargoCount(p), capacity(p), "cargo"],
    ["defense-badge", "Mines", p.mines, unitCap, "ship-supplies"],
  ];
  return items
    .map(([asset, label, value, max, command, danger]) =>
      button(
        command,
        img(asset) + `<span><small>${label}</small><b>${value}${max ? `<em>/${max}</em>` : ""}</b></span>`,
        danger ? "danger" : "",
      ),
    )
    .join("");
}
export function flightLog(p) {
  return p.log
    .map(
      (msg, i) =>
        `<div class="log-line">${icon("terminal", 16)}<div>${msg}<small>${stamp(p.logTimes?.[i])}</small></div></div>`,
    )
    .join("");
}
export function ticker(p) {
  return button(
    "log",
    icon("terminal", 15) +
      `<time>${shortTime(p.logTimes?.[0])}</time><span>${p.log[0]}</span>` +
      icon("chevron-right", 15),
  );
}
export function seasonHistory(seasons) {
  if (!seasons) return "<p>Reading the archives…</p>";
  return (
    (seasons
      .map(
        (s) => `<section class="archive">
 <h3>Season ${s.season}</h3>
 <p>${new Date(s.started).toLocaleDateString()} – ${new Date(s.ended).toLocaleDateString()}</p>
 <p class="muted">${s.pilots} pilots · ${s.colonies} planets · ${s.outposts} outposts</p>
 <div class="ranks"><small>Pilot</small><small>Mapped</small><small>Final credits</small>
 ${s.standings.map((r, i) => `<b>${i + 1}. ${r.name}</b><span>${num(r.mapped)}</span><span>${money(r.credits)}</span>`).join("")}
 </div></section>`,
      )
      .join("") || "<p>Results appear when the first season ends.</p>") +
    button("ranks", "Current standings", "secondary wide")
  );
}

export function brief(state, solo) {
  const change = (asset, heading, sub) =>
    `<div class="change">${img(asset)}<div><b>${heading}</b><p>${sub}</p></div></div>`;
  return `<div class="transmission">
 <div class="signal">${icon("radio", 16)} ${solo ? "Solo flight" : "Season " + state.season} · Flight briefing</div>
 <h2 id="brief-title">The open frontier</h2>
 </div>
 <div class="brief-body">
 <p>${solo ? "This flight uses a new local save. Your original solo save stays in this browser." : "All pilots start fresh at Haven. Your account and recovery codes carry over. Find past results in Ranks → Season history."}</p>
 ${change("map-hub", "Two star docks. 640 empty sectors.", "Find the second dock in deep space. Buy supplies at either dock or 12 military bases. Create planets to claim the frontier.")}
 ${change("turns", "Fly on turns alone", "Spend 1–3 turns per jump. Wormholes cost one extra turn. Your 96 turns renew at midnight UTC.")}
 ${change("fighters", "Fighters take the first hit", "Set your launch limit in Ship. Check fighter losses and hull damage before you fight or retreat.")}
 ${change("post-badge", "Set prices at your trading posts", "Passing NPCs can buy while you’re away. Check your private receipts and return to collect.")}
 ${change("class-temperate", "Build as many colonies as you like", "Keep your first 6,000 cr in daily collections, then 35% after administration. Fighter production is unaffected.")}
 ${change("pilot", "Longer messages and a new flight log", "Post up to 2,000 characters or send 4,000 in private mail. Reopen this briefing from Log.")}
 </div><footer><p role="alert" class="danger"></p>${button("clearBrief", "Acknowledge & close", "primary wide")}</footer>`;
}

// Routine confirmations queue in order. Critical events take precedence and
// remain until dismissed. The Log retains actions even after the toast closes.
export function notices(el) {
  const queue = [];
  let current, timer;
  function next() {
    clearTimeout(timer);
    current = queue.shift();
    if (!current) {
      el.classList.remove("show");
      return;
    }
    const { message, level } = current;
    const modal = document.getElementById("modal");
    (modal.open ? modal : document.body).append(el);
    el.classList.toggle("priority", level === 2);
    el.classList.add("show");
    el.querySelector("span").textContent = message;
    if (level < 2) timer = setTimeout(next, level === 1 ? 15000 : 8000);
  }
  el.querySelector("button").addEventListener("click", next);
  function notify(message, level = 0) {
    if (!message || current?.message === message) return;
    if (level > 0 && current?.level < level) {
      queue.unshift(current);
      current = null;
    }
    if (level > 0) queue.unshift({ message, level });
    else queue.push({ message, level });
    if (!current) next();
  }
  function clear() {
    queue.length = 0;
    next();
  }
  return { notify, clear };
}
