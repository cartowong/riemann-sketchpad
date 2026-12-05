import { project } from "./camera";
import type { Mat } from "./camera";
import { circleFrame, slerp } from "./geometry";
import { greatCircle, segment, smallCircle } from "./curves";
import type { Disk, Piece } from "./curves";
import type { Computed, DefinedOf, Diagram, Meta, ObjectDef, Options, Vec3 } from "./types";

const SVG_NS = "http://www.w3.org/2000/svg";
const COLORS = {
  black: "#000000", brown: "#795548", green: "#4CAF50", purple: "#9C27B0", red: "#F44336", yellow: "#FFEB3B",
};
const POINT_RADIUS = { small: 3, medium: 4, large: 6 };
const ANGLE_RADIUS = { small: 20, medium: 25, large: 30 };
const STROKE_WIDTH = { thin: 1, normal: 2, thick: 3 };
const BACK_OPACITY = 0.3;
const GRID_BACK_OPACITY = 0.15;
const FONT_SIZE = 12;
export const HIT_RADIUS = 12;
export const MARGIN = 20;

const f = (n: number) => n.toFixed(2);

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, String(attrs[k]));
  return node;
}

export const isDraggable = (o: ObjectDef): boolean =>
  (o.type === "FreePoint" || o.type.startsWith("FreePointOn")) && o.meta.visible && !o.meta.isLocked;

export interface Scene {
  svg: SVGSVGElement;
  /** Redraws the diagram for freshly computed geometry and a view matrix, and moves the grab targets. */
  update(computed: Computed[], m: Mat): void;
  /** Invisible grab targets, by object id (only when interactive). */
  hits: Map<number, SVGCircleElement>;
}

function strokeAttrs(meta: Meta, width = STROKE_WIDTH[meta.strokeThickness]) {
  const a: Record<string, string | number> = { stroke: COLORS[meta.color], "stroke-width": width, fill: "none" };
  if (meta.strokeStyle === "dashed") a["stroke-dasharray"] = "6 4";
  return a;
}

/** Draws curve pieces into `g`; back pieces are dimmed, or left out without the back face. */
function addPieces(g: Element, pieces: Piece[], stroke: Record<string, string | number>, backFace: boolean, backOpacity: number) {
  for (const p of pieces) {
    if (p.back && !backFace) continue;
    g.append(el(p.tag, { ...p.attrs, ...stroke, ...(p.back ? { opacity: backOpacity } : {}) }));
  }
}

function drawGrid(g: Element, d: Disk, m: Mat) {
  const stroke = { stroke: "#D9D9D9", "stroke-width": 0.5, fill: "none" };
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    addPieces(g, greatCircle(d, m, [Math.cos(a), 0, Math.sin(a)], 0.3), stroke, true, GRID_BACK_OPACITY);
  }
  for (const lat of [60, 30, 0, -30, -60]) {
    const pieces = lat === 0
      ? greatCircle(d, m, [0, 1, 0], 0.3)
      : smallCircle(d, m, [0, 1, 0], Math.sin((lat * Math.PI) / 180), 0.3);
    addPieces(g, pieces, stroke, true, GRID_BACK_OPACITY);
  }
}

function drawRegion(g: Element, o: ObjectDef, c: DefinedOf<"region">, d: Disk, m: Mat, backFace: boolean) {
  if (c.points.length < 3) return;
  const projected = c.points.map((p) => project(m, p));
  const front = projected.some((p) => p[2] > 0);
  if (!front && !backFace) return;
  g.append(el("polygon", {
    points: projected.map((p) => `${f(d.cx + d.r * p[0])},${f(d.cy - d.r * p[1])}`).join(" "),
    fill: COLORS[o.meta.color], "fill-opacity": 0.3, stroke: "none", ...(front ? {} : { opacity: BACK_OPACITY }),
  }));
}

