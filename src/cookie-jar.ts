// Cookie Jar: a friendly cookie consent banner that plays fair. Accept and
// Reject are equally easy, nothing is pre-ticked, choices are remembered and
// can be changed any time from a little cookie button. Scripts marked with
// data-consent only run after the visitor agrees, and Google Consent Mode v2
// is updated automatically. It helps you collect consent; it is not legal advice.
import { createOverlay, rand } from "./overlay.js";

export type ConsentCategory = "analytics" | "marketing" | "preferences";
export interface ConsentChoices {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  preferences: boolean;
}
export interface CookieJarOptions {
  root?: HTMLElement;
  title?: string;
  message?: string;
  /** Link to your privacy or cookie policy (https://… or /path). */
  policyUrl?: string;
  policyText?: string;
  /** Which optional categories you use. Default all three. */
  categories?: ConsentCategory[];
  /** Your own descriptions for each category. */
  descriptions?: Partial<Record<ConsentCategory | "necessary", string>>;
  /** "card" in a corner, "bar" along the bottom, or "center". Default "card". */
  layout?: "card" | "bar" | "center";
  position?: "bottom-left" | "bottom-right";
  /** "cream", "dark" or "brand". Default "cream". */
  palette?: "cream" | "dark" | "brand";
  brandColor?: string;
  acceptText?: string;
  rejectText?: string;
  settingsText?: string;
  /** A small cookie button to change choices later. Default true. */
  reopenButton?: boolean;
  /** Days a choice is remembered. Default 180. */
  rememberDays?: number;
  /** Change this to ask everyone again, e.g. after adding a new tool. */
  version?: string;
  /** Also store the choice in a first-party cookie your server can read. Default "fluri_consent" ("" = off). */
  cookieName?: string;
  /** Update Google Consent Mode v2 when gtag is on the page. Default true. */
  googleConsentMode?: boolean;
  /** Seconds before the banner appears. Default 0.6. */
  delay?: number;
  onChange?: (choices: ConsentChoices) => void;
  zIndex?: number;
}
export interface CookieJarState {
  decided: boolean;
  open: boolean;
  settings: boolean;
  choices: ConsentChoices;
  paused: boolean;
}

const LABELS: Record<ConsentCategory | "necessary", [string, string]> = {
  necessary: ["Necessary", "Keeps the site working: security, your basket and this choice. Always on."],
  preferences: ["Preferences", "Remembers settings like language or region."],
  analytics: ["Analytics", "Helps us see which pages are useful, so we can improve them."],
  marketing: ["Marketing", "Lets ads and social media show you things that fit your interests."],
};
const PALETTES: Record<string, { bg: string; ink: string; sub: string; line: string; btn: string; btnInk: string; soft: string; jar: string }> = {
  cream: { bg: "#fffaf0", ink: "#2b1d12", sub: "#6b5848", line: "#eadfcd", btn: "#2b1d12", btnInk: "#fffaf0", soft: "#f4ead8", jar: "#c98a4b" },
  dark: { bg: "#1b1714", ink: "#f7efe4", sub: "#bba996", line: "#3a312a", btn: "#f7efe4", btnInk: "#1b1714", soft: "#2a231e", jar: "#e0a15d" },
};
const hex = (c: string) => {
  const m = c.replace("#", "").match(/^([\da-f]{6}|[\da-f]{3})$/i);
  if (!m) return [110, 86, 207];
  const s = m[1]!.length === 3 ? [...m[1]!].map((x) => x + x).join("") : m[1]!;
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
};
const inkOf = (c: string) => {
  const [r, g, b] = hex(c);
  return 0.299 * r! + 0.587 * g! + 0.114 * b! > 160 ? "#1c1917" : "#ffffff";
};

