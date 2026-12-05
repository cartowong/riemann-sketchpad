import { DiagramView, type ChangeDetail, type ViewDetail } from "../src/view";
import { parseDiagram } from "../src/parse";
import type { Options } from "../src/types";
import { file, type Raw } from "./helpers";

/** A 240px square: the disk has radius 100 and its centre is at pixel (120, 120). */
export const BASE: Options = { width: 240, grid: false };
export const C = 120;
export const R = 100;

export function mount(objects: Raw[], opts: Options = BASE, metadata: Record<string, Raw> = {}) {
  const div = document.createElement("div");
  document.body.append(div);
  const changes: ChangeDetail[] = [];
  const views: ViewDetail[] = [];
  const view = new DiagramView(div, parseDiagram(file(objects, metadata)), { ...BASE, ...opts }, {
    change: (d) => changes.push(d),
    view: (d) => views.push(d),
  });
  const svg = () => div.querySelector("svg")!;
  return { div, view, svg, changes, views };
}

export const attr = (e: Element | null | undefined, name: string) => Number(e!.getAttribute(name));

/** The elements of the drawing (everything but the disk and the grab targets). */
export function art(svg: SVGSVGElement): Element[] {
  return [...svg.querySelectorAll("g")[0].children];
}

/** The invisible grab circles, in ascending object id (hidden ones included). */
export function hits(div: HTMLElement): SVGCircleElement[] {
  return [...(div.querySelector("svg")!.lastElementChild!.children as unknown as SVGCircleElement[])];
}

export function pointer(target: Element, type: string, x: number, y: number, init: { id?: number; button?: number } = {}) {
  const e = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, button: init.button ?? 0 });
  Object.defineProperty(e, "pointerId", { value: init.id ?? 1 });
  target.dispatchEvent(e);
}

/** Presses on a hit circle, moves to pixel (x, y), and releases (unless `hold`). */
export function drag(hit: Element, x: number, y: number, hold = false) {
  pointer(hit, "pointerdown", attr(hit, "cx"), attr(hit, "cy"));
  pointer(hit, "pointermove", x, y);
  if (!hold) pointer(hit, "pointerup", x, y);
}