function drawAngle(g: Element, o: ObjectDef, c: DefinedOf<"angle">, d: Disk, m: Mat, backFace: boolean) {
  const [vx, vy, vz] = project(m, [c.vx, c.vy, c.vz]);
  if (vz <= 0 && !backFace) return;
  const [svx, svy] = [d.cx + d.r * vx, d.cy - d.r * vy];
  const r = ANGLE_RADIUS[o.meta.size];
  const [ax, ay] = project(m, [c.ax, c.ay, c.az]);
  const [cx, cy] = project(m, [c.cx, c.cy, c.cz]);
  const start = Math.atan2(-ay, ax);
  const end = Math.atan2(-cy, cx);

  let sweep = end - start;
  const cross = ax * -cy - -ay * cx;
  if (cross > 0 && sweep < 0) sweep += 2 * Math.PI;
  if (cross < 0 && sweep > 0) sweep -= 2 * Math.PI;
  // The 3D measure decides between the small and the reflex angle.
  if (c.measure > Math.PI !== Math.abs(sweep) > Math.PI) sweep += sweep > 0 ? -2 * Math.PI : 2 * Math.PI;

  const color = COLORS[o.meta.color];
  g.append(el("path", {
    d: `M ${f(svx)},${f(svy)} L ${f(svx + r * Math.cos(start))},${f(svy + r * Math.sin(start))} ` +
      `A ${f(r)},${f(r)} 0 ${Math.abs(sweep) > Math.PI ? 1 : 0} ${sweep > 0 ? 1 : 0} ` +
      `${f(svx + r * Math.cos(end))},${f(svy + r * Math.sin(end))} Z`,
    fill: color, "fill-opacity": 0.3, stroke: color, "stroke-opacity": 0.7, "stroke-width": 1,
    ...(vz > 0 ? {} : { opacity: BACK_OPACITY }),
  }));
}

function geodesicPieces(c: DefinedOf<"geodesic">, d: Disk, m: Mat): Piece[] {
  const n: Vec3 = [c.nx, c.ny, c.nz];
  return c.geodesicType === "line"
    ? greatCircle(d, m, n, 0.5)
    : segment(d, m, n, [c.x1, c.y1, c.z1], [c.x2, c.y2, c.z2]);
}

/** The label's anchor in pixels, and whether it is on the front hemisphere. */
function labelAnchor(o: ObjectDef, c: Exclude<Computed, { defined: false }>, d: Disk, m: Mat): [number, number, boolean] | null {
  const at = (p: Vec3): [number, number, boolean] => {
    const [x, y, z] = project(m, p);
    return [d.cx + d.r * x, d.cy - d.r * y, z > 0];
  };
  switch (c.kind) {
    case "point": return at([c.x, c.y, c.z]);
    case "geodesic":
      return at(slerp([c.x1, c.y1, c.z1], [c.x2, c.y2, c.z2], o.meta.labelAnchorT));
    case "circle": {
      const ctr: Vec3 = [c.cx, c.cy, c.cz];
      const [e1, e2] = circleFrame(ctr);
      const [ct, st, sinR] = [Math.cos(o.meta.labelAnchorAngle), Math.sin(o.meta.labelAnchorAngle), Math.sin(c.radius)];
      return at([0, 1, 2].map((i) => ctr[i] * c.cosRadius + sinR * (e1[i] * ct + e2[i] * st)) as Vec3);
    }
    case "angle": return at([c.vx, c.vy, c.vz]);
    case "region": {
      if (c.points.length === 0) return null;
      let [x, y, front] = [0, 0, false];
      for (const p of c.points) {
        const [px, py, pz] = project(m, p);
        x += d.cx + d.r * px;
        y += d.cy - d.r * py;
        front = front || pz > 0;
      }
      return [x / c.points.length, y / c.points.length, front];
    }
  }
}

