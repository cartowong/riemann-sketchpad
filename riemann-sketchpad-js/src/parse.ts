import type { ColorName, Diagram, Meta, ObjectDef, SizeName, StrokeStyleName, ThicknessName, Viewport } from "./types";

/** The major version of the files this library reads. The minor version is not checked. */
export const SUPPORTED_MAJOR = 2;
const APP_NAME = "RiemannSketchpad";

export class DiagramError extends Error {}

const COLORS: readonly ColorName[] = ["black", "brown", "green", "purple", "red", "yellow"];
const SIZES: readonly SizeName[] = ["small", "medium", "large"];
const STROKE_STYLES: readonly StrokeStyleName[] = ["solid", "dashed"];
const THICKNESSES: readonly ThicknessName[] = ["thin", "normal", "thick"];

type Rec = Record<string, unknown>;

function fail(message: string): never {
  throw new DiagramError(message);
}

function isRec(v: unknown): v is Rec {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function optNumber(r: Rec, key: string, where: string): number | undefined {
  const v = r[key];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "number" || !Number.isFinite(v)) fail(`${where}: "${key}" must be a number.`);
  return v;
}

function optBool(r: Rec, key: string, where: string, dflt: boolean): boolean {
  const v = r[key];
  if (v === undefined || v === null) return dflt;
  if (typeof v !== "boolean") fail(`${where}: "${key}" must be true or false.`);
  return v;
}

function oneOf<T extends string>(r: Rec, key: string, allowed: readonly T[], dflt: T, where: string): T {
  const v = r[key];
  if (v === undefined || v === null) return dflt;
  if (typeof v !== "string" || !(allowed as readonly string[]).includes(v)) {
    fail(`${where}: unknown ${key} ${JSON.stringify(v)}. Update the library.`);
  }
  return v as T;
}

function parseMeta(raw: unknown, type: string, id: number): Meta {
  const where = `Metadata of object ${id}`;
  const r: Rec = raw === undefined ? {} : isRec(raw) ? raw : fail(`${where} must be an object.`);
  const label = r.label;
  if (label !== undefined && label !== null && typeof label !== "string") fail(`${where}: "label" must be text.`);
  // The app turns "black" into the old default colour for angles and regions, but only when the object has a metadata entry.
  let color = oneOf(r, "color", COLORS, "black", where);
  if (raw !== undefined && color === "black") color = type === "Angle" ? "green" : type === "Region" ? "yellow" : color;
  return {
    visible: optBool(r, "visible", where, true),
    label: (label as string | null | undefined) ?? null,
    labelVisible: optBool(r, "labelVisible", where, false),
    labelOffsetX: optNumber(r, "labelOffsetX", where) ?? 10,
    labelOffsetY: optNumber(r, "labelOffsetY", where) ?? -10,
    labelAnchorAngle: optNumber(r, "labelAnchorAngle", where) ?? 0,
    labelAnchorT: optNumber(r, "labelAnchorT", where) ?? 0.5,
    isLocked: optBool(r, "isLocked", where, false),
    color,
    size: oneOf(r, "size", SIZES, "medium", where),
    strokeStyle: oneOf(r, "strokeStyle", STROKE_STYLES, "solid", where),
    strokeThickness: oneOf(r, "strokeThickness", THICKNESSES, "normal", where),
  };
}

const TWO_PARENT = ["Midpoint", "ReflectionPoint", "Line", "Segment", "PerpendicularLine", "Circle"];

