import {
  regionLine,
  gatePanel,
  gates,
  exportLine,
  sources,
  escortPanel,
  shipButton,
  riskPanel,
} from "./flight-panel.js";
import { fighterCap, escortPreview } from "./escorts.js";
import { wormhole } from "./regions.js";
import { port } from "./ports.js?v=7";
import { observationLabel } from "./intel.js?v=7";
import {
  portNames,
  reportStamp,
  intelControls,
  pilotLocation,
  sightings,
  portBanner,
  isYard,
  seedButton,
  surveyPanel,
  stockPanel,
  routeLink,
  fuelPanel,
} from "./services.js?v=7";
import {
  apply,
  newPlayer,
  newWorld,
  view,
  goods,
  sectors,
  number,
  plotFlight,
  lastStandTurns,
  ships,
  capacity,
  cargoCount,
  upgrades,
  armor,
  upgradeCost,
  totalPrice,
  fuelCost,
  hasPort,
  total,
  daily,
} from "./game.js?v=7";
import { buildCost, canBoard, planetKeys, planetSector, maxPlanets } from "./colonies.js?v=7";
import { $, initChart, mapControl, setChart, planet } from "./chart.js?v=7";
import { button, img, money, num, go } from "./ui.js";
import {
  bombForecast,
  bombTurns,
  bombCost,
  bombShieldHours,
  defensesAt,
  raidForecast,
  shieldHours,
  raidTurns,
} from "./defenses.js?v=7";
import { factoryPanel, industrialStatus, colonyServices } from "./industry-panel.js?v=7";
import { outpostPanel, outpostCommand } from "./outpost-panel.js?v=7";
import { trafficPanel } from "./traffic-panel.js?v=7";
import { defensePanel, defenseLink, confirmRaid, defenseReports } from "./defense-panel.js?v=7";
import { icon } from "./icons.js";

import { boardPanel, boardCommand, boardSubmit, boardReset, boardCommit, boardUnread } from "./board.js?v=7";
import { planetIcon, playCreation } from "./creation.js";
import { recoveryPanel, backupPanel, codesPanel, copyCodes } from "./recovery.js";
import { worldClasses, worldType } from "./worlds.js";

const apiHost = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "http://localhost:8787"
  : "https://starhaul.joshcodes-ai.workers.dev";
const sessionKey = "starhaul.session",
  gameKey = "starhaul.solo.1";
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    notify("Browser storage unavailable. Progress may be lost on reload.");
  }
}
let token = read(sessionKey);
let solo = read(gameKey) || { player: newPlayer(), world: newWorld() };
function offline() {
  return {
    ...view(structuredClone(solo.player), solo.world, Date.now()),
    online: [],
    name: "Guest",
    ranks: [],
  };
}
let state = offline(),
  chosen = state.player.sector,
  orbit = null,
  screen = "",
  busy = false,
  revision = 0;
