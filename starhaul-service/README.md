# Starhaul

The static client lives at `/starhaul/` on joshcodes. Guests play a separate browser-local game. Registered pilots share one persistent galaxy on the Starhaul Worker and D1 database. Account progress starts fresh and cannot be imported from a guest save.

## Local play

Use Node 24 and run `npm ci` at the repository root. Apply the local schema once, then start each server in its own terminal.

```sh
npx wrangler d1 migrations apply starhaul --config starhaul-service/wrangler.jsonc --local
npx wrangler dev --config starhaul-service/wrangler.jsonc --local --port 8787 --var LOCAL:true
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [the local game](http://localhost:3000/starhaul/). The localhost client contacts the local Worker. Two browser profiles let you test shared markets and bounties with different pilots. Run `node --test starhaul/*.test.js starhaul-service/*.test.js` for game, authentication and concurrency tests.

## Deployment and state

The homepage and browser assets publish via GitHub Pages. For changes to the server or shared rules, apply any new D1 migrations and deploy the Worker before publishing the client.

```sh
npx wrangler d1 migrations apply starhaul --config starhaul-service/wrangler.jsonc --remote
npx wrangler deploy --config starhaul-service/wrangler.jsonc
```

The Worker accepts the joshcodes origins. The production binding must keep LOCAL unset. The browser stores an opaque session token. The server stores its digest, expiring sessions after 30 days. Callsigns and ranks are public in-game. Starhaul does not collect email addresses. Recovery uses personal backup codes or a code from the game owner.

Players send actions with a saved version. D1 commits the pilot and world in one conditional batch. A concurrent edit returns a conflict so the client can fetch new quotes. Bounty claims also require the wanted ship to be in the same frontier sector at commit, including when parked offline. The server uses UTC for daily turns, colony income and stock recovery.

The shared economy, colony and career records currently use a single world row, designed for small groups. Monitor D1 row size and write conflicts before scaling to a large public audience. Preserve the sector numbering, initial random seed and generation order when changing the layout. Player saves and colony locations depend on those IDs.

## Pilot recovery

Apply migration `0003.sql` before deploying this Worker. It adds a table for recovery code digests and leaves existing pilots, sessions and game state untouched.

- At registration and after each successful reset, save the five personal backup codes in a password manager. They appear once. A single code lets someone set a new password, so keep the entire set private.
- Existing players who know their password can select their callsign, open **Backup codes** and confirm the password to generate a new set. Generating a set retires all earlier personal codes.
- If locked out, choose **Log in → Forgot password?**. If still signed in, select your callsign and **Reset password**. Enter one code and a new password, save the replacement codes and log in again. Resetting signs that pilot out on all devices and retires all previous codes. Game progress stays intact.
- Without a backup code, ask the owner privately. The owner should verify the person through a trusted channel outside the game. A callsign alone is public information. In the [owner console](https://www.joshcodes.ai/starhaul/control/), use **Pilot account recovery**, confirm the callsign and select **Issue code**. The owner can also issue a code for their own pilot. Deliver only the temporary code, never the owner key. Avoid posting it on the BBS.
- Each owner-issued code expires after 15 minutes. Issuing another replaces the earlier temporary code for that callsign. **Clear display** hides it. **Revoke code** invalidates it. Issuing or revoking alone does not change the password or sign anyone out.

The Worker checks the code, replaces the verifier, revokes sessions and rotates codes in a single conditional D1 batch. Codes never go in game logs, world saves or season archives. The universe reset is unrelated to login recovery.

## Corporations and the BBS

From **BBS → Manage**, registered pilots can create a corporation or accept an invitation. A leader can invite pilots by callsign, transfer leadership and offer or accept alliances. A galaxy supports 32 corporations with up to 16 members and 8 direct allies each. The public board, corporation boards, bilateral alliance boards and private pilot mail share a rolling archive of 200 messages. Replies stay within the thread’s audience. Ending an alliance deletes that pair’s board. Disbanding deletes the corporation’s boards. Messages are plain text, up to 360 characters plus a 60-character subject, with a three-second posting interval.

Map sharing starts off. **Share my map** makes the pilot’s own discoveries visible to their corporation and its direct allies. Shared sectors can be used for routing. A pilot must still visit a sector to earn survey credit and keep the chart entry after access ends. The server checks current membership when pilots use shared charts, upgrade a friendly colony or deploy defenses. Helpers pay from their own ships and the founder receives reports in **Log**. Only founders can collect income, load provisions, recall defenses or change fighter production. Allies cannot raid, bombard or hunt each other.

## Seed torpedoes and farms

The galaxy rolls the class of a new planet from the sector and a private world seed. Existing planets default to Class M. Watch the launch or skip to the result, then use **Replay formation** on the planet panel to see it again. No supplies are consumed on replay.

| Class | Chance | Hours per provision per farm | Storage | Specialization |
| --- | ---: | ---: | ---: | --- |
| M · Temperate | 35% | 4 | 18 | Original growth, industry and treasury |
| G · Garden | 20% | 2 | 24 | Highest food production |
| F · Forge | 18% | 8 | 12 | A working factory adds 1 credit per 100 residents per cycle |
| O · Ocean | 15% | 3 | 18 | Each farm adds one extra settler per cycle |
| I · Glacial | 12% | 8 | 30 | An extra 250 credits of treasury capacity |

Farms produce provisions while pilots are offline, up to local storage capacity. Bombardment halves farm production during the disruption. Founders can load available provisions up to their cargo limit and use them to trade, build farms or settle other planets.

## Frontier industry

See the [frontier playtest and research notes](FRONTIER.md) for balance results and future ideas. Planet owners can enable fighter production once they build a factory. A fighter costs 200 credits of output. A full garrison pauses the line until space opens up.

Only colonies with at least 250 settlers and a factory can be bombarded. A strike costs 6,000 credits, eight turns and hull. It can displace up to 20% of settlers and halve production for up to 108 cycles. It grants the colony 72 hours of protection against bombardment and six hours of protection against raids. Normal growth, provisions and ferry deliveries can replace displaced settlers. Facilities and ownership survive.

Build up to three independent outposts per pilot. Frontier belts support asteroid mines and frontier ports support trading posts. Mine inventory and civilian ship locations advance from the server clock. Player listings and cash balances persist in the shared world. Each civilian ship accepts a single sale per stop. These features require no migration or reset.

## Planet defenses

In orbit, select **Planets**, visit your colony and choose **Manage defenses**. The server resolves defenses on a deliberate treasury raid or bombardment even when the founder is logged out. Fighters and citadel levels are permanent. One mine fires if the permanent defense would let the attacking ship through. The preview uses the same rules as the server. The server rejects a changed hull cost or payout before taking turns, cash or mines.

The six-hour raid shield, treasury and mine inventory persist together on the planet. The last 20 battle reports per founder live in the shared world and are returned only to that founder. Older colonies use their saved citadel level and begin with no fighters or mines. This update requires no migration or reset.

Run `node --test starhaul/defenses.test.js starhaul-service/worker.test.js` for the 21-day raid scenario, a founder logging out and back in, and concurrent raids and collections.

## Owner console

Open `/starhaul/control/` and paste the private owner key. It stays in memory until the page closes or you lock the console. Keep the key outside source control and share only the game URL with other pilots. To rotate a lost key, generate 32 secure random bytes encoded as 64 lowercase hexadecimal characters. In D1, replace the digest on row 1 of the control table with the lowercase SHA-256 hex digest of that ASCII key without a trailing newline. Only the digest belongs in D1.

Reset only when the group has agreed to a fresh session. Check the summary, choose **Review reset**, check the agreement box, type the displayed session-specific phrase, then select **Archive and reset**. The server atomically saves the previous world in `season_archive` and the ships and charts in `pilot_archive`, with no password or session tokens. It advances the session number, preserves accounts and invalidates pending actions against old saves. The archive list is read-only. There is no automatic reset or one-click restore.
