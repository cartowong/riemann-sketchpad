import { afterEach, describe, expect, it, vi } from "vitest";
import { DiagramError, parseDiagram } from "../src/parse";
import { file, fp, obj } from "./helpers";

afterEach(() => vi.restoreAllMocks());

describe("validation", () => {
  const ok = file([fp(0, [0, 0, 1])]);

  it.each([
    ["not JSON", "{oops", /not valid JSON/],
    ["not an object", "[]", /not a Riemann Sketchpad file/],
    ["appName missing", { ...ok, appName: undefined }, /not a Riemann Sketchpad file/],
    ["another app's appName", { ...ok, appName: "PoincareSketchpad" }, /not a Riemann Sketchpad file/],
    ["version missing", { ...ok, version: undefined }, /version/],
    ["version unparseable", { ...ok, version: "one" }, /version/],
    ["different major (newer)", { ...ok, version: "2.0.0" }, /2\.0\.0/],
    ["different major (older)", { ...ok, version: "0.9.0" }, /0\.9\.0/],
    ["another model", { ...ok, model: "poincare" }, /model/],
    ["unknown object type", file([{ id: 0, type: "Ray" }]), /unknown object type "Ray"/],
    ["unknown colour", file([fp(0, [0, 0, 1])], { 0: { color: "pink" } }), /unknown color "pink"/],
    ["unknown size", file([fp(0, [0, 0, 1])], { 0: { size: "huge" } }), /unknown size/],
    ["unknown stroke style", file([fp(0, [0, 0, 1])], { 0: { strokeStyle: "dotted" } }), /unknown strokeStyle/],
    ["unknown thickness", file([fp(0, [0, 0, 1])], { 0: { strokeThickness: "bold" } }), /unknown strokeThickness/],
    ["missing parents", file([fp(0, [0, 0, 1]), obj(1, "Line", [0])]), /needs 2 parents/],
    ["duplicate id", file([fp(0, [0, 0, 1]), fp(0, [0, 1, 0])]), /twice/],
    ["wrong field type", file([{ id: 0, type: "FreePoint", z: "3" }]), /"z" must be a number/],
  ])("rejects %s", (_name, input, message) => {
    const input2 = typeof input === "string" ? input : JSON.parse(JSON.stringify(input));
    expect(() => parseDiagram(input2)).toThrow(DiagramError);
    expect(() => parseDiagram(input2)).toThrow(message);
  });

  it("accepts the same major with an older or equal minor, without a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(parseDiagram({ ...ok, version: "1.1.0" }).objects).toHaveLength(1);
    expect(parseDiagram({ ...ok, version: "1.0.0" }).objects).toHaveLength(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it("renders a newer minor version with a console warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(parseDiagram({ ...ok, version: "1.2.0" }).objects).toHaveLength(1);
    expect(warn).toHaveBeenCalledOnce();
  });

  it("rejects an unknown style value even in a newer minor version", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const bad = file([fp(0, [0, 0, 1])], { 0: { color: "teal" } }, { version: "1.9.0" });
    expect(() => parseDiagram(bad)).toThrow(/teal/);
  });

  it("accepts a JSON string and ignores unknown keys", () => {
    const text = JSON.stringify({ ...ok, whatever: 1 });
    expect(parseDiagram(text).objects).toHaveLength(1);
  });
});

describe("defaults", () => {
  it("applies the metadata defaults when there is no entry, with black angles and regions", () => {
    const d = parseDiagram(file([
      fp(0, [0, 0, 1]), fp(1, [0, 1, 0]), fp(2, [1, 0, 0]), obj(3, "Angle", [0, 1, 2]), { id: 4, type: "Region", pointIds: [0, 1, 2] },
    ]));
    expect(d.objects[0].meta).toEqual({
      visible: true, label: null, labelVisible: false, labelOffsetX: 10, labelOffsetY: -10,
      labelAnchorAngle: 0, labelAnchorT: 0.5, isLocked: false,
      color: "black", size: "medium", strokeStyle: "solid", strokeThickness: "normal",
    });
    expect(d.objects[3].meta.color).toBe("black");
    expect(d.objects[4].meta.color).toBe("black");
  });

  it("turns black into green for an angle and yellow for a region when the object has a metadata entry", () => {
    const d = parseDiagram(file(
      [fp(0, [0, 0, 1]), fp(1, [0, 1, 0]), fp(2, [1, 0, 0]), obj(3, "Angle", [0, 1, 2]), { id: 4, type: "Region", pointIds: [0, 1, 2] }],
      { 0: {}, 3: {}, 4: { color: "black" } },
    ));
    expect(d.objects[0].meta.color).toBe("black");
    expect(d.objects[3].meta.color).toBe("green");
    expect(d.objects[4].meta.color).toBe("yellow");
  });

  it("keeps explicit styles, labels and offsets", () => {
    const d = parseDiagram(file([fp(0, [0, 0, 1])], {
      0: {
        color: "purple", size: "large", strokeStyle: "dashed", strokeThickness: "thick", label: "P", labelVisible: true,
        labelOffsetX: 3, labelOffsetY: 4, labelAnchorAngle: 1.5, labelAnchorT: 0.25, visible: false, isLocked: true,
      },
    }));
    expect(d.objects[0].meta).toEqual({
      visible: false, label: "P", labelVisible: true, labelOffsetX: 3, labelOffsetY: 4, labelAnchorAngle: 1.5,
      labelAnchorT: 0.25, isLocked: true, color: "purple", size: "large", strokeStyle: "dashed", strokeThickness: "thick",
    });
  });

  it("reads each object type's free data, defaulting absent numbers to 0 as the app does", () => {
    const d = parseDiagram(file([
      fp(0, [0.6, 0, 0.8]), fp(1, [0, 1, 0]), obj(2, "Segment", [0, 1]), obj(3, "FreePointOnSegment", [2], { t: 0.25 }),
      obj(4, "FreePointOnLine", [2]), obj(5, "Circle", [0, 1]), obj(6, "FreePointOnCircle", [5], { theta: 2 }),
      obj(7, "GeodesicGeodesicIntersection", [2, 2]),
    ]));
    expect(d.objects[0]).toMatchObject({ x: 0.6, y: 0, z: 0.8 });
    expect(d.objects[3]).toMatchObject({ parent: 2, t: 0.25 });
    expect(d.objects[4]).toMatchObject({ t: 0 });
    expect(d.objects[6]).toMatchObject({ parent: 5, theta: 2 });
    expect(d.objects[7]).toMatchObject({ parents: [2, 2], sign: 0 });
  });

  it("sorts objects by id", () => {
    const d = parseDiagram(file([fp(1, [0, 1, 0]), fp(0, [0, 0, 1])]));
    expect(d.objects.map((o) => o.id)).toEqual([0, 1]);
  });
});
