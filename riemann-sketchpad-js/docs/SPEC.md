# riemann-sketchpad-js — Specification

**Status: implemented (all of §12), not yet released.**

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
- Keyboard dragging of points.
- Geodesic edges and silhouette splitting for regions (§9.4).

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
| License | MIT (the app is GPL v3) |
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
| `azimuth` | degrees, −180 to 180 | Initial camera azimuth. Default: the file's `viewport.azimuth`. Applies in static mode too. |
| `elevation` | degrees, −90 to 90 | Initial camera elevation. Default: the file's `viewport.elevation`. Applies in static mode too. |
| `no-grid` | boolean | Hides the grid. The grid (meridians and parallels) is drawn by default, as in the app. |
| `back-face` | boolean | Draws objects on the back hemisphere at 0.3 opacity. Hidden by default, as in the app. |
| `background` | CSS colour | Background fill. Transparent by default. |
| `alt` | text | Becomes the SVG `<title>`; the SVG has `role="img"`. |

There is no `bounds` attribute (§5).

`azimuth` and `elevation` are initial values only. The starting view is the file's `viewport`, with each attribute or option replacing its own angle when set:

- Moving a slider does not rewrite the attributes.
- Changing an attribute from script moves the camera and the sliders. Removing one returns that angle to the file's value.
- Out-of-range values, from attributes or `setView`, are clamped to the ranges above. A non-numeric value is treated as 0 with a console warning. Neither is an error.

As in the Euclid library:

- Inline data: a child `<script type="application/json">` is used when `src` is absent.
- The element renders inside a shadow DOM.
- Changing an attribute re-renders.
- On a fetch failure, malformed JSON, failed validation or unknown content, the element shows a small inline message in place of the diagram, fires an `error` event, and logs the details to the console.

### 3.2 Methods and events

| Member | Behaviour |
|---|---|
| `reset()` | Restores the saved point positions and the starting view: the current `azimuth` and `elevation` attributes where set, else the file's `viewport`. |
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
- **The file stores the camera** as `"viewport": { "azimuth", "elevation" }` in degrees, both required numbers (azimuth −180 to 180, elevation −90 to 90). It is the starting view; attributes override it per value (§3.1).

Validation follows the Euclid library's rules, against `appName === "RiemannSketchpad"`. Library 1.0.0 reads 2.x files and rejects 1.x; the minor version is not checked.

| Condition | Result |
|---|---|
| `appName` or `version` missing, or `version` not parseable | Error |
| `appName` is not `RiemannSketchpad` | Error |
| Major version differs from the supported major (2) | Error |
| `viewport` missing, not an object, or an angle not a number in range | Error |
| Same major, any minor | Render |
| Unknown object `type` or unknown style value | Error, whatever the version |

## 5. Frame and sizing

