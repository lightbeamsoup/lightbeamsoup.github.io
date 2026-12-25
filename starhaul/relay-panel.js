import { planetIcon } from "./creation.js";
import { planetKeys } from "./planets.js?v=7";
import { icon } from "./icons.js";
import { button, go, img, money } from "./ui.js";
import { goods, sectors } from "./game.js?v=10";
import { observationLabel, sourceLabel } from "./intel.js?v=10";
import { siteLimits } from "./outposts.js?v=10";

function canSwitch(state) {
  const { active, sites, limit } = state.coverage;
  const here = state.player.sector;
  return sites[here] && !active.includes(here) && active.length === limit;
}

export function relayLink(state) {
  if (!state.coverage) return "";
  const { active, sites, limit } = state.coverage;
  const counts = Object.values(sites);
  const label = canSwitch(state) ? "Assign live coverage here" : "Live sectors";
  return button(
    "coverage",
    `${icon("radio", 20)}
    <span><b>${label} · ${active.length} / ${limit}</b>
    <small>Mines ${counts.filter((s) => s.mine).length} / ${siteLimits.mine} · Trading posts ${counts.filter((s) => s.post).length} / ${siteLimits.post}</small></span>
    ${icon("chevron-right", 17)}`,
    "relay-link wide",
  );
}

export function coveragePanel(state) {
  const { active, sites, limit } = state.coverage;
  const here = state.player.sector;
  const waiting = Object.keys(sites)
    .map(Number)
    .filter((id) => !active.includes(id));
  function row(id) {
    const report = state.intel[id],
      site = sites[id];
    const live = active.includes(id);
    const contacts = [report?.enemy, ...(report?.pilots || [])].filter(Boolean);
    const status = id === here ? "Your sector" : live ? "Live" : observationLabel(report, state.serverTime);
    const source = sourceLabel(site);
    const colony = planetKeys(state.planets, id).find((key) => state.planets[key].owner === state.name);
    const badge = site.colony
      ? planetIcon(state.planets[colony]?.worldClass)
      : site.mine
        ? "rig-badge"
        : "post-badge";
    const detail = `${img(badge)}
      <span><b>${sectors[id].name} #${id}</b><small>${source}</small>
      ${contacts.length ? `<small class="relay-contacts">${contacts.join(" · ")}</small>` : ""}</span>
      <small class="${live ? "connected" : ""}">${status}</small>${icon("chevron-right", 14)}`;
    return `<div class="relay-row">${go(id, detail, "wide")}
      ${live && canSwitch(state) && !state.hostile ? button("replace-" + id, "Replace", "secondary") : ""}</div>`;
  }
  const swap = canSwitch(state)
    ? state.hostile
      ? button("combat", "Clear the raider to switch coverage", "secondary wide")
      : `<p class="swap-hint">To cover <b>${sectors[here].name}</b>, choose a live sector to replace. You can review the change first.</p>`
    : "";
  return `<div class="relay-banner">${icon("radio", 22)}<b>${active.length} / ${limit} sectors connected</b></div>
    <p>Each sector with your planets, mines or trading posts uses one slot. Reports update every 15 seconds while you play. Only you receive these feeds.</p>
    ${swap}
    ${active.length ? active.map(row).join("") : '<p class="muted">Found a planet, build an asteroid mine or open a trading post beyond sector 7 to start receiving reports.</p>'}
    ${waiting.length ? `<h3>Outside coverage · ${waiting.length}</h3><p>Visit one of these sectors to move a feed there. You can still get dated reports from visits, scans and probes.</p>${waiting.map(row).join("")}` : ""}
    ${button("colonies", "View planets & outposts", "link wide")}`;
}

export function reviewSwitch(state, previous) {
  const next = state.player.sector;
  if (!canSwitch(state) || !state.coverage.active.includes(previous))
    return button("coverage", "Check live sectors", "secondary wide");
  return `<div class="relay-banner">${icon("radio", 20)}${sectors[previous].name} → ${sectors[next].name}</div>
    <p>${sectors[previous].name} #${previous} will keep a dated report. To restore live coverage, fly back there. All colonies and outposts continue operating.</p>
    <p>${sectors[next].name} #${next} will stay live when you leave. Switching costs no turns or credits.</p>
    ${button("connect", "Switch to " + sectors[next].name, "primary wide")}
    ${button("coverage", "Keep current coverage", "secondary wide")}`;
}

export function remoteStatus(state, id) {
  const report = state.intel[id];
  if (report?.method !== "relay") return "";
  const job = report.job;
  if (!job) return "";
  const belt = state.mines[id];
  return `<section class="routes"><h3>${icon("radio", 16)}Freight · ${job.name}</h3>
    <p>${job.wait ? "Returns in " + job.wait + "s" : job.qty + " × " + goods[job.good] + " · " + money(job.pay)}</p>
    ${belt === undefined ? "" : `<p class="muted">Public belt · ${belt ? "Recharging for " + belt + "s" : "Ready to mine"}</p>`}</section>`;
}
