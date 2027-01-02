import { preview, routes, heroKind } from "./game.js?v=12";

const letter = (i) => (i ? "B" : "A");
const nextRoute = (s) => Math.min(routes.length - 1, s.cleared);

// Prefer a previously cleared destination the second team can handle
// without spending a supply. Never silently change a draft on gear changes.
export function practice(s, heroes, avoid) {
  const choices = [];
  for (
    let route = Math.min(s.cleared - 1, routes.length - 1);
    route >= 0;
    route--
  ) {
    if (route === avoid) continue;
    const t = { heroes, route },
      p = preview(s, t);
    if (p.error) continue;
    if (p.chance === 100 && !p.tonic && !p.clearwater) return t;
    choices.push({ t, p });
  }
  return (
    choices.sort((a, b) => b.p.chance - a.p.chance)[0]?.t || {
      heroes,
      route: 0,
    }
  );
}
export function suggested(s, route = nextRoute(s)) {
  const roster = s.heroes.map((_, i) => i);
  const first = { heroes: roster.slice(0, 2), route };
  return roster.length <= 2
    ? [first]
    : [first, practice(s, roster.slice(2), route)];
}

export function createParties({
  state,
  draft,
  setPlans,
  show,
  btn,
  portraitKind,
  note,
  icon,
  row,
}) {
  function lineup() {
    const plans = draft();
    const s = state();
    const resting = s.heroes.filter(
      (_, i) => !plans.some((t) => t.heroes.includes(i)),
    );
    const seat = (i, index) => {
      const id = plans[i].heroes[index],
        h = s.heroes[id];
      return btn(
        h ? portraitKind(heroKind(h)) + h.name : icon("CirclePlus", 26) + "Add",
        () => pick(i, index),
        "soft member",
        false,
        `Party ${letter(i)} · ${h ? "Change " + h.name : "Add member"}`,
      );
    };
    function pick(i, index) {
      const current = plans[i].heroes[index];
      const h = s.heroes[current];
      const edit = (id) => {
        const teams = plans.map((t) => [...t.heroes]);
        const other = teams.find((team) => team.includes(id));
        if (other) {
          const pos = other.indexOf(id);
          if (h) other[pos] = current;
          else other.splice(pos, 1);
        }
        if (id === undefined) teams[i].splice(index, 1);
        else teams[i][index] = id;
        setPlans(
          plans.map((t, j) =>
            teams[j].join() === t.heroes.join()
              ? t
              : { route: t.route, pick: t.pick, heroes: teams[j] },
          ),
        );
      };
      show(
        `Party ${letter(i)} · ${h ? h.name : "Add member"}`,
        () =>
          note(
            h
              ? "Swap with another party or take someone who’s resting."
              : "Choose someone who’s resting or move a member of another pair.",
          ) +
          s.heroes
            .map((hero, id) => {
              const j = plans.findIndex((t) => t.heroes.includes(id));
              if (j === i || (!h && j >= 0 && plans[j].heroes.length === 1))
                return "";
              return btn(
                portraitKind(heroKind(hero)) +
                  `<span>${hero.name}<small>${j < 0 ? "Resting" : "Party " + letter(j) + " · " + routes[plans[j].route].name}</small></span>` +
                  icon("ChevronRight", 16),
                () => edit(id),
                "tile",
                false,
                (j >= 0 && h ? "Swap with " : "Choose ") + hero.name,
              );
            })
            .join("") +
          (h && plans[i].heroes.length > 1
            ? btn("Rest " + h.name, () => edit(undefined), "soft")
            : ""),
      );
    }
    const toggle = (n) => {
      if (n === plans.length) return;
      if (n === 1) return setPlans([plans[0]]);
      const free = s.heroes
        .map((_, i) => i)
        .filter((i) => !plans[0].heroes.includes(i));
      setPlans([plans[0], practice(s, free.slice(0, 2), plans[0].route)]);
    };
    return `<div id="formation" class="stack">
    ${row(...["One party", "Two parties"].map((l, i) => btn(l, () => toggle(i + 1), plans.length === i + 1 ? "" : "soft")))}
    <div class="teams">${plans.map((t, i) => `<div><h4>Party ${letter(i)}</h4><div class="members">${seat(i, 0)}${t.heroes.length === 2 || resting.length || plans[1 - i]?.heroes.length === 2 ? seat(i, 1) : ""}</div></div>`).join("")}</div>
    ${note((resting.length ? "Resting · " + resting.map((h) => h.name).join(" & ") + ". " : "") + "Tap a portrait to change the team. Bosses need a pair." + (plans.length === 2 && plans.some((t) => t.heroes.length === 2) ? " Pick different destinations." : ""))}
    </div>`;
  }
  function controls(chosen) {
    const s = state(),
      plans = draft();
    if (s.heroes.length > 2) return lineup();
    return row(
      ...["Travel together", "Split up"].map((label, i) =>
        btn(
          label,
          () => {
            const solo = { heroes: [0], route: chosen };
            if (preview(s, solo).error) solo.route--;
            setPlans(
              i ? [solo, { heroes: [1], route: 0 }] : suggested(s, chosen),
            );
          },
          plans.length === i + 1 ? "" : "soft",
        ),
      ),
    );
  }
  function choose(route) {
    const plans = draft();
    return plans
      .map((t, i) =>
        btn(
          plans.length === 1
            ? "Choose route"
            : "Party " +
                letter(i) +
                " · " +
                t.heroes.map((j) => state().heroes[j].name).join(" & "),
          () => {
            setPlans(
              plans.map((p, j) =>
                i === j ? { route, heroes: p.heroes, pick: p.pick } : p,
              ),
            );
            document
              .querySelector("#itineraries")
              ?.scrollIntoView({ block: "start" });
          },
        ),
      )
      .join("");
  }
  return { controls, choose };
}
