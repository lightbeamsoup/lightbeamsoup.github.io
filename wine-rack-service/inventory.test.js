import assert from 'node:assert/strict';
import test from 'node:test';
import {searchInventory} from './inventory.js';
import {bottleSize, sizeLabel} from '../wine-rack/bottle-size.js';

const year = new Date().getUTCFullYear();
const wines = [
  {id: 'white', name: 'Redwood', color: 'White', grape: 'Chardonnay', quantity: 5},
  {id: 'pinot', grape: 'Pinot Noir', color: 'Red', quantity: 3},
  {id: 'merlot', name: 'BDX Merlot', grape: 'Merlot', color: 'Red', year: '2023',
    from: year - 1, until: year + 1, peak: year, quantity: 1, location: 'Rack', shelf: 'A'},
  {id: 'future', grape: 'Syrah', color: 'Red', from: year + 4, quantity: 4},
  {id: 'gone', name: 'Bordeaux Merlot', grape: 'Merlot', color: 'Red', quantity: 0},
  {id: 'invalid', color: 'Red', quantity: 0.5},
];
const rich = {intent: 'recommend', color: 'red', prefer: ['Malbec', 'Syrah', 'Merlot']};

const formats = [
  {id:'standard', name:'Reserve', year:2018, size:'750 mL', quantity:1, color:'Red', notes:'Prefer the magnum'},
  {id:'large', name:'Reserve', year:2018, size:'1.5 L', quantity:1, color:'Red', location:'Closet', value:85},
  {id:'half', name:'Reserve', year:2018, size:'375ml', quantity:2, color:'Red'},
  {id:'past', name:'Reserve', size:'Magnum', quantity:0},
  {id:'double', size:'3 L', quantity:1, color:'White'},
  {id:'unknown', name:'Magnum Estate', year:2018, quantity:4, color:'Red'},
];

test('formats match the recorded volume even across different spellings and identical labels', () => {
  for (const query of ['magnum','Magnums','mag','1.5 L','1.5L','1.5-liter','1,5 litres','1500 mL','1,500ml','150 cl','Reserve 2018 magnum']) {
    const result = searchInventory(formats, query);
    assert.deepEqual(result.bottles.map(b => b.id), ['large'], query);
    assert.equal(result.bottles[0].size, '1.5 L');
    assert.equal(result.totalBottles, 1);
  }
  assert.equal(bottleSize('1.5 L (magnum)'), '1.5 L');
  assert.equal(bottleSize('.75 L'), '750 mL');
  assert.equal(sizeLabel('1500 ml'), 'Magnum (1.5 L)');
  assert.equal(sizeLabel(''), '');
  assert.equal(searchInventory(formats,'750ml').bottles[0].id, 'standard');
  assert.equal(searchInventory(formats,'half-bottles').totalBottles, 2);
  assert.equal(searchInventory(formats,'double magnum').bottles[0].id, 'double');
  assert.equal(searchInventory(formats,'large format').totalBottles, 2);
  assert.equal(searchInventory(formats,'small format').totalBottles, 2);
});

test('stock, price, color and format remain strict for recommendations and size counts include unknowns', () => {
  assert.equal(searchInventory(formats,'magnum',{...rich,maxUSD:80}).totalBottles,0);
  assert.equal(searchInventory(formats,'magnum',{...rich,color:'white'}).totalBottles,0);
  assert.deepEqual(searchInventory(formats,'Syrah magnum',rich).bottles.map(b=>b.id),['large']);
  assert.equal(searchInventory(formats,'6 L',rich).totalBottles,0);
  const result = searchInventory([...formats, {id:'extra',size:'1500mL',quantity:2}], '', {groupBy:'size'});
  assert.equal(result.totalBottles,11);
  assert.deepEqual(result.breakdown.groups.slice(0,3),[
    {label:'Unrecorded',quantity:4},{label:'1.5 L',quantity:3},{label:'375 mL',quantity:2},
  ]);
});

test('a style ranks available wines without filtering on inferred grapes or tasting notes', () => {
  const matches = searchInventory(wines, '', rich);
  assert.deepEqual(matches.bottles.map(wine => wine.id), ['merlot', 'pinot', 'future']);
  assert.equal(matches.totalBottles, 8);
  assert.equal(matches.bottles[0].peak, year);
  assert.equal(matches.alternativesFor, undefined);
  assert.equal(searchInventory(wines, '', {...rich, prefer: ['Malbec']}).totalBottles, 8);
  assert.equal(searchInventory(wines, '', {...rich, color: 'rose'}).totalBottles, 0);
});

