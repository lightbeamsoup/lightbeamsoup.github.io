// Player-facing explanations. All earned bonuses, weather, caps and chances
// come from the same preview used to settle the expedition.
import {
  preview,
  power,
  recipes,
  routes,
  branches,
  heroKind,
  blades,
  bows,
  wands,
  enchantments,
  materials,
} from "./game.js?v=12";

export const examples = [
  {
    name: "Guard",
    icon: "Shield",
    pair: [3, 5],
    text: "Guard comes from armor. Sentinel is Asa’s skill. With Guard, Sentinel 1 adds +1 power and Sentinel 2 adds Ward. A Copper Bell can also supply Ward. You keep Guard either way.",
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
    text: "Finch Bow grants Mark. With Mark, Magpie Pin adds one unit of the first reward on a clear. Earn Magpie’s Eye in five clears to keep it through reforging, then gild it to choose the material. Duelist 3 turns Mark into +2 power.",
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
  {
    name: "Mend",
    icon: "Heart",
    pair: [33, 35],
    text: "Briar Wand casts Mend for +2 power. This coat adds another +2 when Mend is cast. Sylva brings Mend on every trip, so she can use a different weapon.",
  },
  {
    name: "Thorns",
    icon: "Sprout",
    pair: [33, 36],
    text: "Mend from Briar Wand grows Thorns with Thornseed. Add a Guard coat to counter for +3 power. With Guard, Sentinel 4 can grow Thorns without the charm.",
  },
  {
    name: "Moonbeam",
    icon: "Moon",
    pair: [40, 43],
    text: "Moonlace Rod casts Moonbeam for +4 power. If it’s the first spell, Mirror Bell echoes it for another +2. Duelist 5 can cast Moonbeam with Asa’s blade and Mark.",
  },
  {
    name: "Echo",
    icon: "Bell",
    pair: [33, 43],
    text: "Mirror Bell or Lune can echo the first spell at half power. Travel with Sylva to echo Mend for +1. Spark and Wickmage 5 repeat full power. Only one Echo triggers per party.",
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
  [
    36,
    "Thornseed turns Mend into Thorns, giving this blade +2. Bring Sylva or a partner carrying Briar Wand to cast Mend.",
  ],
  [
    8,
    "The bow grants Spark for +3 Ignition from a teammate’s saber. Wickmage 4 also casts Mend with Spark.",
  ],
  [
    36,
    "Mend grows Thorns with this charm. With Guard, Thorns counter for +3 power.",
  ],
  [
    37,
    "This coat’s Guard gives the charm +2. Its Mark activates Duelist 3 and Scout 3.",
  ],
  [
    33,
    "Briar Wand casts Mend for +2. This coat adds another +2 and grants Ward.",
  ],
  [
    33,
    "Mend from Sylva or the wand grows Thorns. Guard or Duelist 4 with Asa’s blade and Mark enables a +3 counter.",
  ],
  [
    34,
    "The coat supplies Guard to add +2 power to this charm. The charm also grants Mark.",
  ],
  [
    42,
    "This coat grants Ward for +3 from the blade. Sentinel 5 also uses Ward to provide Echo.",
  ],
  [
    11,
    "The bow’s Spark gives Kiln Plate +2. Its Guard turns Thorns into a counter.",
  ],
  [
    43,
    "The rod casts Moonbeam for +4. If Moonbeam is first, Lune or a Mirror Bell repeats it for +2.",
  ],
  [
    36,
    "This coat grants Guard. Bring Mend to grow Thorns with the charm and counter for +3.",
  ],
  [
    43,
    "The bell grants Echo for +2 from this coat. Add a spell to make the bell repeat it.",
  ],
  [
    40,
    "The bell echoes the first spell once. Moonbeam from the rod echoes for +2 at half power.",
  ],
  [
    8,
    "This charm’s Spark ignites the saber for +3 in dry weather. With Duelist 3, Mark adds +2.",
  ],
];

export function inspectTrip(s, trip) {
  const p = preview(s, trip);
  const heroes = p.plan.heroes;
  const equipped = heroes.flatMap((i) =>
    Object.values(s.heroes[i].gear)
      .filter(Boolean)
      .map((id) => ({
        hero: i,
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
  const gilded = (id) => p.imprintEffects.some((x) => x.id === id && x.gilded);
  const { Guard, Ward, Mark, Spark, Shelter, Mend, Thorns, Echo } = p.traits;
  const rain = p.weather === "Rain",
    coast = trip.route >= 5 && trip.route <= 8,
    woods = [2, 3].includes(trip.route);
  const points = (i) => (heroes.includes(i) ? s.heroes[i].points : [0, 0]);
  const sylva = heroes.find((i) => s.heroes[i].name === "Sylva");
  const lune = heroes.find((i) => s.heroes[i].name === "Lune");
  const training = (hero) => branches[heroKind(s.heroes[hero])];
  const [sentinel] = points(0),
    [, wick] = points(1);
  const weapon = (i) =>
    heroes.includes(i)
      ? s.items.find((it) => it.id === s.heroes[i].gear.weapon)?.rid
      : undefined;
  const blade = blades.includes(weapon(0));
  const sylvaBlade = blades.includes(weapon(sylva));
  const ignition = has(8) && Spark && (!rain || Shelter);
  const gearName = (item) =>
    item.name
      ? item.name + " (" + recipes[item.rid].name + ")"
      : recipes[item.rid].name;
  const source = (...ids) =>
    withGear(...ids).map(
      ({ hero, item }) => s.heroes[hero].name + "’s " + gearName(item),
    );

  // The preview resolves providers on this specific trip, including the
  // inherited slot. Display a custom name alongside the underlying pattern.
  function provider({ hero, rid, enchant, skill }) {
    if (skill === s.heroes[hero].name) return skill + " · innate";
    const item = equipped.find(
      (x) => x.hero === hero && x.item.rid === rid,
    )?.item;
    let label = s.heroes[hero].name + "’s " + (item ? gearName(item) : skill);
    if (enchant != null) label += " · " + enchantments[enchant].name;
    if (item && skill) label += " + " + skill;
    if (
      (enchant == null && [5, 29].includes(rid)) ||
      [5, 10, 29].includes(enchant) ||
      (enchant === 33 && !gilded(33)) ||
      skill === "Sentinel 2"
    )
      return "Guard + " + label;
    if (skill === "Sentinel 4") return "Guard + Mend + " + label;
    if (skill === "Sentinel 5") return "Ward + " + label;
    if (skill === "Duelist 5") return "Blade + Mark + " + label;
    if (skill === "Wickmage 4") return "Spark + " + label;
    if (skill === "Druid 4" || skill === "Thornweaver 2")
      return "Mend + " + label;
    if (skill === "Oracle 2") return "Ward + " + label;
    if (skill === "Spellweaver 2") return "Spark + " + label;
    if (enchant === 36) return (gilded(36) ? "Mend + " : "Mark + Mend + ") + label;
    if (rid === 36 && enchant == null) return "Mend + " + label;
    return label;
  }
  const sources = Object.fromEntries(
    Object.keys(p.traits)
      .filter((k) => p.traits[k])
      .map((k) => [k, p.sources[k].map(provider).join(" or ")]),
  );
  const needsGuard = "Equip Smith’s Apron or Kiln Plate for Guard.";
  const needsSpark = has(8, 16, 17)
    ? "Equip Bottled Bolt or Moonlit Pin for Spark, or bring a teammate with Hearth Wand."
    : "Equip Hearth Wand, Firefly Bow or Bottled Bolt for Spark.";
  const needsMark =
    lune !== undefined
      ? "Equip Finch Bow or pair Ward with Lune’s Oracle 2 for Mark."
      : "Equip Finch Bow or Cloudwing Pin for Mark.";
  const needsWard =
    sylva !== undefined
      ? "Train Sylva to Druid 4, equip Dewglass Rod or pair Guard with Copper Bell for Ward."
      : "Equip Dewglass Rod or pair Guard with Copper Bell for Ward.";
  const needsFire =
    "Rain puts out fire. Bring Storm Lamp or Beacon Saber for Shelter.";
  const needsRain = "Choose a rainy route or equip Raincaller.";
  const needsSolo =
    "Split up on the Map. Choose a route that allows solo travel.";
  const needsBlade =
    "Equip Asa with a blade or saber, such as Applewood Blade.";
  const needsMend =
    "Bring Sylva, equip Briar Wand or pair Spark with Wickmage 4 for Mend.";
  const needsThorns =
    "Grow Thorns with Mend and Thornseed, Thornweaver 2, or Guard with Sentinel 4.";
  const needsEcho =
    "Bring Lune, equip Mirror Bell or pair Ward with Sentinel 5 for Echo.";
  const needsSpell =
    lune !== undefined
      ? "Bring Sylva for Mend, or pair Lune’s Spellweaver 2 with Spark for Moonbeam."
      : "Bring Sylva or Briar Wand for Mend, or equip Moonlace Rod for Moonbeam.";
  const routeMaterials = trip.route
    ? Object.keys(routes[trip.route].reward)
    : [p.plan.pick];
  const firstMaterial = routeMaterials[0];
  const lastMaterial = routeMaterials.at(-1);
  const scoutPick = p.plan.scout || Object.keys(p.reward)[0];
  const firstSpell = p.spells[0]?.name;
  const links = [];
  const add = (
    title,
    detail,
    { active = true, power = 0, material, via, redundant = false } = {},
  ) =>
    links.push({
      title,
      detail,
      active,
      power,
      material,
      via,
      redundant,
    });
  const missing = (title, detail) => add(title, detail, { active: false });
  const perks = {};
  function coveredTrigger(skill) {
    if (skill === "Duelist 4" || skill === "Thornweaver 4") {
      if (p.counterUsing && p.counterUsing !== skill)
        return (
          p.counterUsing + " already triggers the counter. Thorns strike once."
        );
    }
    if (skill === "Wickmage 5" || skill === "Spellweaver 5") {
      if (p.echoUsing && p.echoUsing !== "Half power" && p.echoUsing !== skill)
        return (
          p.echoUsing +
          " already repeats the spell at full power. Echo triggers once."
        );
    }
  }
  function tree(hero, branch, definitions) {
    const count = points(hero)[branch];
    const name = training(hero)[branch].name;
    perks[hero] ??= [];
    perks[hero][branch] = definitions.map(
      ([title, ready, on, off, supplies], i) => {
        const learned = i < count;
        const skill = name + " " + (i + 1);
        const other =
          supplies && p.sources[supplies]?.find((x) => x.skill !== skill);
        const alternative = coveredTrigger(skill);
        const redundant = Boolean(ready && (other || alternative));
        const detail =
          ready && skill === "Sentinel 2" && has(5)
            ? "Copper Bell also grants Ward. With Guard and Sentinel 2 you can swap the bell, losing its gear power."
            : ready && other
              ? supplies +
                " is already supplied by " +
                provider(other) +
                ". The effect applies once."
              : ready
                ? alternative || on
                : off;
        if (learned && !ready) missing(skill, off);
        return {
          title,
          learned,
          ready,
          active: learned && ready,
          detail,
          redundant,
        };
      },
    );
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
        "Keep Guard from " +
          sources.Guard +
          " and gain Ward. " +
          (trip.route === 4
            ? "Ward blocks the tower’s −4 penalty."
            : "Tower darkness only affects Bell Tower."),
        needsGuard,
        "Ward",
      ],
      [
        "Ward gives +2 power",
        Ward,
        "Ward from " + sources.Ward + ".",
        needsWard,
      ],
      [
        "Guard lets Mend grow Thorns",
        Guard && Mend,
        "Mend grows Thorns without Thornseed. Guard enables the counter.",
        !Guard ? needsGuard : needsMend,
        "Thorns",
      ],
      [
        "Ward grants Echo",
        Ward,
        firstSpell
          ? "Echo repeats " + firstSpell + " without Mirror Bell."
          : "Echo is ready. " + needsSpell,
        needsWard,
        "Echo",
      ],
    ]);
    tree(0, 1, [
      [
        "Asa’s blade or saber gives +1 power",
        blade,
        "Asa is carrying " + recipes[weapon(0)]?.name + ".",
        needsBlade,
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
      [
        "Asa’s blade and Mark enable a Thorns counter",
        blade && Mark && Thorns,
        Guard
          ? "Guard also enables the counter. It strikes once."
          : "Thorns can counter even without Guard.",
        !blade ? needsBlade : !Mark ? needsMark : needsThorns,
      ],
      [
        "Asa’s blade and Mark cast Moonbeam",
        blade && Mark,
        "Cast Moonbeam once for +4 power without Moonlace Rod.",
        !blade ? needsBlade : needsMark,
        "Moonbeam",
      ],
    ]);
  }
  if (heroes.includes(1)) {
    tree(1, 0, [
      [
        "Neri’s bow gives +1 power",
        bows.includes(weapon(1)),
        "Neri is carrying " + recipes[weapon(1)]?.name + ".",
        "Equip Neri with any bow, such as Finch Bow.",
      ],
      [
        "Gather one extra staple",
        true,
        p.plan.exchange
          ? "Scout 5 trades this staple for " + materials[p.plan.exchange] + "."
          : "+1 " +
            materials[p.plan.pick] +
            " on a clear. Choose it on the Map.",
      ],
      [
        "Mark gives extra loot",
        Mark,
        "+1 " + materials[scoutPick] + " on a clear with Mark.",
        needsMark,
      ],
      [
        "Choose the route reward from Scout 3",
        Mark && routeMaterials.length > 1,
        "Selected " +
          materials[scoutPick] +
          ". Choose a different reward on the Map.",
        !Mark ? needsMark : "Choose a route with more than one reward.",
      ],
      [
        "Exchange the Scout 2 staple with Mark and Echo",
        Boolean(p.plan.exchange),
        "Trade the staple for " + materials[p.plan.exchange] + " on a clear.",
        !Mark
          ? needsMark
          : !Echo
            ? needsEcho
            : routeMaterials.length < 2
              ? "Choose a route with more than one reward."
              : "Select a second route reward on the Map.",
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
        has(...wands),
        "Mark comes from " + source(...wands).join(" or ") + ".",
        "Give either traveler a wand, rod or crook.",
        "Mark",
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
      [
        "Spark casts Mend",
        Spark,
        "Spark casts Mend once for +2 power without Briar Wand.",
        needsSpark,
        "Mend",
      ],
      [
        "Spark lets Echo repeat full power",
        Boolean(Spark && Echo && firstSpell),
        "Echo repeats " + firstSpell + " at full power, up to +4.",
        !Spark ? needsSpark : !Echo ? needsEcho : needsSpell,
      ],
    ]);
  }

  // The roster slot depends on who joined the shop first. Both a weapon
  // requirement and a shared trait must be checked on this trip alone.
  function casterRank(i) {
    const hero = s.heroes[i].name;
    return [
      hero + "’s wand, rod or crook gives +1 power",
      wands.includes(weapon(i)),
      hero + " carries " + recipes[weapon(i)]?.name + ".",
      "Give " + hero + " a wand, rod or crook, such as Briar Wand.",
    ];
  }
  if (sylva !== undefined) {
    tree(sylva, 0, [
      casterRank(sylva),
      ["Gather one Herb", true, "+1 Herb on a clear."],
      [
        "Ward gives +2 power",
        Ward,
        "Ward from " + sources.Ward + ".",
        needsWard,
      ],
      [
        "Mend also grants Ward",
        Mend,
        "Sylva brings Mend on every trip. Ward blocks tower darkness and powers Druid 3.",
        needsMend,
        "Ward",
      ],
      [
        "Ward grants the last route material",
        Ward,
        "+1 " + materials[lastMaterial] + " on a clear with Ward.",
        needsWard,
      ],
    ]);
    tree(sylva, 1, [
      [
        "Guard gives +1 power",
        Guard,
        "Guard from " + sources.Guard + ".",
        needsGuard,
      ],
      [
        "Mend grows Thorns",
        Mend,
        "Sylva’s Mend grows Thorns. Add Guard or pair Thornweaver 4 with Sylva’s blade and Mark for a counter.",
        needsMend,
        "Thorns",
      ],
      [
        "Thorns in rain give +2 power",
        Thorns && rain,
        "Rain strengthens Thorns from " + sources.Thorns + ".",
        !Thorns ? needsThorns : needsRain,
      ],
      [
        "Sylva’s blade and Mark enable a Thorns counter",
        sylvaBlade && Mark && Thorns,
        "Sylva’s blade and Mark from " +
          sources.Mark +
          " let Thorns counter once for +3 without Guard.",
        !sylvaBlade
          ? "Equip Sylva with a blade or saber, such as Applewood Blade."
          : !Mark
            ? needsMark
            : needsThorns,
      ],
      [
        "Mark and Thorns give +2 power",
        Mark && Thorns,
        "Mark and Thorns add +2 even when there is no counter.",
        !Mark ? needsMark : needsThorns,
      ],
    ]);
  }
  if (lune !== undefined) {
    const needsMoonbeam =
      "Equip Moonlace Rod or give Lune Spark and Spellweaver 2.";
    tree(lune, 0, [
      [
        "Ward gives +1 power",
        Ward,
        "Ward from " + sources.Ward + ".",
        needsWard,
      ],
      [
        "Ward also grants Mark",
        Ward,
        "Ward from " + sources.Ward + " also marks the route.",
        needsWard,
        "Mark",
      ],
      [
        "Mark grants one Moonlit dew",
        Mark,
        "+1 Moonlit dew on a clear with Mark.",
        needsMark,
      ],
      [
        "Mark gives +2 power",
        Mark,
        "Mark from " + sources.Mark + ".",
        needsMark,
      ],
      [
        "Ward and Mark grant the first route material",
        Ward && Mark,
        "+1 " + materials[firstMaterial] + " on a clear with Ward and Mark.",
        !Ward ? needsWard : needsMark,
      ],
    ]);
    tree(lune, 1, [
      casterRank(lune),
      [
        "Spark casts Moonbeam",
        Spark,
        "Spark casts Moonbeam once for +4 power.",
        needsSpark,
        "Moonbeam",
      ],
      [
        "Moonbeam gives +1 power",
        p.traits.Moonbeam,
        "Moonbeam comes from " + sources.Moonbeam + ".",
        needsMoonbeam,
      ],
      [
        "Mend and Moonbeam give +2 power",
        Mend && p.traits.Moonbeam,
        "Both spells are active. Echo repeats only the first spell.",
        !Mend ? needsMend : needsMoonbeam,
      ],
      [
        "Ward lets Echo repeat full power",
        Boolean(Ward && Echo && firstSpell),
        "Ward lets Lune repeat " + firstSpell + " at full power, up to +4.",
        !Ward ? needsWard : !Echo ? needsEcho : needsSpell,
      ],
    ]);
  }

  const reasons = {
    "Sentinel · Guard": ["Sentinel 1", "Guard from " + sources.Guard + "."],
    "Sentinel · Ward": ["Sentinel 3", "Ward from " + sources.Ward + "."],
    "Duelist · Blade": [
      "Duelist 1",
      "Asa carries " + recipes[weapon(0)]?.name + ".",
    ],
    "Duelist · Solo": ["Duelist 2", "Asa travels alone."],
    "Duelist · Mark": ["Duelist 3", "Mark from " + sources.Mark + "."],
    "Scout · Bow": [
      "Scout 1",
      "Neri carries " + recipes[weapon(1)]?.name + ".",
    ],
    Scout: ["Scout 2", "Neri gathers your preferred staple on a clear."],
    "Scout · Mark": [
      "Scout 3",
      "Mark from " + sources.Mark + " adds one route material on a clear.",
    ],
    "Wickmage · Spark": ["Wickmage 1", "Spark from " + sources.Spark + "."],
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

  // These labels trace a bonus that was awarded by the engine. They never
  // award a second instance of a perk, spell or capped material.
  const catalysts = {
    6: "Mark",
    10: "Guard",
    11: "Spark",
    12: "Mark",
    13: "Spark",
    14: "Ward",
    16: rain ? "Rain + Spark" : "Spark",
    17: "Ward",
    18: "Rain",
    21: "Guard",
    22: "Rain + Spark",
    23: "Solo",
    24: "Rain + Mark",
    26: "Mark",
    27: "Guard",
    28: "Spark",
    29: "Ward",
    31: "Thorns",
    35: "Mend",
    37: "Guard",
    38: "Ward",
    42: "Echo",
  };
  function through(trait, effect, imprint) {
    const candidates = p.sources[trait]?.filter(
      (x) => imprint == null || x.enchant !== imprint,
    );
    if (!candidates?.length) return [trait, effect];
    const origin = candidates.find((x) => x.skill) || candidates[0];
    const label =
      origin.skill ||
      (origin.enchant != null
        ? enchantments[origin.enchant].name
        : recipes[origin.rid].name);
    return [label, trait, effect];
  }
  const paths = {
    "Sentinel 1": through("Guard", "Sentinel 1"),
    "Sentinel 3": through("Ward", "Sentinel 3"),
    "Duelist 1": [recipes[weapon(0)]?.name, "Duelist 1"],
    "Duelist 2": ["Solo", "Duelist 2"],
    "Duelist 3": through("Mark", "Duelist 3"),
    "Scout 1": [recipes[weapon(1)]?.name, "Scout 1"],
    "Scout 3": through("Mark", "Scout 3"),
    "Scout 4": ["Mark", "Scout 3", "Scout 4"],
    "Scout 5": ["Mark", "Echo", "Scout 5"],
    "Wickmage 1": through("Spark", "Wickmage 1"),
    "Druid 1": [recipes[weapon(sylva)]?.name, "Druid 1"],
    "Druid 2": ["Sylva", "Druid 2"],
    "Druid 3": through("Ward", "Druid 3"),
    "Druid 5": through("Ward", "Druid 5"),
    "Thornweaver 1": through("Guard", "Thornweaver 1"),
    "Thornweaver 3": ["Rain", "Thorns", "Thornweaver 3"],
    "Thornweaver 5": ["Mark", "Thorns", "Thornweaver 5"],
    "Oracle 1": through("Ward", "Oracle 1"),
    "Oracle 3": through("Mark", "Oracle 3"),
    "Oracle 4": through("Mark", "Oracle 4"),
    "Oracle 5": ["Ward", "Mark", "Oracle 5"],
    "Spellweaver 1": [recipes[weapon(lune)]?.name, "Spellweaver 1"],
    "Spellweaver 3": through("Moonbeam", "Spellweaver 3"),
    "Spellweaver 4": ["Mend", "Moonbeam", "Spellweaver 4"],
    Ignition: ["Spark", "Coalheart Saber", "Ignition"],
    Counter: ["Thorns", p.counterUsing, "Counter"],
    Echo:
      p.echoUsing && p.echoUsing !== "Half power"
        ? [firstSpell, p.echoUsing, "Echo"]
        : lune !== undefined
          ? [firstSpell, "Lune", "Echo"]
          : [firstSpell, "Echo"],
  };
  for (const spell of p.spells) {
    const origin =
      p.sources[spell.name].find((x) => x.hero === spell.hero) ||
      p.sources[spell.name][0];
    paths[spell.name] = origin.skill
      ? origin.skill === s.heroes[origin.hero].name
        ? [origin.skill, spell.name]
        : [
            origin.skill === "Duelist 5" ? "Blade + Mark" : "Spark",
            origin.skill,
            spell.name,
          ]
      : origin.enchant != null
        ? gilded(origin.enchant)
          ? [enchantments[origin.enchant].name, spell.name]
          : ["Guard", enchantments[origin.enchant].name, spell.name]
        : [recipes[origin.rid].name, spell.name];
  }
  // Use the exact trigger that survived the weather, party and material
  // checks. A gilded imprint can have a different trigger from its base form.
  for (const { id, via } of p.imprintEffects) {
    if (!via) continue;
    const name = enchantments[id].name;
    paths[name] = via.length > 1 ? [...via, name] : through(via[0], name, id);
  }
  for (const b of p.bonuses) {
    const rid = recipes.findIndex((r) => r.name === b.reason);
    const [title, detail] = reasons[b.reason] || [
      b.reason,
      b.detail || triggers[rid] || recipes[rid]?.effect,
    ];
    const via = catalysts[rid] ? through(catalysts[rid], title) : paths[title];
    const order =
      title === "Echo" && p.spells.length > 1
        ? " Spell order · " +
          p.spells
            .map((spell) => s.heroes[spell.hero].name + "’s " + spell.name)
            .join(" → ") +
          "."
        : "";
    add(title, detail + order, { ...b, via });
  }
  // New gathering perks respect existing loot sources on every route.
  // A capped material can count once on the trip and still be covered
  // on the individual training screen.
  function showCoveredReward(hero, rank, material) {
    const perk = perks[hero]?.[0][rank - 1];
    if (!perk?.active) return;
    const title = training(hero)[0].name + " " + rank;
    if (links.some((l) => l.title === title && l.material)) return;
    const paid = links.find((l) => l.material === material);
    if (!paid) return;
    perk.redundant = true;
    perk.detail =
      paid.title + " already provides the bonus " + materials[material] + ".";
    add(title, perk.detail, { redundant: true });
  }
  showCoveredReward(sylva, 2, "herb");
  showCoveredReward(sylva, 5, lastMaterial);
  showCoveredReward(lune, 3, "dew");
  showCoveredReward(lune, 5, firstMaterial);
  // An active gilded Eye redirects the pin itself. The preview also tells
  // us which qualifying finds were blocked by another source of that drop.
  const extras = p.imprintEffects
    .filter((x) => x.material)
    .map((x) => [enchantments[x.id].name, true, x.material]);
  if (trip.route >= 5) {
    const nativePin = withGear(6).some(
      ({ item }) =>
        !(p.magpieAvailable && item.enchant === 6 && item.gilded?.includes(6)),
    );
    extras.push(
      [recipes[6].name, nativePin && Mark, firstMaterial],
      [recipes[19].name, has(19) && coast, "copper"],
      [recipes[25].name, has(25) && coast, "thread"],
    );
  }
  for (const [name, eligible, material] of extras) {
    if (!eligible) continue;
    const paid = links.find((link) => link.material === material);
    if (paid && paid.title !== name)
      add(
        name,
        paid.title +
          " already supplies the extra " +
          materials[material] +
          ". These bonuses don’t stack.",
        { redundant: true },
      );
  }
  if (trip.route === 4 && !p.bonuses.some((b) => b.reason === "Darkness"))
    add(
      "Darkness dispelled",
      (Ward ? "Ward" : "Ember Lantern with Spark") +
        " prevents the tower’s −4 penalty. 4 power saved.",
      {
        via: Ward
          ? through("Ward", "Darkness blocked")
          : ["Spark", "Ember Lantern", "Darkness blocked"],
      },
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
  // A provider can matter without adding power itself. Keep the chain visible,
  // and distinguish a duplicate source from a second application.
  function traitLink(hero, branch, rank, via) {
    const perk = perks[hero]?.[branch][rank - 1];
    if (!perk?.active) return;
    const title = training(hero)[branch].name + " " + rank;
    add(title, perk.detail, { via, redundant: perk.redundant });
  }
  traitLink(0, 0, 2, ["Guard", "Sentinel 2", "Ward"]);
  traitLink(0, 0, 4, ["Mend", "Sentinel 4", "Thorns"]);
  traitLink(0, 0, 5, ["Ward", "Sentinel 5", "Echo"]);
  traitLink(1, 1, 2, [
    recipes[withGear(...wands)[0]?.item.rid]?.name,
    "Wickmage 2",
    "Mark",
  ]);
  traitLink(sylva, 0, 4, ["Mend", "Druid 4", "Ward"]);
  traitLink(sylva, 1, 2, ["Mend", "Thornweaver 2", "Thorns"]);
  traitLink(lune, 0, 2, ["Ward", "Oracle 2", "Mark"]);
  if (lune !== undefined && !firstSpell) {
    add(
      "Innate Echo",
      "Lune grants Echo even without Mirror Bell. Add a spell to use the repeat.",
      {
        via: ["Lune", "Echo"],
      },
    );
  }
  if (Guard && sentinel < 2) {
    const grants = p.sources.Ward?.find(
      (x) =>
        (x.enchant == null && [5, 29].includes(x.rid)) ||
        [5, 10, 29].includes(x.enchant),
    );
    if (grants) {
      const label =
        grants.enchant != null
          ? enchantments[grants.enchant].name
          : recipes[grants.rid].name;
      add(
        "Guard grants Ward",
        provider(grants) + " supplies Ward. Guard stays active.",
        { via: ["Guard", label, "Ward"], redundant: p.sources.Ward.length > 1 },
      );
    }
  }
  if (
    Thorns &&
    !(sentinel >= 4 && Guard) &&
    (has(36) || p.sources.Thorns.some((x) => x.enchant === 36))
  ) {
    const label = has(36) ? "Thornseed" : "Wild Seed";
    add("Thorns", sources.Thorns + " grows Thorns.", {
      via: ["Mend", label, "Thorns"],
    });
  }
  if (Thorns && !p.counterUsing)
    missing(
      "Counter",
      sylva !== undefined
        ? "Add Guard or use Thornweaver 4 with Sylva’s blade and Mark."
        : "Thorns need Guard or Duelist 4 with Asa’s blade and Mark.",
    );
  if (Echo && !firstSpell)
    missing("Repeat a spell", "Echo is ready. " + needsSpell);
  if (has(8) && !ignition) missing("Ignition", !Spark ? needsSpark : needsFire);
  // Trait imprints can supply an effect even when they add no power.
  // Inactive slots, unmet conditions and covered traits are distinct.
  const hints = {
    0: gilded(0) ? needsGuard : needsSolo,
    1: needsSolo,
    2: "Choose a dry route or gild Kindling.",
    3: needsSolo,
    4: "Visit Glasswing Wood or the Walking Forest.",
    5: !Guard ? needsGuard : "Choose a dry route or gild Clear Chime.",
    6: needsMark,
    8: !Spark ? needsSpark : needsFire,
    10: needsGuard,
    11: needsSpark,
    12: needsMark,
    14: !Ward ? needsWard : "Travel to the coast for extra dew.",
    16: !Spark ? needsSpark : needsRain,
    17: needsWard,
    18: needsRain,
    19: gilded(19)
      ? "Choose a route that lists Tide Copper."
      : "Visit the coast to find Tide Copper.",
    21: needsGuard,
    22: !Spark ? needsSpark : gilded(22) ? needsGuard : needsRain,
    23: needsSolo,
    24: !Mark ? needsMark : needsRain,
    29: needsGuard,
    31: needsThorns,
    32: needsMark,
    33: needsGuard,
    34: needsGuard,
    35: needsMend,
    36: !Mark && !gilded(36) ? needsMark : needsMend,
    37: needsGuard,
    38: needsWard,
    39: !Mark ? needsMark : gilded(39) ? "Bring Thorns or Echo." : needsThorns,
    40: "Cast Moonbeam with Moonlace Rod, Duelist 5 or Spellweaver 2.",
    41: Thorns ? needsGuard : needsThorns,
    42: !Ward ? needsWard : needsMend,
    43: Echo ? needsSpell : needsEcho,
    44: !Mark ? needsMark : needsSpark,
  };
  for (const { id, via } of p.imprintEffects) {
    if (via) continue;
    const { name } = enchantments[id];
    const traits = Object.keys(p.sources).filter((key) =>
      p.sources[key].some((source) => source.enchant === id),
    );
    if (!traits.length) {
      if (id === 9 && Spark)
        add(name, "Spark is already present.", { redundant: true });
      else missing(name, hints[id] || enchantments[id].effect);
      continue;
    }
    const covered = traits.every((key) =>
      p.sources[key].some((source) => source.enchant !== id),
    );
    const text = traits.join(" and ");
    add(
      name,
      covered
        ? "Another source already provides " + text + "."
        : "Supplies " + text + " to this party.",
      { redundant: covered, via: covered ? undefined : [name, text] },
    );
  }
  for (const { item } of equipped) {
    for (const id of item.learned || [])
      if (id !== item.enchant && !inherits(id).length)
        missing(
          enchantments[id].name,
          "Activate this imprint on " +
            recipes[item.rid].name +
            " in Inventory.",
        );
  }
  const conditions = [
    [[5, 10, 21, 27, 37], Guard, needsGuard],
    [[6, 26], Mark, needsMark],
    [[11, 16, 28], Spark, needsSpark],
    [[17, 29, 38], Ward, needsWard],
    [[31], Thorns, needsThorns],
    [[35, 36], Mend, needsMend],
    [[42], Echo, needsEcho],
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