function parseObject(raw: unknown, metadata: Rec): ObjectDef {
  if (!isRec(raw)) fail("Each entry of \"objects\" must be an object.");
  const id = raw.id;
  if (typeof id !== "number" || !Number.isInteger(id)) fail('Every object needs an integer "id".');
  const type = raw.type;
  if (typeof type !== "string") fail(`Object ${id} has no "type".`);
  const where = `Object ${id} (${type})`;
  const meta = parseMeta(metadata[String(id)], type, id);

  const parentIds = raw.parentIds ?? [];
  if (!Array.isArray(parentIds) || parentIds.some((p) => typeof p !== "number" || !Number.isInteger(p))) {
    fail(`${where}: "parentIds" must be a list of integers.`);
  }
  const need = (n: number): number[] => {
    if (parentIds.length < n) fail(`${where} needs ${n} parent${n > 1 ? "s" : ""}.`);
    return parentIds as number[];
  };
  const base = { id, meta };

  switch (type) {
    case "FreePoint":
      return {
        ...base, type,
        x: optNumber(raw, "x", where) ?? 0, y: optNumber(raw, "y", where) ?? 0, z: optNumber(raw, "z", where) ?? 0,
      };
    case "FreePointOnLine":
    case "FreePointOnSegment":
      return { ...base, type, parent: need(1)[0], t: optNumber(raw, "t", where) ?? 0 };
    case "FreePointOnCircle":
      return { ...base, type, parent: need(1)[0], theta: optNumber(raw, "theta", where) ?? 0 };
    case "GeodesicGeodesicIntersection":
    case "GeodesicCircleIntersection":
    case "CircleCircleIntersection": {
      const p = need(2);
      return { ...base, type, parents: [p[0], p[1]], sign: optNumber(raw, "sign", where) ?? 0 };
    }
    case "Angle": {
      const p = need(3);
      return { ...base, type, parents: [p[0], p[1], p[2]] };
    }
    case "Region": {
      const ids = raw.pointIds ?? [];
      if (!Array.isArray(ids) || ids.some((p) => typeof p !== "number" || !Number.isInteger(p))) {
        fail(`${where}: "pointIds" must be a list of integers.`);
      }
      return { ...base, type, pointIds: ids as number[] };
    }
    default:
      if (TWO_PARENT.includes(type)) {
        const p = need(2);
        return { ...base, type: type as "Midpoint", parents: [p[0], p[1]] };
      }
      return fail(`${where}: unknown object type "${type}". Update the library.`);
  }
}

function parseMajor(v: unknown): number {
  const m = typeof v === "string" ? /^\d+/.exec(v) : null;
  if (!m) fail(`The file's version ${JSON.stringify(v)} cannot be read.`);
  return Number(m[0]);
}

function parseViewport(v: unknown): Viewport {
  if (!isRec(v)) fail('The file has no "viewport" object.');
  const angle = (name: "azimuth" | "elevation", limit: number): number => {
    const n = v[name];
    if (typeof n !== "number" || !Number.isFinite(n) || Math.abs(n) > limit) {
      fail(`viewport.${name} must be a number from -${limit} to ${limit}.`);
    }
    return n;
  };
  return { azimuth: angle("azimuth", 180), elevation: angle("elevation", 90) };
}

/** Parses and validates a diagram file. Throws DiagramError. */
export function parseDiagram(input: unknown): Diagram {
  let data = input;
  if (typeof input === "string") {
    try {
      data = JSON.parse(input);
    } catch (e) {
      throw new DiagramError(`The diagram is not valid JSON (${(e as Error).message}).`);
    }
  }
  if (!isRec(data)) fail("This file is not a Riemann Sketchpad file.");
  if (data.appName !== APP_NAME) fail("This file is not a Riemann Sketchpad file.");
  if (parseMajor(data.version) !== SUPPORTED_MAJOR) {
    fail(
      `This file was saved with version ${data.version}, but this library reads ${SUPPORTED_MAJOR}.x files.`,
    );
  }
  if (data.model !== "riemann") fail(`Unsupported model ${JSON.stringify(data.model)}; expected "riemann".`);
  if (!Array.isArray(data.objects)) fail('The file has no "objects" list.');
  const metadata = data.metadata === undefined || data.metadata === null ? {} : data.metadata;
  if (!isRec(metadata)) fail('"metadata" must be an object.');

  const objects = data.objects.map((o) => parseObject(o, metadata)).sort((a, b) => a.id - b.id);
  for (let i = 1; i < objects.length; i++) {
    if (objects[i].id === objects[i - 1].id) fail(`Object id ${objects[i].id} appears twice.`);
  }
  const viewport = parseViewport(data.viewport);
  return { objects, viewport };
}
