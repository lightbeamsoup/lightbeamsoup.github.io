// Read receipts are local. Drafts stay in this tab and are scoped to pilot,
// season, channel, recipient and parent message. The Worker supplies the
// boards, mail, invitations and permissions for the current pilot.
import { postLimit } from "./social.js?v=10";
import { icon } from "./icons.js";
import { img } from "./ui.js";

const tabs = { public: "Public", corp: "Corp", alliance: "Allies", mail: "Mail", manage: "Manage" };
const titles = {
  public: "Public board",
  corp: "Corporation board",
  alliance: "Allied boards",
  mail: "Private mail",
};
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
const btn = (cmd, label, cls = "") =>
  `<button type="button" data-do="bbs-${esc(cmd)}" class="${cls}">${label}</button>`;
const submit = (label) => `<button type="submit" class="bbs-primary">${label}</button>`;
const back = (cmd, text) => btn(cmd, icon("chevron-left", 15) + text, "bbs-text");
const corpName = (s, id) => esc(s.corps.find((c) => c.id === id)?.name || "Former ally");
const date = (ms) => new Date(ms).toISOString().slice(5, 16).replace("T", " ") + " UTC";
const subject = (m) => m.subject || m.text.split("\n")[0] || "Untitled";
const recipient = (m, state) => (m.channel === "mail" && m.author !== state.name ? m.author : m.to);
const partner = (m, state) =>
  m.channel === "alliance"
    ? corpName(state.social, m.to)
    : m.channel === "mail"
      ? esc(recipient(m, state))
      : "";
const unread = (m, state) => m.author !== state.name && !read.has(m.id);

let page, key, read, displayedCorp;
export function boardReset() {
  page = { tab: "public" };
  key = "";
  read = new Set();
  displayedCorp = undefined;
}
boardReset();

function load(state) {
  const k = "starhaul.bbs." + state.season + "." + state.name;
  if (key === k) return;
  boardReset();
  key = k;
  try {
    read = new Set(JSON.parse(localStorage.getItem(key)) || []);
  } catch {}
}
function mark(messages, state) {
  if (!messages.some((m) => unread(m, state))) return;
  for (const m of messages) read.add(m.id);
  const visible = state.social.messages.filter((m) => read.has(m.id)).map((m) => m.id);
  try {
    localStorage.setItem(key, JSON.stringify(visible));
  } catch {}
}
const pending = (s) => s.invites.length + s.incoming.length;
export function boardUnread(state) {
  if (!state.social || state.version == null) return false;
  load(state);
  return pending(state.social) > 0 || state.social.messages.some((m) => unread(m, state));
}
// Called on a successful server response. Rejected posts leave the form intact.
function draftKey() {
  return [key, "draft", page.tab, page.corp ?? "", page.reply ?? "", page.target ?? ""].join(":");
}

export function editDraft(form, discard = false) {
  const { text, subject, target } = form.elements;
  if (discard) {
    text.value = "";
    if (subject) subject.value = "";
    if (target) target.value = page.target ?? "";
  }
  const hint = form.querySelector(".draft-info");
  form.querySelector("output").textContent = text.value.length + " / " + text.maxLength;
  try {
    if (discard || (!text.value && !subject?.value)) {
      sessionStorage.removeItem(draftKey());
      hint.textContent = "";
    } else {
      sessionStorage.setItem(
        draftKey(),
        JSON.stringify({ text: text.value, subject: subject?.value, target: target?.value }),
      );
      hint.textContent = "Draft saved in this tab";
    }
  } catch {
    hint.textContent = "Draft storage unavailable";
  }
}
export function resumeDraft(form) {
  if (!form) return;
  let draft;
  try {
    draft = JSON.parse(sessionStorage.getItem(draftKey()));
  } catch {}
  if (!draft) return;
  for (const field of ["text", "subject", "target"]) {
    if (draft[field] && form.elements.namedItem(field)) form.elements.namedItem(field).value = draft[field];
  }
  editDraft(form);
}
export function boardCommit() {
  if (page.compose) {
    try {
      sessionStorage.removeItem(draftKey());
    } catch {}
  }
  page = { tab: page.tab };
}

