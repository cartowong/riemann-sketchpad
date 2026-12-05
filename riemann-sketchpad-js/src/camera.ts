import type { Vec3 } from "./types";

/** A 3x3 row-major matrix. */
export type Mat = number[];

/** The app's view matrix Rx(elevation) * Ry(-azimuth), angles in degrees. Azimuth 0, elevation 0 is the Front view. */
export function viewMatrix(azimuthDeg: number, elevationDeg: number): Mat {
  const t = (azimuthDeg * Math.PI) / 180;
  const p = (elevationDeg * Math.PI) / 180;
  const [cosT, sinT, cosP, sinP] = [Math.cos(t), Math.sin(t), Math.cos(p), Math.sin(p)];
  return [cosT, 0, -sinT, -sinP * sinT, cosP, -sinP * cosT, cosP * sinT, sinP, cosP * cosT];
}

/** Screen-space (x right, y up, z towards the viewer) position of a world vector. The point is on the front hemisphere when z > 0. */
export const project = (m: Mat, v: Vec3): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

/** The front-hemisphere sphere point under the position (sx, sy) of the unit disk. Outside the disk it is clamped just inside the silhouette. */
export function unproject(m: Mat, sx: number, sy: number): Vec3 {
  let r2 = sx * sx + sy * sy;
  // Stay a hair in front, so a point dragged to the edge is still on the front hemisphere after rounding.
  const max = 1 - 1e-12;
  if (r2 > max) {
    const k = Math.sqrt(max / r2);
    sx *= k;
    sy *= k;
    r2 = max;
  }
  const sz = Math.sqrt(1 - r2);
  return [
    m[0] * sx + m[3] * sy + m[6] * sz,
    m[1] * sx + m[4] * sy + m[7] * sz,
    m[2] * sx + m[5] * sy + m[8] * sz,
  ];
}

/** Clamps a camera angle to [-limit, limit]. Missing means 0; not a number means 0 with a console warning. */
export function clampAngle(value: unknown, limit: number, name: string): number {
  if (value === undefined) return 0;
  if (typeof value !== "number" || Number.isNaN(value)) {
    console.warn(`riemann-sketchpad: ${name} must be a number; using 0.`);
    return 0;
  }
  return Math.min(limit, Math.max(-limit, value));
}
