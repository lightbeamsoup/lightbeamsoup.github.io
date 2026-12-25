import {bottleSize, parseSizeQuery} from '../wine-rack/bottle-size.js';

const RACK_URL = 'https://www.joshcodes.ai/wine-rack/';
const LIMIT = 20;
const compact = (value, maximum = 120) => String(value ?? '').trim().slice(0, maximum);
const normalized = value => compact(value, 4000).normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/\bcab\s+(franc|sauvignon)\b/g, 'cabernet $1')
  .replace(/\bcab(?:ernet)?\s+sauv\b/g, 'cabernet sauvignon')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Search note text locally. Send only short, relevant excerpts, never the
// history row, transaction receipt, inventory source or other tasting fields.
function noteMatches(wine, terms) {
  const notes = [
    ...(wine.historyNotes ?? []),
    ...(wine.tastings ?? []).map(t => ({
      date: t['Date Opened'], type: 'Tasting', text: t['Tasting Notes'],
    })),
    {type: 'Personal', text: wine.notes},
  ];
  const matches = [];
  for (const {text, date, type} of notes) {
    if (!text?.trim()) continue;
    const content = normalized(text);
    if (!terms.every(term => content.includes(term))) continue;
    const start = terms.length ? Math.max(0, content.indexOf(terms[0]) - 70) : 0;
    const excerpt = (start ? '…' : '') + text.slice(start, start + 240) + (text.length > start + 240 ? '…' : '');
    matches.push({date: compact(date, 30), type: compact(type, 40), excerpt});
    if (matches.length === 2) break;
  }
  return matches;
}

// The rack can return Sheets display strings or raw numbers. Unallocated
// mixed-pack purchases can display $0.00 even when no unit cost was entered.
function cents(value) {
  if (typeof value === 'string') {
    const amount = value.trim();
    if (!/^\$?\s*(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(amount)) return;
    value = Number(amount.replace(/[$,\s]/g, ''));
  }
  if (typeof value !== 'number') return;
  const result = Math.round(value * 100);
  if (Number.isSafeInteger(result) && result > 0) return result;
}

function bottleDetails(wine, priceBasis) {
  const id = compact(wine.id);
  const bottle = {
    id, producer: compact(wine.producer), name: compact(wine.name), vintage: compact(wine.year, 20),
    grape: compact(wine.grape), quantity: wine.quantity, size: compact(bottleSize(wine.size), 40),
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
  if (priceBasis !== 'none') {
    const current = priceBasis !== 'purchase' && cents(wine.value);
    const purchase = priceBasis !== 'current' && cents(wine.price);
    if (current || purchase) {
      bottle.priceUSD = (current || purchase) / 100;
      bottle.priceSource = current ? 'currentValue' : 'averagePurchase';
    }
  }
  return bottle;
}

function priceSelection(bottles, minUSD, maxUSD, requirePrice) {
  const summary = {
    currentValue: {bottles: 0, totalUSD: 0}, averagePurchase: {bottles: 0, totalUSD: 0},
    unknownBottles: 0, outsideBudget: 0,
  };
  const selected = bottles.filter(bottle => {
    if (!bottle.priceSource) {
      summary.unknownBottles += bottle.quantity;
      return !requirePrice;
    }
    if ((minUSD !== null && bottle.priceUSD < minUSD) || (maxUSD !== null && bottle.priceUSD > maxUSD)) {
      summary.outsideBudget += bottle.quantity;
      return false;
    }
    const group = summary[bottle.priceSource];
    group.bottles += bottle.quantity;
    group.totalUSD += Math.round(bottle.priceUSD * 100) * bottle.quantity;
    return true;
  });
  summary.currentValue.totalUSD /= 100;
  summary.averagePurchase.totalUSD /= 100;
  return {selected, summary};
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
  ranked.sort((a, b) => a.outsideWindow - b.outsideWindow
    || Number(!!b.bottle.noteMatches) - Number(!!a.bottle.noteMatches) || a.rank - b.rank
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
  priceBasis = 'none', minUSD = null, maxUSD = null, notes = 'none', noteQuery = '',
} = {}) {
  const format = parseSizeQuery(query);
  const terms = normalized(format.text).split(' ').filter(Boolean);
  const noteTerms = normalized(noteQuery).split(' ').filter(Boolean);
  const recommending = intent === 'recommend';
  const includePast = notes === 'history' && !recommending;
  const requireNotes = notes === 'match' || notes === 'history';
  const eligible = wines.filter(wine => wine && Number.isSafeInteger(wine.quantity)
    && (wine.quantity > 0 || (includePast && wine.quantity === 0))
    && wine.id && compact(wine.id) && format.matches(wine.size)
    && (color === 'any' || recordedColor(wine) === color));
  let matching = eligible.filter(wine => {
    const text = normalized([wine.producer, wine.name, wine.year, wine.type, wine.color, wine.grape,
      wine.appellation, wine.region, wine.country, wine.location, wine.shelf].join(' '));
    return terms.every(term => text.includes(term));
  });

  // Alternatives must still meet the size and color requirements.
  const alternatives = recommending && !requireNotes && !matching.length && eligible.length > 0;
  if (alternatives) {
    // A color in a failed phrase can constrain alternatives without excluding a label like "White Rock".
    const fallbackColor = color === 'any' && terms.find(term => ['red', 'white', 'rose'].includes(term));
    matching = fallbackColor ? eligible.filter(wine => recordedColor(wine) === fallbackColor) : eligible;
  }
  const byPrice = sort === 'cheapest' || sort === 'priciest';
  const requirePrice = byPrice || minUSD !== null || maxUSD !== null;
  if (priceBasis === 'none' && requirePrice) priceBasis = 'available';
  let bottles = [];
  for (const wine of matching) {
    const bottle = bottleDetails(wine, priceBasis);
    if (requireNotes || (notes === 'prefer' && noteTerms.length)) {
      const excerpts = noteMatches(wine, noteTerms);
      if (!excerpts.length && requireNotes) continue;
      if (excerpts.length) bottle.noteMatches = excerpts;
    }
    bottles.push(bottle);
  }
  let prices;
  if (priceBasis !== 'none') {
    const {selected, summary} = priceSelection(bottles, minUSD, maxUSD, requirePrice || recommending);
    prices = summary;
    bottles = selected;
  }
  const locations = new Map();
  let totalBottles = 0;
  for (const bottle of bottles) {
    if (!bottle.quantity) continue;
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
  if (byPrice) bottles.sort((a, b) => (a.priceUSD - b.priceUSD) * (sort === 'cheapest' ? 1 : -1));
  // Keep unpriced labels findable while giving known prices space on the first page.
  if (prices && sort === 'default') bottles.sort((a, b) => !a.priceSource - !b.priceSource);

  return {
    totalBottles, totalEntries: bottles.length,
    ...(includePast && {includesPast: true}),
    ...(prices && {prices}),
    locations: Array.from(locations, ([location, quantity]) => ({location, quantity})).slice(0, 30),
    ...(groupBy !== 'none' && {breakdown: breakdown(bottles, groupBy)}),
    ...(alternatives && bottles.length && {alternativesFor: query}),
    bottles: bottles.slice(0, LIMIT),
  };
}
