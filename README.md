# Serial Dilution Practice

An interactive web app for microbiology students to practice calculating original concentrations (CFU/mL) from serial dilution plate counts. Built for classroom use in a Preliminary Microbiology course.

## What it does

Each problem presents four test tubes — Tube 1 holds the original sample, Tubes 2–4 are stepwise dilutions — along with three petri dishes, one plated from each dilution. As in a real lab, plates outside the countable range (30–300 colonies) are marked TNTC (too numerous to count) or TFTC (too few to count). Students work backward from the countable plate through the dilution series to find the concentration in the original tube.

The dilution factors aren't given. Students determine them from the labeled transfer and diluent volumes shown between tubes. For example, transferring 100 µL into 900 µL of diluent is a 1/10 dilution — students need to recognize that themselves.

Students get three attempts per problem (configurable). A wrong answer gets a hint when it matches a common mistake, such as leaving out the plated volume. Repeating a wrong answer doesn't use an attempt. After a correct answer or three wrong attempts, the app reveals a worked solution showing each stepwise dilution, the cumulative total at each tube, identification of the countable plate, and the final calculation.

## Quick start

```
# From the repo root, serve over http (modules need it):
python3 -m http.server 8000
# Then open http://localhost:8000
```

See **Tests and deployment** below for publishing to GitHub Pages.

## Configuring the app (instructors)

Open `config.js` in the repo root. Every classroom-relevant knob lives there:

| Key | What it does |
|---|---|
| `appTitle` | Page title and header. Defaults to "Serial Dilution Practice". |
| `courseName` / `instructorName` | Optional banner under the subtitle. |
| `attemptsAllowed` | Attempts per problem before the solution reveals. Default 3. |
| `toleranceFraction` | ± acceptance band around the true answer. Default 0.02 (±2%). |
| `countableRange` | The "countable plate" range. Default `[30, 300]`. |
| `showExactCounts` | `false` (default) marks uncountable plates TNTC/TFTC. `true` shows every count, so students must pick out the countable plate from the numbers. |
| `cleanLogProbability` | Fraction of problems where every step is 1/10 or 1/100. Default 0.75. |
| `factorPool` | Dilution factors (as labels like `"1/5"`) + weights used in mixed problems. |
| `volumePool` | Plated volumes (mL) + weights. |
| `unitPool` | µL vs mL weighting for the per-problem unit. |
| `stepVolumes` | Realistic [transfer, diluent] pairs for each factor and unit. List only what you want to change. |
| `defaultTheme` | First-load theme key. See **Themes** below. |
| `defaultColorMode` | `"light"`, `"dark"`, or `"system"` (follows OS). |
| `showCalculatorOnDesktop` | Whether the calculator auto-opens on desktop. |

Edit, save, reload — no build step. Any setting you leave out uses its default. A value the app can't use (a volume pair that doesn't make its dilution, for example) is replaced by a working one, with a warning in the browser console.

## Themes

Four themes ship out of the box, all built on the Chattanooga State palette (navy `#10305F`, royal blue `#0B57BE`, orange `#FE5000`). Light and Dark meet WCAG 2.1 AA contrast; the two High Contrast themes meet AAA.

| Key | Picker label | Mode | Notes |
|---|---|---|---|
| `light` | Light | light | Chattanooga State light theme, shared with MicroGrade. Default. |
| `hc-light` | High Contrast | light | White background, black text, navy accents. AAA. |
| `dark` | Dark | dark | Chattanooga State dark theme: deep navy paper, light text, lightened blue/orange accents. |
| `hc-dark` | Dark High Contrast | dark | Black background, white text, light blue/orange accents. AAA. |

Two controls live in the page toolbar:

- **Theme** — a native `<select>` listing System and the four themes.
- **Light/Dark toggle** — flips to the paired theme and keeps the contrast level (light ↔ dark, hc-light ↔ hc-dark).

Choices persist via `localStorage`. **System**, the default, follows the OS `prefers-color-scheme` setting, including mid-session changes. Students can return to it at any time. Saved choices from the older six-theme version (`light-default`, `clean-slate`, `lab-slate`, `midnight`) map to `light` or `dark`.

## Features

- **Scientific notation toggle** — converts powers-of-ten dilutions to `10⁻ⁿ` form. Choice is saved across refreshes.
- **Show equation** — reveals the formula `CFU/mL = (colonies × reciprocal of total dilution) / volume plated`. Hidden by default and not persisted.
- **Built-in calculator** — simple 4-function calculator (with division symbol, sign flip, backspace, and decimal). Accepts typing while it has focus: Enter for equals, Esc to clear. Floats in the right margin on desktop; in-flow on mobile.
- **Worked solution** — after the problem ends, students see a step-by-step walkthrough: deriving each stepwise factor from the volumes, building cumulative totals tube-by-tube, identifying the countable plate, and plugging into the formula.

## Accessibility

Designed to meet federal accessibility guidelines for higher education (WCAG 2.1 AA / Section 508):

