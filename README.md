# Template 06 · Clinic

A VidaKai Studio template: a motion-led one-page site for clinics, hospitals and service businesses.
The demo content is a fictional practice, **VidaKai Clinic**.

## Stack

- **Next.js 16** (App Router, TypeScript), statically prerendered
- **Tailwind CSS 4** for utilities, CSS Modules for components
- **GSAP + ScrollTrigger** for animation, **Lenis** for smooth scroll
- **WebGL2** (no 3D library) for the hero water field

## Run

```bash
npm install
npm run dev
```

```bash
npm run build && npm start
```

## Pages

| Route | What it is |
| --- | --- |
| `/` | The one-page overview: hero, stats, services, costs, your visit, reviews, FAQ, booking |
| `/services/<key>` | One page per department, built from `site.services` (keys are the URL slugs) |

The header, footer and preloader live in `src/app/layout.tsx`, so every page shares them.

## Make it a client's site

| What | Where |
| --- | --- |
| All copy, hours, contact, booking link, time zone, media slots | `src/content/site.ts` |
| Colours, easing, durations | `:root` in `src/app/globals.css` |
| Fonts | `src/app/layout.tsx` |
| The hero symbol (dithered and refracted) | `drawMark()` in `src/components/hero/mark.ts` |
| The small header and footer symbol | `src/components/site/LogoMark.tsx` |

Media slots take one of three shapes:

```ts
{ type: "scene", hue: 178 }                                  // built-in animated gradient
{ type: "image", src: "/img/consult.jpg", alt: "…" }
{ type: "video", src: "/video/consult.mp4", poster: "…", label: "…" }
```

Videos play muted, loop, and only while on screen. For the process slides, use short (6–12s) clips at 1920 wide, under 4 MB each.

## Sections

### Preloader
A ring of dots fills with a 000–100 counter, then opens like a ripple into the hero.
- Shown once per browser session and capped at 1.6s.
- Skipped for reduced motion.

### Hero
`src/components/hero/`
- **Water surface (`RippleField`):** a wave simulation on the GPU. Pointer movement leaves ripples, clicks splash, and the symbol sends a slow pulse on its own.
- **Symbol:** drawn as an ordered pixel dither, refracted through the water.
- **Text:** stays plain HTML, so it remains crisp and accessible.
- **Media card:** leans toward the cursor on desktop and drifts with scroll on touch.
- **Wordmark:** letters rise in after the preloader.

### Stats
`src/components/stats/`

Four proof numbers whose digits roll like an odometer when the section arrives.
- Values are plain strings in `site.stats` (`"14,000+"`, `"9 in 10"`, `"4.9"`). Only the digits roll; commas, words and symbols stay still.
- The HTML already shows the final values, so search engines, no-JS visitors and reduced-motion users never see zeros.

### Services
`src/components/services/`

**Desktop with a mouse:**
- Hovering a department makes it bold, dims the others, and slides in a pill with its services scrolling inside.
- A preview panel glides to sit level with the hovered row and cross-fades through a blur.

**Every device:**
- Each row is a button that opens an accordion: summary, full list and a booking link.
- On phones the opened row also shows its image inline.

Departments, their lists and their media live in `site.services` in `src/content/site.ts`.

### Cost estimator
`src/components/estimator/`

A price guide before booking:
- **Choices:** visit type, number of visits (slider), optional tests, and self-pay or insured.
- **Result:** an itemised estimate slip with a total that counts to each new value. When insured, it shows roughly what the patient pays.
- **Book this visit:** goes to `site.booking.href` with the choice attached (`?service=physio&tests=xray,blood`), so a booking system can prefill it.
- **Controls:** all are native form controls, so they work with the keyboard and screen readers.

Prices, currency and the insurance share live in `site.estimator`. Every price is a `[low, high]` range; use the same number twice for a fixed price. Remove `<Estimator />` from `page.tsx` for clinics that don't publish prices.

### Process
`src/components/process/`

**Desktop (≥ 900px wide):**
- The section pins and the title shrinks into the corner.
- Each step's media slides in sideways while its copy rolls in letter by letter.
- When scrolling stops between steps, the page settles on the nearest one.

**Phones and reduced motion:** sticky full-screen slides. Each one shrinks and blurs as the next covers it.

Scroll lengths, in screen heights, are in `timing` at the top of `Process.tsx`:

| Phase | Length |
| --- | --- |
| lead | 0.3 |
| morph | 0.8 |
| hold | 0.45 |
| each step | 1.1 |
| tail | 0.25 |

### Testimonials
`src/components/testimonials/`

