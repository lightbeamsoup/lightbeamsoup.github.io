import { routes, heroKind } from "./game.js?v=12";
import {
  chapters,
  bonds,
  storyState,
  sharedBond,
  unlockLine,
} from "./stories.js";

// Optional scenes are read at the shop, so a traveler need not be the speaker.
const tales = {
  ledger: [
    "The parcel Neri carried out of the orchard contains a brass bell, a spool of red cord and a page torn from the king’s toll book.",
    [
      "Neri",
      "I knew every house on this run. Even the one with the goose. See this big blank here? That’s a whole village.",
    ],
    "She rings the bell. For a heartbeat the paper smells of fresh bread. Then the smell is gone.",
    [
      "Asa",
      "The king’s clerks scrape the names off at night. Hold it up to a light. There’s a moth pressed between the pages.",
    ],
  ],
  ink: [
    "Under the mark, silver wings lift off the page. A line of moths settles in the shape of a road that ends at the bakery door.",
    [
      "Neri",
      "Little Oven. That was its name. I brought them letters every Tuesday.",
    ],
    "You write it down in moth ink. The letters start to fade at once. Asa cups her hands around them.",
    [
      "Asa",
      "The watch kept a ward on the tower ledger so nobody could change it. What if we used it to keep a name?",
    ],
  ],
  rollcall: [
    "Beneath the ward, the letters hold. You tap a teaspoon against the parcel bell and call Little Oven by name.",
    "All the empty hooks in the tower swing toward the sea. Then, very faintly, someone taps a spoon back.",
    [
      "Asa",
      "When I took watch, I swore to answer every call. I’d like to keep that part of the oath.",
    ],
    "You tie the bell above the shop door. At closing time a grain of salt falls out of it.",
  ],
  key: [
    "The ferryman pays for a hinge repair with a key. It has no teeth, only a tiny glass window.",
    [
      "Neri",
      "Look through it. See those people waiting on the stairs? They’re standing six feet underwater.",
    ],
    "One of them holds a loaf above her head in a little paper bag. A rain cloud crosses the harbor and the window goes dark.",
  ],
  signal: [
    "A spark jumps between the wet steps. Through the key you see a woman in a floury apron flashing a hand mirror. Three short lights and one long.",
    [
      "Asa",
      "Old coast code. It means we have children aboard. The king ordered us to put out the lamps when we saw it.",
    ],
    "She trims a wick and tests the glass against a jug of water. The little lamp burns on beneath it.",
  ],
  refuge: [
    "The sheltered beacon shines through the storm. A second harbor swims into view under the first. Dozens of little boats come in with their sails stitched from bedsheets.",
    "At your counter the baker empties her bag. Inside the loaf, where the soft middle should be, is an apple sapling.",
    [
      "Neri",
      "She says they planted a pip for every family still missing. The others have walked inland.",
    ],
    "In the morning, a trail of muddy root prints leads away from the shop.",
  ],
  roots: [
    "By dawn the Walking Forest has crept up to your back step. Every tree wears a brass house number.",
    "You rest your cheek against number twelve. Inside, someone is chopping onions. A child is practicing the first three notes of a scale, over and over.",
    [
      "Asa",
      "There were houses like these along the road before the king sent us to clear it. I thought the families got away.",
    ],
  ],
  nursery: [
    "The split in a seedling’s bark knits shut. Behind you, the waterfall stops in midair. In each suspended drop you see a room, set for supper.",
    "The child in number twelve makes it to the fourth note. You hum the fifth. A small hand waves through the water.",
    "Back at the forge a thorn has worked its way into your apron. It bends toward the queen’s throne, sharp end first.",
  ],
  ring: [
    "The thorns turn a blow back upon a black iron hoop buried in the throne. It breaks. In the hollow underneath, a woman’s voice finally draws breath.",
    "“I gave the houses legs,” the forest queen tells you. “I couldn’t make the doors open. The king took all the thresholds to the abbey.”",
    "You forge the broken hoop into a door knocker. The first time it strikes the anvil, every mirror in the shop swings open an inch.",
  ],
  reflection: [
    "In the silver of a spoon, your shop has a second counter. There’s a little girl on the far side, standing on a crate to see over it.",
    [
      "Neri",
      "She’s been waiting all morning. She mouths the same thing every time the cloister bell rings.",
    ],
    "You push the spoon close to your ear. The sound of a whole village slips past too quickly to catch.",
  ],
  choir: [
    "The second casting lingers in the cloister. In the space between the notes, you hear the girl clearly.",
    "“I know my address. Twelve, Baker’s Row, Little Oven. I need a bell for our door so Mama can find us when she gets back.”",
    "You make the smallest bell you’ve ever cast. There’s a hairline crack in the silver between her palm and yours. Light leaks through it.",
  ],
  home: [
    "Mend seals the crack around the bell. Moonlight lays a doorstep at your feet. When the spell sounds again, the girl pulls her half of the red cord.",
    "Your shop door swings open onto Baker’s Row. A woman in a floury apron drops a sack of apples. Neither of them lets go for a long time.",
    ["Neri", "We’ll need a new delivery book. A thick one."],
    "That night a black envelope slips under the door. It holds a bill from the Sky Foundry for one stolen village. At the bottom, in your own handwriting, is a receipt.",
  ],
};
const letters = {
  parcel: [
    [
      [
        "Neri",
        "They kicked me out of the post for losing one letter. I still carry it. Look at the address.",
      ],
      ["Asa", "‘To the knight who let us through.’ I don’t think you lost it."],
    ],
    [
      [
        "Asa",
        "I opened the gate for a minute. It was the only thing I did right that winter.",
      ],
      [
        "Neri",
        "It took forty of us a whole evening to sign that letter. You can take a minute to read it.",
      ],
      "Asa smooths out the folds. Neri waits, quite still, until the last name.",
    ],
  ],
  oath: [
    [
      [
        "Sylva",
        "There’s a bite out of every sword you bring me. Do knights eat iron?",
      ],
      [
        "Asa",
        "When the order came to cut the orchard down, we tried to make the job last until spring.",
      ],
    ],
    [
      [
        "Sylva",
        "I found the stump you left. Three little branches, all in flower.",
      ],
      ["Asa", "Will you show me?"],
      "They return at sunset with a crooked walking stick for the old captain. One pink bud is just beginning to open.",
    ],
  ],
  pardon: [
    [
      [
        "Lune",
        "You put in for a pardon twelve times. That’s a lot of faith in the royal office.",
      ],
      [
        "Asa",
        "I wanted them to admit there was a trial. My sister still thinks I ran.",
      ],
    ],
    [
      [
        "Lune",
        "Here. A copy of the minutes. I kept the scraps we used to blot the king’s signature.",
      ],
      ["Asa", "Would you sit with me while I write to her?"],
      "Lune draws up a chair and quietly turns the inkpot to Asa’s left hand.",
    ],
  ],
  seed: [
    [
      ["Neri", "How much does a forest weigh? I’ve got a limit."],
      [
        "Sylva",
        "This one fits under your tongue. Try very hard not to sneeze.",
      ],
    ],
    [
      "A tiny white flower has taken root in the lining of Neri’s mailbag.",
      ["Neri", "Can I keep it? It turns toward the next house on my run."],
      [
        "Sylva",
        "All right. On Sundays you have to take it somewhere you want to go.",
      ],
    ],
  ],
  post: [
    [
      [
        "Lune",
        "Every time I dream about my father, there’s another letter on the table. I can never stay asleep long enough to answer.",
      ],
      ["Neri", "Leave your reply by the window. I work nights too."],
    ],
    [
      "A little envelope waits beneath Lune’s pillow. All it holds is a badly drawn rabbit.",
      ["Lune", "He used to put these in my lunch. How did you know?"],
      [
        "Neri",
        "Couriers don’t read the mail. But I’ll tell you he asked for more paper.",
      ],
    ],
  ],
  bell: [
    [
      [
        "Sylva",
        "You tie your bells with a left-handed knot. My brother did that. He said he learned it from a girl who lived in a mirror.",
      ],
      ["Lune", "Did he have a gap between his front teeth?"],
    ],
    [
      "Lune whistles through two fingers. A bell answers from a pocket in Sylva’s coat.",
      [
        "Lune",
        "He made me promise I’d come and find you when the doors opened.",
      ],
      [
        "Sylva",
        "You did. Come home with me tonight. He always sets a place for you.",
      ],
    ],
  ],
};