function menu(state) {
  const s = state.social;
  return `<div class="bbs-tabs" role="group" aria-label="Bulletin boards">${Object.entries(tabs)
    .map(([id, label]) => {
      const count =
        id === "manage" ? pending(s) : s.messages.filter((m) => m.channel === id && unread(m, state)).length;
      return `<button type="button" data-do="bbs-tab-${id}" aria-pressed="${id === page.tab}">${label}${count ? `<b>${count}</b>` : ""}</button>`;
    })
    .join("")}</div>`;
}
function empty(title, text, action = "") {
  return `<div class="bbs-empty">${img("station")}<strong>${title}</strong><p>${text}</p>${action}</div>`;
}

function threads(messages) {
  const byId = new Map(messages.map((m) => [m.id, m]));
  const groups = new Map();
  // If the original scrolled out of the archive, display the oldest surviving
  // parent. A reply may reference a reply, not just the first post.
  for (const m of messages) {
    let root = m;
    while (byId.has(root.reply) && root.reply < root.id) root = byId.get(root.reply);
    if (!groups.has(root.id)) groups.set(root.id, []);
    groups.get(root.id).push(m);
  }
  return groups;
}

function list(state) {
  const s = state.social,
    channel = page.tab;
  if ((channel === "corp" && !s.corp) || (channel === "alliance" && !s.corp?.allies.length)) {
    return empty(
      channel === "corp" ? "No corporation yet" : "No allied boards yet",
      channel === "corp"
        ? "Start a corporation or accept an invitation to post here."
        : "Corporation leaders can invite another corporation to open a shared board.",
      btn("tab-manage", "Manage corporations", "bbs-primary"),
    );
  }
  const messages = s.messages.filter((m) => m.channel === channel);
  const groups = threads(messages);
  const thread = groups.get(page.thread);
  if (thread) return conversation(state, thread);
  const hasNew = messages.some((m) => unread(m, state));
  const rows = Array.from(groups.values(), (posts) => {
    const first = posts.at(-1),
      latest = posts[0];
    const info =
      channel === "mail"
        ? (latest.author === state.name ? "To " : "From ") + partner(latest, state)
        : esc(latest.author) + (channel === "alliance" ? " · " + partner(latest, state) : "");
    const isNew = posts.some((m) => unread(m, state));
    return btn(
      "open-" + first.id,
      `<span class="bbs-number">#${esc(first.id)}</span>
       <span class="bbs-summary"><strong>${esc(subject(first))}</strong>
       <small>${info}${posts.length > 1 ? " · " + (posts.length - 1) + (posts.length === 2 ? " reply" : " replies") : ""}</small></span>
       <time>${date(latest.at)}</time>${icon("chevron-right", 15)}`,
      "bbs-thread" + (isNew ? " bbs-new" : ""),
    );
  }).join("");
  const who =
    channel === "corp"
      ? esc(s.corp.name)
      : channel === "mail"
        ? "Inbox & sent"
        : channel === "alliance"
          ? "One board per alliance"
          : "Visible to all pilots";
  return `<div class="bbs-head"><div><strong>${titles[channel]}</strong><small>${who}</small></div>
    ${btn("compose", icon("plus", 16) + (channel === "mail" ? "New mail" : "New post"), "bbs-primary")}</div>
    ${
      rows
        ? `<div class="bbs-index">${rows}</div>`
        : empty(
            channel === "mail" ? "No mail yet" : "No posts yet",
            channel === "mail"
              ? "Send a private message to another pilot, even when they’re offline."
              : "Share a trade route, warn pilots about a raid or plan a flight together.",
          )
    }
    ${hasNew ? btn("read", "Mark all read", "bbs-text") : ""}`;
}

