import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {convertV4MiniflareOptions, Miniflare, Response} from 'miniflare';
import {BUDGET, usageMonth} from './usage.js';

const SITE = 'https://www.joshcodes.ai';
const WORKER = 'https://ask-cellar.joshcodes-ai.workers.dev';
const cookie = 'cellar_session=fixture';
const wines = [
  {id: 'W-A', name: 'Rutherford', producer: 'Test Winery', year: '2022', quantity: 3, location: 'Wine Fridge', shelf: 'Top', notes: 'Private'},
  {id: 'W-B', name: 'Rutherford', producer: 'Test Winery', year: '2021', quantity: 1, location: 'Rack'},
  {id: 'W-C', name: 'Rutherford', producer: 'Test Winery', year: '2020', quantity: 0, location: 'Past'},
  {id: 'W-D', name: 'Estate Reserve', producer: 'Test Winery', grape: 'Cabernet Franc', year: '2023', quantity: 2, location: 'Wine Fridge', shelf: 'Bottom'},
];

function fixture(t, {key = 'fixture-key', fetchModel} = {}) {
  const upstream = [];
  const model = [];
  const mf = new Miniflare(convertV4MiniflareOptions({
    name: 'ask-cellar-test',
    modulesRoot: fileURLToPath(new URL('.', import.meta.url)),
    modules: ['worker.js', 'cellar.js', 'usage.js'].map(name => ({
      type: 'ESModule', path: fileURLToPath(new URL(name, import.meta.url)),
    })),
    compatibilityDate: '2026-10-30',
    durableObjects: {CELLAR_USAGE: {className: 'CellarUsage', useSQLite: true}},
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
        return Response.json({wines});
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
          arguments: JSON.stringify({query: pairing ? 'Cab Franc' : 'Rutherford'})}],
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
