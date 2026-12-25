import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {convertV4MiniflareOptions, Miniflare, Response} from 'miniflare';
import {BUDGET, usageMonth} from './usage.js';

const SITE = 'https://www.joshcodes.ai';
const WORKER = 'https://ask-cellar.joshcodes-ai.workers.dev';
const cookie = 'cellar_session=fixture';
const lookupPlan = {intent: 'lookup', query: '', color: 'any', prefer: [], groupBy: 'none', sort: 'default',
  priceBasis: 'none', minUSD: null, maxUSD: null, notes: 'none', noteQuery: ''};
const wines = [
  {id: 'W-A', name: 'Rutherford', producer: 'Test Winery', year: '2022', quantity: 3, location: 'Wine Fridge', shelf: 'Top', notes: 'Private'},
  {id: 'W-B', name: 'Rutherford', producer: 'Test Winery', year: '2021', quantity: 1, location: 'Rack'},
  {id: 'W-C', name: 'Rutherford', producer: 'Test Winery', year: '2020', quantity: 0, location: 'Past'},
  {id: 'W-D', name: 'Estate Reserve', producer: 'Test Winery', grape: 'Cabernet Franc', year: '2023', quantity: 2, location: 'Wine Fridge', shelf: 'Bottom'},
];

function fixture(t, {key = 'fixture-key', inventory = wines, fetchModel, plan, history} = {}) {
  const upstream = [];
  const model = [];
  const mf = new Miniflare(convertV4MiniflareOptions({
    name: 'ask-cellar-test',
    modulesRoot: fileURLToPath(new URL('..', import.meta.url)),
    modules: ['worker.js', 'cellar.js', 'inventory.js', 'usage.js', 'history-notes.js', '../wine-rack/bottle-size.js'].map(name => ({
      type: 'ESModule', path: fileURLToPath(new URL(name, import.meta.url)),
    })),
    compatibilityDate: '2026-10-30',
    durableObjects: {
      CELLAR_USAGE: {className: 'CellarUsage', useSQLite: true},
      HISTORY_NOTES: {className: 'HistoryNotes', useSQLite: true},
    },
    bindings: {OPENAI_API_KEY: key},
    serviceBindings: {
      async CELLAR(request) {
        upstream.push([request.method, new URL(request.url).pathname]);
        assert.equal(new URL(request.url).origin, 'https://wine-rack.joshcodes-ai.workers.dev');
        if (new URL(request.url).pathname === '/api/login') {
          assert.equal((await request.json()).password, 'fixture password');
          return Response.json({}, {headers: {
            'Set-Cookie': cookie + '; Domain=.joshcodes-ai.workers.dev; Path=/; Secure; HttpOnly; SameSite=None; Partitioned',
          }});
        }
        if (request.headers.get('Cookie') !== cookie) return Response.json({}, {status: 401});
        if (new URL(request.url).pathname === '/api/history') return Response.json(history);
        return Response.json({wines: inventory});
      },
    },
    async outboundService(request) {
      assert.equal(new URL(request.url).origin, 'https://api.openai.com');
      assert.equal(request.headers.get('Authorization'), 'Bearer fixture-key');
      const args = await request.json();
      model.push(args);
      if (fetchModel) return fetchModel(request, args);
      if (request.url.endsWith('/input_tokens')) return Response.json({input_tokens: 900});
      assert.equal(args.store, false);
      const question = args.input[0].content;
      const pairing = question.includes('Cab Franc');
      const usage = {input_tokens: 900, output_tokens: 60};
      if (args.tool_choice !== 'none') return Response.json({
        status: 'completed', usage,
        output: [{type: 'function_call', name: 'search_inventory', call_id: 'fixture-call',
          arguments: JSON.stringify({...lookupPlan, intent: pairing ? 'recommend' : 'lookup',
            query: pairing ? 'Cab Franc' : 'Rutherford', ...plan})}],
      });
      const answer = pairing ? 'The 2023 Estate Reserve would work with dinner.' : 'There are four bottles on hand.';
      return Response.json({status: 'completed', usage, output: [{type: 'message', content: [{
        type: 'output_text', text: JSON.stringify({answer, picks: pairing ? ['W-D', 'W-C'] : []}),
      }]}]});
    },
  }));
  t.after(() => mf.dispose());
  const request = (path, options = {}) => {
    const {method = 'GET', body, origin = SITE, token = cookie} = options;
    return mf.dispatchFetch(WORKER + '/api/' + path, {
      method,
      headers: {...(origin && {Origin: origin}), ...(token && {Cookie: token}),
        ...(body && {'Content-Type': 'application/json'})},
      ...(body && {body: JSON.stringify(body)}),
    });
  };
  const ask = content => request('ask-cellar', {method: 'POST', body: {messages: [{role: 'user', content}]}});
  return {mf, request, ask, upstream, model};
}