test('an overly literal recommendation can recover, keeping color and flagging alternatives', () => {
  const late = searchInventory(wines, 'late night sip', {intent: 'recommend'});
  assert.equal(late.totalBottles, 13);
  assert.equal(late.alternativesFor, 'late night sip');
  const red = searchInventory(wines, 'rich red', {...rich, color: 'any'});
  assert.equal(red.alternativesFor, 'rich red');
  assert.equal(red.bottles[0].id, 'merlot');
  assert(red.bottles.every(wine => wine.color === 'Red'));
  assert.deepEqual(searchInventory([], 'rich red', rich).bottles, []);
});

test('literal lookups never substitute other bottles and required filters survive recommendations', () => {
  const missing = searchInventory(wines, 'Malbec', {color: 'red'});
  assert.equal(missing.totalBottles, 0);
  assert.deepEqual(missing.bottles, []);
  assert.equal(missing.alternativesFor, undefined);
  assert.equal(searchInventory(wines, '2023 BDX Merlot').totalBottles, 1);
  assert.equal(searchInventory(wines, 'Bordeaux').totalBottles, 0);
  assert.equal(searchInventory(wines, 'BDX Merlot 2019').totalBottles, 0);
  assert.deepEqual(searchInventory(wines, 'Pinot Noir', rich).bottles.map(wine => wine.id), ['pinot']);
});

test('collection breakdowns, totals and ordering cover wines beyond the display limit', () => {
  const rack = Array.from({length: 25}, (_, i) => ({
    id: String(i), grape: 'Cabernet Sauvignon', year: '2022', quantity: 1, location: 'Rack',
  }));
  rack.push({id: 'older', grape: 'Merlot', year: '1999', until: year, quantity: 6, location: 'Fridge'});
  rack.push({id: 'nv', year: 'NV', quantity: 1, location: 'Rack'});
  const matches = searchInventory(rack, '', {sort: 'oldest', groupBy: 'grape'});
  assert.equal(matches.bottles.length, 20);
  assert.equal(matches.totalEntries, 27);
  assert.equal(matches.totalBottles, 32);
  assert.deepEqual(matches.locations, [{location: 'Rack', quantity: 26}, {location: 'Fridge', quantity: 6}]);
  assert.deepEqual(matches.breakdown, {field: 'grape', totalGroups: 3, groups: [
    {label: 'Cabernet Sauvignon', quantity: 25}, {label: 'Merlot', quantity: 6}, {label: 'Unrecorded', quantity: 1},
  ]});
  assert.equal(matches.bottles[0].id, 'older');
  assert.equal(searchInventory(rack, '', {sort: 'newest'}).bottles[0].vintage, '2022');
  assert.equal(searchInventory(rack, '', {sort: 'drinkBy'}).bottles[0].id, 'older');
  assert.equal(searchInventory(rack, 'Cab Sauv').totalBottles, 25);
});

const priced = [
  {...wines[0], value: 32},
  {...wines[1], price: '$59.99'},
  {...wines[2], value: '$75.00', price: 40},
  {...wines[3], value: '', price: '$0.00'},
  {...wines[4], value: 10},
];

test('budget picks prefer current value and never relax the price or color filters', () => {
  const under = searchInventory(priced, '', {...rich, maxUSD: 74.99, groupBy: 'grape'});
  assert.deepEqual(under.bottles.map(w => w.id), ['pinot']);
  assert.equal(under.bottles[0].priceUSD, 59.99);
  assert.equal(under.bottles[0].priceSource, 'averagePurchase');
  assert.equal(under.totalBottles, 3);
  assert.deepEqual(under.breakdown.groups, [{label: 'Pinot Noir', quantity: 3}]);
  assert.deepEqual(under.prices, {
    currentValue: {bottles: 0, totalUSD: 0}, averagePurchase: {bottles: 3, totalUSD: 179.97},
    unknownBottles: 4, outsideBudget: 1,
  });
  const exact = searchInventory(priced, '', {...rich, priceBasis: 'available', minUSD: 75, maxUSD: 75});
  assert.equal(exact.bottles[0].id, 'merlot');
  assert.equal(exact.bottles[0].priceSource, 'currentValue');
  assert.deepEqual(searchInventory(priced, 'rich red', {...rich, maxUSD: 50}).bottles, []);
});

