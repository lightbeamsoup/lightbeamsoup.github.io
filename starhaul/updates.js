import { versionRank } from "./version.js?v=13";
import { img } from "./ui.js";

// Newest first. The same entries power the unread briefing and Help → Update log.
export const releases = [
  {
    version: "2.4.0",
    title: "Planetary wormholes",
    changes: [
      [
        "raider",
        "Hunt the five",
        "Check Boss reports at ports or under Ranks. Defeat raiders for fresh leads. Each boss drops a wormhole pair.",
      ],
      [
        "citadel",
        "Connect your planets",
        "Spend a pair and 50,000 cr to link two level 3 citadels. The fee includes an automated drone that delivers the other half of the pair. You and your allies can cross in 3 turns.",
      ],
      [
        "defense-badge",
        "Defend against conquest",
        "A siege gives you 24 hours before a rival can take your planet and its endpoint. Check Log and deploy a fighter or mine to break the siege.",
      ],
    ],
  },
  {
    version: "2.3.0",
    title: "Trade planner",
    changes: [
      [
        "map-trade",
        "Plan before buying",
        "Open Trade → Trade routes to see what fits your budget and hold. Compare loads by profit per turn using your latest port reports.",
      ],
      [
        "cash",
        "Sell for max profit",
        "Under Sell, tap Max profit to sell the quantity shown immediately. Keep the rest for a better offer.",
      ],
    ],
  },
  {
    version: "2.2.0",
    title: "Cargo and routes",
    changes: [
      ["cargo", "See what you paid", "Open Cargo to see quantities, average cost per unit and free space."],
      [
        "map-trade",
        "Find the best buyers",
        "Rank ports by profit per turn using your latest reports. Tap a cargo row to filter. Mint pins mark the top three.",
      ],
      ["pilot", "Catch up on updates", "Find all versions in Help → Update log."],
    ],
  },
  {
    version: "2.1.0",
    title: "Trade history",
    changes: [
      [
        "cash",
        "Check profit before you sell",
        "Preview profit or loss as you change the quantity. Sales use your oldest cargo first.",
      ],
      [
        "post-badge",
        "Review your receipts",
        "Trade or Log → Trade history shows 60 ship trades and up to eight sales per live trading post.",
      ],
    ],
  },
  {
    version: "2.0.0",
    title: "The open frontier",
    changes: [
      [
        "map-hub",
        "Two star docks and 640 empty sectors",
        "Find the second dock in deep space. Buy supplies at either dock or at one of 12 military bases. Create planets to claim the frontier.",
      ],
      [
        "turns",
        "Fly on turns alone",
        "Spend 1–3 turns per jump. Wormholes cost one extra turn. Your 96 turns renew at midnight UTC.",
      ],
      [
        "fighters",
        "Fighters take the first hit",
        "Set your launch limit in Ship. Check fighter losses and hull damage before you fight or retreat.",
      ],
      [
        "post-badge",
        "Set prices at your trading posts",
        "Passing crews can buy while you’re away. Check your private receipts and return to collect.",
      ],
      [
        "class-temperate",
        "Build as many colonies as you like",
        "Keep your first 6,000 cr in daily collections, then 35% after administration. Fighter production is unaffected.",
      ],
      [
        "pilot",
        "Longer messages and a new flight log",
        "Post up to 2,000 characters or send 4,000 in private mail. Reopen the flight briefing from Log.",
      ],
    ],
  },
];

export const currentVersion = releases[0].version;

export function unreadReleases(briefed, seen) {
  // The original Season 2 briefing predates version numbers.
  if (!briefed) return releases;
  const last = versionRank(seen) || versionRank("2.0.0");
  return releases.filter(({ version }) => versionRank(version) > last);
}

export function releaseNotes(entries) {
  return entries
    .map(
      ({ version, title, changes }) => `<section class="release-notes">
    <h3><span>v${version}</span>${title}</h3>
    ${changes.map(([asset, heading, text]) => `<div class="change">${img(asset)}<div><b>${heading}</b><p>${text}</p></div></div>`).join("")}
    </section>`,
    )
    .join("");
}
