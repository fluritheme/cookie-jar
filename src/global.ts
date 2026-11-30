import { createCookieJar } from "./cookie-jar.js";
declare global { interface Window { FluriCookieJar: { createCookieJar: typeof createCookieJar; instance?: ReturnType<typeof createCookieJar> } } }
const api: Window["FluriCookieJar"] = { createCookieJar };
window.FluriCookieJar = api;
// <script src=".../cookie-jar.global.js" data-auto></script> starts it straight away.
const tag = document.currentScript as HTMLScriptElement | null;
if (tag && tag.hasAttribute("data-auto")) {
  const go = () => {
    let opts = {};
    try { opts = JSON.parse(tag.getAttribute("data-options") || "{}"); } catch {}
    api.instance = createCookieJar(opts);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go, { once: true });
  else go();
}
