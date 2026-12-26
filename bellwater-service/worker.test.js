import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {convertV4MiniflareOptions, Miniflare, Response} from 'miniflare';

const SITE = 'https://www.joshcodes.ai';
const APEX = 'https://joshcodes.ai';
const IP = '192.0.2.12';
const PASSWORD = 'fixture password';
const CELLAR_COOKIE = 'cellar_session=fixture-only';
const town = seed => JSON.stringify({seed, age: {results: {}}});
const data = {'bellwater.age1.1': town(17)};
const cookie = res => res.headers.get('Set-Cookie')?.split(';')[0];

function fixture(t) {
  const upstream = [];
  const mf = new Miniflare(convertV4MiniflareOptions({
    name: 'bellwater-test',
    compatibilityDate: '2026-10-23',
    cf: false,
    modules: [{type:'ESModule', path:fileURLToPath(new URL('worker.js', import.meta.url))}],
    durableObjects: {VAULT: {className: 'BellwaterVault', useSQLite: true}},
    serviceBindings: {
      async CELLAR(request) {
        const body = await request.json();
        upstream.push({
          method: request.method, url: request.url, body,
          origin: request.headers.get('Origin'), ip: request.headers.get('CF-Connecting-IP'),
          cookie: request.headers.get('Cookie'), auth: request.headers.get('Authorization'),
        });
        if (body.password !== PASSWORD) return Response.json({ok:false}, {status:401});
        return Response.json({ok:true}, {headers: {'Set-Cookie': CELLAR_COOKIE + '; Secure; HttpOnly; Path=/'}});
      },
    },
    outboundService() { assert.fail('Only the local CELLAR service binding may be contacted'); },
  }));
  t.after(() => mf.dispose());

  function request(route, {origin = SITE, body, raw, session, authorization,
    method = body === undefined && raw === undefined ? 'GET' : 'POST', type = 'application/json'} = {}) {
    return mf.dispatchFetch('https://bellwater.joshcodes-ai.workers.dev/api/' + route, {
      method,
      headers: {
        'CF-Connecting-IP': IP,
        ...(origin && {Origin: origin}),
        ...(method === 'POST' && {'Content-Type': type}),
        ...(session && {Cookie: session}),
        ...(authorization && {Authorization: authorization}),
      },
      body: raw ?? JSON.stringify(body),
    });
  }
  async function login() {
    const probe = await request('save');
    assert.equal(probe.status, 401);
    assert.ok(cookie(probe));
    const res = await request('login', {session: cookie(probe), body:{password:PASSWORD}});
    assert.equal(res.status, 200);
    const session = cookie(res);
    assert.ok(session && session !== cookie(probe));
    return {session, res};
  }
  return {request, login, upstream};
}

test('Only the two site origins may use the API and rejected calls never reach Wine Rack', async t => {
  const {request, upstream} = fixture(t);
  for (const origin of [SITE, APEX]) {
    const preflight = await request('save', {origin, method:'OPTIONS'});
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin);
    assert.equal(preflight.headers.get('Access-Control-Allow-Credentials'), 'true');
  }
  for (const origin of ['', 'null', 'https://example.com', 'http://www.joshcodes.ai']) {
    const res = await request('login', {origin, body:{password:PASSWORD}});
    assert.equal(res.status, 403);
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), null);
    assert.equal((await request('save', {origin})).status, 403);
  }
  assert.equal((await request('save', {body:{revision:0, data}})).status, 401);
  assert.equal((await request('inventory')).status, 404);
  assert.equal((await request('login', {body:{password:PASSWORD}, type:'text/plain'})).status, 415);
  assert.equal((await request('login', {raw:'{'})).status, 400);
  assert.deepEqual(upstream, []);
});

