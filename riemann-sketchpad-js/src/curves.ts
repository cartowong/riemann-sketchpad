import { project } from "./camera";
import type { Mat } from "./camera";
import type { Vec3 } from "./types";

/** Where the sphere disk is on the page: centre and radius in CSS pixels. */
export interface Disk {
  cx: number;
  cy: number;
  r: number;
}

/** One SVG element of a curve. `back` pieces lie on the back hemisphere. */
export interface Piece {
  tag: "line" | "ellipse" | "path";
  attrs: Record<string, string | number>;
  back: boolean;
}

interface Ellipse {
  cx: number;
  cy: number;
  major: number;
  minor: number;
  /** The app's rotation angle in radians (atan2(npx, -npy)). */
  rot: number;
}

const f = (n: number) => n.toFixed(2);
const sx = (d: Disk, px: number) => d.cx + d.r * px;
const sy = (d: Disk, py: number) => d.cy - d.r * py;
/** Screen position in pixels of a view-space vector. */
const screen = (d: Disk, v: Vec3): [number, number] => [sx(d, v[0]), sy(d, v[1])];
const rotDeg = (e: Ellipse) => (-e.rot * 180) / Math.PI;

/** The projected circle with spherical centre `c` and cos(radius) `cosR`; a great circle has cosR = 0. */
function ellipseOf(d: Disk, m: Mat, c: Vec3, cosR: number): Ellipse {
  const [npx, npy, npz] = project(m, c);
  const sinR = Math.sqrt(Math.max(0, 1 - cosR * cosR));
  return {
    cx: sx(d, npx * cosR), cy: sy(d, npy * cosR),
    major: sinR * d.r, minor: sinR * Math.abs(npz) * d.r, rot: Math.atan2(npx, -npy),
  };
}

function fullEllipse(e: Ellipse, back: boolean): Piece {
  return {
    tag: "ellipse", back,
    attrs: {
      cx: f(e.cx), cy: f(e.cy), rx: f(e.major), ry: f(e.minor),
      transform: `rotate(${f(rotDeg(e))},${f(e.cx)},${f(e.cy)})`,
    },
  };
}

function line(x1: number, y1: number, x2: number, y2: number, back = false): Piece {
  return { tag: "line", back, attrs: { x1: f(x1), y1: f(y1), x2: f(x2), y2: f(y2) } };
}

/** An edge-on great circle drawn as its projected diameter. */
function majorAxis(e: Ellipse): Piece {
  const dx = e.major * Math.cos(e.rot);
  const dy = -e.major * Math.sin(e.rot);
  return line(e.cx - dx, e.cy - dy, e.cx + dx, e.cy + dy);
}

interface Split {
  c1: [number, number];
  c2: [number, number];
  front: [number, number];
  back: [number, number];
}

/**
 * Where the circle with view-space centre `np` crosses the silhouette, and the middle of its front and back
 * arcs. Null when there is no split: the circle lies on one side, or is face-on or edge-on.
 */
function crossings(d: Disk, np: Vec3, cosR: number, sinR: number): Split | null {
  const [npx, npy, npz] = np;
  if (sinR < 1e-10) return null;
  const lenXY = Math.hypot(npx, npy);
  if (lenXY < 1e-8) return null;
  const sinT = (cosR * npz) / (sinR * lenXY);
  if (Math.abs(sinT) > 1 - 1e-10) return null;
  const cosT = Math.sqrt(Math.max(0, 1 - sinT * sinT));
  const [e1x, e1y] = [npy / lenXY, -npx / lenXY];
  const [e2x, e2y] = [(npx * npz) / lenXY, (npy * npz) / lenXY];
  const at = (a: number, b: number): [number, number] => [
    sx(d, cosR * npx + sinR * (a * e1x + b * e2x)), sy(d, cosR * npy + sinR * (a * e1y + b * e2y)),
  ];
  return { c1: at(cosT, sinT), c2: at(-cosT, sinT), front: at(0, -1), back: at(0, 1) };
}

/** The angle of a screen offset on the ellipse, as the app measures it for the arc flags. */
function ellipseAngle(e: Ellipse, x: number, y: number): number {
  const [c, s] = [Math.cos(-e.rot), Math.sin(-e.rot)];
  const [dx, dy] = [x - e.cx, y - e.cy];
  return Math.atan2((-s * dx + c * dy) / Math.max(e.minor, 0.01), (c * dx + s * dy) / Math.max(e.major, 0.01));
}

const normDiff = (a: number) => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};
const normAngle = (a: number) => {
  while (a < 0) a += 2 * Math.PI;
  while (a >= 2 * Math.PI) a -= 2 * Math.PI;
  return a;
};

