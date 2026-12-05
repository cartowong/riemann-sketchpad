import type { Computed, DefinedOf, FreeValues, Kind, ObjectDef, Vec3 } from "./types";

export const EPS = 1e-10;

function kindOf(type: ObjectDef["type"]): Kind {
  switch (type) {
    case "Line": case "Segment": case "PerpendicularLine": return "geodesic";
    case "Circle": return "circle";
    case "Angle": return "angle";
    case "Region": return "region";
    default: return "point";
  }
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
const length = (a: Vec3) => Math.sqrt(dot(a, a));
const clamp1 = (d: number) => Math.min(1, Math.max(-1, d));
const distance = (a: Vec3, b: Vec3) => Math.acos(clamp1(dot(a, b)));
const isAntipodal = (a: Vec3, b: Vec3) => dot(a, b) < -1 + EPS;

function unit(v: Vec3): Vec3 | null {
  const len = length(v);
  return len < EPS ? null : [v[0] / len, v[1] / len, v[2] / len];
}

/** The unit vector along the component of q perpendicular to p, or null when q is along p. */
function tangent(p: Vec3, q: Vec3): Vec3 | null {
  const d = dot(q, p);
  return unit([q[0] - d * p[0], q[1] - d * p[1], q[2] - d * p[2]]);
}

export function slerp(a: Vec3, b: Vec3, t: number): Vec3 {
  const omega = Math.acos(clamp1(dot(a, b)));
  if (omega < EPS) return a;
  const s = Math.sin(omega);
  const ka = Math.sin((1 - t) * omega) / s;
  const kb = Math.sin(t * omega) / s;
  return [ka * a[0] + kb * b[0], ka * a[1] + kb * b[1], ka * a[2] + kb * b[2]];
}

const point = (x: number, y: number, z: number): Computed => ({ defined: true, kind: "point", x, y, z });

const geodesic = (
  geodesicType: "line" | "segment", n: Vec3, p1: Vec3, p2: Vec3,
): Computed => ({
  defined: true, kind: "geodesic", geodesicType,
  nx: n[0], ny: n[1], nz: n[2], x1: p1[0], y1: p1[1], z1: p1[2], x2: p2[0], y2: p2[1], z2: p2[2],
});

const pos = (p: DefinedOf<"point">): Vec3 => [p.x, p.y, p.z];
const normal = (g: DefinedOf<"geodesic">): Vec3 => [g.nx, g.ny, g.nz];
const end1 = (g: DefinedOf<"geodesic">): Vec3 => [g.x1, g.y1, g.z1];
const end2 = (g: DefinedOf<"geodesic">): Vec3 => [g.x2, g.y2, g.z2];
const center = (c: DefinedOf<"circle">): Vec3 => [c.cx, c.cy, c.cz];

/** An orthonormal frame (e1, e2) in the tangent plane at the circle's centre, as the app builds it. */
export function circleFrame(c: Vec3): [Vec3, Vec3] {
  const ref: Vec3 = Math.abs(c[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const d = dot(ref, c);
  const r: Vec3 = [ref[0] - d * c[0], ref[1] - d * c[1], ref[2] - d * c[2]];
  const len = length(r);
  const e1: Vec3 = [r[0] / len, r[1] / len, r[2] / len];
  return [e1, cross(c, e1)];
}

/** Candidate points a·P = d1 and b·P = d2 on the unit sphere: none, or two (the root with the larger parameter first). */
function twoPlanesSphere(a: Vec3, d1: number, b: Vec3, d2: number): Vec3[] {
  const d = cross(a, b);
  const dLen2 = dot(d, d);
  if (dLen2 < EPS * EPS) return [];
  const aDotB = dot(a, b);
  const aDotA = dot(a, a);
  const bDotB = dot(b, b);
  const det = aDotA * bDotB - aDotB * aDotB;
  if (Math.abs(det) < EPS) return [];
  const lambda = (d1 * bDotB - d2 * aDotB) / det;
  const mu = (d2 * aDotA - d1 * aDotB) / det;
  const p0: Vec3 = [lambda * a[0] + mu * b[0], lambda * a[1] + mu * b[1], lambda * a[2] + mu * b[2]];
  const B = 2 * dot(p0, d);
  const disc = B * B - 4 * dLen2 * (dot(p0, p0) - 1);
  if (disc < 0) return []; // tangent counts as no intersection, as in the app
  const root = Math.sqrt(disc);
  const t1 = (-B + root) / (2 * dLen2);
  const t2 = (-B - root) / (2 * dLen2);
  return [
    [p0[0] + t1 * d[0], p0[1] + t1 * d[1], p0[2] + t1 * d[2]],
    [p0[0] + t2 * d[0], p0[1] + t2 * d[1], p0[2] + t2 * d[2]],
  ];
}

/** Picks the candidate for `sign` (+1 or -1) by its side of n1 x n2, as the app does; undefined for any other sign. */
function selectBySign(candidates: Vec3[], n1: Vec3, n2: Vec3, sign: number): Vec3 | undefined {
  if (candidates.length !== 2) return undefined;
  const ref = unit(cross(n1, n2)) ?? [1, 0, 0];
  const [c1, c2] = candidates;
  const [plus, minus] = dot(c1, ref) >= 0 ? [c1, c2] : [c2, c1];
  return sign === 1 ? plus : sign === -1 ? minus : undefined;
}

/** True when p lies on the shorter arc between the geodesic's two defining positions. */
function onArc(p: Vec3, g: DefinedOf<"geodesic">): boolean {
  return Math.abs(distance(end1(g), p) + distance(p, end2(g)) - distance(end1(g), end2(g))) < 1e-6;
}

function arcOk(p: Vec3, g: DefinedOf<"geodesic">): boolean {
  return g.geodesicType !== "segment" || onArc(p, g);
}

/**
 * Computes every object from the free data, in ascending id order.
 * `free` holds the current values; objects missing from it use their saved values.
 * A parent that is missing or has a larger id counts as undefined.
 */
export function computeAll(objects: ObjectDef[], free?: FreeValues): Computed[] {
  const byId = new Map<number, Computed>();
  const result: Computed[] = [];

  const pt = (id: number) => {
    const c = byId.get(id);
    return c?.defined && c.kind === "point" ? c : undefined;
  };
  const geo = (id: number) => {
    const c = byId.get(id);
    return c?.defined && c.kind === "geodesic" ? c : undefined;
  };
  const circ = (id: number) => {
    const c = byId.get(id);
    return c?.defined && c.kind === "circle" ? c : undefined;
  };

  for (const o of objects) {
    let c: Computed = { defined: false, kind: kindOf(o.type) };
    const v = free?.get(o.id);

    switch (o.type) {
      case "FreePoint":
        c = point(v?.[0] ?? o.x, v?.[1] ?? o.y, v?.[2] ?? o.z);
        break;
      case "FreePointOnLine": {
        const g = geo(o.parent);
        if (!g) break;
        const p1 = end1(g);
        const b = cross(normal(g), p1);
        const t = v?.[0] ?? o.t;
        const [ct, st] = [Math.cos(t), Math.sin(t)];
        c = point(p1[0] * ct + b[0] * st, p1[1] * ct + b[1] * st, p1[2] * ct + b[2] * st);
        break;
      }
      case "FreePointOnSegment": {
        const g = geo(o.parent);
        if (!g) break;
        const p = slerp(end1(g), end2(g), v?.[0] ?? o.t);
        c = point(p[0], p[1], p[2]);
        break;
      }
      case "FreePointOnCircle": {
        const k = circ(o.parent);
        if (!k) break;
        const theta = v?.[0] ?? o.theta;
        const [e1, e2] = circleFrame(center(k));
        const sinR = Math.sin(k.radius);
        const [ct, st] = [Math.cos(theta), Math.sin(theta)];
        c = point(
          k.cx * k.cosRadius + sinR * (e1[0] * ct + e2[0] * st),
          k.cy * k.cosRadius + sinR * (e1[1] * ct + e2[1] * st),
          k.cz * k.cosRadius + sinR * (e1[2] * ct + e2[2] * st),
        );
        break;
      }
      case "Midpoint": {
        const a = pt(o.parents[0]);
        const b = pt(o.parents[1]);
        if (!a || !b) break;
        const m = unit([a.x + b.x, a.y + b.y, a.z + b.z]);
        if (m) c = point(m[0], m[1], m[2]);
        break;
      }
      case "ReflectionPoint": {
        const p = pt(o.parents[0]);
        const g = geo(o.parents[1]);
        if (!p || !g) break;
        const n = normal(g);
        const d = dot(pos(p), n);
        c = point(p.x - 2 * d * n[0], p.y - 2 * d * n[1], p.z - 2 * d * n[2]);
        break;
      }
      case "Line":
      case "Segment": {
        const a = pt(o.parents[0]);
        const b = pt(o.parents[1]);
        if (!a || !b || isAntipodal(pos(a), pos(b))) break;
        const n = unit(cross(pos(a), pos(b)));
        if (n) c = geodesic(o.type === "Line" ? "line" : "segment", n, pos(a), pos(b));
        break;
      }
      case "PerpendicularLine": {
        const p = pt(o.parents[0]);
        const g = geo(o.parents[1]);
        if (!p || !g) break;
        const n = normal(g);
        const P = pos(p);
        const d = dot(P, n);
        const foot = unit([P[0] - d * n[0], P[1] - d * n[1], P[2] - d * n[2]]);
        if (!foot) break; // P is a pole of the geodesic
        // On the geodesic itself the foot is P, so the parent's pole is the second position.
        const second = distance(P, foot) < EPS ? n : foot;
        const normalOut = unit(cross(P, second));
        if (normalOut) c = geodesic("line", normalOut, P, second);
        break;
      }
      case "Circle": {
        const a = pt(o.parents[0]);
        const b = pt(o.parents[1]);
        if (!a || !b) break;
        const d = clamp1(dot(pos(a), pos(b)));
        if (d < -1 + EPS) break;
        c = { defined: true, kind: "circle", cx: a.x, cy: a.y, cz: a.z, radius: Math.acos(d), cosRadius: d };
        break;
      }
      case "Angle": {
        const a = pt(o.parents[0]);
        const vtx = pt(o.parents[1]);
        const e = pt(o.parents[2]);
        if (!a || !vtx || !e) break;
        const V = pos(vtx);
        const tA = tangent(V, pos(a));
        const tC = tangent(V, pos(e));
        if (!tA || !tC) break;
        const angle = Math.atan2(-dot(cross(tA, tC), V), clamp1(dot(tA, tC)));
        c = {
          defined: true, kind: "angle", vx: V[0], vy: V[1], vz: V[2],
          ax: tA[0], ay: tA[1], az: tA[2], cx: tC[0], cy: tC[1], cz: tC[2],
          measure: angle < 0 ? angle + 2 * Math.PI : angle,
        };
        break;
      }
      case "Region": {
        const points: Vec3[] = [];
        for (const id of o.pointIds) {
          const p = pt(id);
          if (!p) break;
          points.push(pos(p));
        }
        if (points.length === o.pointIds.length) c = { defined: true, kind: "region", points, area: regionArea(points) };
        break;
      }
      case "GeodesicGeodesicIntersection": {
        const g1 = geo(o.parents[0]);
        const g2 = geo(o.parents[1]);
        if (!g1 || !g2) break;
        const n = unit(cross(normal(g1), normal(g2)));
        if (!n) break; // the same great circle
        const p = selectBySign([n, [-n[0], -n[1], -n[2]]], normal(g1), normal(g2), o.sign);
        if (p && arcOk(p, g1) && arcOk(p, g2)) c = point(p[0], p[1], p[2]);
        break;
      }
      case "GeodesicCircleIntersection": {
        const g = geo(o.parents[0]);
        const k = circ(o.parents[1]);
        if (!g || !k) break;
        const p = selectBySign(twoPlanesSphere(normal(g), 0, center(k), k.cosRadius), normal(g), center(k), o.sign);
        if (p && arcOk(p, g)) c = point(p[0], p[1], p[2]);
        break;
      }
      case "CircleCircleIntersection": {
        const k1 = circ(o.parents[0]);
        const k2 = circ(o.parents[1]);
        if (!k1 || !k2) break;
        const p = selectBySign(
          twoPlanesSphere(center(k1), k1.cosRadius, center(k2), k2.cosRadius), center(k1), center(k2), o.sign,
        );
        if (p) c = point(p[0], p[1], p[2]);
        break;
      }
    }
    byId.set(o.id, c);
    result.push(c);
  }
  return result;
}

/** The area as the app measures it: the absolute spherical excess, or 0 when a vertex is on the line through its neighbours' tangents. */
function regionArea(points: Vec3[]): number {
  const n = points.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const cur = points[i];
    const tPrev = tangent(cur, points[(i + n - 1) % n]);
    const tNext = tangent(cur, points[(i + 1) % n]);
    if (!tPrev || !tNext) return 0;
    sum += Math.acos(clamp1(dot(tPrev, tNext)));
  }
  return Math.abs(sum - (n - 2) * Math.PI);
}

/**
 * The parameter a semi-free point takes when dragged to position p (a point on the sphere): the angle t
 * on a line (in [0, 2pi)), the fraction t in [0, 1] on a segment, the angle theta on a circle (in [0, 2pi)).
 * Undefined when the parent is not a defined geodesic or circle of the right kind.
 */
export function parameterFromPosition(type: ObjectDef["type"], parent: Computed, p: Vec3): number | undefined {
  if (!parent.defined) return undefined;
  if (type === "FreePointOnCircle") {
    if (parent.kind !== "circle") return undefined;
    const [e1, e2] = circleFrame(center(parent));
    const theta = Math.atan2(dot(p, e2), dot(p, e1));
    return theta < 0 ? theta + 2 * Math.PI : theta;
  }
  if (parent.kind !== "geodesic") return undefined;
  if (type === "FreePointOnLine") {
    const p1 = end1(parent);
    const t = Math.atan2(dot(p, cross(normal(parent), p1)), dot(p, p1));
    return t < 0 ? t + 2 * Math.PI : t;
  }
  if (type === "FreePointOnSegment") {
    const d = distance(end1(parent), end2(parent));
    return d < EPS ? 0 : Math.min(1, Math.max(0, distance(end1(parent), p) / d));
  }
  return undefined;
}
