import icons from "./icons.js";
import {
  start,
  advance,
  status,
  perform,
  actions,
  people,
  jobs,
} from "./simulation.js";
import { vault } from "./vault.js";
const $ = (q) => document.querySelector(q);
const icon = (name, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const money = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
const fmt = (n) => n.toLocaleString("en-US");
const nav = [
  "Overview",
  "Vineyard",
  "Cellar",
  "Tasting room",
  "Staff",
  "Finances",
];
const symbols = [
  "house",
  "sprout",
  "barrel",
  "wine",
  "users",
  "chart-no-axes-combined",
];
const seasons = ["Spring", "Summer", "Autumn", "Winter"];
const key = "cab-franc-guest-1";
let s = JSON.parse(localStorage.getItem(key) || "null") || start(),
  page = "Overview",
  timer;
const dialog = $("dialog");
function message(t) {
  clearTimeout(timer);
  $("[role=status]").textContent = t;
  timer = setTimeout(() => ($("[role=status]").textContent = ""), 3200);
}
function modal(name, content) {
  dialog.innerHTML = `<div class="row"><h2>${name}</h2><button data-close aria-label="Close">${icon("x")}</button></div>${content}`;
  dialog.showModal();
}
function saveIcon() {
  $(".tools button:last-child").innerHTML =
    icon(
      vault.error
        ? "cloud-off"
        : vault.open && !vault.busy
          ? "cloud-check"
          : "cloud",
      23,
    ) +
    "<span>" +
    (vault.error
      ? "Retry"
      : vault.busy
        ? "Saving…"
        : vault.open
          ? "Saved"
          : "Sign in") +
    "</span>";
}
const account = vault.init({
  modal,
  message,
  saveIcon,
  load(state) {
    s = state;
    dialog.close();
    page = "Overview";
    render();
  },
  state: () => s,
  guest: key,
});
function persist() {
  if (vault.open) account.save();
  else localStorage.setItem(key, JSON.stringify(s));
  render();
}
const go = (target, text, cls = "") =>
  `<button class="${cls}" data-go="${target}">${text}</button>`;
const row = (title, sub, value = "", ic = "", color = "") =>
  `<div class="item">${ic ? `<span class="badge ${color}">${icon(ic, 22)}</span>` : ""}<div class="grow"><b>${title}</b><small>${sub}</small></div>${value}</div>`;
const card = (title, inside, extra = "") =>
  `<section><div class="row heading"><h2>${title}</h2>${extra}</div>${inside}</section>`;
const metric = (i, name, value, target, c = "") =>
  go(
    target,
    `<span class="badge ${c}">${icon(i, 24)}</span><div><small>${name}</small><strong>${value}</strong></div>`,
    "metric",
  );
const bar = (n) => `<div class="track"><div style="width:${n}%"></div></div>`;
function render() {
  const {
    year,
    w,
    season,
    weather,
    rain,
    heat,
    temp,
    units,
    cost,
    stage,
    crew,
    capacity,
    fruit,
    payroll,
    demand,
  } = status(s);
  const ended = s.turn >= 104,
    net = ended
      ? 0
      : units * s.price + (s.trade || 0) - cost - (s.pending || 0);
  const active = s.staff.filter((j) => j >= 0).length;
  $("nav").innerHTML = nav
    .map((n, i) => go(n, icon(symbols[i], 18) + n, page === n ? "active" : ""))
    .join("");
  $(".tools button").innerHTML = icon("circle-help", 22);
  saveIcon();
  const marker = (target, ic, label, cls) =>
    go(target, icon(ic, 17) + label, "marker " + cls);
  const last = s.log[0];
  const hero = `<div class="hero season${season}"><div class="wrap scene">
 <div class="time">${icon("calendar-days")} Year ${year} <i></i> Week ${w}<span class="season">${icon("leaf", 16)} ${seasons[season]}</span></div>
 <div class="weather">${icon(rain ? "cloud-rain" : heat ? "thermometer-sun" : weather === "Cloudy" ? "cloud" : "sun", 23)} ${temp}°C · ${weather}</div>
 ${marker("Vineyard", "sprout", "Vineyard", "vine")}${marker("Cellar", "barrel", "Cellar", "cellar")}${marker("Tasting room", "wine", "Tasting room", "room")}
 <div class="estate"><div>${icon("map-pin", 16)} Chinon, Loire Valley</div><h1>Domaine Bellevue</h1></div>
 <button class="advance" data-next>${ended ? "View results" : "Advance week"} ${icon("chevrons-right", 23)}</button></div></div>`;
  const metrics = `<div class="metrics">
 ${metric("wallet", "Cash balance", money(s.cash), "Finances", "gold")}
 ${metric("sprout", "Vine health", s.vines + "%", "Vineyard")}
 ${metric("wine", "Bottles", fmt(s.stock), "Cellar", "purple")}
 ${metric("users", "Staff", active + " hired", "Staff", "blue")}
 ${metric("star", "Reputation", s.rep + "<em> / 100</em>", "Tasting room", "gold")}</div>`;
  const all = ended ? [] : actions(s);
  function choices(list) {
    if (ended) return "<p>Season complete.</p>";
    return (
      list
        .map((a) =>
          row(
            a.name,
            a.detail,
            a.block === "Assign staff"
              ? go("Staff", "Assign staff", "outline")
              : `<button class="outline" data-action="${a.id}" ${a.block ? "disabled" : ""}>${a.block || (a.cost ? money(a.cost) + " " + icon("plus", 16) : "Sell")}</button>`,
            a.icon,
            ["", "purple", "gold"][a.job],
          ),
        )
        .join("") || "<p>No more tasks here this week.</p>"
    );
  }
  const batch = s.batch
    ? s.batch.left
      ? "Fermenting • " + s.batch.left + " work weeks left"
      : "Ready to bottle"
    : "No active batch";
  const vineyard = card(
    "Cabernet Franc",
    `
 <div class="variety"><img src="grapes.svg" alt=""><div><b>${stage}</b><small>${s.acres} acres · ${s.planted === year ? "1 establishing" : "Mature vines"}</small></div></div>
 <div class="row"><b>Vine health</b><b>${s.vines}%</b></div>${bar(s.vines)}
 <div class="row"><small>Harvest window</small><b>Weeks 27–33</b></div>
 <div class="row"><small>Estimated yield</small><b>${s.picked ? "Picked" : fmt(fruit) + " bottles"}</b></div>
 ${go("Vineyard", "Manage vineyard " + icon("arrow-right", 17), "link")}`,
    '<span class="pill">North block</span>',
  );
  const ledger = ended
    ? card(
        "Estate results",
        row("Closing balance", "After two years", money(s.cash)) +
          row("Net change", "Since opening", money(s.cash - 25000)),
      )
    : card(
        "Weekly forecast",
        row(
          "Tasting room",
          units + " bottles × " + money(s.price),
          money(units * s.price),
        ) +
          (s.trade
            ? row("Wholesale", "Already received", money(s.trade))
            : "") +
          row("Payroll", active + " employees", "−" + money(payroll)) +
          row(
            "Overhead",
            "Property, tasting room and cellar",
            "−" + money(cost - payroll),
          ) +
          row("Decisions", "Already paid", "−" + money(s.pending || 0)) +
          row(
            "Net change",
            "Projected cash " + money(s.cash + units * s.price - cost),
            "<b>" + money(net) + "</b>",
          ),
      );
  const tasting = card(
    "Tasting room",
    `<p>Off-site in Chinon. ${demand} potential buyers this week. Your team can serve ${Math.floor(52 * crew[1])}.</p>
 ${row("Bottle price", "Higher prices reduce demand.", `<div class="step"><button data-price="-2" ${s.price <= 12 ? "disabled" : ""}>−</button>${money(s.price)}<button data-price="2" ${s.price >= 48 ? "disabled" : ""}>+</button></div>`)}
 ${row("Projected sales", units + " bottles • " + s.quality + "/100 quality", money(units * s.price), "wine", "purple")}${choices(all.filter((a) => a.job === 1))}`,
  );
  const cellar = card(
    s.private ? "Private cellar" : "Shared cellar",
    `<p>${fmt(capacity)} bottles per harvest • ${s.private ? "€0.75" : "€2.50"} per bottle to crush. Bottling costs €0.45 extra. Any excess fruit is lost.</p>
 ${row(batch, s.batch ? s.batch.size + " bottles • " + s.batch.quality + "/100 quality" : "Fermentation takes six weeks. Each cellar hand speeds it up.", "", "barrel", "gold")}
 ${choices(all.filter((a) => a.job === 2))}`,
  );
  const staff = (hired) =>
    people
      .map(([name, pay], i) => {
        const j = s.staff[i],
          lock = s.committed?.includes(i);
        if (j >= 0 !== hired) return "";
        return `<div class="person">${row(name, money(s.wages[i]) + "/week", hired ? `<button data-fire="${i}" ${lock ? "disabled" : ""}>${lock ? "On duty" : "Dismiss"}</button>` : `<button class="outline" data-hire="${i}">Hire ${icon("plus", 16)}</button>`, "users", "blue")}
   ${hired ? `<div class="row"><select ${lock ? "disabled" : ""} aria-label="${name} assignment" data-job="${i}">${jobs.map((job, k) => `<option value="${k}" ${j === k ? "selected" : ""}>${job}</option>`).join("")}</select><select aria-label="${name} salary" data-wage="${i}">${[pay, pay + 50, pay + 100].map((v) => `<option value="${v}" ${v === s.wages[i] ? "selected" : ""}>${money(v)}/week</option>`).join("")}</select></div>` : ""}</div>`;
      })
      .join("") || "<p>No staff here.</p>";
  const tasks = all.filter(
    (a) =>
      !["build", "tend"].includes(a.id) ||
      (a.id === "tend" && (!all.some((b) => b.id === "prune") || heat || rain)),
  );
  const cols = {
    Overview: () =>
      ended
        ? card(
            "Two years at Bellevue",
            s.years
              .map((y, i) =>
                row(
                  "Year " + (i + 1),
                  fmt(y.sold) + " sold · " + fmt(y.produced) + " bottled",
                  money(y.cash) + " cash",
                ),
              )
              .join("") +
              '<p><button class="solid" data-reset>Start over</button></p>',
          ) + ledger
        : card(
            "This week",
            `${s.batch ? row(batch, s.batch.size + " bottles in the cellar", go("Cellar", "View", "outline"), "barrel", "gold") : ""}${choices(tasks)}${s.done.length ? "<p>Completed this week · " + s.done.map((id) => ({ prune: "pruning", tend: "vine care", event: "tasting", plant: "planting", pick: "harvest", build: "private cellar", bottle: "bottling", soil: "soil care", trade: "bistro order" })[id]).join(", ") + "</p>" : ""}`,
            go(
              "Finances",
              "Forecast " + money(net) + " " + icon("chevron-right", 16),
              "pill",
            ),
          ) + vineyard,
    Vineyard: () =>
      card(
        "Vineyard tasks",
        `<p>Each week needs one vineyard worker to maintain health. Rain and heat cost 4 health without treatment. New vines bear fruit next spring.</p>` +
          choices(all.filter((a) => a.job === 0)),
      ) + vineyard,
    Cellar: () =>
      cellar +
      card(
        "Vintage records",
        s.harvests
          .map((h) =>
            row(
              "Year " + h.year,
              h.quality + "/100 quality",
              fmt(h.size) + " bottles",
              "grape",
              "purple",
            ),
          )
          .join("") ||
          "<p>Harvest in weeks 27–33. Your first vintage will appear here.</p>",
      ),
    "Tasting room": () => tasting + ledger,
    Staff: () =>
      card(
        "Estate team",
        "<p>Assignments repeat weekly. Workers who complete a task stay on duty until next week. Raises improve field care and service capacity. New hires start in the vineyard.</p>" +
          staff(true),
        "<b>" + money(payroll) + "/week</b>",
      ) + card("Available to hire", staff(false)),
    Finances: () =>
      card(
        "Cash flow",
        row("Total sales", fmt(s.sold) + " bottles sold", money(s.sales)) +
          row("Total expenses", "Since opening", money(s.spent)) +
          '<h3>Weekly history</h3><div class="history">' +
          (s.log
            .map((l) =>
              row(
                "Year " + l.year + " · Week " + l.w,
                l.units + " sold • " + money(l.income) + " revenue " + l.note,
                money(l.net),
              ),
            )
            .join("") || "<p>Advance a week for your first report.</p>") +
          "</div>",
      ) + ledger,
  };
  $("main").innerHTML =
    hero +
    `<div class="wrap">${metrics}${last ? `<div class="report">Last week · ${last.units} bottles sold · ${money(last.net)} net. ${last.note} ${s.cash < 0 ? "Overdrawn! Cut costs to recover." : ""}</div>` : ""}<div class="grid">${cols[page]()}</div></div>`;
}
function results() {
  modal(
    s.turn === 52 ? "First year complete" : "Two years at Bellevue",
    s.years
      .map((y, i) =>
        row(
          "Year " + (i + 1),
          fmt(y.sold) + " sold · " + fmt(y.produced) + " bottled",
          money(y.cash) + " cash",
        ),
      )
      .join("") +
      `<p>${s.harvests.length} harvests · ${s.rep}/100 reputation · ${money(s.cash - 25000)} net cash change</p>` +
      (s.turn === 52
        ? '<p>Your vines are ready for a second season. Harvest again in weeks 27–33.</p><button class="solid" data-close>Begin year two</button>'
        : '<button class="solid" data-reset>Start over</button>'),
  );
}
function next() {
  if (s.turn === 104) return results();
  advance(s);
  page = "Overview";
  persist();
  window.scrollTo(0, 0);
  if (s.turn % 52 === 0) results();
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const d = btn.dataset;
  if ("close" in d) return dialog.close();
  if (d.go === "Guide")
    return modal(
      "Your first two years",
      `<p>Grow cash and reputation through two Cabernet Franc harvests. Time moves only when you advance. Decisions are optional and paid immediately.</p>
 <h3>Spring & summer</h3><p>Keep someone in the vineyard and someone selling your opening stock downtown. Check weather each week. Every sixth week a bistro buys in bulk if you have enough stock. Plant by week 10 for next year.</p>
 <h3>Autumn</h3><p>Pick once in weeks 27–33. Quality peaks around week 31, but rain hurts. Check cellar capacity first. Assign a cellar hand to bottle when fermentation finishes.</p>
 <h3>Winter</h3><p>Restore the soil and balance payroll against sales. Overdrafts limit purchases. Compare both years after week 104.</p><button data-close class="solid">Got it</button>`,
    );
  if (d.go === "Save") return account.show();
  if (d.go) {
    page = d.go;
    render();
    $("nav .active").scrollIntoView({ block: "nearest", inline: "nearest" });
    if (innerWidth < 760) $(".metrics").scrollIntoView();
    return;
  }
  if ("reset" in d)
    return modal(
      "Replace this estate?",
      '<p>Your current progress will be replaced with a fresh game.</p><button class="solid" data-confirm>Replace save</button>',
    );
  if ("confirm" in d) {
    dialog.close();
    s = start();
    page = "Overview";
    return persist();
  }
  if ("next" in d) {
    if (status(s).w === 33 && !s.picked && s.turn < 104)
      return modal(
        "Last chance to harvest",
        '<p>Advancing now will lose this crop.</p><button data-close class="outline">Go back</button> <button data-skip class="solid">Lose crop</button>',
      );
    return next();
  }
  if ("skip" in d) {
    dialog.close();
    return next();
  }
  if (s.turn === 104) return results();
  if (d.action) {
    const a = actions(s).find((a) => a.id === d.action);
    if ((a.cost >= 1000 || a.id === "trade") && !("sure" in d))
      return modal(
        a.name,
        `<p>${a.detail}. ${a.cost ? "Pay " + money(a.cost) + " now?" : "Accept order?"}</p><button class="solid" data-action="${a.id}" data-sure>Confirm ${a.cost ? money(a.cost) : "sale"}</button>`,
      );
    dialog.close();
    if (perform(s, d.action))
      message(
        a.cost
          ? a.name + " · " + money(a.cost) + " paid"
          : "Order filled · " + money(s.trade),
      );
  } else if (d.price) s.price += Number(d.price);
  else if (d.hire) s.staff[d.hire] = 0;
  else if (d.fire) s.staff[d.fire] = -1;
  else return;
  persist();
});
document.addEventListener("change", ({ target: t }) => {
  if (s.turn < 104) {
    if (t.dataset.job) s.staff[t.dataset.job] = +t.value;
    else if (t.dataset.wage) s.wages[t.dataset.wage] = +t.value;
    else return;
    persist();
  } else render();
});
render();
if (location.hash === "#drive" || localStorage.cabLocked) account.show();
