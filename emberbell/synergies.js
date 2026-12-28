// Player-facing explanations. All earned bonuses, weather, caps and chances
// come from the same preview used to settle the expedition.
import {
  preview,
  power,
  recipes,
  branches,
  enchantments,
  materials,
} from "./game.js?v=6";

export const examples = [
  {
    name: "Guard",
    icon: "Shield",
    pair: [3, 5],
    text: "Smith’s Apron gives Guard. Copper Bell turns Guard into Ward and keeps Guard. With Sentinel 1, Guard also gives Asa’s group +1 power.",
  },
  {
    name: "Ward",
    icon: "ShieldCheck",
    pair: [10, 11],
    text: "Dewglass Rod grants Ward, avoiding the Bell Tower’s −4 penalty. Guard from Kiln Plate also powers the rod for +2. Sentinel 3 adds another +2 with Ward.",
  },
  {
    name: "Mark",
    icon: "Compass",
    pair: [1, 6],
    text: "Finch Bow grants Mark. With Mark, Magpie Pin brings back one extra unit of the first reward on a clear. Duelist 3 also turns Mark into +2 power.",
  },
  {
    name: "Spark",
    icon: "Zap",
    pair: [9, 8],
    text: "Firefly Bow supplies Spark. A teammate’s Coalheart Saber ignites for +3 power, or +5 with Wickmage 3. Rain stops ignition unless you have Shelter.",
  },
  {
    name: "Shelter",
    icon: "Tent",
    pair: [27, 8],
    text: "A Storm Lamp protects fire in rain. With Spark, the saber can ignite and Banked Flame can add +2. Shelter keeps the rain, so Storm gear still benefits.",
  },
  {
    name: "Rain",
    icon: "Cloud",
    pair: [20, 16],
    text: "Raincaller brings rain and Spark. A teammate’s Tempest Fang gets +5 from Spark in rain instead of the usual +3. Clearwater Tea clears rain only if it improves the odds.",
  },
];

// A short, compatible example for each recipe. These are suggestions, never
// counted as equipped gear. Names of current items are resolved in the UI.
export const partners = [
  [
    1,
    "Give the blade to Asa for +1 with Duelist 1 and the bow to Neri for +1 with Scout 1. Together they add +2.",
  ],
  [
    6,
    "The bow grants Mark. The pin brings back one extra route material on a clear.",
  ],
  [
    8,
    "Give the saber to the other adventurer. The wand’s Spark ignites it for +3 in dry weather.",
  ],
  [
    5,
    "The apron grants Guard. With the bell, Guard also grants Ward. Sentinel 1 adds +1 power with Guard.",
  ],
  [
    1,
    "The cape adds +2 in Glasswing Wood. Give Neri the bow for another +1 with Scout 1.",
  ],
  [
    3,
    "The apron provides the Guard this bell needs for Ward. Ward cancels the Bell Tower penalty.",
  ],
  [
    1,
    "The bow grants Mark. The pin then brings home one extra unit of the first reward on a clear.",
  ],
  null,
  [
    9,
    "Another hero’s bow supplies Spark for +3 from Ignition, or +5 with Wickmage 3. Rain requires Shelter.",
  ],
  [
    8,
    "The bow’s Spark ignites the other hero’s saber. Its Mark also powers Duelist 3 and Magpie Pin.",
  ],
  [
    3,
    "Guard from the apron gives this rod +2. Ward from the rod also gives +2 with Sentinel 3.",
  ],
  [
    2,
    "The wand grants Spark for +2 from this plate. Its Guard can activate Sentinel.",
  ],
  [
    1,
    "Mark from the bow adds +3 to the coat in Glasswing Wood or Kiln Tunnels.",
  ],
  [
    2,
    "The wand’s Spark lights this lantern at the Bell Tower, removing the −4 penalty and adding +2.",
  ],
  [
    10,
    "The rod supplies Ward. Bring back an extra dew from Glasswing Wood or Kiln Tunnels.",
  ],
  null,
  [
    20,
    "A teammate with Raincaller brings both Spark and rain, giving Tempest Fang +5.",
  ],
  [
    25,
    "The coat supplies Ward for +3. Shelter also protects Banked Flame from rain.",
  ],
  [
    22,
    "The bow’s Spark powers the plate in rain. The two effects give +5 in total.",
  ],
  [24, "The bow grants Mark. In rain the mantle adds +4."],
  [18, "Raincaller makes the other hero’s bow worth +2 even on dry routes."],
  [
    11,
    "The plate grants Guard, giving this crook +3. The crook’s Ward also empowers Sentinel 3.",
  ],
  [
    18,
    "The bow supplies Spark. In rain, this plate adds +3 and the bow adds +2.",
  ],
  [
    5,
    "This plate gives Guard, so the bell can grant Ward even on a solo trip.",
  ],
  [
    18,
    "In rain, the bow supplies Mark for +4 from the mantle and adds another +2 itself.",
  ],
  [17, "The coat provides Ward for +3 from Beacon Saber."],
  [
    1,
    "The bow grants Mark for +2. The bolt also carries Spark for Wickmage 1.",
  ],
  [
    3,
    "Guard gives the lamp +2. Shelter keeps fire bonuses active even in rain.",
  ],
  [
    2,
    "The wand’s Spark gives the pin +2. The pin’s Mark also powers Duelist 3.",
  ],
  [
    3,
    "With Guard, the brooch grants Ward and adds +2. Sentinel 3 adds another +2.",
  ],
  null,
];

