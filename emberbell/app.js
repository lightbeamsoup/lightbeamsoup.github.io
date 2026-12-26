import * as G from "./game.js?v=3";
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
const sprite = (id, portrait = false) =>
  `<span class="sprite ${portrait ? "face" : "gear"}" style="background-position:${portrait ? (id % 3) * 50 : ((id % 4) * 100) / 3}% ${portrait ? Math.floor(id / 3) * 100 : (Math.floor(id / 4) * 100) / 3}%"></span>`;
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
    return request("act", {
      revision,
      requestId: crypto.randomUUID(),
      action: a,
    });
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
      plans = [];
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
    "<strong>Tomorrow · " + (G.dailyWork(s) + carry) + " work</strong> (" +
      G.dailyWork(s) + " daily + " + carry + " carried over)." +
      (excess ? " You’ll lose " + excess + " unused " + (excess === 1 ? "point." : "points.") : ""),
  );
}
function bench() {
  const open = s.cleared >= 2;
  return '<div class="paper bench">' + icon("Anvil", 24) +
    '<div><strong>' + (s.workbench ? "Improved workbench" : "Village workbench") +
    '</strong><small>' + G.dailyWork(s) + " daily + " + (s.banked || 0) + " carried over" +
    (!open ? " · Upgrade after Toll Bridge" : "") + '</small></div>' +
    (open && !s.workbench ? btn("Upgrade " + coin(150), workbenchOffer, "small", s.closed) : "") +
    "</div>";
}
function workbenchOffer() {
  show("Improved workbench", () =>
    row(icon("Anvil", 34), tag("Tier II"), coin(150)) +
    note("Permanently increase daily work from 4 to 5. You also get one extra point to spend today.") +
    note("Carry up to 2 unused points into the next day for a maximum of 7.") +
    (s.gold < 150 ? note("You need " + (150-s.gold) + " more gold.") :
      note("You’ll have " + (s.gold-150) + " gold left.")) +
    btn("Buy for " + coin(150), () => action({type:"upgrade"}), "wide", s.gold < 150 || s.closed) +
    btn("Keep my gold", hide, "soft")
  );
}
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
    : s.cleared === 5
      ? "The valley is free"
      : "The Last Free Shop";
  let text = s.closed
    ? "Dawn is at 00:00 UTC. Next opening · " + when(s.dawn) + "."
    : [
        "The king has seized every forge but yours. Equip a hero and take back the valley.",
        "Neri has joined Asa. Break the king’s toll to unlock Cinderweave recipes.",
        "The road is open. Reforge your first weapons and venture into Glasswing Wood.",
        "The apothecary is safe. Find the bellfounder in the abandoned Kiln Tunnels.",
        "The Warden has silenced the bell. Bring light to the tower and free the valley.",
        "The first seal has shattered. Keep forging as storm clouds gather over the coast.",
      ][s.cleared];
  return `<div class="banner ${s.closed ? "night" : ""}"><div class="wrap">
    <div class="eyebrow">${icon(s.closed ? "Moon" : "Sun", 20)} Day ${s.day}<b>✦</b> ${s.closed ? "Night" : "Morning"}<i></i></div>
    <h1>${heading}</h1><p>${text}</p>
    ${btn(icon(s.closed ? "BookOpen" : "Swords", 20) + (s.closed ? "View dispatch" : !s.cleared ? "First expedition" : "Plan expedition") + icon("ChevronRight", 17), () => (s.closed ? dispatch() : !s.cleared ? tutorial() : go(4)), "gold")}
    </div></div>`;
}
function shop() {
  const count = s.orders.filter((o) => o.done).length;
  return `${s.report.length ? btn(icon("ScrollText") + " Read the latest field report " + icon("ChevronRight"), report, "soft wide") : ""}
  ${section("Today’s orders", tag(count + " / 3 filled"))}
  <div class="grid">${s.orders.map(orderCard).join("")}</div>
  ${G.tomorrow(s) ? note("Tomorrow’s premium order · " + R[G.tomorrow(s).rid].name) : ""}
  ${section("Display shelf", tag(s.shelf.length + " / 3 listed"))}
  <div class="grid">${[0, 1, 2]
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
  <div class="goods">${sprite(o.rid)}<div><strong>${r.name}</strong><small>Quality ${o.min}+</small></div>${o.done ? icon("CircleCheck") : coin(price(s, sample, 140) + (available.length ? "" : "+"))}</div>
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
function sell(it, i) {
  show(
    "Confirm sale",
    () =>
      itemIntro(it) +
      note(
        "Permanently sell to " + s.orders[i].buyer + " and archive its story?",
      ) +
      btn("Sell for " + coin(price(s, it, 140)), () =>
        action({ type: "sell", id: it.id, order: i }),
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
            () => action({ type: "shelf", id: it.id, rate }),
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
      Object.entries(M)
        .map(([key, label], i) =>
          row(
            icon(i < 4 ? "Package" : "Gem"),
            "<strong>" + label + " × " + s.mats[key] + "</strong>",
            G.prices[key] && (key !== "dew" || s.cleared >= 3)
              ? btn(
                  "Buy 1 " + coin(G.prices[key]),
                  () => action({ type: "buy", mat: key }, () => market(back)),
                  "small soft",
                  s.gold < G.prices[key] || s.closed,
                )
              : "<small>" + routes[[1, 1, 2, 4][i - 4]].name + "</small>",
          ),
        )
        .join(""),
    back,
  );
}
function forge() {
  return (
    section(
      "The forge",
      btn(icon("Sparkles", 16) + " Skills", skills, "small soft"),
    ) +
    bench() +
    `<div class="paper tray">${Object.entries(s.mats)
      .filter(([, n], i) => n || i < 4 || (s.cleared >= 2 && i < 7))
      .map(([m, n]) => `<span>${M[m]} <b>${n}</b></span>`)
      .join(
        "",
      )}${btn(icon("ShoppingBasket") + " Materials", () => market(), "small")}</div>` +
    row(
      ...["I · Village craft", "II · Cinderweave"].map((label, i) =>
        btn(
          label,
          () => {
            tier = i + 1;
            render();
          },
          tier === i + 1 ? "" : "soft",
        ),
      ),
    ) +
    (tier === 2
      ? note(
          s.cleared < 2
            ? "Clear Toll Bridge to unlock these patterns."
            : "Choose an existing piece while crafting to reforge it. The name, history and quality carry over.",
        )
      : note(
          "Select a recipe to preview quality, power and cost. Earn practice with each craft.",
        )) +
    '<div class="grid">' +
    R.map((r, rid) =>
      r.tier !== tier
        ? ""
        : btn(
            sprite(rid) +
              `<span><b>${r.name}</b><small>${materials(r.cost)}</small></span>` +
              icon(r.tier === 2 && s.cleared < 2 ? "Lock" : "ChevronRight", 17),
            () => craft(rid),
            "tile recipe",
          ),
    ).join("") +
    "</div>"
  );
}
const span = (lo, hi) => lo === hi ? String(lo) : lo + "–" + hi;
function forecast(rid, plan) {
  const r = R[rid];
  const lo = { rid, q: plan.min }, hi = { rid, q: plan.max };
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
    ${note("Normal " + (100-plan.crit-plan.fail) + "% · −4 to +6. Critical success adds 20. Critical failure subtracts 15. Careful work prevents critical failures.")}
    ${note("Each freed route and each order filled today adds 1 luck. Each point adds 2% to critical success and reduces failure by 1 percentage point.")}
    ${plan.floor > 1 ? note("Protected heirloom · Minimum Q" + plan.floor) : ""}
    </details>`;
}
function orderOdds(o, plan) {
  const chance = G.qualityOdds(plan, o.min);
  if (!chance) return note("This craft cannot reach " + o.buyer + "’s Q" + o.min + " minimum.");
  const payout = q => price(s, {rid:o.rid, q}, 140);
  const reward = span(payout(Math.max(o.min, plan.min)), payout(plan.max));
  return note("<strong>" + chance + "%</strong> chance to meet " + o.buyer + "’s Q" + o.min + " minimum · " + reward + " gold");
}
function forgeResult(it) {
  if (!it.roll) return "";
  const {outcome, delta, base, luck} = it.roll;
  const adjustment = (delta < 0 ? "−" : "+") + Math.abs(delta);
  const limit = it.q === base + delta ? "" : it.q > base + delta ? " · Heirloom protected" : " · Capped";
  return `<div class="odds"><strong class="${delta < 0 ? "red" : "learned"}">${outcome} ${adjustment}</strong> · Luck ${luck}
    <small>Base Q${base} → Q${it.q}${limit}</small></div>`;
}
function craft(rid, opts = {}, order = null, hero = null) {
  const r = R[rid],
    q = G.quote(s, rid, opts),
    from = opts.from && item(opts.from);
  const update = (change) => craft(rid, { ...opts, ...change }, order, hero);
  const candidates =
    rid > 7 && rid < 15
      ? s.items.filter((it) => it.rid === rid - 8 && !listed(it))
      : [];
  show(
    from ? "Reforge" : "Craft item",
    () =>
      forecast(rid, q) +
      row(
        tag("Tier " + r.tier),
        tag(r.skill + " " + rank(s.skills[r.skill])),
        tag("Made " + (s.mastery[rid] || 0)),
      ) +
      (candidates.length
        ? `<h4>Reforge an heirloom</h4>${candidates.map((it) => btn(title(it) + " · Q" + it.q + " · " + it.wins + (it.wins === 1 ? " win " : " wins ") + (opts.from === it.id ? "✓" : ""), () => update({ from: it === from ? undefined : it.id }), it === from ? "" : "soft")).join("")}${note(from ? "Replaces the original. Retain its history and quality, save a material and add 2 quality per victory (max 10)." : "Optional · Carry a previous piece into this recipe.")}`
        : "") +
      row(
        "<h4>Materials</h4>",
        btn("Buy supplies", () => market(() => update({})), "text"),
      ) +
      '<div class="tags">' +
      Object.entries(q.cost)
        .map(([k, n]) =>
          tag(
            `<b class="${n > s.mats[k] ? "red" : ""}">${M[k]} ${s.mats[k]}/${n}</b>`,
          ),
        )
        .join("") +
      "</div>" +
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
      (q.refund ? note("Specialty returns 1 " + M[q.refund]) : "") +
      (order !== null ? orderOdds(s.orders[order], q) : "") +
      (q.error ? note(q.error) : "") +
      btn(
        (from ? "Reforge" : "Craft") +
          " · " +
          q.work +
          " work" +
          (q.gold ? " + 8 gold" : ""),
        () => {
          const id = opts.from || s.nextId;
          action({ type: "craft", rid, ...opts }, () => detail(item(id), hero));
        },
        "wide",
        !!q.error,
      ),
  );
}
function tile(it, fn, extra = icon("ChevronRight", 17)) {
  const status = heroOf(it)?.name || (listed(it) ? "On shelf" : "");
  return btn(
    sprite(it.rid) +
      `<span><b>${title(it)}</b><small>${grade(it.q)} · Q${it.q} ${status ? " · " + status : ""}</small></span>` +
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
      forgeResult(it) +
      (active
        ? `<div class="stack">
    ${s.orders.map((o, i) => (!o.done && matches(it, o) ? btn("Sell to " + o.buyer + " " + coin(price(s, it, 140)), () => sell(it, i)) : "")).join("")}
    ${listed(it) ? btn("Take off shelf", () => action({ type: "shelf", id, rate: 0 }, () => detail(item(id)))) : s.heroes.map((h, i) => btn(owner === h ? "Unequip from " + h.name : (h.gear[slot] ? "Swap onto " : "Equip ") + h.name, () => action(owner === h ? { type: "unequip", hero: i, slot } : { type: "equip", hero: i, id }, () => go(3)), hero === i ? "" : "soft")).join("")}
    ${it.rid < 7 && !listed(it) ? btn(icon("Anvil") + " Reforge as " + R[it.rid + 8].name, () => craft(it.rid + 8, { from: id }), "soft") : ""}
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
        active
          ? btn(icon("Pencil", 15) + " Name item", () => rename(it), "text")
          : "",
      ) +
      note(it.runs + (it.runs === 1 ? " expedition · " : " expeditions · ") + it.wins + (it.wins === 1 ? " victory" : " victories")) +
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
        action({ type: "dismantle", id: it.id }),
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
        : "Select a piece to name, equip, reforge, list or dismantle it.",
    ) +
    (list.length
      ? '<div class="grid">' +
        list.map((it) => tile(it, () => detail(it))).join("") +
        "</div>"
      : `<div class="paper stack center">${icon(archived ? "History" : "Backpack", 36)}<h3>${archived ? "No stories yet" : "Your bag is empty"}</h3>${btn("Visit the forge", () => go(1))}</div>`)
  );
}
function skills() {
  const descriptions = [
    "Weapons",
    "Coats",
    "Charms",
    "Supplies",
    "+2% per rank on sales. Refresh one order at rank 2. Preview tomorrow’s premium order at rank 4.",
    "+8% per rank to the recovery chance of each material. Practice even on total loss.",
  ];
  show(
    "Shopkeeper skills",
    () =>
      bench() +
      note(
        "Each craft, filled order or dismantle adds one practice. Craft ranks grant +5 quality each.",
      ) +
      Object.entries(s.skills)
        .map(([skill, xp], i) => {
          const n = rank(xp);
          return `<div class="skill">${row("<h3>" + skill + "</h3>", tag("Rank " + n))}${meter(xp, G.ranks[n])}${note(descriptions[i])}
      ${i < 4 && n >= 2 ? note("Specialize before your first craft. Choose +5 quality on the first item or recover one staple on the first careful craft.") + row(...["quality", "refund"].map((choice) => btn(choice, () => action({ type: "specialty", skill, choice }, skills), choice === s.specialty[skill] ? "small" : "small soft", s.closed || s.used[skill]))) : ""}</div>`;
        })
        .join(""),
  );
}
function meter(xp, next) {
  return `<div class="meter"><progress value="${xp}" max="${next || xp}"></progress>${xp} ${next ? "/ " + next : "· Max"}</div>`;
}
function party() {
  return (
    section(
      "Adventurers",
      btn("Map " + icon("ArrowRight", 16), () => go(4), "small soft"),
    ) +
    `<div class="duo">${s.heroes
      .map(
        (h, i) => `<article class="paper stack">
      <div class="customer">${sprite(i, true)}<div><h3>${h.name}</h3><small>${i ? "Mothwing courier" : "Runaway knight"}</small></div>
      ${btn("Skills " + (level(h.xp) - h.points[0] - h.points[1] ? "✦" : ""), () => train(i), "small soft")}</div>
      ${note(i ? "“Nobody knows a shortcut like a moth chasing a lantern.”" : "“I left the king’s guard to protect people like you.”")}
      ${meter(h.xp, G.levels[level(h.xp)])}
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
      .join("")}
    ${s.cleared ? "" : `<article class="paper center stack">${sprite(1, true)}<h3>Neri</h3>${note("Meet the mothwing courier on Orchard Lane.")}${btn("First expedition", tutorial, "", s.closed)}</article>`}</div>` +
    (!s.closed
      ? btn("Plan expedition " + icon("ArrowRight"), () => go(4), "wide gap")
      : "")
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
        r.slot === slot && (id < 8 || s.cleared >= 2)
          ? btn(sprite(id) + r.name, () => craft(id, {}, null, i), "tile")
          : "",
      ).join(""),
  );
}
function train(hero) {
  const h = s.heroes[hero],
    n = level(h.xp),
    left = n - h.points[0] - h.points[1];
  function adjust(i, delta) {
    const points = [...h.points];
    points[i] += delta;
    action({ type: "train", hero, points }, () => train(hero));
  }
  show(
    h.name + " · Skills",
    () =>
      note(
        "2 XP per clear, 1 per setback. Allocate or refund points freely before dispatch.",
      ) +
      meter(h.xp, G.levels[n]) +
      tag(left + " unspent points") +
      G.branches[hero]
        .map(
          (b, i) =>
            row(
              "<h3>" + b.name + "</h3>",
              btn(
                "−",
                () => adjust(i, -1),
                "circle",
                !h.points[i] || s.closed,
                "Refund " + b.name,
              ),
              btn(
                "+",
                () => adjust(i, 1),
                "circle",
                !left || s.closed,
                "Train " + b.name,
              ),
            ) +
            b.perks
              .map(
                (p, j) =>
                  `<div class="event ${h.points[i] > j ? "learned" : ""}">${h.points[i] > j ? "✓" : j + 1} · ${p}</div>`,
              )
              .join(""),
        )
        .join(""),
  );
}

function rewards(trip) {
  const p = G.preview(s, trip);
  return (
    row(
      tag(p.power + " / " + p.target + " power"),
      tag(p.error ? "Unavailable" : p.chance + "% success"),
    ) +
    (p.effects.length
      ? '<div class="tags">' + p.effects.map(tag).join("") + "</div>"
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
function report() {
  localStorage.setItem("emberbell.seen", (name || "guest") + s.day);
  show(
    "Field report",
    () =>
      '<div class="view"></div>' +
      s.report.map((t) => `<div class="event">${esc(t)}</div>`).join("") +
      (s.cleared === 1 && s.day === 1
        ? note(
            "Tip · A blade and a bow give Asa and Neri enough power for Toll Bridge. Equip both before you close.",
          )
        : "") +
      btn("Visit party", () => go(3)) +
      btn("Back to shop", () => go(0), "soft"),
  );
}
function mapPage() {
  const gate = Math.min(4, s.cleared);
  if (!plans.length)
    plans = [{ route: gate, heroes: s.heroes.map((_, i) => i) }];
  return (
    section("The valley", tag(s.cleared + " / 5 free")) +
    '<div class="view landscape"></div><div class="routes">' +
    routes
      .map((r, i) =>
        btn(
          icon(i < s.cleared ? "CircleCheck" : i > gate ? "Lock" : "Flag", 16) +
            r.name,
          () =>
            show(
              r.name,
              () =>
                note("Target · " + r.target + " power") +
                note("Clear · " + materials(r.reward)) +
                note(r.first) +
                (i > gate
                  ? note("Clear " + routes[i - 1].name + " first.")
                  : s.closed
                    ? ""
                    : btn("Choose route", () => {
                        hide();
                        plans = [
                          { heroes: s.heroes.map((_, j) => j), route: i },
                        ];
                        render();
                      })),
            ),
          "soft small",
        ),
      )
      .join("") +
    "</div>" +
    (s.closed
      ? btn("View dispatch", dispatch, "wide")
      : !s.cleared
        ? btn("First expedition · Orchard Lane", tutorial, "wide")
        : row(
            ...["Travel together", "Split up"].map((k, i) =>
              btn(
                k,
                () => {
                  plans = i
                    ? [
                        { heroes: [0], route: Math.min(gate, 3) },
                        { heroes: [1], route: 0 },
                      ]
                    : [{ heroes: [0, 1], route: gate }];
                  render();
                },
                plans.length === i + 1 ? "" : "soft",
              ),
            ),
          ) +
          '<div class="duo gap">' +
          plans.map(planCard).join("") +
          "</div>" +
          btn(
            "Dispatch & close shop",
            () => closeDay(plans),
            "wide gap",
            plans.some((t) => G.preview(s, t).error),
          )) +
    (!s.closed
      ? row(
          btn("Change gear", () => go(3), "text"),
          btn("Rest without a trip", () => closeDay([]), "text"),
        )
      : "")
  );
}
function planCard(t, index) {
  const p = G.preview(s, t);
  function change(patch) {
    plans[index] = { ...t, ...patch };
    render();
  }
  return `<article class="paper stack">${row(...t.heroes.map((i) => sprite(i, true)), "<h3>" + t.heroes.map((i) => s.heroes[i].name).join(" & ") + "</h3>")}
    <h4>Choose route</h4><div class="tags">${routes.map((r, i) => (i <= s.cleared ? btn(r.name, () => change({ route: i, fallback: undefined }), i === t.route ? "small" : "small soft") : "")).join("")}</div>
    ${!t.route || t.heroes.some((i) => i === 1 && s.heroes[i].points[0] >= 2) ? choice("Preferred staple", ["iron", "ashwood", "linen", "herb"], t.pick || "iron", (pick) => change({ pick, fallback: undefined })) : ""}
    ${rewards(t)}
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
        .map((t) => "<h3>" + routes[t.route].name + "</h3>" + rewards(t))
        .join("") +
      tomorrowWork() +
      note("Closing ends all actions until 00:00 UTC · " + when(G.nextDawn(Date.now() + offset)) + ".") +
      btn(trips.length ? "Send party & close" : "Rest & close", () =>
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
        .map((t) => "<h3>" + routes[t.route].name + "</h3>" + rewards(t))
        .join("") +
      btn("Check for returns", load),
  );
}
function guide() {
  show(
    "Keeper’s handbook",
    () => `<div class="view"></div>
  <h3>The first royal seal</h3>
  ${note("The king has claimed every forge but Emberbell. Rescue Neri, break the toll and arm your party to defeat the Bell Tower Warden. The first two tiers end at the coast.")}
  <h4>One day at a time</h4>
  ${note("Start with the free Orchard Lane rescue. Spend work points on wares. Fill orders for 140% of value, put extras on the shelf or equip them. Send your party from the Map to close the shop.")}
  ${note("Dawn is 00:00 UTC · next at " + when(G.nextDawn(Date.now() + offset)) + ". Your shop waits if you miss a day. Closing is the only way to advance.")}
  <h4>Work & upgrades</h4>
  ${note("Each day starts with 4 work plus up to 2 unused points from the last day. Missing days never stacks extra work. After Toll Bridge, visit the Forge to buy an improved workbench for 150 gold. It adds 1 work immediately and raises your daily allowance to 5 permanently.")}
  <h4>Quality & skills</h4>
  ${note("Crafting starts at Q40. Add 5 per skill rank and 5 per previous make up to 15. Careful work and refinement add 10 each. Fine (60), Exceptional (80) and Masterwork (95) add 1, 2 and 3 power. Supplies instead gain strength.")}
  <h4>Luck at the forge</h4>
  ${note("Every craft rolls once. Normal rolls change quality by −4 to +6. A critical success adds 20 and a critical failure subtracts 15. You always keep the item. Careful work prevents critical failures. Reforging protects the old quality plus the victory bonus, up to Q100.")}
  ${note("Gain 1 luck per freed route and 1 per order filled today. Each point raises critical success by 2 percentage points from 6%. Each luck point and craft rank reduces critical failure by 1 point from 6%, down to 1%. Tap the quality range to see your odds.")}
  <h4>Gear with a past</h4>
  ${note("Name gear in Inventory. After Toll Bridge, reforge a piece at a discount with +2 quality per victory up to +10. Dismantling destroys it. Each component returns with a chance of 15% plus 75% of quality rounded down, plus 8% per skill rank, capped at 100%.")}
  <h4>Teamwork</h4>
  ${note("Combine Guard with the Copper Bell for Ward. Pair Spark with a Coalheart Saber for ignition. Each hero has two base power. Your Map includes every active effect. Heroes return safely even on a setback.")}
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
