import { computeAll } from "../src/geometry";
import { parseDiagram } from "../src/parse";
import type { Computed, Diagram, Vec3 } from "../src/types";

export type Raw = Record<string, unknown>;

/** A diagram file as the app writes it. */
export function file(objects: Raw[], metadata: Record<string, Raw> = {}, extra: Raw = {}): Raw {
  return { appName: "RiemannSketchpad", version: "2.0.0", model: "riemann", viewport: { azimuth: 0, elevation: 0 }, objects, metadata, ...extra };
}

export const fp = (id: number, [x, y, z]: Vec3): Raw => ({ id, type: "FreePoint", x, y, z });
export const obj = (id: number, type: string, parentIds: number[], extra: Raw = {}): Raw => ({
  id, type, parentIds, ...extra,
});

export function norm(x: number, y: number, z: number): Vec3 {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

export function load(objects: Raw[], metadata: Record<string, Raw> = {}): { diagram: Diagram; computed: Computed[] } {
  const diagram = parseDiagram(file(objects, metadata));
  return { diagram, computed: computeAll(diagram.objects) };
}

export function point(c: Computed): Vec3 | undefined {
  return c.defined && c.kind === "point" ? [c.x, c.y, c.z] : undefined;
}