test('auth and origin checks protect both chat and usage; baseline login keeps its secure cookie', async t => {
  const {request, model, upstream} = fixture(t);
  assert.equal((await request('ask-cellar/usage', {token: ''})).status, 401);
  assert.equal((await request('ask-cellar/usage', {token: 'unrecognized'})).status, 401);
  assert.equal((await request('ask-cellar/usage', {origin: 'https://example.com'})).status, 403);
  assert.equal((await request('ask-cellar', {method: 'POST', origin: ''})).status, 403);
  assert.equal((await request('ask-cellar/usage', {method: 'OPTIONS'})).status, 204);
  const login = await request('login', {method: 'POST', token: '', body: {password: 'fixture password'}});
  assert.equal(login.status, 200);
  assert.equal(login.headers.get('Access-Control-Allow-Origin'), SITE);
  assert.equal(login.headers.get('Set-Cookie'), cookie + '; Path=/; Secure; HttpOnly; SameSite=None; Partitioned');
  assert.deepEqual(upstream, [['GET', '/api/inventory'], ['POST', '/api/login']]);
  assert.equal(model.length, 0);
});

test('Rutherford lookup and dinner pairing use fresh on-hand matches, with server counts and bottle links', async t => {
  const {ask, request, upstream, model} = fixture(t);
  const lookupResponse = await ask('How many Rutherford bottles do I have, and where are they?');
  assert.equal(lookupResponse.status, 200);
  const lookup = await lookupResponse.json();
  assert.equal(lookup.matches.totalBottles, 4);
  assert.deepEqual(lookup.matches.locations, [{location: 'Wine Fridge · Top', quantity: 3}, {location: 'Rack', quantity: 1}]);
  assert.deepEqual(lookup.matches.bottles.map(wine => wine.id), ['W-A', 'W-B']);
  assert.equal(lookup.matches.bottles[0].url, SITE + '/wine-rack/#wine=W-A');
  const pairing = await ask('Pick a Cab Franc I actually own for dinner, and tell me where to grab it.');
  assert.equal(pairing.status, 200);
  const recommendation = await pairing.json();
  assert.deepEqual(recommendation.picks, ['W-D']);
  assert.equal(recommendation.matches.bottles[0].shelf, 'Bottom');
  assert.deepEqual(upstream, [['GET', '/api/inventory'], ['GET', '/api/inventory']]);
  assert.equal(model.length, 8);
  assert(model.every(args => !JSON.stringify(args).includes('Private')));
  assert(model.every(args => args.tools.length === 1 && args.tools[0].name === 'search_inventory'));

  const response = await request('ask-cellar/usage');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const usage = await response.json();
  assert.deepEqual(usage, {budget: BUDGET, spent: 3_780_000, reserved: 0, remaining: BUDGET - 3_780_000});
  assert.equal(model.length, 8);
});

test('Ask My Cellar sees sizes and distinct locations for matching vintages and can count magnums', async t => {
  const inventory = [
    {...wines[0], size:'750 mL'},
    {...wines[0], id:'large', size:'1.5 L', quantity:1, location:'Closet'},
    {...wines[2], size:'1.5 L'},
  ];
  const plan = {groupBy:'size'};
  const {ask, model} = fixture(t, {inventory, plan});
  const response = await ask('What sizes of Rutherford do I own?');
  assert.equal(response.status, 200);
  const result = JSON.parse(model.at(-1).input.at(-1).output);
  assert.deepEqual(result.breakdown.groups, [{label:'750 mL',quantity:3},{label:'1.5 L',quantity:1}]);
  assert.deepEqual(result.bottles.map(w=>[w.size,w.location]), [['750 mL','Wine Fridge'],['1.5 L','Closet']]);
  plan.query = 'magnum';
  plan.groupBy = 'none';
  const {matches} = await (await ask('Where is my magnum?')).json();
  assert.equal(matches.totalBottles, 1);
  assert.equal(matches.bottles[0].id, 'large');
  assert.equal(JSON.parse(model.at(-1).input.at(-1).output).bottles[0].size, '1.5 L');
});