function conversation(state, messages) {
  mark(messages, state);
  const first = messages.at(-1);
  const byId = new Map(messages.map((m) => [m.id, m]));
  return `${back("back", titles[page.tab])}
    <div class="bbs-head"><strong>${esc(subject(first))}</strong>${btn("reply-" + first.id, "Reply", "bbs-primary")}</div>
    ${partner(first, state) ? `<small>${page.tab === "mail" ? "Private mail with " : "Shared with "}${partner(first, state)}</small>` : ""}
    ${messages
      .slice()
      .reverse()
      .map(
        (m) =>
          `<article><div><b>${esc(m.author)}</b><time>${date(m.at)}</time></div>
       ${byId.has(m.reply) ? `<blockquote>${esc(byId.get(m.reply).author)} · ${esc(byId.get(m.reply).text.slice(0, 160))}${byId.get(m.reply).text.length > 160 ? "…" : ""}</blockquote>` : ""}
       <p>${esc(m.text)}</p>
       ${btn("reply-" + m.id, "Quote & reply", "bbs-text")}
       ${page.tab !== "mail" && m.author !== state.name ? btn("mail-" + m.author, "Mail " + esc(m.author), "bbs-text") : ""}</article>`,
      )
      .join("")}
    ${messages.length > 1 ? btn("reply-" + first.id, "Reply", "bbs-primary") : ""}`;
}

function pilotField(state, label, target = "") {
  const s = state.social;
  const exclude =
    page.tab === "manage"
      ? new Set([...s.invited, ...s.corps.flatMap((c) => c.members)])
      : new Set([state.name]);
  const people = (s.pilots || [])
    .filter((name) => !exclude.has(name))
    .map((name) => `<option value="${esc(name)}"></option>`)
    .join("");
  return `<label>${label}<input name="target" type="text" placeholder="Pilot callsign" list="bbs-pilots" required
    autocomplete="off" autocapitalize="none" spellcheck="false" minlength="3" maxlength="16" value="${esc(target)}"></label>
    <datalist id="bbs-pilots">${people}</datalist>`;
}

function compose(state) {
  const s = state.social,
    tab = page.tab;
  const reply = s.messages.find((m) => m.id === page.reply);
  if (page.reply && !reply)
    return empty(
      "Thread unavailable",
      "The original post has left the archive.",
      back("back", "Return to board"),
    );
  if ((tab === "corp" || tab === "alliance") && page.corp !== s.corp?.id)
    return empty(
      "Corporation changed",
      "Check your membership before posting.",
      back("back", "Return to board"),
    );
  const to =
    tab === "mail"
      ? pilotField(state, "To", page.target)
      : tab === "alliance"
        ? `<label>Allied corporation<select name="target" required>${s.corp.allies
            .map((id) => `<option value="${esc(id)}">${corpName(s, id)}</option>`)
            .join("")}</select></label>`
        : "";
  const destination =
    tab === "public"
      ? "All pilots"
      : tab === "corp"
        ? esc(s.corp.name)
        : tab === "mail"
          ? "Private mail"
          : "Allied board";
  return `${back("cancel", "Cancel")}<form id="bbs-post">
    <h3>${reply ? "Reply" : "New message"} · ${destination}</h3>
    ${
      reply
        ? `<div class="bbs-quote"><b>${esc(subject(reply))}</b><small>${esc(reply.author)} · ${esc(reply.text.slice(0, 160))}</small></div>`
        : to +
          `<label>Subject <span>Optional</span><input name="subject" maxlength="100" placeholder="Up to 100 characters"></label>`
    }
    <label>Message <output>0 / ${postLimit(tab)}</output><textarea name="text" rows="7" maxlength="${postLimit(tab)}" required></textarea></label>
    <div class="row draft-row"><small class="draft-info"></small>${btn("discard", "Clear draft", "bbs-text")}</div>
    ${submit(tab === "mail" ? "Send mail" : reply ? "Post reply" : "Post message")}
  </form>`;
}

function entry(title, detail, actions = "") {
  return `<div class="bbs-entry"><div><b>${title}</b><small>${detail}</small></div><div>${actions}</div></div>`;
}