/** The arc of `e` from `a` to `b` through `mid`, all three being points on the ellipse. */
function arc(e: Ellipse, a: [number, number], b: [number, number], mid: [number, number], back: boolean): Piece {
  const a1 = ellipseAngle(e, a[0], a[1]);
  const a2 = ellipseAngle(e, b[0], b[1]);
  const am = ellipseAngle(e, mid[0], mid[1]);
  const short = normDiff(a2 - a1);
  const midShort = normDiff(am - a1);
  const inShort = short > 0 ? midShort >= 0 && midShort <= short : midShort >= short && midShort <= 0;
  const sweep = normAngle(am - a1) <= normAngle(a2 - a1);
  // A half ellipse has the same shape with either flag; pin it so the sign of rounding noise cannot change the output.
  const large = Math.abs(Math.abs(short) - Math.PI) < 1e-9 ? false : !inShort;
  return {
    tag: "path", back,
    attrs: {
      d: `M ${f(a[0])},${f(a[1])} A ${f(e.major)},${f(e.minor)} ${f(rotDeg(e))} ${large ? 1 : 0} ${sweep ? 1 : 0} ${f(b[0])},${f(b[1])}`,
    },
  };
}

function splitArcs(e: Ellipse, s: Split): Piece[] {
  return [arc(e, s.c1, s.c2, s.back, true), arc(e, s.c1, s.c2, s.front, false)];
}

/** A whole great circle with plane normal `n`; `edgeOn` is the minor semi-axis in pixels below which it is drawn as a diameter. */
export function greatCircle(d: Disk, m: Mat, n: Vec3, edgeOn: number): Piece[] {
  const e = ellipseOf(d, m, n, 0);
  if (e.minor < edgeOn) return [majorAxis(e)];
  const s = crossings(d, project(m, n), 0, 1);
  return s ? splitArcs(e, s) : [fullEllipse(e, false)];
}

/** A whole circle with spherical centre `c`; `minRadius` is the pixel radius below which nothing is drawn. */
export function smallCircle(d: Disk, m: Mat, c: Vec3, cosR: number, minRadius: number): Piece[] {
  const e = ellipseOf(d, m, c, cosR);
  if (e.major < minRadius) return [];
  const np = project(m, c);
  const sinR = Math.sqrt(Math.max(0, 1 - cosR * cosR));
  const s = crossings(d, np, cosR, sinR);
  if (s) return splitArcs(e, s);
  const zMax = cosR * np[2] + sinR * Math.hypot(np[0], np[1]);
  return [fullEllipse(e, zMax <= 1e-10)];
}

/**
 * The shorter arc from p1 to p2 of the great circle with unit normal n. It is split where it crosses the
 * silhouette, so each piece is entirely on the front or the back hemisphere.
 */
export function segment(d: Disk, m: Mat, n: Vec3, p1: Vec3, p2: Vec3): Piece[] {
  const dot = p1[0] * p2[0] + p1[1] * p2[1] + p1[2] * p2[2];
  const len = Math.acos(Math.min(1, Math.max(-1, dot)));
  // Position at angle s from p1 towards p2.
  const b: Vec3 = [
    n[1] * p1[2] - n[2] * p1[1], n[2] * p1[0] - n[0] * p1[2], n[0] * p1[1] - n[1] * p1[0],
  ];
  const at = (s: number): Vec3 => project(m, [
    p1[0] * Math.cos(s) + b[0] * Math.sin(s),
    p1[1] * Math.cos(s) + b[1] * Math.sin(s),
    p1[2] * Math.cos(s) + b[2] * Math.sin(s),
  ]);
  // The depth p1.z cos s + b.z sin s is zero at s0 (mod pi); only one such s can lie inside (0, len).
  let s0 = Math.atan2(-project(m, p1)[2], project(m, b)[2]);
  if (s0 < 0) s0 += Math.PI;
  const cuts = s0 > 1e-9 && s0 < len - 1e-9 ? [0, s0, len] : [0, len];

  const e = ellipseOf(d, m, n, 0);
  const pieces: Piece[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, c] = [at(cuts[i]), at(cuts[i + 1])];
    const mid = at((cuts[i] + cuts[i + 1]) / 2);
    const back = mid[2] < -1e-9;
    pieces.push(
      e.minor < 0.5
        ? line(...screen(d, a), ...screen(d, c), back)
        : arc(e, screen(d, a), screen(d, c), screen(d, mid), back),
    );
  }
  return pieces;
}
