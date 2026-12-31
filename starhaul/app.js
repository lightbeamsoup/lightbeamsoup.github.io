import { siegeAlerts } from "./conquest-panel.js?v=15";
import { bossLink, bossPanel, sectorLead, orbitalLink, installation } from "./wormhole-panel.js?v=16";
import { conquestQuote } from "./conquest.js?v=15";
import { currentVersion, releases, unreadReleases } from "./updates.js?v=16";
import { plannerLink, plannerPanel, maxSaleButton } from "./planner.js?v=15";
import { saleRoutes, purchaseRoutes, maxSale, routeThreats } from "./cargo.js?v=15";
import { marketNames, cargoPanel, cargoEstimate, pinLimit } from "./cargo-panel.js?v=15";
import { salePreview, tradeHistory, tradeLink } from "./ledger-panel.js?v=15";
import { withdrawal, fullRate, surplusPercent } from "./treasury.js?v=10";
import { instruments, brief, notices, seasonHistory, ticker, flightLog } from "./bridge.js?v=16";
import { relayLink, coveragePanel, reviewSwitch, remoteStatus } from "./relay-panel.js?v=15";
import { shipPanel, shipSections, serviceShortcuts } from "./ship-panel.js?v=15";
import { createManual } from "./manual.js?v=16";
import {
  combatPanel,
  regionLine,
  gatePanel,
  exportLine,
  sources,
  escortPanel,
  riskPanel,
} from "./flight-panel.js?v=15";
import { escortPreview } from "./escorts.js?v=10";
import { wormhole } from "./regions.js";
import { port, setChartDock } from "./ports.js?v=10";
import { isLive, observationLabel } from "./intel.js?v=10";
import {
  portNames,
  reportStamp,
  intelControls,
  pilotLocation,
  sightings,
  seedButton,
} from "./services.js?v=15";
import {
  apply,
  newPlayer,
  newWorld,
  view,
  goods,
  sectors,
  number,
  plotFlight,
  ships,
  capacity,
  cargoCount,
  totalPrice,
  portCapacity,
  hasPort,
} from "./game.js?v=15";
import { buildCost, canBoard, planetKeys, planetSector, maxPlanets } from "./colonies.js?v=15";
import { $, initChart, panorama, mapControl, setChart, planet } from "./chart.js?v=15";
import { button, img, money, num, go } from "./ui.js";
import { bombForecast, defensesAt, raidForecast } from "./defenses.js?v=15";
import { factoryPanel, industrialStatus, colonyServices } from "./industry-panel.js?v=15";
import { outpostPanel, outpostCommand, outpostPrice } from "./outpost-panel.js?v=15";
import { trafficPanel } from "./traffic-panel.js?v=15";
import { defensePanel, defenseLink, confirmRaid, defenseReports } from "./defense-panel.js?v=15";
import { icon } from "./icons.js";

import {
  editDraft,
  resumeDraft,
  boardPanel,
  boardCommand,
  boardSubmit,
  boardReset,
  boardCommit,
  boardUnread,
} from "./board.js?v=10";
import { planetIcon, playCreation } from "./creation.js";
import { recoveryPanel, backupPanel, codesPanel, copyCodes } from "./recovery.js";
import { worldClasses, worldType } from "./worlds.js";

const apiHost = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "http://localhost:8787"
  : "https://starhaul.joshcodes-ai.workers.dev";
const sessionKey = "starhaul.session",
  gameKey = "starhaul.solo.2";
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
let solo = read(gameKey) || {
  player: newPlayer(),
  world: { ...newWorld(), dockSeed: crypto.getRandomValues(new Uint32Array(1))[0] },
};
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
const bulletin = $("#brief");
const { notify, clear: clearNotices } = notices($("#notice"));
let seasons;
bulletin.addEventListener("cancel", (e) => e.preventDefault());
function briefingStatus() {
  const briefed = token ? state.player.briefed === state.season : read("starhaul.brief.solo.2");
  const seen = token ? state.player.updateSeen : read("starhaul.update.solo.2");
  return { newSeason: !briefed, unread: unreadReleases(briefed, seen) };
}
function updateNotice(review = false) {
  if (bulletin.open) return;
  const { newSeason, unread } = briefingStatus();
  if (!review && !unread.length) return;
  bulletin.innerHTML = brief(state, !token, review ? releases : unread, newSeason, review);
  bulletin.showModal();
}
async function acknowledge() {
  if (!bulletin.open || busy) return;
  if (!briefingStatus().unread.length) return bulletin.close();
  const buttons = bulletin.querySelectorAll("button");
  busy = true;
  buttons.forEach((b) => (b.disabled = true));
  revision++;
  try {
    if (token) {
      state = await api("action", {
        action: { type: "acknowledge", season: state.season, update: currentVersion },
        version: state.version,
      });
      draw();
    } else {
      save("starhaul.brief.solo.2", true);
      save("starhaul.update.solo.2", currentVersion);
    }
    bulletin.close();
  } catch (err) {
    if (err.status === 401) {
      bulletin.close();
      problem(err);
    } else
      bulletin.querySelector('[role="alert"]').textContent =
        "Couldn’t save your acknowledgement. Refresh and try again.";
  } finally {
    busy = false;
    buttons.forEach((b) => (b.disabled = false));
  }
}
let shipTab = "overview";
const manual = $("#manual");
const openGuide = createManual(
  manual,
  (command) => {
    if (command === screen || (screen === "ship" && command === "ship-" + shipTab)) return;
    if (command.startsWith("sector-")) select(Number(command.slice(7)), true);
    else handle(command);
  },
  markActive,
);
const helpTopics = {
  coverage: "coverage",
  trade: "trade",
  ledger: "trade",
  cargo: "trade",
  planner: "trade",
  bosses: "wormholes",
  gateBuild: "wormholes",
  gateConfirm: "wormholes",
  source: "trade",
  contract: "trade",
  outpost: "trade",
  colonies: "planets",
  planet: "planets",
  defense: "defenses",
  log: "defenses",
  ranks: "combat",
  combat: "combat",
  rescued: "combat",
  board: "crew",
  profile: "account",
  login: "account",
  register: "account",
  recover: "account",
};
function currentTopic() {
  return screen === "ship" ? shipSections[shipTab][2] : helpTopics[screen];
}
function help(topic) {
  const form = modal.querySelector("#bbs-post, #planet-form, .bbs-inline input:not([type=hidden])");
  const readingOnly =
    document.body.classList.contains("launching") ||
    (modal.open && (form || accountScreens.includes(screen)));
  openGuide(topic, readingOnly ? null : state);
}

