import {askCellar, CellarError} from './cellar.js';
import {usageLedger} from './usage.js';
export {CellarUsage} from './usage.js';

const CELLAR_ORIGIN = 'https://wine-rack.joshcodes-ai.workers.dev';
const SITE_ORIGINS = ['https://www.joshcodes.ai', 'https://joshcodes.ai'];
const ROUTES = new Map([
  ['/api/login', 'POST'], ['/api/logout', 'POST'], ['/api/inventory', 'GET'],
  ['/api/history', 'GET'], ['/api/stock', 'POST'],
  ['/api/ask-cellar', 'POST'], ['/api/ask-cellar/usage', 'GET'],
]);

function upstream(env, request, path, origin, forwardBody = false) {
  const headers = new Headers({Origin: origin || SITE_ORIGINS[0]});
  for (const name of ['Cookie', 'Content-Type']) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  // Preserve the platform-supplied client address for the existing login rate limit.
  if (request.headers.has('CF-Connecting-IP')) {
    headers.set('CF-Connecting-IP', request.headers.get('CF-Connecting-IP'));
  }
  return env.CELLAR.fetch(new Request(new URL(path, CELLAR_ORIGIN), {
    method: forwardBody ? request.method : 'GET',
    headers,
    body: forwardBody ? request.body : null,
    duplex: 'half',
    redirect: 'manual',
    signal: AbortSignal.timeout(forwardBody ? 70_000 : 22_000),
  }));
}

function withHeaders(response, origin) {
  const headers = new Headers(response.headers);
  headers.delete('Access-Control-Allow-Origin');
  headers.delete('Access-Control-Allow-Credentials');
  if (origin) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Credentials', 'true');
  }
  headers.set('Vary', 'Origin');
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  return new Response(response.body, {status: response.status, headers});
}

function error(status, message) {
  return Response.json({error: message}, {status});
}

async function getMessages(request) {
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') {
    throw new CellarError(415, 'Send a JSON question.');
  }

  let body;
  try {
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    let raw = '';
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 18_000) {
        void reader.cancel();
        throw new CellarError(413, 'This conversation is too large.');
      }
      raw += decoder.decode(value, {stream: true});
    }
    body = JSON.parse(raw + decoder.decode());
  } catch (failure) {
    if (failure instanceof CellarError) throw failure;
    throw new CellarError(400, 'Send a valid JSON question.');
  }

  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length > 5 || messages.length % 2 !== 1
    || !messages.every((item, index) => item?.role === (index % 2 ? 'assistant' : 'user')
      && typeof item.content === 'string' && item.content.trim() && item.content.length <= 2000)) {
    throw new CellarError(400, 'Enter a question of up to 2,000 characters.');
  }
  return messages.map(({role, content}) => ({role, content: content.trim()}));
}

async function route(request, env, origin) {
  const path = new URL(request.url).pathname;
  const method = ROUTES.get(path);
  if (!method) return error(404, 'This endpoint does not exist.');
  if (request.method === 'OPTIONS') {
    return new Response(null, {status: 204, headers: {
      'Access-Control-Allow-Methods': method,
      'Access-Control-Allow-Headers': 'Content-Type',
    }});
  }
  if (request.method !== method) return error(405, 'This method is not supported.');

  if (!path.startsWith('/api/ask-cellar')) {
    const response = await upstream(env, request, path, origin, method === 'POST');
    if (response.status >= 300 && response.status < 400) return error(502, 'The cellar unexpectedly redirected.');
    const cookies = response.headers.getSetCookie();
    if (cookies.length === 0) return response;
    const headers = new Headers(response.headers);
    headers.delete('Set-Cookie');
    for (const cookie of cookies) {
      // Forward upstream session cookies from the gateway's host with their flags intact.
      headers.append('Set-Cookie', cookie.replace(/;\s*Domain=[^;]+/gi, ''));
    }
    return new Response(response.body, {status: response.status, headers});
  }

  if (!request.headers.has('Cookie')) return error(401, 'Enter the cellar password to continue.');
  const inventory = await upstream(env, request, '/api/inventory', origin);
  if (inventory.status === 401 || inventory.status === 403) {
    return error(401, 'Enter the cellar password to continue.');
  }
  if (!inventory.ok) return error(502, 'The live cellar inventory could not be loaded.');
  if (!env.OPENAI_API_KEY) return error(503, 'Ask My Cellar is waiting for its API key.');

  const ledger = usageLedger(env);
  if (method === 'GET') {
    await inventory.body?.cancel();
    return ledger('status');
  }

  const messages = await getMessages(request);
  const {wines} = await inventory.json();
  if (!Array.isArray(wines)) return error(502, 'The live cellar inventory could not be read.');

  // The existing password login represents one cellar account across devices.
  const admission = await ledger('admit', {user: 'cellar-owner'});
  if (admission.status === 429) return error(429, 'You can ask five questions per minute. Try again shortly.');
  if (admission.status === 402) return error(402, 'The cellar has reached its $5 API allowance.');
  if (!admission.ok) return error(503, 'Usage tracking is temporarily unavailable.');

  return Response.json(await askCellar({key: env.OPENAI_API_KEY, ledger, messages, wines}));
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (origin && !SITE_ORIGINS.includes(origin)) {
      return withHeaders(error(403, 'This site cannot access the cellar.'), null);
    }
    // Browser cross-origin writes must include an allowlisted Origin.
    if (!origin && request.method === 'POST') {
      return withHeaders(error(403, 'The cellar site origin is required.'), null);
    }
    try {
      return withHeaders(await route(request, env, origin), origin);
    } catch (failure) {
      const response = failure instanceof CellarError
        ? error(failure.status, failure.message)
        : error(502, 'Ask My Cellar could not complete the request. Try again shortly.');
      return withHeaders(response, origin);
    }
  },
};
