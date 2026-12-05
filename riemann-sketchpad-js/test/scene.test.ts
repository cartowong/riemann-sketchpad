import { beforeEach, describe, expect, it } from "vitest";
import type { Vec3 } from "../src/types";
import { art, attr, C, mount, R } from "./dom";
import { fp, norm, obj } from "./helpers";

beforeEach(() => document.body.replaceChildren());

const opacity = (e: Element) => e.getAttribute("opacity");
/** The end points of a path "M x,y A ... x2,y2". */
const ends = (e: Element): [number, number][] => {
  const n = e.getAttribute("d")!.match(/-?\d+\.\d+/g)!.map(Number);
  return [[n[0], n[1]], [n[n.length - 2], n[n.length - 1]]];
};
const radius = ([x, y]: [number, number]) => Math.hypot(x - C, y - C);

describe("points", () => {
  it("projects as the app does: x right, y up, z towards the viewer", () => {
    const { svg } = mount([fp(0, [0, 0, 1]), fp(1, [0.6, 0, 0.8]), fp(2, [0, 0.6, 0.8])]);
    const dots = art(svg()).map((e) => [attr(e, "cx"), attr(e, "cy")]);
    expect(dots).toEqual([[C, C], [C + 0.6 * R, C], [C, C - 0.6 * R]]);
  });

  it("follows azimuth and elevation", () => {
    const { svg } = mount([fp(0, [1, 0, 0]), fp(1, [0, 0, 1])], { azimuth: 90 });
    expect(art(svg()).map((e) => [attr(e, "cx"), attr(e, "cy")])).toEqual([[C, C], [C - R, C]]);
    const up = mount([fp(0, [0, 0, 1])], { elevation: 90 });
    const dot = art(up.svg())[0];
    expect([attr(dot, "cx"), attr(dot, "cy")]).toEqual([C, C + R]);
  });

  it("draws nothing on the back hemisphere, or dims it with back-face", () => {
    const back = [fp(0, [0, 0, -1])];
    expect(art(mount(back).svg())).toHaveLength(0);
    const dim = art(mount(back, { backFace: true }).svg());
    expect(dim).toHaveLength(1);
    expect(opacity(dim[0])).toBe("0.3");
  });

  it("uses colour and size from the metadata and skips hidden and undefined objects", () => {
    const objs = [fp(0, [0, 0, 1]), fp(1, [1, 0, 0]), fp(2, [0, 1, 0]), fp(3, [0, 0, 1]), fp(4, [0, 0, -1]), obj(5, "Midpoint", [3, 4])];
    const { svg } = mount(objs, undefined, {
      0: { color: "red", size: "large" }, 1: { visible: false }, 2: { isLocked: true },
    });
    // Point 5 is the midpoint of antipodal points: undefined.
    const dots = art(svg());
    expect(dots).toHaveLength(2);
    expect(dots[0].getAttribute("fill")).toBe("#F44336");
    expect(dots[0].getAttribute("r")).toBe("6");
  });
});

describe("frame", () => {
  it("is the whole disk plus a 20px margin, always square when one size is given", () => {
    const { svg } = mount([fp(0, [0, 0, 1])], { width: 300, grid: false });
    expect([svg().getAttribute("width"), svg().getAttribute("height")]).toEqual(["300", "300"]);
    const disk = svg().querySelector("circle")!;
    expect([attr(disk, "cx"), attr(disk, "cy"), attr(disk, "r")]).toEqual([150, 150, 130]);
    const h = mount([fp(0, [0, 0, 1])], { width: undefined, height: 200 });
    expect([h.svg().getAttribute("width"), h.svg().getAttribute("height")]).toEqual(["200", "200"]);
  });

  it("centres the disk in the box when both sizes are given", () => {
    const { svg } = mount([], { width: 400, height: 240 });
    const disk = svg().querySelector("circle")!;
    expect([attr(disk, "cx"), attr(disk, "cy"), attr(disk, "r")]).toEqual([200, 120, 100]);
  });

  it("has a white disk with a 1px gray outline, and the background only behind it", () => {
    const { svg } = mount([], { background: "#eef" });
    const [rect, disk] = svg().children;
    expect(rect.tagName).toBe("rect");
    expect(rect.getAttribute("fill")).toBe("#eef");
    expect(disk.getAttribute("fill")).toBe("#FFFFFF");
    expect(disk.getAttribute("stroke")).toBe("#808080");
    expect(disk.getAttribute("stroke-width")).toBe("1");
  });

  it("is transparent by default, has role=img and a title from alt", () => {
    const { svg } = mount([], { alt: "A sphere" });
    expect(svg().querySelector("rect")).toBeNull();
    expect(svg().getAttribute("role")).toBe("img");
    expect(svg().querySelector("title")!.textContent).toBe("A sphere");
  });
});