let cargoFilter = null;
let showPins = read("starhaul.cargoPins") !== false;
let sales, plans;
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
  haven: "Agricultural complex",
  green: "Biotech terminal",
  purple: "Electronics terminal",
  lava: "Refinery",
  ice: "Crystal terminal",
  station: "Fabrication plant",
  belt: "Asteroid belt",
  empty: "Open space",
};
let raidQuote, relayQuote, gateTarget;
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
const accountScreens = ["recover", "backups", "codes", "login", "register"];
function close() {
  document.body.append($("#notice"));
  if (accountScreens.includes(screen)) modal.replaceChildren();
  const codes = screen === "codes";
  screen = "";
  modal.close();
  if (codes && token && !document.body.classList.contains("launching")) updateNotice();
  markActive();
}
function markActive() {
  for (const btn of document.querySelectorAll("nav button"))
    btn.classList.toggle(
      "active",
      btn.dataset.do ===
        (manual.open
          ? "help"
          : screen === "coverage" || screen === "transfer"
            ? "colonies"
            : screen === "planner"
              ? "trade"
              : screen || "map"),
    );
}
function drawChart(focus) {
  const cargoPins = showPins ? sales.routes.slice(0, pinLimit) : [];
  setChart({ ...state, cargoPins }, chosen, focus);
  details();
}
function draw(focus = false) {
  const p = state.player;
  if (cargoFilter !== null && (!p.cargo[cargoFilter] || p.cargo.filter(Boolean).length < 2)) cargoFilter = null;
  sales = saleRoutes(state, cargoFilter);
  plans = undefined;
  setChartDock(state.deepDock);
  $("#stats").innerHTML = instruments(state);
  $("#ticker").innerHTML = ticker(p);
  $("#account").innerHTML =
    button(
      "profile",
      `${img("pilot")}<span>${token ? state.name : "Guest Pilot"}<small>${token ? "<i></i> " + state.online.length + " online" : "Solo mode"}</small></span>${token ? icon("chevron-down", 16) : ""}`,
      "profile",
    ) + (token ? "" : button("login", "Log in", "login"));
  reportBadge();
  drawChart(focus);
}
function outpostLink(id) {
  const site = state.outposts?.[id];
  if (id <= 7 || (!site && id !== state.player.sector)) return "";
  const mine = sectors[id].kind === "belt";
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
  const { path, turns, crossings, gateLegs } = plotFlight(p, id, state.chart, state.gates),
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
      <b>${charted ? dest.name : "Uncharted"}</b><span class="charge">${ships[p.ship].turns} T</span>${icon("chevron-right", 17)}`,
        "lane",
      );
    })
    .join("");
  const primary = state.hostile
    ? button("combat", icon("triangle-alert") + (state.hostile.boss ? "Boss encounter" : "Raider encounter"), "primary wide")
    : hasPort(id)
      ? button("trade", icon("arrow-left-right") + "Trade at port", "primary wide")
      : s.kind === "empty"
        ? state.outposts[id]
          ? button("outpost", "Visit trading post", "primary wide")
          : button("ship-sensors", icon("radar", 16) + "Sector sensors", "primary wide")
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

  const travel =
    steps < 1
      ? "<p>No charted route yet.</p>"
      : steps > 1 && !known
        ? button(
            "sector-" + path[steps - 1],
            "Route via " + sectors[path[steps - 1]].name + icon("arrow-right"),
            "primary wide",
          )
        : button(
            "jump",
            icon("navigation", 18) +
              (crossings
                ? "Via wormhole · " + turns + " turns"
                : steps > 1
                  ? "Travel · " + steps + " jumps"
                  : "Jump to sector") +
              (crossings ? "" : " · " + turns + (turns === 1 ? " turn" : " turns")),
            "primary wide",
          );
  const job = state.job;
  const current = sectors[p.sector];
  const market = state.markets[id];
  const live = isLive(report);
  const threats = routeThreats(state);
  $("#inspector").innerHTML = `
    <div class="panorama ${known ? "" : "fog"}">${known ? panorama(id) : ""}
    <div class="overline">${here ? icon("crosshair", 15) : icon("scan", 15)} Sector ${number(id)}</div>
    ${here ? "" : button("back", icon("x", 18), "back")}</div>
    <div class="info">
      <div class="row"><h2>${known ? s.name : "Uncharted"}</h2>${badge}</div>
      <div class="muted subtype">${known ? desc[s.kind] + (hasPort(id) ? " <i>·</i> " + portNames[port(id)] : s.kind === "belt" ? " <i>·</i> Mining zone" : "") : "No survey data"}</div>
      ${known ? regionLine(id) : ""}
      ${known && !here ? reportStamp(state, id) : ""}
      ${here ? primary : travel}
      ${here ? (state.hostile ? "" : cargoEstimate(sales.here)) : cargoEstimate(sales.routes.find((offer) => offer.id === id))}
      ${here ? serviceShortcuts(id) : ""}
      ${here && hasPort(id) ? bossLink(state) : sectorLead(state, id)}
      ${!here && report?.enemy ? '<p class="danger">' + (live ? "Raider present" : "Raider sighted") + " · " + report.enemy + "</p>" : ""}
      ${known ? gatePanel(state, id) : ""}
      ${known ? exportLine(id) : ""}
      ${intelControls(state, id)}
      ${worlds.length ? '<h3 class="system-label">Planets · ' + worlds.length + " / 5</h3>" + worlds.map((key) => button("world-" + key, img(planetIcon(state.planets[key].worldClass), "small-world") + state.planets[key].name + icon("chevron-right", 16), "planet-link wide")).join("") : ""}
      ${here && id > 7 && worlds.length < maxPlanets ? button("seed", icon("globe") + "Create planet", "secondary wide") : ""}
      ${here && s.kind === "empty" && state.outposts[id] && !state.hostile ? "" : outpostLink(id)}
      ${here && state.coverage?.sites[id] && !state.coverage.active.includes(id) ? relayLink(state) : ""}
      ${here && id > 7 && !state.hostile ? button("ranks", icon("trophy", 16) + "Bounties & piracy", "secondary wide") : ""}
      ${state.claims[id] ? `<p class="claim">Discovered by ${state.claims[id]}</p>` : ""}
      ${locals.length && known ? button("ranks", icon("users", 16) + (live ? "In sector · " : "Last seen · ") + locals.join(", "), "secondary wide sighting") : ""}
    </div>
    ${trafficPanel(state, id)}
    ${!here ? remoteStatus(state, id) : ""}
    ${
      here
        ? `<section class="routes"><h3>${icon("route", 17)}Jump routes <small>${s.links.length}</small></h3>${ports}</section>
    ${
      job
        ? `<section class="contract">
      <h3>${icon("radio", 17)}Local contract</h3>
      ${button("contract", `${img("npc" + ((id - 1) % 4))}<span><b>${job.name}</b><small>${job.wait ? "Returns in " + job.wait + "s" : job.qty + " × " + goods[job.good] + " · <strong>" + money(job.pay) + "</strong>"}</small></span>${icon("chevron-right", 16)}`, "job wide")}
    </section>`
        : ""
    }`
        : `<section class="routes"><h3>${icon("route", 17)}Flight plan</h3>
      <p>${path.map((next, i) => (gateLegs?.[next] ? "Planetary link → " : i && wormhole(path[i - 1]) === next ? "Wormhole → " : "") + (state.chart.includes(next) ? sectors[next].name : "Sector " + number(next))).join(" → ")}</p>
      ${steps > 0 ? `<p class="muted">${steps} jump${steps === 1 ? "" : "s"} · ${turns} turns</p>` : ""}
      ${path.slice(1).some((to) => threats.has(to)) ? '<p class="danger">Raider reported on route. Travel stops if you encounter one.</p>' : ""}
      ${state.social.shared.includes(id) ? '<p class="ally-note">Shared by your crew. Fly here to add it to your own chart.</p>' : ""}
      ${!known ? "<p>Explore by ship or send a probe. Earn up to 1,500 credits for the first visit.</p>" : ""}
      ${market ? `<h3>${live ? "Live port prices" : "Last port prices"}</h3>${reportStamp(state, id)}<div class="survey-prices"><small>Goods</small><small>Stock</small><small>Buy</small><small>Sell</small>${market.map((q, i) => `<span>${goods[i]}</span><span>${q.stock}</span><b>${q.buy ?? "—"}</b><b>${q.sell}</b>`).join("")}</div>` : ""}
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
  drawChart(focus);
}
async function api(path, body, session = token) {
  const res = await fetch(apiHost + "/" + path + "?release=2", {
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
function enter(next, deferBrief = false) {
  clearNotices();
  bulletin.close();
  seasons = undefined;
  manual.close();
  revision++;
  boardReset();
  const previous = token;
  token = next?.token || null;
  // A stale tab may see a 401 after another tab has already logged back in.
  if (token || previous === read(sessionKey)) save(sessionKey, token);
  state = next || offline();
  cargoFilter = null;
  landing(!next);
  chosen = state.player.sector;
  close();
  draw(true);
  if (next && !deferBrief) updateNotice();
  const siege = next?.sieges?.find((s) => s.owner === state.name);
  if (siege) notify(siege.name + " is under siege. Open Log and send defenses.", 2);
}
function problem(error) {
  if (error.status === 401) {
    enter();
    show("login");
  }
  notify(error.status || !token ? error.message : "Unable to reach the shared galaxy. Try again.");
}
async function refresh(requested = false) {
  if (busy) return;
  const version = revision;
  try {
    const next = token ? await api("state") : offline();
    if (version !== revision || busy) return;
    if (next.season !== state.season) {
      manual.close();
      boardReset();
      state = next;
      chosen = next.player.sector;
      close();
      draw(true);
      clearNotices();
      seasons = undefined;
      bulletin.close();
      updateNotice();
      return;
    }
    if (next.player.sector !== state.player.sector) {
      chosen = next.player.sector;
      close();
    }
    if (next.career.captures > state.career.captures)
      notify("Captured by " + next.career.lastHunter + ". Your bounty was claimed.", 2);
    if (
      (state.social.shared.length || state.gates?.length) &&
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
    const critical = next.reports?.filter((r) => r.at > (state.reports?.[0]?.at ?? 0) && !r.support) || [];
    for (const report of critical) {
      const event = report.event === "breach" ? "Siege underway" : report.event === "conquer" ? "Planet lost" : "Attack";
      notify(event + " in sector " + report.sector + ". Open Log for the defense report.", 2);
    }
    const changedPilot = next.version !== state.version;
    const changedFoe = state.hostile?.boss !== next.hostile?.boss;
    state = next;
    draw();
    if (
      document.activeElement?.id === "wing-limit" &&
      !changedPilot &&
      !changedFoe &&
      !requested &&
      (screen !== "combat" || next.hostile)
    )
      return;
    if (screen === "transfer" && (changedPilot || next.hostile)) {
      show("coverage");
      return;
    }
    if (screen === "risk" && (changedPilot || changedFoe || !next.hostile)) {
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
      if ($("#bbs-post") || (!requested && field && (field.value || field === document.activeElement)))
        return;
      const corp = field?.form.elements.namedItem("corp")?.value;
      show("board");
      const replacement = field && modal.querySelector("#" + field.form.id + " input:not([type=hidden])");
      if (replacement && corp === replacement.form.elements.namedItem("corp")?.value)
        replacement.value = field.value;
      return;
    }
    if (screen === "colonies" && $("#ferry-form")) {
      // Keep the pending passenger quantity and focus while the holdings refresh.
      const lists = $("#holding-lists");
      if (lists) lists.innerHTML = holdingLists();
      return;
    }
    if (
      ["combat", "contract", "planet", "bosses", "gateBuild", "gateConfirm", "ranks", "coverage", "colonies", "log", "ledger", "cargo", "planner", "defense", "outpost"].includes(
        screen,
      ) &&
      (!$("dialog form") || (screen === "outpost" && !$("#post-editor[open]")))
    )
      show(screen);
  } catch (err) {
    if (version === revision && (requested || err.status === 401)) problem(err);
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
    draw(a.type === "probe" || a.type === "transit");
    if (a.type === "found") {
      document.body.classList.remove("pending");
      await playCreation(state.planets[orbit]).catch(() => {});
    }
    if (a.lastStand && state.player.sector === 1) show("rescued");
    else if (state.hostile && ["jump", "travel", "wormhole", "transit"].includes(a.type)) show("combat");
    else if (after) {
      show(after);
      modal.scrollTop = scroll;
    }
    const line = state.player.log[0];
    notify(
      line,
      /destroyed|lost ship/i.test(line)
        ? 2
        : /discovery|founded|collected|bounty|reclaimed|defeated/i.test(line)
          ? 1
          : 0,
    );
  } catch (err) {
    problem(err);
    if (err.status === 409 || err.status === 400 || (!token && screen === "trade"))
      setTimeout(async () => {
        await refresh();
        if (screen === "trade") show("trade");
        if (screen === "outpost" && a.op === "prices") show("outpost");
        if (screen === "review") show("defense");
        if (screen === "gateConfirm") show("gateBuild");
      }, 100);
  } finally {
    busy = false;
    document.body.classList.remove("pending");
  }
}

let good = 0,
  side = "buy",
  qty = 1,
  order,
  maxOrder,
  reviewPort;
function trade() {
  const p = state.player;
  if (!hasPort(p.sector))
    return button("cargo", icon("boxes", 16) + "Cargo hold", "secondary wide") + tradeLink(p) + (sectors[p.sector].kind === "empty"
      ? `<p>Open space. No public port here.</p>${outpostLink(p.sector)}${button("ship-sensors", "Check nearby sectors", "secondary wide")}`
      : `<p>There's no port at this mining belt. Visit a trade port to buy or sell.</p>${button("mine", "Mine asteroids", "primary wide", !!state.mines[p.sector])}`);
  const items = state.markets[p.sector];
  const names = marketNames(p);
  const item = items[good];
  if (item.buy === null) side = "sell";
  const buy = side === "buy";
  const limit = buy
    ? Math.min(item.stock, capacity(p) - cargoCount(p))
    : Math.min(p.cargo[good], portCapacity - item.stock);
  let max = limit;
  while (buy && max > 0 && totalPrice(item, good, max, true) > p.credits) max--;
  qty = Math.min(qty, Math.max(1, max));
  const cost = totalPrice(item, good, qty, buy);
  order = { type: side, good, qty, price: item[side], stock: item.stock };
  maxOrder = !buy && max ? maxSale(state, good) : null;
  plans ??= purchaseRoutes(state);
  const links = sectors[p.sector].links.filter((id) => state.markets[id]);
  const best = links.sort((a, b) => state.markets[b][good].sell - state.markets[a][good].sell)[0];
  return `
    <div class="row balance">${money(p.credits)} ${button("cargo", "Cargo " + cargoCount(p) + " / " + capacity(p) + icon("chevron-right", 15), "open-hold")}</div>
    ${plannerLink(plans, reviewPort)}
    ${exportLine(p.sector)}
    <div class="table-head"><span>Goods</span><span>Port</span><span>Buy</span><span>Sell</span><span>Hold</span></div>
    ${items.map((q, i) => button("good-" + i, `${names[i]}<span>${q.stock}</span><span>${q.buy ?? "—"}</span><span>${q.sell}</span><span>${p.cargo[i]}</span>`, "trade-item " + (i === good ? "picked" : ""))).join("")}
    <div class="switches">${button("buy", item.buy === null ? "Import only" : "Buy", buy ? "picked" : "", item.buy === null)}${button("sell", "Sell", !buy ? "picked" : "")}</div>
    <div class="order">
      ${button("less", icon("minus", 17), "secondary", qty === 1)}
      <b>${qty}</b>${button("more", icon("plus", 17), "secondary", qty >= max)}
      ${button("max", "Max", "secondary", !max)}
      ${button("confirm", max ? (buy ? "Buy" : "Sell") + " · " + money(cost) : buy ? "Cannot buy" : p.cargo[good] ? "Port full" : "None aboard", "primary", !max)}
    </div>
    ${!buy && max ? salePreview(p, good, qty, cost) + maxSaleButton(maxOrder, p, good) : ""}
    ${tradeLink(p)}
    ${item.buy === null ? `<p class="muted">${goods[good]} in storage are reserved for local use. You can sell here.</p>${sources(state, good)}` : ""}
    <p class="muted">Prices change with each unit. A dash means the port only buys that commodity. ${best ? "Best nearby bid for one unit of " + goods[good].toLowerCase() + " · " + money(state.markets[best][good].sell) + " at " + sectors[best].name + reportStamp(state, best) : ""}</p>
    ${bossLink(state)}
    ${button("contract", icon("radio", 16) + "Local contract · " + state.job.name, "secondary wide")}`;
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
function holdingLists() {
  const p = state.player,
    all = Object.entries(state.planets),
    sites = Object.entries(state.outposts ?? {});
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
    ${siegeAlerts(state)}
    <h3>Outposts · ${sites.length + (state.unreportedSites?.length ?? 0)}</h3>
    ${locate(state.unreportedSites, "outpost")}
    ${sites.map(([to, s]) => go(to, img(s.type === "mine" ? "rig-badge" : "post-badge") + `<span>${s.name}<small>${observationLabel(state.intel[to], state.serverTime)}</small><small>${s.owner} · ${s.type === "mine" ? s.stock[0] + " ore" : s.stock.reduce((n, x) => n + x, 0) + " listed"}</small></span>` + icon("chevron-right", 15), "row colony-row")).join("") || (state.unreportedSites?.length ? "" : '<p class="muted">Build a mine in a frontier belt or open a trading post at a frontier port.</p>')}
    <h3>Known colonies · ${all.length + pending.length}</h3>
    ${locate(pending, "colony")}
    ${all.map(([to, c]) => button("world-" + to, `${img(planetIcon(c.worldClass), "planet-thumb")}${defensesAt(c).total ? img("defense-badge") : ""}<span>${c.name}<small>${sectors[planetSector(to)].name} · ${c.owner}</small><small>${observationLabel(state.intel[planetSector(to)], state.serverTime)}</small></span><b>${num(c.population)} settlers</b>${icon("chevron-right", 15)}`, "row colony-row")).join("") || (pending.length ? "" : '<p class="muted">No colonies on your chart yet.</p>')}`;
}
function colonies() {
  const p = state.player,
    id = p.sector;
  const local = planetKeys(state.planets, id);
  return `
    <div class="world-art">${img("green")}</div>
    <div class="row balance">Seed torpedoes × ${p.torpedoes}<span>${money(p.credits)}</span></div>
    ${relayLink(state)}
    ${button("bosses",icon("orbit",16) + "Wormhole pairs · " + (p.wormholePairs ?? 0) + icon("chevron-right",16), "secondary wide")}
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
    <div id="holding-lists">${holdingLists()}</div>`;
}
function collectionLine(amount, here) {
  const { net, fee, remaining } = withdrawal(state.player, amount, state.serverTime);
  return `<details class="collection">
 <summary>Full-rate allowance · ${money(remaining)} left today</summary>
 <p>Each UTC day you keep the first ${money(fullRate)} collected across all colonies, then ${surplusPercent}% after administration. Stored funds carry over. Local production and fighters are unaffected.</p>
 </details>
 ${fee ? `<p>Administration · −${money(fee)} · Net ${money(net)}</p>` : ""}
 ${here ? button("collect", "Collect " + money(net), "primary wide", !net) : ""}`;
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
    <div class="row balance">${sectors[id].name} <span>Owner · ${c.owner}</span></div>
    ${c.founder && c.founder !== c.owner ? '<small>Founded by ' + c.founder + '</small>' : ""}
    ${orbitalLink(state, orbit)}
    <p class="row">Settlers · ${num(c.population)} / ${num(c.capacity)}<span>+${c.growth} / 20 min</span></p>
    <p class="row">Treasury · ${num(c.cash)} / ${money(c.treasury)}<span>+${c.income} cr / 20 min</span></p>
    ${industrialStatus(c, here ? state.serverTime : state.intel[id]?.at)}
    ${colonyServices(c, p, here, owner, ally)}
    ${ally ? '<p class="ally-note">Allied colony · You can fund construction and defenses from your own ship.</p>' : ""}
    ${defenseLink(c, owner, ally)}
    ${here ? button("aid", "Deliver 3 provisions" + (owner ? " · +60 settlers" : " · +300 cr"), "secondary wide", c.population === c.capacity) : go(id, "Plot route to " + sectors[id].name, "primary wide")}
    ${owner && (here || isLive(state.intel[id])) ? collectionLine(c.cash, here) : ""}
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
    <p class="muted">The Meridian Patrol pays bounties for defeating raiders (+2 standing). Raid a civilian convoy to earn 1,400 cr and 1 infamy. It costs ${convoy.damage} hull${convoy.lost ? ", " + convoy.lost + " fighters" : ""} and 2 turns, and adds 750 cr to your bounty.</p>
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
    <p class="muted">Wanted ships can be captured in the same frontier sector, even when parked offline. Return to the core for safety. A capture costs ${pursuit.damage} hull${pursuit.lost ? ", " + pursuit.lost + " fighters" : ""} and 2 turns, earns the bounty and 4 standing, and reduces the target’s infamy by up to 3.</p>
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
  return bossLink(state) + (token ? button("history", "Season history", "secondary wide") : "") + careerPanel() + standings();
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
      return combatPanel(state);
    case "source":
      return sources(state, good);
    case "risk":
      return riskPanel(state);
    case "rescued":
      return `<div class="world-art">${img("haven")}</div><p>${p.log[0]}</p>${button("ship-fleet", "Visit Haven shipyard", "primary wide")}`;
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
    case "planner":
      plans ??= purchaseRoutes(state);
      return plannerPanel(state, plans, reviewPort);
    case "cargo":
      return cargoPanel(state, sales, cargoFilter, showPins);
    case "ledger":
      return tradeHistory(state);
    case "ship":
      return shipPanel(state, shipTab, ferry);
    case "ranks":
      return ranks();
    case "bosses":
      return bossPanel(state);
    case "gateBuild":
    case "gateConfirm":
      return installation(state, orbit, screen === "gateConfirm" ? gateTarget : null);
    case "outpost":
      return outpostPanel(state, chosen);
    case "defense":
      return defensePanel(state, orbit);
    case "review":
      return confirmRaid(state, orbit, raidQuote);
    case "history":
      return seasonHistory(seasons);
    case "log":
      return (
        siegeAlerts(state) +
        tradeLink(p) +
        button("briefing", "Read the flight briefing", "secondary wide") +
        (token ? button("history", "Season history", "secondary wide") : "") +
        defenseReports(state) +
        (token
          ? `<h3>Galaxy news</h3>${state.bulletin.map((event) => `<div class="log-line">${icon("radio", 16)}<div>${event.message}<small>${new Date(event.at).toLocaleString()}</small></div></div>`).join("") || '<p class="muted">Colony launches and bounty claims will appear here.</p>'}<h3>Personal log</h3>`
          : "") +
        flightLog(p)
      );
    case "coverage":
      return coveragePanel(state);
    case "transfer":
      return reviewSwitch(state, relayQuote.replace);
    case "colonies":
      return colonies();
    case "planet":
      return planetPanel();
    case "profile":
      return `<div class="row balance">${token ? "Session " + state.season : "Solo mode"} <span>${p.visited.length} sectors visited</span></div>
      <p>${token ? "Your ship and chart are saved to your account." : "This flight saves locally. Create a pilot to enter the shared galaxy with a fresh ship."}</p>
      ${token ? button("backups", "Backup codes", "secondary wide") + button("recover", "Reset password", "secondary wide") + button("logout", "Log out", "link wide") : button("login", "Log in", "primary wide") + button("register", "Create pilot", "secondary wide") + button("title", "Title screen", "link wide")}`;
    case "contract":
      if (!j)
        return (
          "<p>No freight agent in open space.</p>" +
          button("ship-sensors", "Sector sensors", "secondary wide")
        );
      return `
      <div class="row agent">${img("npc" + ((p.sector - 1) % 4))}<div><b>${j.name}</b><small>Freight agent · ${sectors[p.sector].name}</small></div></div>
      <p>${j.wait ? "The last shipment just came in. Check back in " + j.wait + " seconds." : "“I need " + j.qty + " units of " + goods[j.good].toLowerCase() + " here at " + sectors[p.sector].name + ". I can offer " + money(j.pay) + " on delivery.”"}</p>
      <p class="row balance">In hold <span>${p.cargo[j.good]} / ${j.qty} ${goods[j.good]}</span></p>
      ${!j.wait && j.qty <= p.cargo[j.good] ? salePreview(p, j.good, j.qty, j.pay) : ""}
      ${button("job", "Deliver · " + money(j.pay), "primary wide", !!j.wait || j.qty > p.cargo[j.good])}
      ${sources(state, j.good)}`;
  }
}
function show(next) {
  if (screen !== next) modal.scrollTop = 0;
  screen = next;
  modal.classList.toggle("bbs-modal", next === "board");
  modal.classList.toggle("ship-modal", next === "ship");
  if (next === "log") reportBadge();
  const titles = {
    board: "Starhaul BBS",
    combat: state.hostile?.boss ? "Boss encounter" : "Raider encounter",
    bosses: "Boss reports",
    gateBuild: "Link planets",
    gateConfirm: "Confirm link",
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
    ledger: "Trade history",
    cargo: "Cargo hold",
    planner: "Trade routes",
    history: "Season history",
    defense: "Planet defenses",
    review: raidQuote?.operation === "breach" ? "Confirm siege"
      : raidQuote?.operation === "conquer" ? "Confirm conquest"
      : raidQuote?.bomb ? "Confirm bombardment" : "Confirm raid",
    outpost:
      state.outposts?.[chosen]?.name || (sectors[chosen].kind === "belt" ? "Asteroid mine" : "Trading post"),
    coverage: "Live sectors",
    transfer: "Switch coverage",
    colonies: "Planets",
    planet: state.planets[orbit]?.name || "Create planet",
    contract: "Local contract",
    profile: token ? state.name : "Guest Pilot",
  };
  const top = modal.scrollTop;
  const stamp =
    ["planet", "defense", "outpost"].includes(next) && chosen !== state.player.sector
      ? reportStamp(state, chosen)
      : "";
  document.body.append($("#notice"));
  const guide = currentTopic()
    ? `<button class="guide-button" data-do="guide-${currentTopic()}" aria-label="Help for this screen" title="Help for this screen (?)">${icon("circle-help", 19)}<span>Help</span></button>`
    : "";
  modal.innerHTML = `<div class="row title"><h2 id="modal-title">${titles[next]}</h2><div class="dialog-tools">${guide}<button data-do="close" aria-label="Close">${icon("x")}</button></div></div>${stamp}${content()}`;
  if (!modal.open) modal.showModal();
  if (next === "board") {
    boardBadge();
    resumeDraft($("#bbs-post"));
  }
  if ($("#notice").classList.contains("show")) modal.append($("#notice"));
  markActive();
  modal.scrollTop = top;
}

async function handle(command) {
  if (busy) return;
  const [op, value] = command.split("-");
  const p = state.player;
  if (command === "clearBrief") return acknowledge();
  if (command === "updates") return openGuide("updates", null);
  if (command === "briefing") return updateNotice(true);
  if (command === "history" && token) {
    show("history");
    const here = token,
      season = state.season;
    try {
      const result = await api("history");
      if (token !== here || state.season !== season) return;
      seasons = result.seasons;
      if (screen === "history") show("history");
    } catch (e) {
      if (token === here) {
        if (screen === "history") show("ranks");
        problem(e);
      }
    }
    return;
  }
  if (command === "help") return help();
  if (op === "guide") return help(value);
  if (command === "cargo") {
    reviewPort = undefined;
    return show("cargo");
  }
  if (command === "planner" && hasPort(p.sector)) return show(state.hostile ? "combat" : "planner");
  if (op === "planbuy" && screen === "planner") {
    const route = plans?.find((plan) => plan.id === +value);
    const item = route?.items.find((row) => row.good === +command.split("-")[2]);
    if (state.hostile) return show("combat");
    if (!item) return show("planner");
    if (chosen !== p.sector) select(p.sector);
    reviewPort = route.id;
    good = item.good;
    side = "buy";
    qty = item.qty;
    return show("trade");
  }
  if (op === "focuscargo" || command === "cargopins") {
    if (op === "focuscargo") {
      cargoFilter = value === "all" || cargoFilter === +value ? null : +value;
      sales = saleRoutes(state, cargoFilter);
    } else {
      showPins = !showPins;
      save("starhaul.cargoPins", showPins);
    }
    drawChart(false);
    show("cargo");
    const focus = value === "all" ? '[data-do^="focuscargo-"]' : '[data-do="' + command + '"]';
    modal.querySelector(focus)?.focus({ preventScroll: true });
    return;
  }
  if (op === "reviewcargo") {
    const item = sales.here?.items.find((row) => row.good === +value);
    if (!item || state.hostile) return show("cargo");
    if (chosen !== p.sector) select(p.sector);
    good = item.good;
    reviewPort = undefined;
    side = "sell";
    qty = item.qty;
    return show("trade");
  }
  if (op === "ship") {
    const section = value || "overview";
    if (!Object.hasOwn(shipSections, section)) return;
    shipTab = section;
    modal.scrollTop = 0;
    show("ship");
    modal.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    return;
  }
  if (command === "coverage") return show("coverage");
  if (op === "replace" && screen === "coverage") {
    relayQuote = { type: "relay", target: p.sector, replace: +value };
    return show("transfer");
  }
  if (command === "connect" && screen === "transfer") return action(relayQuote, "coverage");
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
    updateNotice();
    return;
  }
  if (command === "title") {
    close();
    landing(true);
    return;
  }
  if (command === "bosses") return show("bosses");
  if (command === "gateBuild" && orbit) return show("gateBuild");
  if (op === "linkPlanet" && screen === "gateBuild") {
    gateTarget = +value;
    return show("gateConfirm");
  }
  if (command === "installGate" && screen === "gateConfirm")
    return action({ type: "buildGate", planet: orbit, target: chosen, other: gateTarget }, "planet");
  if (op === "transit") {
    const other = +command.split("-")[2];
    return action({ type: "transit", planet: +value, target: p.sector, other, to: planetSector(other) });
  }
  if (op === "wormhole") return action({ type: "wormhole", to: +value });
  if (op === "source") {
    good = +value;
    return show("source");
  }
  if (op === "wing")
    return action(
      { type: "escort", enabled: true, qty: value === "set" ? $("#wing-limit").valueAsNumber : +value },
      screen,
    );
  if (op === "escort") return action({ type: "escort", enabled: value === "on" }, screen);
  if (op === "reclaim") return action({ type: "reclaim", index: +value }, "ship");
  if (command === "reload") return action({ type: "reload" }, "ship");
  if (command === "risk" && state.hostile) return show("risk");
  if (command === "riskShip" && screen === "risk")
    return action({ type: "fight", boss: state.hostile?.boss, lastStand: true, sector: p.sector, ship: p.ship, hull: p.hull });
  if (op === "stock") return action({ type: "stock", unit: value, qty: +command.split("-")[2] }, "ship");
  if (command === "scan") return action({ type: "scan" });
  if (op === "probe") return action({ type: "probe", to: +value });
  if (command === "fixHull") return action({ type: command }, "planet");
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
    if (command === "bbs-discard") return editDraft($("#bbs-post"), true);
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
  if (op === "deploy" || op === "recall")
    return action({ type: op, unit: value, qty: +(command.split("-")[2] ?? 1) }, "defense");
  if (command === "reinforce")
    return action({ type: "develop", part: "citadel", level: state.planets[orbit].citadel }, "defense");
  if (command === "reviewBreach" || command === "reviewConquer") {
    const operation = command === "reviewBreach" ? "breach" : "conquer";
    raidQuote = { ...conquestQuote(state.planets[orbit]), operation };
    return show("review");
  }
  if (command === "review" || command === "reviewBomb") {
    raidQuote = (command === "reviewBomb" ? bombForecast : raidForecast)(state.planets[orbit], ships[p.ship]);
    return show("review");
  }
  if (command === "launch" && screen === "review")
    return action(
      { type: raidQuote.operation ?? (raidQuote.bomb ? "bombard" : "raidPlanet"), target: chosen, quote: raidQuote },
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
      "contract",
      "colonies",
      "ranks",
      "log",
      "ledger",
      "planet",
      "defense",
      "outpost",
    ].includes(command)
  ) {
    if (["colonies", "trade"].includes(command) && chosen !== p.sector) select(p.sector);
    if (command === "trade") {
      reviewPort = undefined;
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
      const course = plotFlight(p, chosen, state.chart, state.gates);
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
      return action({ type: "fight", boss: state.hostile?.boss });
    case "evade":
      return action({ type: command });
    case "disembark":
      return action({ type: command }, screen);
    case "repair":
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
    case "maxprofit": {
      if (screen !== "trade" || order?.type !== "sell" || !maxOrder) return;
      // A poll may have replaced state since this particular quote was drawn.
      // Never substitute a new quantity or margin for the one on the button.
      const latest = maxSale(state, good);
      const item = state.markets[p.sector][good];
      if (
        latest?.qty !== maxOrder.qty ||
        latest.profit !== maxOrder.profit ||
        item.stock !== order.stock ||
        item.sell !== order.price
      ) {
        show(state.hostile ? "combat" : "trade");
        notify("Sale changed. Review the new quote.");
        return;
      }
      return action({ ...order, qty: maxOrder.qty }, "trade");
    }
    case "confirm":
      return action(order, "trade");
    default:
      if (op === "good") {
        good = +value;
        side = state.markets[p.sector][good].buy === null || p.cargo[good] > 0 ? "sell" : "buy";
        qty = 1;
      } else return mapControl(command);
  }
  reviewPort = undefined;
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
  if (manual.open || bulletin.open) return;
  if (
    e.key === "?" &&
    !busy &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !e.target.closest("input, textarea, select, [contenteditable]") &&
    !["codes", "review", "transfer", "risk", "backups"].includes(screen)
  ) {
    e.preventDefault();
    help(currentTopic());
    return;
  }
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
modal.addEventListener("input", (e) => {
  if (e.target.form?.id === "bbs-post") editDraft(e.target.form);
});
modal.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (busy) return;
  if (e.target.id === "post-prices") return action(outpostPrice(e.target, chosen), "outpost");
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
      enter(next, !!backupCodes);
      if (!backupCodes && !bulletin.open) notify("Welcome aboard, " + next.name + ".");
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
$('nav [data-do="help"]').title = "Flight manual (?)";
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
  if (resume) updateNotice();
}
setInterval(() => {
  if (!document.hidden) refresh();
}, 15000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refresh();
});