test('budget questions send only eligible prices and their sources through the model tool', async t => {
  const inventory = [
    {...wines[0], value: '$80.00', price: '$54.23', cost: 'Private'},
    {...wines[1], price: 90},
    {...wines[3], value: '$100.00', price: 50},
    {id: 'unknown', price: 'Private', quantity: 1},
  ];
  const plan = {query: '', priceBasis: 'available', maxUSD: 99.99, sort: 'cheapest'};
  const {ask, model} = fixture(t, {inventory, plan});
  const response = await ask('Which bottles are under $100, cheapest first?');
  assert.equal(response.status, 200);
  const {matches} = await response.json();
  const result = JSON.parse(model.at(-1).input.at(-1).output);
  assert.deepEqual(result.bottles.map(w => [w.id, w.priceUSD, w.priceSource]), [
    ['W-A', 80, 'currentValue'], ['W-B', 90, 'averagePurchase'],
  ]);
  assert.equal(result.prices.unknownBottles, 1);
  assert.equal(result.prices.outsideBudget, 2);
  assert.deepEqual(result.prices, matches.prices);
  assert.equal(matches.totalBottles, 4);
  assert.doesNotMatch(JSON.stringify(model), /Private|54\.23/);
});

test('invalid price plans stop before any inventory is sent', async t => {
  for (const plan of [{minUSD: 80, maxUSD: 50}, {minUSD: -1}, {maxUSD: '50'}, {priceBasis: 'notes'}]) {
    const {ask, model} = fixture(t, {plan});
    assert.equal((await ask('How much?')).status, 502);
    assert.equal(model.length, 2);
  }
});

test('the ledger rejects concurrent reservations over budget and keeps the account rate limit', async t => {
  const {mf, ask, model} = fixture(t);
  const namespace = await mf.getDurableObjectNamespace('CELLAR_USAGE');
  const stub = namespace.get(namespace.idFromName('wine-rack'));
  const reserve = id => stub.fetch('https://usage.internal/reserve', {
    method: 'POST', body: JSON.stringify({id: usageMonth() + ':' + id, amount: BUDGET - 100}),
  });
  const reservations = await Promise.all([reserve('a'), reserve('b')]);
  assert.deepEqual(reservations.map(result => result.status).sort(), [200, 402]);

  for (let i = 0; i < 5; i++) assert.equal((await ask('Rutherford')).status, 402);
  assert.equal((await ask('Rutherford')).status, 429);
  assert.equal(model.length, 5);
  assert(model.every(args => args.max_output_tokens === undefined));
});

test('a missing key disables the feature and a failed generation keeps its reservation', async t => {
  const missing = fixture(t, {key: ''});
  assert.equal((await missing.ask('Rutherford')).status, 503);
  assert.equal(missing.model.length, 0);
  const failed = fixture(t, {fetchModel: request => request.url.endsWith('/input_tokens')
    ? Response.json({input_tokens: 900})
    : Response.json({}, {status: 500})});
  assert.equal((await failed.ask('Rutherford')).status, 502);
  const usage = await (await failed.request('ask-cellar/usage')).json();
  assert.equal(usage.spent, 0);
  assert(usage.reserved > 0);
  assert.equal(usage.remaining, BUDGET - usage.reserved);
});

