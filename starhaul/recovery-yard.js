import { fitBay } from "./escorts.js?v=10";

export function reclaimCost(ship) {
  // Earned flagships have no purchase price. Only the starter is replaced free.
  if (ship.rank && ship.cost === 0) return 12000;
  return Math.min(20000, Math.ceil((ship.cost * 15) / 100));
}

export function shipLoss(p, ships) {
  const lost = p.ship;
  if (!Number.isInteger(lost) || !ships[lost]) throw Error("Unknown ship.");
  const ship = ships[lost];
  const cargo = p.cargo.reduce((sum, qty) => sum + qty, 0);
  const passengers = p.passengers ?? 0;
  p.hangar = [0, ...(p.hangar ?? []).filter((i) => i !== 0 && i !== lost)];
  p.wrecks ??= [];
  if (lost !== 0 && !p.wrecks.includes(lost)) p.wrecks.push(lost);
  p.ship = 0;
  fitBay(p, p.ship);
  p.sector = 1;
  p.hull = 100;
  p.evaded = false;
  p.cargo.fill(0);
  delete p.cargoCosts;
  p.passengers = 0;

  let message = ship.name + " destroyed. Rescued at Haven in a free " + ships[0].name + ".";
  if (cargo) message += " Lost " + cargo + " cargo unit" + (cargo === 1 ? "." : "s.");
  if (passengers) message += " All colonists reached safety.";
  if (lost !== 0)
    message +=
      " Reclaim " + ship.name + " at a shipyard for " + reclaimCost(ship).toLocaleString("en-US") + " cr.";
  return message;
}

export function reclaimShip(p, index, ships) {
  // The server's wreck list proves prior ownership even if rank has changed.
  // Restoring to the hangar leaves cargo and berth checks to normal boarding.
  if (
    !Number.isInteger(index) ||
    index <= 0 ||
    !ships[index] ||
    !Array.isArray(p.wrecks) ||
    !p.wrecks.includes(index) ||
    p.hangar?.includes(index) ||
    p.ship === index
  )
    throw Error("Choose an impounded ship.");
  const ship = ships[index];
  const cost = reclaimCost(ship);
  if (p.credits < cost) throw Error("Not enough credits to reclaim this ship.");
  p.credits -= cost;
  p.wrecks = p.wrecks.filter((i) => i !== index);
  p.hangar ??= [0];
  p.hangar.push(index);
  return "Reclaimed " + ship.name + " for " + cost.toLocaleString("en-US") + " cr. Ready in your hangar.";
}
