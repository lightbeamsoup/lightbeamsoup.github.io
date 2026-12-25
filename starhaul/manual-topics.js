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
    id: "upgrades",
    title: "Ship upgrades & fleet",
    summary: "Improve your ship or switch to a new one",
    sections: [
      [
        "Find a shipyard",
        "At Haven or a shipyard such as Cinder in sector 2, open Ship → Upgrades. Upgrades stay with you when you switch ships.",
      ],
      [
        "Pick an upgrade",
        "Each cargo hold level adds 10 slots. Each jump drive level saves 1 fuel per jump, down to 1. Each hull plating level blocks 2 more raider damage. Levels cost 4,000, 8,000 and 16,000 cr per system.",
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
        "Open Ship → Supplies at Haven or a military base such as Relay-7 in sector 4. Fighters cost 350 cr each, mines 40, probes 250, Seed torpedoes 3,500 and bombs 6,000.",
      ],
      [
        "Protect your hull",
        "Escorts start off. Choose Use fighters in Ship → Overview, Ranks or combat. Up to a quarter of your fighter bays can launch, rounded up. Each escort blocks up to 3 damage after armor. At least 1 hull damage gets through.",
      ],
      [
        "Watch the wear meter",
        "Every 50 damage blocked costs one fighter. Wear carries across ship changes. Stand down to save fighters for colonies. Deploy fighters and mines in orbit under Manage defenses.",
      ],
    ],
  },
  {
    id: "fuel",
    title: "Fuel, repairs & rescue",
    summary: "Refill your tank or escape a mining belt",
    sections: [
      [
        "Dock at any port",
        "Open Ship → Overview to refill at 5 cr per unit or repair at 8 cr per hull point. Check your remaining jumps before heading into a belt. Asteroids have no port.",
      ],
      [
        "Call a tug",
        "Below one jump of fuel, choose Rescue in a belt or at a port where you can’t afford a full tank. The tug supplies enough for one jump. A belt call adds 100 cr, but you can get help even with zero credits.",
      ],
      [
        "Use a friendly citadel",
        "Visit the colony in Planets. Draw from its fuel reserve or repair at 4 cr per hull point. Leave spare fuel for your allies. Each citadel level stores 100 units.",
      ],
    ],
  },
  {
    id: "ports",
    title: "Port directory",
    summary: "Find a shipyard, military base or fuel stop",
    sections: [
      [
        "Read the map",
        "Look for a wrench at shipyards and purple chevrons at military bases. Haven in sector 1 offers every service. Every port sells fuel, repairs hulls and trades cargo.",
      ],
      [
        "Find a service",
        "Choose Upgrades or Supplies in the sector panel. A route icon means you’ll need to travel for that service. Select the suggested destination to check the fuel and turns before you depart.",
      ],
      [
        "Dock safely",
        "If a raider blocks your destination, you can still refuel and repair. Fight or evade before shopping for equipment or upgrades.",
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
        "Your location and connected holdings report live. Elsewhere, check the source and age of the last report. In Ship → Sensors, scan neighbors or send a disposable probe up to four regular jumps. Either costs one turn.",
      ],
      [
        "Earn survey credits",
        "Visit a new sector for 350 cr, or 1,500 if you discover it first beyond the core. Visit all 1,024 for 50,000 extra.",
      ],
      [
        "Cross a wormhole",
        "Find a violet spiral. Crossing costs one jump of fuel and one extra turn. Chart both ends for automatic routing.",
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
        "Find a customer",
        "Check Local contract or the civilian ships in the sector panel. They request imports. Ships move every three minutes and accept one delivery per stop across all pilots.",
      ],
      [
        "Mine for free",
        "In a belt, choose Mine asteroids with five slots free. You get four iron ore and one nova crystal.",
      ],
      [
        "Build an outpost",
        "Beyond the core, build an ore mine in a belt or a trading post at a port. Operate up to three mines and three trading posts. Return to collect cargo or proceeds.",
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
        "Protect the treasury",
        "Visit your planet and choose Manage defenses. Citadels and fighters guard it offline. One mine fires if permanent defenses fall short. A level-three citadel holds 5,200 cr.",
      ],
      [
        "Build fighters",
        "Build a factory and select Start fighter production. Each fighter uses 200 cr of output and deploys automatically. A full garrison pauses assembly. Recall fighters to your ship to resume.",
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
        "Raiders interrupt travel. Fight, evade or jump away. In hot regions they hit 6 harder and pay 250 cr extra.",
      ],
      [
        "Risk a last stand",
        "Facing lethal damage? Spend three turns for a 50% chance to win with 1 hull. Defeat costs your ship and freight. Colonists evacuate. You return to Haven in a free Kestrel.",
      ],
      [
        "Recover a ship",
        "At a shipyard, open Ship → Fleet. Reclaim the ship for 15% of its price or 12,000 cr for a flagship.",
      ],
      [
        "Choose a career",
        "Open Ranks. Hunt raiders and wanted pilots for standing. At 100 standing, claim the Aurora. Raiding convoys earns infamy and a bounty. At 100 infamy, claim the Revenant. Wanted pilots risk offline capture outside the core.",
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
        "Choose Public, Corp or Allies to post. Use Mail to reach one pilot. The galaxy keeps the latest 200 messages across boards and mail.",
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