- Skip link at the top of the page for keyboard users.
- Semantic landmarks (`<header>`, `<main>`, `<section>` with `aria-labelledby`).
- ARIA labels on tubes, plates, and arrow cells describing transfer volumes and plates.
- `aria-live` regions announce feedback (including attempts left) and theme changes.
- Keyboard focus moves to the worked solution when a problem ends, to the new problem after "Try another", and back to the toggle button when the calculator closes.
- Multiplication signs and fractions in the worked solution are readable by screen readers.
- High-contrast orange focus rings (3px outline, 2px offset) on every interactive element, with theme-specific focus colors that maintain ≥3:1 contrast against every theme background.
- Minimum 44×44px touch targets on all buttons, toggles, menus, and calculator keys (WCAG 2.5.5).
- All body text meets ≥4.5:1 contrast on every theme. `hc-light` and `hc-dark` exceed 7:1 (WCAG AAA).
- Text inputs, toggle tracks, and attempt dots have ≥3:1 boundaries (WCAG 1.4.11). Focus rings in the navy header band use a separate `--header-focus` color so they also reach 3:1.
- `prefers-reduced-motion` support — animations disabled when the OS setting is on.
- Color is never the sole signal (countable plates aren't highlighted by color).
- The theme controls use native `<select>` and `<button>` elements, fully keyboard-operable, with associated labels. The light/dark button's accessible name ("Switch to dark mode") contains its visible text (WCAG 2.5.3).

## Architecture

```
serialdilution/
├── index.html         # slim shell — landmarks, controls, module loads
├── config.js          # instructor config (edit this)
├── README.md
├── LICENSE
├── package.json       # test tools only — the site itself has no dependencies
├── .github/workflows/ci.yml   tests + Pages deployment
├── fonts/             # self-hosted woff2 files and their licenses
├── scripts/stage.mjs  # copies the published files into _site/
├── tests/             # unit/ (node --test) and e2e/ (Playwright + axe)
├── styles/
│   ├── fonts.css          @font-face rules
│   ├── tokens.css         non-color design tokens
│   ├── themes.css         4 themes — color tokens only
│   ├── base.css           resets, body, skip link, focus, reduced motion
│   ├── header.css         site header + toolbar + theme controls
│   ├── layout.css         main grid + .card + problem statement
│   ├── tubes.css          dilution tubes row
│   ├── plates.css         petri plates row
│   ├── answer.css         answer input, attempts dots, feedback
│   ├── buttons.css        .btn variants — 44px touch targets
│   ├── solution.css       worked solution, dilution table, derivation list, equation reveal
│   ├── calculator.css     floating calculator
│   └── responsive.css     mobile overrides
└── js/                # ES modules, no build step
    ├── main.js            entry — DOM wiring + init
    ├── config.js          defaults; checks and merges the user config
    ├── state.js           shared mutable state
    ├── storage.js         localStorage wrappers
    ├── utils.js           random pickers, gcd, seeded RNG
    ├── format.js          number formatting, parsing, sci notation
    ├── problem.js         problem generation (uses config pools)
    ├── svg.js             tube/arrow/plate SVG generators — themed via CSS vars
    ├── render.js          DOM render for tubes, plates, attempts, feedback
    ├── equation.js        equation reveal panel
    ├── calculator.js      calculator widget: rendering, clicks, keyboard
    ├── calc-engine.js     calculator arithmetic, no DOM
    ├── solution.js        worked solution renderer
    ├── answer.js          answer checking + end-of-problem UI
    ├── diagnose.js        hints for common mistakes
    ├── lifecycle.js       new-problem reset
    └── theme.js           theme registry, light/dark toggle, persistence
```

- **No build step** — ES modules and `<link>`/`<script type="module">` only.
- **No external requests** — vanilla JS, with fonts served from the repo.

Because ES modules require http(s), the app does not work when opened via `file://`. Run a local server (`python3 -m http.server`) during development, or deploy to Pages.

## Tests and deployment

```
npm ci
npx playwright install chromium   # first time only
npm test                          # or: npm run test:unit / npm run test:e2e
```

Unit tests cover the config checks, problem generation, number parsing, hints and calculator. Browser tests cover the practice flow, label layout from 320 to 1280px, and axe accessibility checks in all four themes.

`.github/workflows/ci.yml` runs them on every pull request and every push to `main`. To have `main` published only after they pass, set **Settings → Pages → Source** to **GitHub Actions**. Until then, GitHub publishes `main` directly and the workflow skips its deploy step.

## Tech notes

- Tube and petri dish illustrations are SVG generated at runtime. All colors flow through CSS custom properties so themes re-skin the SVGs without touching JS.
- Petri dish colony layouts are seeded by `(plate index, count)` so the same problem renders identically on re-render but different problems get visually distinct dishes.
- Layout uses a 7-column equal-width CSS grid (`repeat(7, minmax(0, 1fr))`) for tubes + arrow cells, ensuring the arrows sit at the exact midpoint between tubes regardless of label content.
- The arrow inside each arrow cell is positioned via an aspect-ratio aligner that mirrors the tube SVG dimensions, locking the arrow to the tube body's vertical center.
- Mobile (≤720px) drops the calculator into normal document flow.
- The tube and plate rows use container queries: when the row itself is narrow (on a phone, or beside an open calculator) the diluent label switches from a pill to compact stacked text.
- The theme system uses `[data-theme="..."]` on `<html>` for the named theme plus `[data-color-mode="light|dark"]` for the resolved mode (the latter drives `color-scheme` so browser-native widgets match).

## Fonts

- **Cormorant Garamond** — display (page title and section headings)
- **Inter Tight** — body text and UI
- **JetBrains Mono** — labels, values, and the calculator

All three are self-hosted from `fonts/` under the SIL Open Font License.
