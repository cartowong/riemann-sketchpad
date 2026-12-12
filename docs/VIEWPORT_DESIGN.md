# Riemann Sketchpad 2.0.0: Saved and Exported View Design

**Status:** Agreed 2026-12-12, implemented in 2.0.0.

## Concepts

- **The view** is the camera's azimuth (−180°..180°) and elevation (−90°..90°), in degrees, giving the view matrix `Rx(el)·Ry(−az)`.
- **The default view** is azimuth 0, elevation 0.
- **Show Back Face and Show Grid are not part of the view.** They stay session settings that are not saved.

## Changing the view

- **No UI changes.** The sliders and Space+Drag (0.5° per pixel, clamped) stay as they are, and the View menu is unchanged. There is no Reset View command.
- The view is **not part of undo/redo**.
- A **view-changed flag** is set only when azimuth or elevation actually changes value. Save, Open and New clear it. While it is set, the app asks about unsaved changes on close, Open and New.

## Open and New

- **Open** applies the file's azimuth and elevation, and the sliders follow. It still turns off Show Back Face.
- **New** is unchanged: the view goes to 0/0 and the back face is turned off.

## File format

- **Version:** `APP_VERSION` becomes `"2.0.0"`. That bump is the schema bump. The major number must match exactly, so 2.0 rejects 1.x diagram and construction files. `"model": "riemann"` is unchanged.
- **The view in diagram files** is a required field, always written even though `encodeDefaults` is off:

  ```json
  "viewport": { "azimuth": 0.0, "elevation": 0.0 }
  ```

- **These diagram files are rejected as invalid**, with the check made before the current diagram is cleared:
  - a file without `viewport`;
  - a file where either value is not a number;
  - a file with azimuth outside −180..180;
  - a file with elevation outside −90..90.
- **Construction files never contain `viewport`.**

## Export

- **Interactive export** already uses the live camera, so it does not change.
- **Headless `--export`** uses the file's saved view instead of 0/0. Its back-face behaviour (included by default) does not change, but `SPEC.md` is corrected to describe it.
- **With the view at 0/0, the output is the same as in 1.2.1.**

## JSON files in the project (all become 2.0.0)

| Files | Change |
|---|---|
| `docs/getting-started/*.json` (10) | Version 2.0.0 and view 0/0 |
| `docs/riemann-sketchpad-js/demo.json` | Version 2.0.0 and view 0/0. The demo page keeps its `azimuth="20" elevation="15"` attributes |
| `riemann-sketchpad-js/fixtures/*.json` (6) | Version 2.0.0 and view 0/0. The golden files stay as they are |
| `custom/diagrams/demo.json` (gitignored) | Version 2.0.0 and view 0/0, upgraded on disk only, not committed |
| `custom/constructions/*.json` (gitignored, 5) | Version 2.0.0 only, upgraded on disk only, not committed |

## riemann-sketchpad-js (part of this same change)

- `SUPPORTED_MAJOR` changes from 1 to 2, so the library rejects 1.x files.
- **Starting view:** the file's `viewport` is used as the starting view. A page's `azimuth`/`elevation` attributes or options, when set, take priority. `reset()` goes back to that starting view. With no attributes, an embed matches the app's export.
- The library stays at 1.0.0, since it has never been released. Its README, SPEC and HANDOFF get matching updates.
- The demo bundle under `docs/riemann-sketchpad-js/` is rebuilt.

## Tests

- **Serializer tests:**
  - the saved view round-trips unchanged;
  - a missing or invalid view is rejected;
  - out-of-range values are rejected;
  - constructions do not contain `viewport`;
  - 1.x files are rejected;
  - 2.x files of any minor version are accepted.
- **Export:** a test that headless export uses the saved view.
- **View-changed flag:** set only on a real change, and cleared by Save, Open and New.
- **JS:** tests that the file's view is the starting default, that attributes override it, that `reset()` returns to the starting view, and the version tests for major 2. Both test suites have to pass.

## Docs

- **`docs/SPEC.md`:**
  - the camera section ("neither is stored in the file");
  - New and Open;
  - the headless export back face;
  - the file format and version sections.
- **`docs/GETTING_STARTED.md`:**
  - the tip saying the view is not saved now says it is;
  - the line saying File → Open does not reset the camera is corrected, since Open has reset it since 1.2.1 and now applies the saved view;
  - any other lines that say otherwise are fixed.
- **`README.md`** and **`docs/index.html`**: the feature lines are checked.
- **`docs/CHANGELOG.md`** gets a 2.0.0 entry that calls out the breaking change: 1.x files no longer open.
- **`docs/HANDOFF.md`** is brought up to date, including the note on issue #8.
