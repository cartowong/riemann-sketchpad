# Getting Started — content draft

This is the source text and asset list for the "Getting Started" page of the product website. The page itself will be `docs/getting-started/index.html`, built from this text. It follows the Getting Started page of Euclid Sketchpad (`EuclidSketchpad/docs/GETTING_STARTED.md`), rewritten for the sphere and checked against this app's code, not Euclid's. When the text changes, change both this file and the page.

The Download page and the site navigation are planned in [DOWNLOAD_PAGE.md](DOWNLOAD_PAGE.md).

**Status** (2026-12-13)

- Text: drafted. Every UI name, menu item, shortcut, hint and table column was checked against the source code (`ui/SketchpadApp.kt`, `ui/SphereCanvasPane.kt`, `ui/Sidebar.kt`, `ui/Toolbar.kt`, the tools, `export/ExportDialog.kt`). It has not yet been followed click by click in the running app.
- Stage diagrams: written to `docs/getting-started/` (see [Stage files](#stage-files)). All load through `DiagramSerializer`, every object is defined, and the measurements quoted below are the app's own output.
- Screenshots: **captured** (2026-12-13), all 17, in `docs/images/getting-started/`, from the installed 2.0.1 app at 1× (not Retina). Canvas shots were trimmed afterwards so the sphere (530 px across) sits in the same place in each: 3, 4, 5, 8 and 17 are 570×570; 6 and 7 are 558×607; 9 is 570×586 (to fit the menu); 11 and 12 are 1005×656; 14 is 570×584 (to fit the hint). Where a capture was too tight the margin was filled with the canvas gray (232, 232, 232).
- Checked during capture: the gray dot shows at the upper crossing (shot 4); the perpendicular preview passes through C and the hint reads "Input 2: select a geodesic" (shot 14). The preview is drawn as a thin, pale orange-red line, and the hovered side AB turns blue.
- Page: **built** (2026-12-13) as `docs/getting-started/index.html`, on Euclid's pinned-stage layout with `site.css`/`site.js`. Live figures for stages 1, 2, 3 (twice: straight on, and turned with the back face), 3b, 4 and 5b. Section 5 has two step groups for the right-angle triangle (screenshot 12, then the live figure), because a two-part frame overflowed the pinned stage, so the page has 15 step groups. There is no live `stage-6-applied.json` figure, because it was too small in a three-part frame. The pinned stage was tuned at 1440×900 only.

**Conventions for the page**

- Screenshots are macOS, no window shadow, no annotations baked in. The target is a 1440×720 window. Record in Status whether the set is 1× or Retina once captured; the page shows each image at its pixel size or smaller, never enlarged.
- **Unlike Euclid, the grid stays on** in every screenshot. On the sphere the meridians and parallels are what make the picture read as a ball, and the grid is on when the app starts.
- The camera is at **Azimuth 0°, Elevation 0°** and the back face is hidden in every screenshot unless the capture table says otherwise.
- Each `[Screenshot: …]` line marks where an image goes; the text after the file name is its alt text.
- Each `[Live diagram: …]` line marks a `<riemann-diagram>` figure.
- Tip boxes are marked `> **Tip**`.
- UI names are bold and spelled exactly as in the app.

---

## Page text

# Getting started

In about ten minutes you will draw an equilateral triangle the way Euclid did in the first proposition of the *Elements*, but on a sphere. You will turn the sphere to look at it from the side, measure it, and find that its angles add up to more than 180°. Then you will save it and turn it into a construction you can reuse.

If you have not installed Riemann Sketchpad yet, [download it](../download/index.html) first. Shortcuts on this page are written for macOS; on Windows, use Ctrl in place of ⌘.

## The window

[Screenshot: `01-window.png` — The Riemann Sketchpad window with a triangle on the sphere and all three tables filled in.]

Markers for this screenshot (added by the page design as an overlay):

1. **Menu bar** — File, Action, Construction, Style, View, About.
2. **Toolbar** — the eight drawing tools.
3. **Camera** — the **Azimuth** and **Elevation** sliders, which turn the sphere.
4. **Canvas** — the sphere, where you draw.
5. **Object List** — every object in the diagram, one per row.
6. **Custom Constructions** — constructions you have loaded.
7. **Measurements** — lengths, angles and areas you have asked for.

The tools, from left to right, are **Select**, **Point**, **Segment**, **Line**, **Circle**, **Angle**, **Region** and **Label**.

[Screenshot: `02-toolbar.png` — The toolbar with its eight tool buttons.]

There is no Ray tool. On a sphere a line has no end: it runs all the way round and comes back to where it started.

## 1. Draw an equilateral triangle

Start with a segment.

1. Click **Point**, then click two places on the front of the sphere, a few centimetres apart.
2. Click **Label**, then click the left point and the right point. They are named A and B.
3. Click **Segment**. Click A, then B.

[Screenshot: `03-segment.png` — Points A and B on the sphere joined by a slightly curved segment.]

The segment is the shortest path between A and B on the sphere, part of a great circle. Seen straight on it looks curved.

Now draw two circles, each centered on one end of the segment and passing through the other.

4. Click **Circle**. Click A (the center), then B (a point on the circle).
5. Click B, then A.

The circles cross at two places. Each crossing is a point you can build on.

6. Click **Point** and move the pointer to the upper crossing. A gray dot appears when you are close enough. Click it.
7. Click **Label**, then click the new point. It is named C.

[Screenshot: `04-intersection.png` — Two overlapping circles on the sphere with a gray dot under the pointer at their upper crossing.]

8. Click **Segment**. Click A, then C. Click B, then C.

[Screenshot: `05-triangle.png` — Triangle ABC drawn inside two overlapping circles on the sphere.]

All three sides are radii of equal circles, so the triangle is equilateral. It also stays equilateral:

9. Click **Select** and drag A or B.

The circles, point C and the triangle follow. C cannot be dragged, because it is defined by the circles. Try it here:

[Live diagram: `docs/getting-started/stage-3-triangle.json`, interactive, with a Reset button. Alt text: Triangle ABC inside two overlapping circles on a sphere; points A and B can be dragged, and the sphere can be turned with the sliders.]

> **Tip — undo and cancel.** **Action → Undo** (⌘Z) takes back the last step, and Esc cancels a shape you have started.

> **Tip — points that slide.** Click a line, a segment or a circle with the **Point** tool to make a point that stays on it and can be dragged along it. The other drawing tools do the same when you click a line or a circle, and any of them makes a new point when you click empty space on the sphere.

## 2. Turn the sphere

You are looking at one side of the sphere. Turn it to see the rest.

1. Drag the **Azimuth** slider to turn the sphere left and right, and the **Elevation** slider to tip it towards or away from you.
2. Or hold Space and drag on the canvas.

The gray grid of meridians and parallels shows how the sphere is turned. **View → Hide Grid** (⌘G) turns it off.

3. Turn the sphere until **Azimuth** reads about 30° and **Elevation** about −21°.

[Screenshot: `06-back-face.png` — The sliders at Azimuth 30° and Elevation −21°, and the triangle and circles seen from the side; the circles stop where they run round the back of the sphere.]

Objects on the far side of the sphere are hidden, so the circles stop at the edge. Show the far side:

4. Choose **View → Show Back Face** (⌘B).

The parts of the circles that run round the back now appear faintly.

[Screenshot: `07-turned.png` — The same view with the back face shown: the parts of the circles behind the sphere are drawn faintly.]

You can drag a point only where it faces you. To move a point to the far side, turn the sphere first.

5. Set both sliders back to 0°, and choose **View → Hide Back Face** (⌘B).

Try turning the sphere here:

[Live diagram: `docs/getting-started/stage-3-triangle.json`, interactive, `azimuth="30" elevation="-21" back-face`, with a Reset button. Alt text: Triangle ABC and its two circles seen from the side of the sphere, with the back of the circles drawn faintly; the sliders turn the sphere.]

> **Tip.** Turning the sphere cannot be undone, but the view is saved with the file. **File → Open** shows the diagram turned the way it was when you saved it.

## 3. Tidy up

The circles have done their job. Hide them.

1. Click **Select**. Click one circle, then hold ⌘ and click the other.
2. Choose **Action → Hide** (⌘I).

[Screenshot: `08-hidden.png` — Triangle ABC on the sphere with the circles hidden.]

Hide, do not delete. A hidden object is still part of the construction, so C is still where the circles cross. **Action → Delete** (or press Delete) removes an object together with everything built from it, after asking you to confirm: deleting a circle would take C and two sides of the triangle with it.

Next, make the triangle stand out.

3. Click one side, then hold ⌘ and click the other two.
4. Right-click the canvas. Choose **Color → Red**.
5. Right-click again. Choose **Stroke Thickness → Thick**.

[Screenshot: `09-style-menu.png` — Three selected sides of the triangle with the right-click menu open on Color.]

The right-click menu appears when everything selected is the same kind of object. The **Style** menu offers the same choices; segments and lines are under **Style → Geodesic**.

> **Tip.** With nothing selected, the **Style** menu sets the style for objects you draw from then on.

## 4. The Object List

The table on the left lists every object in the diagram. Each row shows the object's **ID**, its **Type**, the IDs of its **Parents** (the objects it was built from), and its **Label**.

- Click a row to select the object on the canvas. Hold ⌘ to select several.
- Untick **Show** to hide an object.
- Tick **Show hidden objects** above the table to list hidden objects again. Tick an object's **Show** box to bring it back.
- Double-click a **Label** cell to rename the object.
- Click **X** in the **Del** column to delete an object and everything built from it.

[Screenshot: `10-object-list.png` — The Object List with "Show hidden objects" ticked; the two circle rows have their Show boxes unticked.]

## 5. Measure

First give the triangle an interior and mark its angles.

1. Click **Region**. Click A, B and C, then click A again to close the shape.
2. Click **Angle**. Click A, then B, then C. This marks the angle at B.
3. Mark the other two angles the same way: click B, C, A for the angle at C, and C, A, B for the angle at A.

Now measure.

4. Click **Select**. Click a side, then hold ⌘ and click the other two sides, the three angle marks, and the inside of the triangle.
5. Choose **Action → Measure** (⌘M).

The **Measurements** table on the right shows the length of each side, the three angles, and the area.

[Screenshot: `11-measure.png` — The filled triangle with three angle marks, beside the Measurements table showing three lengths of 1.05, three angles of 70.5° and an area of 0.55.]

Each angle is about 70.5°, not 60°, so the three add up to about 211.6°. On a sphere every triangle's angles add up to more than 180°.

Lengths and areas are measured on a sphere of radius 1. A length of 1.05 means the side covers about 60° of a great circle; a whole great circle measures 6.28. The area is exactly the extra angle: 211.6° − 180° = 31.6°, which is 0.55 in radians.

6. Drag B away from A, towards the right edge of the sphere. The sides, the angles and the area all grow together.

When the sides reach 1.57, a quarter of a great circle, each angle is 90.0°: a triangle with three right angles. Its area, 1.57, is one eighth of the whole sphere.

[Screenshot: `12-right-angles.png` — A larger red triangle filling most of the front of the sphere, beside the Measurements table showing three lengths of 1.57, three angles of 90.0° and an area of 1.57.]

[Live diagram: `docs/getting-started/stage-5b-right-angles.json`, interactive, with a Reset button. Alt text: A triangle with three right angles on the sphere, filled yellow, with green angle marks; points A and B can be dragged.]

You can also measure a circle, which gives its circumference.

> **Tip.** An angle is measured clockwise from the first point you click to the third, as you see it from outside the sphere. If you see 289.5° where you expected 70.5°, click the points in the opposite order.

## 6. Save and export

1. Choose **File → Save** (⌘S) and pick a name. The diagram is saved as a `.json` file.
2. Open it again at any time with **File → Open** (⌘O).

The file stores the construction, labels, styles, measurements and how the sphere is turned. It does not store the grid or whether the back face is shown.

To use the diagram in a document or on a web page, export it as a picture.

3. Choose **File → Export** (⌘E).
4. Under **Method**, choose **Canvas**. Under **Format**, choose **PNG**.
5. Click **Export** and pick a name.

[Screenshot: `13-export.png` — The Export window with Canvas and PNG selected, Include grid ticked.]

The picture shows the sphere turned the way it is on screen. **Canvas** exports the whole sphere at the size shown in **Diameter**, and **Custom** lets you set the width, height and scale yourself. Untick **Include grid** to leave out the meridians and parallels, tick **Include back face** to draw the far side faintly, and tick **Transparent background** to leave out the background. Choose **SVG** or **PDF** for a picture that stays sharp at any size.

## 7. Constructions

A construction is a recipe: you give it a few objects and it builds the rest.

### Use a built-in construction

The **Construction** menu has three: **Midpoint**, **Perpendicular Line** and **Reflection Point**.

1. Choose **Construction → Perpendicular Line**. A hint at the bottom of the canvas asks for the first input: a point.
2. Click C.
3. Move the pointer to side AB. An orange preview shows the line through C at right angles to AB. Click AB.

[Screenshot: `14-perpendicular.png` — The pointer on side AB, an orange great circle through C crossing AB at right angles, and the hint "Input 2: select a geodesic".]

The new line is a whole great circle. It meets AB at its midpoint.

### Record your own

You built the triangle by hand. Record those steps once and the app can repeat them from any two points.

1. Save your diagram, then choose **File → New** (⌘N).
2. Click **Point** and place two points.
3. Choose **Construction → Start Recording** (⌘R). An orange border appears around the canvas. The two points are the inputs of your construction.
4. Build the triangle as before: the segment, the two circles, the point where they cross, and the other two sides.
5. Hide the two circles.

[Screenshot: `15-recording.png` — The canvas with an orange border and the banner "Recording Construction", with the triangle partly built.]

6. Choose **Construction → Save Recording** (⌘⇧S). Name the file `equilateralTriangle`. The file name becomes the construction's name.

The **File** menu is unavailable while you record.

> **Tip.** When you start recording, every visible point, line and circle becomes an input. Hide anything that should not be one before you start.

> **Tip.** Esc also cancels a recording, and throws away what you recorded, when there is no shape in progress to cancel. Press it only once.

### Apply it

1. Choose **Construction → Load Construction** (⌘L) and pick `equilateralTriangle.json`. It appears in the **Custom Constructions** table.

[Screenshot: `16-constructions-table.png` — The Custom Constructions table with one row, equilateralTriangle, taking two points as inputs.]

2. Click **Point** and place two new points.
3. Click **Apply** in the table. Click the first new point, then move to the second. An orange preview shows the triangle. Click.

[Screenshot: `17-applied.png` — Two equilateral triangles on the sphere, the second one built by the construction.]

The circles you hid while recording stay hidden in the result. Click the two points in the other order and the triangle appears on the other side of the segment.

Loaded constructions are not remembered when you quit. Keep them in one folder and load them all at once with **Construction → Load from Folder...** (⌘⇧L).

## Where next

- Questions or problems: [open an issue on GitHub](https://github.com/cartowong/riemann-sketchpad/issues).
- New versions and what changed: [releases](https://github.com/cartowong/riemann-sketchpad/releases) and the [changelog](https://github.com/cartowong/riemann-sketchpad/blob/main/docs/CHANGELOG.md).
- Put your diagrams on a web page, with draggable points and a sphere readers can turn: see the [riemann-sketchpad-js demo](../riemann-sketchpad-js/index.html).
- The same tools on a flat plane and in the hyperbolic plane: [Euclid Sketchpad](https://cartowong.github.io/euclid-sketchpad/) and [Poincaré Sketchpad](https://cartowong.github.io/poincare-sketchpad/).

---

## Differences from the Euclid page

For whoever builds the page from Euclid's: these are deliberate, and come from the app.

| Euclid page | This page | Why |
|---|---|---|
| Nine tools, incl. **Ray** | Eight tools, no Ray | `Toolbar.kt` |
| "Hover over a button to see its name" | Removed | The tool buttons have no tooltips |
| Space+drag pans, scroll zooms | Space+drag turns the sphere; no zoom or pan | `SphereCanvasPane.kt`: the sphere always fills the canvas |
| Grid off in screenshots | Grid on | It shows the sphere's shape; on at startup |
| Section 2 is "Tidy up" | New section 2, "Turn the sphere" (sliders, Space+drag, **Show Back Face**) | Camera and back face exist only here |
| Only **Point** attaches to lines and circles | Every drawing tool attaches to a line, segment or circle, and makes a point in empty space | `ToolUtils.resolveOrCreatePoint` is used by all tools |
| One angle measured (60.0°) | Three angles (70.5° each) plus area = angle excess | The point of the page |
| Export methods Canvas / Custom / **Auto-fit** | **Canvas** / **Custom**, plus **Include grid**, **Include back face**, **Transparent background** | `ExportDialog.kt` |
| Four built-in constructions, Midpoint shown | Three (no Parallel Line), **Perpendicular Line** shown | There are no parallels on the sphere |
| Delete without confirmation | Delete asks to confirm | `doDeleteSelected()` shows a confirmation |
| Support page | GitHub issues | This site has no `support/` page |
| — | Esc can cancel a recording | `SphereCanvasPane.handleEscape()` priority 3 |

## Stage files

All in `docs/getting-started/`. Each is a diagram the app can open with **File → Open**, so any screenshot can be retaken from a known state. They declare version `2.0.0` and the Front view (`"viewport": { "azimuth": 0.0, "elevation": 0.0 }`), so each opens at Azimuth 0°, Elevation 0°.

The main triangle is placed symmetrically about the centre of the default view: its circumcentre is the point facing the viewer, (0, 0, 1). A = (−0.5, −0.2887, 0.8165) and B = (0.5, −0.2887, 0.8165), so AB is 60° of arc. C is `CircleCircleIntersection` with `sign: 1`, which is the upper crossing, at (0, 0.5774, 0.8165). Every point used in the page is on the front of the sphere in the default view.

Measurements, as the app shows them (`MeasurementUtils.measureLabel`):

| File | Sides | Each angle | Angle sum | Area | Circles' circumference |
|---|---|---|---|---|---|
| main triangle (stages 1–5) | 1.05 (π/3) | 70.5° (arccos ⅓) | 211.6° | 0.55 (3·arccos ⅓ − π = 0.5513) | 5.44 |
| `stage-5b-right-angles.json` | 1.57 (π/2) | 90.0° | 270.0° | 1.57 (π/2, ⅛ of 4π) | 6.28 (great circles) |

| File | State | Used for |
|---|---|---|
| `stage-1-segment.json` | A, B labelled, segment AB | `03-segment.png` |
| `stage-2-circles.json` | plus both circles | `04-intersection.png` (hover the upper crossing with **Point**) |
| `stage-3-triangle.json` | plus C and sides AC, BC | `05-triangle.png`, `06-back-face.png`, `07-turned.png`, both live diagrams of sections 1 and 2 |
| `stage-3b-hidden.json` | circles hidden | `08-hidden.png`, `09-style-menu.png` |
| `stage-4-tidy.json` | plus sides red and thick | `10-object-list.png` |
| `stage-5-measured.json` | plus region ABC (id 8), angles at B, C, A (ids 9, 10, 11) and seven measurements | `01-window.png`, `02-toolbar.png`, `11-measure.png`, `13-export.png`, `14-perpendicular.png` |
| `stage-5b-right-angles.json` | as stage 5, with A and B moved so every side is 1.57 | `12-right-angles.png`, the live diagram of section 5 |
| `recording-start.json` | two unlabelled points | `15-recording.png` (start recording, build part of the triangle) |
| `equilateralTriangle.json` | the recorded construction (inputs 0 and 1, circles hidden) | `16-constructions-table.png` (load it), `01-window.png` |
| `stage-6-applied.json` | two triangles: the recorded one and one applied to points 8 and 9 | `17-applied.png` |

How they were checked (2026-12-06), with a throwaway JUnit test since removed:

- Each file was loaded with `DiagramSerializer.deserialize`; every object is defined, and the labels, coordinates and measurements are those in the tables above.
- Each was exported with `ExportRenderer.exportSvg` at Azimuth 0°/Elevation 0° and at several turned views, and the pictures were looked at. Labels sit clear of the lines. At Azimuth 30°, Elevation −20° all three labels stay on the visible side; at Azimuth 40°, Elevation 25° the A label falls off the edge, which is why `06-back-face.png` and `07-turned.png` use the former (captured at −21°, as the slider skips −20°).
- Seen straight on (0°/0°), the parts of the main triangle's circles that run round the back stay within 0.4% of the sphere's radius of the silhouette (deepest z = −0.09), so **Show Back Face** changes nothing visible. That is why shots 6 and 7 are a before/after pair at the turned view, not a straight-on back-face shot.
- `equilateralTriangle.json` was loaded with `ConstructionSerializer.loadConstruction` (inputs `[Point, Point]`) and applied with `ConstructionApplicator` to points 8 and 9 of `stage-6-applied.json`; the objects it produced are identical to ids 10–15 of that file, with the same circles hidden.

The files were written by a script, not saved by the app. They contain only the fields that differ from the defaults, so a file saved by the app from the same state will list more fields. The label offsets (screen pixels from the point) are hand-picked; labels made in the app start at (10, −10), up and to the right.

## Capturing the screenshots

Captured by hand on macOS. Save each file under `docs/images/getting-started/` with the name given.

**Before you start**

- Launch the app fresh (`./gradlew run` or the installed app) and leave the window at its opening size (1440×720). A fresh launch starts at Azimuth 0°, Elevation 0°, grid on, back face hidden.
- **File → Open** turns the camera to the view saved in the file (Azimuth 0°, Elevation 0° for every stage file) and hides the back face. After a shot that turns the sphere, check that both slider labels read **0°** and that the View menu offers **Show Back Face** (meaning the back face is hidden), unless the next row says otherwise. Getting a slider back to exactly 0 by dragging is fiddly; reopening the stage file is quicker.
- Opening a file after changing the diagram or turning the sphere asks "You have unsaved changes. Open a new diagram?": click **OK**. Nothing in the stage files is overwritten unless you choose **File → Save**.
- Clear the selection before each canvas shot (with **Select**, click an empty part of the sphere), unless the row says to select something.

**How to capture**

- **Whole window, no shadow:** press ⌘⇧4, then Space, then hold Option and click the window. This does not work for the Export window: macOS captures it together with the main window, so capture it as a part of the window instead.
- **Part of the window:** press ⌘⇧4 and drag over the area.
- **A shot with an open menu or a hover:** press ⌘⇧5, choose "Capture Selected Portion", set a 5-second timer under Options, and enable "Show Mouse Pointer" for shots 4 and 14. Set up the menu or hover while the timer runs.
- **Canvas** below means the whole sphere and the gray area around it, not the toolbar or sliders. In the default window the sphere fits the width of the centre column (about 530 pixels across); crop to a square around it.

| # | File | Open | Then | Capture |
|---|---|---|---|---|
| 1 | `01-window.png` | `stage-5-measured.json` | **Construction → Load Construction**, pick `equilateralTriangle.json` | Whole window |
| 2 | `02-toolbar.png` | same | – | The toolbar row only (eight buttons, Select highlighted) |
| 3 | `03-segment.png` | `stage-1-segment.json` | – | Canvas |
| 4 | `04-intersection.png` | `stage-2-circles.json` | Click **Point**, hover the upper crossing until the gray dot shows | Canvas, with pointer |
| 5 | `05-triangle.png` | `stage-3-triangle.json` | – | Canvas |
| 6 | `06-back-face.png` | same | Drag **Azimuth** until its label reads **30°** and **Elevation** until it reads **−21°** (the slider skips −20°); back face still hidden | The slider row and the canvas together |
| 7 | `07-turned.png` | same view | **View → Show Back Face** (⌘B) | Same framing as shot 6 |
| – | – | – | Drag both sliders back to **0°** (or relaunch), **View → Hide Back Face** (⌘B) | – |
| 8 | `08-hidden.png` | `stage-3b-hidden.json` | – | Canvas |
| 9 | `09-style-menu.png` | same | **Select**: click side AB, ⌘-click AC and BC; right-click on the canvas, hover **Color** so its submenu opens | Canvas with the open menu |
| 10 | `10-object-list.png` | `stage-4-tidy.json` | Tick **Show hidden objects** | Object List pane |
| 11 | `11-measure.png` | `stage-5-measured.json` | Hide **Custom Constructions** (its X) so the Measurements table fills the right pane | The centre column (toolbar, sliders, canvas) and the Measurements table together, from the left edge of the centre column to the right edge of the window |
| 12 | `12-right-angles.png` | `stage-5b-right-angles.json` | **Custom Constructions** still hidden; show it again (**View** menu) after this shot | Same framing as shot 11 |
| 13 | `13-export.png` | `stage-5-measured.json` | **File → Export**; it opens on **Canvas** and **PNG** with **Include grid** ticked; leave it so | The Export window (drag over it) |
| 14 | `14-perpendicular.png` | same | Close the Export window. **Construction → Perpendicular Line**, click C, hover side AB near its middle until the orange preview shows | Canvas including the hint line, with pointer |
| 15 | `15-recording.png` | `recording-start.json` | **Construction → Start Recording** (⌘R); with **Segment** click point 0 then point 1; with **Circle** click 0 then 1, then 1 then 0 | Canvas including the orange border and the banner |
| – | – | – | **Construction → Cancel Recording**, so nothing is saved | – |
| 16 | `16-constructions-table.png` | any (still loaded from shot 1 if the app was not restarted; otherwise load `equilateralTriangle.json`) | – | Custom Constructions pane |
| 17 | `17-applied.png` | `stage-6-applied.json` | – | Canvas |

Notes:

- Shot 14: press Esc after capturing to leave the construction without applying it. The preview appears only while the pointer is over a geodesic; side AB is the segment between A and B.
- Shot 15: do not press Esc while recording unless you mean to cancel it.
- Shot 1 shows the Measurements table with seven rows and the Custom Constructions table with one row. If the Measurements rows do not all fit, widen nothing; the page shows what fits.

## Open questions

These could not be confirmed from the code; the capture session should check them.

- That following sections 1–7 click by click gives the states in the stage files. In particular, that a reader's own A and B, placed "a few centimetres apart", give a triangle whose upper crossing is on the front of the sphere (it is, unless the points are placed near the edge).
- Section 5, step 6: that dragging B towards the right edge reaches sides of 1.57 while C stays on the front. By calculation it does (with A where the stage file has it, B near (0.85, −0.30, 0.43) puts C near (0.12, 0.91, 0.40)), but a reader's own triangle may differ. The page could instead say "Open `stage-5b-right-angles.json`" if this proves awkward; the file would then need a download link.
- The angle-order tip says 289.5° for the reversed angle (360° − 70.5°). Check once in the app.

## Notes for the design session

- Navigation, shared CSS/JS, the Jost font and which pages change are planned in [DOWNLOAD_PAGE.md](DOWNLOAD_PAGE.md#site-structure-and-navigation).
- Reuse Euclid's Getting Started layout: two tracks, instructions scrolling on the left and a pinned stage on the right showing the figure for the step group in view (`data-fig` on each `.beat`, matched to `.stage-fig` by `site.js`), un-pinning below 900 px. Euclid's `site.css` names `euclid-diagram` in three selectors (`.plate-body euclid-diagram`, `.part.live euclid-diagram`, and its media query); change them to `riemann-diagram`.
- `01-window.png` needs **seven** numbered markers as an overlay (Euclid had six; the camera sliders are new).
- `02-toolbar.png`: the buttons show icons only and have no tooltips, so the page should name the tools, for example with labels under the image. Toolbar icons are available at `src/main/resources/icons/*.png` (24×24) if the page wants them inline next to tool names; there are eight (no `ray.png`).
- Live diagrams use the same `<riemann-diagram>` element and `docs/riemann-sketchpad-js/riemann-sketchpad.min.js` as the Home page. Unlike `<euclid-diagram>` there is no `bounds` attribute: the figure is always the whole sphere plus a 20-pixel margin, square. With `interactive`, the element adds its own Azimuth and Elevation sliders under the figure, so allow for that height in the pinned stage. Reset buttons work through Euclid's `site.js` unchanged (`data-reset` calls the element's `reset()`), which also restores the camera from the `azimuth`/`elevation` attributes.
- Live-diagram candidates: the three marked in the text are the important ones (section 1 drag, section 2 turn, section 5 right angles). As on the Euclid page, any stage file can also be a live figure in the pinned stage; `stage-6-applied.json` makes a good one for the end. riemann-sketchpad-js does not draw measurements, so the right-angle figure needs its caption to say what the numbers would be.
- The live figure in section 2 should carry `back-face` and start turned (`azimuth="30" elevation="-21"`, the view of shots 6 and 7), so it shows at a glance what the section is about.
