// The Worker supplies the authenticated pilot and resolves mail and invitation
// recipients against the account directory before applying a command.
const maxCorps = 32;
const maxMembers = 16;
const maxAllies = 8;
const maxMessages = 200;
export const postLimit = (channel) => (channel === "mail" ? 4000 : 2000);
const key = (name) => "@" + name;
const memberOf = (s, pilot) => s?.corps.find((c) => c.members.includes(pilot));
const byId = (s, id) => s.corps.find((c) => c.id === id);
const remove = (items, value) => items.filter((item) => item !== value);

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function otherPilot(name, pilot) {
  check(
    typeof name === "string" &&
      /^[A-Za-z0-9_-]{3,16}$/.test(name) &&
      name.toLowerCase() !== pilot.toLowerCase(),
    "Choose another pilot.",
  );
}

function requireCorp(corp, a) {
  check(corp && corp.id === a.corp, "Corporation changed. Refresh the board.");
}

export function friendly(world, pilot, other) {
  if (pilot === other) return false;
  const mine = memberOf(world.social, pilot);
  return !!mine && (mine.members.includes(other) || mine.allies.includes(memberOf(world.social, other)?.id));
}

// Each opted-in pilot publishes only their own discoveries, in 128 bytes.
// A viewer's merged chart is never persisted or used as a survey record.
function chart(p) {
  const bytes = new Uint8Array(128);
  for (const id of [...p.mapped, ...(p.scouted ?? [])]) {
    const bit = id - 1;
    bytes[bit >>> 3] |= 1 << (bit & 7);
  }
  return btoa(String.fromCharCode(...bytes));
}

export function updateChart(player, world, pilot) {
  const charts = world.social?.charts;
  if (charts?.[key(pilot)]) charts[key(pilot)] = chart(player);
}

function sharedChart(p, charts, friends) {
  const union = new Uint8Array(128);
  for (const name of friends) {
    const data = charts[key(name)];
    if (!data) continue;
    const bytes = atob(data);
    for (let i = 0; i < bytes.length; i++) union[i] |= bytes.charCodeAt(i);
  }
  for (const id of [...p.mapped, ...(p.scouted ?? [])]) {
    const bit = id - 1;
    union[bit >>> 3] &= ~(1 << (bit & 7));
  }
  const shared = [];
  for (let i = 0; i < union.length; i++) {
    if (!union[i]) continue;
    for (let j = 0; j < 8; j++) {
      if (union[i] & (1 << j)) shared.push(i * 8 + j + 1);
    }
  }
  return shared;
}

function visible(m, pilot, corp) {
  if (m.channel === "public") return true;
  if (m.channel === "mail") return m.author === pilot || m.to === pilot;
  if (!corp) return false;
  if (m.channel === "corp") return m.from === corp.id;
  return (
    m.channel === "alliance" &&
    ((m.from === corp.id && corp.allies.includes(m.to)) || (m.to === corp.id && corp.allies.includes(m.from)))
  );
}

function partner(m, pilot, corp) {
  if (m.channel === "mail") return m.author === pilot ? m.to : m.author;
  if (m.channel === "alliance") return m.from === corp.id ? m.to : m.from;
  return null;
}

function emptySocial() {
  return { corps: [], charts: {}, messages: [], nextCorp: 1, nextMessage: 1 };
}

export function socialView(player, world, now, pilot) {
  const s = world.social ?? emptySocial();
  const corps = s.corps.map(({ id, name, leader, members, allies }) => ({
    id,
    name,
    leader,
    members: [...members],
    allies: [...allies],
  }));
  const mine = memberOf(s, pilot);
  const leader = mine?.leader === pilot;
  const friends = mine
    ? corps
        .filter((c) => c.id === mine.id || mine.allies.includes(c.id))
        .flatMap((c) => remove(c.members, pilot))
    : [];
  return {
    corp: corps.find((c) => c.id === mine?.id) ?? null,
    corps,
    invites: s.corps.filter((c) => c.invited.includes(pilot)).map((c) => c.id),
    invited: leader ? [...mine.invited] : [],
    incoming: leader ? s.corps.filter((c) => c.outgoing.includes(mine.id)).map((c) => c.id) : [],
    outgoing: leader ? [...mine.outgoing] : [],
    sharing: !!s.charts[key(pilot)],
    friends,
    shared: sharedChart(player, s.charts, friends),
    messages: s.messages
      .filter((m) => visible(m, pilot, mine))
      .map((m) => {
        const { from, ...message } = m;
        if (m.channel === "alliance") message.to = partner(m, pilot, mine);
        return message;
      }),
  };
}

