import { clampAngle, project, unproject, viewMatrix } from "./camera";
import { dragValues } from "./drag";
import { computeAll } from "./geometry";
import { buildScene, MARGIN, type Scene } from "./scene";
import type { Computed, Diagram, FreeValues, Options } from "./types";

export interface ChangeDetail {
  id: number;
  x: number;
  y: number;
  z: number;
}

export interface ViewDetail {
  azimuth: number;
  elevation: number;
}

/** The size of the whole diagram, and its disk, in CSS pixels. `available` is the container's width (0 if unknown). */
export function layout(opts: Pick<Options, "width" | "height">, available: number): { width: number; height: number; radius: number } {
  const { width, height } = opts;
  let w = width && height ? width : (width ?? height ?? (available || 300));
  let h = width && height ? height : w;
  if (available && available < w) {
    h = (h * available) / w;
    w = available;
  }
  return { width: w, height: h, radius: Math.max(1, (Math.min(w, h) - 2 * MARGIN) / 2) };
}

/** A diagram drawn into a container: owns the SVG, the sliders, the resize tracking and the dragging. */
export class DiagramView {
  private wrapper = document.createElement("div");
  private free: FreeValues = new Map();
  private saved: Computed[];
  private computed: Computed[];
  private azimuth: number;
  private elevation: number;
  private matrix: number[];
  private scene!: Scene;
  private centre = { cx: 0, cy: 0, r: 1 };
  private sliders?: { az: HTMLInputElement; el: HTMLInputElement; azText: Text; elText: Text };
  private observer?: ResizeObserver;
  private lastAvailable = -1;
  private drags = 0;

  constructor(
    container: Element | ShadowRoot,
    private diagram: Diagram,
    private readonly opts: Options,
    private on: { change?: (d: ChangeDetail) => void; view?: (d: ViewDetail) => void } = {},
  ) {
    this.saved = this.computed = computeAll(diagram.objects);
    this.azimuth = clampAngle(opts.azimuth ?? diagram.viewport.azimuth, 180, "azimuth");
    this.elevation = clampAngle(opts.elevation ?? diagram.viewport.elevation, 90, "elevation");
    this.matrix = viewMatrix(this.azimuth, this.elevation);
    this.wrapper.style.cssText = "display:block;width:100%";
    container.append(this.wrapper);
    this.draw();
    if (typeof ResizeObserver !== "undefined") {
      this.observer = new ResizeObserver(() => {
        if (!this.drags && this.wrapper.clientWidth !== this.lastAvailable) this.draw();
      });
      this.observer.observe(this.wrapper);
    }
  }

  /** Puts every free point back where the file saved it, and the camera at the given angles (the starting view by default). */
  reset(azimuth: unknown = this.start.azimuth, elevation: unknown = this.start.elevation): void {
    this.free.clear();
    this.computed = this.saved;
    this.setView(azimuth, elevation);
  }

  /** Sets the camera, in degrees; out-of-range values are clamped. */
  setView(azimuth: unknown, elevation: unknown): void {
    const az = clampAngle(azimuth, 180, "azimuth");
    const el = clampAngle(elevation, 90, "elevation");
    const changed = az !== this.azimuth || el !== this.elevation;
    this.azimuth = az;
    this.elevation = el;
    this.matrix = viewMatrix(az, el);
    this.refresh();
    if (changed) this.on.view?.({ azimuth: az, elevation: el });
  }

  /** The starting view: the options' angles where set, else the file's viewport. */
  get start(): ViewDetail {
    return {
      azimuth: this.opts.azimuth ?? this.diagram.viewport.azimuth,
      elevation: this.opts.elevation ?? this.diagram.viewport.elevation,
    };
  }

  /** The camera the file was saved with, in degrees. */
  get fileView(): ViewDetail {
    return this.diagram.viewport;
  }

  /** The current camera, in degrees. */
  get camera(): ViewDetail {
    return { azimuth: this.azimuth, elevation: this.elevation };
  }