const modal = $("#modal");
const fuel = (n) => `<span class="charge">${icon("fuel", 15)}${n}</span>`;
const cargoIcons = ["box", "package", "activity", "gem"];
const nav = [
  ["map", "orbit", "Map"],
  ["trade", "arrow-left-right", "Trade"],
  ["ship", "rocket", "Ship"],
  ["colonies", "globe", "Planets"],
  ["ranks", "trophy", "Ranks"],
  ["board", "terminal", "BBS"],
  ["log", "scroll-text", "Log"],
  ["help", "circle-help", "Help"],
];
const desc = {
  haven: "Terran world",
  lava: "Volcanic world",
  ice: "Ice world",
  purple: "Gas giant",
  station: "Space station",
  green: "Jungle world",
  belt: "Asteroid belt",
};
let toastTimer, raidQuote;
function boardBadge() {
  const unread = boardUnread(state);
  const board = $('nav [data-do="board"]');
  board.classList.toggle("unread", unread);
  board.setAttribute("aria-label", unread ? "BBS, unread messages or invitations" : "BBS");
}
function landing(open) {
  document.body.classList.toggle("launching", open);
  document.title = open ? "Starhaul · A shared space trading adventure" : "Starhaul · Galaxy Map";
  $('#landing [data-do="solo"]').textContent = read(gameKey) ? "Resume solo flight" : "Fly solo";
  try {
    sessionStorage.setItem("starhaul.soloTab", !open && !token ? "yes" : "no");
  } catch {}
}
function reportBadge() {
  boardBadge();
  const key = "starhaul.reports." + state.season + "." + state.name;
  const newest = state.reports?.[0]?.at;
  if (screen === "log" && newest && newest !== read(key)) save(key, newest);
  const unread = !!newest && newest !== read(key);
  const log = $('nav [data-do="log"]');
  log.classList.toggle("unread", unread);
  log.setAttribute("aria-label", unread ? "Log, new defense reports" : "Log");
}
function notify(message) {
  clearTimeout(toastTimer);
  const el = $("#notice");
  if (modal.open) modal.append(el);
  else document.body.append(el);
  el.textContent = message;
  el.classList.add("show");
  toastTimer = setTimeout(() => el.classList.remove("show"), 3300);
}
const accountScreens = ["recover", "backups", "codes", "login", "register"];
function close() {
  document.body.append($("#notice"));
  if (accountScreens.includes(screen)) modal.replaceChildren();
  screen = "";
  modal.close();
  markActive();
}
function markActive() {
  for (const btn of document.querySelectorAll("nav button"))
    btn.classList.toggle("active", btn.dataset.do === (screen || "map"));
}
function draw(focus = false) {
  const p = state.player;
  const items = [
    ["cash", "Credits", num(p.credits)],
    ["fuel", "Fuel", p.fuel, 100],
    ["cargo", "Cargo", cargoCount(p), capacity(p)],
    ["turns", "Turns", state.turns, daily],
  ];
  $("#stats").innerHTML = items
    .map(([asset, title, value, max]) =>
      button(
        "ship",
        `${img(asset)}<span><small>${title}</small><b>${value}${max ? `<em> / ${max}</em>` : ""}</b></span>`,
      ),
    )
    .join("");
  $("#account").innerHTML =
    button(
      "profile",
      `${img("pilot")}<span>${token ? state.name : "Guest Pilot"}<small>${token ? "<i></i> " + state.online.length + " online" : "Solo mode"}</small></span>${token ? icon("chevron-down", 16) : ""}`,
      "profile",
    ) + (token ? "" : button("login", "Log in", "login"));
  reportBadge();
  setChart(state, chosen, focus);
  details();
}
function outpostLink(id) {
  const site = state.outposts?.[id];
  if (id <= 7 || (!site && id !== state.player.sector)) return "";
  const mine = !hasPort(id);
  return button(
    "outpost",
    img(mine ? "rig-badge" : "post-badge") +
      (site ? site.name : mine ? "Set up asteroid mine" : "Set up trading post"),
    "secondary wide",
  );
}
function details() {
  const p = state.player,
    id = chosen,
    s = sectors[id],
    here = id === p.sector,
    known = state.chart.includes(id);
  const { path, turns, crossings } = plotFlight(p, id, state.chart),
    steps = path.length - 1;
  const worlds = planetKeys(state.planets, id),
    report = state.intel?.[id],
    locals = report?.pilots ?? [];
  const ports = s.links
    .map((to) => {
      const dest = sectors[to],
        charted = state.chart.includes(to);
      return go(
        to,
        `<span class="thumb">${planet(to, charted)}</span>
      <b>${charted ? dest.name : "Uncharted"}</b>${fuel(fuelCost(p))}${icon("chevron-right", 17)}`,
        "lane",
      );
    })
    .join("");
  const primary = state.hostile
    ? button("combat", icon("triangle-alert") + "Raider encounter", "primary wide")
    : hasPort(id)
      ? button("trade", icon("arrow-left-right") + "Trade at port", "primary wide")
      : button(
          "mine",
          icon("pickaxe") + (state.mines[id] ? "Recharging · " + state.mines[id] + "s" : "Mine asteroids"),
          "primary wide",
          state.mines[id] > 0,
        );
  const badge = here
    ? `<span class="badge">${icon("map-pin", 13)}Current</span>`
    : known
      ? p.scouted?.includes(id)
        ? '<span class="badge seen">Scouted</span>'
        : state.social.shared.includes(id)
          ? '<span class="badge allied">Shared</span>'
          : '<span class="badge seen">Mapped</span>'
      : "";
  const cost = steps * fuelCost(p);
  const travel =
    steps < 1
      ? "<p>No charted route yet.</p>"
      : steps > 1 && !known
        ? button(
            "sector-" + path[steps - 1],
            "Route via " + sectors[path[steps - 1]].name + icon("arrow-right"),
            "primary wide",
          )
        : p.fuel < cost
          ? button("ship", "Fuel & route options", "primary wide")
          : button(
              "jump",
              icon("navigation", 18) +
                (crossings
                  ? "Via wormhole · " + turns + " turns"
                  : steps > 1
                    ? "Travel · " + steps + " jumps"
                    : "Jump to sector") +
                fuel(cost),
              "primary wide",
            );
  const job = state.job;
  const current = sectors[p.sector];
  const market = state.markets[id];
  $("#inspector").innerHTML = `
    <div class="panorama ${known ? "" : "fog"}">${known ? img(s.kind) : ""}
    <div class="overline">${here ? icon("crosshair", 15) : icon("scan", 15)} Sector ${number(id)}</div>
    ${here ? "" : button("back", icon("x", 18), "back")}</div>
    <div class="info">
      <div class="row"><h2>${known ? s.name : "Uncharted"}</h2>${badge}</div>
      <div class="muted subtype">${known ? desc[s.kind] + (hasPort(id) ? " <i>·</i> " + portNames[port(id)] : " <i>·</i> Mining zone") : "No survey data"}</div>
      ${known ? regionLine(id) : ""}
      ${known && !here ? reportStamp(state, id) : ""}
      ${here ? primary : travel}
      ${here ? button("ship", icon("rocket", 16) + (port(id) ? portNames[port(id)] + " services" : "Ship & emergency fuel"), "secondary wide") : ""}
      ${!here && steps > 0 && p.fuel >= cost && p.fuel - cost < fuelCost(p) && (!known || !port(id)) ? '<p class="danger">Low arrival fuel. A rescue tug may be needed for the next jump.</p>' : ""}
      ${!here && report?.enemy ? '<p class="danger">Raider sighted · ' + report.enemy + "</p>" : ""}
      ${known ? gatePanel(state, id) : ""}
      ${known ? exportLine(id) : ""}
      ${intelControls(state, id)}
      ${worlds.length ? '<h3 class="system-label">Planets · ' + worlds.length + " / 5</h3>" + worlds.map((key) => button("world-" + key, img(planetIcon(state.planets[key].worldClass), "small-world") + state.planets[key].name + icon("chevron-right", 16), "planet-link wide")).join("") : ""}
      ${here && id > 7 && worlds.length < maxPlanets ? button("seed", icon("globe") + "Create planet", "secondary wide") : ""}
      ${outpostLink(id)}
      ${here && id > 7 && !state.hostile ? button("ranks", icon("trophy", 16) + "Bounties & piracy", "secondary wide") : ""}
      ${state.claims[id] ? `<p class="claim">Discovered by ${state.claims[id]}</p>` : ""}
      ${locals.length && known ? button("ranks", icon("users", 16) + (here ? "In sector · " : "Last seen · ") + locals.join(", "), "secondary wide sighting") : ""}
    </div>
    ${trafficPanel(state, id)}
    ${
      here
        ? `<section class="routes"><h3>${icon("route", 17)}Jump routes <small>${s.links.length}</small></h3>${ports}</section>
    <section class="contract">
      <h3>${icon("radio", 17)}Local contract</h3>
      ${button("contract", `${img("npc" + ((id - 1) % 4))}<span><b>${job.name}</b><small>${job.wait ? "Returns in " + job.wait + "s" : job.qty + " × " + goods[job.good] + " · <strong>" + money(job.pay) + "</strong>"}</small></span>${icon("chevron-right", 16)}`, "job wide")}
    </section>`
        : `<section class="routes"><h3>${icon("route", 17)}Flight plan</h3>
      <p>${path.map((next, i) => (i && wormhole(path[i - 1]) === next ? "Wormhole → " : "") + (state.chart.includes(next) ? sectors[next].name : "Sector " + number(next))).join(" → ")}</p>
      ${steps > 0 ? `<p class="muted">${steps} jump${steps === 1 ? "" : "s"} · ${cost} fuel · ${turns} turns</p>` : ""}
      ${path.slice(1).some((to) => state.threats.includes(to)) ? '<p class="danger">Raider reported on route. Travel stops if you encounter one.</p>' : ""}
      ${state.social.shared.includes(id) ? '<p class="ally-note">Shared by your crew. Fly here to add it to your own chart.</p>' : ""}
      ${!known ? "<p>Explore by ship or send a probe. The first pilot to visit earns 1,500 credits.</p>" : ""}
      ${market ? `<h3>Last port prices</h3>${reportStamp(state, id)}<div class="survey-prices"><small>Goods</small><small>Stock</small><small>Buy</small><small>Sell</small>${market.map((q, i) => `<span>${goods[i]}</span><span>${q.stock}</span><b>${q.buy ?? "—"}</b><b>${q.sell}</b>`).join("")}</div>` : ""}
      ${button("back", icon("chevron-left", 16) + "Back to " + current.name, "secondary wide")}
    </section>`
    }
  `;
  const pane = $("#inspector");
  if (pane.dataset.id !== String(id)) pane.scrollTop = 0;
  pane.dataset.id = id;
}
function select(id, focus = false) {
  if (screen) close();
  chosen = id;
  orbit = null;
  setChart(state, id, focus);
  details();
}
async function api(path, body, session = token) {
  const res = await fetch(apiHost + "/" + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(session ? { Authorization: "Bearer " + session } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(16000),
  });
  const result = await res.json();
  if (!res.ok) throw Object.assign(new Error(result.error || "Service unavailable."), { status: res.status });
  return result;
}
function enter(next) {
  revision++;
  boardReset();
  const previous = token;
  token = next?.token || null;
  // A stale tab may see a 401 after another tab has already logged back in.
  if (token || previous === read(sessionKey)) save(sessionKey, token);
  state = next || offline();
  landing(!next);
  chosen = state.player.sector;
  close();
  draw(true);
}
function problem(error) {
  if (error.status === 401) {
    enter();
    show("login");
  }
  notify(error.status || !token ? error.message : "Unable to reach the shared galaxy. Try again.");
}
async function refresh(manual = false) {
  if (busy) return;
  const version = revision;
  try {
    const next = token ? await api("state") : offline();
    if (version !== revision || busy) return;
    if (next.season !== state.season) {
      boardReset();
      state = next;
      chosen = next.player.sector;
      close();
      draw(true);
      notify("A new session has begun. Welcome back to Haven.");
      return;
    }
    if (next.player.sector !== state.player.sector) {
      chosen = next.player.sector;
      close();
    }
    if (next.career.captures > state.career.captures)
      notify("Captured by " + next.career.lastHunter + ". Your bounty was claimed.");
    if (
      state.social.shared.length &&
      !next.chart.includes(chosen) &&
      !sectors[chosen].links.some((n) => next.chart.includes(n))
    ) {
      chosen = next.player.sector;
      if (screen && ["defense", "planet", "outpost"].includes(screen)) close();
    }
    if (
      ["planet", "defense", "outpost"].includes(screen) &&
      state.chart.includes(chosen) &&
      !next.chart.includes(chosen)
    )
      close();
    if (orbit && ["planet", "defense", "review"].includes(screen) && !next.planets[orbit]) {
      orbit = null;
      close();
    }
    const changedPilot = next.version !== state.version;
    state = next;
    draw();
    if (screen === "risk" && (changedPilot || !next.hostile)) {
      close();
      notify("Combat changed. Check the new forecast.");
      return;
    }
    if (screen === "review" && changedPilot) {
      show("defense");
      notify("Your ship changed. Review the attack again.");
      return;
    }
    if (screen === "board") {
      // Never replace the message composer or interrupt typing in a management form.
      const field = modal.querySelector(".bbs-inline input:not([type=hidden])");
      if ($("#bbs-post") || (!manual && field && (field.value || field === document.activeElement))) return;
      const corp = field?.form.elements.namedItem("corp")?.value;
      show("board");
      const replacement = field && modal.querySelector("#" + field.form.id + " input:not([type=hidden])");
      if (replacement && corp === replacement.form.elements.namedItem("corp")?.value)
        replacement.value = field.value;
      return;
    }
    if (
      ["combat", "contract", "planet", "ranks", "colonies", "log", "defense", "outpost"].includes(screen) &&
      !$("dialog form")
    )
      show(screen);
  } catch (err) {
    if (version === revision && (manual || err.status === 401)) problem(err);
  }
}
async function action(a, after = "") {
  if (busy) return;
  busy = true;
  revision++;
  document.body.classList.add("pending");
  if (orbit && ["planet", "defense", "review"].includes(screen) && a.type !== "found")
    a = { ...a, planet: orbit, target: chosen };
  try {
    if (token) state = await api("action", { action: a, version: state.version });
    else {
      if (a.type === "found" && solo.world.genesisSeed === undefined)
        solo.world.genesisSeed = crypto.getRandomValues(new Uint32Array(1))[0];
      apply(solo.player, solo.world, a, Date.now());
      save(gameKey, solo);
      state = offline();
    }
    if (a.type === "social") boardCommit();
    const scroll = after === screen && after !== "board" ? modal.scrollTop : 0;
    chosen = a.type === "probe" ? a.to : a.type === "scan" ? chosen : state.player.sector;
    if (a.type === "found") orbit = state.player.colonies.at(-1);
    else if (!["planet", "defense"].includes(after)) orbit = null;
    if (screen) close();
    draw(a.type === "probe");
    if (a.type === "found") {
      document.body.classList.remove("pending");
      await playCreation(state.planets[orbit]).catch(() => {});
    }
    if (a.lastStand && state.player.sector === 1) show("rescued");
    else if (state.hostile && ["jump", "travel", "wormhole"].includes(a.type)) show("combat");
    else if (after) {
      show(after);
      modal.scrollTop = scroll;
    }
    notify(state.player.log[0]);
  } catch (err) {
    problem(err);
    if (err.status === 409 || err.status === 400)
      setTimeout(async () => {
        await refresh();
        if (screen === "trade") show("trade");
        if (screen === "review") show("defense");
      }, 100);
  } finally {
    busy = false;
    document.body.classList.remove("pending");
  }
}