The frame is always the whole sphere disk plus a fixed margin of 20 CSS pixels on every side (the app's canvas margin), so the diagram is square. It is not fitted to the objects, because the reader can rotate the sphere.

- **Only `width`, or only `height`:** the other dimension equals it.
- **Both:** the disk is centred in the box.
- **Neither:** the diagram fills the width of its container.

`width` and `height` are maximums: the diagram shrinks with a narrower container and stays square.

Labels may extend into the margin. They are not clipped at the disk edge.

## 6. Camera and sliders

- The camera is the app's azimuth/elevation orthographic view. Azimuth 0, elevation 0 is the app's Front view.
- In interactive mode, two native `<input type="range">` controls sit in a row below the SVG, inside the shadow DOM.
  - Azimuth: −180 to 180. Elevation: −90 to 90. Integer-degree steps.
  - Labels read `Azimuth: 30°` and `Elevation: -10°`, as in the app.
- The sliders are always shown in interactive mode and never in static mode.
- The view updates live while a slider is dragged (on every `input` event), and each update fires the `view` event.
- The slider row matches the diagram's width and wraps to two rows when narrow.

## 7. Point dragging

Enabled by `interactive`. Dragging follows the app's front-hemisphere rule.

- Only points currently on the front hemisphere can be grabbed. Readers rotate with the sliders to reach points on the back.
- The pointer position maps to the front sphere point under it.
- **Free point:** a drag past the silhouette is clamped to the silhouette.
- **Semi-free point:** the pointer is projected onto the parent curve. If the result lands on the back hemisphere, the move is ignored and the point stays at its last valid position.
- After each move, dependent objects are recomputed and the SVG is updated.

Pointer handling is as in the Euclid library:

- Pointer Events with pointer capture, so mouse, touch and pen all work.
- Each draggable front-hemisphere point has an invisible hit circle of 12px radius and a grab cursor.
- `touch-action: none` applies only to those hit areas, so the page still scrolls elsewhere.
- Where hit areas overlap, the point drawn last wins.

## 8. Testing and shared data

As in the Euclid library, the only link between the library and the app is data.

- **Fixtures:** `fixtures/*.json`.
  - `demo.json`, copied from the author's local `custom/diagrams/demo.json` (that folder is gitignored).
  - Hand-written fixtures for semi-free points, each of the three intersection kinds, the constructions (midpoint, reflection, perpendicular line), styles, and an antipodal degenerate case.
- **Goldens:** `fixtures/golden/<name>.json`. One Kotlin test in the main project loads each fixture and writes every object's computed 3D coordinates and defined flag. It rewrites the files only when run with `UPDATE_GOLDENS=true`. The JS tests load the same fixtures and compare within a tight tolerance.
- **Projection:** goldens are camera-independent. Projection and silhouette splitting are covered by JS unit tests.

## 9. Rendering

Match the app's SVG export (the `SceneWalker` in `src/main/kotlin/riemannsketchpad/export/ExportRenderer.kt`) except where §9.3 and §9.5 say otherwise. Output need not be byte-identical, only visually the same.

### 9.1 Pass order

1. Grid 2. Regions 3. Angles 4. Geodesics and circles 5. Points 6. Labels

Objects that are hidden, locked or undefined are skipped.

### 9.2 Style values

| Name | Values |
|---|---|
| Colour | black `#000000`, brown `#795548`, green `#4CAF50`, purple `#9C27B0`, red `#F44336`, yellow `#FFEB3B` |
| Point radius | small 3, medium 4, large 6 |
| Angle arc radius | small 20, medium 25, large 30 |
| Stroke width | thin 1, normal 2, thick 3 |
| Dash pattern | `6 4` |
| Back-face opacity | 0.3 |
| Grid | `#D9D9D9` at 0.5px; back half at opacity 0.15, always drawn |

Point radii, stroke widths, dash lengths, angle arc radii, label offsets and the label font size are fixed CSS pixel values however large the diagram is drawn.

Without `back-face`, objects on the back hemisphere are not drawn. As in the app, the grid is not affected: its back half always shows. With it, back-hemisphere parts are drawn at the back-face opacity.

### 9.3 Geodesics and circles

- Lines and circles are split into front and back arcs at the silhouette, as in the app.
- **Segments are also split at the silhouette. This is a deliberate difference from the app**, which draws a whole segment front or back by the average depth of its endpoints. With the back face hidden, the app's rule would draw the part of a segment that is behind the sphere.

### 9.4 Regions and angles

- **Region:** as in the app, a straight-edged polygon through the projected vertices at fill opacity 0.3, no stroke. Drawn in full if any vertex is on the front. If all vertices are on the back, it is hidden, or dimmed with `back-face`.
- **Angle:** as in the app, a screen-space wedge of fixed pixel radius at the vertex, fill opacity 0.3, with a 1px outline in the same colour at opacity 0.7. If the vertex is on the back, it is hidden, or dimmed with `back-face`.

### 9.5 Sphere disk

The disk is always filled white, with a 1px `#808080` outline. The outline is not in the app, whose gray surround makes the disk visible; a web page may be white. `background` colours only the square outside the disk.

### 9.6 Labels

As in the app:

- 12px, black, `system-ui, sans-serif`.
- Position: the anchor's screen position plus the saved offset.
- Anchor: the point itself; the saved position along a geodesic or around a circle; the angle's vertex; the mean of a region's projected vertices.
- A label is drawn only when its anchor is on the front hemisphere, even with `back-face`. A region's label is drawn when any vertex is on the front.

## 10. Geometry

Reimplements `src/main/kotlin/riemannsketchpad/geometry/` rule for rule; see also `docs/GEOMETRY.md`. The parity goldens (§8) enforce this.

- **Object types (15):** `FreePoint`, `FreePointOnLine`, `FreePointOnSegment`, `FreePointOnCircle`, `Midpoint`, `ReflectionPoint`, `Line`, `Segment`, `PerpendicularLine`, `Circle`, `Angle`, `Region`, `GeodesicGeodesicIntersection`, `GeodesicCircleIntersection`, `CircleCircleIntersection`.
- **Tolerance:** `1e-10`.
- **Undefined objects:** antipodal or coincident parents make an object undefined. An object with an undefined parent is undefined. Undefined objects are not drawn and reappear when the geometry allows.
- **Intersections:** the app's `sign` branch selection, with no continuity tracking.

## 11. Accessibility

- The SVG has `role="img"` and a `<title>` from `alt`.
- The sliders are native range inputs with labels, so they work from the keyboard.

## 12. Build order

Each step is tested before the next.

1. Kotlin golden test and fixtures.
2. Parsing, validation and geometry, checked against the goldens.
3. Projection and static rendering.
4. The custom element, sizing and the JS API.
5. Point dragging and the sliders.
6. Demo page, README, CI job.

Nothing is released or published to npm until the author says so.