test('a casual sip and rich red follow-up get live, relevant bottle choices across the rack', async t => {
  const inventory = [
    ...Array.from({length: 24}, (_, i) => ({id: 'W-' + i, grape: 'Pinot Noir', color: 'Red', quantity: 1})),
    {id: 'white', name: 'Chardonnay', color: 'White', quantity: 2},
    {id: 'gone', name: 'Syrah', color: 'Red', quantity: 0},
    {id: 'merlot', producer: 'BDX', name: 'Merlot', grape: 'Merlot', year: '2023', color: 'Red',
      type: 'Still', region: 'Livermore Valley', quantity: 2, location: 'Rack', shelf: 'B',
      notes: 'Private', tastings: [{comment: 'Private'}], source: 'Private', price: 'Private'},
  ];
  const opening = 'Just for a late night sip';
  const followUp = 'A rich red';
  const {request, model, upstream} = fixture(t, {inventory, fetchModel(request, args) {
    if (request.url.endsWith('/input_tokens')) return Response.json({input_tokens: 1800});
    const usage = {input_tokens: 1800, output_tokens: 90};
    const red = args.input.some(item => item.content === followUp);
    if (args.tool_choice !== 'none') {
      const plan = {...lookupPlan, intent: 'recommend', color: red ? 'red' : 'any',
        prefer: red ? ['Syrah', 'Merlot', 'Cabernet Sauvignon'] : ['Chardonnay', 'Pinot Noir']};
      return Response.json({status: 'completed', usage, output: [
        {type: 'function_call', name: 'search_inventory', call_id: 'fixture-call', arguments: JSON.stringify(plan)},
      ]});
    }
    const {bottles} = JSON.parse(args.input.at(-1).output);
    const pick = bottles[0];
    const answer = red ? `For a rich sip, try the ${pick.vintage} ${pick.producer} ${pick.name} from ${pick.location} · ${pick.shelf}.`
      : `Try the ${pick.name} on its own.`;
    return Response.json({status: 'completed', usage, output: [{type: 'message', content: [{
      type: 'output_text', text: JSON.stringify({answer, picks: [pick.id, 'gone', pick.id]}),
    }]}]});
  }});
  const messages = [{role: 'user', content: opening}];
  const send = async () => {
    const response = await request('ask-cellar', {method: 'POST', body: {messages}});
    assert.equal(response.status, 200);
    return response.json();
  };
  const first = await send();
  assert.deepEqual(first.picks, ['white']);
  assert.equal(first.matches.totalBottles, 28);
  messages.push({role: 'assistant', content: first.answer}, {role: 'user', content: followUp});
  const second = await send();
  assert.deepEqual(upstream, [['GET', '/api/inventory'], ['GET', '/api/inventory']]);
  assert.equal(model.length, 8);
  assert.deepEqual(model[5].input, messages);
  assert.deepEqual(second.picks, ['merlot']);
  assert.match(second.answer, /2023 BDX Merlot from Rack · B/);
  assert.equal(second.matches.totalBottles, 26);
  assert.equal(second.matches.bottles[0].url, SITE + '/wine-rack/#wine=merlot');

  const final = model.at(-1);
  const result = JSON.parse(final.input.at(-1).output);
  assert.equal(result.bottles.length, 20);
  assert(result.bottles.every(bottle => bottle.color === 'Red' && bottle.quantity > 0));
  assert.equal(result.bottles[0].region, 'Livermore Valley');
  assert.equal(result.bottles[0].type, 'Still');
  const picks = final.text.format.schema.properties.picks;
  assert.equal(picks.minItems, 1);
  assert.deepEqual(picks.items.enum, result.bottles.map(bottle => bottle.id));
  assert(!JSON.stringify(model).includes('Private'));
});

test('unsupported breakdowns are rejected before sending any inventory to the model', async t => {
  const {ask, model} = fixture(t, {fetchModel(request) {
    if (request.url.endsWith('/input_tokens')) return Response.json({input_tokens: 900});
    return Response.json({
      status: 'completed', usage: {input_tokens: 900, output_tokens: 50},
      output: [{type: 'function_call', name: 'search_inventory', call_id: 'fixture-call',
        arguments: JSON.stringify({...lookupPlan, groupBy: 'notes'})}],
    });
  }});
  const response = await ask('Group my wines by note');
  assert.equal(response.status, 502);
  assert.equal(model.length, 2);
  assert(!JSON.stringify(model).includes('Private'));
});

function historyFixture() {
  const event = {wineId:'W-A', title:'Test Winery Rutherford', date:'11/12/2025', type:'Consume', quantity:'1'};
  return {
    transactions: [
      {...event, details:{'Transaction ID':'002', Notes:'Private receipt'}},
      {...event, details:{'Transaction ID':'001'}},
    ],
    tastings: [{...event, type:'Tasting', quantity:'', details:{'Tasting Notes':'Fresh cherry'}}],
  };
}