/** Builds the SVG for a diagram on a canvas of `width` x `height` pixels, with the disk centred in it. */
export function buildScene(diagram: Diagram, width: number, height: number, disk: Disk, opts: Options): Scene {
  const svg = el("svg", { xmlns: SVG_NS, width, height, viewBox: `0 0 ${width} ${height}`, role: "img" });
  svg.style.display = "block";
  if (opts.alt) {
    const title = el("title");
    title.textContent = opts.alt;
    svg.append(title);
  }
  if (opts.background) svg.append(el("rect", { width, height, fill: opts.background }));
  svg.append(el("circle", { cx: disk.cx, cy: disk.cy, r: disk.r, fill: "#FFFFFF", stroke: "#808080", "stroke-width": 1 }));
  const art = el("g");
  svg.append(art);

  const backFace = opts.backFace === true;
  const grid = opts.grid !== false;
  const shown = diagram.objects.map((o, i) => ({ o, i })).filter(({ o }) => o.meta.visible && !o.meta.isLocked);

  const hits = new Map<number, SVGCircleElement>();
  if (opts.interactive) {
    const g = el("g");
    for (const { o } of shown) {
      if (!isDraggable(o)) continue;
      const hit = el("circle", { r: HIT_RADIUS, fill: "transparent" });
      hit.style.cursor = "grab";
      hit.style.touchAction = "none";
      g.append(hit);
      hits.set(o.id, hit);
    }
    svg.append(g);
  }

  const update = (computed: Computed[], m: Mat) => {
    const g = el("g");
    if (grid) drawGrid(g, disk, m);
    const live = shown.filter(({ i }) => computed[i].defined);

    for (const { o, i } of live) {
      const c = computed[i];
      if (c.defined && c.kind === "region") drawRegion(g, o, c, disk, m, backFace);
    }
    for (const { o, i } of live) {
      const c = computed[i];
      if (c.defined && c.kind === "angle") drawAngle(g, o, c, disk, m, backFace);
    }
    for (const { o, i } of live) {
      const c = computed[i];
      if (!c.defined) continue;
      if (c.kind === "geodesic") addPieces(g, geodesicPieces(c, disk, m), strokeAttrs(o.meta), backFace, BACK_OPACITY);
      else if (c.kind === "circle") {
        addPieces(g, smallCircle(disk, m, [c.cx, c.cy, c.cz], c.cosRadius, 0.5), strokeAttrs(o.meta), backFace, BACK_OPACITY);
      }
    }
    for (const { o, i } of live) {
      const c = computed[i];
      if (!c.defined || c.kind !== "point") continue;
      const [x, y, z] = project(m, [c.x, c.y, c.z]);
      if (z <= 0 && !backFace) continue;
      g.append(el("circle", {
        cx: f(disk.cx + disk.r * x), cy: f(disk.cy - disk.r * y), r: POINT_RADIUS[o.meta.size],
        fill: COLORS[o.meta.color], ...(z > 0 ? {} : { opacity: BACK_OPACITY }),
      }));
    }
    for (const { o, i } of live) {
      if (!o.meta.labelVisible || o.meta.label === null) continue;
      const a = labelAnchor(o, computed[i] as Exclude<Computed, { defined: false }>, disk, m);
      if (!a || !a[2]) continue;
      const t = el("text", {
        x: f(a[0] + o.meta.labelOffsetX), y: f(a[1] + o.meta.labelOffsetY),
        "font-size": FONT_SIZE, "font-family": "system-ui, sans-serif", fill: "black",
      });
      t.textContent = o.meta.label;
      g.append(t);
    }
    art.replaceChildren(...g.childNodes);

    for (const { o, i } of shown) {
      const hit = hits.get(o.id);
      if (!hit) continue;
      const c = computed[i];
      const p = c.defined && c.kind === "point" ? project(m, [c.x, c.y, c.z]) : null;
      // Only a point on the front hemisphere can be grabbed.
      if (p && p[2] > 0) {
        hit.removeAttribute("display");
        hit.setAttribute("cx", f(disk.cx + disk.r * p[0]));
        hit.setAttribute("cy", f(disk.cy - disk.r * p[1]));
      } else hit.setAttribute("display", "none");
    }
  };
  return { svg, hits, update };
}
