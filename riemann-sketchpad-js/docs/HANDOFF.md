# riemann-sketchpad-js — Handoff Document

## Current State

- **Stage:** implemented, not yet released. Everything in `docs/SPEC.md` is built; the release step is pending.
- **Build:** `npm test` (Vitest with happy-dom) and `npm run build` (typecheck, `.d.ts`, `dist/riemann-sketchpad.min.js` as a classic script with global `RiemannSketchpad`, and an ESM build) pass. Runtime dependencies: none.
- **Source:** `parse.ts` (validation), `geometry.ts` (object computation, ported from the app), `camera.ts` (view matrix, projection, unprojection, angle clamping), `curves.ts` (silhouette splitting and elliptical arcs as SVG pieces), `drag.ts` (drag rules) are DOM-free. `scene.ts` builds the SVG and redraws it for a camera, `view.ts` owns sizing, sliders, resize tracking and pointer dragging, `element.ts` defines `<riemann-diagram>` lazily, `index.ts` exports `render()`.
- **Tests:** unit tests per module, DOM tests for the SVG, dragging, sliders and the element, and `test/parity.test.ts`, which compares every `fixtures/*.json` with its Kotlin-written golden in `fixtures/golden/`.
- **Demo:** `../docs/riemann-sketchpad-js/index.html` (static and interactive diagram, `demo.json`, and a built copy of the minified file). Refresh the copy with `npm run update-demo`. Linked from `../docs/index.html`.
- **CI:** `.github/workflows/js.yml` runs `npm ci`, `npm test`, `npm run build`. `ci.yml` skips JS-only changes but runs for `riemann-sketchpad-js/fixtures/**`, which the Kotlin golden test reads.

## Next Steps

1. Release 1.0.0: run `npm run update-demo` and commit the refreshed copy, tag `js-v1.0.0`, attach `dist/riemann-sketchpad.min.js` to the GitHub Release, `npm publish` by hand, then remove the "not yet released" note from `README.md`.

## Design Notes

- **Redraw, not update in place.** Rotating the camera changes every curve, so `scene.ts` rebuilds the drawing group on each change. Only the invisible grab circles persist, so a drag in progress keeps its pointer capture.
- **No clip path.** Every curve lies inside the disk by construction, so the app's clip is omitted; points on the silhouette are therefore whole dots, and labels may sit in the margin.
- **Free-point clamp stays a hair in front.** A point dragged past the edge is placed at radius 1 - 1e-12, so rounding cannot put it on the back hemisphere, where it would vanish and lose its grab target.
- **The file's `viewport` is the starting view** (`SUPPORTED_MAJOR` is 2); `azimuth`/`elevation` attributes or options override it per value, and `reset()` returns to that start. Removing an attribute returns its angle to the file's value.
- **A changed `azimuth` or `elevation` attribute moves only that angle** and keeps dragged points; other attributes re-render from the saved positions, as in the Euclid library.
- **Segments are split at the silhouette** (the app is not); the split is found in 3D, so each piece is wholly front or back.
- **MIT, not GPL.** The app is GPL v3; the library shares no code with it and is MIT so that sites can embed it freely.

## Known Issues / Gaps

- Verified in Chrome with a mouse only. Firefox, Safari, touch and pen are untested.
- Label text metrics vary by platform font.
- `render()` throws a `DiagramError` on an invalid diagram (the spec defines the inline message only for the element).
- Keyboard dragging of points is out of scope for v1.
