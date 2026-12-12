# riemann-sketchpad-js

Show diagrams made with [Riemann Sketchpad](https://cartowong.github.io/riemann-sketchpad/) on any web page. Load one script, add one tag, and point it at the `.json` file the app saved. Diagrams can be static pictures or interactive: readers drag the free points and turn the sphere with Azimuth and Elevation sliders, and the whole construction follows.

> **Status: implemented, not yet released or published.** The library works and is tested, but no release exists yet, so the CDN and npm instructions below do not work yet. Try it on the [demo page](https://cartowong.github.io/riemann-sketchpad/riemann-sketchpad-js/index.html). See [docs/SPEC.md](docs/SPEC.md) for the full design and [docs/HANDOFF.md](docs/HANDOFF.md) for the current state.

- No framework and no dependencies: one minified JavaScript file.
- Works in plain HTML, in Markdown-generated sites, and inside React, Vue or Svelte.
- Renders crisp SVG at any size, with the same colours, dashes, thicknesses and labels as the app, in the app's orthographic view of the sphere.

## Quick start

```html
<script src="https://cdn.jsdelivr.net/npm/riemann-sketchpad-js@1/dist/riemann-sketchpad.min.js"></script>

<!-- A static picture, 400 pixels wide. -->
<riemann-diagram src="triangle.json" width="400"></riemann-diagram>

<!-- The same diagram, with draggable points and Azimuth/Elevation sliders. -->
<riemann-diagram src="triangle.json" width="400" interactive></riemann-diagram>
```

The script tag can go anywhere on the page, and one script serves any number of diagrams.

## Installing

**From a CDN.** Use the script tag above. `@1` follows the latest 1.x release; pin an exact version (`@1.0.0`) if you prefer.

**Self-hosted.** Download `riemann-sketchpad.min.js` from the [Releases](https://github.com/cartowong/riemann-sketchpad/releases) page (tags named `js-v…`), put it next to your pages, and load it:

```html
<script src="riemann-sketchpad.min.js"></script>
```

**With a bundler.**

```bash
npm install riemann-sketchpad-js
```

```js
import "riemann-sketchpad-js";            // registers <riemann-diagram>
import { render } from "riemann-sketchpad-js"; // optional JS API
```

TypeScript type definitions are included.

## The `<riemann-diagram>` element

| Attribute | Meaning |
|---|---|
| `src` | URL of a diagram `.json` file saved by Riemann Sketchpad. |
| `width` | Maximum width in CSS pixels. |
| `height` | Maximum height in CSS pixels. |
| `interactive` | Present: free and semi-free points can be dragged and the sliders are shown. Absent: a static picture. |
| `azimuth` | Initial camera azimuth in degrees, -180 to 180. Default: the file's saved view. Applies in static mode too. |
| `elevation` | Initial camera elevation in degrees, -90 to 90. Default: the file's saved view. Applies in static mode too. |
| `no-grid` | Present: hide the grid of meridians and parallels, which is drawn by default as in the app. |
| `back-face` | Present: draw objects on the back hemisphere faintly. By default they are not drawn, as in the app. |
| `background` | A CSS colour for the area around the sphere. The default is transparent. The sphere itself is always white. |
| `alt` | A text description for screen readers. |

Out-of-range angles are clamped. An angle that is not a number is read as 0, with a console warning.

### Sizing

The diagram is always the whole sphere plus a 20 pixel margin on every side, so it is square. The file stores no view, and readers can rotate the sphere, so the frame is never fitted to the objects.

- **Only `width`, or only `height`:** the other dimension is the same.
- **Both:** the sphere is centred in the box.
- **Neither:** the diagram fills the width of its container.

The sizes are maximums. On a narrow screen the diagram shrinks to fit its container. Points, line thicknesses and label text keep the same pixel size however large or small the diagram is drawn.

### Inline diagrams

Instead of `src`, you can put the JSON inside the element. Use this when the page is opened straight from disk (`file://`), where browsers block loading a separate file.

```html
<riemann-diagram width="400" interactive>
  <script type="application/json">
    { "appName": "RiemannSketchpad", "version": "2.0.0", "model": "riemann", "viewport": { "azimuth": 0, "elevation": 0 }, "objects": [ … ], "metadata": { … } }
  </script>
</riemann-diagram>
```

### Interactive diagrams

With `interactive`, two sliders below the diagram turn the camera, and readers can drag:

- free points, anywhere on the visible hemisphere (past the edge of the disk, a point stops at the edge);
- points on a line, segment or circle, along that object. If the nearest position is on the back, the point stays where it was.

Only points facing the reader can be grabbed; turn the sphere to reach the others. Everything built from the points is recomputed as they move, exactly as in the app.

Dragging works with mouse, touch and pen. There is no pan, zoom, or dragging the sphere to rotate it, so a diagram never fights with page scrolling beyond the drag itself.

### Methods and events

```js
const diagram = document.querySelector("riemann-diagram");

diagram.setView(40, 25);  // camera azimuth and elevation, in degrees
diagram.reset();          // saved point positions, and the starting view (the azimuth/elevation attributes where set, else the file's saved view)

diagram.addEventListener("load",   () => { /* rendered */ });
diagram.addEventListener("change", (e) => { /* e.detail = { id, x, y, z } while a point is dragged */ });
diagram.addEventListener("view",   (e) => { /* e.detail = { azimuth, elevation } when the camera changes */ });
diagram.addEventListener("error",  (e) => { /* e.detail.message */ });
```

`azimuth` and `elevation` are initial values; where one is not set, the file's saved view supplies it. Moving a slider does not rewrite them. Changing one from script moves the camera and its slider.

## JavaScript API

```js
const response = await fetch("triangle.json");
const diagram = RiemannSketchpad.render(
  document.getElementById("target"),   // any element
  await response.json(),               // a parsed object or a JSON string
  { width: 400, interactive: true, azimuth: 30, elevation: 20, backFace: false, grid: true, alt: "A triangle" }
);

diagram.setView(0, 0);
diagram.reset();
diagram.destroy();
```

The options mirror the element's attributes (`width`, `height`, `interactive`, `azimuth`, `elevation`, `grid`, `backFace`, `background`, `alt`). `grid` defaults to `true`.

## File compatibility

The library reads the `appName`, `version` and `model` fields that Riemann Sketchpad writes into every diagram.

| File | Result |
|---|---|
| `appName` is not `RiemannSketchpad`, or `model` is not `riemann` | Error. |
| Different major version | Error. |
| Same major version, any minor version | Rendered. If the file uses an object type or style the library does not know, it is an error: update the library. |

Version 1.0.0 reads files saved by Riemann Sketchpad 2.x and rejects 1.x files. Every file stores its view as `"viewport": { "azimuth", "elevation" }` (degrees, -180 to 180 and -90 to 90); a file without a valid one is an error. That view is the starting view, so a diagram with no attributes matches the app's export. An `azimuth` or `elevation` attribute (or option) replaces the saved value for that angle only.

## What is drawn

- All object types: points, lines, segments, circles, angles, regions, intersections and the built-in constructions.
- Per-object colour, point size, dashed or solid stroke, stroke thickness, angle arc size, and translucent region and angle fills.
- Visible labels, at the positions chosen in the app, in the page's system font. A label is drawn only when its anchor faces the reader.
- Hidden objects stay hidden.

Differences from the app's own export: segments are split at the edge of the sphere (the app draws a whole segment front or back), and the sphere has a thin gray outline. Regions are straight-edged polygons through the projected vertices, as in the app.

Not drawn: measurements, and the app's selection and hover highlights.

## Troubleshooting

When a diagram cannot be shown, a short message appears in its place, an `error` event fires, and the details go to the browser console.

- **Nothing loads when I open the page from disk.** Browsers block `src` loading on `file://` pages. Serve the folder with a local web server, or use an [inline diagram](#inline-diagrams).
- **"This file is not a Riemann Sketchpad file."** The file came from another app, such as Poincaré Sketchpad.
- **The diagram loads from another site but fails.** That site must allow cross-origin requests (CORS), or host the `.json` file alongside your page.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari. No polyfills are included.

## Developing

```bash
npm install
npm test         # unit tests and parity tests against the app's geometry
npm run build    # writes dist/riemann-sketchpad.min.js and the ESM build
npm run update-demo   # builds and copies the minified file to ../docs/riemann-sketchpad-js/
```

The library shares no code with the Kotlin app. It shares only data: fixture diagrams and golden coordinates, described in [docs/SPEC.md](docs/SPEC.md).

## License

[MIT](LICENSE). The Riemann Sketchpad application itself is licensed separately under GPL v3.
