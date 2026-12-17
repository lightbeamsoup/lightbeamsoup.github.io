const RACK_URL = 'https://www.joshcodes.ai/wine-rack/';
const LIMIT = 20;
const compact = (value, maximum = 120) => String(value ?? '').trim().slice(0, maximum);
const normalized = value => compact(value, 1600).normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/\bcab\s+(franc|sauvignon)\b/g, 'cabernet $1')
  .replace(/\bcab(?:ernet)?\s+sauv\b/g, 'cabernet sauvignon').replace(/\bbdx\b/g, 'bordeaux')
  .replace(/[^a-z0-9]+/g, ' ').trim();

function bottleDetails(wine) {
  const id = compact(wine.id);
  const bottle = {
    id, producer: compact(wine.producer), name: compact(wine.name), vintage: compact(wine.year, 20),
    grape: compact(wine.grape), quantity: wine.quantity,
    location: compact(wine.location) || 'Location unrecorded', shelf: compact(wine.shelf),
    url: RACK_URL + '#wine=' + encodeURIComponent(id),
  };
  for (const field of ['color', 'type', 'appellation', 'region', 'country']) {
    const detail = compact(wine[field]);
    if (detail) bottle[field] = detail;
  }
  for (const field of ['from', 'peak', 'until']) {
    const year = compact(wine[field]);
    if (/^\d{4}$/.test(year)) bottle[field] = Number(year);
  }
  return bottle;
}

function recordedColor(wine) {
  return normalized([wine.color, wine.type].join(' ')).match(/\b(red|white|rose)\b/)?.[1];
}

function recommend(bottles, prefer) {
  // Suggestions are alternatives. A missing grape or style never eliminates a bottle.
  const year = new Date().getUTCFullYear();
  const preferences = prefer.map(normalized).filter(Boolean);
  const ranked = bottles.map(bottle => {
    const text = normalized([bottle.grape, bottle.name, bottle.type, bottle.appellation, bottle.region].join(' '));
    const index = preferences.findIndex(term => text.includes(term));
    const outsideWindow = bottle.from > year || bottle.until < year;
    return {bottle, outsideWindow, rank: index < 0 ? preferences.length : index};
  });
  ranked.sort((a, b) => a.outsideWindow - b.outsideWindow || a.rank - b.rank
    || b.bottle.quantity - a.bottle.quantity);

  // Leave room for different grapes even when a single varietal fills the first page.
  const seen = new Set();
  const first = [], rest = [];
  for (const {bottle, outsideWindow} of ranked) {
    const key = normalized(bottle.grape || bottle.name);
    (outsideWindow || seen.has(key) ? rest : first).push(bottle);
    seen.add(key);
  }
  return first.concat(rest);
}

function breakdown(bottles, field) {
  const counts = new Map();
  for (const bottle of bottles) {
    const label = bottle[field] || 'Unrecorded';
    counts.set(label, (counts.get(label) ?? 0) + bottle.quantity);
  }
  return {
    field, totalGroups: counts.size,
    groups: Array.from(counts, ([label, quantity]) => ({label, quantity}))
      .sort((a, b) => b.quantity - a.quantity).slice(0, LIMIT),
  };
}

export function searchInventory(wines, query, {
  intent = 'lookup', color = 'any', prefer = [], groupBy = 'none', sort = 'default',
} = {}) {
  const terms = normalized(query).split(' ').filter(Boolean);
  const recommending = intent === 'recommend';
  const eligible = wines.filter(wine => wine && Number.isSafeInteger(wine.quantity) && wine.quantity > 0
    && wine.id && compact(wine.id) && (color === 'any' || recordedColor(wine) === color));
  let matching = eligible.filter(wine => {
    const text = normalized([wine.producer, wine.name, wine.year, wine.type, wine.color, wine.grape,
      wine.appellation, wine.region, wine.country, wine.location, wine.shelf].join(' '));
    return terms.every(term => text.includes(term));
  });

  // Only recommendations can offer alternatives. Never relax the color or a factual lookup.
  const alternatives = recommending && !matching.length && eligible.length > 0;
  if (alternatives) {
    // A color in a failed phrase can constrain alternatives without excluding a label like "White Rock".
    const fallbackColor = color === 'any' && terms.find(term => ['red', 'white', 'rose'].includes(term));
    matching = fallbackColor ? eligible.filter(wine => recordedColor(wine) === fallbackColor) : eligible;
  }
  let bottles = matching.map(bottleDetails);
  const locations = new Map();
  let totalBottles = 0;
  for (const bottle of bottles) {
    const place = [bottle.location, bottle.shelf].filter(Boolean).join(' · ');
    locations.set(place, (locations.get(place) ?? 0) + bottle.quantity);
    totalBottles += bottle.quantity;
  }

  if (recommending) bottles = recommend(bottles, prefer);
  if (sort === 'oldest' || sort === 'newest') {
    const vintage = bottle => /^\d{4}$/.test(bottle.vintage)
      ? Number(bottle.vintage) * (sort === 'oldest' ? 1 : -1) : Infinity;
    bottles.sort((a, b) => vintage(a) - vintage(b));
  }
  if (sort === 'drinkBy') bottles.sort((a, b) => (a.until ?? Infinity) - (b.until ?? Infinity));
  if (sort === 'quantity') bottles.sort((a, b) => b.quantity - a.quantity);

  return {
    totalBottles, totalEntries: bottles.length,
    locations: Array.from(locations, ([location, quantity]) => ({location, quantity})).slice(0, 30),
    ...(groupBy !== 'none' && {breakdown: breakdown(bottles, groupBy)}),
    ...(alternatives && bottles.length && {alternativesFor: query}),
    bottles: bottles.slice(0, LIMIT),
  };
}
