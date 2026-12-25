const capacities = [12, 16, 14, 24, 36, 30];
const damagePerLoss = 50;

export function fighterCap(index) {
  return Number.isInteger(index) && capacities[index] ? capacities[index] : capacities[0];
}

// Ship changes and yard reloads move reserves. Combat uses the active bay.
export function fitBay(p, index) {
  const aboard = p.fighters ?? 0;
  const total = aboard + (p.reserveFighters ?? 0);
  const loaded = Math.min(fighterCap(index), total);
  if (loaded === aboard) return;
  p.fighters = loaded;
  p.reserveFighters = total - loaded;
}

export function escortPreview(p, baseDamage) {
  const launched = p.escort === true ? Math.min(p.fighters ?? 0, Math.ceil(fighterCap(p.ship) / 4)) : 0;
  const damage = Math.max(1, baseDamage - 3 * launched);
  const blocked = baseDamage - damage;
  const wear = (p.wear ?? 0) + blocked;
  return { damage, launched, blocked, lost: Math.floor(wear / damagePerLoss), wear: wear % damagePerLoss };
}

// The combat action calculates its own preview and resolves only after all
// checks pass. Unspent wear stays with the pilot across ship changes.
export function resolveEscort(p, preview) {
  const { launched, blocked, lost, wear } = preview;
  if (!launched) return "";
  p.fighters -= lost;
  p.wear = wear;
  const group = launched === 1 ? "1 fighter" : launched + " fighters";
  return " " + group + " blocked " + blocked + " damage." + (lost ? " Lost 1 fighter." : "");
}
