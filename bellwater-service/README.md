# Bellwater private saves

GitHub Pages serves the unlisted game at /bellwater/. The three pages start in account.js. The browser calls the bellwater Worker for sign-in, restoring the campaign, a batched checkpoint or sign-out. Static requests go directly to GitHub Pages. Wine Rack remains unchanged.

The only allowed upstream call is POST /api/login via the CELLAR service binding. The original service checks the existing password and applies its rate limiter. Bellwater sends no inventory request and uses no model or Sheets calls. The login represents one account. Sharing the Wine Rack password also shares this campaign. Neither the password nor a cellar session is stored in Bellwater.

VAULT is a single SQLite-backed Durable Object for this account. Random session IDs are stored as digests, with expiry checked on every use. Expired sessions are pruned on login. The browser normally uses a Secure, HttpOnly, partitioned cookie. In browsers that refuse this cookie the worker returns a separate tab session for sessionStorage. Authentication requires the exact site origin. Keep preview deployments disabled.

A save contains only the selected profile and the eight current slot keys. The request limit is 1.5 MiB. A checkpoint must match the last revision. Identical retries do not write. A unique client stamp reconciles a write acknowledged after navigation. Browser unload requests are best effort, especially over 60 KB. Cloud save status and Save now are available from the cloud button. There is no cron job or idle polling.

## Verification

From the repository root with Node 24 and locked dependencies installed, run

```sh
node --test --test-isolation=none bellwater/*.test.js
node --test --test-isolation=none bellwater-service/worker.test.js
npx wrangler deploy --dry-run --config bellwater-service/wrangler.jsonc
```

The Worker tests use a local Miniflare instance with a simulated service binding. To release backend changes, deploy the Worker before publishing the game with the existing GitHub Pages workflow. Use the existing Cloudflare account and preserve the VAULT binding and migration history.

```sh
npx wrangler deploy --config bellwater-service/wrangler.jsonc
```

A signed-out GET /api/save with the site Origin should return 401 and no campaign data. OPTIONS for the login route should allow the site. No game password or live save is needed for these probes.
