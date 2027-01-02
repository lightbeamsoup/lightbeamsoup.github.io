import * as G from "./game.js?v=12";
import { inspectTrip, examples, partners } from "./synergies.js?v=12";
import { createJournal, tiers } from "./journal.js?v=12";
import { createDaily, specialty } from "./daily.js?v=12";
import { morningBrief } from "./brief.js?v=12";
import { createRecruit } from "./recruit.js?v=12";
import { createParties, suggested, practice } from "./parties.js?v=12";
import { createStockroom, availability } from "./stockroom.js?v=12";
import { createGilding } from "./gilding.js?v=12";
import icons from "./icons.js";
const {
  recipes: R,
  routes,
  materials: M,
  price,
  power,
  rank,
  grade,
  level,
} = G;
const game = document.querySelector("#game"),
  modal = document.querySelector("#modal"),
  toastBox = document.querySelector("#toast");
const storageKey = "emberbell.session",
  endpoint = "https://emberbell.joshcodes-ai.workers.dev/";
let s = G.create(),
  tab = 0,
  revision = 0,
  name = null,
  token = localStorage.getItem(storageKey),
  busy = false,
  timer,
  offset = 0;
let tier = 1,
  archived = false,
  plans = [],
  offline = false;
const pages = ["Shop", "Forge", "Inventory", "Party", "Map"];
const glyphs = ["Store", "Hammer", "Backpack", "Users", "Map"];
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (key, n = 19) =>
  `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">${icons[key]}</svg>`;
const coin = (n) => `<span class="coin"><i></i>${n}</span>`;
function sprite(id, portrait = false) {
  const sheet = portrait
    ? "face"
    : id >= 31
      ? "gear moongear"
      : id >= 16
        ? "gear stormgear"
        : "gear";
  const cell = portrait
    ? id
    : id >= 38
      ? id - 38 + 8
      : id >= 31
        ? id - 31
        : id % 16;
  return `<span aria-hidden="true" class="sprite ${sheet}" style="background-position:${portrait ? (id % 3) * 50 : ((cell % 4) * 100) / 3}% ${portrait ? Math.floor(id / 3) * 100 : (Math.floor(cell / 4) * 100) / 3}%"></span>`;
}
function portraitKind(k) {
  return k < 2
    ? sprite(k, true)
    : `<span aria-hidden="true" class="sprite face companion ${k === 2 ? "sylva" : "lune"}"></span>`;
}
const face = (h) => portraitKind(G.heroKind(h));
const matSprite = (k) =>
  k === "stormglass"
    ? '<span class="sprite gear stormgear" style="background-position:100% 100%"></span>'
    : k === "briar" || k === "moonlace"
      ? `<span class="sprite gear moongear" style="background-position:100% ${k === "briar" ? 100 / 3 : 100}%"></span>`
      : icon(
          ["iron", "ashwood", "linen", "herb"].includes(k) ? "Package" : "Gem",
        );
const collections = [
  "",
  "Village",
  "Cinderweave",
  "Stormglass",
  "Briarheart",
  "Moonlace",
];
const district = (i) => (i >= 13 ? 3 : i >= 9 ? 2 : i >= 5 ? 1 : 0);
const places = [
  "The valley",
  "Stormglass Coast",
  "Walking Forest",
  "Mirror Abbey",
];
const scenes = ["", "coastView", "forestView", "abbeyView"];
const regionStart = [0, 5, 9, 13];
const regionBoss = [4, 8, 12, 16];
const currentTier = (n) => (n >= 14 ? 5 : n >= 10 ? 4 : n >= 6 ? 3 : 1);
const item = (id) => s.items.find((it) => it.id === id);
const title = (it) => esc(it.name || R[it.rid].name);
const heroOf = (it) =>
  s.heroes.find((h) => Object.values(h.gear).includes(it.id));
