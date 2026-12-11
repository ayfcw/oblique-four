# OBLIQUE / 四重观看

**Four complete websites, one shared spine.**
A self-contained, static design collection built with hand-written HTML, CSS and vanilla JavaScript — no frameworks, no build step, no external requests at runtime.

---

## Open it

From this folder:

```bash
python -m http.server 4173
```

Then open **http://127.0.0.1:4173/**.

You can also open `index.html` directly in a browser; a local server is recommended for consistent font and image loading.

---

## The index

| Study | World | Folder | Typography | Palette |
|---|---|---|---|---|
| 00 | **OBLIQUE** — the collection index | [`index.html`](index.html) | Instrument Serif / Instrument Sans | bone, ink, four chapter accents |
| 01 | **FORMA** — architecture & adaptive reuse | [`forma/index.html`](forma/index.html) | Bodoni Moda / Familjen Grotesk / Noto Serif SC | warm paper, graphite, rust |
| 02 | **PULSE** — independent music festival | [`pulse/index.html`](pulse/index.html) | Anybody / Karla / Azeret Mono | near-black, acid lime, electric blue |
| 03 | **HUSH** — tea atelier & slow living | [`hush/index.html`](hush/index.html) | Gloock / Karla / Noto Serif SC | oat, moss, clay, pollen |
| 04 | **AXIS** — spatial design software | [`axis/index.html`](axis/index.html) | Instrument Sans / Azeret Mono | porcelain, ink, cobalt, signal orange |

Each chapter is a complete site: its own hero, narrative, content, interactive section and next-study handoff. The four share the OBLIQUE masthead, the full-screen index, a custom pointer and a four-panel page transition — different worlds, one grammar.

---

## What is inside

### 00 — OBLIQUE, the index
- A pointer-reactive four-quadrant **aperture lens** (architecture, sound, tea, software).
- Kinetic serif masthead, rotating circular type, chapter index with full-row hover states.
- Four large chapter panels with image stand-ins and a CSS-drawn AXIS plate.
- Manifesto and colophon, four embedded links.

### 01 — FORMA
- Oversized Bodoni display, print-like paper grain, architectural grid and warm photography.
- A draggable, snap-scrolling **works index** with custom eased controls and progress readout.
- A sticky **four-step method blueprint**: hand-authored SVG plan layers respond as you read; the plan is a drawing, not a background image.
- Studio section with two live city clocks, contact actions and an end-of-study portal to PULSE.

**Interactions:** drag the work rail, use the arrow buttons or arrow keys, scroll the blueprint, open and close the shared index.  
**Motion:** damped drag, eased gallery controls, progressive SVG drawing, irregular entrance rhythms.

### 02 — PULSE
- Acid-on-black festival identity, full-bleed duotone crowd photography, giant variable-width PULSE wordmark.
- An interactive **PULSE FM receiver**: frequency readout, live canvas waveform, station names, scan animation and accessible range control.
- Accessible tabbed three-night programme with row-level hover and a full-bleed field-recording section.
- Ticket allocation rows and a working **.ics calendar download** (generated in the browser).
- Pointer-reactive hero, signal ticker, circular stamp, custom cursor labels.

**Interactions:** tune the receiver, scan stations, change programme nights with mouse or keyboard, download the calendar file, open the index.  
**Motion:** letter-by-letter transmission, a slowly rotating stamp, live waveform, scan easing, night ticker.

### 03 — HUSH
- Enormous Gloock masthead, arch-cropped still life, blurred botanical colour fields and a paper/grain atmosphere.
- A **mood index**: Calm / Clear / Warm updates the copy, reading recommendation and a live watercolour bloom canvas with damped colour transitions.
- Three CSS-built product tins (no borrowed packaging), with hover steam and label details.
- A **three-minute steep timer** with a conic progress ring, pause/resume, live status and brewing steam.
- Terracotta tea-room section with practical details and a field note.

**Interactions:** choose a mood, switch the canvas weather, hover the tins, start/pause/reset the steep, reserve a tin or table by email.  
**Motion:** organic blob morphs, staggered letter entrances, watercolour interpolation, steam, draw-on botanical linework.

