# START.md — Aria frontend build

You are building the frontend for **Aria**, a guided "evening in" product for couples: research-grounded questions, sequenced into a monthly *journey*, framed as discovery of each other. Quiet, intelligent, calm — an iPhone-grade product feel, not a pastel couples-app cliché.

There is a **finished reference landing page** (single HTML file, vanilla JS + Three.js) embedded at the bottom of this doc. Your job is to rebuild it — and then extend it — as a proper Next.js application. The reference is the source of truth for **look, layout, copy, and behavior**. Do not redesign it; port it faithfully, then build on it.

---

## Stack

- **Next.js** (App Router, TypeScript).
- **Tailwind CSS** for all styling.
- **Three.js** for the hero's chrome heart (already written — port the logic as-is into a client component).
- No other UI libraries. No component kits. Build the components.

---

## The single most important instruction: maintain a real design system

The reference page works because every color, font, and spacing value is consistent. As you extend the site, **the website must not become discontinuous** — different shades of "dark", slightly different roses, mismatched type sizes, ad-hoc spacing. That is the failure mode to avoid.

Enforce this structurally:

1. **One source of truth for design tokens.** Put every token below into `tailwind.config.ts` under `theme.extend` (colors, fontFamily, etc.). Components reference Tailwind classes built from these tokens — e.g. `bg-bg-soft`, `text-ink-dim`, `font-serif`. **Never** hardcode a hex value, a one-off `rgb(...)`, or an arbitrary `text-[13px]` in a component. If a value isn't in the system, add it to the system first, then use it.
2. **A real global stylesheet.** `app/globals.css` holds the Tailwind directives, the `@font-face`/font imports, the base `html`/`body` styles, and any genuinely global primitives (the grain/vignette overlay). Nothing page-specific.
3. **Shared components, not copy-paste.** Buttons, the section wrapper, the eyebrow/section-tag label, nav, footer — each is one component, used everywhere. Two buttons that look the same must *be* the same component. This is what keeps the site coherent as it grows.
4. **A typography scale and a spacing scale.** Headings, body, eyebrow, micro — a fixed set, defined once. Section padding, gaps — a fixed set. New pages compose from these; they don't invent new sizes.

If you ever find yourself writing a color or size that isn't already a token, stop and add it to `tailwind.config.ts` with a sensible name.

---

## Design tokens (port these exactly into `tailwind.config.ts`)

Colors:

- `bg`: `#0a0a0c` — base dark
- `bg-soft`: `#101014` — raised dark (demo section, CTA, footer)
- `rose-deep`: `#1a0810` — the deep rose-dark; page background
- `ink`: `#f4f3f1` — primary text
- `ink-dim`: `#8a8a92` — secondary text
- `ink-faint`: `#56565e` — faint text / borders
- `section-tag`: `#9a8f96` — the "THE IDEA" eyebrow labels
- `rose`: `#f3c7d4` — pastel rose accent (italic emphasis)
- `lilac`: `#cdc4ee` — pastel lilac accent
- `sky`: `#bcd6ec` — pastel sky accent
- `rose-glow`: `rgb(150,28,58)` — the saturated rose used in the hero's bottom glow
- `line`: `rgba(255,255,255,0.08)` — hairline borders

Fonts (load via `next/font/google`):

- **serif** — `Newsreader` (weights 400, 500; italic 400). Used for all headlines and the question text. This font carries the "considered, editorial" feel — use it for anything that should feel authored.
- **sans** — `Hanken Grotesk` (weights 400, 500). Used for body, UI, labels.

Type roles (define as a scale, e.g. utility classes or a `Heading`/`Text` component):

- Hero headline: serif 400, `clamp(40px,6.6vw,82px)`, line-height 1.04
- Section headline: serif 400, `clamp(28px,3.6vw,44px)`, line-height 1.15
- Closing headline: serif 400, `clamp(30px,4.4vw,54px)`
- Body: sans 400, 15–16px, line-height ~1.65
- Eyebrow / section-tag: sans, 12px, uppercase, letter-spacing .28em, color `section-tag`
- Micro: sans, ~12px, color `ink-faint`

Italic emphasis inside headlines uses the serif italic in an accent color (`rose` in the hero/closing, `lilac` in section heads). Keep that convention.

---

## Component breakdown

Build these as reusable components:

- `Nav` — fixed, blurred backdrop, brand mark (the word + a small rose dot), links, pill CTA.
- `Hero` — full-viewport. Contains the animated background canvas, the Three.js chrome-heart canvas, and the centered copy block with its frosted-glass panel behind the text.
- `HeartCanvas` — client component (`"use client"`) wrapping the Three.js heart. Port the existing JS verbatim into a `useEffect`; clean up on unmount.
- `BackgroundGradient` — client component, the animated canvas gradient. The hero gradient and the heart's reflection env-map share a palette object — keep that linkage; it's why the chrome reflects the moving background.
- `Section` — the standard content section wrapper (max-width column, consistent padding). Everything below the hero composes from this.
- `SectionTag` — the uppercase eyebrow label.
- `Button` — variants: `primary` (solid ink pill), `ghost` (outlined pill). One component, variant prop.
- `QuestionCard` — the demo card (depth pips, sealed-answer textarea, "private until reveal" note, seal button).
- `RevealPanel` — the side-by-side answer reveal.
- `DepthTiers` — the four-tier depth gradient grid.
- `ClosingCTA` — the "this month's journey is free" block.
- `Footer`.

Background treatment, important: the animated rose gradient is **hero-only** — it lives inside the hero and is clipped to it. Everything below the hero sits on solid backgrounds (`rose-deep` for content sections, `bg-soft` for the demo section, the CTA, and the footer). Do not let the gradient bleed into lower sections; that bug has already been fixed in the reference and must stay fixed.

---

## Behavior to preserve

- Staggered fade-up on hero load (eyebrow → headline → subcopy → buttons).
- The chrome heart: slow calm rotation + gentle bob, floats above the headline, leans slightly toward the cursor.
- The background gradient drifts slowly; the heart's reflections track it.
- The frosted panel behind hero text is an oversized, radially-feathered blur — no hard rectangular edge. Keep that approach.
- Smooth-scroll anchor links from the nav.

---

## Build order

1. Scaffold Next.js + TypeScript + Tailwind. Put all tokens in `tailwind.config.ts`. Set up `globals.css` and the two Google fonts.
2. Build `Section`, `SectionTag`, `Button` first — the primitives.
3. Build the hero: `BackgroundGradient`, `HeartCanvas`, then `Hero` composing them.
4. Build the remaining sections as components, composed on the home page.
5. Verify against the reference: same layout, same copy, same feel.

Then extend (more journey pages, an actual question flow, etc.) — always composing from the design system, never introducing one-off styles.

---

## Reference landing page

The complete, finished reference implementation follows. Treat its structure, copy, colors, and animation logic as authoritative. Port it; don't reinvent it.

```html
<!-- REFERENCE: aria-landing.html — paste the full contents of the landing page file here -->
```

> Note: the full HTML file is provided alongside this doc as `aria-landing.html`. Read it directly from there — it is the canonical reference.