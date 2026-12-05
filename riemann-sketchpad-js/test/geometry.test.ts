import { describe, expect, it } from "vitest";
import { computeAll, parameterFromPosition } from "../src/geometry";
import type { Vec3 } from "../src/types";
import { fp, load, norm, obj, point } from "./helpers";

const near = (a: Vec3 | undefined, b: Vec3) => {
  expect(a).toBeDefined();
  b.forEach((v, i) => expect(a![i]).toBeCloseTo(v, 9));
};

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];

describe("construction rules", () => {
  it("midpoint of two points is the point halfway along the shorter arc", () => {
    const { computed } = load([fp(0, X), fp(1, Y), obj(2, "Midpoint", [0, 1])]);
    near(point(computed[2]), norm(1, 1, 0));
  });

  it("midpoint of antipodal points is undefined", () => {
    const { computed } = load([fp(0, X), fp(1, [-1, 0, 0]), obj(2, "Midpoint", [0, 1])]);
    expect(computed[2].defined).toBe(false);
  });

  it("line and segment through two points have the plane normal p1 x p2", () => {
    const { computed } = load([fp(0, X), fp(1, Y), obj(2, "Line", [0, 1]), obj(3, "Segment", [0, 1])]);
    expect(computed[2]).toMatchObject({ kind: "geodesic", geodesicType: "line", nx: 0, ny: 0, nz: 1, x1: 1, y2: 1 });
    expect(computed[3]).toMatchObject({ kind: "geodesic", geodesicType: "segment", nz: 1 });
  });

  it("a line through antipodal or identical points is undefined", () => {
    const { computed } = load([fp(0, X), fp(1, [-1, 0, 0]), fp(2, X), obj(3, "Line", [0, 1]), obj(4, "Segment", [0, 2])]);
    expect(computed[3].defined).toBe(false);
    expect(computed[4].defined).toBe(false);
  });

  it("reflection across a geodesic mirrors through its plane", () => {
    const { computed } = load([fp(0, X), fp(1, Y), obj(2, "Line", [0, 1]), fp(3, norm(1, 1, 1)), obj(4, "ReflectionPoint", [3, 2])]);
    near(point(computed[4]), norm(1, 1, -1));
  });

  it("perpendicular line through a point off the geodesic passes through its foot", () => {
    const { computed } = load([fp(0, X), fp(1, Y), obj(2, "Line", [0, 1]), fp(3, norm(1, 1, 1)), obj(4, "PerpendicularLine", [3, 2])]);
    const g = computed[4];
    expect(g).toMatchObject({ kind: "geodesic", geodesicType: "line" });
    if (g.defined && g.kind === "geodesic") {
      near([g.x2, g.y2, g.z2], norm(1, 1, 0));
      near([g.nx, g.ny, g.nz], norm(-1, 1, 0));
    }
  });

  it("perpendicular line through a point on the geodesic goes towards the parent's pole", () => {
    const { computed } = load([fp(0, X), fp(1, Y), obj(2, "Line", [0, 1]), fp(3, norm(1, 1, 0)), obj(4, "PerpendicularLine", [3, 2])]);
    const g = computed[4];
    if (g.defined && g.kind === "geodesic") near([g.x2, g.y2, g.z2], Z);
    else throw new Error("expected a geodesic");
  });

  it("perpendicular line through the pole of the geodesic is undefined", () => {
    const { computed } = load([fp(0, X), fp(1, Y), obj(2, "Line", [0, 1]), fp(3, Z), obj(4, "PerpendicularLine", [3, 2])]);
    expect(computed[4].defined).toBe(false);
  });

  it("circle radius is the arc from centre to radius point; antipodal is undefined", () => {
    const { computed } = load([fp(0, X), fp(1, Y), fp(2, [-1, 0, 0]), obj(3, "Circle", [0, 1]), obj(4, "Circle", [0, 2])]);
    expect(computed[3]).toMatchObject({ kind: "circle", cx: 1, radius: Math.PI / 2 });
    expect(computed[4].defined).toBe(false);
  });

  it("angle is clockwise from the first arm to the third as seen from outside, in [0, 2pi)", () => {
    const { computed } = load([
      fp(0, norm(1, 0, 1)), fp(1, Z), fp(2, norm(0, 1, 1)), obj(3, "Angle", [0, 1, 2]), obj(4, "Angle", [2, 1, 0]),
    ]);
    const measure = (i: number) => (computed[i].defined && computed[i].kind === "angle" ? (computed[i] as { measure: number }).measure : NaN);
    expect(measure(3) + measure(4)).toBeCloseTo(2 * Math.PI, 9);
    expect(Math.min(measure(3), measure(4))).toBeCloseTo(Math.PI / 2, 9);
    expect(measure(4)).toBeCloseTo(Math.PI / 2, 9); // (A, V, C) = (+y side, V, +x side) turns clockwise by 90 degrees
  });

  it("angle is undefined when an arm points along the vertex or its antipode", () => {
    const { computed } = load([fp(0, Z), fp(1, Z), fp(2, X), obj(3, "Angle", [0, 1, 2]), fp(4, [0, 0, -1]), obj(5, "Angle", [4, 1, 2])]);
    expect(computed[3].defined).toBe(false);
    expect(computed[5].defined).toBe(false);
  });

  it("region area is the spherical excess; an octant has area pi/2", () => {
    const { computed } = load([fp(0, X), fp(1, Y), fp(2, Z), { id: 3, type: "Region", pointIds: [0, 1, 2] }]);
    expect(computed[3]).toMatchObject({ kind: "region", defined: true });
    expect((computed[3] as { area: number }).area).toBeCloseTo(Math.PI / 2, 9);
  });

  it("a region with a repeated vertex has area 0", () => {
    const { computed } = load([fp(0, X), fp(1, Y), { id: 2, type: "Region", pointIds: [0, 1, 0] }]);
    expect((computed[2] as { area: number }).area).toBe(0);
  });
});

