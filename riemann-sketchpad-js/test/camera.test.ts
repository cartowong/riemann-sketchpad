import { describe, expect, it, vi } from "vitest";
import { clampAngle, project, unproject, viewMatrix } from "../src/camera";
import type { Vec3 } from "../src/types";

const near = (a: number[], b: number[]) => b.forEach((v, i) => expect(a[i]).toBeCloseTo(v, 9));

describe("view matrix", () => {
  it("is the identity at azimuth 0, elevation 0 (the Front view looks along -Z)", () => {
    near(project(viewMatrix(0, 0), [0.2, 0.3, 0.9]), [0.2, 0.3, 0.9]);
  });

  it("azimuth 90 brings +X to the front, elevation 90 brings +Y (the north pole) to the front", () => {
    near(project(viewMatrix(90, 0), [1, 0, 0]), [0, 0, 1]);
    near(project(viewMatrix(0, 90), [0, 1, 0]), [0, 0, 1]);
    near(project(viewMatrix(0, 90), [0, 0, 1]), [0, -1, 0]);
  });

  it("matches the app's matrix at azimuth 40, elevation 25", () => {
    const [t, p] = [(40 * Math.PI) / 180, (25 * Math.PI) / 180];
    const v: Vec3 = [0.3, 0.5, -0.2];
    const expected = [
      Math.cos(t) * v[0] - Math.sin(t) * v[2],
      -Math.sin(p) * Math.sin(t) * v[0] + Math.cos(p) * v[1] - Math.sin(p) * Math.cos(t) * v[2],
      Math.cos(p) * Math.sin(t) * v[0] + Math.sin(p) * v[1] + Math.cos(p) * Math.cos(t) * v[2],
    ];
    near(project(viewMatrix(40, 25), v), expected);
  });
});

describe("unproject", () => {
  it("inverts project for front-hemisphere points", () => {
    const m = viewMatrix(40, 25);
    const [x, y, z] = project(m, [0.3, 0.2, 0.5].map((v) => v / Math.hypot(0.3, 0.2, 0.5)) as Vec3);
    expect(z).toBeGreaterThan(0);
    const w = unproject(m, x, y);
    near(project(m, w), [x, y, z]);
  });

  it("clamps a position outside the disk to just inside the silhouette, on the front", () => {
    const m = viewMatrix(0, 0);
    const [x, y, z] = project(m, unproject(m, 3, 4));
    expect(Math.hypot(x, y)).toBeCloseTo(1, 9);
    expect(x / y).toBeCloseTo(3 / 4, 9);
    expect(z).toBeGreaterThan(0);
  });
});

describe("clampAngle", () => {
  it("clamps, defaults to 0 when missing, and warns on a non-number", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(clampAngle(200, 180, "azimuth")).toBe(180);
    expect(clampAngle(-100, 90, "elevation")).toBe(-90);
    expect(clampAngle(30, 180, "azimuth")).toBe(30);
    expect(clampAngle(undefined, 180, "azimuth")).toBe(0);
    expect(warn).not.toHaveBeenCalled();
    expect(clampAngle(NaN, 180, "azimuth")).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
