# Starhaul frontier playtest

## Does industry still pay under bombardment?

Yes, in all five 21-day scenarios. Three rival pilots shared one target, a fully populated planet with level-three farms and factories. They checked for a strike every eight hours, alternating fully funded pirate flagships. They stayed in orbit and skipped attacks that the forecast showed would be intercepted. The founder collected on a fixed schedule.

The control planet had the same population, farms, citadel and collection schedule with no factories. It collected 18,144 credits. The last column measures the fraction of the extra income above that control retained under attack. Figures exclude initial building costs. The fighter production row includes the 1,400 credits of output needed to build seven fighters.

| Colony and collection schedule | Peace | Under attack | Income lost | Attacker spending | Factory advantage retained |
| --- | ---: | ---: | ---: | ---: | ---: |
| No defenses, hourly collection | 108,864 | 80,759 | 28,105 | 42,336 | 69% |
| Level 3 citadel, three visits daily | 108,864 | 92,869 | 15,995 | 43,232 | 82% |
| Level 3 citadel, daily collection | 39,900 | 39,900 | 0 | 43,232 | 100% |
| Level 3 citadel building fighters, three visits daily | 107,464 | 100,337 | 7,127 | 44,240 | 92% |
| Level 3 citadel, seven fighters and six mines, three visits daily | 108,864 | 108,864 | 0 | 0 | 100% |

Seven strikes cost 42,000 credits for bombs, plus repairs and 56 turns. The colony-wide 72-hour shield prevented 56 additional strikes. The unfortified colony lost 4,015 credits per hit on average. A 3,000-credit bomb would let attackers deny more income than they spent in that scenario. The 6,000-credit price keeps a strike expensive even if a friend later collects its 1,500-credit bounty.

Once-daily collection can conceal temporary losses because the treasury still fills. The fully defended row models deterrence. A committed attacker can spend a bomb to consume a mine, even if the strike is intercepted. After the mine supply runs out, that defense weakens. The test excludes ordinary treasury raids, travel, bounty hunting and active resupply.

Run `node starhaul-service/industry-balance.mjs` to reproduce. The scenario uses fixed starting assets and the shared game engine. The tests in `starhaul/industry.test.js` also verify intercepted strikes, ferry recovery, interrupted manufacturing and multi-day offline catch-up.

## How many roaming ships?

84 civilian ships advance once every three minutes. Five serve the seven core sectors, 17 serve sectors 8–91, and 62 cover deep space. Each follows connected routes even while all players are offline. They post small cargo requests, which one pilot can fill per stop. They do not take offline actions against players or empty trade posts.

A 21-day simulation sampled the galaxy once a minute. Over 30,240 samples, every sector saw traffic and no sector hosted more than two civilian ships at once. The average fraction of occupied sectors was 67.9% in the core, 19.3% in the inner frontier and 6.5% in deep space. Three- and four-pilot simulations with 756 jumps per pilot earned 88–1,562 credits per day in additional trading profit depending on route. Those figures subtract merchandise costs and exclude travel expenses.

Run `node starhaul-service/traffic-balance.mjs` to rerun both traffic tests. Run `node starhaul-service/balance.mjs 21 12 4` or replace 4 with 3 for the separate [baseline economy simulation](BALANCE.md).

## Research and next features

[Gary Martin’s interview with Break Into Chat](https://breakintochat.com/blog/2019/07/19/gary-martin-creator-tradewars-2002/) describes the reasons behind protected starting sectors, expensive wars, and the importance of trust and audit logs in corporations. [Gypsy’s archived player guide](https://www.thestardock.com/files/manuals/GypsysBigDummiesGuide.html) covers fighter production, player-built starports, alien traders, corporate assets, mail, probes and ship towing. The [planetary production guide](https://www.thestardock.com/files/ModernManual/05-planets-citadels-and-terraforming.md) describes fighters emerging from commodity production. Starhaul makes assembly a player-controlled share of industrial output. The bomb price, shields, mining sites and traffic schedules are Starhaul design choices.

For a small group playing at different times, I would prioritize the following.

1. **Shared logistics and dispatches.** Let a founder authorize one friend to restock mines or deliver cargo, with separate permissions for withdrawals. Record transfers and leave a note explaining what the next pilot needs to do.
2. **Survey probes.** Let a pilot spend a probe to scout a short route. Return dated sightings and incomplete information when defenses interrupt the flight. Keep first-discovery payouts for actual visits.
3. **Freight orders at player posts.** Let an owner reserve credits for a specific delivery. A friend can haul ore from a remote mine, see the payout before leaving, and complete the order while the owner is away.