export const tiers = [
  "I · Village & II · Cinderweave",
  "III · Stormglass",
  "IV · Briarheart",
  "V · Moonlace",
];
const labels = ["Valley", "Coast", "Forest", "Abbey", "Bonds"];
const emblems = ["Home", "Compass", "TreePine", "Moon", "Heart"];
export function readyRewards(s) {
  return [...chapters, ...bonds].filter((e) => {
    if (!e.reward) return false;
    const progress = storyState(s, e.id);
    return progress.completed && !progress.claimed;
  });
}

export function createJournal({
  state,
  btn,
  show,
  action,
  icon,
  esc,
  note,
  materials,
  portraitKind,
  places,
  openMap,
}) {
  const face = (name) => portraitKind(heroKind({ name }));
  function scene(lines) {
    return (
      '<div class="passage">' +
      lines
        .map((l) =>
          typeof l === "string"
            ? `<p>${l}</p>`
            : `<div class="quoteLine">${face(l[0])}<p><b>${l[0]}</b>“${l[1]}”</p></div>`,
        )
        .join("") +
      "</div>"
    );
  }
  function openReward() {
    const [target] = readyRewards(state());
    open(target?.region ?? (target ? 4 : undefined), target?.id);
  }
  function button(compact = false) {
    const ready = readyRewards(state());
    const target = ready[0];
    return btn(
      icon("BookOpen") +
        " Journal" +
        (target
          ? `<span class="storyCount">${ready.length}${compact ? "" : " to collect"}</span>`
          : ""),
      openReward,
      "soft wide journalButton",
      false,
      target ? "Journal · " + ready.length + " to collect" : "Journal",
    );
  }
  function reportLink(line, back) {
    const intro = chapters.find(
      (e) => !e.after && routes[e.route].first === line,
    );
    const page =
      intro ||
      chapters.find((e) => e.after && unlockLine(e) === line) ||
      bonds.find((e) => unlockLine(e, 1) === line || unlockLine(e, 2) === line);
    if (!page) return "";
    const stage = page.pair
      ? line === unlockLine(page, 1)
        ? " · 1/2"
        : " · 2/2"
      : "";
    return btn(
      icon(page.pair ? "Heart" : "BookOpen", 17) +
        "<span>" +
        esc(page.title + stage) +
        "</span>" +
        icon("ChevronRight", 15),
      () => open(page.region ?? 4, page.id, back),
      "briefLink text",
      false,
      intro ? "Read · " + intro.title : line,
    );
  }
  function entry(e, d, focus) {
    const s = state(),
      { unlocked, completed, claimed, visits } = storyState(s, e.id);
    const read = e.pair ? !!visits.length : completed;
    const ready = e.reward && completed && !claimed;
    const caption = e.pair
      ? e.pair.join(" & ") + " · " + visits.length + "/2"
      : ready
        ? "Reward ready"
        : completed
          ? "Unlocked"
          : unlocked
            ? "Challenge"
            : "Locked";
    const hint = e.pair
      ? unlocked
        ? completed
          ? ""
          : visits.length
            ? "Clear a different route together."
            : "Clear two different routes together."
        : "Recruit " +
          e.pair
            .filter((name) => !s.heroes.some((h) => h.name === name))
            .join(" and ") +
          " first."
      : e.after && !unlocked
        ? "Finish “" + chapters.find((c) => c.id === e.after).title + "” first."
        : e.goal;
    const content = e.pair
      ? visits
          .map(
            (r, i) =>
              `<h4>${i + 1} · ${routes[r].name}</h4>` + scene(letters[e.id][i]),
          )
          .join("")
      : read
        ? scene(tales[e.id])
        : "";
    return `<details class="journalPage ${read ? "earned" : ""}" ${focus === e.id ? "open" : ""}>
      <summary>${e.pair ? '<span class="pairFaces">' + e.pair.map(face).join("") + "</span>" : icon(!unlocked ? "Lock" : completed ? "CircleCheck" : "Flag", 21)}<span><small>${caption}</small><b>${e.title}</b></span>${icon("ChevronDown", 16)}</summary>
      ${!completed ? `<p class="objective">${hint}</p>` : ""}
      <div class="pageBody">${content}
      ${!completed && unlocked && e.hint ? note(e.hint) : ""}
      ${completed && !e.pair ? note("✓ " + e.goal) : ""}
      ${e.reward ? `<div class="rewardLine">${icon(claimed ? "CircleCheck" : "Gem", 16)} ${claimed ? "Collected" : "Reward"} · ${materials(e.reward)}</div>` : ""}
      ${ready ? (s.closed ? note("Collect when your shop opens at dawn.") : btn("Collect reward", () => action({ type: "claimStory", id: e.id }, () => open(d, e.id)), "wide")) : !completed && unlocked ? btn("View on map", () => openMap(e.route), "soft wide") : ""}
      </div></details>`;
  }
  function open(d = 0, focus = null, back) {
    const entries = d === 4 ? bonds : chapters.filter((c) => c.region === d);
    const n = entries.filter((e) => storyState(state(), e.id).completed).length;
    if (!focus && d !== 4)
      focus =
        entries.filter((e) => storyState(state(), e.id).completed).at(-1)?.id ||
        entries[0].id;
    show(
      "Keeper’s journal",
      () => `<div class="journalTabs">${labels.map((l, i) => btn(icon(emblems[i], 17) + l, () => open(i, null, back), d === i ? "" : "soft")).join("")}</div>
   ${d === 4 ? `<div class="bondHead"><h3>Between friends · ${n}/6</h3>${note("Send a pair together. Each of their first two different clears opens a scene. The second earns a gift.")}</div>` : `<div class="chapterArt" style="background-position:${(d % 2) * 100}% ${Math.floor(d / 2) * 100}%"><div><small>${tiers[d]} · ${n}/3</small><h3>${places[d]}</h3></div></div>`}
   <div class="bookPages">${entries.map((e) => entry(e, d, focus)).join("")}</div>
   ${note("Opening scenes remember earlier clears. Challenges and bonds count new trips. Reading and collecting cost no work.")}`,
      back,
    );
    if (focus && focus !== entries[0].id)
      document
        .querySelector(".journalPage[open]")
        ?.scrollIntoView({ block: "nearest" });
  }
  function goal(route, p) {
    const e = chapters.find((c) => c.route === route);
    if (!e) return "";
    const st = storyState(state(), e.id);
    if (st.completed) return "";
    const ready = p && !p.error && (!e.after || (st.unlocked && e.matches(p)));
    const hint =
      !st.unlocked && e.after
        ? "First · " + chapters.find((c) => c.id === e.after).title
        : e.goal;
    return btn(
      icon(ready ? "CircleCheck" : "BookOpen", 17) +
        `<span>${ready ? "On clear · " : ""}${e.title}<small>${hint}</small></span>` +
        icon("ChevronRight", 15),
      () => open(e.region, e.id),
      "storyHint soft" + (ready ? " matches" : ""),
    );
  }
  function forecast(t, p) {
    const s = state(),
      b = sharedBond(s, t);
    let out = goal(t.route, p);
    if (!b || p.error) return out;
    const { completed, visits } = storyState(s, b.id);
    if (completed) return out;
    return (
      out +
      btn(
        icon("Heart", 17) +
          (visits.includes(t.route)
            ? "Bond · Try another route"
            : "On clear · " + b.title + " · " + (visits.length + 1) + "/2"),
        () => open(4, b.id),
        "text storyHint",
      )
    );
  }
  return { open, openReward, button, forecast, goal, reportLink };
}
