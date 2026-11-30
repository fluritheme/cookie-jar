# Cookie Jar by Fluri

A cookie banner people don’t hate. Cookie consent banner for any website that plays fair.

**[Live demo →](https://fluri.xyz/cookie-jar/)** · **[Free cookie banner generator →](https://fluri.xyz/tools/cookie-banner-generator/)** · [npm](https://www.npmjs.com/package/@fluritheme/cookie-jar)

![Cookie Jar by Fluri on a website](https://fluri.xyz/previews/npm/v2/cookie-jar.png)

- Zero dependencies, about 16 KB minified
- Fair by design: Accept and Reject side by side and equally prominent, no pre-ticked boxes, choices can be changed any time
- Blocks scripts until consent: write `<script type="text/plain" data-consent="analytics">` and it runs only after a yes
- Google Consent Mode v2: `analytics_storage`, `ad_storage`, `ad_user_data` and `ad_personalization` are updated for you
- Stores the choice in localStorage and an optional first-party cookie your server can read; fires a `fluri-consent` event
- Keyboard and screen reader friendly dialog, `prefers-reduced-motion` respected, a jar that fills up with cookies when visitors say yes
- Works with plain HTML, React, Vue, Svelte, Astro, Next.js and anything else
- TypeScript types included

## Quick start: one line of HTML

Paste this before `</body>`:

```html
<script src="https://cdn.jsdelivr.net/npm/@fluritheme/cookie-jar@1/dist/cookie-jar.global.js" data-auto></script>
```

Pass options as JSON:

```html
<script src="https://cdn.jsdelivr.net/npm/@fluritheme/cookie-jar@1/dist/cookie-jar.global.js" data-auto data-options='{"policyUrl":"/privacy","categories":["analytics","marketing"]}'></script>
```

The running banner is available as `window.FluriCookieJar.instance`. Prefer clicking to typing? Use the [free generator](https://fluri.xyz/tools/cookie-banner-generator/), with texts in 9 languages.

## Block scripts until consent

Change `type` to `text/plain` and add `data-consent`. Cookie Jar turns it back into a real script once the visitor allows that category.

```html
<script type="text/plain" data-consent="analytics" src="https://www.googletagmanager.com/gtag/js?id=G-XXXX" async></script>
<script type="text/plain" data-consent="marketing">
  /* your pixel */
</script>
```

For Google Consent Mode, set the defaults before your Google tag loads:

```html
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
</script>
```

> Cookie Jar helps you collect and respect consent. It isn't legal advice: what your website must ask for depends on the tools you use and where your visitors are.

## Install with npm

```sh
npm install @fluritheme/cookie-jar
```

```ts
import { createCookieJar } from "@fluritheme/cookie-jar";

const consent = createCookieJar({
  policyUrl: "/privacy",
  categories: ["analytics", "marketing"],   // the tools you actually use
  layout: "card",                           // "bar" | "center"
  onChange: (choices) => console.log(choices),
});

if (consent.allows("analytics")) {
  // start your analytics
}
consent.open(true);   // e.g. from a "Cookie settings" link in your footer
```

## Options

| Option | What it does | Default |
| --- | --- | --- |
| `title / message` | Heading and text | friendly defaults |
| `policyUrl / policyText` | Link to your cookie or privacy policy | — |
| `categories` | Optional categories you use: "analytics", "marketing", "preferences" | all three |
| `descriptions` | Your own text per category | built-in |
| `layout` | "card", "bar" or "center" | `"card"` |
| `position` | Card corner: "bottom-left" or "bottom-right" | `"bottom-left"` |
| `palette` | "cream", "dark" or "brand" | `"cream"` |
| `brandColor` | Your colour for "brand" | `"#6e56cf"` |
| `acceptText / rejectText / settingsText` | Button labels | Accept all, Reject all, Choose cookies |
| `reopenButton` | Small cookie button to change choices later | `true` |
| `rememberDays` | Days a choice is remembered | `180` |
| `version` | Change it to ask everyone again | `"1"` |
| `cookieName` | Also store the choice in this first-party cookie ("" = off) | `"fluri_consent"` |
| `googleConsentMode` | Update Google Consent Mode v2 when gtag is present | `true` |
| `delay` | Seconds before the banner appears | `0.6` |
| `onChange` | Callback with the visitor's choices | — |
| `root` | Limit the banner to one element | document |
| `zIndex` | Stacking order | `2147482500` |

## Methods

`allows(category)`, `getConsent()`, `open(withSettings?)`, `close()`, `reset()`, `update(options)`, `getState()`, `destroy()`

## Develop

The source is in `src/` (TypeScript, no dependencies). The npm package ships ESM and a browser global build in `dist/`.

## No code? Use Fluri

[Fluri](https://fluri.xyz/cookie-jar/) installs Cookie Jar and 26 other animated themes on WordPress, Shopify, Webflow, Wix, Squarespace and Framer with one snippet, with live settings and a dashboard.

## License

MIT © František Gejdoš · [fluri.xyz](https://fluri.xyz)
