export const jobs = ["Vineyard", "Tasting room", "Cellar"];
export const people = [
  ["Luc Moreau", 370],
  ["Ana Petit", 340],
  ["Camille Roy", 395],
  ["Hugo Laurent", 360],
  ["Léa Simon", 320],
];
export function start() {
  return {
    turn: 0,
    cash: 25000,
    stock: 1500,
    price: 24,
    quality: 75,
    rep: 25,
    vines: 80,
    acres: 2,
    staff: [0, 1, -1, -1, -1],
    wages: people.map((p) => p[1]),
    done: [],
    picked: false,
    private: false,
    batch: null,
    log: [],
    sales: 0,
    sold: 0,
    produced: 0,
    spent: 0,
    years: [],
    harvests: [],
    pruned: false,
  };
}
export function status(s) {
  const t = Math.min(s.turn, 103),
    w = (t % 52) + 1,
    year = 1 + Math.floor(t / 52),
    season = Math.floor((w - 1) / 13);
  const weather = (t * 17 + Math.floor(t / 3) * 3 + year - 1) % 11;
  const rain = weather >= 8,
    heat = season === 1 && weather < 3;
  const crew = jobs.map((_, i) =>
    s.staff.reduce(
      (n, j, k) => n + (j === i ? s.wages[k] / people[k][1] : 0),
      0,
    ),
  );
  const payroll = s.staff.reduce((n, j, k) => n + (j < 0 ? 0 : s.wages[k]), 0);
  const cost = payroll + 180 + (s.private ? 65 : 0);
  const demand = Math.max(
    0,
    Math.round(
      (34 +
        s.rep * 0.38 +
        (s.quality - 70) * 0.6 +
        [0, 10, 4, -7][season] +
        (s.done.includes("event") ? 28 : 0) -
        (rain ? 7 : 0)) *
        (24 / s.price) ** 1.65,
    ),
  );
  const units = Math.min(s.stock, demand, Math.floor(52 * crew[1]));
  const capacity = s.private ? 5400 : 3000;
  const fruit = Math.floor(
    (((s.acres - (s.planted === year ? 1 : 0)) * 1450 * s.vines) / 100) *
      (w < 29 ? 0.88 : w >= 31 ? 1.06 : 1),
  );
  const yieldSize = Math.min(capacity, fruit);
  const score = Math.max(
    1,
    Math.min(
      100,
      Math.round(
        s.vines * 0.55 +
          39 +
          [-13, -6, 0, 5, 7, 3, -5][w - 27] -
          (rain ? 8 : 0) +
          (s.private ? 4 : 0),
      ),
    ),
  );
  return {
    w,
    year,
    season,
    crew,
    payroll,
    cost,
    demand,
    units,
    capacity,
    fruit,
    yieldSize,
    score,
    temp: [16, 26, 17, 6][season] + (weather % 5) - (rain ? 3 : 0),
    rain,
    heat,
    weather: heat
      ? "Heatwave"
      : rain
        ? "Rainy"
        : weather > 4
          ? "Cloudy"
          : "Sunny",
    stage: s.picked
      ? "Harvested"
      : w < 6
        ? "Bud break"
        : w < 14
          ? "Flowering"
          : w < 22
            ? "Fruit set"
            : w < 27
              ? "Ripening"
              : w < 34
                ? "Harvest"
                : "Dormant",
  };
}
export function actions(s) {
  const { w, year, crew, capacity, yieldSize, score, rain, heat } = status(s);
  const list = [];
  const order = year === 2 ? 240 : 120,
    offer = order * Math.round(12 + s.rep / 12 + s.quality / 25);
  const add = (
    id,
    name,
    detail,
    cost,
    job,
    apply,
    block = "",
    icon = "sprout",
  ) => {
    if (!s.done.includes(id))
      list.push({
        id,
        name,
        detail,
        cost,
        job,
        apply,
        icon,
        block:
          block ||
          (crew[job] === 0
            ? "Assign staff"
            : cost > 0 && cost > s.cash
              ? "Low funds"
              : ""),
      });
  };
  if (w <= 6 && !s.pruned)
    add(
      "prune",
      "Prune the vines",
      "Protect spring growth • +8 vine health",
      280,
      0,
      () => {
        s.pruned = true;
        s.vines += 8;
      },
      "",
      "scissors",
    );
  if (w <= 10 && s.acres < 3)
    add(
      "plant",
      "Plant the south plot",
      "Add 1 acre of Cabernet Franc for next year",
      3200,
      0,
      () => {
        s.acres = 3;
        s.planted = year;
      },
      "",
      "sprout",
    );
  if (w >= 27 && w <= 33 && !s.picked)
    add(
      "pick",
      "Harvest Cabernet Franc",
      yieldSize + " bottles at " + score + "/100 quality • Pick by week 33",
      Math.ceil(yieldSize * (s.private ? 0.75 : 2.5)),
      0,
      () => {
        s.batch = { size: yieldSize, quality: score, left: 6 };
        s.picked = true;
        s.harvests.push({ year, size: yieldSize, quality: score });
      },
      s.batch ? "Cellar full" : !yieldSize ? "No fruit" : "",
      "grape",
    );
  if (!s.picked && w <= 33)
    add(
      "tend",
      heat
        ? "Irrigate vines"
        : rain
          ? "Treat for mildew"
          : w < 14
            ? "Tend the vineyard"
            : w < 22
              ? "Thin the canopy"
              : "Inspect the fruit",
      "+5 vine health" + (rain || heat ? " and prevent weather damage" : ""),
      125,
      0,
      () => (s.vines += 5),
      s.vines === 100 && !rain && !heat ? "Full health" : "",
      "leaf",
    );
  if (s.batch && s.batch.left <= 0)
    add(
      "bottle",
      "Bottle the vintage",
      s.batch.size + " bottles ready for sale",
      Math.ceil(s.batch.size * 0.45),
      2,
      () => {
        s.quality = Math.round(
          (s.stock * s.quality + s.batch.size * s.batch.quality) /
            (s.stock + s.batch.size),
        );
        s.stock += s.batch.size;
        s.produced += s.batch.size;
        s.rep += Math.round((s.batch.quality - 65) / 5);
        s.batch = null;
      },
      "",
      "wine",
    );
  if (w % 6 === 0 && s.stock >= order)
    add(
      "trade",
      "Supply a local bistro",
      "Sell " + order + " bottles now for €" + offer,
      0,
      1,
      () => {
        s.cash += offer;
        s.sales += offer;
        s.sold += order;
        s.stock -= order;
        s.trade = offer;
        s.order = order;
      },
      "",
      "store",
    );
  if (s.stock)
    add(
      "event",
      "Host a tasting",
      "Attract up to 28 more visitors • +1 reputation",
      150,
      1,
      () => s.rep++,
      "",
      "wine",
    );
  if (!s.private && !s.batch)
    add(
      "build",
      "Build a private cellar",
      "Raise capacity from " + capacity + " to 5,400 bottles • €65/week",
      9500,
      2,
      () => (s.private = true),
      "",
      "warehouse",
    );
  if (w > 33)
    add(
      "soil",
      "Enrich the soil",
      "Prepare for spring • +4 vine health",
      110,
      0,
      () => (s.vines += 4),
      s.vines === 100 ? "Full health" : "",
      "flower-2",
    );
  return list;
}
const clamp = (n) => Math.max(0, Math.min(100, n));
export function perform(s, id) {
  const a = actions(s).find((a) => a.id === id);
  if (!a || a.block || s.turn >= 104) return false;
  s.committed ??= [];
  if (!s.committed.some((i) => s.staff[i] === a.job))
    s.committed.push(s.staff.indexOf(a.job));
  s.cash -= a.cost;
  s.spent += a.cost;
  s.pending = (s.pending || 0) + a.cost;
  s.done.push(id);
  a.apply();
  s.vines = clamp(s.vines);
  s.rep = clamp(s.rep);
  return true;
}
export function advance(s) {
  if (s.turn >= 104) return;
  const { year, w, units, cost, crew, rain, heat } = status(s);
  const income = units * s.price;
  s.cash += income - cost;
  s.sales += income;
  s.sold += units;
  s.spent += cost;
  let note = "";
  if (s.batch && s.batch.left > 0) {
    s.batch.left = Math.max(0, s.batch.left - 1 - Math.floor(crew[2] * 1.6));
    if (!s.batch.left) note = "Ready to bottle.";
  }
  s.stock -= units;
  if (w <= 33 && !s.picked) {
    s.vines = clamp(
      s.vines +
        Math.min(3, Math.floor(crew[0] * 2.4)) -
        2 -
        ((heat || rain) && !s.done.includes("tend") ? 4 : 0),
    );
    if (w === 33) {
      note = "Unpicked fruit lost.";
      s.rep = clamp(s.rep - 6);
    }
  }
  if (w === 52) {
    s.years.push({
      cash: s.cash,
      sold: s.sold - (s.years[0]?.sold || 0),
      produced: s.produced - (s.years[0]?.produced || 0),
    });
    if (year === 1) {
      s.picked = false;
      s.pruned = false;
      s.vines = clamp(Math.round(s.vines * 0.7 + 24));
    }
  }
  s.log.unshift({
    year,
    w,
    units: units + (s.order || 0),
    income: income + (s.trade || 0),
    net: income + (s.trade || 0) - cost - (s.pending || 0),
    note,
  });
  s.committed = [];
  s.trade = 0;
  s.order = 0;
  s.pending = 0;
  s.done = [];
  s.turn++;
}
