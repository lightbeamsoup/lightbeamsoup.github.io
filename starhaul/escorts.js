// Capacities and fighter ratings follow the order of the six hulls in game.js.
// Integer percentages keep casualty previews identical on browser and server.
const capacities = [60, 80, 70, 120, 180, 150];
const ratings = [100, 115, 100, 130, 150, 140];

export function fighterCap(index) {
  return Number.isInteger(index) && capacities[index] ? capacities[index] : capacities[0];
}

export function fighterRating(p) {
  return (ratings[p.ship] ?? ratings[0]) + 5 * (p.plating ?? 0);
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

// A standing order is a ceiling. Zero means launch as many as needed.
// A small bay or an earlier engagement can leave fewer than the order.
export function orderWing(p, enabled, qty = 0) {
  if (
    typeof enabled !== "boolean" ||
    !Number.isSafeInteger(qty) ||
    qty < 0 ||
    qty > Math.min(p.fighters ?? 0, fighterCap(p.ship)) ||
    (!enabled && qty)
  )
    throw Error("Choose a fighter limit within your loaded bay.");
  if (!!p.escort === enabled && (p.wing ?? 0) === qty) throw Error("That fighter order is already active.");
  p.escort = enabled;
  p.wing = qty;
  if (!enabled) return "Fighters standing by. Your hull takes any incoming fire.";
  return qty
    ? "Fighter limit set to " + qty + " per battle."
    : "Auto escort enabled. Launch only as many fighters as needed.";
}

// Each hostile fighter hits for 3. Interception happens first, then armor
// absorbs part of any breakthrough. One point per survivor always gets through.
// Hull guns finish the attack if the pilot survives. Engagements are exact
// forecasts except for an explicitly confirmed last stand.
export function escortPreview(p, strike, armor = 0) {
  const enemy = Math.ceil(strike / 3);
  const rating = fighterRating(p);
  const needed = Math.ceil((enemy * 100) / rating);
  const launched = p.escort === true ? Math.min(p.fighters ?? 0, p.wing || needed, needed) : 0;
  const intercepted = Math.min(enemy, Math.floor((launched * rating) / 100));
  const through = enemy - intercepted;
  const lost = Math.min(launched, Math.ceil((intercepted * 100) / (4 * rating)));
  const damage = through ? Math.max(through, strike - 3 * intercepted - armor) : 0;
  const incoming = Math.max(enemy, strike - armor);
  return {
    enemy,
    rating,
    needed,
    launched,
    intercepted,
    through,
    lost,
    damage,
    incoming,
    blocked: incoming - damage,
  };
}

// All authority checks are done by the combat action before spending fighters.
export function resolveEscort(p, preview) {
  const { launched, intercepted, enemy, lost } = preview;
  if (!launched) return "";
  p.fighters -= lost;
  return (
    " Intercepted " + intercepted + "/" + enemy + ". Lost " + lost + (lost === 1 ? " fighter." : " fighters.")
  );
}