function post(s, a, pilot, corp, now) {
  const { channel } = a;
  let from = null,
    to = null;
  if (channel === "mail") {
    otherPilot(a.to, pilot);
    to = a.to;
  } else if (channel === "corp" || channel === "alliance") {
    requireCorp(corp, a);
    from = corp.id;
    if (channel === "alliance") {
      check(corp.allies.includes(a.to), "Choose a current ally.");
      to = a.to;
    }
  } else check(channel === "public", "Choose a board.");

  check(to !== null || a.to == null || a.to === "", "Check the destination board.");
  const reply = a.reply ?? null;
  if (reply !== null) {
    const parent = s.messages.find((m) => m.id === reply);
    check(
      parent &&
        parent.channel === channel &&
        visible(parent, pilot, corp) &&
        partner(parent, pilot, corp) === to,
      "Reply on the original board or mail thread.",
    );
  }
  const text = typeof a.text === "string" ? a.text.replace(/\r\n?/g, "\n").trim() : "";
  const subject = a.subject ?? "";
  // Board text is plain text. Renderers must still escape it for their output.
  const unsafe = /[<>\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u;
  check(
    text.length && text.length <= postLimit(channel) && !unsafe.test(text.replaceAll("\n", "")),
    "Enter 1–" + postLimit(channel) + " characters without angle brackets or control codes.",
  );
  check(
    typeof subject === "string" && subject.length <= 100 && !unsafe.test(subject),
    "Use a plain subject of up to 100 characters.",
  );
  const last = s.messages.find((m) => m.author === pilot);
  check(!last || now - last.at >= 3000, "Wait three seconds between messages.");
  s.messages.unshift({
    id: s.nextMessage++,
    channel,
    from,
    to,
    author: pilot,
    subject: subject.trim(),
    text,
    at: now,
    reply,
  });
  if (s.messages.length > maxMessages) s.messages.pop();
  // Leave room in the D1 world row even for long multibyte messages.
  let bytes = 0;
  for (const [i, m] of s.messages.entries()) {
    bytes += new TextEncoder().encode(JSON.stringify(m)).length;
    if (bytes > 640000) {
      s.messages.length = i;
      break;
    }
  }
  return channel === "mail" ? "Private mail sent." : "Message posted.";
}

function join(s, corp, pilot) {
  for (const c of s.corps) c.invited = remove(c.invited, pilot);
  corp.members.push(pilot);
}

function allianceAction(s, corp, a) {
  const other = byId(s, a.target);
  check(other && other !== corp, "Choose a different corporation.");
  const allied = corp.allies.includes(other.id);
  const pending = corp.outgoing.includes(other.id);
  const incoming = other.outgoing.includes(corp.id);
  if (a.op === "revoke") {
    check(allied || pending, "No alliance or pending offer.");
    corp.outgoing = remove(corp.outgoing, other.id);
    corp.allies = remove(corp.allies, other.id);
    other.allies = remove(other.allies, corp.id);
    // A future pact between the same groups starts with a fresh board.
    s.messages = s.messages.filter(
      (m) =>
        m.channel !== "alliance" ||
        !((m.from === corp.id && m.to === other.id) || (m.from === other.id && m.to === corp.id)),
    );
    return allied ? "Alliance ended." : "Alliance offer withdrawn.";
  }
  if (a.op === "reject") {
    check(incoming, "No matching alliance offer.");
    other.outgoing = remove(other.outgoing, corp.id);
    return "Alliance offer declined.";
  }
  check(!allied, "Already allied.");
  check(corp.allies.length < maxAllies && other.allies.length < maxAllies, "Alliance limit reached.");
  if (a.op === "ally") {
    check(!pending && !incoming, "An alliance offer is already pending.");
    corp.outgoing.push(other.id);
    return "Alliance offered.";
  }
  check(a.op === "approve" && incoming, "No matching alliance offer.");
  other.outgoing = remove(other.outgoing, corp.id);
  corp.allies.push(other.id);
  other.allies.push(corp.id);
  return "Alliance formed.";
}

function change(s, player, a, now, pilot) {
  const corp = memberOf(s, pilot);
  const { op, target } = a;
  if (op === "post") return post(s, a, pilot, corp, now);
  if (op === "create") {
    check(!corp, "Leave your current corporation first.");
    check(s.corps.length < maxCorps, "Corporation limit reached.");
    const name = typeof a.name === "string" ? a.name.trim().replace(/ +/g, " ") : "";
    check(
      /^[A-Za-z0-9][A-Za-z0-9 -]{2,23}$/.test(name),
      "Use 3–24 letters, numbers, spaces or dashes. Start with a letter or number.",
    );
    check(!s.corps.some((c) => c.name.toLowerCase() === name.toLowerCase()), "Corporation name taken.");
    const group = {
      id: s.nextCorp++,
      name,
      leader: pilot,
      members: [],
      invited: [],
      allies: [],
      outgoing: [],
    };
    s.corps.push(group);
    join(s, group, pilot);
    return "Founded " + name + ".";
  }
  if (op === "accept" || op === "decline") {
    const group = byId(s, target);
    check(!corp && group?.invited.includes(pilot), "No matching invitation.");
    if (op === "decline") {
      group.invited = remove(group.invited, pilot);
      return "Invitation declined.";
    }
    check(group.members.length < maxMembers, "This corporation is full.");
    join(s, group, pilot);
    return "Joined " + group.name + ".";
  }
  requireCorp(corp, a);
  if (op === "share") {
    check(typeof a.enabled === "boolean", "Choose whether to share your chart.");
    if (a.enabled) s.charts[key(pilot)] = chart(player);
    else delete s.charts[key(pilot)];
    return a.enabled ? "Sharing your chart with your corporation and allies." : "Chart sharing stopped.";
  }
  if (op === "leave") {
    check(corp.leader !== pilot, "Transfer leadership or disband first.");
    corp.members = remove(corp.members, pilot);
    delete s.charts[key(pilot)];
    return "Left " + corp.name + ".";
  }
  check(corp.leader === pilot, "Only the corporation leader can do this.");
  if (op === "disband") {
    for (const name of corp.members) delete s.charts[key(name)];
    s.corps = s.corps.filter((c) => c !== corp);
    for (const c of s.corps) {
      c.allies = remove(c.allies, corp.id);
      c.outgoing = remove(c.outgoing, corp.id);
    }
    s.messages = s.messages.filter((m) => m.from !== corp.id && m.to !== corp.id);
    return "Disbanded " + corp.name + ".";
  }
  if (["ally", "approve", "reject", "revoke"].includes(op)) return allianceAction(s, corp, a);

  otherPilot(target, pilot);
  if (op === "invite") {
    check(!memberOf(s, target), "This pilot already belongs to a corporation.");
    check(!corp.invited.includes(target), "Already invited.");
    check(
      corp.members.length < maxMembers && corp.invited.length < maxMembers,
      "Membership or invitation limit reached.",
    );
    corp.invited.push(target);
    return "Invitation sent.";
  }
  if (op === "uninvite") {
    check(corp.invited.includes(target), "No matching invitation.");
    corp.invited = remove(corp.invited, target);
    return "Invitation withdrawn.";
  }
  check(corp.members.includes(target), "Choose a member of your corporation.");
  if (op === "transfer") {
    corp.leader = target;
    return "Leadership transferred to " + target + ".";
  }
  check(op === "kick", "Unknown corporation action.");
  corp.members = remove(corp.members, target);
  delete s.charts[key(target)];
  return "Removed " + target + ".";
}

export function socialAction(player, world, action, now, pilot) {
  const s = world.social ?? emptySocial();
  const message = change(s, player, action, now, pilot);
  world.social = s;
  return message;
}
