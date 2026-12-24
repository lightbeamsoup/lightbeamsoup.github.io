import { fighterWork, output } from "./colonies.js?v=4";
import {
  bombCost,
  bombTurns,
  bombShieldHours,
  bombForecast,
  bombEligibility,
  defenses,
  equipment,
} from "./defenses.js?v=4";
import { ships } from "./game.js?v=4";
import { button, img, money } from "./ui.js";
import { icon } from "./icons.js";

function duration(minutes) {
  const h = Math.floor(minutes / 60),
    m = minutes % 60;
  return [h ? h + "h" : "", m ? m + "m" : ""].filter(Boolean).join(" ");
}
export function industrialStatus(c, now) {
  const shield = c.bombShield > now;
  if (!shield && !c.disruption) return "";
  return `<div class="recovery">
    ${c.disruption ? `<b>Production at half speed</b><small>${c.disruption} cycles left · up to ${duration(c.disruption * 20)}. Ferry settlers to rebuild the workforce.</small>` : ""}
    ${shield ? `<small>Bombardment shield · ${duration(Math.ceil((c.bombShield - now) / 60000))} remaining</small>` : ""}
  </div>`;
}

export function factoryPanel(c, here) {
  const d = defenses(c),
    max = equipment.fighters.slots + c.citadel;
  const { work } = output(c);
  const active = c.assembling;
  const status = !c.factories
    ? "Build a factory under Development to start a fighter line."
    : d.fighters >= max
      ? "Garrison full. All output goes to the treasury."
      : active
        ? `${work} cr per cycle go to assembly. Completed fighters deploy automatically.`
        : "Divert about 25% of income to build and deploy fighters, even offline.";
  return `<section class="factory">
   <div class="row agent">${img("foundry")}<div><b>Fighter production</b>
    <small>Garrison ${d.fighters} / ${max} · ${!c.factories ? "No factory" : active ? (work ? "Running" : "Standby") : "Paused"}</small></div></div>
   ${c.factories ? `<progress aria-label="Fighter assembly" max="${fighterWork}" value="${c.work ?? 0}"></progress><small>Next fighter · ${c.work ?? 0} / ${money(fighterWork)}</small>` : ""}
   <p>${status}</p>
   ${c.factories && here ? button(active ? "pauseLine" : "startLine", active ? "Pause production" : "Start fighter production", "wide secondary") : ""}
  </section>`;
}

function impact(q) {
  if (q.blocked) return "Defenses will intercept this bomb. You still pay the full cost.";
  return `${q.displaced} settlers displaced · half production for ${q.cycles} cycles (up to ${duration(q.cycles * 20)})`;
}
export function bombPanel(c, state, here) {
  const p = state.player,
    q = bombForecast(c, ships[p.ship]);
  const reason = !here
    ? "Travel here to attack."
    : bombEligibility(c, state.serverTime) ||
      (defenses(c).protectedUntil > state.serverTime
        ? "Raid shield active."
        : p.credits < bombCost
          ? "Insufficient credits."
          : state.turns < bombTurns
            ? "Not enough turns."
            : p.hull <= q.damage
              ? "Repair your ship first."
              : "");
  return `<h3>Orbital bombardment</h3>
   <div class="row agent">${img("payload")}<div><b>Industrial bomb · ${money(bombCost)}</b>
     <small>${bombTurns} turns · ${q.damage} hull damage · ${q.power} power</small></div></div>
   ${reason ? "" : `<p class="${q.blocked ? "danger" : "muted"}">${impact(q)}</p>`}
   ${button("reviewBomb", reason || "Review bombardment", "secondary wide bomb-review", !!reason)}`;
}

export function confirmBomb(state, id, q) {
  const c = state.planets[id],
    p = state.player;
  return `<div class="duel">${img("payload")}${icon("arrow-right")}${img("foundry")}</div>
    <p>Bombard <b>${c.name}</b>, founded by ${c.owner}? They’ll see your callsign.</p>
    <p class="danger">${impact(q)}</p>
    <div class="row basic">Credits<b>${money(p.credits)} → ${money(p.credits - q.cost)}</b></div>
    <div class="row basic">Turns<b>${state.turns} → ${state.turns - bombTurns}</b></div>
    <div class="row basic">Hull<b>${p.hull} → ${p.hull - q.damage}</b></div>
    <p>No loot. +1 infamy and +${money(q.bounty)} bounty. ${q.mineUsed ? "One mine will detonate." : ""} A ${bombShieldHours}-hour bombardment shield protects this colony after launch.</p>
    ${button("launch", "Buy &amp; launch · " + money(q.cost), "primary wide")}
    ${button("defense", "Cancel", "secondary wide")}`;
}
export function attackReport(r) {
  if (r.bomb) return r.attacker + " · " + (r.blocked ? "Bomb intercepted" : impact(r));
  return r.loot ? r.attacker + " took " + money(r.loot) : "Repelled " + r.attacker;
}