function directory(state) {
  const s = state.social,
    mine = s.corp,
    lead = mine?.leader === state.name;
  const corps = s.corps.filter((c) => c.id !== mine?.id);
  if (!corps.length) return "";
  return (
    `<h3>Corporation directory</h3>` +
    corps
      .map((c) => {
        const allied = mine?.allies.includes(c.id);
        const outgoing = s.outgoing.includes(c.id);
        const incoming = s.incoming.includes(c.id);
        const link = allied ? "Allied" : incoming ? "Request received" : outgoing ? "Request sent" : "";
        let actions = btn("mail-" + c.leader, "Mail leader");
        if (lead) {
          if (incoming)
            actions += btn("approve-" + c.id, "Accept", "bbs-primary") + btn("reject-" + c.id, "Decline");
          else if (allied || outgoing) actions += btn("revoke-" + c.id, allied ? "End alliance" : "Withdraw");
          else actions += btn("ally-" + c.id, "Propose alliance");
        }
        return entry(
          esc(c.name),
          esc(c.leader) + " · " + c.members.length + "/16 pilots" + (link ? " · " + link : ""),
          actions,
        );
      })
      .join("")
  );
}

function management(state) {
  const s = state.social,
    c = s.corp;
  if (!c)
    return `${s.invites.length ? "<h3>Invitations</h3>" : ""}${s.invites
      .map((id) =>
        entry(
          corpName(s, id),
          "Invitation",
          btn("accept-" + id, "Join", "bbs-primary") + btn("decline-" + id, "Decline"),
        ),
      )
      .join("")}
    <h3>Start a corporation</h3>
    <form id="bbs-create" class="bbs-inline"><label>Corporation name<input required name="name" placeholder="3–24 characters" minlength="3" maxlength="24"></label>${submit("Create")}</form>
    <p>Invite pilots, share maps and open a private board for your crew. Leaders can propose alliances to other corporations.</p>
    ${directory(state)}`;
  const lead = c.leader === state.name;
  const sources = new Map();
  for (const { by } of Object.values(state.intel ?? {})) {
    if (by !== state.name) sources.set(by, (sources.get(by) || 0) + 1);
  }
  return `<div class="bbs-head"><div><strong>${esc(c.name)}</strong><small>${lead ? "You lead this corporation" : "Led by " + esc(c.leader)} · ${c.members.length}/16 pilots</small></div>
    ${btn("tab-corp", "Corp board")}</div>
    <div class="bbs-share">${entry(
      "Map sharing · " + (s.sharing ? "On" : "Off"),
      s.shared.length + " sectors shared with you",
      btn(
        "share-" + (s.sharing ? "off" : "on"),
        s.sharing ? "Stop sharing" : "Share my map",
        s.sharing ? "" : "bbs-primary",
      ),
    )}
      <small>Corporation visits automatically refresh reports on mutually known sectors. Map sharing also reveals your chart and reports to your corporation and direct allies.</small>
      ${sources.size ? `<p class="crew-credit">Latest reports · ${[...sources].map(([name, count]) => esc(name) + " × " + count).join(" · ")}</p>` : ""}
    </div>
    <h3>Members</h3>
    ${c.members
      .map((name) =>
        entry(
          esc(name),
          name === c.leader ? "Leader" : "Pilot",
          name === state.name
            ? "<small>You</small>"
            : btn("mail-" + name, "Mail") +
                (lead ? btn("transfer-" + name, "Make leader") + btn("kick-" + name, "Remove") : ""),
        ),
      )
      .join("")}
    ${
      lead
        ? `<form id="bbs-invite" class="bbs-inline">
      <input type="hidden" name="corp" value="${esc(c.id)}">${pilotField(state, "Invite a pilot")}${submit("Invite")}</form>
      ${s.invited.map((name) => entry(esc(name), "Invited", btn("uninvite-" + name, "Cancel invite"))).join("")}`
        : ""
    }
    ${directory(state)}
    <div class="bbs-exit">${lead ? btn("disband", "Disband corporation", "bbs-danger") : btn("leave", "Leave corporation", "bbs-danger")}</div>`;
}