let good = 0,
  side = "buy",
  qty = 1,
  order;
function trade() {
  const p = state.player;
  if (!hasPort(p.sector))
    return `<p>There's no port at this mining belt. Jump to a planet or station to trade.</p>${button("mine", "Mine asteroids", "primary wide", !!state.mines[p.sector])}`;
  const items = state.markets[p.sector];
  const item = items[good];
  if (item.buy === null) side = "sell";
  const buy = side === "buy";
  const limit = buy
    ? Math.min(item.stock, capacity(p) - cargoCount(p))
    : Math.min(p.cargo[good], 210 - item.stock);
  let max = limit;
  while (buy && max > 0 && totalPrice(item, good, max, true) > p.credits) max--;
  qty = Math.min(qty, Math.max(1, max));
  const cost = totalPrice(item, good, qty, buy);
  order = { type: side, good, qty, price: item[side], stock: item.stock };
  const links = sectors[p.sector].links.filter((id) => state.markets[id]);
  const best = links.sort((a, b) => state.markets[b][good].sell - state.markets[a][good].sell)[0];
  return `
    <div class="row balance">${money(p.credits)} <span>${cargoCount(p)} / ${capacity(p)} cargo</span></div>
    ${exportLine(p.sector)}
    <div class="table-head"><span>Goods</span><span>Port</span><span>Buy</span><span>Sell</span><span>Hold</span></div>
    ${items.map((q, i) => button("good-" + i, `<span>${icon(cargoIcons[i], 17)}${goods[i]}</span><span>${q.stock}</span><span>${q.buy ?? "—"}</span><span>${q.sell}</span><span>${p.cargo[i]}</span>`, "trade-item " + (i === good ? "picked" : ""))).join("")}
    <div class="switches">${button("buy", item.buy === null ? "Import only" : "Buy", buy ? "picked" : "", item.buy === null)}${button("sell", "Sell", !buy ? "picked" : "")}</div>
    <div class="order">
      ${button("less", icon("minus", 17), "secondary", qty === 1)}
      <b>${qty}</b>${button("more", icon("plus", 17), "secondary", qty >= max)}
      ${button("max", "Max", "secondary", !max)}
      ${button("confirm", max ? (buy ? "Buy" : "Sell") + " · " + money(cost) : buy ? "Cannot buy" : p.cargo[good] ? "Port full" : "None aboard", "primary", !max)}
    </div>
    ${item.buy === null ? `<p class="muted">${goods[good]} in storage are reserved for local use. You can sell here.</p>${sources(state, good)}` : ""}
    <p class="muted">Prices change with each unit. A dash means the port only buys that commodity. ${best ? "Best nearby report for " + goods[good].toLowerCase() + " · " + money(state.markets[best][good].sell) + " at " + sectors[best].name + reportStamp(state, best) : ""}</p>
    ${button("contract", icon("radio", 16) + "Local contract · " + state.job.name, "secondary wide")}`;
}
function shipyard() {
  const p = state.player;
  return `
    ${portBanner(p.sector)}
    <div class="row balance">${money(p.credits)} <span>${cargoCount(p)} / ${capacity(p)} cargo</span></div>
    ${fuelPanel(state)}
    <p class="muted">${state.turns} of ${daily} turns left. Resets at midnight UTC.</p>
    ${escortPanel(p, isYard(p.sector))}
    <p class="muted">Each escort blocks up to 3 hull damage. Every 50 damage blocked costs a fighter. Excess fighters stay in reserve when you change ships.</p>
    ${gates(state)}
    ${surveyPanel(state)}
    ${stockPanel(state)}
    ${
      isYard(p.sector)
        ? `<h3>Shipyard</h3>
    ${ships
      .map(
        (
          s,
          i,
        ) => `<div class="ship-row row">${img(s.asset)}<div><b>${s.name}</b> · ${s.role}<small>${s.hold + p.hold * 10} cargo · ${Math.max(1, s.fuel - p.drive)} fuel · ${s.turns} turn${s.turns === 1 ? "" : "s"} / jump</small><small>${s.berths} berths · ${armor(p, s)} armor · ${fighterCap(i)} fighters</small></div>
      ${shipButton(state, i)}</div>`,
      )
      .join("")}
    <h3>Fleet upgrades</h3>
    ${Object.entries(upgrades)
      .map(([k, [label, benefit]]) => {
        const level = p[k] ?? 0;
        return `<div class="row upgrade"><div>${label} · Lv ${level}<small>${benefit}</small></div>
      ${button("upgrade-" + k, level === 3 ? "Max" : money(upgradeCost(level)), "secondary", level === 3)}</div>`;
      })
      .join("")}
    `
        : '<h3>Shipyard</h3><p class="muted">Visit a shipyard to switch ships, install scanners or upgrade cargo holds, drives and hull plating.</p>' +
          routeLink(state, "yard")
    }
    ${ferry()}
    <h3>Cargo</h3>
    ${goods.map((item, i) => `<p class="row">${item}<b>${p.cargo[i]}</b></p>`).join("")}
    ${hasPort(p.sector) ? button("trade", "Trade cargo", "secondary wide") : ""}`;
}
function combat() {
  const foe = state.hostile,
    p = state.player;
  if (!foe) return "<p>Sector clear.</p>";
  return `<div class="duel">${img(ships[p.ship].asset)}${img("raider")}</div>
  <h3 class="danger">Hostile · ${foe.name}</h3>
  <p>A raider is blocking local operations. Fight for the bounty and 2 patrol standing to clear the sector for everyone for 30 minutes. Evade to slip through alone, or jump away.</p>
  ${escortPanel(p)}
  <p class="muted">${foe.incoming} damage after armor · ${foe.escort.blocked} blocked by fighters${foe.escort.lost ? " · 1 fighter will be lost" : ""}</p>
  <div class="row balance">Hull ${p.hull} <span>Incoming damage ${foe.damage}</span></div>
  ${p.hull <= foe.damage ? '<p class="danger">A direct hit would destroy your ship.</p>' : ""}
  ${p.hull > foe.damage ? button("fight", "Fight · +" + money(foe.bounty), "primary wide") : button("ship", hasPort(p.sector) ? "Repair at port" : "Ship & emergency fuel", "primary wide")}
  ${button("evade", "Evade · " + money(Math.min(120, p.credits)), "secondary wide")}
  ${p.hull <= foe.damage ? button("risk", "Review last stand · 50% ship loss", "wide danger", state.turns < lastStandTurns) : ""}
  ${button("close", "Back to map", "link wide")}`;
}
function ferry() {
  const p = state.player;
  if (screen !== "planet" && planetKeys(state.planets, p.sector).length > 1)
    return `<h3>Colonist ferry</h3><p>Passengers · ${p.passengers} / ${ships[p.ship].berths}</p><p class="muted">Select a planet to land colonists.</p>`;
  const c = state.planets[screen === "planet" ? orbit : p.sector],
    seats = ships[p.ship].berths;
  const board = canBoard(p.sector);
  const max = board ? seats - p.passengers : c ? Math.min(c.capacity - c.population, p.passengers) : 0;
  return `<h3>Colonist ferry</h3><p class="row">Passengers <b>${p.passengers} / ${seats}</b></p>
  <p class="muted">${board ? "Pick up settlers here for free. Deliver them to a colony for 4 cr each." : c ? "Land settlers at " + c.name + " for 4 cr each." : "Pick up colonists at a core trading port and land them at a colony."}</p>
  ${
    max
      ? `<form class="ferry" id="ferry-form">
    <input type="number" name="qty" value="${max}" min="1" max="${max}" aria-label="Colonists" required>
    <button class="secondary">${board ? "Board" : "Land"} colonists</button>
  </form>`
      : ""
  }
  ${board && p.passengers ? button("disembark", "Return passengers to port", "link wide") : ""}`;
}
function colonies() {
  const p = state.player,
    id = p.sector,
    all = Object.entries(state.planets),
    sites = Object.entries(state.outposts ?? {});
  const local = planetKeys(state.planets, id);
  const pending = [...new Set((p.colonies ?? []).filter((key) => !state.planets[key]).map(planetSector))];
  function locate(ids, kind) {
    return (ids ?? [])
      .map((n) =>
        go(
          n,
          `<span>Your ${kind} · ${sectors[n].name}<small>Visit or scout to update</small></span>${icon("chevron-right", 15)}`,
          "row colony-row",
        ),
      )
      .join("");
  }
  return `
    <div class="world-art">${img("green")}</div>
    <div class="row balance">Seed torpedoes × ${p.torpedoes}<span>${money(p.credits)}</span></div>
    <p>Each frontier sector has five orbits. A Seed torpedo creates one planet with 100 settlers.</p>
    ${
      id > 7
        ? `<h3>${sectors[id].name} · ${local.length} / 5</h3>
      ${local.map((key) => button("world-" + key, "Visit " + state.planets[key].name, "secondary wide")).join("")}
      ${local.length < maxPlanets ? button("seed", "Create planet at " + sectors[id].name, "primary wide", !p.torpedoes) : "<p>All five orbits are occupied.</p>"}`
        : '<p class="muted">Leave the seven core sectors to found a colony.</p>'
    }
    ${seedButton(state)}
    ${outpostLink(id)}
    ${ferry()}
    <h3>Outposts · ${sites.length + (state.unreportedSites?.length ?? 0)}</h3>
    ${locate(state.unreportedSites, "outpost")}
    ${sites.map(([to, s]) => go(to, img(s.type === "mine" ? "rig-badge" : "post-badge") + `<span>${s.name}<small>${observationLabel(state.intel[to], state.serverTime)}</small><small>${s.owner} · ${s.type === "mine" ? s.stock[0] + " ore" : s.stock.reduce((n, x) => n + x, 0) + " listed"}</small></span>` + icon("chevron-right", 15), "row colony-row")).join("") || (state.unreportedSites?.length ? "" : '<p class="muted">Build a mine in a frontier belt or open a trading post at a frontier port.</p>')}
    <h3>Known colonies · ${all.length + pending.length}</h3>
    ${locate(pending, "colony")}
    ${all.map(([to, c]) => button("world-" + to, `${img(planetIcon(c.worldClass), "planet-thumb")}${defensesAt(c).total ? img("defense-badge") : ""}<span>${c.name}<small>${sectors[planetSector(to)].name} · ${c.owner}</small><small>${observationLabel(state.intel[planetSector(to)], state.serverTime)}</small></span><b>${num(c.population)} settlers</b>${icon("chevron-right", 15)}`, "row colony-row")).join("") || (pending.length ? "" : '<p class="muted">No colonies on your chart yet.</p>')}`;
}
function planetPanel() {
  const p = state.player,
    id = chosen,
    c = state.planets[orbit],
    here = id === p.sector;
  if (!c)
    return `<div class="world-art">${img("green")}</div>
    <p>Seed a new planet in ${sectors[id].name}. You’ll learn its class when it forms.</p>
    <div class="world-types">${Object.entries(worldClasses)
      .map(([id, t]) => `<span>${img(planetIcon(id))}<small>${t.name}</small></span>`)
      .join("")}</div>
    ${
      p.torpedoes
        ? `<form id="planet-form"><label>Planet name<input name="name" minlength="2" maxlength="24" required placeholder="New Arcadia"></label>
      <p class="muted">Use 2–24 letters, numbers, spaces or dashes. You have ${p.torpedoes} Seed torpedo${p.torpedoes === 1 ? "" : "es"}.</p>
      <button class="primary wide">Launch Seed torpedo</button></form>`
        : seedButton(state)
    }`;
  const owner = c.owner === state.name,
    ally = state.social.friends.includes(c.owner);
  const type = worldType(c);
  const load = Math.min(c.provisions ?? 0, capacity(p) - cargoCount(p));
  return `
    <div class="world-class">${img(planetIcon(c.worldClass))}<div><small class="class-code">Class ${type.code}</small>
    <b>${type.name} world</b><small>${type.trait}</small>
    <button data-do="replay" class="replay">${icon("orbit", 14)} Replay formation</button></div></div>
    <div class="row balance">${sectors[id].name} <span>Founded by ${c.owner}</span></div>
    <p class="row">Settlers · ${num(c.population)} / ${num(c.capacity)}<span>+${c.growth} / 20 min</span></p>
    <p class="row">Treasury · ${num(c.cash)} / ${money(c.treasury)}<span>+${c.income} cr / 20 min</span></p>
    ${industrialStatus(c, here ? state.serverTime : state.intel[id]?.at)}
    ${colonyServices(c, p, here, owner, ally)}
    ${ally ? '<p class="ally-note">Allied colony · You can fund construction and defenses from your own ship.</p>' : ""}
    ${defenseLink(c, owner, ally)}
    ${here ? button("aid", "Deliver 3 provisions" + (owner ? " · +60 settlers" : " · +300 cr"), "secondary wide", c.population === c.capacity) : go(id, "Plot route to " + sectors[id].name, "primary wide")}
    ${here && owner ? button("collect", "Collect " + money(c.cash), "primary wide", !c.cash) : ""}
    <div class="planet-harvest">
      <p class="row">Provisions · ${c.provisions ?? 0} / ${type.store}<span>${c.farms ? c.farms + " / " + type.hours + "h" : "Build a farm"}</span></p>
      ${here && owner && c.farms ? button("harvest", load ? "Load " + load + " provisions" : c.provisions ? "Cargo hold full" : "Awaiting harvest", "secondary wide", !load) : ""}
    </div>
    ${owner ? factoryPanel(c, here) : ""}
    ${here ? ferry() : ""}
    <h3>Development</h3>
    ${["farms", "factories", "citadel"]
      .map((part, i) => {
        const cost = buildCost(part, c[part]);
        return `<div class="row upgrade"><div><b>${["Farms", "Factories", "Citadel"][i]} · Lv ${c[part]}</b><small>${["Food, housing and faster growth", "More income per settler", "More defense, unit slots and treasury space"][i]}</small>
        ${
          cost && (owner || ally)
            ? "<small>" +
              cost.cargo
                .map((n, j) => (n ? n + " " + goods[j].toLowerCase() : ""))
                .filter(Boolean)
                .join(", ") +
              "</small>"
            : ""
        }</div>
        ${here && (owner || ally) && cost ? button("build-" + part, money(cost.credits), "secondary") : ""}</div>`;
      })
      .join("")}`;
}
function login(register) {
  return `<p>${register ? "Start a new pilot in the shared galaxy." : "Log in to trade, discover worlds and compete with other pilots."} Your solo flight stays on this device.</p>
    <form id="auth" method="post">
      <label>Callsign<input name="name" required autocomplete="username" minlength="3" maxlength="16" placeholder="3–16 letters, digits, _ or -" spellcheck="false"></label>
      <label>Password<input name="password" type="password" required minlength="8" maxlength="128" placeholder="At least 8 characters" autocomplete="${register ? "new-password" : "current-password"}"></label>
      ${register ? '<p class="muted">Your callsign and rank are public. Other pilots can spot your ship in explored sectors. Save your password and the backup codes shown next. There is no email recovery.</p>' : ""}
      <p id="error" role="alert"></p>
      <button class="primary wide">${register ? "Create pilot" : "Log in"}</button>
    </form>${register ? "" : button("recover", "Forgot password?", "link wide")}${button(register ? "login" : "register", register ? "Already a pilot? Log in" : "New pilot? Create account", "link wide")}`;
}
function careerPanel() {
  const c = state.career,
    p = state.player;
  const pursuit = escortPreview(p, 24),
    convoy = escortPreview(p, 18);
  const tracks = [
    ["Patrol", "Ranger · Captain · Marshal", c.standing, 4],
    ["Piracy", "Raider · Corsair · Dreadlord", c.infamy, 5],
  ];
  return `<div class="row balance">${c.rank}<span>${c.bounty ? "Wanted · " + money(c.bounty) : "No bounty"}</span></div>
    ${tracks
      .map(
        ([name, ranks, value, i]) => `<div class="career-row">
      ${img(ships[i].asset)}
      <div><div class="row"><b>${name}</b><small>${value} / 100</small></div>
        <progress value="${value}" max="100"></progress><small>${ranks}</small></div></div>`,
      )
      .join("")}
    <p class="muted">Ranks rise at 1, 50 and 100 points. Claim the Aurora at Marshal or the Revenant at Dreadlord in the shipyard. Each career reduces your standing in the other.</p>
    <p>Patrol · Raiders defeated ${c.kills} · Bounties claimed ${c.hunts}</p>
    <p>Piracy · Raids and strikes ${c.raids} · Times caught ${c.captures}</p>
    ${c.lastHunter ? '<p class="danger">Last captured by ' + c.lastHunter + ". Lost up to 3 infamy.</p>" : ""}
    <h3>Frontier operations</h3>
    ${escortPanel(p)}
    <p class="muted">The Meridian Patrol pays bounties for defeating raiders (+2 standing). Raid a civilian convoy to earn 1,200 cr and 1 infamy. It costs ${convoy.damage} hull${convoy.lost ? ", one fighter" : ""} and 2 turns, and adds 600 cr to your bounty.</p>
    ${
      p.sector <= 7
        ? "<p>The seven core sectors are safe. Head to the frontier to encounter raiders and convoys.</p>"
        : state.hostile
          ? button("combat", "Resolve raider encounter", "primary wide")
          : button(
              "raid",
              state.convoy ? "Next convoy in " + state.convoy + "s" : "Raid civilian convoy",
              "secondary wide",
              !!state.convoy,
            )
    }
    <h3>Wanted pilots</h3>
    <p class="muted">Wanted ships can be captured in the same frontier sector, even when parked offline. Return to the core for safety. A capture costs ${pursuit.damage} hull${pursuit.lost ? ", one fighter" : ""} and 2 turns, earns the bounty and 4 standing, and reduces the target’s infamy by up to 3.</p>
    ${
      state.wanted
        .map((t) => {
          const sector = t.sector ?? (t.name === state.name ? p.sector : undefined);
          const nearby =
            !state.social.friends.includes(t.name) &&
            sector === p.sector &&
            p.sector > 7 &&
            t.name !== state.name;
          return `<div class="row basic"><div><b>${t.name}</b> · ${money(t.bounty)}<small>${t.rank} · ${sector ? sectors[sector].name + " · " + observationLabel(state.intel[sector], state.serverTime) : "Location unknown"}</small></div>
      ${nearby ? button("hunt-" + t.name, "Capture", "secondary", !!state.hostile) : sector > 7 && sector !== p.sector && state.chart.includes(sector) ? go(sector, "Plot route", "secondary") : ""}</div>`;
        })
        .join("") || "<p>No active bounties.</p>"
    }`;
}
function ranks() {
  return careerPanel() + standings();
}
function standings() {
  return token
    ? `${sightings(state)}<h3>Online · ${state.online.length}</h3>
    ${state.online.map((o) => `<div class="row basic"><b>${o.name}</b> ${o.sector === state.player.sector ? "In your sector" : pilotLocation(state, o.name) ? "See last sighting" : "Location unknown"}</div>`).join("")}
    <h3>Top pilots</h3>
    <div class="ranks"><small>Pilot</small><small>Mapped</small><small>Credits</small>
    ${state.ranks.map((r, i) => `<b>${i + 1}. ${r.name}</b><span>${r.mapped}</span><span>${num(r.credits)}</span>`).join("")}</div>`
    : `<p>You're flying solo. Sign in to compete on the leaderboard, trade in shared markets and meet other pilots.</p>${button("login", "Log in", "primary wide")}${button("register", "Create pilot", "secondary wide")}`;
}
function content() {
  const p = state.player,
    j = state.job;
  switch (screen) {
    case "board":
      return boardPanel(state);
    case "combat":
      return combat();
    case "source":
      return sources(state, good);
    case "risk":
      return riskPanel(state);
    case "rescued":
      return `<div class="world-art">${img("haven")}</div><p>${p.log[0]}</p>${button("ship", "Visit Haven shipyard", "primary wide")}`;
    case "recover":
      return recoveryPanel(!!token);
    case "backups":
      return backupPanel();
    case "codes":
      return codesPanel(!!token);
    case "login":
    case "register":
      return login(screen === "register");
    case "trade":
      return trade();
    case "ship":
      return shipyard();
    case "ranks":
      return ranks();
    case "outpost":
      return outpostPanel(state, chosen);
    case "defense":
      return defensePanel(state, orbit);
    case "review":
      return confirmRaid(state, orbit, raidQuote);
    case "log":
      return (
        defenseReports(state) +
        (token
          ? `<h3>Galaxy news</h3>${state.bulletin.map((event) => `<div class="log-line">${icon("radio", 16)}<div>${event.message}<small>${new Date(event.at).toLocaleString()}</small></div></div>`).join("") || '<p class="muted">Colony launches and bounty claims will appear here.</p>'}<h3>Personal log</h3>`
          : "") +
        p.log.map((msg) => `<div class="log-line">${icon("terminal", 16)}${msg}</div>`).join("")
      );
    case "colonies":
      return colonies();
    case "planet":
      return planetPanel();
    case "profile":
      return `<div class="row balance">${token ? "Session " + state.season : "Solo mode"} <span>${p.visited.length} sectors visited</span></div>
      <p>${token ? "Your ship and chart are saved to your account." : "This flight saves locally. Create a pilot to enter the shared galaxy with a fresh ship."}</p>
      ${token ? button("backups", "Backup codes", "secondary wide") + button("recover", "Reset password", "secondary wide") + button("logout", "Log out", "link wide") : button("login", "Log in", "primary wide") + button("register", "Create pilot", "secondary wide") + button("title", "Title screen", "link wide")}`;
    case "contract":
      return `
      <div class="row agent">${img("npc" + ((p.sector - 1) % 4))}<div><b>${j.name}</b><small>Freight agent · ${sectors[p.sector].name}</small></div></div>
      <p>${j.wait ? "The last shipment just came in. Check back in " + j.wait + " seconds." : "“I need " + j.qty + " units of " + goods[j.good].toLowerCase() + " here at " + sectors[p.sector].name + ". I can offer " + money(j.pay) + " on delivery.”"}</p>
      <p class="row balance">In hold <span>${p.cargo[j.good]} / ${j.qty} ${goods[j.good]}</span></p>
      ${button("job", "Deliver · " + money(j.pay), "primary wide", !!j.wait || j.qty > p.cargo[j.good])}
      ${sources(state, j.good)}`;
    case "help":
      return `
      <h3>Explore</h3><p>Choose a sector and confirm the jump. Drag the map, pinch or scroll to zoom, and use the crosshair to find your ship. Question marks are unexplored sectors. Travel through mapped sectors in one trip.</p>
      <p>First visits earn 350 cr. The first pilot to chart a frontier sector earns 1,500 cr instead. Visit all ${num(total)} sectors for a 50,000 cr bonus.</p>
      <h3>Supply and demand</h3><p>Every port exports two commodities. Other stock is reserved for local industry. Sell imports to the port, or deliver them to a freight agent or passing merchant. Select an import in Trade to find suppliers on your chart. Pilots can also supply shortages through trading posts.</p>
      <h3>Regions and wormholes</h3><p>Hot regions have more raiders. Each hits 6 harder and pays a 250 cr bonus. Calm regions have fewer ambushes. Look for violet spirals on the map. Cross at the entrance for one jump of fuel and one extra turn. Once both ends are charted, flight plans use the fastest known route. Scanners and probes follow ordinary links.</p>
      <h3>Fighters and ship loss</h3><p>Turn on escorts in Ship, Ranks or combat. Up to a quarter of your fighter bays, rounded up, can launch. Each blocks up to 3 damage against raiders, convoys and wanted pilots. At least 1 hull damage gets through. Every 50 damage blocked costs a fighter. Wear follows your fleet. Planetary attacks use separate defenses.</p>
      <p>If a raider would destroy your ship, evade, leave, repair at port or risk a last stand. A last stand costs 3 turns. You have a 50% chance to win with 1 hull. On defeat you lose freight, passengers evacuate and you get a free Kestrel at Haven. Reclaim the lost ship at a shipyard for 15% of its price or 12,000 credits for a flagship. Offline bounty capture preserves the ship.</p>
      <h3>Ports &amp; rescue</h3><p>All ports offer fuel, repairs and trade. Shipyards sell ships and upgrades. Military bases supply fighters, mines, bombs, probes and Seed torpedoes. Haven offers every service. Select Ship for directions. If you lack fuel for one jump, an emergency tug can deliver the shortfall at a premium in a belt, even if you are broke.</p>
      <h3>Survey reports</h3><p>Only your current sector is live. Visits record prices, traffic, pilots, raiders and planets. Each remote report shows its source and age. A shipyard scanner checks every adjacent sector. Send a probe up to four jumps from Ship or the map. Each operation takes one turn. Scouting awards no survey credits.</p>
      <h3>Corporations &amp; alliances</h3><p>Open BBS → Manage to found or join a corporation. Leaders invite registered pilots and offer alliances to other corporations. Both groups must agree. Your corporation automatically updates reports on sectors you both know. Enable chart sharing to show your personal discoveries to your corporation and its direct allies. Mint rings mark shared sectors. Travel there for your own survey credit.</p>
      <p>Friends can fund upgrades, deploy fighters and lay mines in orbit. Citadels let allies share fuel reserves and repair hulls. Only founders can collect income, harvest crops, recall defenses or change fighter production. Check Log for contributions. Leave a public post, write to your corporation or an allied board, or send private pilot mail in BBS. The galaxy retains the latest 200 messages across boards and mail.</p>
      <h3>World classes</h3><p>Seed torpedoes reveal a world’s class at launch. Build farms to produce provisions. Load them into your hold for trade, new farms and colony aid.</p>
      ${Object.entries(worldClasses)
        .map(
          ([id, t]) =>
            `<div class="row agent basic">${img(planetIcon(id))}<div><b>${t.code} · ${t.name}</b><small>${t.trait}. One provision per farm every ${t.hours} hours.</small></div></div>`,
        )
        .join("")}
      <h3>Turns &amp; raiders</h3><p>Pilots receive ${daily} turns at midnight UTC. Each jump costs 1–3 turns depending on ship type. Refueling does not restore turns. Hostile ships can stop a long trip. Fight for the bounty, spend credits on decoys, or jump away. Open Ranks to hunt wanted pilots, raid convoys and unlock exclusive ships.</p>
      <h3>Trade</h3><p>Buy cargo where supplies are high, then sell at another port. Compare port prices by selecting destinations. Mine belts for free cargo or complete freight contracts. Visit a shipyard to switch ships.</p>
      <h3>Settle</h3><p>Use Planets to launch a Seed torpedo beyond the core. Each sector can hold up to five independently owned planets. Pick up colonists in Planets at any core port, then ferry them to your colony. Expand with cargo and return to collect income. A level-three citadel holds 5,200 cr, about a day of full industrial output.</p>
      <h3>Outposts &amp; traffic</h3><p>Open a trading post at a frontier port and offer cargo to other pilots. A mine in a frontier belt produces iron ore while you’re away. You can run three outposts. Visit each site to load cargo or collect proceeds. Public ports and mining stay available to everyone.</p>
      <p>Civilian ships travel every three minutes. Check the sector panel for cargo requests. Only one pilot can fill a ship’s order at each stop.</p>
      <h3>Fighter production</h3><p>Build a factory and start production on your planet. Each fighter uses 200 cr of colony output. The line pauses when your defenses are full. You can also buy fighters outright.</p>
      <h3>Planet defenses</h3><p>In orbit, visit your planet and choose Manage defenses. Fighters and citadels stay on duty. One mine fires if the permanent defenses would let a raider through. When defense matches or beats ship power, the treasury is safe. Founders can recall unused equipment to their ship.</p>
      <p>Only a deliberate raid or bombardment triggers defenses. Inspect another pilot’s planet to preview an attack. Each attempt costs ${raidTurns} turns and hull, then shields the planet for ${shieldHours} hours. Raiders can take up to half the treasury. Treasury raids leave settlers and buildings untouched. Open Log to see who attacked while you were away.</p>
      <h3>Bombardment</h3><p>Inspect a rival’s defenses to target a planet with a factory and 250 or more settlers. Buy a bomb for ${money(bombCost)} at a military base or Haven. Launching it costs ${bombTurns} turns. It pays no loot, displaces up to 20% of settlers and halves output for up to 36 hours. Defense reduces both effects. Interception still consumes the bomb. The planet gains ${bombShieldHours} hours of protection against further bombardment. The colony retains its buildings and owner, and its population can recover naturally or by ferry.</p>
      <h3>Shared galaxy</h3><p>Guest flights save locally. Each signed-in pilot has a personal chart in a shared world. Port inventories, mining, contracts, discoveries and colonies affect everyone. Ranks shows online callsigns and your last sightings. While wanted, your ship can be captured offline. Park in the core for safety.</p>
      ${!token ? button("login", "Log in to play together", "primary wide") : ""}`;
  }
}
function show(next) {
  if (screen !== next) modal.scrollTop = 0;
  screen = next;
  modal.classList.toggle("bbs-modal", next === "board");
  if (next === "log") reportBadge();
  const titles = {
    board: "Starhaul BBS",
    combat: "Raider encounter",
    source: "Find cargo",
    risk: "Last stand",
    rescued: "Rescued at Haven",
    login: "Pilot login",
    recover: "Reset password",
    backups: "Backup codes",
    codes: "Save your backup codes",
    register: "Create pilot",
    trade: sectors[state.player.sector].name + " market",
    ship: "My ship",
    ranks: "Ranks & bounties",
    log: "Flight log",
    defense: "Planet defenses",
    review: raidQuote?.bomb ? "Confirm bombardment" : "Confirm raid",
    outpost: state.outposts?.[chosen]?.name || (hasPort(chosen) ? "Trading post" : "Asteroid mine"),
    colonies: "Planets",
    planet: state.planets[orbit]?.name || "Create planet",
    contract: "Local contract",
    profile: token ? state.name : "Guest Pilot",
    help: "Flight manual",
  };
  const top = modal.scrollTop;
  const stamp =
    ["planet", "defense", "outpost"].includes(next) && chosen !== state.player.sector
      ? reportStamp(state, chosen)
      : "";
  document.body.append($("#notice"));
  modal.innerHTML = `<div class="row title"><h2 id="modal-title">${titles[next]}</h2><button data-do="close" aria-label="Close">${icon("x")}</button></div>${stamp}${content()}`;
  if (!modal.open) modal.showModal();
  if (next === "board") boardBadge();
  markActive();
  modal.scrollTop = top;
}