test('Login forwards only the password, sets an independent cookie and supports revocation', async t => {
  const {request, login, upstream} = fixture(t);
  const rejected = await request('login', {body:{password:'wrong'}});
  assert.equal(rejected.status, 401);
  assert.equal((await rejected.json()).token, undefined);
  const {session, res} = await login();
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), SITE);
  assert.match(res.headers.get('Set-Cookie'), /HttpOnly/i);
  assert.match(res.headers.get('Set-Cookie'), /Secure/i);
  assert.doesNotMatch(res.headers.get('Set-Cookie'), /cellar_session|fixture-only/);
  const start = await res.json();
  assert.equal(start.token, undefined);
  assert.equal(start.revision, 0);
  assert.equal(start.data, null);
  const get = await request('save', {session});
  assert.equal(get.status, 200);
  assert.equal(get.headers.get('Cache-Control'), 'no-store');
  assert.equal((await get.json()).data, null);
  assert.equal((await request('save', {session:CELLAR_COOKIE})).status, 401);
  assert.ok((await request('logout', {session, body:{}})).ok);
  assert.equal((await request('save', {session})).status, 401);
  assert.equal((await request('save', {session, body:{revision:0, data}})).status, 401);
  assert.deepEqual(upstream, ['wrong', PASSWORD].map(password => ({
    method:'POST', url:'https://wine-rack.joshcodes-ai.workers.dev/api/login',
    body:{password}, origin:SITE, ip:IP, cookie:null, auth:null,
  })));
});

test('A browser blocking the probe cookie can use and revoke a tab-only token', async t => {
  const {request, upstream} = fixture(t);
  const login = await request('login', {origin:APEX, body:{password:PASSWORD}});
  assert.equal(login.status, 200);
  const {token} = await login.json();
  assert.ok(token && !token.includes('fixture-only'));
  const auth = {origin:APEX, authorization:'Bearer ' + token};
  assert.equal((await request('save', auth)).status, 200);
  assert.ok((await request('logout', {...auth, body:{}})).ok);
  assert.equal((await request('save', auth)).status, 401);
  assert.equal(upstream.length, 1);
  assert.equal(upstream[0].origin, APEX);
});

test('Concurrent devices cannot overwrite a newer save, and logging out leaves the other session intact', async t => {
  const {request, login, upstream} = fixture(t);
  const a = await login(), b = await login();
  assert.notEqual(a.session, b.session);
  const saves = [data, {'bellwater.age1.1':town(32)}];
  const results = await Promise.all([a,b].map(({session}, i) =>
    request('save', {session, body:{revision:0, data:saves[i]}})));
  assert.deepEqual(results.map(res => res.status).sort(), [200,409]);
  const winner = results.findIndex(res => res.ok);
  assert.equal((await results[winner].json()).revision, 1);
  const first = await (await request('save', {session:b.session})).json();
  assert.equal(first.revision, 1);
  assert.deepEqual(first.data, saves[winner]);
  // A retried background flush can arrive after the browser has navigated.
  // It must not create another write, even with the previous revision.
  for (const revision of [0,1]) {
    const retry = await request('save', {session:a.session, body:{revision, data:first.data}});
    assert.equal(retry.status, 200);
    const unchanged = await retry.json();
    assert.equal(unchanged.revision, 1);
    assert.equal(unchanged.stamp, first.stamp);
  }
  await request('logout', {session:a.session, body:{}});
  const all = {'bellwater.profile':'2'};
  for (const suffix of ['', '.second']) {
    all['bellwater.age1.1' + suffix] = town(suffix ? 67 : 17);
    for (const key of ['belfry.4','powerhouse.story.1','powerhouse.1']) {
      all['bellwater.' + key + suffix] = JSON.stringify({mode:'fight',orders:[]});
    }
  }
  const write = await request('save', {session:b.session, body:{revision:1, data:all}});
  assert.equal(write.status, 200);
  assert.equal((await write.json()).revision, 2);
  const restored = await (await login()).res.json();
  assert.equal(restored.revision, 2);
  assert.deepEqual(restored.data, all);
  assert.equal(upstream.length, 3);
});

test('Reject malformed revisions, storage keys and JSON without changing the last good revision', async t => {
  const {request, login, upstream} = fixture(t);
  const {session} = await login();
  const send = body => request('save', {session, body});
  assert.ok((await send({revision:0, data})).ok);
  for (const revision of [-1, '1', 1.5, null]) assert.equal((await send({revision, data})).status, 400);
  for (const invalid of [
    null, [], {...data, 'other.app':'{}'}, {...data, 'bellwater.auth':'{}'},
    {...data, 'bellwater.profile':'3'}, {...data, 'bellwater.belfry.4':'{'},
    {'bellwater.age1.1':{seed:1}}, {'bellwater.age1.1':'null'},
  ]) assert.equal((await send({revision:1, data:invalid})).status, 400);
  const end = await (await request('save', {session})).json();
  assert.equal(end.revision, 1);
  assert.deepEqual(end.data, data);
  assert.equal(upstream.length, 1);
});