describe("great circles", () => {
  const line = (a: Vec3, b: Vec3) => [fp(0, a), fp(1, b), obj(2, "Line", [0, 1])];
  const strokes = (svg: SVGSVGElement) => art(svg).filter((e) => e.getAttribute("fill") === "none");

  it("draws an edge-on great circle as a diameter", () => {
    const [el] = strokes(mount(line([1, 0, 0], [0, 0, 1])).svg());
    expect(el.tagName).toBe("line");
    expect([attr(el, "y1"), attr(el, "y2")]).toEqual([C, C]);
    expect(Math.abs(attr(el, "x1") - attr(el, "x2"))).toBeCloseTo(2 * R, 5);
  });

  it("draws a face-on great circle as the silhouette", () => {
    const [el] = strokes(mount(line([1, 0, 0], [0, 1, 0])).svg());
    expect(el.tagName).toBe("ellipse");
    expect([attr(el, "rx"), attr(el, "ry"), attr(el, "cx"), attr(el, "cy")]).toEqual([R, R, C, C]);
    expect(opacity(el)).toBeNull();
  });

  it("splits at the silhouette: the back half is dropped, or dimmed with back-face", () => {
    const objs = line(norm(1, 0.3, 0.3), norm(0.2, 1, 0.1));
    const front = strokes(mount(objs, { azimuth: 40, elevation: 25 }).svg());
    expect(front).toHaveLength(1);
    expect(opacity(front[0])).toBeNull();
    const both = strokes(mount(objs, { azimuth: 40, elevation: 25, backFace: true }).svg());
    expect(both.map(opacity).sort()).toEqual(["0.3", null]);
    // Both halves meet on the silhouette.
    for (const p of both.flatMap(ends)) expect(radius(p)).toBeCloseTo(R, 1);
  });

  it("uses dashes and thickness from the metadata", () => {
    const { svg } = mount(line([1, 0, 0], [0, 1, 0]), undefined, { 2: { strokeStyle: "dashed", strokeThickness: "thick" } });
    const [el] = strokes(svg());
    expect(el.getAttribute("stroke-dasharray")).toBe("6 4");
    expect(el.getAttribute("stroke-width")).toBe("3");
  });
});

describe("segments", () => {
  const seg = (a: Vec3, b: Vec3) => [fp(0, a), fp(1, b), obj(2, "Segment", [0, 1])];
  const strokes = (svg: SVGSVGElement) => art(svg).filter((e) => e.getAttribute("fill") === "none");
  const view = { azimuth: 40, elevation: 25 };

  it("lies wholly in front: one full-opacity arc", () => {
    const [el, ...rest] = strokes(mount(seg(norm(0, 0.2, 1), norm(0.3, -0.1, 1)), view).svg());
    expect(rest).toHaveLength(0);
    expect(el.tagName).toBe("path");
    expect(opacity(el)).toBeNull();
  });

  it("wholly on the back is not drawn, or is dimmed with back-face", () => {
    const objs = seg(norm(0, 0.2, -1), norm(0.3, -0.1, -1));
    expect(strokes(mount(objs, view).svg())).toHaveLength(0);
    const dim = strokes(mount(objs, { ...view, backFace: true }).svg());
    expect(dim.map(opacity)).toEqual(["0.3"]);
  });

  it("crossing the silhouette is split: the front part is solid, the back part is hidden or dimmed", () => {
    const objs = seg(norm(0.3, 0.1, 1), norm(-0.1, 0.2, -1));
    const hidden = strokes(mount(objs, view).svg());
    expect(hidden).toHaveLength(1);
    expect(opacity(hidden[0])).toBeNull();
    expect(radius(ends(hidden[0])[1])).toBeCloseTo(R, 1); // ends on the silhouette
    const shown = strokes(mount(objs, { ...view, backFace: true }).svg());
    expect(shown.map(opacity)).toEqual([null, "0.3"]);
    expect(radius(ends(shown[1])[0])).toBeCloseTo(R, 1); // continues from the silhouette
  });

  it("edge-on, crossing the silhouette, is drawn as lines", () => {
    // In the Front view this segment of the equator crosses the silhouette at (1, 0, 0).
    const objs = seg(norm(1, 0, 0.3), norm(1, 0, -0.3));
    const only = strokes(mount(objs).svg());
    expect(only.map((e) => e.tagName)).toEqual(["line"]);
    expect(attr(only[0], "x2")).toBeCloseTo(C + R, 1);
    const both = strokes(mount(objs, { backFace: true }).svg());
    expect(both.map(opacity)).toEqual([null, "0.3"]);
  });

  it("whole segment on the silhouette (face-on) is drawn", () => {
    const front = strokes(mount(seg([1, 0, 0], norm(1, 1, 0))).svg());
    expect(front).toHaveLength(1);
  });
});