test('valuation and purchase questions use separate sources, unpriced stock stays unknown', () => {
  const current = searchInventory(priced, '', {priceBasis: 'current'});
  assert.deepEqual(current.prices.currentValue, {bottles: 6, totalUSD: 235});
  assert.equal(current.prices.unknownBottles, 7);
  assert.deepEqual(current.bottles.slice(0, 2).map(w => w.priceUSD), [32, 75]);
  assert.equal(current.bottles.find(w => w.id === 'pinot').priceUSD, undefined);
  const picks = searchInventory(priced, '', {...rich, priceBasis: 'current'});
  assert.deepEqual(picks.bottles.map(w => w.id), ['merlot']);
  const paid = searchInventory(priced, '', {priceBasis: 'purchase', sort: 'cheapest'});
  assert.deepEqual(paid.prices.averagePurchase, {bottles: 4, totalUSD: 219.97});
  assert.equal(paid.prices.unknownBottles, 9);
  assert.deepEqual(paid.bottles.map(w => w.priceUSD), [40, 59.99]);
  const ordinary = searchInventory(priced, '', rich);
  assert.equal(ordinary.prices, undefined);
  assert(ordinary.bottles.every(w => !('priceUSD' in w) && !('price' in w) && !('value' in w)));
});

test('price ranking and totals cover the full selection and ignore invalid prices', () => {
  const rack = Array.from({length: 24}, (_, i) => ({id: String(i), value: 15, quantity: 1}));
  rack.push({id: 'reserve', quantity: 2, value: '$1,234.56'});
  for (const value of [0, -10, NaN, true, '$12,34', 'from $20', '#N/A', null]) {
    rack.push({id: 'unknown', quantity: 1, value});
  }
  const result = searchInventory(rack, '', {sort: 'priciest'});
  assert.equal(result.bottles[0].id, 'reserve');
  assert.equal(result.bottles.length, 20);
  assert.equal(result.totalBottles, 26);
  assert.equal(result.prices.unknownBottles, 8);
  assert.deepEqual(result.prices.currentValue, {bottles: 26, totalUSD: 2829.12});
});

test('a remembered note finds a finished wine without recommending it or mixing up vintages', () => {
  const inventory = [
    {...wines[2], historyNotes:[{text:'Violet and flint', date:'June 2'}]},
    {...wines[4], year:'2019', historyNotes:[{text:'Smoky at the café', date:'May 4'}]},
  ];
  const request = {notes:'history', noteQuery:'smoky cafe'};
  const past = searchInventory(inventory, 'merlot', request);
  assert.equal(past.totalEntries, 1);
  assert.equal(past.totalBottles, 0);
  assert.deepEqual(past.locations, []);
  assert.equal(past.bottles[0].vintage, '2019');
  assert.deepEqual(searchInventory(inventory, '2023', request).bottles, []);
  assert.deepEqual(searchInventory(inventory, '', {...request, ...rich}).bottles, []);
  assert.deepEqual(searchInventory(inventory, '', {...request, notes:'match'}).bottles, []);
});

test('soft note preferences boost relevant wines before the result limit and keep other choices', () => {
  const rack = Array.from({length: 24}, (_,i) => ({id:'red'+i, color:'Red', quantity:1, grape:'Merlot'}));
  rack.push({...wines[1], historyNotes:[{text:'x'.repeat(1800)+' Silky finish'}], source:'Private'});
  const match = searchInventory(rack, '', {...rich, notes:'prefer', noteQuery:'silky'});
  assert.equal(match.bottles[0].id, 'pinot');
  assert.equal(match.totalBottles, 27);
  assert.match(match.bottles[0].noteMatches[0].excerpt, /Silky finish/);
  assert(match.bottles[0].noteMatches[0].excerpt.length < 245);
  assert.doesNotMatch(JSON.stringify(match), /Private/);
  assert.doesNotMatch(JSON.stringify(searchInventory(rack, '', rich)), /Silky finish/);
  assert.equal(searchInventory(rack, '', {...rich, notes:'prefer', noteQuery:'tart'}).totalBottles, 27);
});