describe("intersections", () => {
  const base = [fp(0, X), fp(1, norm(1, 0, 1)), fp(2, Y), fp(3, norm(0, 1, 1)), obj(4, "Line", [0, 1]), obj(5, "Line", [2, 3])];

  it("two great circles meet at antipodal points, one per sign", () => {
    const { computed } = load([...base, obj(6, "GeodesicGeodesicIntersection", [4, 5], { sign: 1 }), obj(7, "GeodesicGeodesicIntersection", [4, 5], { sign: -1 })]);
    const a = point(computed[6])!;
    const b = point(computed[7])!;
    near(a, [-b[0], -b[1], -b[2]]);
    expect(Math.abs(a[2])).toBeCloseTo(1, 9);
  });

  it("sign 1 is the intersection along n1 x n2 and sign -1 its antipode", () => {
    const { computed } = load([
      ...base, obj(6, "GeodesicGeodesicIntersection", [4, 5], { sign: 1 }), obj(7, "GeodesicGeodesicIntersection", [4, 5], { sign: -1 }),
    ]);
    // line 4 has normal (0, -1, 0) and line 5 has normal (1, 0, 0), so n1 x n2 = (0, 0, 1)
    near(point(computed[6]), Z);
    near(point(computed[7]), [0, 0, -1]);
  });

  it("a sign other than 1 or -1 is undefined", () => {
    const { computed } = load([...base, obj(6, "GeodesicGeodesicIntersection", [4, 5], { sign: 0 })]);
    expect(computed[6].defined).toBe(false);
  });

  it("the same great circle has no single intersection", () => {
    const { computed } = load([...base, obj(6, "Line", [0, 1]), obj(7, "GeodesicGeodesicIntersection", [4, 6], { sign: 1 })]);
    expect(computed[7].defined).toBe(false);
  });

  it("a segment keeps only an intersection that lies on its arc", () => {
    const { computed } = load([
      fp(0, X), fp(1, norm(1, 0, 1)), fp(2, Y), fp(3, norm(0, 1, 1)), obj(4, "Segment", [0, 1]), obj(5, "Line", [2, 3]),
      obj(6, "GeodesicGeodesicIntersection", [4, 5], { sign: 1 }), obj(7, "GeodesicGeodesicIntersection", [4, 5], { sign: -1 }),
    ]);
    expect(computed[6].defined || computed[7].defined).toBe(false); // the meeting points (0,0,+-1) are off the arc from +x to (1,0,1)
  });

  it("a geodesic meets a small circle in two points, and not at all when they miss", () => {
    const { computed } = load([
      fp(0, X), fp(1, Y), obj(2, "Line", [0, 1]), fp(3, norm(0, 1, 1)), fp(4, norm(1, 1, 0)), obj(5, "Circle", [3, 4]),
      obj(6, "GeodesicCircleIntersection", [2, 5], { sign: 1 }), obj(7, "GeodesicCircleIntersection", [2, 5], { sign: -1 }),
      fp(8, norm(0, 0.5, 1)), obj(9, "Circle", [3, 8]), obj(10, "GeodesicCircleIntersection", [2, 9], { sign: 1 }),
    ]);
    const a = point(computed[6])!;
    const b = point(computed[7])!;
    for (const p of [a, b]) {
      expect(p[2]).toBeCloseTo(0, 9); // on the equator
      expect(p[1] * Math.SQRT1_2 + p[2] * Math.SQRT1_2).toBeCloseTo(0.5, 9); // 60 degrees from the centre
    }
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(0.1);
    expect(computed[10].defined).toBe(false);
  });

  it("two small circles meet in two points that are on both", () => {
    const { computed } = load([
      fp(0, X), fp(1, norm(1, 0, Math.sqrt(3))), fp(2, Y), fp(3, norm(1, 1, 0)), obj(4, "Circle", [0, 1]), obj(5, "Circle", [2, 3]),
      obj(6, "CircleCircleIntersection", [4, 5], { sign: 1 }), obj(7, "CircleCircleIntersection", [4, 5], { sign: -1 }),
    ]);
    const a = point(computed[6])!;
    const b = point(computed[7])!;
    expect(a[2]).toBeCloseTo(-b[2], 9);
    for (const p of [a, b]) {
      expect(p[0]).toBeCloseTo(0.5, 9); // 60 degrees from +x
      expect(p[1]).toBeCloseTo(Math.SQRT1_2, 9); // 45 degrees from +y
      expect(Math.abs(p[2])).toBeCloseTo(0.5, 9);
    }
  });
});

