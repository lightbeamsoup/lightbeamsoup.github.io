# Bellwater design record

Keep DESIGN.md current when a Bellwater design decision changes. Distinguish decisions, provisional balance values, and implemented behavior. Include player-facing tradeoffs and what happens to existing saves. Update the next decisions as the campaign advances. The root project instructions continue to apply to git operations.

Bellwater development uses the `bellwater/game` branch in its own worktree. A push to that branch leaves the live site unchanged. For an authorized web release, start a clean release worktree at the latest `origin/main`, bring over the tested Bellwater commits and run `node bellwater/check-release.mjs`. Publish that checked commit to main with a fast-forward push. GitHub Pages rebuilds the whole site. The save service has its own deployment. See DESIGN.md under Publishing.