  destroy(): void {
    this.observer?.disconnect();
    this.wrapper.remove();
  }

  private refresh(): void {
    this.scene.update(this.computed, this.matrix);
    if (this.sliders) {
      const { az, el, azText, elText } = this.sliders;
      az.value = String(Math.round(this.azimuth));
      el.value = String(Math.round(this.elevation));
      azText.data = `Azimuth: ${Math.round(this.azimuth)}°`;
      elText.data = `Elevation: ${Math.round(this.elevation)}°`;
    }
  }

  private draw(): void {
    this.drags = 0;
    this.lastAvailable = this.wrapper.clientWidth;
    const { width, height, radius } = layout(this.opts, this.lastAvailable);
    this.centre = { cx: width / 2, cy: height / 2, r: radius };
    this.scene = buildScene(this.diagram, width, height, this.centre, this.opts);
    this.wrapper.replaceChildren(this.scene.svg);
    if (this.opts.interactive) this.wrapper.append(this.buildSliders(width));
    this.refresh();
    for (const [id, hit] of this.scene.hits) this.listen(id, hit);
  }

  private buildSliders(width: number): HTMLElement {
    const row = document.createElement("div");
    row.style.cssText = `display:flex;flex-wrap:wrap;gap:4px 16px;box-sizing:border-box;width:${width}px;max-width:100%;` +
      "padding:4px 20px;font:12px system-ui,sans-serif";
    const make = (limit: number, set: (v: number) => void) => {
      const label = document.createElement("label");
      label.style.cssText = "flex:1 1 140px;display:flex;flex-direction:column;white-space:nowrap";
      const text = document.createTextNode("");
      const input = document.createElement("input");
      input.type = "range";
      input.min = String(-limit);
      input.max = String(limit);
      input.step = "1";
      input.style.cssText = "width:100%;margin:0";
      input.addEventListener("input", () => set(Number(input.value)));
      label.append(text, input);
      row.append(label);
      return { input, text };
    };
    const az = make(180, (v) => this.setView(v, this.elevation));
    const el = make(90, (v) => this.setView(this.azimuth, v));
    this.sliders = { az: az.input, el: el.input, azText: az.text, elText: el.text };
    return row;
  }

  private listen(id: number, hit: SVGCircleElement): void {
    const index = this.diagram.objects.findIndex((o) => o.id === id);
    const o = this.diagram.objects[index];
    let pointer: number | null = null;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      const rect = this.scene.svg.getBoundingClientRect();
      const k = rect.width ? Number(this.scene.svg.getAttribute("width")) / rect.width : 1;
      const { cx, cy, r } = this.centre;
      const world = unproject(this.matrix, ((e.clientX - rect.left) * k - cx) / r, (cy - (e.clientY - rect.top) * k) / r);
      const byId = new Map(this.diagram.objects.map((d, i) => [d.id, this.computed[i]]));
      const values = dragValues(o, (pid) => byId.get(pid), world);
      if (!values) return;
      const next = computeAll(this.diagram.objects, new Map(this.free).set(id, values));
      const c = next[index];
      // A point on a curve whose nearest position is on the back hemisphere stays where it was.
      if (!c.defined || c.kind !== "point" || project(this.matrix, [c.x, c.y, c.z])[2] <= 0) return;
      this.free.set(id, values);
      this.computed = next;
      this.refresh();
      this.on.change?.({ id, x: c.x, y: c.y, z: c.z });
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      hit.style.cursor = "grab";
      if (--this.drags === 0 && this.wrapper.clientWidth !== this.lastAvailable) this.draw();
    };
    hit.addEventListener("pointerdown", (e) => {
      if (pointer !== null || e.button !== 0) return;
      e.preventDefault();
      hit.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
      this.drags++;
      hit.style.cursor = "grabbing";
    });
    hit.addEventListener("pointermove", move);
    hit.addEventListener("pointerup", end);
    hit.addEventListener("pointercancel", end);
    hit.addEventListener("lostpointercapture", end);
  }
}
