import { button } from "./ui.js";

export function recoveryPanel(signedIn) {
  return `<p>Enter a personal backup code or ask the game owner privately for a 15-minute code. Your pilot, ship and discoveries stay intact.</p>
    <form id="recover" method="post">
      <label>Callsign<input name="name" autocomplete="username" required minlength="3" maxlength="16" autocapitalize="none" spellcheck="false" ${signedIn ? "readonly" : ""}></label>
      <label>Recovery code<input name="code" required autocomplete="one-time-code" autocorrect="off" spellcheck="false" maxlength="80" placeholder="Paste a backup or owner-issued code"></label>
      <label>New password<input name="password" type="password" required minlength="8" maxlength="128" placeholder="At least 8 characters" autocomplete="new-password"></label>
      <label>Confirm new password<input name="confirm" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label>
      <p class="muted">Resetting signs this pilot out on all devices and replaces all previous recovery codes.</p>
      <p id="error" role="alert"></p>
      <button class="primary wide">Reset password</button>
    </form>
    ${signedIn ? button("profile", "Back to profile", "link wide") : button("login", "Back to login", "link wide")}`;
}

export function backupPanel() {
  return `<p>Generate five personal codes to save in your password manager. This replaces any earlier personal codes.</p>
    <form id="backups" method="post">
      <label>Callsign<input name="name" autocomplete="username" readonly></label>
      <label>Current password<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="current-password"></label>
      <p id="error" role="alert"></p>
      <button class="primary wide">Generate new codes</button>
    </form>
    ${button("recover", "Forgot password?", "link wide")}`;
}

export function codesPanel(signedIn) {
  return `<p>${signedIn ? "" : "<strong>Password reset. Sign in again after saving these codes.</strong> "}These codes for <strong id="code-pilot"></strong> are shown only once. Save them in a password manager. Anyone with one can reset your password.</p>
    <pre id="backup-list" translate="no"></pre>
    <p class="muted">Use any one at Log in → Forgot password? Each reset replaces the entire set.</p>
    ${button("copyCodes", "Copy all codes", "secondary wide")}
    <p id="copy-status" role="status"></p>
    ${button(signedIn ? "close" : "login", signedIn ? "Done" : "Continue to login", "primary wide")}`;
}

export async function copyCodes() {
  const list = document.querySelector("#backup-list");
  const status = document.querySelector("#copy-status");
  try {
    await navigator.clipboard.writeText(list.textContent);
    status.textContent = "Copied. Save these codes privately, then clear your clipboard.";
  } catch {
    if (list.isConnected) window.getSelection().selectAllChildren(list);
    status.textContent = "Copy the selected codes manually.";
  }
}
