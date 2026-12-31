import { currentVersion, releases } from "./updates.js?v=16";

export const topics = [
  {
    id: "start",
    title: "Your first flight",
    summary: "Make a safe round trip and earn credits",
    sections: [
      [
        "Start at Haven",
        "Choose Create pilot to join the shared galaxy or Fly solo to practice in this browser. Sectors 1–7 are safe. Open Trade at Haven and check Nia Vale’s local contract.",
      ],
      [
        "Fly to Vesper",
        "Select Vesper in sector 3 on the map and choose Jump to sector. Open Trade, select Nova crystals and buy four if available. Check the total against Nia’s 1,960 cr payout.",
      ],
      [
        "Deliver the crystals",
        "Jump back to Haven in sector 1. Open Trade → Local contract and choose Deliver. If another pilot beat you there, the contract returns five minutes after delivery.",
      ],
      [
        "Prepare for the frontier",
        "Open Ship → Upgrades at Haven. A larger hold lets you haul more cargo. A scanner lets you check nearby sectors before risking a jump.",
      ],
    ],
  },
  {
    id: "updates",
    title: "Update log",
    summary: "v" + currentVersion + " · " + releases[0].title,
    sections: releases.map(({version, title}) => ["v" + version, title]),
  },
  {
    id: "upgrades",
    title: "Ship upgrades & fleet",
    summary: "Improve your ship or switch to a new one",
    sections: [
      [
        "Find a shipyard",
        "At Haven or the second star dock in deep space, open Ship → Upgrades. Upgrades stay with you when you switch ships.",
      ],
      [
        "Pick an upgrade",
        "Each cargo hold level adds 10 slots. Each probe drive level extends probe range by one jump. Each hull plating level blocks 2 more raider damage. Levels cost 4,000, 8,000 and 16,000 cr per system.",
      ],
      [
        "Install a scanner",
        "Pay 4,000 cr once. Open Ship → Sensors to scan every neighboring sector for one turn.",
      ],
      [
        "Change ships",
        "Open Ship → Fleet to buy, switch or reclaim a ship. Unload excess cargo and land passengers before switching to a smaller ship. Spare fighters go into reserve.",
      ],
    ],
  },
  {
    id: "supply",
    title: "Fighters & supplies",
    summary: "Buy equipment and put fighters to work",
    sections: [
      [
        "Find a military base",
        "Open Ship → Supplies at either star dock or a military base such as Relay-7 in sector 4. Buy fighters or mines for 40 cr each, probes for 250, Seed torpedoes for 3,500 and bombs for 6,000.",
      ],
      [
        "Protect your hull",
        "Start with 20 fighters on Auto. They launch only as many as needed to intercept an enemy wing. With a 100% fighter rating, each fighter stops one enemy. At 150%, two can stop three. Each plating upgrade adds five percentage points and two armor.",
      ],
      [
        "Set your launch limit",
        "In Ship → Overview, Ranks or a raider encounter, enter a maximum and choose Set. That limit applies to future ship fights. Stand down to save fighters for colonies. Choose Auto for full protection. Spare fighters at a star dock can refill your bay.",
      ],
    ],
  },
  {
    id: "fuel",
    title: "Turn costs & repairs",
    summary: "Repair hull damage and check travel costs",
    sections: [
      [
        "Budget turns",
        "Fuel tanks have been retired. Different hulls take 1–3 turns per jump. At zero turns you can still trade, build and post messages until the daily reset at midnight UTC.",
      ],
      [
        "Repair a damaged ship",
        "Open Ship → Overview for repairs at any port. Each hull point costs 8 cr. Check your fighter count before taking another fight.",
      ],
      [
        "Use a friendly citadel",
        "Repair for 4 cr per hull point at a citadel you own or a friendly colony. Evade a raider before docking at a colony.",
      ],
    ],
  },
  {
    id: "ports",
    title: "Port directory",
    summary: "Find a shipyard, military base or repair stop",
    sections: [
      [
        "Read the map",
        "Haven and a hidden second star dock sell ships and upgrades. Twelve military bases also stock supplies. Every public port repairs hulls and trades cargo.",
      ],
      [
        "Find a service",
        "Choose Upgrades or Supplies in the sector panel. A route icon means you’ll need to travel for that service. Select the suggested destination to check the turn cost before you depart.",
      ],
      [
        "Dock safely",
        "If a raider blocks your destination, you can still repair. Fight or evade before shopping for equipment or upgrades.",
      ],
    ],
  },
  {
    id: "navigation",
    title: "Map & exploration",
    summary: "Plan jumps, scan sectors and use wormholes",
    sections: [
      [
        "Plot a route",
        "Drag the map, pinch or scroll to zoom, and use the crosshair to recenter. Select a sector to preview travel. Each jump takes 1–3 turns. Your 96 turns reset at midnight UTC.",
      ],
      [
        "Read reports",
        "Your location and connected holdings report live. Elsewhere, check the source and age of the last report. In Ship → Sensors, scan neighbors or send a disposable probe up to four regular jumps plus one per probe drive level. Either costs one turn.",
      ],
      [
        "Earn survey credits",
        "First discoveries beyond the core pay 1,500 cr at a port, 700 in a belt and 350 in open space. Other first visits pay 150 cr. Visit all 1,024 for 50,000 extra.",
      ],
      [
        "Cross a wormhole",
        "Find a violet spiral. Crossing costs a normal jump plus one extra turn. Chart both ends for automatic routing.",
      ],
    ],
  },
  {
    id: "wormholes",
    title: "Planetary links & boss raiders",
    summary: "Hunt bosses and connect two level 3 citadels",
    sections: [
      [
        "Track a boss",
        "Open Boss reports at any port or under Ranks. The port feed is an hour behind. Defeat any raider to refresh every active boss location. Up to five bosses patrol the hot regions. They move one sector every four hours and return six hours after defeat.",
      ],
      [
        "Follow a lead",
        "The pink crosshair marks a last sighting. Scout toward uncharted leads and check nearby sectors if the target moved. Take fighters and check the hull forecast before engaging. Every boss win awards a wormhole pair along with the bounty.",
      ],
      [
        "Install a pair",
        "Visit a planet you own and open Planetary wormhole. Select another of your planets in a different sector. Both need a level 3 citadel and a free endpoint. Installation uses one captured pair. The 50,000 cr fee includes dispatching an automated drone to deliver the other half to the second planet. Each planet can host one permanent endpoint, so use different planets for extra links.",
      ],
      [
        "Transit for 3 turns",
        "Use Transit at the planet or in its sector. Flight plans and trade estimates include authorized links. Every ship pays 3 turns. Only the current owner of the departure planet, their corporation and their allies can use it. After conquest, the captor controls that endpoint. Check return access before a one-way trip.",
      ],
    ],
  },
  {
    id: "coverage",
    title: "Live sectors",
    summary: "Monitor your colonies, mines and trading posts",
    sections: [
      [
        "Connect a sector",
        "Your first nine sectors with a planet, asteroid mine or trading post connect automatically. Several holdings in the same sector share one slot. Found as many planets as you like, up to five per sector.",
      ],
      [
        "Read a live feed",
        "Open Planets → Live sectors or Ship → Sensors. A green radio on the map marks remote coverage. Markets, ships, defenses and production refresh every 15 seconds while you play. Visit to collect income, move goods or attack.",
      ],
      [
        "Switch coverage",
        "Once all nine slots are in use, visit an uncovered holding. Open Live sectors, choose Replace on the old feed and confirm. The previous sector keeps a dated report. Switching is free.",
      ],
      [
        "Share a report",
        "Live feeds and post earnings are private. Visits, probes and scans still update shared reports for your crew.",
      ],
    ],
  },
  {
    id: "trade",
    title: "Trade & outposts",
    summary: "Find suppliers, fill contracts and mine ore",
    sections: [
      [
        "Read the market",
        "Each port sells two goods. A dash under Buy means the port only accepts deliveries of that item. Select it in Trade to see known suppliers. Prices change with each unit, so check the total before buying.",
      ],
      [
        "Plan a purchase",
        "Open Trade → Trade routes to compare the top five destinations. Each plan fills as much of your free space as is profitable and affordable, combining both exports when that pays more. Review each item and confirm its purchase separately. The plan updates after each order.",
      ],
      [
        "Read a route estimate",
        "The planner ranks the extra profit from buying here and selling at one port. It accounts for older units that must sell first and subtracts what you could earn there without buying. It skips goods with unknown costs aboard. Check the report age and plot the route before you fly.",
      ],
      [
        "Find the best port",
        "Open Cargo in the dashboard to see the average price paid for each item still aboard. Select a row to rank ports for that item. The top three destinations get numbered map pins. Select a port to preview the route without spending turns.",
      ],
      [
        "Compare profit per turn",
        "Estimates use your latest public port reports. Each port shows the most profitable quantity of each item it can store. Profit uses exact oldest-first costs and changing unit prices, divided by one-way travel turns including wormholes. Sales here take no travel turns. Prices, threats and storage can change.",
      ],
      [
        "Sell for max profit",
        "In Trade, select a good and choose Sell. Max profit immediately sells the quantity shown for the highest positive gain. If two quantities earn the same, it keeps more cargo aboard. The separate Max button just fills in the largest quantity the port can take.",
      ],
      [
        "Check your profit",
        "Select Sell and change the quantity to preview your profit or loss. Open Trade history from Trade or Log for your recent purchases and sales. Each sale uses the oldest units first, at their actual purchase prices. Mined and harvested cargo costs zero. Unpriced cargo from earlier saves stays out of profit totals.",
      ],
      [
        "Find a customer",
        "Check Local contract or the civilian ships in the sector panel. They request imports. Ships move every three minutes and accept one delivery per stop across all pilots.",
      ],
      [
        "Mine for free",
        "In a belt, choose Mine asteroids with five slots free. You get four iron ore and one nova crystal.",
      ],
      [
        "Build an outpost",
        "Beyond the core, build an ore mine in a belt or a trading post at a port or in open space. Operate up to three mines and three trading posts. Return to collect cargo or proceeds.",
      ],
      [
        "Set prices and attract merchants",
        "At your post choose Set prices. Ask 1–9,999 cr per unit. NPCs buy local imports at ports or any commodity in open space, within budget. A post can fill one NPC order every two hours. Lower prices or move inventory if sales stall. Only you see the last eight receipts.",
      ],
    ],
  },
  {
    id: "planets",
    title: "Planets & colonists",
    summary: "Seed a world, ferry settlers and build farms",
    sections: [
      [
        "Launch a Seed torpedo",
        "Fly beyond sector 7 and open Planets → Create planet. Name your world and launch to reveal its class. Each sector has five orbits. Your colony starts with 100 settlers.",
      ],
      [
        "Ferry colonists",
        "Open Planets at any core port to pick up settlers for free. Visit a colony with space and land them for 4 cr each. Deliver three provisions to your own colony to add up to 60 settlers.",
      ],
      [
        "Collect colony earnings",
        "Across all your planets, keep the first 6,000 cr you withdraw each UTC day and 35% of additional withdrawals after administration. Check the net collection amount before withdrawing. Stored cash carries over up to each vault limit. This fee leaves factories, food and fighters untouched.",
      ],
      [
        "Expand in orbit",
        "Bring four provisions for a farm, four iron ore for a factory or two microchips and one nova crystal for a citadel. Farms grow food and raise population limits. Factories boost income. Return to collect credits and load provisions.",
      ],
    ],
  },
  {
    id: "defenses",
    title: "Colony defenses",
    summary: "Build fighters and defend against attacks",
    sections: [
      [
        "Breach and conquer",
        "Inspect a rival planet’s defenses in orbit. A separate siege costs 12 turns, hull and fighters, and adds a 2,500 cr bounty. It clears the garrison and pauses fighter production. Only the attacker can claim the planet 24 to 48 hours later, spending 8 turns and leaving 20 fighters as its garrison. Conquest adds a 5,000 cr bounty. The planet keeps its buildings and wormhole and gets 48 hours of protection.",
      ],
      [
        "Break a siege",
        "Check Log for private warnings. Deploy a fighter or mine before conquest to end the siege and gain 24 hours of protection. Allies can relieve you. A siege expires after 48 hours if the attacker fails to claim the planet. Treasury raids and bombs never transfer ownership.",
      ],
      [
        "Protect the treasury",
        "Visit your planet and choose Manage defenses. It holds 20 fighters and 3 mines. Each citadel level adds 5 fighter slots, a mine slot and 8 defense. Every 5 fighters add 3 defense. One mine fires when needed, even offline.",
      ],
      [
        "Build fighters",
        "Build a factory and select Start fighter production. Each fighter uses 25 cr of output and deploys automatically. A full garrison pauses assembly. Recall fighters to your ship to resume.",
      ],
      [
        "Preview a raid",
        "Inspect defenses on a rival planet. A raid costs four turns and hull, can take half the treasury and triggers six hours of protection. Check Log for attacks.",
      ],
      [
        "Bombardment",
        "Targets need a factory and 250 settlers. Launching costs eight turns and hull even if intercepted. Bombs pay no loot but can displace 20% of settlers and halve output for 36 hours. Bombardment protection lasts 72 hours.",
      ],
    ],
  },
  {
    id: "combat",
    title: "Combat & ranks",
    summary: "Hunt bounties, raid convoys or reclaim a ship",
    sections: [
      [
        "Face a raider",
        "Check the forecast before you fight. Your fighters intercept first. Each enemy that gets through deals 3 hull damage before armor, at least 1 after. Your ship’s guns finish the fight if you survive. A victory clears the sector for 30 minutes. Hot regions add two enemy fighters and 250 cr to the reward.",
      ],
      [
        "Keep your fighters",
        "Evade for one turn to pass without losses. At zero turns, decoys cost up to 120 cr. The raider remains for other pilots. You can also close the encounter and jump away.",
      ],
      [
        "Risk a last stand",
        "Facing lethal damage? Spend three turns for a 50% chance to win with 1 hull. Defeat costs your ship and freight. Colonists evacuate. You return to Haven in a free Kestrel.",
      ],
      [
        "Recover a ship",
        "At either star dock, open Ship → Fleet. Reclaim the ship for 15% of its price or 12,000 cr for a flagship.",
      ],
      [
        "Choose a career",
        "Open Ranks. Hunt raiders and wanted pilots for standing. At 100 standing, claim the Aurora. Each convoy raid pays 1,400 cr, earns 1 infamy and adds 750 cr to your bounty. At 100 infamy, claim the Revenant. Wanted pilots risk offline capture outside the core.",
      ],
    ],
  },
  {
    id: "crew",
    title: "Corporations & BBS",
    summary: "Share maps, reinforce allies and send mail",
    sections: [
      [
        "Join a crew",
        "Sign in and open BBS → Manage. Found a corporation or accept an invitation. Leaders invite pilots by callsign. Both leaders must agree to an alliance.",
      ],
      [
        "Share discoveries",
        "Members automatically refresh reports for sectors they both know. Turn on Share my map to show your discoveries to your corporation and direct allies. Mint rings mark shared sectors. Visit or scout them to keep them.",
      ],
      [
        "Support an ally",
        "Visit an allied colony to fund construction or choose Reinforce ally. Founders control production, withdrawals and recalls. Check Log for contributions.",
      ],
      [
        "Leave a message",
        "Post up to 2,000 characters on Public, Corp or Allies. Private mail holds 4,000. Quote a message to reply. Drafts stay in this tab until cleared or sent. The BBS retains up to 200 messages across channels.",
      ],
    ],
  },
  {
    id: "account",
    title: "Pilot account",
    summary: "Save progress and recover a lost password",
    sections: [
      [
        "Choose where to play",
        "Fly solo saves in this browser. Create pilot starts a separate flight in the shared galaxy. Log in with your callsign and password to continue on another device.",
      ],
      [
        "Save backup codes",
        "Store your five codes privately when shown. To replace them, select your callsign → Backup codes and confirm your password. This retires the old set.",
      ],
      [
        "Reset a password",
        "Choose Log in → Forgot password? or select your callsign → Reset password. Use a backup code or ask the game owner privately for a 15-minute code. Never post codes on the BBS.",
      ],
      [
        "Sign in again",
        "A reset preserves your progress, signs you out everywhere and replaces all recovery codes. Save the new set before logging in.",
      ],
    ],
  },
];