const JAR = `<svg class="jar" viewBox="0 0 120 120" aria-hidden="true">
<ellipse cx="60" cy="110" rx="34" ry="5" fill="rgba(0,0,0,.12)"/>
<g class="lid"><rect x="30" y="16" width="60" height="14" rx="6" fill="var(--jar)"/><rect x="50" y="9" width="20" height="9" rx="4" fill="var(--jar)"/><rect x="34" y="19" width="52" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/></g>
<path d="M34 34h52c4 0 6 3 6 7v56c0 7-5 11-11 11H39c-6 0-11-4-11-11V41c0-4 2-7 6-7Z" fill="rgba(255,255,255,.55)" stroke="var(--jar)" stroke-width="3"/>
<g class="inside"><g class="ck" transform="translate(48 92)"><circle r="12" fill="#d9a066"/><circle cx="-4" cy="-3" r="2" fill="#5b3a22"/><circle cx="4" cy="2" r="2.2" fill="#5b3a22"/><circle cx="-1" cy="5" r="1.6" fill="#5b3a22"/></g>
<g class="ck" transform="translate(72 94) rotate(25)"><circle r="11" fill="#e3ad73"/><circle cx="3" cy="-3" r="2" fill="#5b3a22"/><circle cx="-4" cy="2" r="2" fill="#5b3a22"/></g>
<g class="ck" transform="translate(60 74) rotate(-15)"><circle r="12" fill="#d39556"/><circle cx="-3" cy="-4" r="2.1" fill="#5b3a22"/><circle cx="5" cy="1" r="1.8" fill="#5b3a22"/><circle cx="-2" cy="5" r="2" fill="#5b3a22"/></g></g>
<g class="drop" transform="translate(60 -20)"><circle r="12" fill="#e3ad73"/><circle cx="-4" cy="-2" r="2.1" fill="#5b3a22"/><circle cx="4" cy="3" r="2" fill="#5b3a22"/><circle cx="2" cy="-5" r="1.5" fill="#5b3a22"/></g>
<path d="M38 42c0 0 2 30 0 52" stroke="rgba(255,255,255,.8)" stroke-width="4" stroke-linecap="round" fill="none"/>
</svg>`;
const COOKIE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 1 0 9.4 10.9 3 3 0 0 1-3.6-3.3 3 3 0 0 1-3.5-3.6A3 3 0 0 1 12 2.5Z" fill="#d9a066" stroke="#8a5a32" stroke-width="1.2"/><circle cx="8.5" cy="10" r="1.3" fill="#5b3a22"/><circle cx="10" cy="15.5" r="1.4" fill="#5b3a22"/><circle cx="15" cy="16" r="1.2" fill="#5b3a22"/></svg>';

