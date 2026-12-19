import { drive } from "./drive.js";
import { googleClientId, workerUrl } from "./config.js";
let token, expires, loading;
function loadGoogle() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!loading)
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.onload = resolve;
      script.onerror = () => {
        loading = null;
        reject(Error("Google sign-in unavailable"));
      };
      document.head.append(script);
    });
  return loading;
}
async function transfer(update) {
  if (!token || Date.now() >= expires)
    throw Object.assign(Error("Reconnect Google Drive"), { status: 401 });
  try {
    if (!workerUrl) return await drive(token, update);
    const response = await fetch(workerUrl, {
      method: update ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: update ? JSON.stringify(update) : undefined,
      redirect: "error",
      cache: "no-store",
    });
    if (!response.ok)
      throw Object.assign(Error("Save failed"), { status: response.status });
    return await response.json();
  } catch (e) {
    if (e.status === 401 || e.status === 403) token = null;
    throw e;
  }
}
const encode = (a) => btoa(String.fromCharCode(...new Uint8Array(a)));
const decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const bytes = (n) => crypto.getRandomValues(new Uint8Array(n));
const utf = new TextEncoder();
async function derive(password, salt) {
  const raw = await crypto.subtle.importKey(
    "raw",
    utf.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export const vault = {
  open: false,
  init({ modal, load, state, message, saveIcon, guest }) {
    let key, salt, revision, dirty, importing;
    let pending, backupKey, conflict;
    const backupPrefix = "cab-franc-recovery-";
    function backups() {
      return Object.keys(localStorage).filter((k) =>
        k.startsWith(backupPrefix),
      );
    }
    function backupOptions() {
      return backups()
        .map(
          (_, i) =>
            '<p><button class="outline" data-backup="' +
            i +
            '">Recover unsynced game</button></p>',
        )
        .join("");
    }
    const localKey = "cab-franc-private-1";
    const localOption =
      '<p><button class="outline" id="device">' +
      (localStorage.getItem(localKey)
        ? "Unlock on this device"
        : "Create a local password") +
      "</button></p>";
    const reset = "<p><button data-reset>Start a new game</button></p>";
    async function connect(retry = false, problem = "") {
      const id = googleClientId || localStorage.cabClient || "";
      modal(
        "Connect Google Drive",
        "<p>Google grants access to private app data. Your game password encrypts the estate on this device.</p>" +
          (googleClientId
            ? ""
            : '<label>Google web client ID<input id="client" placeholder="….apps.googleusercontent.com"></label><p>Use a web client with the Drive API enabled and ' +
              location.origin +
              " authorized as a JavaScript origin. Never enter a secret.</p>") +
          '<p id="problem"></p><button class="solid" id="connect" disabled>Loading Google…</button>' +
          (!retry && !vault.open ? backupOptions() + localOption + reset : ""),
      );
      const keys = backups();
      for (const btn of document.querySelectorAll("[data-backup]")) {
        const k = keys[Number(btn.dataset.backup)];
        const item = JSON.parse(localStorage.getItem(k));
        btn.textContent =
          "Recover unsynced game · " + new Date(item.time).toLocaleString();
        btn.onclick = () => password({ ...item, backupKey: k }, false);
      }
      const device = document.getElementById("device");
      if (device)
        device.onclick = () =>
          password(
            { data: JSON.parse(localStorage.getItem(localKey) || "null") },
            true,
          );
      const button = document.getElementById("connect"),
        issue = document.getElementById("problem"),
        input = document.getElementById("client");
      if (input) input.value = id;
      issue.textContent = problem;
      try {
        await loadGoogle();
      } catch {
        button.textContent = "Google unavailable";
        issue.textContent =
          "Check your connection and allow accounts.google.com.";
        return;
      }
      button.disabled = false;
      button.textContent = "Connect Google Drive";
      button.onclick = () => {
        const client_id = googleClientId || input.value.trim();
        if (!/^[a-z0-9-]+[.]apps[.]googleusercontent[.]com$/i.test(client_id)) {
          issue.textContent = "Enter a public Google web client ID.";
          return;
        }
        const client = google.accounts.oauth2.initTokenClient({
          client_id,
          scope: "https://www.googleapis.com/auth/drive.appdata",
          include_granted_scopes: false,
          error_callback: () => {
            issue.textContent = "Allow the Google sign-in popup and try again.";
          },
          callback: (r) => {
            if (!button.closest("dialog[open]")) return;
            if (!r.access_token) {
              issue.textContent = "Google access was not granted.";
              return;
            }
            if (!googleClientId) localStorage.cabClient = client_id;
            token = r.access_token;
            expires = Date.now() + Number(r.expires_in) * 1000 - 30000;
            if (retry) {
              document.querySelector("dialog").close();
              save();
            } else show(true);
          },
        });
        client.requestAccessToken({ prompt: "select_account" });
      };
    }
    window.addEventListener("beforeunload", (e) => {
      if (vault.busy || vault.error) {
        e.preventDefault();
        e.returnValue = true;
      }
    });
    async function save() {
      dirty = true;
      if (vault.busy) return;
      vault.busy = true;
      vault.error = "";
      saveIcon();
      let backedUp = false;
      try {
        while (dirty) {
          dirty = false;
          backedUp = false;
          const plain = JSON.stringify(state());
          // Reuse the encrypted request if Drive accepted a save but the response was lost.
          if (pending?.plain !== plain) {
            const iv = bytes(12);
            const cipher = await crypto.subtle.encrypt(
              { name: "AES-GCM", iv },
              key,
              utf.encode(plain),
            );
            pending = {
              plain,
              data: {
                salt: encode(salt),
                iv: encode(iv),
                cipher: encode(cipher),
              },
            };
          }
          const { data } = pending;
          if (vault.local) localStorage.setItem(localKey, JSON.stringify(data));
          else {
            backupKey ??= backupPrefix + crypto.randomUUID();
            try {
              localStorage.setItem(
                backupKey,
                JSON.stringify({ data, revision, time: Date.now() }),
              );
              backedUp = true;
            } catch {
              /* A full browser must not prevent Drive uploads. */
            }
            const saved = await transfer({ revision, data });
            revision = saved.revision;
            if (saved.recovered)
              message(
                "Saved a separate Drive copy. Both games are available at sign-in.",
              );
            localStorage.removeItem(backupKey);
          }
          pending = null;
          if (importing) {
            localStorage.removeItem(guest);
            importing = false;
          }
        }
      } catch (e) {
        if (dirty) return;
        conflict = e.status === 409;
        vault.error = vault.local
          ? "Device storage is full. Free space and retry."
          : e.status === 409
            ? "This account does not match the saved estate. Reconnect the original account."
            : !token || Date.now() >= expires
              ? "Reconnect the same Google account to save."
              : "Drive save failed. Check your connection and retry.";
        if (backedUp)
          vault.error +=
            " An encrypted recovery copy is available in this browser.";
        message(
          backedUp
            ? "Backed up on device. Retry Drive sync."
            : "Game unsaved. Open Retry for details.",
        );
      } finally {
        vault.busy = false;
        if (dirty) void save();
        saveIcon();
      }
    }
    async function show(fromGoogle = false) {
      if (vault.open && !fromGoogle) {
        modal(
          vault.local ? "On this device" : "Google Drive",
          vault.error
            ? '<p id="issue"></p><button id="retry" class="solid">Retry save</button>'
            : vault.busy
              ? "<p>Saving changes…</p>"
              : '<p>Saved and encrypted. Your password is required to reopen the estate.</p><button class="solid" id="lock">Lock estate</button>' +
                (vault.local
                  ? '<p><button id="sync">Connect Google Drive</button></p>'
                  : "") +
                reset,
        );
        if (vault.error) {
          document.querySelector("#issue").textContent = vault.error;
          document.querySelector("#retry").onclick = () => {
            if (!vault.local && (conflict || !token || Date.now() >= expires))
              return connect(true);
            document.querySelector("dialog").close();
            save();
          };
        }
        const sync = document.getElementById("sync");
        if (sync) sync.onclick = () => connect();
        const lock = document.querySelector("#lock");
        if (lock) lock.onclick = () => location.reload();
        return;
      }
      if (
        !fromGoogle &&
        !vault.open &&
        localStorage.cabLocked === "local" &&
        localStorage.getItem(localKey)
      )
        return password(
          { data: JSON.parse(localStorage.getItem(localKey)) },
          true,
        );
      history.replaceState(null, "", location.pathname);
      modal("Estate saves", '<p id="loading">Checking Google Drive…</p>');
      if (!token || Date.now() >= expires) return connect();
      let remote;
      try {
        remote = await transfer();
      } catch (e) {
        if (document.querySelector("dialog[open] #loading"))
          return connect(
            false,
            e.status === 409
              ? "Multiple Drive saves found. No changes made."
              : "Drive could not open the save. Verify Drive API access and reconnect.",
          );
        return;
      }
      if (!document.querySelector("dialog[open] #loading")) return;
      if (remote.alternatives?.length) {
        modal(
          "Choose a Drive save",
          "<p>Each copy saves independently. Select the one to unlock.</p><div id=copies></div>",
        );
        for (const [i, entry] of [remote, ...remote.alternatives].entries()) {
          const btn = document.createElement("button");
          btn.className = i ? "outline" : "solid";
          btn.textContent =
            (i ? "Copy " + (i + 1) : "Latest") +
            " · " +
            new Date(entry.modifiedTime).toLocaleString();
          btn.onclick = () => password(entry, false);
          document
            .getElementById("copies")
            .append(btn, document.createElement("p"));
        }
        return;
      }
      password(remote, false);
    }
    function password(remote, local) {
      const { data } = remote;
      modal(
        data ? "Unlock estate" : "Create a password",
        `<p>${local ? (data ? "Enter your password to unlock this browser’s estate." : "This encrypted save stays in this browser. Clearing site data removes it. Keep your password safe.") : data ? "Enter your game password to load the estate from Google Drive." : "Save this game to Google Drive. Keep your password safe. Lost passwords cannot be recovered."}</p>
      <form><input type="password" aria-label="Game password" placeholder="Password · 8 characters minimum" required minlength="8" autocomplete="${data ? "current" : "new"}-password">
      ${data ? "" : '<input type="password" aria-label="Repeat password" placeholder="Repeat password" required autocomplete="new-password">'}
      <button class="solid">${data ? "Sign in" : local ? "Save on device" : "Save to Drive"}</button><p role="alert"></p></form>`,
      );
      document.querySelector("dialog form").onsubmit = async (e) => {
        e.preventDefault();
        const f = e.target,
          pass = f[0].value;
        if (!data && pass !== f[1].value) {
          f.lastChild.textContent = "Passwords must match.";
          return;
        }
        f.querySelector("button").disabled = true;
        try {
          const seed = data ? decode(data.salt) : bytes(16);
          const derived = await derive(pass, seed);
          const game = data
            ? JSON.parse(
                new TextDecoder().decode(
                  await crypto.subtle.decrypt(
                    { name: "AES-GCM", iv: decode(data.iv) },
                    derived,
                    decode(data.cipher),
                  ),
                ),
              )
            : state();
          if (!f.closest("dialog[open]")) return;
          salt = seed;
          key = derived;
          pending = null;
          backupKey = remote.backupKey;
          revision = remote.revision;
          importing = !data;
          vault.local = local;
          vault.open = true;
          localStorage.cabLocked = local ? "local" : "drive";
          load(game);
          if (backupKey) {
            pending = { plain: JSON.stringify(game), data };
            if (!token || Date.now() >= expires) {
              vault.error =
                "Reconnect Google Drive to sync your recovered estate.";
              saveIcon();
              return connect(true);
            }
          }
          if (!data || backupKey) await save();
        } catch {
          f.lastChild.textContent = "Could not unlock. Check your password.";
          f.querySelector("button").disabled = false;
        }
      };
    }
    return { show, save };
  },
};
