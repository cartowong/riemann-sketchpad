# riemann-sketchpad-js — Specification

**Status: design in progress, nothing implemented.** Sections 1–8 record the decisions agreed so far. Section 9 lists what is still open. Do not start implementing until section 9 is empty.

The design for a JavaScript library that renders Riemann Sketchpad diagram files on web pages. Paths starting with `src/` or `docs/` refer to the main project at the repository root; other paths are relative to `riemann-sketchpad-js/`.

The library is modelled on `euclid-sketchpad-js`, the equivalent library in the sister project Euclid Sketchpad. Where this document says "as in the Euclid library", that library's `docs/SPEC.md` is the reference.

## 1. Scope

**In scope (v1)**

- Read a diagram JSON file saved by the app and draw it as inline SVG, as an orthographic view of the sphere.
- Static mode, and an interactive mode where free and semi-free points can be dragged and the view can be rotated with Azimuth and Elevation sliders.
- A `<riemann-diagram>` custom element and a small imperative JS API.

**Out of scope (v1)**

- Editing, creating objects, selection, hover highlights, undo.
- Rotating the view by dragging the sphere (the app's Space+Drag). The sliders are the only way to rotate.
- Pan and zoom.
- A reader-facing toggle for the back face or the grid.
- An option to hide the sliders in interactive mode.

## 2. Project

Everything that is not specific to the sphere is copied from the Euclid library.

| Decision | Value |
|---|---|
| Location | `riemann-sketchpad-js/` in the main repository |
| Relationship to the app | No shared code and no shared build. Shared data only (§8). |
| Language | TypeScript, zero runtime dependencies |
| Build | esbuild |
| Tests | Vitest |
| Outputs | A minified classic script (global `RiemannSketchpad`), an ESM build, and `.d.ts` types |
| Target | ES2020, current evergreen browsers, no polyfills |
| npm package | `riemann-sketchpad-js` |
| License | MIT |
| Version | Independent of the app, starting at 1.0.0 |
| Release | Tags `js-v<version>`; minified file attached to the GitHub Release; `npm publish` run by hand |
| CI | A separate GitHub Actions job runs tests and build, with path filters so JS-only changes skip the Gradle workflow and app-only changes skip the JS job. Changes to shared fixtures run both. |
| Demo | A page under `docs/` on the GitHub Pages site showing a static and an interactive diagram |

## 3. Public interface

### 3.1 Custom element

```html
<riemann-diagram src="triangle.json" width="400" interactive></riemann-diagram>
```

| Attribute | Type | Meaning |
|---|---|---|
| `src` | URL | Diagram JSON, fetched. |
| `width`, `height` | CSS pixels | Maximum size (§5). |
| `interactive` | boolean | Enables point dragging and shows the sliders. Static is the default. |
| `azimuth` | degrees, −180 to 180 | Initial camera azimuth. Default 0. Applies in static mode too. |
| `elevation` | degrees, −90 to 90 | Initial camera elevation. Default 0. Applies in static mode too. |
| `no-grid` | boolean | Hides the grid. The grid (meridians and parallels) is drawn by default, as in the app. |
| `back-face` | boolean | Draws objects on the back hemisphere at 0.3 opacity. Hidden by default, as in the app. |
| `background` | CSS colour | Background fill. Transparent by default. |
| `alt` | text | Becomes the SVG `<title>`; the SVG has `role="img"`. |

There is no `bounds` attribute (§5).

As in the Euclid library:

- Inline data: a child `<script type="application/json">` is used when `src` is absent.
- The element renders inside a shadow DOM.
- Changing an attribute re-renders.
- On a fetch failure, malformed JSON, failed validation or unknown content, the element shows a small inline message in place of the diagram, fires an `error` event, and logs the details to the console.

### 3.2 Methods and events

| Member | Behaviour |
|---|---|
| `reset()` | Restores the saved point positions and the initial camera. |
| `setView(azimuth, elevation)` | Sets the camera, in degrees. |
| `load` event | Fired when the diagram has rendered. |
| `change` event | Fired while a point is dragged. `detail = { id, x, y, z }`, the point's position on the unit sphere. |
| `view` event | Fired when the camera changes. `detail = { azimuth, elevation }` in degrees. |
| `error` event | `detail = { message }`. |

### 3.3 JS API

```ts
RiemannSketchpad.render(target: Element, diagram: object | string, options?: {
  width?: number; height?: number; interactive?: boolean;
  azimuth?: number; elevation?: number;
  grid?: boolean; backFace?: boolean;
  background?: string; alt?: string;
}): { reset(): void; setView(azimuth: number, elevation: number): void; destroy(): void }
```

`grid` defaults to `true` and `backFace` to `false`.

## 4. File format and validation

Source of truth: `src/main/kotlin/riemannsketchpad/persistence/DiagramSerializer.kt`.

- The file carries `appName: "RiemannSketchpad"`, a `version`, and `"model": "riemann"`.
- Point coordinates are `(x, y, z)` on the unit sphere.
- **The file does not store the camera.** Azimuth and elevation come only from the attributes in §3.1.

Validation follows the Euclid library's rules, against `appName === "RiemannSketchpad"`. The newest format library 1.0.0 understands is 1.1.

| Condition | Result |
|---|---|
| `appName` or `version` missing, or `version` not parseable | Error |
| `appName` is not `RiemannSketchpad` | Error |
| Major version differs from the supported major | Error |
| Same major, minor ≤ supported | Render |
| Same major, minor > supported | Render with a console warning |
| Unknown object `type` or unknown style value | Error, whatever the version |

## 5. Frame and sizing

The frame is always the whole sphere disk plus a small margin, so the diagram is square. It is not fitted to the objects, because the reader can rotate the sphere.

- **Only `width`, or only `height`:** the other dimension equals it.
- **Both:** the disk is centred in the box.
- **Neither:** the diagram fills the width of its container.

`width` and `height` are maximums: the diagram shrinks with a narrower container and stays square.

## 6. Camera and sliders

- The camera is the app's azimuth/elevation orthographic view. Azimuth 0, elevation 0 is the app's Front view.
- In interactive mode, two native `<input type="range">` controls sit in a row below the SVG, inside the shadow DOM.
  - Azimuth: −180 to 180. Elevation: −90 to 90. Integer-degree steps.
  - Labels read `Azimuth: 30°` and `Elevation: -10°`, as in the app.
- The sliders are always shown in interactive mode and never in static mode.
- Moving a slider re-renders the view and fires the `view` event.

## 7. Point dragging

Enabled by `interactive`. Dragging follows the app's front-hemisphere rule.

- Only points currently on the front hemisphere can be grabbed. Readers rotate with the sliders to reach points on the back.
- The pointer position maps to the front sphere point under it.
- **Free point:** a drag past the silhouette is clamped to the silhouette.
- **Semi-free point:** the pointer is projected onto the parent curve. If the result lands on the back hemisphere, the move is ignored and the point stays at its last valid position.
- After each move, dependent objects are recomputed and the SVG is updated.

## 8. Testing and shared data

As in the Euclid library, the only link between the library and the app is data.

- **Fixtures:** small hand-written diagram JSON files covering each object type, plus one real diagram if the author supplies one.
- **Goldens:** one Kotlin test in the main project loads each fixture and writes every object's computed coordinates and defined flag to a JSON golden file, which is checked in. The JS tests load the same fixtures and compare within a tight tolerance.

## 9. Open questions

These were not yet discussed. Each needs a decision before implementation.

- **Rendering reference.** Whether to match the app's SVG export (`src/main/kotlin/riemannsketchpad/export/ExportRenderer.kt`), including pass order and style values.
- **Silhouette splitting.** How geodesics, circles and grid lines are split into front and back arcs.
- **Regions.** Whether to keep the app's simple opacity rule or split regions at the silhouette.
- **Angles.** Arc rendering and behaviour when the vertex is on the back hemisphere.
- **Labels.** Anchors, offsets, font, and behaviour for labels of back-hemisphere objects.
- **Sphere outline and shading.** How the disk itself is drawn.
- **Margin size** around the disk (§5).
- **Geometry rules** per object type, tolerances, and antipodal handling.
- **Pointer details.** Hit area, cursor, and touch behaviour.
- **Accessibility** beyond `role="img"` and native slider keyboard support.
- **Fixture list** and golden file layout.