async function handle(command) {
  if (busy) return;
  const [op, value] = command.split("-");
  const p = state.player;
  if (command === "copyCodes") return copyCodes();
  if (["recover", "backups", "login"].includes(command)) {
    const name = token
      ? state.name
      : $("#code-pilot")?.textContent || $("#modal input[name=name]")?.value || "";
    show(command);
    $("#modal input[name=name]").value = name;
    return;
  }
  if (command === "solo") {
    landing(false);
    draw(true);
    return;
  }
  if (command === "title") {
    close();
    landing(true);
    return;
  }
  if (op === "wormhole") return action({ type: "wormhole", to: +value });
  if (op === "source") {
    good = +value;
    return show("source");
  }
  if (op === "escort") return action({ type: "escort", enabled: value === "on" }, screen);
  if (op === "reclaim") return action({ type: "reclaim", index: +value }, "ship");
  if (command === "reload") return action({ type: "reload" }, "ship");
  if (command === "risk" && state.hostile) return show("risk");
  if (command === "riskShip" && screen === "risk")
    return action({ type: "fight", lastStand: true, sector: p.sector, ship: p.ship, hull: p.hull });
  if (op === "stock") return action({ type: "stock", unit: value, qty: +command.split("-")[2] }, "ship");
  if (command === "scan") return action({ type: "scan" });
  if (op === "probe") return action({ type: "probe", to: +value });
  if (["takeFuel", "storeFuel", "fixHull"].includes(command)) return action({ type: command }, "planet");
  if (op === "world" && state.planets[+value]) {
    const id = planetSector(+value);
    if (id === p.sector && state.hostile) return show("combat");
    if (id !== chosen) select(id, true);
    orbit = +value;
    return show("planet");
  }
  if (command === "seed") {
    if (state.hostile) return show("combat");
    if (chosen !== p.sector) select(p.sector);
    orbit = null;
    return show("planet");
  }
  if (command === "replay") {
    busy = true;
    close();
    try {
      await playCreation(state.planets[orbit]);
    } finally {
      busy = false;
      show("planet");
    }
    return;
  }
  if (command === "harvest") return action({ type: "harvest", target: chosen }, "planet");
  if (op === "bbs") {
    if (command === "bbs-login" || command === "bbs-register") return show(value);
    if (command === "bbs-refresh") return refresh(true);
    const a = boardCommand(command, state);
    if (a) return action(a, "board");
    modal.scrollTop = 0;
    return show("board");
  }
  if (op === "contact") return action({ type: "contact", id: +value });
  if (command.startsWith("outpost-")) return action(outpostCommand(command, state, chosen), "outpost");
  if (command === "startLine" || command === "pauseLine")
    return action({ type: "production", target: chosen, enabled: command === "startLine" }, "planet");
  if (op === "hunt") return action({ type: "hunt", target: command.slice(5) }, "ranks");
  if (op === "sector") return select(+value, !!screen);
  if (op === "switch") return action({ type: "ship", index: +value }, "ship");
  if (op === "upgrade") return action({ type: "upgrade", part: value }, "ship");
  if (op === "build")
    return action({ type: "develop", part: value, level: state.planets[orbit][value] }, "planet");
  if (op === "deploy" || op === "recall") return action({ type: op, unit: value, qty: 1 }, "defense");
  if (command === "reinforce")
    return action({ type: "develop", part: "citadel", level: state.planets[orbit].citadel }, "defense");
  if (command === "review" || command === "reviewBomb") {
    raidQuote = (command === "reviewBomb" ? bombForecast : raidForecast)(state.planets[orbit], ships[p.ship]);
    return show("review");
  }
  if (command === "launch" && screen === "review")
    return action(
      { type: raidQuote.bomb ? "bombard" : "raidPlanet", target: chosen, quote: raidQuote },
      "defense",
    );
  if (state.hostile && ["trade", "contract", "colonies", "planet", "outpost"].includes(command))
    return show("combat");
  if (
    [
      "combat",
      "register",
      "trade",
      "profile",
      "ship",
      "contract",
      "help",
      "colonies",
      "ranks",
      "log",
      "planet",
      "defense",
      "outpost",
    ].includes(command)
  ) {
    if (command === "colonies" && chosen !== p.sector) select(p.sector);
    if (command === "trade") {
      qty = 1;
      side = "buy";
      if (state.markets[p.sector]?.[good]?.buy === null)
        good = state.markets[p.sector].findIndex((q) => q.buy !== null);
    }
    modal.scrollTop = 0;
    return show(command);
  }
  switch (command) {
    case "board":
      return show("board");
    case "logout":
      busy = true;
      try {
        await api("logout", {});
        enter();
      } catch (e) {
        problem(e);
      } finally {
        busy = false;
      }
      return;
    case "close":
      return close();
    case "map":
    case "back":
    case "locate-fixed":
      select(p.sector, true);
      if (command !== "back") mapControl("locate-fixed");
      return;
    case "jump": {
      if (!state.chart.includes(chosen)) return action({ type: "jump", to: chosen });
      const course = plotFlight(p, chosen, state.chart);
      return action({
        type: "travel",
        to: chosen,
        via: true,
        turns: course.turns,
        jumps: course.path.length - 1,
      });
    }
    case "raid":
      return action({ type: "raid" }, "ranks");
    case "fight":
    case "evade":
      return action({ type: command });
    case "disembark":
      return action({ type: command }, screen);
    case "repair":
    case "rescue":
    case "refuel":
      return action({ type: command }, "ship");
    case "mine":
    case "job":
      return action({ type: command });
    case "aid":
    case "collect":
      return action({ type: command }, "planet");
    case "torpedo":
      return action({ type: command }, screen === "ship" ? "ship" : "colonies");
    case "buy":
    case "sell":
      side = command;
      qty = 1;
      break;
    case "less":
      qty--;
      break;
    case "more":
      qty++;
      break;
    case "max":
      qty = capacity(p);
      break;
    case "confirm":
      return action(order, "trade");
    default:
      if (op === "good") {
        good = +value;
        side = state.markets[p.sector][good].buy === null || p.cargo[good] > 0 ? "sell" : "buy";
        qty = 1;
      } else return mapControl(command);
  }
  show("trade");
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-do]");
  if (btn) handle(btn.dataset.do);
  else if (!busy && screen !== "codes" && e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !busy && !modal.open && !document.body.classList.contains("launching")) {
    if (document.body.classList.contains("full")) mapControl("minimize");
    else select(state.player.sector);
  }
});
modal.addEventListener("cancel", (e) => {
  e.preventDefault();
  if (!busy) close();
});
window.addEventListener("pagehide", () => {
  if (accountScreens.includes(screen)) close();
});
modal.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (busy) return;
  if (e.target.id.startsWith("bbs-")) {
    const post = boardSubmit(e.target, state);
    if (post) return action(post, "board");
    return show("board");
  }
  const data = Object.fromEntries(new FormData(e.target));
  if (e.target.id === "probe-form") return action({ type: "probe", to: Number(data.to) });
  if (e.target.id === "ferry-form")
    return action({ type: canBoard(state.player.sector) ? "board" : "land", qty: Number(data.qty) }, screen);
  if (e.target.id === "planet-form") return action({ type: "found", name: data.name }, "planet");
  if (screen === "recover" && data.password !== data.confirm) {
    $("#error").textContent = "The new passwords don’t match.";
    return;
  }
  const mode = screen;
  const submit = e.target.querySelector("button");
  submit.disabled = true;
  $("#error").textContent = "";
  busy = true;
  revision++;
  try {
    let result;
    if (mode === "backups") result = await api("backup-codes", { password: data.password });
    else if (mode === "recover") {
      result = await api("recover", { name: data.name, code: data.code, password: data.password }, null);
      enter();
    } else {
      result = await api(mode, data, null);
      const { backupCodes, ...next } = result;
      enter(next);
      if (!backupCodes) notify("Welcome aboard, " + next.name + ".");
    }
    if (result.backupCodes) {
      show("codes");
      $("#code-pilot").textContent = result.name;
      $("#backup-list").textContent = result.backupCodes.join("\n");
    }
  } catch (err) {
    if ($("#error"))
      $("#error").textContent = err.status
        ? err.message
        : mode === "recover"
          ? "Connection lost. Try logging in with the new password before using another code."
          : "Could not connect. Please try again.";
  } finally {
    busy = false;
    submit.disabled = false;
  }
});
$("#nav").innerHTML = nav
  .map(([cmd, symbol, name]) => button(cmd, icon(symbol, 23) + "<span>" + name + "</span>"))
  .join("");
markActive();
initChart(select);
draw(true);
if (token) {
  busy = true;
  try {
    enter(await api("state").then((s) => ({ ...s, token })));
  } catch (err) {
    if (err.status === 401) problem(err);
    else {
      token = null;
      landing(true);
      draw();
      notify("Could not resume your pilot. Reload to reconnect or fly solo.");
    }
  } finally {
    busy = false;
  }
} else {
  let resume = false;
  try {
    resume = sessionStorage.getItem("starhaul.soloTab") === "yes";
  } catch {}
  landing(!resume);
}
setInterval(() => {
  if (!document.hidden) refresh();
}, 15000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh();
});
