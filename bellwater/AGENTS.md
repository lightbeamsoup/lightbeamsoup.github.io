# Working on Bellwater

Start with [ARCHITECTURE.md](ARCHITECTURE.md) for entry points, state ownership and focused tests. Read the relevant sections of [DESIGN.md](DESIGN.md) or [CONNECTION.md](CONNECTION.md) for player intent. Keep the map current when entry points, ownership or test commands change. When a design decision changes, update DESIGN.md with player-facing tradeoffs, existing saves and next decisions. Distinguish implemented behavior from proposals and provisional balance values.

## Match verification to the change

- For documentation, check the diff, paths, links and any new commands. Skip gameplay tests for prose alone.
- For a small fix, run the affected tests and check the changed behavior. For interface changes, try the affected interaction and return path at the relevant screen size. Expand coverage if the change touches a shared component or a failure suggests wider impact.
- For features, work on independent rules, artwork and tests in parallel where useful. Agree on shared inputs first. Test the integrated path and the systems it affects. Use isolated sample saves and simulated sign-in. Check older and in-progress towns when changing stored data or replay.
- Run the full game suite for major changes to shared systems and once per release candidate. When publishing in the same turn, use the release check below for that full run. Repeat if the candidate or release base changes. Test the Worker separately when its contract changes.

## Publish only on request

Follow the root Git instructions. Work and commit locally on `bellwater/game`. Pushing that branch alone leaves the live site unchanged. Batch approved web changes in a clean release worktree at the latest fetched `origin/main`. Bring over only the relevant Bellwater commits. Run `node bellwater/check-release.mjs` from that worktree's root. Fast-forward `main` to the checked commit and verify the published page and changed assets. If another project lands first, refresh the base and recheck. GitHub Pages rebuilds the whole site. The save service has its own deployment.