const listed = (it) => s.shelf.find((v) => v.id === it.id);
const stock = (it) => !heroOf(it) && !listed(it);
const when = (ms) =>
  new Date(ms).toLocaleString([], {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
const materials = (obj) =>
  Object.entries(obj)
    .map(([m, n]) => n + " × " + M[m])
    .join(" · ");
const tag = (t) => `<span class="tag">${t}</span>`;
const row = (...parts) => `<div class="row">${parts.join("")}</div>`;
const note = (t) => `<p class="note">${t}</p>`;
const section = (text, end = "") =>
  `<div class="section"><h2>${text}</h2><i></i>${end}</div>`;
let mainActions = [],
  dialogActions = [],
  current = mainActions;
function btn(text, fn, cls = "", disabled = false, aria = "") {
  const id = current.push(fn) - 1;
  return `<button class="${cls}" data-action="${id}" ${disabled ? "disabled" : ""} ${aria ? 'aria-label="' + esc(aria) + '"' : ""}>${text}</button>`;
}
function toast(t) {
  clearTimeout(timer);
  toastBox.classList.toggle(
    "lit",
    t.includes(" active") || (t.includes("→") && t.includes("power")),
  );
  toastBox.textContent = t;
  (modal.open ? modal : document.body).append(toastBox);
  toastBox.classList.add("visible");
  timer = setTimeout(() => toastBox.classList.remove("visible"), 3800);
}
function hide() {
  modal.close();
  document.body.append(toastBox);
}
function show(heading, body, back) {
  current = dialogActions = [];
  modal.innerHTML = `<div class="dialogTop">${back ? btn(icon("ArrowLeft"), back, "circle", false, "Back") : ""}<h2 id="modalTitle">${heading}</h2>${btn(icon("X"), hide, "circle", false, "Close")}</div><div class="inside stack">${body()}</div>`;
  const selectedTab = modal.querySelector(".skillTabs .chosen");
  if (selectedTab) selectedTab.setAttribute("aria-current", "true");
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function go(i) {
  hide();
  tab = i;
  render();
  window.scrollTo(0, 0);
}
document.addEventListener("click", (e) => {
  if (busy) return;
  if (e.target === modal) {
    const b = modal.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      hide();
  }
  const el = e.target.closest("button[data-action]");
  if (el)
    (modal.contains(el) ? dialogActions : mainActions)[el.dataset.action]();
});
async function request(path, body = {}) {
  const res = await fetch(endpoint + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const result = await res.json();
  if (!res.ok)
    throw Object.assign(new Error(result.error || "Unable to save."), {
      status: res.status,
      path,
    });
  if (result.token) {
    token = result.token;
    localStorage.setItem(storageKey, token);
  }
  if (result.state) {
    if (
      currentTier(result.state.cleared) !== currentTier(s.cleared) ||
      result.state.cleared < s.cleared
    )
      tier = currentTier(result.state.cleared);
    // Reset stale drafts before rendering the next day. A same-day focus
    // refresh should leave the displayed trip and its dispatch action in sync.
    if (
      s.cleared !== result.state.cleared ||
      s.day !== result.state.day ||
      s.closed !== result.state.closed ||
      s.heroes.map((h) => h.name).join() !==
        result.state.heroes.map((h) => h.name).join()
    ) {
      region = null;
      plans = [];
    }
    s = result.state;
    revision = result.revision;
    name = result.name;
    offset = result.now - Date.now();
    offline = false;
  }
  return result.message;
}
async function run(task, after) {
  if (busy) return;
  busy = true;
  document.body.classList.add("busy");
  try {
    const message = await task();
    hide();
    render();
    after?.();
    if (
      message &&
      (!modal.open ||
        !["Crafted ", "Reforged ", "Orchard Lane freed"].some((prefix) =>
          message.startsWith(prefix),
        ))
    )
      toast(message);
  } catch (e) {
    if (e.status === 409 && e.path === "act") {
      try {
        await request("state");
        plans = [];
        hide();
        render();
      } catch {
        offline = true;
        render();
      }
    }
    if (e.status === 401 && e.path !== "login") {
      localStorage.removeItem(storageKey);
      token = null;
      name = null;
      s = G.create();
      plans = [];
      hide();
      go(0);
      account(true);
    }
    if (!e.status || e.status >= 500) {
      offline = true;
      hide();
      render();
      toast("Connection interrupted. Reconnect to check your save.");
    } else toast(e.message);
  } finally {
    busy = false;
    document.body.classList.remove("busy");
  }
}
function action(a, after) {
  return run(async () => {
    if (token !== localStorage.getItem(storageKey)) {
      location.reload();
      return;
    }
    if (!token) await request("guest");
    const before = ["equip", "unequip", "train", "enchant", "gildImprint", "transferImprint", "retireImprint"].includes(
      a.type,
    )
      ? skillTrips().map((t) => G.preview(s, t))
      : null;
    const message = await request("act", {
      revision,
      requestId: crypto.randomUUID(),
      action: a,
    });
    if (a.type === "pin" || a.type === "unpin") return;
    return synergyChange(before) || message;
  }, after);
}
function load() {
  if (busy) return;
  const old = s.day,
    initial = !revision;
  run(
    async () => {
      if (token) await request("state");
      offline = false;
    },
    () => {
      if (
        s.day > old &&
        !s.closed &&
        s.report.length &&
        (!initial ||
          localStorage.getItem("emberbell.seen") !== (name || "guest") + s.day)
      )
        report();
    },
  );
}
function account(login = false) {
  show(name ? "Shop account" : login ? "Sign in" : "Save your shop", () =>
    name
      ? `<h3>${esc(name)}</h3>${note("Your private shop is saved on Cloudflare. Sign in on another device to continue.")}${btn("Sync now", load)}${btn(
          "Sign out",
          () =>
            run(async () => {
              await request("logout");
              localStorage.removeItem(storageKey);
              location.reload();
            }),
          "soft",
        )}`
      : `${note(login ? "Open your existing Emberbell shop. " + (token ? "Signing in replaces access to this guest shop. Register it first to keep it." : "") : "Your guest shop uses a temporary browser key. Set a login to keep this shop and play on other devices.")}
    <form class="stack" id="auth"><label>Username<input autocomplete="username" required name="name" pattern="[A-Za-z0-9_\\-]{3,20}" placeholder="3–20 letters, digits, _ or -"></label>
    <label>Password<input type="password" autocomplete="${login ? "current" : "new"}-password" required minlength="10" maxlength="128" name="password" placeholder="At least 10 characters"></label>
    <small>Keep your login safe. There’s no email recovery.</small>
    <button>${login ? "Sign in" : "Create account & save"}</button></form>
    ${btn(login ? "Create an account instead" : "Already have a shop? Sign in", () => account(!login), "text")}`,
  );
  const form = document.querySelector("#auth");
  if (form)
    form.onsubmit = (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      run(async () => {
        if (!token && !login) await request("guest");
        await request(login ? "login" : "register", data);
        plans = [];
        tab = 0;
        archived = false;
        return "Welcome, " + name;
      });
    };
}
function workTotal() {
  return G.dailyWork(s) + (s.banked || 0);
}
function tomorrowWork() {
  const carry = Math.min(2, s.work);
  const excess = s.work - carry;
  return note(
    "<strong>Tomorrow · " +
      (G.dailyWork(s) + carry) +
      " work</strong> (" +
      G.dailyWork(s) +
      " daily + " +
      carry +
      " carried over)." +
      (excess
        ? " You’ll lose " +
          excess +
          " unused " +
          (excess === 1 ? "point." : "points.")
        : ""),
  );
}
function bench() {
  const open = s.cleared >= 2;
  return (
    '<div class="paper bench">' +
    icon("Anvil", 24) +
    "<div><strong>" +
    (s.workbench ? "Improved workbench" : "Village workbench") +
    "</strong><small>" +
    G.dailyWork(s) +
    " daily + " +
    (s.banked || 0) +
    " carried over" +
    (!open ? " · Upgrade after Toll Bridge" : "") +
    "</small></div>" +
    (open && !s.workbench
      ? btn("Upgrade " + coin(150), workbenchOffer, "small", s.closed)
      : "") +
    "</div>"
  );
}
function forgeBoard() {
  const upgrade = s.cleared >= 2 && !s.workbench;
  return `<section class="forgeBoard paper">
    <div class="benchTitle"><b>${s.workbench ? "Improved" : "Village"} workbench</b><small>${G.dailyWork(s)} daily + ${s.banked || 0} carried</small></div>
    ${stockroom.board()}
    <div class="benchActions">
      ${btn(icon("ShoppingBasket", 16) + " Materials", () => market(), "small soft")}
      ${btn(icon("WandSparkles", 16) + " Imprints", gilding.menu, "small soft")}
      ${upgrade ? btn("Upgrade " + coin(150), workbenchOffer, "small soft", s.closed) : ""}
    </div></section>`;
}
function workbenchOffer() {
  show(
    "Improved workbench",
    () =>
      row(icon("Anvil", 34), tag("Tier II"), coin(150)) +
      note(
        "Permanently increase daily work from 4 to 5. You also get one extra point to spend today.",
      ) +
      note(
        "Carry up to 2 unused points into the next day for a maximum of 7.",
      ) +
      (s.gold < 150
        ? note("You need " + (150 - s.gold) + " more gold.")
        : note("You’ll have " + (s.gold - 150) + " gold left.")) +
      btn(
        "Buy for " + coin(150),
        () => action({ type: "upgrade" }),
        "wide",
        s.gold < 150 || s.closed,
      ) +
      btn("Keep my gold", hide, "soft"),
  );
}
const ui = {
  state: () => s,
  btn,
  show,
  action,
  icon,
  note,
  row,
  sprite,
  esc,
  materials,
  portraitKind,
  go,
  train,
  craft,
  tag,
  section,
};
const recruits = createRecruit(ui);
const planner = createParties({
  ...ui,
  draft: () => plans,
  setPlans: (next) => {
    plans = next;
    hide();
    render();
  },
});
const journal = createJournal({
  ...ui,
  places,
  openMap: (route) => {
    region = route == null ? null : district(route);
    go(4);
    if (route != null) routeInfo(route);
  },
});
function viewRoute(route) {
  region = district(route);
  go(4);
  routeInfo(route);
}
const stockroom = createStockroom({
  ...ui,
  market,
  pickSource,
  viewRoute,
  coin,
  title,
  matSprite,
});
const gilding = createGilding({
  ...ui,
  title,
  coin,
  item,
  listed,
  detail,
  compareContext,
  comparisonOptions,
  wirePreview,
  partyFor: (i) => tripFor(i),
});
const daily = createDaily({
  pins: stockroom.pinLink,
  ...ui,
  journal,
  recruits,
  dispatch,
  tutorial,
  workbenchOffer,
  skillIcon: (skill) => keeperTrades[skill]?.[0] || "Hammer",
  openOrders: () => {
    go(0);
    game.querySelector("#dailyOrders").scrollIntoView({ block: "start" });
  },
  openShelf: () => {
    go(0);
    game.querySelector("#dailyShelf").scrollIntoView({ block: "start" });
  },
});
function render() {
  current = mainActions = [];
  game.innerHTML = `<header><div class="wrap">
    ${btn('<img src="assets/bell.svg" alt="">Emberbell', () => go(0), "brand")}
    <div class="stats">${btn(coin(s.gold), market, "flat", false, s.gold + " gold · Visit market")}
    ${btn(icon("Zap") + s.work + "<span>/" + workTotal() + "</span>", skills, "flat work", false, s.work + " of " + workTotal() + " work · Skills")}</div>
    ${btn(icon("CircleHelp", 21), guide, "flat help", false, "How to play")}
    ${btn(icon(name ? "CloudCheck" : "UserRound", 19) + "<span>" + esc(name || "Guest") + "</span>" + icon("ChevronDown", 15), () => account(), "profile", false, "Account · " + (name || "Guest"))}
  </div></header>
  ${offline ? btn("Reconnect to your shop " + icon("RefreshCw"), load, "wide") : ""}
  ${!tab ? banner() : ""}
  <nav><div class="wrap">${pages.map((label, i) => btn(icon(glyphs[i], 22) + label, () => go(i), i === tab ? "active" : "")).join("")}</div></nav>
  <main class="wrap">${tab && s.closed ? note("Shop closed · Returns " + when(s.dawn)) : ""}
    ${[shop, forge, inventory, party, mapPage][tab]()}
    <footer>${btn(icon("BookOpen") + " Guide", guide, "text")}${btn(icon("Sparkles") + " Skills", skills, "text")}${btn(icon("Cloud") + (name ? " Saved" : " Save shop"), () => account(), "text")}<a href="/">joshcodes</a></footer>
  </main>`;
}
function banner() {
  let heading = s.closed
    ? "Shop closed"
    : s.cleared === routes.length
      ? "Four seals broken"
      : s.cleared >= 5
        ? places[district(s.cleared)]
        : "The Last Free Shop";
  let text = s.closed
    ? "Dawn is at 00:00 UTC. Next opening · " + when(s.dawn) + "."
    : [
        "The king has seized every forge but yours. Equip a hero and take back the valley.",
        "Neri has joined Asa. Break the king’s toll to unlock Cinderweave recipes.",
        "The road is open. Reforge your first weapons and venture into Glasswing Wood.",
        "The apothecary is safe. Find the bellfounder in the abandoned Kiln Tunnels.",
        "The Warden has silenced the bell. Bring light to the tower and free the valley.",
        "The first seal has shattered. Sail to Signal Quay to unlock Stormglass gear.",
        "Choose Storm or Harbor at the forge. The Drowned Steps lie beyond the quay, veiled in rain.",
        "The ferry sails again. Gather supplies at the market and find the missing fleet.",
        "Send two heroes through the storm to relight Crown Lighthouse.",
        "The trees have moved overnight. Follow the Rootway to find Heartbriar and unlock seven new patterns.",
        "Brew a little forest magic. Try a Briar Wand and Thornseed on the way to Fern Falls.",
        "Bring Guard to turn Thorns into a counterattack. A path through the maze awaits.",
        "The forest queen sleeps beyond the thorns. Send two heroes to Heartwood Throne.",
        "A silver road leads to Mirror Abbey. Find Moonlace to weave spells into your gear.",
        "The first spell rings twice with a Mirror Bell. Take it to the Rain Cloister.",
        "Even the still water sings. Follow the voices to the choir.",
        "The king’s reflection bars the abbey doors. Send two heroes to shatter the fourth seal.",
        "Every mirror shows a village you freed. Beyond the abbey, the Sky Foundry stirs.",
      ][s.cleared];
  return `<div class="banner ${s.cleared >= 5 ? "coast " + scenes[district(s.cleared)] : ""} ${s.closed ? "night" : ""}"><div class="wrap">
    <div class="eyebrow">${icon(s.closed ? "Moon" : "Sun", 20)} Day ${s.day}<b>✦</b> ${s.closed ? "Night" : "Morning"}<i></i></div>
    <h1>${heading}</h1><p>${text}</p>
    <div class="heroActions">${btn(icon(s.closed ? "BookOpen" : "Swords", 20) + (s.closed ? "View dispatch" : !s.cleared ? "First expedition" : "Plan expedition") + icon("ChevronRight", 17), () => (s.closed ? dispatch() : !s.cleared ? tutorial() : go(4)), "gold")}
    ${btn(icon("Sparkles", 17) + " Skills & synergies", skills, "handbook")}</div>
    </div></div>`;
}
function shop() {
  const count = s.orders.filter((o) => o.done).length;
  return `${daily.shortcut()}<div class="shopBooks">${journal.button()}${s.report.length ? btn(icon("ScrollText") + " Read the latest field report " + icon("ChevronRight"), report, "soft wide") : ""}
  </div>${recruits.cards()}
  ${section("Today’s orders", tag(count + " / 3 filled"))}
  <div class="grid" id="dailyOrders">${s.orders.map(orderCard).join("")}</div>
  ${G.tomorrow(s) ? note("Tomorrow’s premium order · " + R[G.tomorrow(s).rid].name) : ""}
  ${section("Display shelf", tag(s.shelf.length + " / 3 listed"))}
  <div class="grid" id="dailyShelf">${[0, 1, 2]
    .map((i) => {
      const entry = s.shelf[i];
      if (!entry)
        return btn(
          icon("CirclePlus") + " List an item",
          () => shelf(),
          "empty",
          s.closed,
        );
      const it = item(entry.id);
      return btn(
        sprite(it.rid) +
          `<span>${title(it)}<small>${G.chances[entry.rate]}% sale chance</small></span>` +
          coin(price(s, it, entry.rate)),
        () => detail(it),
        "tile",
      );
    })
    .join("")}</div>
  ${note("Set your own prices. Shelf sales resolve when your party returns at dawn.")}
  ${!s.closed ? btn("Dispatch & close shop " + icon("ArrowRight"), () => (s.cleared ? go(4) : tutorial()), "wide") : ""}`;
}
const portrait = [2, 3, 4, 5, 4, 2, 3, 4],
  jobs = [
    "Miller",
    "Orchard keeper",
    "Innkeeper",
    "Baker",
    "Courier",
    "Cartwright",
    "Herbalist",
    "Night watch",
  ];
const matches = (it, o) => it.rid === o.rid && it.q >= o.min && stock(it);
function orderCard(o, i) {
  const r = R[o.rid],
    available = s.items.filter((it) => matches(it, o)),
    sample = available[0] || {
      rid: o.rid,
      q: o.min,
    };
  return `<article class="order paper ${o.done ? "complete" : ""}">
  <div class="customer">${sprite(portrait[o.rid % 8], true)}<div><h3>${o.buyer}</h3><small>${jobs[o.rid % 8]}</small></div>${!s.closed && !o.done && !s.refreshed && rank(s.skills.Commerce) >= 2 ? btn(icon("RefreshCw", 16), () => action({ type: "refresh", order: i }), "circle", false, "Replace this order") : ""}</div>
  <p class="quote">“${o.request}”</p>
  <div class="goods">${sprite(o.rid)}<div><strong>${r.name}</strong><small>Quality ${o.min}+</small>${o.done || available.length || s.closed ? "" : stockroom.stamp(o.rid)}</div>${o.done ? icon("CircleCheck") : coin(price(s, sample, 140) + (available.length ? "" : "+"))}</div>
  ${btn(o.done ? "Order filled" : available.length ? icon("HandCoins") + "Sell item" : icon("Hammer", 17) + "Craft item", () => (available.length ? chooseSale(i) : craft(o.rid, {}, i)), "wide", s.closed || o.done)}</article>`;
}
function chooseSale(i) {
  const o = s.orders[i];
  show(
    "Sell to " + o.buyer,
    () =>
      note(
        "A sale is permanent. You can still read the item’s story in the archive.",
      ) +
      s.items
        .filter((it) => matches(it, o))
        .map((it) => tile(it, () => sell(it, i), coin(price(s, it, 140))))
        .join(""),
  );
}
function imprintWarning(it) {
  if (R[it.rid].slot === "supply") return "";
  const { learned, gilded, waiting } = G.imprintView(it);
  if (!learned.length) return "";
  const names = learned.map((rid) =>
    (gilded.includes(rid) ? "✦ " : "") + inherited(rid).name
  );
  if (waiting != null) names.push(inherited(waiting).name + " (waiting)");
  return (
    `<div class="risk"><strong>Imprints leave with this piece</strong>${note(names.join(" · "))}</div>` +
    (s.cleared >= 17 && !listed(it)
      ? btn("Review transfers first", () => gilding.open(it), "soft")
      : "")
  );
}
function sell(it, i) {
  show(
    "Confirm sale",
    () =>
      itemIntro(it) +
      imprintWarning(it) +
      note(
        "Permanently sell to " + s.orders[i].buyer + " and archive its story?",
      ) +
      btn("Sell for " + coin(price(s, it, 140)), () =>
        action({ type: "sell", confirmImprints: true, id: it.id, order: i }),
      ),
  );
}
function shelf() {
  show(
    "Display shelf",
    () =>
      note("Choose an unequipped item to list overnight.") +
      (s.items
        .filter(stock)
        .map((it) => tile(it, () => rates(it)))
        .join("") || btn("Craft an item", () => go(1))),
  );
}
function rates(it) {
  show(
    "Set a price",
    () =>
      itemIntro(it) +
      imprintWarning(it) +
      note(
        "Unsold items return to stock at dawn. Sold items leave your shop permanently.",
      ) +
      [85, 100, 125]
        .map((rate, i) =>
          btn(
            ["Bargain", "Fair", "Premium"][i] +
              " · " +
              G.chances[rate] +
              "% chance " +
              coin(price(s, it, rate)),
            () => action({ type: "shelf", confirmImprints: true, id: it.id, rate }),
            "soft",
          ),
        )
        .join(""),
  );
}

function market(back) {
  show(
    "Materials",
    () =>
      note(
        "The village brings 2 iron, 2 ashwood, 2 linen and 1 herb each dawn. Buy extras with gold.",
      ) +
      stockroom.pinLink() +
      Object.entries(M)
        .map(([key, label], i) =>
          row(
            matSprite(key),
            "<strong>" + label + " × " + quantity(key) + "</strong>",
            G.canBuy(s, key)
              ? btn(
                  "Buy 1 " + coin(G.prices[key]),
                  () => action({ type: "buy", mat: key }, () => market(back)),
                  "small soft",
                  s.gold < G.prices[key] || s.closed,
                )
              : "<small>" +
                  (routes.find((r) => r.reward[key])?.name || "Dawn delivery") +
                  "</small>",
          ),
        )
        .join("") +
      (s.cleared >= 5 && s.cleared < 7
        ? note(
            "Find Tide Copper and Sailthread at Signal Quay. Free the Drowned Steps to buy them here.",
          )
        : ""),
    back,
  );
}
// Each child links to a persistent recipe ID. A name is never a key.
const targets = (rid) =>
  R.flatMap((r, i) => (r.parents.includes(rid) ? [i] : []));
const precursor = (rid) => R[rid].parent;
const owned = (rid) => s.items.filter((it) => it.rid === rid);
const eligible = (rid) => owned(rid).filter((it) => !listed(it));
const threshold = (r) => r.unlock;
const unlocked = (r) => s.cleared >= threshold(r);
const forgeLock = (r) =>
  !unlocked(r)
    ? "Clear " + routes[threshold(r) - 1].name
    : s.closed
      ? "Return at dawn"
      : "";
const finalRoute = () => Math.min(routes.length - 1, s.cleared);
const quantity = (k) => s.mats[k] || 0;
const inherited = (id) => G.enchantments[id];
function pathTip(rid) {
  const next = targets(rid);
  if (next.length > 1) return "Storm & Harbor paths";
  if (next.length) return "Reforge → " + R[next[0]].name;
  const source = precursor(rid);
  if (source == null) return "Single use · Cannot reforge";
  return "5 clears · " + inherited(rid).name;
}
function forgeTabs() {
  return (
    '<div class="forgeTabs">' +
    [
      "I · Village",
      "II · Cinderweave",
      "III · Stormglass",
      "IV · Briarheart",
      "V · Moonlace",
      icon("Anvil", 17) + " Reforge",
    ]
      .map((label, i) =>
        btn(
          label,
          () => {
            tier = i + 1;
            render();
          },
          tier === i + 1 ? "" : "soft",
        ),
      )
      .join("") +
    "</div>"
  );
}
function reforgeList() {
  const groups = [1, 2, 3, 4];
  const latest = Math.max(1, currentTier(s.cleared) - 1);
  groups.sort((a, b) => Math.abs(a - latest) - Math.abs(b - latest));
  return (
    note(
      "Choose a piece to keep its name, wearer and story. Reforging uses one less material. All earned imprints and unfinished training carry over.",
    ) +
    groups
      .map((t) => {
        const selected = R.map((r, i) => i).filter(
          (i) => R[i].tier === t && targets(i).length,
        );
        selected.sort(
          (a, b) => Number(!!eligible(b).length) - Number(!!eligible(a).length),
        );
        return (
          section(collections[t] + " → " + collections[t + 1]) +
          '<div class="grid">' +
          selected
            .map((source) => {
              const ids = targets(source),
                many = ids.length > 1,
                count = eligible(source).length;
              const lock = forgeLock(R[ids[0]]);
              const targetNames = ids.map((id) => R[id].name).join(" or ");
              return btn(
                `<span class="pair">${sprite(source)}${icon("ArrowRight", 16)}${ids.map((id) => sprite(id)).join("")}</span>
            <span>${R[source].name}<b>${targetNames}</b>${count && !lock ? stockroom.stamp(ids[0], { from: eligible(source)[0].id }) : ""}<small>${count ? count + " available" : owned(source).length ? "On shelf" : "None owned"} · ${lock || (many ? "Compare paths" : "View path")}</small></span>`,
                () =>
                  many
                    ? compareBranches(
                        source,
                        count === 1 ? eligible(source)[0] : null,
                      )
                    : pickSource(ids[0]),
                "tile lineage" + (many ? " double" : ""),
              );
            })
            .join("") +
          "</div>"
        );
      })
      .join("")
  );
}
function sourceCard(it, target, fn) {
  const plan = G.quote(s, target, { from: it.id });
  return btn(
    sprite(it.rid) +
      `<span><b>${title(it)}</b><small>#${it.id} · Q${it.q} · ${heroOf(it)?.name || (listed(it) ? "On shelf" : "Inventory")}</small>
     <small>${listed(it) ? "View to take off shelf" : "Minimum Q" + plan.floor + (plan.loss ? " · Risk −" + plan.loss : "")}</small>${listed(it) ? "" : stockroom.stamp(target, { from: it.id })}</span>` +
      icon("ChevronRight", 16),
    () => (listed(it) ? detail(it) : fn()),
    "tile",
  );
}
function pickSource(target, opts = {}, order = null, hero = null) {
  const sources = R[target].parents,
    names = sources.map((id) => R[id].name).join(" or "),
    items = sources.flatMap(owned),
    r = R[target];
  const lock = forgeLock(r);
  show(
    "Reforge " + (sources.length > 1 ? r.name : names),
    () =>
      `<div class="intro">${sprite(target)}<div><h3>${r.name}</h3>${note(r.effect)}</div></div>` +
      note(
        "Choose the item you want to transform. Its name, wearer and history stay with it.",
      ) +
      (lock ? note(lock + " to reforge.") : "") +
      (items.length
        ? "<h4>Choose your piece</h4>"
        : note("Missing item · " + names)) +
      items
        .map((it) =>
          sourceCard(it, target, () =>
            craft(target, { ...opts, from: it.id }, order, hero),
          ),
        )
        .join("") +
      (!items.length
        ? sources
            .map((id) =>
              btn("Craft " + R[id].name, () => craft(id), "soft", s.closed),
            )
            .join("")
        : "") +
      btn(
        "Craft new " + r.name,
        () =>
          craft(
            target,
            { ...opts, from: undefined, enchant: undefined },
            order,
            hero,
          ),
        "soft",
      ),
  );
}
function pathControl(rid, plan, opts, order, hero, update) {
  const r = R[rid],
    previous = (opts.from && item(opts.from)?.rid) ?? r.parent;
  if (previous == null) return "";
  const source = opts.from && item(opts.from);
  const choose = () =>
    pickSource(
      rid,
      { ...opts, from: undefined, name: undefined, enchant: undefined },
      order,
      hero,
    );
  const pick = r.parents.flatMap(eligible);
  const start = () =>
    pick.length === 1 && r.parents.flatMap(owned).length === 1
      ? update({ from: pick[0].id, name: undefined, enchant: undefined })
      : choose();
  const buttons = row(
    btn(
      "Craft new",
      () =>
        !source ||
        update({ from: undefined, name: undefined, enchant: undefined }),
      source ? "soft" : "",
    ),
    btn(
      icon("Anvil", 16) +
        " Reforge" +
        (pick.length ? " (" + pick.length + ")" : ""),
      source ? choose : start,
      source ? "" : "soft",
    ),
  );
  if (!source)
    return (
      buttons +
      note(
        "Starts with this form only. Reforge from " +
          r.parents.map((id) => R[id].name).join(" or ") +
          " to keep its story, imprints and progress.",
      )
    );
  const saved = Object.keys(r.cost).find(
    (m) => r.cost[m] > (plan.cost[m] || 0),
  );
  const worn = heroOf(source);
  return (
    buttons +
    `<div class="sourceBox">
    <div class="intro">${sprite(previous)}<div><b>${title(source)} · #${source.id}</b>
    <small>${source.name ? R[previous].name + " · " : ""}Q${source.q} · ${r.tier >= 3 ? G.formWins(source) + " wins in this form" : source.wins + " wins"}${worn ? " · " + worn.name : ""}</small></div>
    ${pick.length > 1 ? btn("Change", choose, "text") : ""}</div>
    <strong>Minimum Q${plan.floor} · Save 1 ${M[saved]}</strong>
    ${note(r.tier >= 3 ? "Keeps its name, history and wearer. Protects 80% of quality, rounded, plus 1 per win in this form (up to 5)." : "The new ability replaces the old one. Each win protects 2 extra quality, up to 10.")}
  </div>`
  );
}
function futureControl(rid, back) {
  const ids = targets(rid);
  if (!ids.length) return "";
  if (ids.length > 1)
    return btn(
      icon("Anvil", 16) + " Preview Storm & Harbor",
      () => compareBranches(rid, null, null, null, back),
      "small soft",
    );
  return `<div class="future">${sprite(ids[0])}<div><b>Reforge later → ${R[ids[0]].name}</b>
    <small>${!unlocked(R[ids[0]]) ? forgeLock(R[ids[0]]) + ". " : ""}Keep its story, even without a custom name.</small></div></div>`;
}
function reforgeLink(it) {
  const ids = targets(it.rid);
  if (!ids.length) return "";
  const block = listed(it) ? "Remove from shelf" : forgeLock(R[ids[0]]);
  const many = ids.length > 1;
  return btn(
    icon("Anvil", 17) +
      "<span>Reforge → " +
      (many ? "Storm or Harbor" : R[ids[0]].name) +
      (block ? "<small>" + block + "</small>" : "") +
      "</span>",
    () => (many ? compareBranches(it.rid, it) : craft(ids[0], { from: it.id })),
    "reforgeLink soft",
    !!block,
  );
}
function inventoryTile(it) {
  const main = tile(it, () => detail(it));
  if (archived || !targets(it.rid).length) return main;
  return (
    '<article class="paper piece">' + main + reforgeLink(it) + "</article>"
  );
}
function forge() {
  const labels = [
    "",
    "Wear equipment for five clears to earn an imprint. Reforge after Toll Bridge without losing progress.",
    "Craft a new piece or reforge Village gear. Equipped items stay equipped.",
    "Choose Storm or Harbor. Each path teaches its own imprint after five clears.",
    "Both paths keep their imprints. Try Mend with Thornseed and Guard.",
    "Clear Mirror Abbey to transfer or exchange imprints between pieces of the same slot.",
  ];
  const recipes = R.map((r, id) => id).filter((id) => R[id].tier === tier);
  const first = R[recipes[0]];
  return (
    section(
      "The forge",
      btn(icon("Sparkles", 16) + " Skills", skills, "small soft"),
    ) +
    daily.shortcut() +
    forgeBoard() +
    forgeTabs() +
    (tier === 6
      ? reforgeList()
      : note(
          !unlocked(first)
            ? forgeLock(first) + " to unlock these patterns. Preview them now."
            : labels[tier],
        ) +
        (tier === 3
          ? stormCatalog()
          : '<div class="grid">' +
            recipes
              .map((rid) => {
                const r = R[rid];
                return btn(
                  sprite(rid) +
                    `<span><b>${r.name}</b>${stockroom.stamp(rid)}<small>${materials(r.cost)}</small>${r.tier >= 4 ? `<small>${r.effect}</small>` : ""}<small class="pathTip">${pathTip(rid)}</small></span>` +
                    icon(!unlocked(r) ? "Lock" : "ChevronRight", 17),
                  () => craft(rid),
                  "tile recipe",
                );
              })
              .join("") +
            "</div>"))
  );
}
function stormCatalog() {
  const families = R.map((r, i) => i).filter(
    (id) => R[id].tier === 2 && targets(id).length,
  );
  const tea = R.findIndex((r) => r.tier === 3 && r.slot === "supply");
  return (
    '<div class="families">' +
    families
      .map((parent) => {
        const pick = eligible(parent);
        return `<article class="paper family">
      ${row(sprite(parent), "<div><h3>" + R[parent].name + "</h3><small>Imprint · " + inherited(parent).name + "</small></div>")}
      <div class="twins">${targets(parent)
        .map((id) =>
          btn(
            sprite(id) +
              `<span>${R[id].path}<b>${R[id].name}</b></span>${stockroom.stamp(id)}`,
            () => craft(id),
            "path " + R[id].path,
          ),
        )
        .join("")}</div>
      ${btn("Compare paths" + (pick.length ? " · " + pick.length + " owned" : ""), () => compareBranches(parent, pick.length === 1 ? pick[0] : null), "soft wide small")}
    </article>`;
      })
      .join("") +
    btn(
      sprite(tea) +
        "<span><b>" +
        R[tea].name +
        "</b>" +
        stockroom.stamp(tea) +
        "<small>" +
        R[tea].effect +
        "</small></span>",
      () => craft(tea),
      "tile recipe",
    ) +
    "</div>"
  );
}

function compareContext(source, hero = null, route = null) {
  const wearer = source && heroOf(source);
  const index = wearer ? s.heroes.indexOf(wearer) : (hero ?? 0);
  const plan = tripFor(index);
  return { hero: index, route: route ?? plan?.route ?? finalRoute(), wearer };
}
function comparisonOptions(ctx) {
  const option = (value, label, chosen) =>
    `<option value="${value}" ${chosen === value ? "selected" : ""}>${label}</option>`;
  return `<div class="testFit">
    <label>Try on<select id="tryHero" ${ctx.wearer ? "disabled" : ""}>${s.heroes.map((h, i) => option(i, h.name, ctx.hero)).join("")}</select></label>
    <label>Route<select id="tryRoute">${routes
      .slice(0, finalRoute() + 1)
      .map((r, i) => option(i, r.name, ctx.route))
      .join("")}</select></label>
    </div>`;
}
function wirePreview(redraw) {
  const who = modal.querySelector("#tryHero"),
    where = modal.querySelector("#tryRoute");
  if (who && where)
    who.onchange = where.onchange = () => redraw(+who.value, +where.value);
}
function showPower(rid, opts, ctx, full = false) {
  if (s.cleared < 5) return "";
  const trip = {
    ...tripFor(ctx.hero),
    route: ctx.route,
    fallback: undefined,
    scout: undefined,
    exchange: undefined,
    magpie: undefined,
  };
  const { before, low, high } = G.previewCraft(s, rid, opts, trip, ctx.hero);
  if (low.error) return note(low.error);
  const effectList = (p) => p.effects?.join(" · ") || "No additional effects";
  return `<div class="forecast"><small>${who(trip)}${resting(trip) ? " · Resting" : ""}</small><b>${span(low.power, high.power)} / ${low.target} power</b> ${span(low.chance, high.chance)}% success
    <small>${low.weather === high.weather ? low.weather : low.weather + " or " + high.weather} · Now ${before.power} power (${before.chance}%)</small>
    ${full && low.highlights?.length ? featured({ ...low.highlights[0], title: low.highlights[0].name }, "At Q" + G.quote(s, rid, opts).min) : ""}
    ${full ? `<details><summary>Compare effects</summary>${note("Now · " + esc(effectList(before)))}${note("After · " + esc(effectList(low)))}${effectList(low) !== effectList(high) ? note("Best roll · " + esc(effectList(high))) : ""}</details>` : ""}</div>`;
}
function compareBranches(
  parent,
  source = null,
  hero = null,
  route = null,
  back = null,
) {
  const ctx = compareContext(source, hero, route),
    ids = targets(parent);
  const opts = source ? { from: source.id } : {};
  const enchant = inherited(parent);
  show(
    "Choose a path",
    () =>
      row(
        sprite(parent),
        "<div><h3>" +
          (source ? title(source) : R[parent].name) +
          "</h3>" +
          note(
            source
              ? "#" +
                  source.id +
                  " · Q" +
                  source.q +
                  " · " +
                  (ctx.wearer?.name || "Inventory")
              : "Previewing fresh crafts",
          ) +
          "</div>",
      ) +
      (source
        ? note("Your imprints and training carry over. " + trainingLine(source))
        : note("Fresh crafts start with their own form. Reforge " +
            R[parent].name + " to keep its progress toward " + enchant.name + ".")) +
      (s.cleared >= 5
        ? comparisonOptions(ctx)
        : note("Clear Signal Quay to unlock both paths.")) +
      '<div class="branchPair">' +
      ids
        .map((rid) => {
          const r = R[rid],
            plan = G.quote(s, rid, opts);
          return btn(
            `<span class="routeLabel">${icon(r.path === "Storm" ? "Zap" : "Compass", 16)} ${r.path}</span>${sprite(rid)}
        <b>${r.name}</b><span>${r.effect}</span>
        ${showPower(rid, opts, ctx)}
        ${stockroom.stamp(rid, opts)}<small>${materials(plan.cost)}</small>
        <small class="${plan.loss ? "red" : ""}">Q${span(plan.min, plan.max)}${plan.loss ? " · Risk −" + plan.loss : ""}</small>
        <strong>Preview ›</strong>`,
            () => craft(rid, { ...opts }, null, null, ctx),
            "path " + r.path,
          );
        })
        .join("") +
      "</div>" +
      (s.cleared >= 5
        ? note(
            "Preview with the selected adventurer’s party. Selecting a path opens the recipe. No work is spent here.",
          )
        : "") +
      (owned(parent).length
        ? "<h4>Reforge an existing piece</h4>" +
          owned(parent)
            .map((it) =>
              sourceCard(it, ids[0], () =>
                compareBranches(parent, it, ctx.hero, ctx.route, back),
              ),
            )
            .join("")
        : "") +
      (source
        ? btn(
            "Compare fresh crafts",
            () => compareBranches(parent, null, ctx.hero, ctx.route, back),
            "soft",
          )
        : ""),
    back,
  );
  wirePreview((h, r) => compareBranches(parent, source, h, r, back));
}
function trainingLine(it) {
  const view = G.imprintView(it);
  if (view.waiting != null) return inherited(view.waiting).name + " · Make room to bind";
  if (view.focus == null) return "Training complete";
  return inherited(view.focus).name + " · " + view.progress[view.focus] + "/5 clears";
}
function recipeImprint(rid, from) {
  const e = inherited(rid);
  if (!e) return "";
  const status = from ? "Keeps all imprints · " + trainingLine(from) : "Learn while equipped";
  return `<div class="keepsake">${icon("Gem", 19)}<div><small>${status}</small>
    <b>${e.name} · 5 clears</b>${note(e.effect)}
    <small>✦ Gilded · ${e.gild}</small></div></div>`;
}
function enchantPanel(it) {
  if (!inherited(it.rid)) return "";
  if (item(it.id)) return gilding.offer(it);
  const saved = it.learned || [];
  return saved.length
    ? note("Archived imprints · " + saved.map((id) =>
        (it.gilded?.includes(id) ? "✦ " : "") + inherited(id).name
      ).join(" · "))
    : "";
}
function coastForecast(rid, plan) {
  const r = R[rid];
  const chance = (n) => Number(n.toFixed(2)) + "%";
  return `<div class="intro">${sprite(rid)}<div><h3>${r.name}</h3><small>${r.path || collections[r.tier]} · ${r.slot} · Base Q${plan.nominal}</small>
    <div class="tags">${r.power ? tag("+" + span(power({ rid, q: plan.min }), power({ rid, q: plan.max })) + " power") : ""}${coin(span(price(s, { rid, q: plan.min }), price(s, { rid, q: plan.max })))}</div></div></div>${note(r.effect)}
    <details class="odds tide"><summary><span>Quality ${span(plan.min, plan.max)}</span> · Luck ${plan.luck}<small>${chance(plan.crit - plan.perfect)} critical · ${plan.fail}% failure · ${chance(plan.perfect)} perfect</small></summary>
    ${note("Normal · " + chance(100 - plan.crit - plan.fail) + " at Q" + span(plan.normalMin, plan.normalMax))}
    ${plan.fail ? note("Critical failure · " + chance(plan.fail) + " at Q" + plan.failureQ) : ""}
    ${note("Critical success · " + chance(plan.crit - plan.perfect) + " at Q" + plan.critQ)}
    ${note("Perfect · " + chance(plan.perfect) + " at Q100. Requires rank 5, three prior makes, careful work, refinement and base Q95+. One in ten qualifying critical successes is perfect.")}
    ${note("Ordinary rolls start at Q88 or lower and peak at Q94. Victory protection is applied after the roll.")}
    </details>`;
}
function tryCraft(rid, opts, order, hero, ctx) {
  const from = opts.from && item(opts.from);
  const q = G.quote(s, rid, opts);
  const commit = () => {
    const id = opts.from || s.nextId;
    action(
      { type: "craft", rid, ...opts, ...(q.loss ? { confirmLoss: true } : {}) },
      () => detail(item(id), hero),
    );
  };
  if (!q.loss) return commit();
  const back = () => craft(rid, opts, order, hero, ctx);
  const saved = Object.keys(R[rid].cost).find(
    (k) => R[rid].cost[k] > (q.cost[k] || 0),
  );
  const wearer = heroOf(from);
  show(
    "Confirm quality risk",
    () => `<div class="intro">${sprite(from.rid)}${icon("ArrowRight")}${sprite(rid)}</div>
    <h3>${title(from)} → ${R[rid].name}</h3>
    <div class="risk"><strong>Q${from.q} → Q${span(q.min, q.max)}</strong>
    ${note("This reforge could lose " + q.loss + " quality. It cannot be undone. Your story and lifetime wins stay with this piece.")}
    ${note("Normal Q" + span(q.normalMin, q.normalMax) + " · Critical Q" + q.critQ + (q.perfect ? " · Perfect Q100" : "") + (q.fail ? " · Failure Q" + q.failureQ : ""))}</div>
    ${note((opts.name?.trim() && opts.name.trim() !== from.name ? "Renamed to " + esc(opts.name.trim()) + ". " : "") + (wearer ? "Stays equipped on " + wearer.name + ". " : "Stays in inventory. ") + (q.enchant == null ? "Keeps all training. No active imprint." : "Stays active · " + inherited(q.enchant).name + "."))}
    ${note(materials(q.cost) + " · Save 1 " + M[saved])}
    ${row(tag("+" + span(power({ rid, q: q.min }), power({ rid, q: q.max })) + " power"), tag(q.work + " work" + (q.gold ? " + " + q.gold + " gold" : "")))}
    <h4>${routes[ctx.route].name} · ${s.heroes[ctx.hero].name}</h4>
    ${showPower(rid, opts, ctx, true)}
    ${btn("Accept risk & reforge", commit)}${btn("Keep original", back, "soft")}`,
    back,
  );
}

const span = (lo, hi) => (lo === hi ? String(lo) : lo + "–" + hi);
function forecast(rid, plan) {
  const r = R[rid];
  const lo = { rid, q: plan.min },
    hi = { rid, q: plan.max };
  const range = span(plan.min, plan.max);
  return `<div class="intro">${sprite(rid)}<div><h3>${r.name}</h3>
    <small>${r.slot} · Base Q${plan.q}</small>
    <div class="tags">${power(hi) ? tag("+" + span(power(lo), power(hi)) + " power") : ""}${coin(span(price(s, lo), price(s, hi)))}</div></div></div>
    ${note(r.effect)}
    <details class="odds"><summary>
      <span>Quality ${range}</span> · Luck ${plan.luck}
      <small>${plan.crit}% critical success · ${plan.fail}% critical failure</small>
    </summary>
    <div class="oddsbar" aria-hidden="true"><i style="width:${plan.fail}%"></i><i style="width:${plan.crit}%"></i></div>
    ${note("Normal " + (100 - plan.crit - plan.fail) + "% · −4 to +6. Critical success adds 20. Critical failure subtracts 15. Careful work prevents critical failures.")}
    ${note("Each freed route and each order filled today adds 1 luck, up to 8. Each point adds 2% to critical success and reduces failure by 1 percentage point.")}
    ${plan.floor > 1 ? note("Protected heirloom · Minimum Q" + plan.floor) : ""}
    </details>`;
}
function orderOdds(o, plan) {
  const chance = G.qualityOdds(plan, o.min);
  if (!chance)
    return note(
      "This craft cannot reach " + o.buyer + "’s Q" + o.min + " minimum.",
    );
  const payout = (q) => price(s, { rid: o.rid, q }, 140);
  const reward = span(payout(Math.max(o.min, plan.min)), payout(plan.max));
  return note(
    "<strong>" +
      chance +
      "%</strong> chance to meet " +
      o.buyer +
      "’s Q" +
      o.min +
      " minimum · " +
      reward +
      " gold",
  );
}
function forgeResult(it) {
  if (!it.roll) return "";
  const { outcome, delta, base, luck } = it.roll;
  if (outcome === "Perfect")
    return (
      '<div class="odds"><strong class="learned">Perfect · Q100</strong> · Luck ' +
      luck +
      "</div>"
    );
  const adjustment = (delta < 0 ? "−" : "+") + Math.abs(delta);
  const limit =
    it.q === base + delta
      ? ""
      : it.q > base + delta
        ? " · Heirloom protected"
        : " · Capped";
  return `<div class="odds"><strong class="${delta < 0 ? "red" : "learned"}">${outcome} ${adjustment}</strong> · Luck ${luck}
    <small>Base Q${base} → Q${it.q}${limit}</small></div>`;
}
function craft(rid, opts = {}, order = null, hero = null, previousCtx = null) {
  const r = R[rid],
    entry = availability(s, rid, opts),
    q = entry.plan,
    from = opts.from && item(opts.from);
  const ctx = compareContext(
    from,
    previousCtx?.hero ?? hero,
    previousCtx?.route,
  );
  function rememberRecipe(next, compare = ctx) {
    const top = modal.scrollTop,
      open = Array.from(
        modal.querySelectorAll("details[open]"),
        (el) => el.classList[0],
      ).filter(Boolean);
    return () => {
      craft(rid, next, order, hero, compare);
      for (const key of open) {
        const el = modal.querySelector("details." + key);
        if (el) el.open = true;
      }
      if (next.from === opts.from) modal.scrollTop = top;
    };
  }
  const redraw = (next, compare) => rememberRecipe(next, compare)();
  const commit = () => tryCraft(rid, opts, order, hero, ctx);
  const cost =
    " · " + q.work + " work" + (q.gold ? " + " + q.gold + " gold" : "");
  const needs = specialty(s, r.skill).needsChoice;
  const pickSpecialty = (atCommit = false) =>
    daily.picker(
      r.skill,
      rememberRecipe(opts),
      { rid, opts },
      atCommit
        ? {
            label: q.loss
              ? "Review risk without a specialty"
              : (from ? "Reforge" : "Craft") + " without a specialty" + cost,
            run: commit,
          }
        : null,
    );
  const update = (change) => redraw({ ...opts, ...change });
  show(
    from ? "Reforge" : "Craft item",
    () =>
      stockroom.recipe(entry, opts, () => rememberRecipe(opts)) +
      (precursor(rid) != null
        ? pathControl(rid, q, opts, order, hero, update)
        : "") +
      daily.recipeNotice(rid, opts, q, () => pickSpecialty()) +
      (r.tier >= 3 ? coastForecast(rid, q) : forecast(rid, q)) +
      futureControl(rid, () => update({})) +
      (q.loss
        ? '<div class="risk"><b>Q' +
          from.q +
          " → Q" +
          span(q.min, q.max) +
          "</b> · Could lose " +
          q.loss +
          " quality</div>"
        : "") +
      recipeImprint(rid, from) +
      (q.enchant != null ? note("Stays active · " + inherited(q.enchant).name) : "") +
      craftPractice(rid, opts, q) +
      pairing(rid) +
      row(
        "<h4>Materials</h4>",
        btn("Buy supplies", () => market(() => update({})), "text"),
      ) +
      '<div class="tags">' +
      Object.entries(q.cost)
        .map(([k, n]) =>
          tag(
            `<b class="${n > quantity(k) ? "red" : ""}">${M[k]} ${quantity(k)}/${n}</b>`,
          ),
        )
        .join("") +
      "</div>" +
      stockroom.shortage(entry, opts, () => rememberRecipe(opts)) +
      btn(
        (opts.careful ? "✓ " : "＋ ") + "Careful · +10 quality, +1 work",
        () => update({ careful: !opts.careful }),
        opts.careful ? "" : "soft",
      ) +
      (s.cleared >= 3
        ? btn(
            (opts.refine ? "✓ " : "＋ ") + "Refine · +10 quality for 8 gold",
            () => update({ refine: !opts.refine }),
            opts.refine ? "" : "soft",
          )
        : "") +
      (r.tier >= 3 && s.cleared >= 5
        ? "<h4>Party preview</h4>" +
          comparisonOptions(ctx) +
          showPower(rid, opts, ctx, true)
        : "") +
      (order !== null ? orderOdds(s.orders[order], q) : "") +
      (r.slot === "supply"
        ? ""
        : `<label class="naming">Item name <small>${from?.name ? "Optional · Blank keeps its name" : "Optional · You can rename it later"}</small>
        <input id="craftName" maxlength="24" autocomplete="off" placeholder="${r.name}" value="${esc(opts.name ?? from?.name ?? "")}"></label>`) +
      (q.error ? note(q.error) : "") +
      btn(
        (q.loss ? "Review risk" : from ? "Reforge" : "Craft") + cost,
        needs ? () => pickSpecialty(true) : commit,
        "wide commitCraft",
        !!q.error,
      ),
    r.path
      ? () => compareBranches(r.parent, from || null, ctx.hero, ctx.route)
      : null,
  );
  wirePreview((h, r) => redraw(opts, compareContext(from, h, r)));
  const field = modal.querySelector("#craftName");
  if (field)
    field.oninput = () => {
      opts.name = field.value;
    };
}
function tile(it, fn, extra = icon("ChevronRight", 17)) {
  const status = heroOf(it)?.name || (listed(it) ? "On shelf" : "");
  return btn(
    sprite(it.rid) +
      `<span><b>${title(it)}</b><small>${it.name ? R[it.rid].name + " · " : ""}${grade(it.q)} · Q${it.q} ${status ? " · " + status : ""}</small>${it.enchant != null ? '<small class="learned">' + (it.gilded?.includes(it.enchant) ? "✦ " : "") + inherited(it.enchant).name + " active</small>" : ""}${inherited(it.rid) && item(it.id) ? "<small>" + trainingLine(it) + "</small>" : ""}</span>` +
      extra,
    fn,
    "tile",
  );
}
function itemIntro(it) {
  const r = R[it.rid];
  return `<div class="intro">${sprite(it.rid)}<div><h3>${title(it)}</h3><small>${it.name ? r.name + " · " : ""}${r.slot} · ${grade(it.q)} · Q${it.q}</small>
    <div class="tags">${power(it) ? tag("+" + power(it) + " power") : ""}${coin(price(s, it))}</div></div></div>${note(r.effect)}`;
}
function detail(it, hero = null) {
  const id = it.id,
    owner = heroOf(it),
    slot = R[it.rid].slot,
    active = !!item(id) && !s.closed;
  show(
    item(id) ? "Item story" : "Archive",
    () =>
      itemIntro(it) +
      (active && R[it.rid].slot !== "supply"
        ? btn(
            icon("Pencil", 16) +
              (it.name ? "Rename item" : "Give a name · Optional"),
            () => rename(it),
            "text nameLink",
          )
        : "") +
      (item(id) ? reforgeLink(it) : "") +
      forgeResult(it) +
      enchantPanel(it) +
      pairing(it.rid) +
      (active
        ? `<div class="stack">
    ${s.orders.map((o, i) => (!o.done && matches(it, o) ? btn("Sell to " + o.buyer + " " + coin(price(s, it, 140)), () => sell(it, i)) : "")).join("")}
    ${listed(it) ? btn("Take off shelf", () => action({ type: "shelf", id, rate: 0 }, () => detail(item(id)))) : s.heroes.map((h, i) => equipmentOption(it, i, hero, owner)).join("")}
    ${
      stock(it)
        ? row(
            btn("List on shelf", () => rates(it), "soft", s.shelf.length >= 3),
            btn("Dismantle", () => salvage(it), "soft"),
          )
        : ""
    }
    </div>`
        : "") +
      row(
        "<h4>Chronicle</h4>",
        active && R[it.rid].slot === "supply"
          ? btn(icon("Pencil", 15) + " Name item", () => rename(it), "text")
          : "",
      ) +
      note(
        it.runs +
          (it.runs === 1 ? " expedition · " : " expeditions · ") +
          it.wins +
          (it.wins === 1 ? " victory" : " victories") +
          (R[it.rid].tier > 1 && slot !== "supply"
            ? " · " + G.formWins(it) + " in this form"
            : ""),
      ) +
      it.history.map((t) => '<div class="event">' + esc(t) + "</div>").join(""),
  );
}
function rename(it) {
  show(
    "Name your item",
    () =>
      `<form id="rename" class="stack"><label>Item name<input required maxlength="24" name="title" value="${esc(it.name)}" placeholder="${R[it.rid].name}"></label><button>Save name</button></form>`,
    () => detail(it),
  );
  document.querySelector("#rename").onsubmit = (e) => {
    e.preventDefault();
    action(
      { type: "name", id: it.id, name: new FormData(e.target).get("title") },
      () => detail(item(it.id)),
    );
  };
}
function salvage(it) {
  const result = G.salvage(s, it);
  show(
    "Dismantle item",
    () =>
      itemIntro(it) +
      imprintWarning(it) +
      `<h3>${result.chance}% per material</h3>` +
      note(materials(result.cost)) +
      note(
        "Quality " + it.q + " · Dismantling rank " + rank(s.skills.Dismantling),
      ) +
      note(
        "This permanently destroys " +
          title(it) +
          ". " +
          (result.chance < 100 ? "You could lose every material. " : "") +
          "Its story will remain in the archive.",
      ) +
      btn("Destroy & recover materials", () =>
        action({ type: "dismantle", confirmImprints: true, id: it.id }),
      ) +
      btn("Keep item", () => detail(it), "soft"),
  );
}
function inventory() {
  const list = archived ? [...s.archive].reverse() : s.items;
  return (
    section(
      "Inventory",
      btn("Materials", () => market(), "small soft"),
    ) +
    row(
      ...["My items", "Archive"].map((k, i) =>
        btn(
          k + " · " + (i ? s.archive : s.items).length,
          () => {
            archived = !!i;
            render();
          },
          i === +archived ? "" : "soft",
        ),
      ),
    ) +
    note(
      archived
        ? "The stories of goods sold, used or dismantled."
        : "Tap gear to equip or name it. Reforging also works on unnamed and equipped pieces.",
    ) +
    (list.length
      ? '<div class="grid">' + list.map(inventoryTile).join("") + "</div>"
      : `<div class="paper stack center">${icon(archived ? "History" : "Backpack", 36)}<h3>${archived ? "No stories yet" : "Your bag is empty"}</h3>${btn("Visit the forge", () => go(1))}</div>`)
  );
}
const keeperTrades = {
  Smithing: [
    "Sword",
    "Weapons",
    "A Finch Bow supplies Mark. Pair it with a Magpie Pin for one extra unit of the first route reward on a clear.",
  ],
  Tailoring: [
    "Shield",
    "Coats",
    "A Smith’s Apron grants Guard. With Asa’s first Sentinel point, Guard adds 1 party power.",
  ],
  Artifice: [
    "Gem",
    "Charms",
    "Pair a Copper Bell with the Guard from a Smith’s Apron to gain Ward. Ward removes the Bell Tower’s 4-power penalty.",
  ],
  Alchemy: [
    "Sprout",
    "Supplies",
    "At Q60, a Honey Tonic covers a shortage of up to 3 power instead of 2. It’s only consumed when it secures a clear.",
  ],
  Commerce: ["Coins", "Orders"],
  Dismantling: ["Pickaxe", "Recovery"],
};
function specialtyStatus(skill) {
  return specialty(s, skill).status;
}
function keeperSpecialty(skill) {
  const locked = !specialty(s, skill).editable;
  function choose(selection) {
    const open = Array.from(
      modal.querySelectorAll(".keeperTrade[open]"),
      (el) => el.dataset.skill,
    );
    const top = modal.scrollTop;
    action(selection, () => {
      skills();
      for (const el of modal.querySelectorAll(".keeperTrade"))
        el.open = open.includes(el.dataset.skill);
      modal.scrollTop = top;
    });
  }
  return (
    "<h4>Daily specialty</h4>" +
    note(
      locked
        ? "You can change this at dawn, before your first " + skill + " craft."
        : "Choose before your first " +
            skill +
            " craft or reforge today. Your choice carries over.",
    ) +
    daily.options(skill, choose) +
    note(
      "Staples are iron, ashwood, linen and herbs. A Careful craft without a staple still uses the daily chance.",
    )
  );
}

function keeperTrade(skill) {
  const [glyph, kind, example] = keeperTrades[skill],
    xp = s.skills[skill],
    n = rank(xp),
    next = G.ranks[n];
  const bonus = (r) =>
    example
      ? "+" + 5 * r + " quality"
      : skill === "Commerce"
        ? "+" + 2 * r + "% on sales"
        : "+" + 8 * r + " pts to recovery chance";
  const summary = example
    ? specialtyStatus(skill)
    : skill === "Commerce"
      ? n < 2
        ? "Order refresh at rank 2"
        : s.refreshed
          ? "Refresh used"
          : s.closed
            ? "Refresh at dawn"
            : "Order refresh ready"
      : "Per material unit";
  const progress = next ? `${xp} / ${next} XP` : `${xp} XP · Max`;
  const remaining = next
    ? `${next - xp} more XP for rank ${n + 1} (${bonus(n + 1)}).`
    : "Rank 5 is the highest rank.";
  const practice = example
    ? (skill === "Alchemy"
        ? "Brew supplies"
        : "Craft or reforge " + kind.toLowerCase()) + " for 1 XP each."
    : skill === "Commerce"
      ? "Fill an order for 1 XP. Shelf sales earn gold only."
      : "Dismantle one item for 1 XP, even if you recover nothing.";
  let detail;
  if (example) {
    detail =
      note(
        "Each rank gives +5 base quality and lowers critical failure by 1 percentage point, to a minimum of 1%. Careful work prevents critical failures.",
      ) +
      (n >= 2
        ? keeperSpecialty(skill)
        : note(
            "At rank 2, choose +5 quality on your first daily craft or a staple refund on your first careful craft.",
          )) +
      note("<b>Try together</b> · " + example);
  } else if (skill === "Commerce") {
    const examplePrice = (q) => price(s, { rid: 0, q }, 140);
    detail =
      note(
        "Each rank adds 2% to all sale prices. Orders pay 140% of value. A Q40 Applewood Blade earns " +
          examplePrice(40) +
          " gold on order, or " +
          examplePrice(60) +
          " gold at Q60.",
      ) +
      note("<b>Rank 2</b> · Replace one open order per day from the shop.") +
      note(
        "<b>Rank 4</b> · Preview tomorrow’s premium order." +
          (n >= 4 ? " Next up · " + R[G.tomorrow(s).rid].name + "." : ""),
      );
  } else {
    const chance = (q) => G.salvage(s, { rid: 0, q }).chance;
    detail =
      note(
        "Each rank adds 8 percentage points to the recovery chance for each ingredient, up to 100%. Better quality helps too.",
      ) +
      note(
        "At your rank, each material has a " +
          chance(40) +
          "% chance to return at Q40 and " +
          chance(80) +
          "% at Q80. Dismantling destroys the item and archives its story.",
      );
  }
  return `<details class="keeperTrade" data-skill="${skill}"><summary>
    <span class="keeperTitle">${icon(glyph, 18)}<b>${skill}</b> Rank ${n} ${icon("ChevronDown", 17)}</span>
    <small>${kind} · ${bonus(n)}</small>
    <span class="keeperTrack"><progress aria-label="${skill} experience" value="${xp}" max="${next || xp}"></progress>${progress}</span>
    <small class="keeperHint">${summary}</small>
    </summary>
    ${note("<strong>" + practice + "</strong> " + remaining)}${detail}</details>`;
}

function skills() {
  const plan = G.quote(s, 0),
    filled = s.orders.filter((order) => order.done).length;
  show(
    "Shopkeeper skills",
    () =>
      skillTabs("Keeper") +
      note(
        "Earn XP by working in the shop. Ranks improve automatically at " +
          G.ranks.slice(0, -1).join(", ") +
          " and " +
          G.ranks.at(-1) +
          " XP. Open a skill to see how it works.",
      ) +
      `<div class="keeperLuck"><b>${icon("Sparkles", 17)} Luck ${plan.luck} / 8 · ${plan.crit}% critical success</b>
      ${note("Routes freed · " + s.cleared + " &nbsp; Orders filled today · " + filled + ". Each adds 1 luck. " + (plan.luck < 8 ? "Fill orders before crafting for better odds." : "Luck is at its limit.") + " Only the order bonus resets at dawn.")}</div>` +
      '<div class="keeperList">' +
      Object.keys(keeperTrades).map(keeperTrade).join("") +
      "</div>" +
      bench(),
  );
}

function craftPractice(rid, opts, plan) {
  const { tier, skill } = R[rid],
    n = rank(s.skills[skill]);
  const made = s.mastery[rid] || 0,
    mastery = Math.min(3, made);
  const quality = s.specialty[skill] === "quality" && !s.used[skill];
  const refund = s.specialty[skill] === "refund" && s.used[skill] !== "careful";
  const parts = [
    "40 base",
    "+" + n * 5 + " from rank",
    "+" + mastery * 5 + " from this pattern",
  ];
  if (quality) parts.push("+5 from specialty");
  if (opts.careful) parts.push("+10 careful");
  if (opts.refine) parts.push("+10 refined");
  const source = opts.from && item(opts.from);
  const legacy =
    source && tier === 2
      ? note(
          "Use the higher of this total and Q" +
            source.q +
            ", then add " +
            Math.min(source.wins * 2, 10) +
            " from victories. Quality caps at 100.",
        )
      : "";
  const perk =
    refund && opts.careful && !plan.refund
      ? "No staple to return. This uses your daily refund."
      : specialtyStatus(skill);
  return `<details class="craftPractice"><summary><b>Tier ${tier} · ${skill} rank ${n}</b>
    <small>${made} made · +${mastery * 5} quality from mastery</small></summary>
    ${note(parts.join(" ") + ".")}${legacy}
    ${note("Base Q" + plan.nominal + " before the roll. " + (plan.q < plan.nominal ? "The base for a normal roll caps at Q" + plan.q + ". " : "") + (mastery < 3 ? "Each of your first 3 makes adds 5 quality to later copies of this exact pattern." : "Pattern mastery is full."))}
    ${note("<b>Specialty</b> · " + perk + (refund && !opts.careful ? ". Choose Careful on a pattern with a staple to get one back." : ""))}
    ${note("Making this grants 1 " + skill + " XP." + (G.ranks[n] ? " Currently " + (G.ranks[n] - s.skills[skill]) + " XP to rank " + (n + 1) + "." : " Rank is maxed."))}
    </details>`;
}

// The Map, party and training screens all use the same draft or saved trip.
function skillTrips() {
  if (s.closed)
    return s.trips.length
      ? s.trips
      : suggested(s).map((t) => ({ ...t, rest: true }));
  if (!plans.length) plans = suggested(s);
  return plans;
}
const tripFor = (i) =>
  skillTrips().find((t) => t.heroes.includes(i)) || {
    ...practice(s, [i]),
    rest: true,
  };
const resting = (t) => !!t.rest;
const freePoints = (h) => level(h.xp, s.cleared) - h.points[0] - h.points[1];
const who = (t) => t.heroes.map((i) => s.heroes[i].name).join(" & ");
const itinerary = (t) =>
  (resting(t) ? "Resting · Preview · " : "") +
  routes[t.route].name +
  " · " +
  who(t);
const bonusText = (n) => (n < 0 ? "−" + Math.abs(n) : "+" + n);
function skillTabs(active, trip = null) {
  const tabs = [
    "Keeper",
    "Asa",
    "Neri",
    ...s.heroes.slice(2).map((h) => h.name),
    "Synergies",
  ];
  const actions = [
    skills,
    () => train(0),
    () => train(1),
    ...s.heroes.slice(2).map((_, i) => () => train(i + 2)),
    () => synergies(trip || skillTrips()[0]),
  ];
  return (
    '<div class="skillTabs" role="group" aria-label="Skills and synergies">' +
    tabs
      .map((label, i) =>
        btn(label, actions[i], active === label ? "chosen" : "soft"),
      )
      .join("") +
    "</div>"
  );
}
function pairing(rid) {
  if (!partners[rid]) return "";
  const [id, description] = partners[rid];
  return `<details class="pairing"><summary>${icon("Sparkles", 16)} Pairs with ${R[id].name} ${icon("ChevronDown", 16)}</summary>
    <div>${sprite(id)}${note(description)}</div></details>`;
}
function traitTags(view) {
  return (
    '<span class="traits">' +
    examples
      .filter((e) => view.sources[e.name])
      .map(
        (e) =>
          `<span class="trait ${e.name}">${icon(e.icon, 14)} ${e.name}</span>`,
      )
      .join("") +
    "</span>"
  );
}
// The icon trail explains a resolved bonus. Never use it to calculate power.
function synergyNode(label, index) {
  const rid = R.findIndex((r) => r.name === label);
  const effect = examples.find((e) => e.name === label);
  const hero = [
    /^(Asa|Sentinel|Duelist)( |$)/,
    /^(Neri|Scout|Wickmage)( |$)/,
    /^(Sylva|Druid|Thornweaver)( |$)/,
    /^(Lune|Oracle|Spellweaver)( |$)/,
  ].findIndex((r) => r.test(label));
  const glyph =
    effect?.icon ||
    {
      Counter: "Swords",
      Ignition: "Flame",
      "Darkness blocked": "ShieldCheck",
      Solo: "UserRound",
    }[label] ||
    "Sparkles";
  const image =
    rid >= 0 ? sprite(rid) : hero >= 0 ? portraitKind(hero) : icon(glyph, 18);
  return `<span class="rune ${effect?.name || ""}" style="--step:${index}"><span>${image}</span>${esc(label)}</span>`;
}
function powerLabel(l) {
  return l.power
    ? bonusText(l.power) + " power"
    : l.material
      ? "+1 " + M[l.material]
      : l.redundant
        ? "Covered"
        : ["Darkness dispelled", "Darkness blocked"].includes(l.title)
          ? "4 saved"
          : "Active";
}
function trail(link) {
  if (!link.via?.length) return "";
  return `<span class="chain ${link.redundant ? "covered" : ""}">${link.via.map(synergyNode).join('<span class="flow">' + icon("ArrowRight", 15) + "</span>")}</span>`;
}
function activeChains(view) {
  const priority = [
    "Darkness dispelled",
    "Echo",
    "Counter",
    "Ignition",
    "Mend",
    "Moonbeam",
  ];
  const score = (l) =>
    priority.includes(l.title)
      ? 100 - priority.indexOf(l.title)
      : l.material
        ? 80
        : (l.power ?? 0);
  return view.links
    .filter((l) => l.active && l.via?.length && !l.redundant)
    .sort((a, b) => score(b) - score(a));
}
function featured(link, heading) {
  return `<span class="featured"><span class="signal">${icon("CircleCheck", 15)} ${esc(heading)}${link.name && link.via.length >= 3 ? " · " + esc(link.name) : ""}<strong>${esc(powerLabel(link))}</strong></span>${trail(link.name ? { ...link, via: link.via.length >= 3 ? link.via : [...link.via, link.name] } : link)}</span>`;
}
function tripSummary(t, compact = false) {
  const view = inspectTrip(s, t),
    p = view.preview;
  const chains = activeChains(view);
  const penalty = view.links.find((l) => l.power < 0);
  const hint = penalty || view.links.find((l) => !l.active);
  const active = chains.length > 0;
  return btn(
    `<span class="linkHead">${icon("Sparkles", 17)} ${compact ? "See synergies" : "Party synergies"}${active ? `<span class="linkCount">${chains.length} active</span>` : ""} ${icon("ChevronRight", 17)}</span>
    ${compact ? "" : `<span class="routeName">${itinerary(t)}</span><span class="linkOdds">${p.power} / ${p.target} power · ${p.error ? "Unavailable" : p.chance + "% success"}</span>`}
    ${active ? featured(chains[0], chains[0].title) : ""}
    ${Object.keys(view.sources).length ? traitTags(view) : ""}
    ${penalty || !active ? `<small>${hint ? esc(hint.title + " · " + hint.detail) : "See how gear and training work together."}</small>` : ""}`,
    () => synergies(t),
    "tripSummary" + (compact ? " mini" : ""),
  );
}
function reportHighlights() {
  const highlights = s.highlights || [];
  if (!highlights.length) return "";
  return (
    '<div class="tripRecap">' +
    highlights
      .map((l) => featured({ ...l, title: l.name }, routes[l.route].name))
      .join("") +
    "</div>"
  );
}
function gearForecast(it, hero) {
  const h = s.heroes[hero],
    slot = R[it.rid].slot,
    remove = h.gear[slot] === it.id;
  const trial = {
    ...s,
    heroes: s.heroes.map((x, i) => ({
      ...x,
      gear: {
        ...x.gear,
        [slot]:
          i === hero && !remove
            ? it.id
            : x.gear[slot] === it.id
              ? null
              : x.gear[slot],
      },
    })),
  };
  const trips = skillTrips();
  return (
    trips.some((t) => t.heroes.includes(hero))
      ? trips
      : [...trips, tripFor(hero)]
  )
    .filter((t) =>
      t.heroes.some((i) => i === hero || s.heroes[i].gear[slot] === it.id),
    )
    .map((t) => {
      const before = G.preview(s, t),
        after = G.preview(trial, t);
      const reward = (b) =>
        b.reason +
        " (" +
        (b.power ? bonusText(b.power) + " power" : "+1 " + M[b.material]) +
        ")";
      const gains = after.bonuses
        .filter(
          (x) =>
            !before.bonuses.some(
              (y) =>
                y.reason === x.reason &&
                y.power === x.power &&
                y.material === x.material,
            ),
        )
        .map(reward);
      const lost = before.bonuses
        .filter(
          (x) =>
            !after.bonuses.some(
              (y) =>
                y.reason === x.reason &&
                y.power === x.power &&
                y.material === x.material,
            ),
        )
        .map(reward);
      const traitChanges = Object.keys(after.traits)
        .filter((k) => after.traits[k] !== before.traits[k])
        .map((k) => (after.traits[k] ? "+" : "−") + k);
      const changes = [
        ...traitChanges,
        ...gains.map((k) => "Gain " + k),
        ...lost.map((k) => "Lose " + k),
      ];
      const odds =
        before.chance !== after.chance && !after.error
          ? " · " + before.chance + "% → " + after.chance + "%"
          : "";
      const powerChange = before.power + " → " + after.power + " power";
      return `<small>${esc(itinerary(t))} · ${powerChange}${odds}${changes.length ? "<br>" + esc(changes.join(" · ")) : ""}</small>`;
    })
    .join("");
}
function equipmentOption(it, i, hero, owner) {
  const h = s.heroes[i],
    slot = R[it.rid].slot;
  const label =
    (owner === h ? "Unequip from " : h.gear[slot] ? "Swap onto " : "Equip ") +
    h.name;
  return btn(
    `<b>${label}</b>${gearForecast(it, i)}`,
    () =>
      action(
        owner === h
          ? { type: "unequip", hero: i, slot }
          : { type: "equip", hero: i, id: it.id },
        () => go(3),
      ),
    "equipForecast " + (hero === i ? "" : "soft"),
    false,
    label,
  );
}
function synergyChange(before) {
  if (!before) return "";
  const after = skillTrips().map((t) => G.preview(s, t));
  const changes = [];
  after.forEach((p, i) => {
    const prev = before[i];
    if (!prev || p.plan.route !== prev.plan.route) return;
    const changed = p.bonuses.filter(
      (x) =>
        !prev.bonuses.some(
          (y) =>
            y.reason === x.reason &&
            y.power === x.power &&
            y.material === x.material,
        ),
    );
    const traits = Object.keys(p.traits).filter(
      (k) => p.traits[k] && !prev.traits[k],
    );
    if (traits.length) changes.push(traits.join(" + ") + " active");
    if (changed.length)
      changes.push(
        changed[0].reason +
          " " +
          (changed[0].power
            ? bonusText(changed[0].power)
            : "+1 " + M[changed[0].material]),
      );
    if (p.power !== prev.power)
      changes.push(prev.power + " → " + p.power + " power");
  });
  return changes.slice(0, 3).join(" · ");
}
function synergyBrowser(view) {
  const chains = activeChains(view);
  if (!chains.length) return "";
  let index = 0;
  const card = () => {
    const entry = chains[index];
    return featured(entry, entry.title) + note(esc(entry.detail));
  };
  const cycle = (step) => {
    index = (index + step + chains.length) % chains.length;
    modal.querySelector(".chainBrowser .reading").innerHTML = card();
    modal.querySelector(".chainBrowser .position").textContent =
      index + 1 + " / " + chains.length;
  };
  return `<section class="chainBrowser">
    <div class="browseHead"><b>${icon("Sparkles", 17)} Active ${chains.length > 1 ? "synergies" : "synergy"}</b>
    ${chains.length > 1 ? btn(icon("ArrowLeft", 15), () => cycle(-1), "circle soft", false, "Previous synergy") + `<span class="position">1 / ${chains.length}</span>` + btn(icon("ArrowRight", 15), () => cycle(1), "circle soft", false, "Next synergy") : ""}
    </div><div class="reading" aria-live="polite" aria-atomic="true">${card()}</div></section>`;
}

function examplesList() {
  return (
    '<div class="examplesList">' +
    examples
      .map((e) => {
        const [a, b] = e.pair;
        return `<details><summary><span class="trait ${e.name}">${icon(e.icon, 15)} ${e.name}</span>
        <span class="gearPair">${sprite(a)} + ${sprite(b)}</span>${icon("ChevronDown", 16)}</summary>
        <b>${R[a].name} + ${R[b].name}</b>${note(e.text)}</details>`;
      })
      .join("") +
    "</div>"
  );
}
function contribution(l) {
  const visual = l.active && l.via?.length;
  return `<article class="contribution ${l.active ? (l.redundant ? "waiting" : l.power < 0 ? "penalty" : "live") : "waiting"}">
    <div>${icon(l.active ? (l.power < 0 ? "Moon" : l.redundant ? "Info" : "CircleCheck") : "Info", 16)} <b>${esc(l.title)}</b><strong>${l.active ? powerLabel(l) : ""}</strong></div>
    ${visual ? trail(l) : ""}<small>${esc(l.detail)}</small></article>`;
}
function tripMath(t, view) {
  const { preview: p, base, gear } = view;
  const net = p.power - base - gear;
  return `<div class="tripMath ${t.route >= 5 ? "coastal " + scenes[district(t.route)] : ""}">
      <div class="forecastTitle">${icon(p.weather === "Rain" ? "Cloud" : "Sun", 19)} <b>${routes[t.route].name}</b> · ${p.weather}</div>
      <div class="crew">${who(t)} · ${p.error ? "Unavailable" : p.chance + "% success"} · Target ${p.target}</div>
      <div class="equation">${[
        [base, "Base"],
        [gear, "Gear"],
        [Math.abs(net), "Effects"],
        [p.power, "Power"],
      ]
        .map(
          ([v, label], i) =>
            (i
              ? "<i>" +
                (i === 3 ? "=" : i === 2 && net < 0 ? "−" : "+") +
                "</i>"
              : "") + `<div><b>${v}</b><small>${label}</small></div>`,
        )
        .join("")}</div>
      ${p.error ? note(p.error) : ""}</div>`;
}
function synergies(t = skillTrips()[0]) {
  const view = inspectTrip(s, t),
    p = view.preview;
  const live = view.links.filter((l) => l.active),
    waiting = view.links.filter((l) => !l.active);
  const trips = skillTrips();
  const solo = t.heroes.length === 1;
  const demo = resting(t);
  const sourceList = examples
    .filter((e) => view.sources[e.name])
    .map(
      (e) =>
        `<div><span class="trait ${e.name}">${icon(e.icon, 15)} ${e.name}</span><span>${esc(view.sources[e.name])}</span></div>`,
    )
    .join("");
  const guide =
    "<h4>Gear combinations</h4>" +
    note("Open a pair to see how it works. These are examples you can try.") +
    examplesList();
  show(
    "Party synergies",
    () =>
      skillTabs("Synergies") +
      (trips.length > 1
        ? row(
            ...trips.map((q) =>
              btn(
                who(q),
                () => synergies(q),
                q.heroes[0] === t.heroes[0] ? "" : "soft",
              ),
            ),
          )
        : "") +
      (demo
        ? note(who(t) + " · Resting today. These effects are a preview only.")
        : "") +
      tripMath(t, view) +
      synergyBrowser(view) +
      note(
        "Each hero starts with 2 power. Gear includes quality bonuses. " +
          (solo && s.heroes.length > 1
            ? "Only " + who(t) + "’s gear and skills count on this solo trip."
            : "Heroes in the same party share effects like Guard and Spark. Each party uses only its own gear and skills."),
      ) +
      (p.spells.length
        ? '<div class="spellOrder"><b>' +
          icon("WandSparkles", 16) +
          " Spell order</b>" +
          p.spells
            .map(
              (spell, i) =>
                `<span>${i + 1} · ${s.heroes[spell.hero].name} · ${spell.name} +${spell.power} ${!i && p.traits.Echo ? "✦ Echo +" + p.bonuses.find((b) => b.reason === "Echo")?.power : ""}</span>`,
            )
            .join("") +
          "</div>"
        : "") +
      (sourceList
        ? "<h4>Where effects come from</h4>" +
          '<div class="sources">' +
          sourceList +
          "</div>"
        : "") +
      (live.length
        ? "<h4>All expedition effects</h4>" +
          '<div class="contributions">' +
          live.map(contribution).join("") +
          "</div>"
        : "") +
      (waiting.length
        ? "<h4>How to activate</h4>" +
          '<div class="contributions">' +
          waiting.map(contribution).join("") +
          "</div>"
        : "") +
      (t.route >= 5
        ? note(
            "From Signal Quay onward, each named effect applies once per party. Gain at most one extra unit of each material.",
          )
        : "") +
      (!p.error && p.retry
        ? note(
            "First attempt · " +
              p.base +
              "%. Retry · " +
              p.retry +
              "%. Together they give " +
              p.chance +
              "% success.",
          )
        : "") +
      (!sourceList && !waiting.length
        ? note(
            "Start with a Smith’s Apron and a Copper Bell. Equip both to gain Guard and Ward.",
          )
        : "") +
      guide +
      (s.closed
        ? ""
        : row(
            btn("Change gear", () => go(3), "soft"),
            btn("Plan on Map", () => go(4)),
          )),
  );
}
function pointSummary(h) {
  const n = level(h.xp, s.cleared),
    next = G.levels[n],
    left = freePoints(h),
    gate = G.levelGates[n];
  const needed = next ? Math.max(0, next - h.xp) : 0;
  const goal = !next
    ? "All five points earned"
    : [
        needed ? needed + " more for " + next + " XP" : "XP ready",
        s.cleared < gate ? "Clear " + routes[gate - 1].name : "",
      ]
        .filter(Boolean)
        .join(" · ");
  return `<div class="pointSummary"><div><b>Level ${n}</b><span>${left} ${left === 1 ? "point" : "points"} available</span></div>
    <progress aria-label="${h.name} experience" value="${Math.min(h.xp, next ?? h.xp)}" max="${next || h.xp}"></progress>
    <small>${h.xp} XP · ${goal}</small></div>`;
}
function branchSummary(h, i) {
  return (
    '<div class="branchSummary">' +
    G.branches[i]
      .map(
        (b, j) =>
          `<span>${icon(branchIcon[i][j], 15)} ${b.name} ${h.points[j]}</span>`,
      )
      .join("") +
    "</div>"
  );
}
const branchIcon = [
  ["Shield", "Swords"],
  ["Compass", "WandSparkles"],
  ["Sprout", "Swords"],
  ["Moon", "Sparkles"],
];
const roles = [
  "Runaway knight",
  "Mothwing courier",
  "Keeper of Fern Falls",
  "Abbey scribe",
];
const innate = (h) =>
  h.name === "Sylva"
    ? note("Innate · Mend adds 2 power and can grow Thorns.")
    : h.name === "Lune"
      ? note(
          "Innate · Echo repeats the party’s first spell once at half power. Use Mend or Moonbeam.",
        )
      : "";
function party() {
  return (
    section(
      "Adventurers",
      btn("Map " + icon("ArrowRight", 16), () => go(4), "small soft"),
    ) +
    btn(
      icon("Heart", 17) + " Companion bonds",
      () => journal.open(4),
      "soft wide",
    ) +
    '<div class="duo tripList">' +
    skillTrips()
      .map((t) => tripSummary(t))
      .join("") +
    "</div>" +
    '<div class="duo">' +
    s.heroes
      .map(
        (h, i) =>
          `<article class="paper stack heroPaper">
      <div class="customer">${face(h)}<div><h3>${h.name}</h3><small>${roles[G.heroKind(h)]}</small></div>
      ${btn("Skills" + (freePoints(h) ? " ✦" : ""), () => train(i), freePoints(h) ? "small" : "small soft", false, h.name + " skills")}</div>
      ${pointSummary(h)}${branchSummary(h, G.heroKind(h))}${innate(h)}
      ${Object.entries(h.gear)
        .map(([slot, id]) =>
          row(
            "<h4>" + slot + "</h4>",
            id
              ? tile(item(id), () => detail(item(id)))
              : btn(
                  icon("Plus") + " Equip",
                  () => pickGear(i, slot),
                  "empty",
                  s.closed,
                ),
          ),
        )
        .join("")}
    </article>`,
      )
      .join("") +
    (s.cleared
      ? ""
      : `<article class="paper center stack">${sprite(1, true)}<h3>Neri</h3>${note("Meet the mothwing courier on Orchard Lane.")}${btn("First expedition", tutorial, "", s.closed)}</article>`) +
    "</div>" +
    (!s.closed
      ? btn("Plan expedition " + icon("ArrowRight"), () => go(4), "wide gap")
      : "") +
    recruits.cards(true)
  );
}
function previewPoint(hero, branch, t, view) {
  const h = s.heroes[hero];
  const points = [...h.points];
  points[branch]++;
  const trial = {
    ...s,
    heroes: s.heroes.map((x, i) => (i === hero ? { ...x, points } : x)),
  };
  const p = view.preview,
    after = G.preview(trial, t);
  const changes = [];
  if (after.power !== p.power)
    changes.push(p.power + " → " + after.power + " power");
  if (!p.error && after.chance !== p.chance)
    changes.push(p.chance + "% → " + after.chance + "% success");
  for (const k of new Set([
    ...Object.keys(after.reward),
    ...Object.keys(p.reward),
  ])) {
    const n = (after.reward[k] || 0) - (p.reward[k] || 0);
    if (n) changes.push(bonusText(n) + " " + M[k] + " on clear");
  }
  if (after.tonic !== p.tonic)
    changes.push(after.tonic ? "Uses tonic" : "Saves tonic");
  if (after.clearwater !== p.clearwater)
    changes.push(
      after.clearwater ? "Uses Clearwater Tea" : "Saves Clearwater Tea",
    );
  for (const key of Object.keys(after.traits))
    if (after.traits[key] && !p.traits[key]) changes.push("Grants " + key);
  return changes.join(" · ") || "No change on this trip";
}
function train(hero) {
  const h = s.heroes[hero];
  if (!h)
    return show(
      "Neri · Skills",
      () =>
        skillTabs("Neri") +
        `<article class="center stack">${sprite(1, true)}<h3>Mothwing courier</h3>
      ${note("Rescue Neri on Orchard Lane to train her. Scout rewards bows and gathering. Wickmage uses Spark and Mark to help her party.")}</article>` +
        btn("First expedition", tutorial, "", s.closed),
    );
  const t = tripFor(hero),
    view = inspectTrip(s, t),
    p = view.preview;
  const left = freePoints(h);
  function adjust(i, delta) {
    const points = [...h.points];
    points[i] += delta;
    const top = modal.scrollTop;
    action({ type: "train", hero, points }, () => {
      train(hero);
      modal.scrollTop = top;
    });
  }
  function branch(b, i) {
    const count = h.points[i],
      next = view.perks[hero][i][count];
    const ready = left > 0 && next && !s.closed;
    return `<article class="tree ${b.name}"><div class="treeHead">
        ${icon(branchIcon[G.heroKind(h)][i], 21)}<h3>${b.name}</h3><b>${count}/5</b>
        ${btn("−", () => adjust(i, -1), "circle", !count || s.closed, "Refund " + b.name)}
        ${btn("+", () => adjust(i, 1), "circle", !ready, "Train " + b.name)}</div>
        ${view.perks[hero][i]
          .map((perk, index) => {
            const up = index === count;
            const state = perk.active
              ? perk.redundant
                ? "Covered"
                : "Active"
              : perk.learned
                ? "Inactive"
                : up
                  ? "Next"
                  : "Locked";
            const gate = G.levelGates[index];
            const hint =
              !perk.learned && s.cleared < gate
                ? "Requires " +
                  G.levels[index] +
                  " XP and " +
                  routes[gate - 1].name +
                  " cleared."
                : perk.learned || up
                  ? perk.detail
                  : "";
            return `<div class="perk ${state}"><span>${index + 1}</span>
            <div><div class="perkHead"><b>${perk.title}</b><strong>${state}</strong></div>
            ${hint ? `<small>${esc(hint)}</small>` : ""}</div></div>`;
          })
          .join("")}
        ${ready ? `<div class="ifTrained">${icon("Plus", 14)}<span>Next point · ${previewPoint(hero, i, t, view)}</span></div>` : ""}
      </article>`;
  }
  show(
    h.name + " · Skills",
    () =>
      skillTabs(h.name, t) +
      `<div class="trainingHero">${face(h)}${pointSummary(h)}</div>` +
      innate(h) +
      note(
        "Earn 2 XP per clear or 1 per setback. Gain points at 4, 10 and 18 XP. Point 4 needs 22 XP and Crown Lighthouse. Point 5 needs 30 XP and Heartwood Throne.",
      ) +
      note(
        s.closed
          ? "Your shop is closed. Move points freely after dawn."
          : "Use + to learn and − to refund, free of charge. Changes save immediately. Active perks work on this trip. Covered means another source already supplies the effect.",
      ) +
      btn(
        `<span>${itinerary(t)}<small>${p.power} / ${p.target} power · ${p.error ? "Unavailable" : p.chance + "% success"}</small></span>${icon("ChevronRight", 17)}`,
        () => synergies(t),
        "showTeam",
      ) +
      G.branches[G.heroKind(h)].map(branch).join("") +
      btn("See party synergies", () => synergies(t), "soft"),
  );
}

function pickGear(i, slot) {
  show(
    "Equip " + slot,
    () =>
      s.items
        .filter((it) => R[it.rid].slot === slot && !listed(it))
        .map((it) => tile(it, () => detail(it, i)))
        .join("") +
      "<h4>Craft for " +
      s.heroes[i].name +
      "</h4>" +
      R.map((r, id) =>
        r.slot === slot && unlocked(r)
          ? btn(
              sprite(id) + `<span>${r.name}${stockroom.stamp(id)}</span>`,
              () => craft(id, {}, null, i),
              "tile",
            )
          : "",
      ).join(""),
  );
}
function rewards(trip, explain = false) {
  const p = G.preview(s, trip);
  return (
    row(
      tag(p.power + " / " + p.target + " power"),
      tag(p.error ? "Unavailable" : p.chance + "% success"),
    ) +
    (trip.route >= 5 || p.weather === "Rain" || p.clearwater
      ? row(
          weatherBadge(p.forecast),
          p.weather === p.forecast
            ? "<small>Route forecast</small>"
            : "<b>Changed to " + p.weather + "</b>",
        )
      : "") +
    (explain
      ? tripSummary(trip, true)
      : p.effects.length
        ? (p.highlights?.length
            ? featured(
                { ...p.highlights[0], title: p.highlights[0].name },
                "Party synergy",
              )
            : "") +
          '<div class="tags">' +
          p.effects.map(tag).join("") +
          "</div>"
        : "") +
    note("Clear · " + materials(p.reward)) +
    (p.error ? note(p.error) : "")
  );
}
function choice(label, keys, value, change) {
  return `<div><h4>${label}</h4><div class="tags">${keys.map((k) => btn(M[k], () => change(k), k === value ? "small" : "small soft")).join("")}</div></div>`;
}
function tutorial(pick = "iron") {
  const t = { route: 0, heroes: [0], pick };
  show(
    "Orchard Lane",
    () => `<div class="view"></div>${row(sprite(0, true), '<div><h3>Asa · Runaway knight</h3><p class="note">“The king’s men have cornered a courier. Can you spare a blade?”</p></div>')}
    ${note("Your first rescue is free and returns immediately. Local villagers help Asa succeed. Gear she carries earns its first victory.")}
    ${choice("Bring home", ["iron", "ashwood", "linen", "herb"], pick, tutorial)}
    ${rewards(t)}
    ${btn(
      "Send Asa now",
      () =>
        action({ type: "tutorial", pick }, () => {
          plans = [];
          render();
          report();
        }),
      "",
      s.closed,
    )}
    ${btn("Outfit Asa first", () => go(3), "soft", s.closed)}`,
  );
}
function briefImprints() {
  const unlocked = s.newImprints || [];
  if (!unlocked.length) return "";
  const first = unlocked[0];
  const label = unlocked.length > 1
    ? unlocked.length + " new imprints · Review"
    : esc(first.name) + (first.waiting ? " · Make room for " : " learned ") +
      inherited(first.rid).name + " · " + routes[first.route].name;
  const review = () => {
    const one = unlocked.length === 1 && item(first.id);
    if (one) return gilding.open(one, report);
    show("New imprints", () => unlocked.map((x) => {
      const it = item(x.id);
      const text = esc(x.name) + " · " + inherited(x.rid).name + " · " + routes[x.route].name;
      return it ? btn(text, () => gilding.open(it, review), "soft") : note(text + " · Archived");
    }).join(""), report);
  };
  return btn(icon("Gem", 17) + "<span>" + label + "</span>" + icon("ChevronRight",15), review, "briefLink text");
}
function report() {
  localStorage.setItem("emberbell.seen", (name || "guest") + s.day);
  show(
    "Field report",
    () =>
      morningBrief(s, {
        ...ui,
        face,
        matSprite,
        district,
        scenes,
        reportHighlights,
        briefImprints,
        storyLink: (line) => journal.reportLink(line, report),
        quest: recruits.quest,
      }) +
      (s.cleared === 1 && s.day === 1
        ? note(
            "Tip · A blade and a bow give Asa and Neri enough power for Toll Bridge. Equip both before you close.",
          )
        : "") +
      ([6, 10, 14].includes(s.cleared) &&
      s.report.includes(routes[s.cleared - 1].first)
        ? btn("See " + collections[currentTier(s.cleared)] + " recipes", () => {
            tier = currentTier(s.cleared);
            go(1);
          })
        : "") +
      '<div class="briefActions">' +
      journal.button(true) +
      btn(
        icon("Users", 17) + "Party",
        () => go(3),
        "soft",
        false,
        "Visit party",
      ) +
      btn("Back to shop", () => go(0)) +
      "</div>",
  );
}
let region = null;
function routeInfo(i) {
  const r = routes[i];
  const locked = i > s.cleared;
  show(
    r.name,
    () =>
      (r.weather ? `<div class="view ${scenes[district(i)]}"></div>` : "") +
      row(tag(r.target + " power"), r.weather ? weatherBadge(r.weather) : "") +
      note("Clear · " + materials(r.reward)) +
      (regionBoss.includes(i)
        ? note("Choose a party of two adventurers.")
        : "") +
      (i < s.cleared ? note(r.first) : "") +
      stockroom.routeHint(r.reward) +
      journal.goal(i) +
      (locked
        ? note("Clear " + routes[i - 1].name + " first.")
        : s.closed
          ? ""
          : !s.cleared
            ? btn("First expedition", tutorial)
            : planner.choose(i)),
  );
}
function weatherBadge(weather) {
  return `<span class="sky ${weather}">${icon(weather === "Rain" ? "Cloud" : "Sun", 16)} ${weather}</span>`;
}
function districtScene(d) {
  const pins = [
    [],
    [
      [15, 48],
      [46, 62],
      [90, 43],
      [68, 19],
    ],
    [
      [14, 69],
      [34, 35],
      [63, 58],
      [89, 24],
    ],
    [
      [13, 72],
      [35, 43],
      [64, 53],
      [87, 26],
    ],
  ];
  return (
    `<div class="view ${scenes[d]} chart">` +
    pins[d]
      .map(([x, y], n) => {
        const i = n + regionStart[d];
        return `<div style="left:${x}%;top:${y}%">${btn(String(n + 1), () => routeInfo(i), "pin " + (i < s.cleared ? "won" : i > s.cleared ? "locked" : "next"), false, routes[i].name + " details")}</div>`;
      })
      .join("") +
    "</div>"
  );
}
function magpieChoices(t, p) {
  if (!p.magpieAvailable) return "";
  const keys = Object.keys(t.route ? routes[t.route].reward : { [p.plan.pick]: 3 });
  const selected = p.plan.magpie ?? keys[0];
  const earned = p.bonuses.some((b) =>
    b.reason === inherited(6).name && b.material === selected);
  return choice("✦ Magpie’s Eye · Bonus on clear", keys, selected,
    (magpie) => changeTrip(t, { magpie })) +
    (earned ? "" : note(M[selected] + " already covered. One bonus per material."));
}
function scoutChoices(t, p) {
  const scout = t.heroes.includes(1) ? s.heroes[1].points[0] : 0;
  const choices = Object.keys(
    t.route ? routes[t.route].reward : { [p.plan.pick]: 3 },
  );
  if (scout < 4 || choices.length < 2) return "";
  if (!p.traits.Mark) return note("Scout 4 needs Mark to choose bonus loot.");
  const selected = p.plan.scout ?? choices[0];
  const exchange = p.plan.exchange;
  return (
    choice("Scout 4 · Bonus on clear", choices, selected, (scout) =>
      changeTrip(t, { scout, exchange: undefined }),
    ) +
    (scout < 5
      ? ""
      : !p.traits.Echo
        ? note("Add Echo to trade the Scout staple for a second route reward.")
        : '<div><h4>Scout 5 · Keep or exchange the staple</h4><div class="tags">' +
          btn(
            "Keep " + M[p.plan.pick],
            () => changeTrip(t, { exchange: undefined }),
            exchange ? "small soft" : "small",
          ) +
          choices
            .filter((k) => k !== selected)
            .map((k) =>
              btn(
                "Take " + M[k],
                () => changeTrip(t, { exchange: k }),
                exchange === k ? "small" : "small soft",
              ),
            )
            .join("") +
          "</div></div>")
  );
}
function changeTrip(t, patch) {
  const index = plans.indexOf(t);
  if (index >= 0) {
    plans[index] = { ...t, ...patch };
    render();
  }
}
function mapPage() {
  const gate = finalRoute(),
    d = region ?? district(gate),
    start = regionStart[d],
    locked = start > gate;
  if (!plans.length && !s.closed) plans = suggested(s);
  const problem = s.closed ? "" : G.dispatchError(s, plans);
  return (
    section("Expeditions", tag(s.cleared + " / " + routes.length + " free")) +
    stockroom.pinLink() +
    '<div class="districtTabs">' +
    places
      .map((name, i) =>
        btn(
          icon(["Home", "Compass", "TreePine", "Moon"][i], 16) + name,
          () => {
            region = i;
            render();
          },
          i === d ? "small" : "small soft",
        ),
      )
      .join("") +
    "</div>" +
    btn(
      icon("BookOpen", 16) + tiers[d] + icon("ChevronRight", 15),
      () => journal.open(d),
      "text wide regionBook",
      false,
      places[d] + " journal · " + tiers[d],
    ) +
    (d ? districtScene(d) : '<div class="view landscape gap"></div>') +
    (locked
      ? note(
          "Preview · Free " +
            routes[start - 1].name +
            " to reach " +
            routes[start].name +
            ".",
        )
      : "") +
    '<div class="routes ' +
    (d ? "coastRoutes" : "") +
    '">' +
    routes
      .map((r, i) => {
        if (district(i) !== d) return "";
        const status = icon(
          i < s.cleared ? "CircleCheck" : i > gate ? "Lock" : "Flag",
          16,
        );
        return btn(
          status +
            (d
              ? `<span>${i - start + 1} · ${r.name}<small>${r.weather} · ${r.target} power</small></span>`
              : r.name) +
            stockroom.routeHint(r.reward),
          () => routeInfo(i),
          "soft small" + (i === s.cleared ? " current" : ""),
        );
      })
      .join("") +
    "</div>" +
    (locked
      ? btn(
          "Return to " + (gate < 5 ? "the valley" : places[district(gate)]),
          () => {
            region = null;
            render();
          },
          "wide",
        )
      : (s.closed
          ? btn("View dispatch", dispatch, "wide")
          : !s.cleared
            ? btn("First expedition · Orchard Lane", tutorial, "wide")
            : planner.controls(Math.min(gate, regionBoss[d])) +
              '<div class="duo gap" id="itineraries">' +
              plans.map(planCard).join("") +
              "</div>" +
              (problem ? note(problem) : "") +
              btn(
                "Dispatch & close shop",
                () => closeDay(plans),
                "wide gap",
                !!problem,
              )) +
        (!s.closed
          ? row(
              btn("Change gear", () => go(3), "text"),
              btn("Rest without a trip", () => closeDay([]), "text"),
            )
          : ""))
  );
}
function routeChoice(t, index) {
  if (s.cleared < 9)
    return `<h4>Choose route</h4><div class="tags">${routes.map((r, i) => (i <= s.cleared ? btn(r.name, () => changeTrip(t, { route: i, fallback: undefined, scout: undefined, exchange: undefined, magpie: undefined }), i === t.route ? "small" : "small soft") : "")).join("")}</div>`;
  const options = places
    .map((place, d) => {
      const group = routes
        .map((r, i) =>
          i <= s.cleared && district(i) === d
            ? `<option value="${i}" ${i === t.route ? "selected" : ""}>${r.name} · ${r.target} power</option>`
            : "",
        )
        .join("");
      return group ? `<optgroup label="${place}">${group}</optgroup>` : "";
    })
    .join("");
  return `<label class="routePicker">Choose route · ${who(t)}<select data-trip="${index}">${options}</select></label>`;
}
game.addEventListener("change", (e) => {
  const select = e.target.closest("[data-trip]");
  if (!select || busy || s.closed) return;
  const i = Number(select.dataset.trip),
    route = Number(select.value);
  region = district(route);
  changeTrip(plans[i], {
    route,
    fallback: undefined,
    scout: undefined,
    exchange: undefined,
    magpie: undefined,
  });
});

function planCard(t, index) {
  const p = G.preview(s, t);
  function change(patch) {
    plans[index] = { ...t, ...patch };
    render();
  }
  return `<article class="paper stack">${plans.length > 1 ? "<h4>Party " + (index ? "B" : "A") + "</h4>" : ""}${row('<span class="pairFaces">' + t.heroes.map((i) => face(s.heroes[i])).join("") + "</span>", "<h3>" + who(t) + "</h3>")}
    ${routeChoice(t, index)}
    ${!t.route || t.heroes.some((i) => i === 1 && s.heroes[i].points[0] >= 2) ? choice("Preferred staple", ["iron", "ashwood", "linen", "herb"], t.pick || "iron", (pick) => change({ pick, fallback: undefined })) : ""}
    ${journal.forecast(t, p)}
    ${scoutChoices(t, p)}
    ${magpieChoices(t, p)}
    ${rewards(t, true)}
    ${
      !p.error && p.chance < 100
        ? choice(
            "On setback · bring one",
            Object.keys(routes[t.route].reward).map((m) =>
              t.route ? m : t.pick || "iron",
            ),
            p.plan.fallback,
            (fallback) => change({ fallback }),
          ) + note("Setbacks grant +2 power here until you clear the route.")
        : ""
    }
  </article>`;
}
function closeDay(trips) {
  show(
    "Close for the day?",
    () =>
      note(
        trips.length
          ? "Send your adventurers out and settle shelf sales at dawn."
          : "No expeditions. Shelf sales still settle at dawn.",
      ) +
      trips
        .map(
          (t) =>
            "<h3>" +
            routes[t.route].name +
            "</h3>" +
            note(who(t)) +
            rewards(t) +
            journal.forecast(t, G.preview(s, t)),
        )
        .join("") +
      tomorrowWork() +
      btn(
        icon("NotebookPen", 17) + "Review daily checklist",
        () => daily.open(() => closeDay(trips)),
        "soft",
      ) +
      note(
        "Closing ends all actions until 00:00 UTC · " +
          when(G.nextDawn(Date.now() + offset)) +
          ".",
      ) +
      btn(
        trips.length === 2
          ? "Send both parties & close"
          : trips.length
            ? "Send party & close"
            : "Rest & close",
        () =>
          action({ type: "close", trips }, () => {
            plans = [];
            go(0);
          }),
      ) +
      btn("Keep playing", hide, "soft"),
  );
}
function dispatch() {
  show(
    "Shop closed",
    () =>
      tomorrowWork() +
      note("Deliveries arrive at 00:00 UTC · " + when(s.dawn) + ".") +
      (!name
        ? btn(
            icon("Cloud") + " Save this shop across devices",
            () => account(),
            "soft",
          )
        : "") +
      s.trips
        .map(
          (t) =>
            "<h3>" +
            routes[t.route].name +
            "</h3>" +
            note(who(t)) +
            rewards(t) +
            journal.forecast(t, G.preview(s, t)),
        )
        .join("") +
      btn("Check for returns", load),
  );
}
function guide() {
  show(
    "Keeper’s handbook",
    () => `<div class="view"></div>
  <h3>The first royal seal</h3>
  ${note("The king has claimed every forge but Emberbell. Rescue Neri, break the toll and arm your party to defeat the Bell Tower Warden. Then sail for the Stormglass Coast and relight Crown Lighthouse to break the second seal.")}
  <h4>Routes & stories</h4>
  ${note("The valley holds Tier I and Tier II. Clear Toll Bridge for II. Clear Signal Quay on the coast for III, Rootway in the forest for IV and Silver Road at the abbey for V. Each region ends with a seal.")}
  ${note("Find a story at each region’s first stop. Its challenges open in order and check the effects your party actually uses on a successful trip. Two different clears with the same pair unlock both parts of their bond. Collect gifts in the journal.")}
  ${btn("Keeper’s journal", () => journal.open(), "soft")}
  <h4>Companions & parties</h4>
  ${note("Visit Party after Fern Falls for Sylva and Mirror Abbey for Lune. Gifts cost materials. You keep the gear you show them. Each joins with two skill points.")}
  ${note("Plan up to two trips at once. Each party takes one or two adventurers. Tap a portrait on the Map to swap or rest. A boss needs two heroes. With three or four travelers, choose different routes. Only travelers gain XP.")}
  <h4>One day at a time</h4>
  ${note("Start with the free Orchard Lane rescue. Spend work points on wares. Fill orders for 140% of value, put extras on the shelf or equip them. Send your party from the Map to close the shop.")}
  ${note("Dawn is 00:00 UTC · next at " + when(G.nextDawn(Date.now() + offset)) + ". Your shop waits if you miss a day. Closing is the only way to advance.")}
  <h4>Daily checklist</h4>
  ${note("Open your checklist in Shop or Forge. Tasks update automatically and you can close with any number left. At rank 2, choose a specialty for each crafting trade before using it. A craft or reforge locks only that trade until dawn. Choices carry over and bonuses refresh when the shop reopens.")}
  <h4>Work & upgrades</h4>
  ${note("Each day starts with 4 work plus up to 2 unused points from the last day. Missing days never stacks extra work. After Toll Bridge, visit the Forge to buy an improved workbench for 150 gold. It adds 1 work immediately and raises your daily allowance to 5 permanently.")}
  <h4>Skills & synergies</h4>
  ${note("Your shop skills rank up as you work. The first three hero points arrive at 4, 10 and 18 XP. Two more open at 22 and 30 XP in the forest and abbey. Open Party and choose Skills to spend or refund points freely while the shop is open. Only a perk marked Active is working on the current trip.")}
  ${btn("Explore party synergies", () => synergies(), "soft")}
  <h4>Quality & skills</h4>
  ${note("Crafting starts at Q40. Add 5 per skill rank and 5 per previous make up to 15. Careful work and refinement add 10 each. Fine (60), Exceptional (80) and Masterwork (95) add 1, 2 and 3 power. Supplies instead gain strength.")}
  <h4>Luck at the forge</h4>
  ${note("Every craft rolls once. Normal rolls change quality by −4 to +6. A critical success adds 20 and a critical failure subtracts 15. You always keep the item. Careful work prevents critical failures. The quality rules change at Tier III.")}
  ${note("Gain 1 luck per freed route and 1 per order filled today, up to 8 luck. Each point raises critical success by 2 percentage points from 6%. Each luck point and craft rank reduces critical failure by 1 point from 6%, down to 1%. Tap the quality range to see your odds.")}
  <h4>Gear with a past</h4>
  ${note("Forge groups unlocked recipes by what you can make right now. Buy shows the exact cost of missing supplies. Reforge labels require an eligible piece. Open a recipe to pin it, including a specific reforge. Up to five pins follow your shop across days. The Map marks routes with missing ingredients.")}
  <h4>Imprints & gilding</h4>
  ${note("Every weapon, coat and charm in a winning party earns a clear. Repeating a route counts. Five clears teach one imprint from a form the piece has held. Look in Forge → Imprints to focus on another form or activate an earned bonus. Each item trains one and uses one alongside its innate ability. They can be different.")}
  ${note("Switch for free between trips. Gild a learned imprint once with gold to improve it. A gilded Magpie’s Eye lets you choose the extra material on the Map with Mark. If Scout already brings Stormglass, choose Sailthread instead.")}
  ${note("Names are optional. Add one while crafting or tap an item to rename it later. After Toll Bridge, open Forge → Reforge or use the Reforge button in Inventory. Take listed pieces off the shelf first. Your item keeps its name, wearer, wins and story. Tier II replaces its old ability, saves one material and protects the original quality plus 2 per victory (up to +10). Dismantling destroys it. Each component returns with a chance of 15% plus 75% of quality rounded down, plus 8% per skill rank, capped at 100%.")}
  <div class="view coastView"></div>
  <h3>Stormglass Coast</h3>
  ${note("Clear Signal Quay to unlock fifteen recipes. Open Forge → III · Stormglass to compare the Storm and Harbor paths. The preview uses the wearer’s selected party. The Map shows the final odds for each dispatch.")}
  <h4>Keeping an heirloom</h4>
  ${note("Each reforge saves an ingredient and keeps your training. A new piece starts with its own form. Each name applies once per party. After Mirror Abbey, 240g moves or exchanges an imprint between two weapons, coats or charms. Each piece holds five. The recipient must be at least the imprint’s tier.")}
  <h4>Protecting quality</h4>
  ${note("A Tier III reforge protects 80% of the previous quality, rounded, plus one point per win in that form (up to five). Quality can fall. You will see the risk before committing. Normal rolls peak at Q94 and critical successes at Q99.")}
  ${note("For a shot at Q100, reach rank 5 and make that exact pattern three times. Then craft with careful work, refinement and a base of Q95 or higher. One in ten qualifying critical successes is perfect, up to a 2.2% chance per craft.")}
  <h4>Weather at sea</h4>
  ${note("Rain strengthens Storm gear and puts out Ignition and basic Banked Flame. A Beacon Saber or Storm Lamp shelters fire. Raincaller brings rain even in the valley. Clearwater Tea is used only if clearing rain improves the odds. Free the Drowned Steps for coastal orders, Tide Copper and Sailthread at the market.")}
  <div class="view forestView"></div>
  <h3>IV · Walking Forest</h3>
  ${note("Clear Crown Lighthouse to open the forest. A hero with 22 XP can now spend a fourth point. Find Heartbriar at the Rootway. Reforge either Storm or Harbor pieces and choose one active imprint from their history.")}
  ${note("Briar Wand casts Mend for +2 power. Thornseed grows Thorns from Mend. Guard lets Thorns counter once for +3. Sentinel 4 with Guard frees the charm slot. Wickmage 4 with Spark frees the wand slot.")}
  <div class="view abbeyView"></div>
  <h3>V · Mirror Abbey</h3>
  ${note("Clear Heartwood Throne to unlock the abbey and a fifth point at 30 XP. Silver Road unlocks Moonlace. Mirror Bell echoes the first spell once for half power. Cast order is Asa, Neri, Sylva, then Lune. If one hero casts both, Mend comes first. Echo adds only power.")}
  ${note("Ward grants Echo with Sentinel 5. Spark strengthens an Echo with Wickmage 5. With Mark, Scout 4 can choose a route reward. Scout 5 can trade the staple for another reward if Echo is present. Choose on the Map before dispatch.")}
  <h4>Teamwork</h4>
  ${note("Guard is an effect shared on a trip. Keep Guard and gain Ward with Copper Bell or Sentinel 2. A Dewglass Rod can grant Ward by itself. Pair Spark with a Coalheart Saber for ignition. Each hero has two base power. Your Map includes every active effect. Heroes return safely even on a setback.")}
  ${btn("Shopkeeper skills", skills)}${btn("My account", () => account(), "soft")}`,
  );
}
window.addEventListener("storage", (e) => {
  if (e.key === storageKey && e.newValue !== token) location.reload();
});
render();
if (token) load();
setInterval(() => {
  if (!offline && !document.hidden && s.closed && Date.now() + offset >= s.dawn)
    load();
}, 30000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && token && !modal.open) load();
});