const CSS = `
:host{all:initial}
*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.box{position:absolute;pointer-events:auto;color:var(--ink);background:var(--bg);box-shadow:0 0 0 1px var(--line),0 24px 60px -24px rgba(40,20,0,.45);transition:opacity .35s,transform .5s cubic-bezier(.2,1.1,.3,1)}
.box.card{bottom:18px;width:min(380px,calc(100% - 24px));padding:20px;border-radius:22px}
.box.card.left{left:18px}.box.card.right{right:18px}
.box.bar{left:0;right:0;bottom:0;padding:16px max(18px,calc(50% - 560px));border-radius:18px 18px 0 0;display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center}
.box.center{left:50%;top:50%;width:min(440px,calc(100% - 24px));padding:24px;border-radius:24px;transform:translate(-50%,-50%)}
.box.out{opacity:0;pointer-events:none;transform:translateY(24px) scale(.97)}
.box.center.out{transform:translate(-50%,-46%) scale(.95)}
.dim{position:absolute;inset:0;background:rgba(20,12,4,.35);opacity:0;pointer-events:none;transition:opacity .35s}
.dim.on{opacity:1;pointer-events:auto}
.head{display:flex;gap:14px;align-items:center}
.bar .head{display:contents}
.jar{flex:none;width:64px;height:64px;overflow:visible}
.bar .jar{width:52px;height:52px}
.lid{transform-origin:60px 20px;transition:transform .4s cubic-bezier(.3,1.6,.4,1)}
.open .lid{transform:translate(18px,-10px) rotate(28deg)}
.drop{opacity:0}
.accepting .drop{animation:cj-drop .9s cubic-bezier(.5,0,.6,1.3) forwards}
@keyframes cj-drop{0%{opacity:1;transform:translate(60px,-20px) rotate(0)}100%{opacity:1;transform:translate(60px,56px) rotate(160deg)}}
.rejecting .jar{animation:cj-shake .5s}
@keyframes cj-shake{25%{transform:rotate(-6deg)}50%{transform:rotate(5deg)}75%{transform:rotate(-3deg)}}
h2{margin:0 0 4px;font-size:17px;font-weight:800;letter-spacing:-.01em}
p{margin:0;font-size:13.5px;line-height:1.5;color:var(--sub)}
p a{color:var(--ink);font-weight:600}
.btns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px}
.bar .btns{margin:0;display:flex}
.btn{height:42px;padding:0 16px;border-radius:12px;border:1.5px solid var(--btn);background:var(--btn);color:var(--btn-ink);font:700 14px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.btn.ghost{background:transparent;color:var(--ink)}
.btn.link{grid-column:1/-1;height:34px;border:0;background:transparent;color:var(--sub);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.bar .btn.link{grid-column:auto}
.btn:hover{filter:brightness(1.06)}
.btn:focus-visible,.toggle input:focus-visible+i,.reopen:focus-visible,a:focus-visible{outline:2px solid #5b8cff;outline-offset:2px}
.prefs{display:none;margin-top:14px;border-top:1px solid var(--line)}
.settings .prefs{display:block}
.bar.settings{grid-template-columns:1fr}
.row{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid var(--line)}
.row div{flex:1}
.row strong{display:block;font-size:14px}
.row span{display:block;margin-top:2px;font-size:12.5px;line-height:1.45;color:var(--sub)}
.toggle{position:relative;flex:none;cursor:pointer}
.toggle input{position:absolute;opacity:0;width:1px;height:1px}
.toggle i{display:block;width:42px;height:24px;border-radius:999px;background:var(--soft);box-shadow:inset 0 0 0 1.5px var(--line);transition:background .2s}
.toggle i::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s}
.toggle input:checked+i{background:var(--accent)}
.toggle input:checked+i::after{transform:translateX(18px)}
.toggle input:disabled+i{opacity:.55;cursor:default}
.reopen{position:absolute;bottom:16px;width:44px;height:44px;border:0;border-radius:50%;background:var(--bg);box-shadow:0 0 0 1px var(--line),0 8px 20px -8px rgba(40,20,0,.5);cursor:pointer;pointer-events:auto;display:grid;place-items:center;transition:transform .3s,opacity .3s}
.reopen svg{width:24px;height:24px}
.reopen:hover{transform:rotate(-18deg) scale(1.06)}
.reopen.left{left:16px}.reopen.right{right:16px}
.reopen.hide{opacity:0;pointer-events:none;transform:scale(.6)}
@media (max-width:640px){.box.bar{grid-template-columns:1fr;padding:16px}.bar .head{display:flex}.bar .btns{display:grid;grid-template-columns:1fr 1fr}.bar .btn.link{grid-column:1/-1}}
@media (prefers-reduced-motion:reduce){.box,.lid,.reopen,.dim{transition:none}.accepting .drop,.rejecting .jar{animation:none}}
`;

const KEY = "fluri-consent";
interface Crumb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  c: string;
  life: number;
}

