// The journal tracks optional challenges as each expedition resolves.
// Its catalog is shared by the Worker and UI. Dialogue lives only in the browser.
const effect = (p, reason) =>
  p.bonuses.some((b) => b.reason === reason && b.power > 0);
export const chapters = [
  {
    id: "ledger",
    region: 0,
    route: 0,
    title: "The missing names",
    goal: "Free Orchard Lane.",
  },
  {
    id: "ink",
    region: 0,
    route: 2,
    title: "A map in moth ink",
    after: "ledger",
    goal: "Clear Glasswing Wood with Mark.",
    hint: "Finch Bow grants Mark.",
    reward: { silk: 1 },
    matches: (p) => p.traits.Mark,
  },
  {
    id: "rollcall",
    region: 0,
    route: 4,
    title: "The last roll call",
    after: "ink",
    goal: "Clear Bell Tower with Ward.",
    hint: "Pair a Smith’s Apron with Copper Bell or Sentinel 2.",
    reward: { stormglass: 1 },
    matches: (p) => p.traits.Ward,
  },

  {
    id: "key",
    region: 1,
    route: 5,
    title: "The ferryman’s key",
    goal: "Free Signal Quay.",
  },
  {
    id: "signal",
    region: 1,
    route: 6,
    title: "A light below the tide",
    after: "key",
    goal: "Clear Drowned Steps with Spark while it rains.",
    hint: "Hearth Wand supplies Spark. Check the final weather after tea.",
    reward: { copper: 2 },
    matches: (p) => p.weather === "Rain" && p.traits.Spark,
  },
  {
    id: "refuge",
    region: 1,
    route: 8,
    title: "The hidden harbor",
    after: "signal",
    goal: "Clear Crown Lighthouse with Shelter in rain.",
    hint: "Try a Storm Lamp or Beacon Saber. Keep the rain.",
    reward: { thread: 2, stormglass: 1 },
    matches: (p) => p.weather === "Rain" && p.traits.Shelter,
  },

  {
    id: "roots",
    region: 2,
    route: 9,
    title: "What the roots carry",
    goal: "Free Rootway.",
  },
  {
    id: "nursery",
    region: 2,
    route: 10,
    title: "A cradle of leaves",
    after: "roots",
    goal: "Clear Fern Falls and cast Mend.",
    hint: "Take a Briar Wand, train Wickmage 4 with Spark, or send Sylva.",
    reward: { herb: 2, briar: 1 },
    matches: (p) => effect(p, "Mend"),
  },
  {
    id: "ring",
    region: 2,
    route: 12,
    title: "The hollow ring",
    after: "nursery",
    goal: "Clear Heartwood Throne with a Thorns counter.",
    hint: "Combine Mend, Thornseed and Guard. Look for Counter in the forecast.",
    reward: { briar: 2 },
    matches: (p) => effect(p, "Counter"),
  },

  {
    id: "reflection",
    region: 3,
    route: 13,
    title: "The other side of silver",
    goal: "Free Silver Road.",
  },
  {
    id: "choir",
    region: 3,
    route: 14,
    title: "A voice out of time",
    after: "reflection",
    goal: "Clear Rain Cloister with an echoed spell.",
    hint: "Take Mirror Bell with Briar Wand or Moonlace Rod.",
    reward: { moonlace: 1, dew: 1 },
    matches: (p) => effect(p, "Echo"),
  },
  {
    id: "home",
    region: 3,
    route: 16,
    title: "The village in the glass",
    after: "choir",
    goal: "Clear Mirror Abbey with Mend, Moonbeam and an echoed spell.",
    hint: "One hero can carry a Briar Wand and the other a Moonlace Rod. Add a Mirror Bell.",
    reward: { moonlace: 2 },
    matches: (p) =>
      effect(p, "Echo") && effect(p, "Mend") && effect(p, "Moonbeam"),
  },
];
export const bonds = [
  {
    id: "parcel",
    pair: ["Asa", "Neri"],
    title: "Undeliverable",
    reward: { linen: 2 },
  },
  {
    id: "oath",
    pair: ["Asa", "Sylva"],
    title: "The blunt edge",
    reward: { iron: 2 },
  },
  {
    id: "pardon",
    pair: ["Asa", "Lune"],
    title: "A pardon in two hands",
    reward: { dew: 1 },
  },
  {
    id: "seed",
    pair: ["Neri", "Sylva"],
    title: "Wings for a seed",
    reward: { herb: 2 },
  },
  {
    id: "post",
    pair: ["Neri", "Lune"],
    title: "The night post",
    reward: { silk: 1 },
  },
  {
    id: "bell",
    pair: ["Sylva", "Lune"],
    title: "Two ends of a cord",
    reward: { briar: 1 },
  },
];
const entries = [...chapters, ...bonds];
export function unlockLine(e, visits) {
  return e.pair
    ? `Bond · ${e.pair.join(" & ")} · ${e.title} · ${visits}/2`
    : "Journal · " + e.title + " unlocked.";
}
export function storyState(s, id) {
  const e = entries.find((entry) => entry.id === id);
  if (!e) throw new Error("Choose a journal entry.");
  const visits = s.journal?.visits?.[id] || [];
  const unlocked = e.pair
    ? e.pair.every((name) => s.heroes.some((h) => h.name === name))
    : e.after
      ? storyState(s, e.after).completed
      : s.cleared > e.route;
  const completed = e.pair
    ? visits.length >= 2
    : e.after
      ? !!s.journal?.wins?.[id]
      : unlocked;
  return { unlocked, completed, claimed: !!s.journal?.claimed?.[id], visits };
}

export function sharedBond(s, trip) {
  const travelers = trip.heroes.map((i) => s.heroes[i].name);
  return bonds.find((b) => b.pair.every((name) => travelers.includes(name)));
}
export function recordStories(s, trip, p, success, previousProgress = s) {
  if (!success) return;
  const chapter = chapters.find((e) => e.route === trip.route && e.after);
  if (chapter) {
    const state = storyState(previousProgress, chapter.id);
    if (state.unlocked && !state.completed && chapter.matches(p)) {
      s.journal ??= {};
      s.journal.wins ??= {};
      s.journal.wins[chapter.id] = true;
      s.report.push(unlockLine(chapter));
    }
  }
  const b = sharedBond(s, trip);
  if (!b) return;
  const { completed, visits } = storyState(s, b.id);
  if (completed || visits.includes(trip.route)) return;
  s.journal ??= {};
  s.journal.visits ??= {};
  s.journal.visits[b.id] = [...visits, trip.route];
  s.report.push(unlockLine(b, visits.length + 1));
}
export function claimStory(s, id) {
  const entry = entries.find((e) => e.id === id);
  const state = storyState(s, id);
  if (s.closed || !entry.reward || !state.completed || state.claimed)
    throw new Error("This reward is unavailable.");
  s.journal.claimed ??= {};
  s.journal.claimed[id] = true;
  for (const [k, n] of Object.entries(entry.reward))
    s.mats[k] = (s.mats[k] || 0) + n;
  return "Collected · " + entry.title;
}
