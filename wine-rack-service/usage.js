// Integer nanodollars avoid rounding errors across requests.
export const BUDGET = 5_000_000_000;
const RATE_LIMIT = 5;
export const usageMonth = () => new Date().toISOString().slice(0, 7);

function meter(state) {
  const {spent = 0, reserved = 0} = state;
  return {budget: BUDGET, spent, reserved, remaining: Math.max(0, BUDGET - spent - reserved)};
}

export class CellarUsage {
  constructor(ctx) {
    this.storage = ctx.storage;
  }

  async fetch(request) {
    const operation = new URL(request.url).pathname;
    if (operation === '/status') {
      return Response.json(meter(await this.storage.get('usage:' + usageMonth()) ?? {}));
    }

    const {id, amount, user} = await request.json();
    return this.storage.transaction(async tx => {
      const period = 'usage:' + (id ? id.slice(0, 7) : usageMonth());
      const state = await tx.get(period) ?? {spent: 0, reserved: 0};
      if (operation === '/admit') {
        const key = 'rate:' + user;
        const now = Date.now();
        const previous = await tx.get(key);
        const window = previous && now - previous.startedAt < 60_000
          ? previous : {startedAt: now, count: 0};
        if (window.count >= RATE_LIMIT) return Response.json({}, {status: 429});
        if (meter(state).remaining === 0) return Response.json({}, {status: 402});
        await tx.put(key, {...window, count: window.count + 1});
      } else if (operation === '/reserve') {
        if (amount > meter(state).remaining) return Response.json({}, {status: 402});
        await tx.put('reservation:' + id, amount);
        state.reserved += amount;
        await tx.put(period, state);
      } else if (operation === '/settle') {
        const key = 'reservation:' + id;
        const reserved = await tx.get(key);
        if (reserved !== undefined) {
          state.reserved -= reserved;
          state.spent += amount;
          await tx.delete(key);
          await tx.put(period, state);
        }
      } else {
        return Response.json({}, {status: 404});
      }
      return Response.json(meter(state));
    });
  }
}

export function usageLedger(env) {
  const stub = env.CELLAR_USAGE.get(env.CELLAR_USAGE.idFromName('wine-rack'));
  return (operation, args) => stub.fetch('https://usage.internal/' + operation, args === undefined
    ? undefined
    : {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(args)});
}