test('history notes stay on their own events, appear in the rack and help recall a wine', async t => {
  const history = historyFixture();
  const plan = {query:'', notes:'history', noteQuery:'velvet'};
  const {request, ask, model, upstream} = fixture(t, {history, plan});
  const read = async () => (await request('history')).json();
  const initial = await read();
  const id = initial.transactions[0].entryId;
  const tasting = initial.tastings[0].entryId;
  assert.equal(new Set([id, tasting, initial.transactions[1].entryId]).size, 3);
  const write = (entryId, text, revision = 0) => request('history/note', {
    method:'POST', body:{entryId, text, revision, wineId:'W-B'},
  });
  const response = await write(id, '  Velvet finish with dark fruit  ');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const {note} = await response.json();
  assert.equal(note.wineId, 'W-A');
  assert.equal(note.text, 'Velvet finish with dark fruit');
  assert.equal(note.revision, 1);
  assert.deepEqual((await (await write(id, note.text)).json()).note, note);
  assert.equal((await write(tasting, 'Unrelated memory')).status, 200);
  history.transactions.unshift({...history.transactions[0], details:{'Transaction ID':'003'}});
  const reloaded = await read();
  assert.equal(reloaded.transactions[0].personalNote, undefined);
  assert.equal(reloaded.transactions[1].personalNote.text, note.text);
  assert.equal(reloaded.transactions[1].details.Notes, 'Private receipt');
  assert.equal(reloaded.transactions[2].personalNote, undefined);
  assert.equal(reloaded.tastings[0].personalNote.text, 'Unrelated memory');
  assert.equal(reloaded.tastings[0].details['Tasting Notes'], 'Fresh cherry');
  const rack = (await (await request('inventory')).json()).wines;
  assert.equal(rack[0].historyNotes.length, 2);
  assert.equal(rack[0].quantity, 3);
  assert.deepEqual(rack[1].historyNotes, []);
  assert.equal((await ask('What did I describe as velvet?')).status, 200);
  const result = JSON.parse(model.at(-1).input.at(-1).output);
  assert.equal(result.bottles.length, 1);
  assert.equal(result.bottles[0].noteMatches[0].excerpt, note.text);
  assert.equal(result.bottles[0].noteMatches[0].date, history.transactions[0].date);
  assert.doesNotMatch(JSON.stringify(model), /Private|Unrelated memory|Fresh cherry|Transaction ID/);
  plan.notes = 'none';
  plan.noteQuery = '';
  assert.equal((await ask('How many wines?')).status, 200);
  assert.doesNotMatch(JSON.stringify(model.slice(-4)), /Velvet|Unrelated memory/);
  assert.equal((await write(id, 'New impression', 1)).status, 200);
  assert.equal((await write(id, 'Stale opinion', 1)).status, 409);
  assert.equal((await read()).transactions[1].personalNote.text, 'New impression');
  assert.equal((await write(id, '', 2)).status, 200);
  assert.equal((await write(id, 'Old draft', 0)).status, 409);
  assert.deepEqual((await read()).transactions[1].personalNote, {text:'', revision:3});
  assert.equal((await (await request('inventory')).json()).wines[0].historyNotes.length, 1);
  assert(upstream.every(([method, path]) => method === 'GET' && ['/api/history','/api/inventory'].includes(path)));
});

test('notes require the existing login, origin, a real event and valid text but no model access', async t => {
  const {request, model} = fixture(t, {key:'', history:historyFixture()});
  const {entryId} = (await (await request('history')).json()).tastings[0];
  const edit = (fields, options = {}) => request('history/note', {
    method:'POST', body:{entryId, revision:0, text:'Good with lamb', ...fields}, ...options,
  });
  assert.equal((await edit({}, {origin:''})).status, 403);
  assert.equal((await edit({}, {origin:'https://example.org'})).status, 403);
  assert.equal((await edit({}, {token:''})).status, 401);
  assert.equal((await edit({}, {token:'invalid'})).status, 401);
  assert.equal((await edit({entryId:'unrelated'})).status, 409);
  assert.equal((await edit({text:'x'.repeat(2001)})).status, 400);
  assert.equal((await edit({text:'x'.repeat(19000)})).status, 413);
  assert.equal((await edit({text:[]})).status, 400);
  assert.equal((await edit({revision:-1})).status, 400);
  const writes = await Promise.all([edit({}), edit({text:'Second draft'})]);
  assert.deepEqual(writes.map(r => r.status).sort(), [200,409]);
  assert.equal(model.length, 0);
});
