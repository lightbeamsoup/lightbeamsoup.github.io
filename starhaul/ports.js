// game.js owns the sector graph and ship costs. Inject those rules at startup
// so the client and Worker use the same table without circular imports.
let ports, jumpFuel, fullTank;
export function configurePorts(sectors, fuelCost, resupplyCost) {
  jumpFuel = fuelCost;
  fullTank = resupplyCost;
  ports = sectors.map((s) => {
    if (!s || s.kind === "belt") return null;
    if (s.id === 1) return "hub";
    if (s.kind === "lava") return "yard";
    if (s.kind === "station") return "base";
    // Frontier green worlds fill gaps between the larger industrial ports.
    if (s.kind === "green" && s.id > 7) return s.id % 2 ? "yard" : "base";
    return "trade";
  });
}
export const port = (id) => (Number.isInteger(id) ? (ports[id] ?? null) : null);

export function checkService(id, type) {
  const here = port(id);
  if (here === "hub") return;
  if ((type === "ship" || type === "reload" || type === "reclaim" || type === "upgrade") && here !== "yard")
    throw Error("Visit a shipyard or Haven to change ships or upgrade.");
  if ((type === "torpedo" || type === "stock") && here !== "base")
    throw Error("Visit a military base or Haven to buy supplies.");
  if ((type === "refuel" || type === "repair") && !here) throw Error("Visit a port to refuel or repair.");
}

// null means ineligible. A zero-credit quote is valid. A tug never supplies
// more than the shortfall, even on routes that cross consecutive belts.
export function rescueCost(p) {
  const missing = jumpFuel(p) - p.fuel;
  const docked = port(p.sector);
  if (missing <= 0 || (docked && p.credits >= fullTank(p))) return null;
  return Math.min(p.credits, missing * 5 + (docked ? 0 : 100));
}

export function rescue(p) {
  const cost = rescueCost(p);
  if (cost === null) throw Error("Emergency fuel is for stranded pilots only.");
  p.credits -= cost;
  p.fuel = jumpFuel(p);
  return "Emergency fuel for one jump. Paid " + cost + " cr.";
}