export function inspectTrip(s, trip) {
  const p = preview(s, trip);
  const heroes = p.plan.heroes;
  const equipped = heroes.flatMap((i) =>
    Object.values(s.heroes[i].gear)
      .filter(Boolean)
      .map((id) => ({
        owner: s.heroes[i].name,
        item: s.items.find((it) => it.id === id),
      })),
  );
  const gear = equipped.reduce((n, x) => n + power(x.item), 0);
  const withGear = (...ids) => equipped.filter((x) => ids.includes(x.item.rid));
  const has = (...ids) => withGear(...ids).length > 0;
  const inherits = (id) =>
    equipped.filter(
      (x) => x.item.enchant === id && x.item.learned?.includes(id),
    );
  const { Guard, Ward, Mark, Spark, Shelter } = p.traits;
  const rain = p.weather === "Rain",
    coast = trip.route >= 5,
    woods = [2, 3].includes(trip.route);
  const points = (i) => (heroes.includes(i) ? s.heroes[i].points : [0, 0]);
  const [sentinel] = points(0),
    [, wick] = points(1);
  const weapon = (i) =>
    s.items.find((it) => it.id === s.heroes[i]?.gear.weapon)?.rid;
  const ignition = has(8) && Spark && (!rain || Shelter);
  const gearName = (item) =>
    item.name
      ? item.name + " (" + recipes[item.rid].name + ")"
      : recipes[item.rid].name;
  const source = (...ids) =>
    withGear(...ids).map(({ owner, item }) => owner + "’s " + gearName(item));
  const inherited = (id) =>
    inherits(id).map(
      ({ owner, item }) =>
        owner + "’s " + gearName(item) + " · " + enchantments[id].name,
    );
  const providers = {
    Guard: source(3, 11, 22, 23),
    Ward: [
      ...source(10, 21, 25),
      ...(Guard
        ? [
            ...source(5, 29),
            ...inherited(10),
            ...(sentinel >= 2 ? ["Asa’s Sentinel 2"] : []),
          ].map((x) => "Guard + " + x)
        : []),
    ],
    Mark: [
      ...source(1, 9, 18, 19, 28),
      ...(wick >= 2
        ? source(2, 10, 20, 21).map((x) => x + " + Wickmage 2")
        : []),
    ],
    Spark: has(2, 9, 18, 20, 26) ? source(2, 9, 18, 20, 26) : inherited(9),
    Shelter: [...source(17, 27), ...inherited(13)],
  };
  const sources = Object.fromEntries(
    Object.keys(p.traits)
      .filter((k) => p.traits[k])
      .map((k) => [k, providers[k].join(" or ")]),
  );
  const needsGuard = "Equip Smith’s Apron or Kiln Plate for Guard.";
  const needsSpark = has(8, 16, 17)
    ? "Travel with a hero carrying Hearth Wand or Firefly Bow, or equip Bottled Bolt for Spark."
    : "Equip Hearth Wand, Firefly Bow or Bottled Bolt for Spark.";
  const needsMark = "Equip Finch Bow or Cloudwing Pin for Mark.";
  const needsWard =
    "Equip Dewglass Rod or pair Guard with Copper Bell for Ward.";
  const needsFire =
    "Rain puts out fire. Bring Storm Lamp or Beacon Saber for Shelter.";
  const needsRain = "Choose a rainy route or equip Raincaller.";
  const needsSolo =
    "Split up on the Map. Bell Tower and Crown Lighthouse require both heroes.";
  const links = [];
  const add = (title, detail, active = true, bonus = {}) =>
    links.push({
      title,
      detail,
      active,
      power: bonus.power || 0,
      material: bonus.material,
    });
  const missing = (title, detail) => add(title, detail, false);
  const perks = {};
  function tree(hero, branch, definitions) {
    const count = points(hero)[branch];
    const name = branches[hero][branch].name;
    perks[hero] ??= [];
    perks[hero][branch] = definitions.map(([title, ready, on, off], i) => {
      const learned = i < count;
      const detail = ready ? on : off;
      if (learned && !ready) missing(name + " " + (i + 1), off);
      return { title, learned, ready, active: learned && ready, detail };
    });
  }
  if (heroes.includes(0)) {
    tree(0, 0, [
      [
        "Guard gives +1 power",
        Guard,
        "Guard from " + sources.Guard + ".",
        needsGuard,
      ],
      [
        "Guard also grants Ward",
        Guard,
        "Keep Guard and gain Ward. Ward shields the party from tower darkness.",
        needsGuard,
      ],
      [
        "Ward gives +2 power",
        Ward,
        "Ward from " + sources.Ward + ".",
        needsWard,
      ],
    ]);
    tree(0, 1, [
      [
        "Asa’s blade or saber gives +1 power",
        [0, 8, 16, 17].includes(weapon(0)),
        "Asa is carrying " + recipes[weapon(0)]?.name + ".",
        "Equip Asa with Applewood Blade, Coalheart Saber, Tempest Fang or Beacon Saber.",
      ],
      [
        "Solo travel gives +2 power",
        heroes.length === 1,
        "Asa travels alone.",
        needsSolo,
      ],
      [
        "Mark gives +2 power",
        Mark,
        "Mark from " + sources.Mark + ".",
        needsMark,
      ],
    ]);
  }
  if (heroes.includes(1)) {
    tree(1, 0, [
      [
        "Neri’s bow gives +1 power",
        [1, 9, 18, 19].includes(weapon(1)),
        "Neri is carrying " + recipes[weapon(1)]?.name + ".",
        "Equip Neri with any bow, such as Finch Bow.",
      ],
      [
        "Gather one extra staple",
        true,
        "+1 " + materials[p.plan.pick] + " on a clear. Choose it on the Map.",
      ],
      [
        "Mark gives extra loot",
        Mark,
        "+1 " + materials[Object.keys(p.reward)[0]] + " on a clear with Mark.",
        needsMark,
      ],
    ]);
    tree(1, 1, [
      [
        "Spark gives +1 power",
        Spark,
        "Spark from " + sources.Spark + ".",
        needsSpark,
      ],
      [
        "Wands, rods and crooks grant Mark",
        has(2, 10, 20, 21),
        "Mark comes from " + source(2, 10, 20, 21).join(" or ") + ".",
        "Give either traveler a Hearth Wand, Dewglass Rod, Raincaller or Harbor Crook.",
      ],
      [
        "Coalheart Saber’s Ignition gains +2 power",
        ignition,
        "Coalheart Saber + Spark gives +5 total instead of +3.",
        !has(8)
          ? "Bring Coalheart Saber and a source of Spark."
          : !Spark
            ? needsSpark
            : needsFire,
      ],
    ]);
  }

  const reasons = {
    "Sentinel · Guard": ["Sentinel 1", sources.Guard + " grants Guard."],
    "Sentinel · Ward": ["Sentinel 3", sources.Ward + " grants Ward."],
    "Duelist · Blade": [
      "Duelist 1",
      "Asa carries " + recipes[weapon(0)]?.name + ".",
    ],
    "Duelist · Solo": ["Duelist 2", "Asa travels alone."],
    "Duelist · Mark": ["Duelist 3", sources.Mark + " grants Mark."],
    "Scout · Bow": [
      "Scout 1",
      "Neri carries " + recipes[weapon(1)]?.name + ".",
    ],
    Scout: ["Scout 2", "Neri gathers your preferred staple on a clear."],
    "Scout · Mark": [
      "Scout 3",
      "Mark from " + sources.Mark + " adds one route material on a clear.",
    ],
    "Wickmage · Spark": ["Wickmage 1", sources.Spark + " supplies Spark."],
    Ignition: [
      "Ignition",
      sources.Spark +
        " supplies Spark for Coalheart Saber." +
        (wick >= 3 ? " Wickmage 3 adds +2 to the usual +3." : "") +
        (rain ? " Shelter keeps it lit." : ""),
    ],
    Darkness: [
      "Tower darkness",
      "Lose 4 power. Bring Ward or combine Ember Lantern with Spark to dispel the darkness.",
    ],
    Preparation: [
      "Preparation",
      "Earlier setbacks here grant +2 each until a clear.",
    ],
    "Orchard escort": [
      "Orchard escort",
      "The villagers help Asa rescue Neri on Orchard Lane.",
    ],
    "Honey Tonic": ["Honey Tonic", "The tonic will be used to cover the gap."],
    "Clearwater Tea": [
      "Clearwater Tea",
      "A higher grade adds power when the tea clears rain.",
    ],
    "Banked Flame": [
      "Banked Flame",
      "Spark and " +
        (rain ? "Shelter" : "dry weather") +
        " enable this inherited enchantment.",
    ],
    "Warm Lining": [
      "Warm Lining",
      "Spark activates this inherited enchantment.",
    ],
    "Moth Sight": ["Moth Sight", "Mark activates this inherited enchantment."],
    "Shore Finder": [
      "Shore Finder",
      "Ward grants one extra dew on a coastal clear.",
    ],
  };
  const triggers = {
    0: "The blade adds power against the bridge guards.",
    1: "Bring home another staple from the orchard.",
    4: "The cape adds power in Glasswing Wood.",
    6: "Mark from " + sources.Mark + " adds another route material on a clear.",
    10: "Guard from " + sources.Guard + ".",
    11: "Spark from " + sources.Spark + ".",
    12: "Mark works here in the wood or tunnels.",
    13: "Spark powers the lantern at the Bell Tower.",
    14: "Ward grants extra dew in the wood or tunnels.",
    16:
      "Spark from " + sources.Spark + (rain ? " gets a boost from rain." : "."),
    17: "Ward from " + sources.Ward + ".",
    18: "The bow draws power from rain.",
    19: "Recover copper from a coastal clear.",
    21: "Guard from " + sources.Guard + ".",
    22: "Spark and rain charge the plate.",
    23: "Its wearer travels alone.",
    24: "Mark and rain strengthen the mantle.",
    25: "Recover thread on a coastal clear.",
    26: "Mark from " + sources.Mark + ".",
    27: "Guard from " + sources.Guard + ".",
    28: "Spark from " + sources.Spark + ".",
    29: "Ward from " + sources.Ward + ".",
  };
  for (const b of p.bonuses) {
    const rid = recipes.findIndex((r) => r.name === b.reason);
    const [title, detail] = reasons[b.reason] || [
      b.reason,
      triggers[rid] || recipes[rid]?.effect,
    ];
    add(title, detail, true, b);
  }
  if (trip.route === 4 && !p.bonuses.some((b) => b.reason === "Darkness"))
    add(
      "Darkness dispelled",
      (Ward ? "Ward" : "Ember Lantern with Spark") +
        " prevents the tower’s −4 penalty.",
    );
  if (p.retry)
    add(
      "Phoenix Tea",
      "After a setback, retry with " +
        p.retry +
        "% success. The displayed odds include this second chance.",
    );
  if (p.clearwater)
    add(
      "Rain cleared",
      "Clearwater Tea will be used because dry weather improves the odds.",
    );
  if (has(20) && !p.clearwater)
    add("Raincaller", "Brings rain even to a dry route.");
  if (Guard && sentinel >= 2)
    add("Sentinel 2", "Guard from " + sources.Guard + " also grants Ward.");
  if (wick >= 2 && has(2, 10, 20, 21))
    add("Wickmage 2", source(2, 10, 20, 21).join(" or ") + " grants Mark.");
  if (has(8) && !ignition) missing("Ignition", !Spark ? needsSpark : needsFire);
  if (inherits(8).length && (!Spark || (rain && !Shelter)))
    missing("Banked Flame", !Spark ? needsSpark : needsFire);
  if (inherits(10).length && !Guard) missing("Dew Shield", needsGuard);
  if (inherits(11).length && !Spark) missing("Warm Lining", needsSpark);
  if (inherits(12).length && !Mark) missing("Moth Sight", needsMark);
  if (inherits(14).length && (!Ward || !coast))
    missing(
      "Shore Finder",
      !Ward ? needsWard : "Travel to the coast for extra dew.",
    );
  for (const { item } of equipped) {
    for (const id of item.learned || [])
      if (id !== item.enchant)
        missing(
          enchantments[id].name,
          "Activate the inherited enchantment on " +
            recipes[item.rid].name +
            " in Inventory.",
        );
  }
  const conditions = [
    [[5, 10, 21, 27], Guard, needsGuard],
    [[6, 26], Mark, needsMark],
    [[11, 16, 28], Spark, needsSpark],
    [[17, 29], Ward, needsWard],
    [[18], rain, needsRain],
    [[23], heroes.length === 1, needsSolo],
    [[22], Spark && rain, !Spark ? needsSpark : needsRain],
    [[24], Mark && rain, !Mark ? needsMark : needsRain],
    [
      [12],
      Mark && woods,
      !Mark ? needsMark : "Visit Glasswing Wood or Kiln Tunnels with Mark.",
    ],
    [
      [14],
      Ward && woods,
      !Ward ? needsWard : "Visit Glasswing Wood or Kiln Tunnels with Ward.",
    ],
    [
      [13],
      Spark && trip.route === 4,
      !Spark ? needsSpark : "Bring this lantern to the Bell Tower with Spark.",
    ],
    [[19, 25], coast, "Travel to the coast to earn bonus materials."],
    [[0], trip.route === 1, "Take the blade to Toll Bridge for +1 power."],
    [[1], trip.route === 0, "Visit Orchard Lane for a bonus staple."],
    [[4], trip.route === 2, "Visit Glasswing Wood for +2 power."],
  ];
  for (const [ids, ready, hint] of conditions)
    if (!ready)
      for (const rid of ids) if (has(rid)) missing(recipes[rid].name, hint);
  return { preview: p, base: heroes.length * 2, gear, links, perks, sources };
}