A looping quote carousel:
- **Look:** the centre card is sharp; neighbours shrink, blur and fade. A large soft version of the symbol turns slowly behind it as you scroll.
- **Controls:** previous/next buttons, arrow keys, drag or swipe (a quick flick moves one card), or click a side card.
- **Screen readers:** only the centre card is exposed, and the counter is announced.

Quotes live in `site.testimonials`. The demo quotes are placeholders, so use real, permissioned reviews for each client.

### FAQ
`src/components/faq/`

Practical patient questions in frosted-glass cards over soft colour.
- One answer opens at a time.
- On desktop the heading, help line and phone number stay in view while the list scrolls.
- The section also outputs FAQPage structured data, so search engines can show the answers directly.
- Questions live in `site.faq`.

### Closing CTA
`src/components/cta/`

A full-bleed booking scene at the end of the page.
- **On arrival:** the rounded panel opens out to the full screen.
- **While scrolling:** the background drifts slower than the page.
- **On leaving:** the bottom edge curves away as the footer arrives.
- **Headline:** the clinic symbol stands in for a letter. Write `{mark}` in `site.cta.heading`, e.g. `"Ready when y{mark}u are"`. Screen readers hear the plain word.
- **Content:** three next steps, a "Book online" button that leans toward the cursor, and a call link.

Every booking button points at `site.booking.href`, so set it to the client's booking system.

### Footer
Address, hours, contact, menu, and the clinic's live local time (`site.timezone`).

### Mobile menu
`src/components/site/MobileMenu.tsx`

On screens under 768px, the header shows a Menu button.
- **Opening:** the full-screen panel ripples open from the button.
- **Contents:** the main links rise in large type, followed by the departments, contact details, hours, local time and a booking button.
- **Behaviour:**
  - Escape closes it, and the Tab key stays inside it while open.
  - The page behind can't scroll.
  - Closing returns focus to the button.
  - It closes itself if the window widens.
- **Links:** they go through the page transitions like any other link.

### Page transitions
`src/components/transition/PageTransitions.tsx`

Every ordinary `<a>` in the app gets a water-ripple transition. There is no special link component.
1. The screen floods from the click point, with rings and the clinic symbol over the destination's name.
2. The route changes underneath.
3. A hole opens from the centre to reveal the new page, and its entrance plays as it uncovers.

Rules:
- **Same-page links** (`#contact`, `/#services` while on home) glide to the visible target instead.
- **Left to the browser:** new tabs, downloads, other sites and modified clicks.
- **Destination label:** comes from `data-transition-label` if set, otherwise the link text.
- **Prefetching:** pages are fetched when a link is hovered.
- **Pages that animate in** should start with `pageEnter()` from `src/lib/transition.ts`.
- **Hidden pages:** Next keeps recently visited pages mounted but hidden, so look up in-page targets with `findVisible()`, not `document.querySelector()`.
- **Why no `next/link`:** internal links are plain `<a>` on purpose, because `next/link` would take the click before the transition can. The ESLint rule that asks for it is turned off, with a note.

## Performance notes

Measured while building. Keep these when adding sections:
- **Blur and blend on big, moving things:** avoid `filter: blur()` and `mix-blend-mode` on large or moving elements. The original gradient scenes used both and tripled frame times in the process section.
- **Oversized animated layers:** don't give large slides their own oversized, animated layer. Paint gradients into the element instead.
- **`ScrollTrigger.refresh()`:** call it once after a layout change finishes (`transitionend`), never on every frame of it.
- **WebGL hero:** it pauses when off screen or when the tab is hidden.

## Motion values

Shared values live in `src/lib/gsap.ts` (`motion`). Keep new sections on these so everything moves the same way.

| Effect | Value |
| --- | --- |
| Letter roll in | yPercent 135 → 0, 0.8s, stagger 0.008, power3.out |
| Letter roll out | 0.38s, stagger 0.004, power2.in |
| Copy in | blur 12px → 0, rise 24px, 0.9s, tags stagger 0.05 |
| Step snap | 0.45–1.1s, cubic ease-out |

## Accessibility and performance

- `prefers-reduced-motion`:
  - turns off smooth scroll, the preloader and the ripple simulation
  - draws the symbol as one still frame
  - stacks the process slides
- Animated text keeps a screen-reader copy, and inactive process steps are hidden from assistive tech.
- The WebGL loop pauses when the hero is off screen or the tab is hidden. Device pixel ratio is capped at 1.5 on desktop.
- Without WebGL2 float targets, the symbol falls back to a Canvas2D dither.

## Next sections to build

Lightbox for the hero video card.
