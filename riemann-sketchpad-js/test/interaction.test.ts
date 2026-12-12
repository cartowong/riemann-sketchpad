import { beforeEach, describe, expect, it, vi } from "vitest";
import { art, attr, C, drag, hits, mount, pointer, R } from "./dom";
import { DiagramView } from "../src/view";
import { parseDiagram } from "../src/parse";
import { file, fp, norm, obj } from "./helpers";

beforeEach(() => {
  document.body.replaceChildren();
  // Not every DOM implementation has pointer capture; the real one is tested in browsers.
  if (!("setPointerCapture" in Element.prototype)) {
    Object.defineProperty(Element.prototype, "setPointerCapture", { value: vi.fn(), configurable: true });
  }
});

const I = { interactive: true };
const shown = (hit: Element) => hit.getAttribute("display") !== "none";
const dots = (svg: SVGSVGElement) => art(svg).filter((e) => e.tagName === "circle");
const sliders = (div: HTMLElement) => [...div.querySelectorAll<HTMLInputElement>("input[type=range]")];
const slide = (input: HTMLInputElement, value: number) => {
  input.value = String(value);
  input.dispatchEvent(new Event("input"));
};

describe("grabbing", () => {
  it("offers a grab target of radius 12 on each front-hemisphere free point only", () => {
    const { div } = mount([fp(0, [0.6, 0, 0.8]), fp(1, [0, 0, -1]), obj(2, "Midpoint", [0, 1])], I);
    const [a, b] = hits(div);
    expect(hits(div)).toHaveLength(2); // the midpoint is not draggable
    expect(a.getAttribute("r")).toBe("12");
    expect(a.style.touchAction).toBe("none");
    expect([attr(a, "cx"), attr(a, "cy")]).toEqual([C + 0.6 * R, C]);
    expect(shown(a)).toBe(true);
    expect(shown(b)).toBe(false);
  });

  it("static diagrams have no grab targets and no sliders", () => {
    const { div } = mount([fp(0, [0, 0, 1])]);
    expect(div.querySelectorAll("circle")).toHaveLength(2); // the disk and the point
    expect(sliders(div)).toHaveLength(0);
  });

  it("leaves out locked and hidden points", () => {
    const { div } = mount([fp(0, [0, 0, 1]), fp(1, [0, 0, 1])], I, { 0: { isLocked: true }, 1: { visible: false } });
    expect(hits(div)).toHaveLength(0);
  });

  it("a point that rotates to the back loses its grab target, and gets it again in front", () => {
    const { div, view } = mount([fp(0, [0, 0, 1])], I);
    view.setView(180, 0);
    expect(shown(hits(div)[0])).toBe(false);
    view.setView(0, 0);
    expect(shown(hits(div)[0])).toBe(true);
  });
});

describe("dragging a free point", () => {
  const scene = [fp(0, [0, 0, 1]), fp(1, norm(1, 0, 1)), obj(2, "Midpoint", [0, 1]), obj(3, "Segment", [0, 1])];

  it("moves the point and everything built from it", () => {
    const { div, svg } = mount(scene, I);
    drag(hits(div)[0], C - 0.6 * R, C - 0.2 * R);
    const [a, , mid] = dots(svg());
    expect([attr(a, "cx"), attr(a, "cy")]).toEqual([C - 0.6 * R, C - 0.2 * R]);
    const b = norm(1, 0, 1);
    const p = norm(-0.6, 0.2, Math.sqrt(1 - 0.4));
    const m = norm(p[0] + b[0], p[1] + b[1], p[2] + b[2]);
    expect(attr(mid, "cx")).toBeCloseTo(C + R * m[0], 1);
    expect(attr(mid, "cy")).toBeCloseTo(C - R * m[1], 1);
  });

  it("emits change with the position on the unit sphere", () => {
    const { div, changes } = mount(scene, I);
    drag(hits(div)[0], C - 0.6 * R, C - 0.2 * R);
    expect(changes).toHaveLength(1);
    const { id, x, y, z } = changes[0];
    expect(id).toBe(0);
    expect([x, y, z]).toEqual([expect.closeTo(-0.6, 9), expect.closeTo(0.2, 9), expect.closeTo(Math.sqrt(0.6), 9)]);
  });

  it("drags in the rotated view: the pointer picks the front point under it", () => {
    const { div, changes } = mount([fp(0, [1, 0, 0])], { ...I, azimuth: 90 });
    drag(hits(div)[0], C, C - 0.5 * R);
    // The view looks at +X, so the point under the pointer above the centre has y = 0.5 and x > 0.
    expect(changes[0].y).toBeCloseTo(0.5, 9);
    expect(changes[0].x).toBeCloseTo(Math.sqrt(0.75), 9);
  });

  it("clamps a drag past the silhouette to the silhouette, still on the front", () => {
    const { div, svg, changes } = mount([fp(0, [0, 0, 1])], I);
    drag(hits(div)[0], C + 5 * R, C);
    expect(changes[0].x).toBeCloseTo(1, 9);
    expect(changes[0].z).toBeGreaterThan(0);
    const dot = dots(svg())[0];
    expect(attr(dot, "cx")).toBeCloseTo(C + R, 1);
    expect(shown(hits(div)[0])).toBe(true); // can be grabbed again
    drag(hits(div)[0], C + 3 * R, C - 4 * R);
    expect([attr(dots(svg())[0], "cx"), attr(dots(svg())[0], "cy")]).toEqual([C + 0.6 * R, C - 0.8 * R]);
  });

  it("ignores moves with no drag, after release, from another pointer, and from a secondary button", () => {
    const { div, changes } = mount(scene, I);
    const hit = hits(div)[0];
    pointer(hit, "pointermove", C, C - 0.3 * R);
    drag(hit, C - 0.6 * R, C);
    pointer(hit, "pointermove", C, C + 0.3 * R);
    pointer(hit, "pointerdown", attr(hit, "cx"), attr(hit, "cy"), { id: 1 });
    pointer(hit, "pointermove", C, C + 0.3 * R, { id: 2 });
    pointer(hit, "pointerup", C, C, { id: 1 });
    pointer(hit, "pointerdown", attr(hit, "cx"), attr(hit, "cy"), { button: 2 });
    pointer(hit, "pointermove", C, C + 0.3 * R);
    expect(changes).toHaveLength(1);
  });

  it("keeps the dragged point while the camera turns, and reset restores the saved positions", () => {
    const { div, svg, view } = mount(scene, I);
    drag(hits(div)[0], C - 0.6 * R, C);
    view.setView(10, 0);
    expect(attr(dots(svg())[0], "cx")).not.toBe(C);
    view.reset();
    const a = dots(svg())[0];
    expect([attr(a, "cx"), attr(a, "cy")]).toEqual([C, C]);
  });
});

