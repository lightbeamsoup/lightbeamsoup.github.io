import * as G from "./game.js?v=12";

const stories = {
  Sylva: {
    title: "A splint for a sapling",
    scene: "forestView",
    quote:
      "The king struck our village from the toll book. All I have left is this seedling at Fern Falls. May I copy the ribs of your coat to splint its stem?",
    welcome:
      "Look, a new leaf! I’ll tie a bell to its branch with red string. When the others find their way home, they’ll hear it.",
    ability: "Casts Mend for +2 power on every trip.",
    proof: "Show a coat with Guard",
    supplies:
      "Gather Heartbriar at Rootway. Pick Herb on Orchard Lane or buy it at the market.",
    training:
      "Druid 2 gathers an extra Herb on a clear. Thornweaver 2 grows Thorns from Mend. Give the party Guard to counter for +3 power.",
  },
  Lune: {
    title: "The silent bell",
    scene: "abbeyView",
    quote:
      "As abbey scribe, I tied a red string for each refugee the king erased. Lend me a spell so this bell can speak their names again.",
    welcome:
      "Did you hear that? My sister’s name. I’ll carry the bell for you. There are so many more names to read.",
    ability: "Echo repeats the first spell at half power.",
    proof: "Show Ward or Echo gear",
    supplies:
      "Silver Road rewards both materials. You can also buy Moonlit dew at the market.",
    training:
      "Oracle 2 turns Ward into Mark while keeping Ward. Spellweaver 2 casts Moonbeam with Spark. If Moonbeam is first, Echo adds +2 power.",
  },
};

export function createRecruit({
  state,
  btn,
  show,
  action,
  icon,
  note,
  sprite,
  esc,
  materials,
  portraitKind,
  go,
  train,
  craft,
  tag,
  section,
}) {
  function progress(q) {
    const costs = Object.entries(q.cost).map(([key, need]) => {
      const have = state().mats[key] ?? 0;
      return { key, need, have, enough: have >= need };
    });
    const supplied = costs.every((c) => c.enough);
    const count = [q.unlocked, q.example, supplied].filter(Boolean).length;
    return { costs, supplied, count };
  }

  function card(q) {
    const story = stories[q.name];
    const { count } = progress(q);
    const status = !q.unlocked
      ? icon("Lock", 14) + "Clear " + G.routes[q.route].name
      : count < 3
        ? icon("ScrollText", 15) + count + "/3 · View quest"
        : icon("CircleCheck", 15) +
          (state().closed ? "Recruit at dawn" : "Ready to recruit");
    return btn(
      `${portraitKind(G.heroKind(q))}
       <span class="recruitCopy">
         <span class="recruitName">${q.name}<small>${icon("Sparkles", 14)} ${q.innate}</small></span>
         <span>${story.title}</span>
         <small class="recruitStatus">${status}</small>
       </span>
       ${icon("ChevronRight", 21)}`,
      () => quest(q.name),
      "recruitCard " + story.scene,
      false,
      q.name + " quest",
    );
  }

  function cards(includeLocked = false) {
    const available = G.quests
      .map(({ name }) => G.recruitment(state(), name))
      .filter((q) => !q.joined && (includeLocked || q.unlocked));
    if (!available.length) return "";
    return (
      section("Companion quests", tag("Optional")) +
      `<div class="duo recruitCards">${available.map(card).join("")}</div>`
    );
  }

  function banner(q, story) {
    const kind = G.heroKind(q);
    return `<div class="recruitHero ${story.scene}">
      ${portraitKind(kind)}
      <div><h3>${q.name}</h3>
        <small>${G.branches[kind].map((b) => b.name).join(" · ")}</small>
        <p>${story.ability}</p>
      </div>
    </div>
    <p class="quote recruitQuote">“${q.joined ? story.welcome : story.quote}”</p>`;
  }

  function welcome(q, story) {
    const s = state();
    const index = s.heroes.findIndex((h) => h.name === q.name);
    const h = s.heroes[index];
    const free = G.level(h.xp, s.cleared) - h.points[0] - h.points[1];
    return (
      banner(q, story) +
      `<h4>${h.xp} XP · ${free} skill ${free === 1 ? "point" : "points"} available</h4>` +
      note(story.training) +
      btn(
        icon("Sparkles") +
          (free && !s.closed ? "Spend skill points" : "View skills"),
        () => train(index),
      ) +
      btn(icon("Users") + "Open Party", () => go(3), "soft")
    );
  }

  function step(done, symbol, title, detail) {
    return `<li class="${done ? "met" : ""}">
      <span role="img" aria-label="${done ? "Complete" : "Needed"}">${icon(done ? "CircleCheck" : symbol, 19)}</span>
      <div><strong>${title}</strong>${detail}</div>
    </li>`;
  }

  function proof(q) {
    const item = q.example;
    if (item) {
      const label = G.recipes[item.rid].name;
      return `<small class="recruitExample">${sprite(item.rid)}<span>${item.name ? esc(item.name) + " · " : ""}${label}</span></small>`;
    }
    const rid = q.proof[0];
    const recipe = G.recipes[rid];
    const s = state();
    const hint =
      q.name === "Lune"
        ? "<small>Ward must work without Guard. A Mirror Bell also counts.</small>"
        : "";
    if (!q.unlocked || s.closed)
      return hint + `<small>Try ${recipe.name}.</small>`;
    return (
      btn(
        sprite(rid) + "Craft " + recipe.name,
        () => craft(rid),
        "soft recruitMake",
      ) + hint
    );
  }

  function checklist(q, story) {
    const s = state();
    const route = G.routes[q.route].name;
    const { costs, supplied } = progress(q);
    const amounts = costs
      .map(({ key, need, have, enough }) =>
        tag(
          `<span class="${enough ? "" : "red"}">${G.materials[key]} ${have}/${need}</span>`,
        ),
      )
      .join("");
    return (
      banner(q, story) +
      `<ul class="recruitList">
        ${step(
          q.unlocked,
          "MapPin",
          "Clear " + route,
          !q.unlocked
            ? "<small>Earlier clears count. You can recruit either companion first.</small>"
            : "",
        )}
        ${step(
          q.example,
          "Shield",
          story.proof,
          "<small>Equipped or listed gear counts. You keep it.</small>" +
            proof(q),
        )}
        ${step(
          supplied,
          "Package",
          "Bring materials",
          '<div class="tags">' +
            amounts +
            "</div>" +
            (supplied ? "" : `<small>${story.supplies}</small>`),
        )}
      </ul>` +
      (s.closed
        ? note("The shop is closed. Recruit at dawn.")
        : !q.unlocked || !supplied
          ? btn(icon("Map") + "Open Map", () => go(4), "soft")
          : "") +
      btn(
        `<span>Recruit ${q.name}<small>${materials(q.cost)} · 0&nbsp;work</small></span>`,
        () => action({ type: "recruit", name: q.name }, () => quest(q.name)),
        "recruitConfirm",
        Boolean(q.error),
      )
    );
  }

  function quest(name) {
    const q = G.recruitment(state(), name);
    const story = stories[name];
    show(q.joined ? "Welcome, " + name : story.title, () =>
      q.joined ? welcome(q, story) : checklist(q, story),
    );
  }

  return { cards, quest };
}