### 04 — AXIS
- A precise product world: ruled grid, cobalt UI, tiny technical labels, and a live app window used as the hero image.
- Two interactive 2D-canvas isometric models: **Mass / Plan / Light**, orbit by drag or arrow keys, animated mode transitions.
- Clickable spatial prompts: open the atrium, test the 4pm sun, cut 18% mass, reset.
- Capability bento with bespoke SVG diagrams and an import → model → decide → share workflow.
- Cobalt early-access section with a validated, local-only waitlist form.

**Interactions:** orbit models with mouse, touch (horizontal) or keyboard; switch modes; run prompts; submit the form.  
**Motion:** spring-damped camera, mode-crossfade/sweep, canvas daylight study, animated constraint pulses, bespoke cursor labels.

---

## Shared spine

- **Index overlay** — reachable from every page through the header or the floating index control; focus-trapped, keyboard accessible, closes with `Esc`, supports `i` as a shortcut.
- **Page transition** — a two-phase four-colour handoff: the panels fall over the outgoing study, then lift away from the incoming page. The arrival layer is CSS-only so the transition still reads even if a click handler is missed.
- **Pointer** — a neutral ring/dot cursor with contextual labels. Disabled on touch and when reduced motion is requested.
- **Motion system** — fixed easing tokens, intersection reveals and hand-tuned stagger. Images have a wiped scale reveal; titles rise in their own rhythm.
- **Reduced motion** — CSS and JavaScript both respect `prefers-reduced-motion`.
- **Local everything** — all fonts, photography and scripts are in `assets/`; runtime has no CDN dependency.

---

## Files

```text
oblique-four/
├── index.html                 # 00 / the OBLIQUE collection index
├── forma/
│   ├── index.html             # 01
│   ├── style.css
│   └── main.js
├── pulse/
│   ├── index.html             # 02
│   ├── style.css
│   └── main.js
├── hush/
│   ├── index.html             # 03
│   ├── style.css
│   └── main.js
├── axis/
│   ├── index.html             # 04
│   ├── style.css
│   └── main.js
├── assets/
│   ├── fonts/                 # local WOFF2, incl. subset Noto CJK
│   ├── img/                   # local curated photography
│   ├── shared.css             # masthead, menu, cursor, transitions, footer
│   ├── shared.js              # index, pointer, reveals, page transitions
│   ├── home.css / home.js     # hub-specific aperture and layout
│   └── ...
└── preview/
    ├── overview.jpg
    ├── hub.png
    ├── forma.png
    ├── pulse.png
    ├── hush.png
    └── axis.png
```

---

## Accessibility & quality

- Semantic landmarks, a skip link, one `h1` per page, labelled controls, visible focus states, `aria-live` feedback for the tuner/timer/form, and reduced-motion support across CSS and JavaScript.
- **Lighthouse snapshot** results (desktop, 1440×900): **Accessibility 100, Best Practices 100, SEO 100** on all five pages. Mobile AXIS audit also returned 100 across those categories.
- Responsive at 1440, 1024, 768 and 390 px; touch-friendly controls; no page-level horizontal overflow in the tested views (marquees are intentionally clipped).
- All Chinese display fonts are subset locally; no runtime network required.

> Lighthouse performance was not part of the snapshot audit. The pages are static, all assets are local and most photography is lazy-loaded.

---

## Notes & credits

This is a **concept collection**. FORMA, PULSE, HUSH and AXIS are fictional practices; the festival dates, prices, addresses and programme are invented. No real sales, bookings or waitlist submissions take place. The AXIS form and HUSH timer operate entirely in the browser; the ticket and reservation links open a local mail client.

- **Photography:** Unsplash contributors, used as visual stand-ins (Unsplash License). Credits are repeated in each site footer. Replace these with the client's own photography before any real publication.
- **Latin type:** Instrument Sans, Instrument Serif, Bodoni Moda, Familjen Grotesk, Anybody, Gloock, Karla, Azeret Mono — Google Fonts, SIL Open Font License.
- **Chinese type:** Noto Sans SC / Noto Serif SC subset to the characters used here — SIL Open Font License.
- **Design & code:** OBLIQUE studio concept, 2026. No frameworks; vanilla HTML, CSS and JavaScript.