describe("dragging a point on a curve", () => {
  // The great circle through (1,0,0) and (0,1,-1): its points are (cos t, sin t / sqrt2, -sin t / sqrt2),
  // in front when sin t < 0. The point starts at t = -1.
  const scene = [fp(0, [1, 0, 0]), fp(1, norm(0, 1, -1)), obj(2, "Line", [0, 1]), obj(3, "FreePointOnLine", [2], { t: -1 })];

  it("slides along the parent", () => {
    const { div, svg, changes } = mount(scene, I);
    drag(hits(div)[2], C, C + 0.5 * R); // looks at (0, -0.5, 0.866), whose nearest point on the curve is t = -pi/2
    expect(changes).toHaveLength(1);
    expect([changes[0].x, changes[0].y, changes[0].z]).toEqual([expect.closeTo(0, 9), expect.closeTo(-Math.SQRT1_2, 9), expect.closeTo(Math.SQRT1_2, 9)]);
    const dot = dots(svg())[0];
    expect(attr(dot, "cy")).toBeCloseTo(C + R * Math.SQRT1_2, 1);
  });

  it("ignores a move whose nearest point on the parent is on the back hemisphere", () => {
    const { div, svg, changes } = mount(scene, I);
    const before = dots(svg())[0].getAttribute("cy");
    // Looks at (0, 0.866, 0.5), whose nearest point on the curve is (0, 0.707, -0.707), behind the sphere.
    drag(hits(div)[2], C, C - 0.866 * R);
    expect(changes).toHaveLength(0);
    expect(dots(svg())[0].getAttribute("cy")).toBe(before);
  });
});

describe("sliders", () => {
  it("shows an Azimuth and an Elevation slider in interactive mode, with the app's ranges and labels", () => {
    const { div } = mount([fp(0, [0, 0, 1])], { ...I, azimuth: 30, elevation: -10 });
    const [az, el] = sliders(div);
    expect([az.min, az.max, az.step, az.value]).toEqual(["-180", "180", "1", "30"]);
    expect([el.min, el.max, el.step, el.value]).toEqual(["-90", "90", "1", "-10"]);
    expect(az.parentElement!.textContent).toBe("Azimuth: 30°");
    expect(el.parentElement!.textContent).toBe("Elevation: -10°");
  });

  it("turns the view live and fires view on every input", () => {
    const { div, svg, views } = mount([fp(0, norm(1, 0, 1))], I);
    const [az, el] = sliders(div);
    expect(attr(dots(svg())[0], "cx")).toBeCloseTo(C + R * Math.SQRT1_2, 1);
    slide(az, 45);
    expect([attr(dots(svg())[0], "cx"), attr(dots(svg())[0], "cy")]).toEqual([C, C]);
    expect(views).toEqual([{ azimuth: 45, elevation: 0 }]);
    slide(el, 20);
    slide(az, 46);
    expect(views.slice(1)).toEqual([{ azimuth: 45, elevation: 20 }, { azimuth: 46, elevation: 20 }]);
    expect(az.parentElement!.textContent).toBe("Azimuth: 46°");
  });
});

describe("setView", () => {
  it("clamps out-of-range angles and warns about a non-number, reading it as 0", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { div, view, views } = mount([], I);
    view.setView(500, -500);
    expect(views).toEqual([{ azimuth: 180, elevation: -90 }]);
    expect(warn).not.toHaveBeenCalled();
    view.setView("north", 10);
    expect(views[1]).toEqual({ azimuth: 0, elevation: 10 });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(sliders(div)[0].value).toBe("0");
    warn.mockRestore();
  });

  it("starts at the file's viewport; options override it per value; reset() returns to that start", () => {
    const at = (opts: Record<string, number>) => {
      const div = document.createElement("div");
      document.body.append(div);
      const view = new DiagramView(div, parseDiagram(file([fp(0, [0, 0, 1])], {}, { viewport: { azimuth: 30, elevation: 20 } })), { interactive: true, ...opts });
      return view;
    };
    expect(at({}).camera).toEqual({ azimuth: 30, elevation: 20 });
    const mixed = at({ azimuth: 50 });
    expect(mixed.camera).toEqual({ azimuth: 50, elevation: 20 });
    mixed.setView(-10, -10);
    mixed.reset();
    expect(mixed.camera).toEqual({ azimuth: 50, elevation: 20 });
  });

  it("does not fire view when nothing changes", () => {
    const { view, views } = mount([], { azimuth: 20 });
    view.setView(20, 0);
    expect(views).toEqual([]);
  });
});