export function createCookieJar(options: CookieJarOptions = {}) {
  const o = {
    title: "Cookies?",
    message: "We use a few cookies to run this site. With your OK we’d also use some to understand visits and improve things. Your choice, no hard feelings.",
    policyUrl: "",
    policyText: "Cookie policy",
    categories: ["analytics", "marketing", "preferences"] as ConsentCategory[],
    descriptions: {} as NonNullable<CookieJarOptions["descriptions"]>,
    layout: "card" as NonNullable<CookieJarOptions["layout"]>,
    position: "bottom-left" as NonNullable<CookieJarOptions["position"]>,
    palette: "cream" as NonNullable<CookieJarOptions["palette"]>,
    brandColor: "#6e56cf",
    acceptText: "Accept all",
    rejectText: "Reject all",
    settingsText: "Choose cookies",
    reopenButton: true,
    rememberDays: 180,
    version: "1",
    cookieName: "fluri_consent",
    googleConsentMode: true,
    delay: 0.6,
    ...options,
  };
  const host = o.root ?? document.body;
  const fixed = !o.root;
  const z = o.zIndex ?? 2147482500;
  const overlay = createOverlay({ root: o.root, zIndex: z + 2, maxFPS: 60 });
  const { ctx } = overlay;
  const none = (): ConsentChoices => ({ necessary: true, analytics: false, marketing: false, preferences: false });
  let choices = none(),
    decided = false,
    open = false,
    settings = false,
    paused = false,
    showTimer = 0;

  /* ----------------------------------------------------------- storage */
  function load() {
    if (o.root) return false;
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as { v: string; t: number; c: Partial<ConsentChoices> } | null;
      if (!v || v.v !== o.version || Date.now() - v.t > o.rememberDays * 864e5) return false;
      choices = { ...none(), analytics: Boolean(v.c.analytics), marketing: Boolean(v.c.marketing), preferences: Boolean(v.c.preferences) };
      return true;
    } catch {
      return false;
    }
  }
  function save() {
    if (o.root) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: o.version, t: Date.now(), c: choices }));
    } catch {
      /* private mode */
    }
    if (o.cookieName && /^[\w-]+$/.test(o.cookieName)) {
      const list = (["analytics", "marketing", "preferences"] as const).filter((k) => choices[k]).join(".") || "necessary";
      document.cookie = `${o.cookieName}=${list};path=/;max-age=${Math.round(o.rememberDays * 86400)};samesite=lax${location.protocol === "https:" ? ";secure" : ""}`;
    }
  }

  /* --------------------------------------------- effects of a choice */
  function applyGoogle() {
    if (!o.googleConsentMode || o.root) return;
    const g = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
    if (typeof g !== "function") return;
    const s = (b: boolean) => (b ? "granted" : "denied");
    g("consent", "update", {
      analytics_storage: s(choices.analytics),
      ad_storage: s(choices.marketing),
      ad_user_data: s(choices.marketing),
      ad_personalization: s(choices.marketing),
      functionality_storage: s(choices.preferences),
      personalization_storage: s(choices.preferences),
    });
  }
  /** Runs <script type="text/plain" data-consent="analytics"> once its category is allowed. */
  function runScripts() {
    if (o.root) return;
    document.querySelectorAll<HTMLScriptElement>('script[type="text/plain"][data-consent]').forEach((old) => {
      const cats = (old.dataset.consent ?? "").split(/[\s,]+/).filter(Boolean) as ConsentCategory[];
      if (!cats.length || !cats.every((c) => choices[c])) return;
      const s = document.createElement("script");
      for (const a of old.attributes) if (a.name !== "type" && a.name !== "data-consent") s.setAttribute(a.name, a.value);
      if (old.dataset.type) s.type = old.dataset.type;
      s.text = old.text;
      old.replaceWith(s);
    });
  }
  function commit(next: ConsentChoices, how: "accept" | "reject" | "save") {
    choices = { ...next, necessary: true };
    decided = true;
    save();
    applyGoogle();
    runScripts();
    o.onChange?.({ ...choices });
    (o.root ?? window).dispatchEvent(new CustomEvent("fluri-consent", { bubbles: true, detail: { ...choices } }));
    animateChoice(how);
  }

  /* ---------------------------------------------------- cookie crumbs */
  let crumbs: Crumb[] = [];
  function crumble(x: number, y: number) {
    const p = overlay.origin();
    const n = overlay.reduced ? 8 : 26;
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0),
        sp = rand(80, 260);
      crumbs.push({ x: x - p.x, y: y - p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rand(1.5, 4), c: ["#d9a066", "#c98a4b", "#5b3a22", "#e3ad73"][i % 4]!, life: rand(0.8, 1.4) });
    }
  }
  overlay.start((dt) => {
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    if (!crumbs.length) return;
    crumbs = crumbs.filter((c) => (c.life -= dt) > 0);
    for (const c of crumbs) {
      c.vy += 600 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      ctx.globalAlpha = Math.min(1, c.life * 2);
      ctx.fillStyle = c.c;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });

  /* --------------------------------------------------------------- UI */
  const uiHost = document.createElement("div");
  uiHost.dataset.fluri = "cookie-jar";
  Object.assign(uiHost.style, { position: fixed ? "fixed" : "absolute", inset: "0", pointerEvents: "none", zIndex: String(z + 1) } as Partial<CSSStyleDeclaration>);
  host.appendChild(uiHost);
  const ui = uiHost.attachShadow({ mode: "open" });
  let box: HTMLElement | null = null,
    dim: HTMLElement | null = null,
    reopen: HTMLButtonElement | null = null,
    lastFocus: Element | null = null;
  function colors() {
    if (o.palette === "brand") {
      const b = o.brandColor;
      return { ...PALETTES.cream!, btn: b, btnInk: inkOf(b), accent: b };
    }
    const p = PALETTES[o.palette] ?? PALETTES.cream!;
    return { ...p, accent: o.palette === "dark" ? "#e0a15d" : "#3f8f5b" };
  }
  function build() {
    const c = colors();
    const side = o.position === "bottom-right" ? "right" : "left";
    ui.innerHTML = `<style>${CSS}:host{--bg:${c.bg};--ink:${c.ink};--sub:${c.sub};--line:${c.line};--btn:${c.btn};--btn-ink:${c.btnInk};--soft:${c.soft};--jar:${c.jar};--accent:${c.accent}}</style>`;
    dim = document.createElement("div");
    dim.className = "dim";
    box = document.createElement("div");
    box.className = `box ${o.layout} ${o.layout === "card" ? side : ""} out`;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", o.layout === "center" ? "true" : "false");
    box.setAttribute("aria-labelledby", "cj-title");
    const policy = o.policyUrl && /^(https?:\/\/|\/)/i.test(o.policyUrl) ? ` <a href="${o.policyUrl.replace(/"/g, "&quot;")}">${esc(o.policyText)}</a>` : "";
    const cats = o.categories.filter((k) => k in LABELS);
    box.innerHTML = `<div class="head">${JAR}<div><h2 id="cj-title">${esc(o.title)}</h2><p>${esc(o.message)}${policy}</p></div></div><div class="prefs">${(["necessary", ...cats] as const).map((k) => `<label class="row"><div><strong>${LABELS[k][0]}</strong><span>${esc(o.descriptions[k] ?? LABELS[k][1])}</span></div><span class="toggle"><input type="checkbox" data-cat="${k}" ${k === "necessary" ? "checked disabled" : choices[k as ConsentCategory] ? "checked" : ""} aria-label="${LABELS[k][0]}"/><i></i></span></label>`).join("")}</div><div class="btns"><button class="btn ghost" data-act="reject">${esc(o.rejectText)}</button><button class="btn" data-act="accept">${esc(o.acceptText)}</button><button class="btn link" data-act="settings">${esc(o.settingsText)}</button></div>`;
    box.querySelectorAll<HTMLButtonElement>("[data-act]").forEach((b) => (b.onclick = () => act(b.dataset.act!)));
    box.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && decided) api.close();
    });
    reopen = document.createElement("button");
    reopen.className = `reopen ${side} hide`;
    reopen.type = "button";
    reopen.setAttribute("aria-label", "Cookie settings");
    reopen.title = "Cookie settings";
    reopen.innerHTML = COOKIE_ICON;
    reopen.onclick = () => api.open(true);
    ui.append(dim, box, reopen);
  }
  const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
  function act(a: string) {
    if (!box) return;
    if (a === "accept") commit({ necessary: true, analytics: true, marketing: true, preferences: true }, "accept");
    else if (a === "reject") commit(none(), "reject");
    else if (a === "settings") {
      if (!settings) {
        settings = true;
        box.classList.add("settings");
        const b = box.querySelector<HTMLButtonElement>('[data-act="settings"]')!;
        b.textContent = "Save my choices";
        b.dataset.act = "save";
        b.classList.remove("link");
        b.classList.add("ghost");
        box.querySelector<HTMLInputElement>('input[data-cat]:not(:disabled)')?.focus();
      }
    } else if (a === "save") {
      const next = none();
      box.querySelectorAll<HTMLInputElement>("input[data-cat]").forEach((i) => {
        const k = i.dataset.cat as ConsentCategory;
        if (k in next && k !== ("necessary" as string)) next[k] = i.checked;
      });
      commit(next, "save");
    }
  }
  function animateChoice(how: "accept" | "reject" | "save") {
    if (!box) return;
    box.classList.remove("accepting", "rejecting");
    void box.offsetWidth;
    const jar = box.querySelector<SVGElement>(".jar");
    if (how === "accept" || (how === "save" && (choices.analytics || choices.marketing || choices.preferences))) {
      box.classList.add("open", "accepting");
      setTimeout(() => box?.classList.remove("open"), 750);
      setTimeout(() => {
        const r = jar?.getBoundingClientRect();
        if (r) crumble(r.left + r.width / 2, r.top + r.height * 0.3);
      }, 850);
    } else box.classList.add("rejecting");
    setTimeout(() => api.close(), overlay.reduced ? 150 : 1100);
  }
  function show() {
    if (!box) return;
    open = true;
    lastFocus = document.activeElement;
    box.classList.remove("out");
    reopen?.classList.add("hide");
    if (o.layout === "center") dim?.classList.add("on");
    if (o.layout === "center" || decided) setTimeout(() => box?.querySelector<HTMLButtonElement>(".btn")?.focus(), 60);
  }

  build();
  if (load()) {
    decided = true;
    applyGoogle();
    runScripts();
    if (o.reopenButton) (reopen as HTMLButtonElement | null)?.classList.remove("hide");
  } else showTimer = window.setTimeout(show, Math.max(0, o.delay) * 1000);

  const api = {
    /** Opens the banner, with the category switches if `withSettings`. */
    open(withSettings = false) {
      clearTimeout(showTimer);
      settings = false;
      build();
      show();
      if (withSettings) act("settings");
    },
    close() {
      open = false;
      settings = false;
      box?.classList.add("out");
      dim?.classList.remove("on");
      if (o.reopenButton && decided) reopen?.classList.remove("hide");
      if (lastFocus instanceof HTMLElement && fixed) lastFocus.focus();
      setTimeout(() => {
        if (!open) {
          build();
          if (o.reopenButton && decided) reopen?.classList.remove("hide");
        }
      }, 450);
    },
    /** True if the visitor allowed this category. */
    allows(category: ConsentCategory | "necessary") {
      return category === "necessary" || (decided && choices[category]);
    },
    getConsent(): ConsentChoices | null {
      return decided ? { ...choices } : null;
    },
    /** Forgets the choice and asks again. */
    reset() {
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
      decided = false;
      choices = none();
      api.open();
    },
    update(next: Partial<CookieJarOptions>) {
      Object.assign(o, next);
      const wasOpen = open;
      build();
      if (wasOpen || !decided) show();
      else if (o.reopenButton) reopen?.classList.remove("hide");
    },
    pause() {
      paused = true;
      overlay.pause();
    },
    resume() {
      paused = false;
      overlay.resume();
    },
    destroy() {
      clearTimeout(showTimer);
      uiHost.remove();
      overlay.destroy();
    },
    getState: (): CookieJarState => ({ decided, open, settings, choices: { ...choices }, paused }),
  };
  return api;
}
