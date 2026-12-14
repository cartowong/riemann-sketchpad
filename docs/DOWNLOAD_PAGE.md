# Download page and site navigation — plan

This plans two things for the product website (`docs/`, served by GitHub Pages at `https://cartowong.github.io/riemann-sketchpad/`): a Download page, and the navigation that ties it to the Home page and the Getting Started page ([GETTING_STARTED.md](GETTING_STARTED.md)). It follows what Euclid Sketchpad shipped on 2026-12-06 (`EuclidSketchpad/docs/download/index.html`, `site.css`, `site.js`, `fonts/`), adapted to this app.

**Status** (2026-12-13): **built**. `docs/download/index.html`, shared `site.css`, `site.js` and `fonts/`, and the Home page moved onto them. "Built for Apple silicon" still needs confirming on the next release's `.dmg`.

## Standing rule: nothing version-specific

The Download page carries **no version number, release date, file name or file size**, so a release never needs a site edit. Every download button links to `https://github.com/cartowong/riemann-sketchpad/releases/latest`; the page names only the file *type* (`.dmg`, `.msi`). Keep it that way when editing.

One risk to check before publishing: GitHub's `releases/latest` is the most recent release not marked pre-release. This repository will also publish riemann-sketchpad-js releases (tags `js-v…`, per `riemann-sketchpad-js/README.md`). If one of those is published as an ordinary release after an app release, `releases/latest` will open a page with no installers. When the first `js-v…` release is made, untick "Set as the latest release" (or pass `make_latest: false` / `--latest=false`). The same applies to Euclid and Poincare.

## Page text

File: `docs/download/index.html`. Title: "Download — Riemann Sketchpad". Meta description: "Download Riemann Sketchpad for macOS or Windows."

# Download

Free for macOS and Windows

**macOS** — `.dmg` installer
Open it and drag Riemann Sketchpad to the Applications folder. Built for Apple silicon. The first launch needs [four extra steps](#first-launch).
Button: **Download for macOS** → `https://github.com/cartowong/riemann-sketchpad/releases/latest`

**Windows** — `.msi` installer
Run it to install. The installer lets you choose the folder and can add a Start menu entry.
Button: **Download for Windows** → `https://github.com/cartowong/riemann-sketchpad/releases/latest`

**Linux** — No installer yet.
Button: **Build from source** → `https://github.com/cartowong/riemann-sketchpad#building-from-source`

Each row carries "This computer", shown only on the row that matches the reader's platform (Euclid's `site.js` part 2 does this, and turns that row's button solid). All three rows stay visible.

## First launch on macOS {#first-launch}

The app is not code-signed, so macOS blocks it the first time.

1. Double-click the app to trigger the warning, then dismiss it.
2. Go to **System Settings → Privacy & Security**.
3. Scroll down to the message about Riemann Sketchpad being blocked.
4. Click **Open Anyway** and enter your password.

## Versions

The buttons above open the latest release on GitHub. Pick the **.dmg** file for macOS or the **.msi** file for Windows.

Links: [Full changelog](https://github.com/cartowong/riemann-sketchpad/blob/main/docs/CHANGELOG.md) · [All releases](https://github.com/cartowong/riemann-sketchpad/releases)

## Free and open source

- Licensed under GPL v3.0.
- The app makes no network requests and collects nothing (see the [Privacy Policy](../privacy/index.html)).

## After downloading

Draw a triangle on the sphere, and find its angles add up to more than 180°, in about ten minutes.
Button: **Getting started** → `../getting-started/index.html`

Also available: [Euclid Sketchpad](https://cartowong.github.io/euclid-sketchpad/) and [Poincaré Sketchpad](https://cartowong.github.io/poincare-sketchpad/).

### Where each statement comes from

| Statement | Source |
|---|---|
| macOS `.dmg`, Windows `.msi`, no Linux installer | `.github/workflows/release.yml` (matrix `macos-latest`, `windows-latest`); README "Linux" |
| Built for Apple silicon | `macos-latest` runners are Apple silicon. Confirm on the next release's `.dmg` before publishing the page |
| Four first-launch steps | README "macOS" note, word for word |
| Installer choices on Windows | README "Windows" |
| No network requests, collects nothing | `docs/privacy/index.html` |
| `#building-from-source` anchor | README heading "Building from Source" |

## Site structure and navigation

### Pages after the change

| Page | Path | Style |
|---|---|---|
| Home | `docs/index.html` | **New** (`site.css`, `site.js`), shared navigation |
| Getting Started | `docs/getting-started/index.html` | **New**, shared navigation |
| Download | `docs/download/index.html` | **New**, shared navigation |
| Privacy Policy | `docs/privacy/index.html` | Old `style.css`, no navigation (unchanged) |
| riemann-sketchpad-js demo | `docs/riemann-sketchpad-js/index.html` | Old, no navigation (unchanged; it is the library's page) |

There is **no support page** on this site, unlike Euclid's `docs/support/`. Support stays where it is today: the footer's **Support** link and the Getting Started page's "Where next" both point to `https://github.com/cartowong/riemann-sketchpad/issues`. Adding a support page is out of scope; if one is added later, change those two links.

### Navigation

The same header on the three new pages, as in Euclid: the app icon and "Riemann Sketchpad" as a home link on the left, then **Home**, **Getting Started**, **Download**, with `aria-current="page"` on the current one. Footer: **Privacy Policy**, **Support** (GitHub issues), **GitHub**, and "© 2026 Carto Wong".

### Files to reuse from Euclid

Copy from `EuclidSketchpad/docs/`:

- `site.css` — change the three `euclid-diagram` selectors (`.plate-body euclid-diagram`, its media-query twin, `.part.live euclid-diagram`) to `riemann-diagram`. Keep the colour palette unless the design session picks a different accent per app.
- `site.js` — usable as is: reset buttons (`data-reset` calls the element's `reset()`, which `<riemann-diagram>` has), platform highlighting on the Download page, and the pinned stage on Getting Started. Update the comment that says "euclid-diagram".
- `fonts/jost-latin.woff2` and `fonts/README.md` — headings in Jost, self-hosted, so the site still loads nothing from third parties.

### Home page changes

- Move `docs/index.html` from `style.css` to `site.css` with the shared navigation, keeping its content: the interactive "Fig. 1" plate with its key, the app screenshot, the feature list and the "Also available" line. The plate's reset button can switch to `data-reset="disk"` and drop the inline script.
- Replace the old single "Download" link (to `/releases`) with a link to the new Download page, as Euclid did.
- The feature line "Export — save diagrams as PNG, SVG, or PDF" was corrected on 2026-12-06 (it used to omit PDF); keep it.
- `style.css` stays for the privacy page and the demo page.

### After building

- Add `docs/download/` and `docs/getting-started/` to the HANDOFF "Current State" as Euclid did, and note that the Download page must stay version-free.
- Update the README only if it should link to the new pages; its own download instructions can stay as they are.
