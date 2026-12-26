// Every turn has the same order. Orin acts, the keeper strikes the marked
// berth, then the last sound sets its next target. No wall clock or randomness.
export const sites = ['Steps', 'Bell', 'Arch'];
export const routes = ['steps', 'arch'];
export const endings = ['keeper', 'lamp'];
export const limit = 6;

export function start(route) {
  if (!routes.includes(route)) return null;
  const steps = route === 'steps';
  return {route, boat:steps ? 0 : 2, crab:steps ? 2 : 0, target:steps ? 0 : 1,
    sign:false, broken:false, hook:false, rune:steps, turn:0, end:null};
}

export function options(s) {
  if (!s || s.end) return [];
  // Once the hook is set, both directions would have the same consequence.
  // Orin hauls toward the shallows in a single order.
  if (s.hook && s.target === 1) return ['row0'];
  const moves = [];
  for (const dest of [0,1,2]) {
    if (s.boat === dest) continue;
    if (Math.abs(s.boat - dest) === 1) moves.push('row'+dest);
    else if (s.route === 'arch' && s.boat === 2) moves.push('channel');
  }
  if (s.rune && !(s.target === 0 && s.sign)) {
    for (const code of [...moves]) {
      if (code !== 'row0' && Number(code.at(-1)) !== s.target) moves.push('ring'+code.at(-1));
    }
  }
  if (s.boat === 2 && !s.sign) moves.push('sign');
  if (s.boat === 1 && !s.hook) moves.push('hook');
  if (s.boat === 1 && s.target === 0 && s.sign && !s.hook) moves.push('sing');
  if (s.boat === 0 && s.target !== 0 && s.sign && !s.hook) moves.push('knock');
  return moves;
}

export function act(s, code) {
  if (!options(s).includes(code)) return null;
  const n = {...s, turn:s.turn+1, crab:s.target};
  const ring = code.startsWith('ring');
  if (code === 'channel') n.boat = 0;
  if (ring || code.startsWith('row')) n.boat = Number(code.at(-1));
  if (ring) n.rune = false;
  if (code === "sign") { n.sign = true; n.broken = s.target === 2; }
  if (code === 'hook') n.hook = true;
  // The arch route drags a chain through the water. The departing berth
  // keeps ringing, even after the boat reaches the other side.
  n.target = ring ? 0 : s.route === 'arch' ? s.boat : n.boat;
  if (n.boat === s.target && code !== "sign") n.end = 'hit';
  else if (n.hook && s.target === 1) n.end = 'lamp';
  else if (!n.hook && n.sign && s.target === 0 && n.boat === 1) n.end = 'keeper';
  else if (n.turn === limit) n.end = 'tide';
  return n;
}

export function replay(route, path) {
  if (!Array.isArray(path) || path.length > limit) return null;
  let state = start(route);
  for (const code of path) {
    state = act(state, code);
    if (!state) return null;
  }
  return state;
}

// Find a valid shortest continuation, including from a partly played turn log.
// The captain cannot alter the route, rewind a turn, or substitute a reward.
export function plan(state, goal, preserve = false) {
  if (!state || !endings.includes(goal)) return null;
  const queue = [[state, []]];
  const seen = new Set();
  for (const [s, path] of queue) {
    if (preserve && s.broken) continue;
    if (s.end === goal) return path;
    const key = [s.boat,s.target,+s.sign,+s.hook,+s.rune].join('');
    if (s.end || seen.has(key)) continue;
    seen.add(key);
    for (const code of options(s)) queue.push([act(s,code), [...path,code]]);
  }
  return null;
}

export function orderName(s, code) {
  if (s.hook && s.target === 1) return 'Haul clear of the bell';
  if (code.startsWith('ring')) return 'Ring & row to '+sites[+code.at(-1)];
  if (code.startsWith('row')) return 'Row to '+sites[+code.at(-1)];
  return {hook:'Hook the clamp',sign:s.target === 2?'Shield with sign':'Read the sign',sing:'Hold the note',
    knock:'Knock on the hull', channel:'Ride the current'}[code];
}
