# Sectionsmith

Eight open-source, accessible Shopify Online Store 2.0 sections, with a playground that renders them live and lets you edit their settings like the theme editor.

**Live playground:** https://sectionsmith-sthbibek.vercel.app

![The Sectionsmith playground: the Shop the look section with its settings panel and a live desktop preview](docs/playground.png)

Shopify themes only run on Shopify, and client stores sit behind passwords, so theme work is hard to show in public. Sectionsmith puts the Liquid in the open: an installable pack that passes Theme Check with every check enabled, plus a playground on Vercel that renders the real section files with LiquidJS, so you can change settings, add and reorder blocks, and copy the code.

## What's in the pack

| Section | What it does | Storefront JS (gzip) |
| --- | --- | --- |
| [Split hero](https://sectionsmith-sthbibek.vercel.app/sections/split-hero) | Image or video beside a heading, text and two buttons, with an optional overlay or text-over-media layout. | 0.6 KB |
| [Shop the look](https://sectionsmith-sthbibek.vercel.app/sections/shop-the-look) | A room photo with numbered hotspot blocks, each linked to a product and opening a product card. | 1.5 KB |
| [Before and after](https://sectionsmith-sthbibek.vercel.app/sections/before-after) | Up to three drag-to-compare images, driven by a real range input. | 0.7 KB |
| [Testimonials](https://sectionsmith-sthbibek.vercel.app/sections/testimonials) | Scroll-snap carousel with star ratings, optional product links and optional autoplay. | 1.5 KB |
| [FAQ](https://sectionsmith-sthbibek.vercel.app/sections/faq) | Native accordion that opens one answer at a time, with FAQPage structured data. | 0.2 KB, editor helper only |
| [Comparison table](https://sectionsmith-sthbibek.vercel.app/sections/comparison-table) | "Us vs them" table with real table semantics and per-cell text fields shown by `visible_if`. | none |
| [Marquee](https://sectionsmith-sthbibek.vercel.app/sections/marquee) | Scrolling messages or logos with a pause button, still for reduced motion. | 0.4 KB |
| [Countdown bar](https://sectionsmith-sthbibek.vercel.app/sections/countdown-bar) | Announcement bar that counts down to a date in a chosen timezone, then hides itself or shows a message. | 1.9 KB |

Every section has:

- A full `{% schema %}`: settings with defaults, blocks with limits, presets, `enabled_on` or `disabled_on`, and `visible_if` so fields only appear when they apply.
- Color scheme support that reads both Dawn-style (`text`, `button`, `button_label`) and Horizon-style (`foreground`, `primary_button_background`) scheme settings, and inherits the theme's heading and body fonts.
- Static CSS in `{% stylesheet %}`, per-instance values in a `{% style %}` block scoped to `#shopify-section-{{ section.id }}`, and shared base styles in `assets/ss-base.css`.
- JavaScript only where it is needed, as a small custom element in `assets/` (no jQuery, no libraries), listening for theme-editor events.
- `block.shopify_attributes` on every block, `image_url` + `image_tag` with `srcset`, `sizes`, `width` and `height`, eager loading only for first-screen images, `loading="lazy"` everywhere else.
- Every storefront string through the `t` filter, under one `sectionsmith` namespace in `locales/en.default.json`.
- LiquidDoc (`{% doc %}`) on every snippet.

## Install a section into any OS 2.0 theme

1. Open the section in the playground and download its zip from the Code or Install tab (or copy the files from `theme/`). The zip holds the section, the snippets it renders, its assets and its strings.
2. Copy `sections/`, `snippets/` and `assets/` into your theme.
3. Merge the `sectionsmith` keys from the zip's `locales/en.default.sectionsmith.json` into your theme's `locales/en.default.json`. Do not replace the file.
4. Push only the new files, for example:

   ```sh
   shopify theme push --theme <theme-id> \
     --only sections/ss-faq.liquid \
     --only snippets/ss-scheme-vars.liquid \
     --only assets/ss-base.css
   ```

5. In the theme editor, choose **Add section** and pick it.

Horizon 4 and later have no color schemes (they use a color palette and per-section colors), so the sections' color scheme pickers have nothing to choose from. Add a color scheme group to the theme's `config/settings_schema.json` first: copy the `color_scheme_group` setting from `theme/config/settings_schema.json`. Fonts and button corners are picked up from Horizon 4's settings on their own.

The whole `theme/` folder is also a minimal, valid theme (`layout/`, `config/`, `locales/`, `templates/index.json` with all eight sections) that can be pushed to a development store as-is. The demo template references images as `shopify://shop_images/<product>-<n>.png`; on a store without those files the sections show their placeholders.

## How the playground works

```mermaid
flowchart LR
  T["theme/<br/>sections, snippets, assets,<br/>layout, locales, config"] -->|read at build time| P["Schema parse<br/>+ dependency scan<br/>+ stylesheet / javascript"]
  M["furniture.mock.shop<br/>(build-time fetch,<br/>committed JSON fallback)"] --> S
  P --> UI["Settings panel<br/>generated from the schema"]
  P --> S["LiquidJS + Shopify shim<br/>first render on the server"]
  S --> F["Preview iframe<br/>layout/theme.liquid + section"]
  UI -->|every edit| B["Same LiquidJS + shim<br/>in the browser"]
  B -->|swap HTML, fire shopify:section:load| F
```

- **Single source of truth.** The app reads `theme/` at build time. It parses each schema into the settings panel, finds the snippets and assets a section uses, and pulls its `{% stylesheet %}` and `{% javascript %}`. Nothing is copied.
- **Static first paint.** Each section's preview is prerendered: the theme's own `layout/theme.liquid` around the section, with the demo content from `templates/index.json`. The preview shows up with no JavaScript.
- **Live edits.** The first interaction with the panel lazy-loads LiquidJS, the shim and the section's runtime bundle (none of it is in the page's initial JavaScript). Each change re-renders in a few milliseconds. A small bridge in the iframe swaps the HTML, loads any new asset scripts and fires `shopify:section:unload`/`load`. Selecting a block fires `shopify:block:select`, so the FAQ opens that question, the carousel scrolls to that slide and the hotspot opens.
- **`visible_if` is evaluated with the real Liquid engine**, so fields hide exactly when the theme editor would hide them.
- **Pickers.** Images come from the mock catalog (named `shopify://shop_images/<product>-<n>.png`), products from the same 30-product catalog, plus one bundled sample video for the hero's video mode.
- **Sample data.** Built at build time from Shopify's public `furniture.mock.shop` Storefront API. If the request fails, the build uses `src/data/catalog.json`, so builds never depend on the network. The catalog's `altText` values are image-generation prompts, so alt text is rebuilt from product titles.

## The Liquid shim, and where it differs from Shopify

The full list, with a "differs from Shopify" note per item, is on [/shim](https://sectionsmith-sthbibek.vercel.app/shim) (source: `src/lib/shim/manifest.ts`). In short:

| Emulated | Differences from real Shopify |
| --- | --- |
| `schema`, `doc`, `stylesheet`, `javascript` tags | Read at build time and render nothing. The preview includes only the sections on screen, not every section's stylesheet. |
| `style` tag | Wraps output in `<style data-shopify>`. The playground re-renders the section instead of patching the tag. |
| `image_url`, `image_tag` | mock.shop images are on `cdn.shopify.com`, so resizing is real. URLs stay absolute; default `widths` approximate Shopify's "smart" set; `preload` and focal points are ignored. |
| `money*` filters | All Shopify amount placeholders. Identical output. |
| `t` | English only, escaping and `_html` as on Shopify, no `count` pluralisation. |
| `asset_url`, `stylesheet_tag`, `script_tag` | Assets come from `/theme/assets/*` on this site, not Shopify's CDN. |
| `video_tag` | One MP4 source (Shopify can add HLS). |
| `font_face`, `font_modify`, `font_url` | Real output for the two bundled default fonts; other font handles fall back to a generic family. |
| `json` | Escapes `<`, `>` and `&` like Shopify, so JSON-LD can't close its `<script>`. |
| `date` | Runs in UTC; no named locale formats. |
| `section`, `block`, `settings`, `shop`, `request`, `routes` | `request.design_mode` is `true` and `section.index` is always 1. Products carry the fields the sections use, not metafields. |
| Anything else | Unknown filters throw (`strictFilters`), so a missing shim fails a test instead of rendering nothing. |

## Accessibility notes

Built to WCAG 2.2 AA, and tested in the browser with the keyboard.

- **Split hero:** background video never autoplays for reduced-motion visitors and always has a pause button; heading level is a setting so the page keeps one H1.
- **Shop the look:** each hotspot is a native `<details>` disclosure (works before JS); names include the product ("1: Belgian Linen Sectional Sofa"); Escape closes and returns focus; cards dock to the bottom of the image on phones.
- **Before and after:** the divider is an `<input type="range">` with a label and `aria-valuetext` in words ("55% Closed, 45% Open"); the focus ring is drawn on the visible handle.
- **Testimonials:** WAI-APG carousel pattern (labelled region, "1 of 4" slides, previous and next); autoplay pauses on hover and focus, has a stop button and never starts for reduced motion; end buttons use `aria-disabled` so focus is never lost.
- **FAQ:** `<details>`/`<summary>` with the `name` attribute for one-at-a-time, no ARIA or storefront JS needed.
- **Comparison table:** a real `<table>` with column and row headers; ticks and crosses carry hidden "Yes", "No", "Partly"; scrolls inside a labelled, focusable region on small screens.
- **Marquee:** always pausable (WCAG 2.2.2); still and wrapped for reduced motion; the loop copy is `aria-hidden` and `inert`.
- **Countdown bar:** ticking digits are hidden from screen readers and a plain summary updates once a minute; the end date shows as text without JS; the close button is labelled.
- **Playground:** every field has a label and its help text via `aria-describedby`; tabs support arrow keys; pickers are native modal dialogs; block reorder uses buttons, not drag only.

## Results

**Theme Check** (Shopify CLI 4.6.1 and 5.2.8; CI pins 5.2.8): `shopify theme check --path theme` and `--config theme-check:all` both report **19 files inspected with no offenses found**.

**Lighthouse, mobile**, Lighthouse CLI against the live site (https://sectionsmith-sthbibek.vercel.app), December 2026, with the motion layer on:

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Landing `/` | 99 | 100 | 100 | 100 | 1.3 s | 0 | 20 ms |
| Playground `/sections/shop-the-look` | 99 | 100 | 100 | 100 | 1.2 s | 0 | 0 ms |
| Shim `/shim` | 100 | 100 | 100 | 100 | 0.9 s | 0.001 | 10 ms |

**Tests:** 102 Vitest tests (schema parser, shim filters and tags, settings-to-render pipeline, `visible_if`, every section rendering its preset and demo content without errors or missing translations, image attributes, JSON-LD) and 2 Playwright end-to-end tests on the production build.

## Motion

The concept is "a storefront is a stack of sections": motion that slides along axes and snaps into place, like an exploded technical drawing.

- **The exploded page:** the demo store's home page, taken apart into its eight section files as thin slabs in CSS 3D, each annotated with its file name. Scrolling assembles them in template order: a CSS sticky stage holds the view while a scrubbed GSAP ScrollTrigger timeline lifts the callouts off and slides the slabs together. Real `<img>` faces keep it sharp and light; no WebGL needed.
- **Hero:** the headline words rise out of masks with CSS only, so the LCP text is never hidden waiting for JavaScript.
- **Gallery:** cards reveal with clip-path wipes staggered by grid position; on desktop the screenshot gets inner parallax and a slight lift.
- **How the playground works:** the pipeline diagram draws its connectors on scroll (DrawSVG) and the nodes snap in.
- **Playground:** block reorder slides with a hand-written FLIP on the Web Animations API, each settings change pulses the preview's edge, and the Copy button morphs into a check. Nothing delays a render.
- GSAP, ScrollTrigger, SplitText, DrawSVG and Lenis smooth scroll load only on the landing and shim pages, after first paint. With `prefers-reduced-motion: reduce` the page is static and complete.

## Key decisions and trade-offs

- **Plain-English schema labels, translated storefront strings.** Schema `t:` keys would force anyone copying one section to merge a schema locale file too. Merchant-facing editor labels stay readable in the file; every customer-facing string goes through `t`. Theme-level settings, which only live in this theme, use `t:` keys.
- **The demo template is the playground's starting content.** `templates/index.json` drives both the dev-store push and the playground's "Demo content", so they can't drift. "Section preset" shows exactly what Add section gives a merchant.
- **Section CSS loads before `ss-base.css`.** Shopify puts compiled `{% stylesheet %}` CSS in `content_for_header`, ahead of the base stylesheet a section links in its body. Section rules that override base classes therefore carry one extra class.
- **Short sections are previewed in context.** The marquee and countdown bar render above an inert copy of the next demo section, so they sit on a page instead of in an empty frame.
- **The countdown demo stays live.** The playground moves its end date to nine days after today, at build time and again in the browser.
- **Static everything.** Every page, frame, code listing, runtime bundle and zip is prerendered (Next.js 16 Cache Components). Highlighting (Shiki, with a custom theme where every token is at least 7:1 contrast) happens at build time and loads only when the Code tab opens.

## Run it locally

```sh
npm install
npm run dev            # http://localhost:3102
npm run build && npm run start
npm run lint && npm run typecheck && npm test
npx playwright install chromium && npm run test:e2e   # needs a production build
npm run theme:check    # needs Shopify CLI
npm run catalog:refresh   # refresh src/data/catalog.json from mock.shop
npm run gallery:capture   # re-shoot landing-page and README images (server running)
npm run verify:pages      # screenshots + console-error check for every page (server running)
```

No environment variables are required. `.env.example` documents the two optional ones (`NEXT_PUBLIC_SITE_URL`, and `SECTIONSMITH_OFFLINE=1` to skip the build-time catalog request).

### Put it on a development store

```sh
shopify store auth --store <shop>.myshopify.com
npm run seed:store -- --store <shop>.myshopify.com   # the catalog: products, collections, the demo images, a page, the main menu (safe to re-run)
shopify theme pull --store <shop>.myshopify.com --theme <Horizon theme id> --path store-theme/horizon
npm run store:theme                                  # store-theme/build = Horizon + the pack + the demo home page
shopify theme push --store <shop>.myshopify.com --path store-theme/build --unpublished --theme "Horizon + Sectionsmith"
```

`store-theme/` holds Shopify's theme source and is git-ignored. `scripts/build-store-theme.mjs` lists what it changes in Horizon and why.

### Point it at real data

Swap `src/data/catalog.json` for your own products in the same shape (`src/lib/catalog/types.ts`), or change the endpoint in `src/lib/catalog/get-catalog.server.ts` to your store's Storefront API. Add images to the picker by adding products; image references follow `shopify://shop_images/<handle>-<n>.png`.

## Stack

Liquid sections for Shopify OS 2.0, Next.js 16 (App Router, Cache Components), React 19, TypeScript (strict), Tailwind CSS 4, LiquidJS 10, Shiki, Vitest, Playwright, and GitHub Actions for lint, typecheck, tests, build, e2e and Theme Check.

## What I'd do next

- A "Host theme" switch in the preview (Dawn-style and Horizon-style schemes and fonts) to show the sections inheriting each.
- A block-level `color_scheme` for testimonials and hotspot cards.
- Theme blocks (`blocks/`) versions of the hero content blocks, for Horizon-era themes.
- Shareable playground states, with sanitised rich text.

## License

MIT © 2026 Bibek Shrestha. Sectionsmith is an open-source portfolio project by [Bibek Shrestha](https://sthbibek.com.np). Sample products and photos come from Shopify's public mock.shop catalog.