describe("circles", () => {
  const circle = (centre: Vec3, through: Vec3) => [fp(0, centre), fp(1, through), obj(2, "Circle", [0, 1])];
  const strokes = (svg: SVGSVGElement) => art(svg).filter((e) => e.getAttribute("fill") === "none");

  it("a circle about the viewer is a circle of radius sin(r) R", () => {
    const [el] = strokes(mount(circle([0, 0, 1], norm(1, 0, 1))).svg());
    expect(el.tagName).toBe("ellipse");
    expect(attr(el, "rx")).toBeCloseTo(R * Math.SQRT1_2, 1);
    expect(attr(el, "ry")).toBeCloseTo(R * Math.SQRT1_2, 1);
  });

  it("a circle wholly behind is hidden, or dimmed with back-face", () => {
    const objs = circle([0, 0, -1], norm(1, 0, -1));
    expect(strokes(mount(objs).svg())).toHaveLength(0);
    expect(strokes(mount(objs, { backFace: true }).svg()).map(opacity)).toEqual(["0.3"]);
  });

  it("a circle across the silhouette is split in two", () => {
    const objs = circle(norm(1, 0, 0.2), norm(1, 0.6, 0.2));
    expect(strokes(mount(objs).svg())).toHaveLength(1);
    expect(strokes(mount(objs, { backFace: true }).svg()).map(opacity).sort()).toEqual(["0.3", null]);
  });
});