const cautions = {
  disband: "Disband your corporation, end its alliances and permanently delete their boards?",
  leave: "Leave this corporation and stop sharing your map?",
  transfer: "Give leadership to this pilot?",
  kick: "Remove this pilot from your corporation?",
  revoke: "End this alliance or withdraw the offer? Ending an alliance deletes its shared board.",
};
function confirmAction(state) {
  const { op, target, corp } = page.confirm;
  if (corp !== state.social.corp?.id)
    return empty("Corporation changed", "Check your membership before continuing.", back("back", "Return"));
  const detail = op === "revoke" ? corpName(state.social, target) : esc(target || state.social.corp?.name);
  return `<div class="bbs-confirm"><strong>${cautions[op]}</strong><p>${detail}</p>
    ${btn("back", "Cancel")}${btn("confirm", "Confirm", "bbs-danger")}</div>`;
}

export function boardPanel(state) {
  if (state.version == null || !state.social)
    return `<div class="bbs">${empty(
      "Connect to the shared galaxy",
      "Log in to post on the public board, send pilot mail and start a corporation.",
      btn("login", "Log in", "bbs-primary") + btn("register", "Create pilot"),
    )}</div>`;
  load(state);
  displayedCorp = state.social.corp?.id;
  const body = page.confirm
    ? confirmAction(state)
    : page.compose
      ? compose(state)
      : page.tab === "manage"
        ? management(state)
        : list(state);
  return `<div class="bbs"><div class="bbs-status">
    <span><i></i> ${esc(state.name)}</span><span>${state.online?.length || 0} online</span>
    ${page.compose ? "" : btn("refresh", icon("refresh-cw", 14) + "Refresh", "bbs-text")}</div>
    ${menu(state)}
    <div class="bbs-body">${body}</div></div>`;
}

export function boardCommand(command, state) {
  const [, op, target] = /^bbs-([a-z]+)(?:-(.+))?$/.exec(command) || [];
  const s = state.social;
  if (!s) return null;
  load(state);
  // Polling may update state while the previous corporation's form is open.
  const corp = displayedCorp;
  const action = { type: "social", op, corp };
  if (op === "tab" && Object.hasOwn(tabs, target)) page = { tab: target };
  else if (op === "back") boardCommit();
  else if (op === "open") page = { tab: page.tab, thread: Number(target) };
  else if (op === "read")
    mark(
      s.messages.filter((m) => m.channel === page.tab),
      state,
    );
  else if (op === "compose" || op === "reply")
    page = { ...page, compose: true, reply: Number(target) || null, corp };
  else if (op === "mail") page = { tab: "mail", compose: true, target };
  else if (op === "cancel") page = { tab: page.tab, thread: page.thread };
  else if (op === "confirm" && page.confirm) return page.confirm;
  else if (op === "share") return { ...action, enabled: target === "on" };
  else if (op === "accept" || op === "decline") return { type: "social", op, target: Number(target) };
  else if (["ally", "approve", "reject", "uninvite"].includes(op))
    return { ...action, target: op === "uninvite" ? target : Number(target) };
  else if (Object.hasOwn(cautions, op))
    page.confirm = target ? { ...action, target: op === "revoke" ? Number(target) : target } : action;
  return null;
}

export function boardSubmit(form, state) {
  const value = (name) => form.elements.namedItem(name)?.value.trim();
  const s = state.social;
  if (form.id === "bbs-create") return { type: "social", op: "create", name: value("name") };
  if (form.id === "bbs-invite")
    return { type: "social", op: "invite", target: value("target"), corp: Number(value("corp")) };
  if (form.id !== "bbs-post") return null;
  const channel = page.tab;
  const action = { type: "social", op: "post", channel, text: value("text") };
  if (channel === "alliance" || channel === "corp") action.corp = page.corp;
  if (page.reply) {
    const parent = s.messages.find((m) => m.id === page.reply);
    if (!parent) return null;
    action.reply = parent.id;
    if (channel === "mail" || channel === "alliance") action.to = recipient(parent, state);
  } else {
    action.subject = value("subject");
    if (channel === "mail") action.to = value("target");
    if (channel === "alliance") action.to = Number(value("target"));
  }
  return action;
}
