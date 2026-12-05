import { parameterFromPosition } from "./geometry";
import type { Computed, ObjectDef, Vec3 } from "./types";

/**
 * The new free values for a draggable point moved towards `world`, the front-hemisphere sphere point under the
 * pointer; null if the point cannot be moved. A free point goes straight there. A point on a line, segment or
 * circle takes the parameter of the nearest position on its parent. `parent` returns the computed parent.
 */
export function dragValues(o: ObjectDef, parent: (id: number) => Computed | undefined, world: Vec3): number[] | null {
  if (o.type === "FreePoint") return world;
  if (o.type !== "FreePointOnLine" && o.type !== "FreePointOnSegment" && o.type !== "FreePointOnCircle") return null;
  const p = parent(o.parent);
  const t = p && parameterFromPosition(o.type, p, world);
  return t === undefined ? null : [t];
}