describe("regions, angles and labels", () => {
  const tri = (z: number) => [fp(0, norm(0, 0, z)), fp(1, norm(0.5, 0, z)), fp(2, norm(0, 0.5, z)), obj(3, "Region", [], { pointIds: [0, 1, 2] })];

  it("a region is a translucent polygon, hidden or dimmed when all its vertices are behind", () => {
    const front = art(mount(tri(1)).svg()).filter((e) => e.tagName === "polygon");
    expect(front).toHaveLength(1);
    expect(front[0].getAttribute("fill-opacity")).toBe("0.3");
    expect(front[0].getAttribute("stroke")).toBe("none");
    expect(art(mount(tri(-1)).svg()).filter((e) => e.tagName === "polygon")).toHaveLength(0);
    const dim = art(mount(tri(-1), { backFace: true }).svg()).filter((e) => e.tagName === "polygon");
    expect(opacity(dim[0])).toBe("0.3");
  });

  it("an angle is a wedge at the vertex, with an outline", () => {
    const objs = [fp(0, norm(0.5, 0, 1)), fp(1, [0, 0, 1]), fp(2, norm(0, 0.5, 1)), obj(3, "Angle", [0, 1, 2])];
    const wedge = art(mount(objs).svg()).find((e) => e.tagName === "path")!;
    expect(wedge.getAttribute("fill-opacity")).toBe("0.3");
    expect(wedge.getAttribute("stroke-opacity")).toBe("0.7");
    expect(wedge.getAttribute("d")).toMatch(/^M 120\.00,120\.00 L /);
    // Clockwise as seen from outside, from the +x arm to the +y arm is the reflex angle (270 degrees)...
    expect(wedge.getAttribute("d")).toContain("A 25.00,25.00 0 1 1 ");
    // ...and the other way round it is the quarter turn.
    const swapped = [objs[0], objs[1], objs[2], obj(3, "Angle", [2, 1, 0])];
    expect(art(mount(swapped).svg()).find((e) => e.tagName === "path")!.getAttribute("d")).toContain("A 25.00,25.00 0 0 1 ");
    const back = objs.map((o, i) => (i < 3 ? { ...o, z: -(o.z as number) } : o));
    expect(art(mount(back).svg()).filter((e) => e.tagName === "path")).toHaveLength(0);
  });

  it("labels sit at the anchor plus the saved offset, only when the anchor is on the front", () => {
    const meta = { 0: { label: "A", labelVisible: true, labelOffsetX: 7, labelOffsetY: -5 } };
    const t = art(mount([fp(0, [0.6, 0, 0.8])], undefined, meta).svg()).find((e) => e.tagName === "text")!;
    expect(t.textContent).toBe("A");
    expect([attr(t, "x"), attr(t, "y")]).toEqual([C + 0.6 * R + 7, C - 5]);
    expect(t.getAttribute("font-size")).toBe("12");
    const back = mount([fp(0, [0, 0, -1])], { backFace: true }, meta);
    expect(art(back.svg()).some((e) => e.tagName === "text")).toBe(false);
    const hiddenLabel = mount([fp(0, [0.6, 0, 0.8])], undefined, { 0: { label: "A", labelVisible: false } });
    expect(art(hiddenLabel.svg()).some((e) => e.tagName === "text")).toBe(false);
  });

  it("a segment's label follows its saved position along it", () => {
    const objs = [fp(0, norm(1, 0, 0.001)), fp(1, norm(0, 1, 0.001)), obj(2, "Segment", [0, 1])];
    const meta = { 2: { label: "s", labelVisible: true, labelAnchorT: 0.5, labelOffsetX: 0, labelOffsetY: 0 } };
    const t = art(mount(objs, undefined, meta).svg()).find((e) => e.tagName === "text")!;
    expect(attr(t, "x")).toBeCloseTo(C + R * Math.SQRT1_2, 1);
    expect(attr(t, "y")).toBeCloseTo(C - R * Math.SQRT1_2, 1);
  });
});

describe("grid", () => {
  const grid = (svg: SVGSVGElement) => art(svg).filter((e) => e.getAttribute("stroke") === "#D9D9D9");

  it("is drawn by default (12 meridians and 5 parallels) and can be turned off", () => {
    const withGrid = grid(mount([], { grid: true }).svg());
    expect(withGrid.length).toBeGreaterThanOrEqual(17);
    expect(withGrid.every((e) => e.getAttribute("stroke-width") === "0.5")).toBe(true);
    expect(grid(mount([], { grid: false }).svg())).toHaveLength(0);
  });

  it("dims the back half to 0.15, with or without back-face", () => {
    const view = { grid: true, azimuth: 40, elevation: 25 };
    for (const backFace of [false, true]) {
      const lines = grid(mount([], { ...view, backFace }).svg());
      expect(lines.some((e) => opacity(e) === "0.15")).toBe(true);
      expect(lines.some((e) => opacity(e) === null)).toBe(true);
    }
  });
});

describe("pass order", () => {
  it("draws regions, angles, curves, points, then labels", () => {
    const objs = [
      fp(0, norm(0, 0, 1)), fp(1, norm(0.5, 0, 1)), fp(2, norm(0, 0.5, 1)),
      obj(3, "Region", [], { pointIds: [0, 1, 2] }), obj(4, "Angle", [1, 0, 2]), obj(5, "Line", [0, 1]),
    ];
    const meta = { 0: { label: "A", labelVisible: true } };
    const tags = art(mount(objs, undefined, meta).svg()).map((e) => e.tagName);
    expect(tags).toEqual(["polygon", "path", "line", "circle", "circle", "circle", "text"]);
  });
});
