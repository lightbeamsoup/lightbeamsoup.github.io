export const num = (n) => n.toLocaleString("en-US");
export const img = (name, cls = "") => `<img class="${cls}" src="assets/${name}.png" alt="">`;
export const button = (act, label, cls = "", disabled = false) =>
  `<button data-do="${act}" class="${cls}" ${disabled ? "disabled" : ""}>${label}</button>`;
export const go = (to, text, cls = "") => button("sector-" + to, text, cls);
export const money = (n) => `${num(n)} cr`;
