import {
  conquestBounty,
  conquestQuote,
  conquestReason,
  conquestTurns,
  garrison,
  siegeBounty,
  siegeTurns,
} from "./conquest.js?v=15";
import { ships } from "./game.js?v=15";
import { planetSector } from "./planets.js?v=7";
import { button, go, img, money } from "./ui.js";
import { icon } from "./icons.js";

const stamp = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export function siegeStatus(c, now) {
  const s = c.siege;
  if (!s || s.expires <= now) return "";
  return `<div class="recovery"><b>Under siege · ${s.attacker}</b>
    <small>Claim window · ${stamp.format(s.opens)} to ${stamp.format(s.expires)} UTC</small>
    <small>Fighter assembly is paused. The owner or an ally can deploy one fighter or mine to end the siege and shield the planet for 24 hours.</small>
  </div>`;
}

export function conquestPanel(c, state, here) {
  const p = state.player;
  const q = conquestQuote(c);
  const capture = !!c.siege;
  const reason = here
    ? conquestReason(p, c, state.name, capture ? "conquer" : "breach", state.serverTime, state.turns)
    : "Travel here to attack.";
  const cost = capture
    ? `Garrison ${garrison} fighters · ${conquestTurns} turns · +${money(conquestBounty)} bounty`
    : `Lose ${q.loss} fighters and ${q.damage} hull · ${siegeTurns} turns · +${money(siegeBounty)} bounty`;
  return `<section class="factory">
    <div class="row agent">${img("citadel")}<div><b>${capture ? "Claim the planet" : "Breach defenses"}</b>
      <small>${cost}</small></div></div>
    <p>${p.fighters ?? 0} fighters aboard · ${p.hull} hull</p>
    ${
      capture
        ? `<small>Conquest transfers all buildings${q.gate ? " and the wormhole endpoint" : ""} and grants 48 hours of protection.</small>`
        : `<small>Destroy the garrison and mines to start a siege. Only you can return 24–48 hours later to claim the planet with ${garrison} more fighters and ${conquestTurns} turns.</small>`
    }
    ${!capture && q.gate ? "<small>Capture includes the citadel and its wormhole endpoint.</small>" : ""}
    ${reason ? `<p class="danger">${reason}</p>` : ""}
    ${button(capture ? "reviewConquer" : "reviewBreach", capture ? "Review conquest" : "Review breach", "secondary wide", !!reason)}
  </section>`;
}

export function confirmConquest(state, id, q) {
  const c = state.planets[id];
  const p = state.player;
  const breach = q.operation === "breach";
  const cost = breach ? q.loss : garrison;
  const turns = breach ? siegeTurns : conquestTurns;
  const bounty = breach ? siegeBounty : conquestBounty;
  const effect = breach
    ? `Destroy ${q.fighters} fighters and ${q.mines} mines. ${q.owner} keeps control. Return 24–48 hours later with ${garrison} fighters and ${conquestTurns} turns for a separate conquest. One fighter or mine deployed by the owner or an ally ends the siege.`
    : `You take control of the colony and its buildings${q.gate ? ", including departure rights at its wormhole" : ""}. Your ${garrison} fighters stay to defend it. A shield protects the planet for 48 hours.`;
  return `<div class="duel">${img(ships[p.ship].asset)}${icon("arrow-right")}${img("citadel")}</div>
    <p>${breach ? "Breach the defenses of" : "Conquer"} <b>${c.name}</b>, owned by ${q.owner}?</p>
    <div class="row basic">Fighters aboard<b>${p.fighters} → ${p.fighters - cost}</b></div>
    ${breach ? `<div class="row basic">Hull<b>${p.hull} → ${p.hull - q.damage}</b></div>` : ""}
    <div class="row basic">Turns<b>${state.turns} → ${state.turns - turns}</b></div>
    <p>${effect}</p>
    <p class="danger">+1 infamy and +${money(bounty)} bounty. ${q.owner} will see your callsign.</p>
    ${button("launch", (breach ? "Start siege" : "Conquer planet") + " · " + turns + " turns", "primary wide")}
    ${button("defense", "Cancel", "secondary wide")}`;
}

export function siegeAlerts(state) {
  if (!state.sieges?.length) return "";
  return (
    "<h3>Active sieges</h3>" +
    state.sieges
      .map(({ key, name, owner, attacker, opens, expires }) => {
        const sector = planetSector(key);
        const defend = owner === state.name;
        const status =
          state.serverTime < opens
            ? "Conquest opens " + stamp.format(opens)
            : "Conquest open until " + stamp.format(expires);
        const action = defend
          ? "Deploy a fighter or mine to stop " + attacker + "."
          : "Bring " + garrison + " fighters to claim the planet.";
        const label = `<span>${name} · #${sector}<small>${status} UTC</small><small>${action}</small></span>${icon("chevron-right", 15)}`;
        return sector === state.player.sector
          ? button("world-" + key, label, "row colony-row")
          : go(sector, label, "row colony-row");
      })
      .join("")
  );
}