describe("undefined propagation", () => {
  it("dependants of an undefined object are undefined, and a missing or later parent counts as undefined", () => {
    const { computed } = load([
      fp(0, X), fp(1, [-1, 0, 0]), obj(2, "Line", [0, 1]), obj(3, "FreePointOnLine", [2], { t: 1 }), obj(4, "Midpoint", [3, 0]),
      obj(5, "Line", [4, 0]), obj(6, "Midpoint", [0, 9]), obj(7, "Midpoint", [0, 8]), fp(8, Y),
    ]);
    expect(computed.slice(2, 8).map((c) => c.defined)).toEqual([false, false, false, false, false, false]);
  });
});

describe("free data", () => {
  it("overrides the saved values of free objects", () => {
    const d = load([fp(0, X), fp(1, Y), obj(2, "Midpoint", [0, 1])]).diagram;
    near(point(computeAll(d.objects, new Map([[0, [0, 0, 1]]]))[2]), norm(0, 1, 1));
  });

  it("points on a segment interpolate along the arc and on a line go round the whole great circle", () => {
    const d = load([
      fp(0, X), fp(1, Y), obj(2, "Segment", [0, 1]), obj(3, "FreePointOnSegment", [2], { t: 0.5 }),
      obj(4, "Line", [0, 1]), obj(5, "FreePointOnLine", [4], { t: Math.PI }),
    ]).diagram;
    const c = computeAll(d.objects);
    near(point(c[3]), norm(1, 1, 0));
    near(point(c[5]), [-1, 0, 0]);
  });

  it("a point on a circle stays on the circle", () => {
    const { computed } = load([fp(0, norm(1, 2, 3)), fp(1, norm(-1, 1, 2)), obj(2, "Circle", [0, 1]), obj(3, "FreePointOnCircle", [2], { theta: 1 })]);
    const c = computed[2];
    const p = point(computed[3])!;
    if (!c.defined || c.kind !== "circle") throw new Error("expected a circle");
    expect(p[0] * c.cx + p[1] * c.cy + p[2] * c.cz).toBeCloseTo(c.cosRadius, 9);
    expect(Math.hypot(...p)).toBeCloseTo(1, 9);
  });
});

describe("dragging", () => {
  it("parameterFromPosition inverts the parameter of a point on a line, a segment and a circle", () => {
    const { diagram, computed } = load([
      fp(0, norm(1, 2, 3)), fp(1, norm(-1, 1, 2)), obj(2, "Line", [0, 1]), obj(3, "FreePointOnLine", [2], { t: 4 }),
      obj(4, "Segment", [0, 1]), obj(5, "FreePointOnSegment", [4], { t: 0.3 }),
      obj(6, "Circle", [0, 1]), obj(7, "FreePointOnCircle", [6], { theta: 5 }),
    ]);
    const back = (i: number, parent: number) => parameterFromPosition(diagram.objects[i].type, computed[parent], point(computed[i])!);
    expect(back(3, 2)).toBeCloseTo(4, 9);
    expect(back(5, 4)).toBeCloseTo(0.3, 9);
    expect(back(7, 6)).toBeCloseTo(5, 9);
  });

  it("on a line the parameter is the projection of the position onto the great circle, in [0, 2pi)", () => {
    const { computed } = load([fp(0, X), fp(1, Y), obj(2, "Line", [0, 1])]);
    expect(parameterFromPosition("FreePointOnLine", computed[2], norm(1, -1, 5))).toBeCloseTo(1.75 * Math.PI, 9);
  });

  it("on a segment the parameter is the arc fraction from the first end, clamped to at most 1", () => {
    const { computed } = load([fp(0, X), fp(1, Y), obj(2, "Segment", [0, 1])]);
    expect(parameterFromPosition("FreePointOnSegment", computed[2], X)).toBe(0);
    expect(parameterFromPosition("FreePointOnSegment", computed[2], norm(1, 1, 0))).toBeCloseTo(0.5, 9);
    expect(parameterFromPosition("FreePointOnSegment", computed[2], [-1, 0, 0])).toBe(1);
  });

  it("is undefined when the parent is undefined or of the wrong kind", () => {
    const { computed } = load([fp(0, X), fp(1, [-1, 0, 0]), obj(2, "Line", [0, 1]), obj(3, "Midpoint", [0, 0])]);
    expect(parameterFromPosition("FreePointOnLine", computed[2], X)).toBeUndefined();
    expect(parameterFromPosition("FreePointOnCircle", computed[3], X)).toBeUndefined();
  });
});
