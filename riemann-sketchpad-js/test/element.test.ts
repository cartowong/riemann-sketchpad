import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index";
import { render } from "../src/index";
import { attr, drag } from "./dom";
import { file, fp, norm, obj } from "./helpers";

const diagram = file(
  [fp(0, [0.6, 0, 0.8]), fp(1, norm(0, 1, 1)), obj(2, "Segment", [0, 1]), obj(3, "Midpoint", [0, 1])],
  { 0: { label: "A", labelVisible: true } },
);

type El = HTMLElement & { reset(): void; setView(a: number, e: number): void };

function make(attrs: Record<string, string> = {}, inner = ""): El {
  const el = document.createElement("riemann-diagram") as El;
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  el.innerHTML = inner;
  return el;
}

const inline = (data: unknown) => `<script type="application/json">${JSON.stringify(data)}</script>`;
const svgOf = (el: Element) => el.shadowRoot!.querySelector("svg")!;
const dots = (el: Element) => [...svgOf(el).querySelectorAll("g")[0].children].filter((e) => e.tagName === "circle");
const settled = (el: Element) =>
  new Promise<Event>((resolve) => {
    el.addEventListener("load", resolve, { once: true });
    el.addEventListener("error", resolve, { once: true });
  });

/** Attaches the element and waits for its first load or error. */
async function mount(el: El): Promise<Event> {
  const done = settled(el);
  document.body.append(el);
  return done;
}

function stubFetch(body: string, status = 200) {
  const fetchMock = vi.fn(async () => new Response(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  document.body.replaceChildren();
  vi.spyOn(console, "error").mockImplementation(() => {});
  if (!("setPointerCapture" in Element.prototype)) {
    Object.defineProperty(Element.prototype, "setPointerCapture", { value: vi.fn(), configurable: true });
  }
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("loading", () => {
  it("is registered as <riemann-diagram>, with a shadow root", () => {
    expect(customElements.get("riemann-diagram")).toBeDefined();
    const el = make();
    document.body.append(el);
    expect(el.shadowRoot).not.toBeNull();
  });

  it("fetches src and renders into its shadow DOM, then fires load", async () => {
    const fetchMock = stubFetch(JSON.stringify(diagram));
    const el = make({ src: "triangle.json", width: "300" });
    const event = await mount(el);
    expect(event.type).toBe("load");
    expect(fetchMock).toHaveBeenCalledWith("triangle.json");
    expect(svgOf(el).getAttribute("width")).toBe("300");
    expect(el.querySelector("svg")).toBeNull();
  });

  it("uses an inline JSON script when src is absent, and prefers src when both are given", async () => {
    const el = make({ width: "300" }, inline(diagram));
    expect((await mount(el)).type).toBe("load");
    expect(dots(el)).toHaveLength(3);
    stubFetch(JSON.stringify(file([fp(0, [0, 0, 1])])));
    const both = make({ src: "x.json" }, inline(diagram));
    await mount(both);
    expect(dots(both)).toHaveLength(1);
  });

  it("fetches again when src changes", async () => {
    const fetchMock = stubFetch(JSON.stringify(diagram));
    const el = make({ src: "a.json" });
    await mount(el);
    const done = settled(el);
    el.setAttribute("src", "b.json");
    await done;
    expect(fetchMock).toHaveBeenLastCalledWith("b.json");
  });
});

describe("errors", () => {
  async function expectError(el: El, message: RegExp) {
    const event = (await mount(el)) as CustomEvent;
    expect(event.type).toBe("error");
    expect(event.detail.message).toMatch(message);
    expect(el.shadowRoot!.querySelector('[role="alert"]')!.textContent).toMatch(message);
    expect(svgOf(el)).toBeNull();
    expect(console.error).toHaveBeenCalled();
  }

  it("shows a message, fires error and logs on a fetch failure or HTTP error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    await expectError(make({ src: "x.json" }), /Failed to fetch/);
    stubFetch("nope", 404);
    await expectError(make({ src: "missing.json" }), /404/);
  });

  it("reports malformed JSON, a wrong file, an unknown object type and a missing source", async () => {
    stubFetch("{not json");
    await expectError(make({ src: "x.json" }), /not valid JSON/);
    stubFetch(JSON.stringify({ ...diagram, appName: "PoincareSketchpad" }));
    await expectError(make({ src: "x.json" }), /not a Riemann Sketchpad file/);
    stubFetch(JSON.stringify(file([{ id: 0, type: "Spiral" }])));
    await expectError(make({ src: "x.json" }), /Spiral/);
    await expectError(make(), /src/);
  });

  it("does not touch the page when the diagram is bad", async () => {
    stubFetch("[]");
    await mount(make({ src: "x.json" }));
    expect(document.body.querySelector("svg")).toBeNull();
  });
});

describe("attributes", () => {
  async function ready(attrs: Record<string, string>) {
    const el = make(attrs, inline(diagram));
    await mount(el);
    return el;
  }
  const rerender = async (el: El, change: () => void) => {
    const done = settled(el);
    change();
    await done;
  };

  it("width and height size the SVG: one gives a square, both a box with a centred disk", async () => {
    const w = await ready({ width: "400" });
    expect([svgOf(w).getAttribute("width"), svgOf(w).getAttribute("height")]).toEqual(["400", "400"]);
    const h = await ready({ height: "200" });
    expect([svgOf(h).getAttribute("width"), svgOf(h).getAttribute("height")]).toEqual(["200", "200"]);
    const both = await ready({ width: "400", height: "300" });
    expect([svgOf(both).getAttribute("width"), svgOf(both).getAttribute("height")]).toEqual(["400", "300"]);
    const disk = svgOf(both).querySelector("circle")!;
    expect([attr(disk, "cx"), attr(disk, "cy"), attr(disk, "r")]).toEqual([200, 150, 130]);
  });

  it("ignores a width that is not a positive number (the 300px fallback applies)", async () => {
    const el = await ready({ width: "wide" });
    expect(svgOf(el).getAttribute("width")).toBe("300");
  });

  it("re-renders when an attribute changes", async () => {
    const el = await ready({ width: "200" });
    await rerender(el, () => el.setAttribute("width", "400"));
    expect(svgOf(el).getAttribute("width")).toBe("400");
    const grid = () => [...svgOf(el).querySelectorAll("[stroke='#D9D9D9']")];
    expect(grid().length).toBeGreaterThan(0); // the grid is on by default
    await rerender(el, () => el.setAttribute("no-grid", ""));
    expect(grid()).toHaveLength(0);
    await rerender(el, () => el.setAttribute("background", "white"));
    expect(svgOf(el).querySelector("rect")!.getAttribute("fill")).toBe("white");
    await rerender(el, () => el.setAttribute("alt", "A triangle"));
    expect(svgOf(el).querySelector("title")!.textContent).toBe("A triangle");
  });

  it("back-face draws the back hemisphere dimmed", async () => {
    const back = file([fp(0, [0, 0, -1])]);
    const el = make({ width: "200", "no-grid": "" }, inline(back));
    await mount(el);
    expect(dots(el)).toHaveLength(0);
    await rerender(el, () => el.setAttribute("back-face", ""));
    expect(dots(el).map((d) => d.getAttribute("opacity"))).toEqual(["0.3"]);
  });

  it("coalesces several attribute changes into one render", async () => {
    const el = await ready({ width: "200" });
    const loads = vi.fn();
    el.addEventListener("load", loads);
    const done = settled(el);
    el.setAttribute("width", "300");
    el.setAttribute("no-grid", "");
    el.setAttribute("alt", "x");
    await done;
    await new Promise((r) => setTimeout(r, 0));
    expect(loads).toHaveBeenCalledTimes(1);
  });

  it("interactive toggles dragging and the sliders", async () => {
    const el = await ready({ width: "200" });
    expect(svgOf(el).querySelectorAll("circle[r='12']")).toHaveLength(0);
    expect(el.shadowRoot!.querySelectorAll("input[type=range]")).toHaveLength(0);
    await rerender(el, () => el.setAttribute("interactive", ""));
    expect(svgOf(el).querySelectorAll("circle[r='12']").length).toBeGreaterThan(0);
    expect(el.shadowRoot!.querySelectorAll("input[type=range]")).toHaveLength(2);
    await rerender(el, () => el.removeAttribute("interactive"));
    expect(svgOf(el).querySelectorAll("circle[r='12']")).toHaveLength(0);
  });
});

describe("camera attributes", () => {
  const label = (el: Element, i: number) => el.shadowRoot!.querySelectorAll("label")[i].textContent;
  const slider = (el: Element, i: number) => el.shadowRoot!.querySelectorAll<HTMLInputElement>("input[type=range]")[i];
  const firstDot = (el: Element) => attr(dots(el)[0], "cx");

  async function ready(attrs: Record<string, string>) {
    const el = make({ width: "240", "no-grid": "", ...attrs }, inline(file([fp(0, norm(1, 0, 1))])));
    await mount(el);
    return el;
  }

  it("azimuth and elevation set the initial camera, in static mode too", async () => {
    const el = await ready({ azimuth: "45" });
    expect(firstDot(el)).toBeCloseTo(120, 1); // (1,0,1) is straight ahead at azimuth 45
    expect(el.shadowRoot!.querySelector("input")).toBeNull();
  });

  it("clamps out-of-range values, and reads a non-number as 0 with a warning", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = await ready({ interactive: "", azimuth: "400", elevation: "-95" });
    expect([label(el, 0), label(el, 1)]).toEqual(["Azimuth: 180°", "Elevation: -90°"]);
    expect(warn).not.toHaveBeenCalled();
    const bad = await ready({ interactive: "", azimuth: "left", elevation: "30" });
    expect([label(bad, 0), label(bad, 1)]).toEqual(["Azimuth: 0°", "Elevation: 30°"]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("changing an attribute moves the camera and the slider; the other angle is kept", async () => {
    const el = await ready({ interactive: "", elevation: "10" });
    const views: unknown[] = [];
    el.addEventListener("view", (e) => views.push((e as CustomEvent).detail));
    el.setAttribute("azimuth", "45");
    expect(firstDot(el)).toBeCloseTo(120, 1);
    expect(slider(el, 0).value).toBe("45");
    expect(slider(el, 1).value).toBe("10");
    expect(views).toEqual([{ azimuth: 45, elevation: 10 }]);
  });

  it("moving a slider fires view and leaves the attributes alone", async () => {
    const el = await ready({ interactive: "", azimuth: "20" });
    const views: unknown[] = [];
    el.addEventListener("view", (e) => views.push((e as CustomEvent).detail));
    slider(el, 0).value = "45";
    slider(el, 0).dispatchEvent(new Event("input"));
    expect(views).toEqual([{ azimuth: 45, elevation: 0 }]);
    expect(firstDot(el)).toBeCloseTo(120, 1);
    expect(el.getAttribute("azimuth")).toBe("20");
  });

  it("setView() sets the camera; reset() returns to the attributes and the saved points", async () => {
    const el = make({ width: "240", "no-grid": "", interactive: "", azimuth: "20" }, inline(diagram));
    await mount(el);
    const changes: unknown[] = [];
    el.addEventListener("change", (e) => changes.push((e as CustomEvent).detail));
    const saved = firstDot(el);
    el.setView(500, 10);
    expect([label(el, 0), label(el, 1)]).toEqual(["Azimuth: 180°", "Elevation: 10°"]);
    el.setView(20, 0);
    drag(el.shadowRoot!.querySelector("circle[r='12']")!, 100, 100);
    expect(changes).toHaveLength(1);
    expect(firstDot(el)).not.toBeCloseTo(saved, 1);
    el.setView(-60, 40);
    el.reset();
    expect([label(el, 0), label(el, 1)]).toEqual(["Azimuth: 20°", "Elevation: 0°"]);
    expect(firstDot(el)).toBeCloseTo(saved, 5);
  });

  it("with no attributes the camera starts at the file's viewport; an attribute wins, and reset() returns to the start", async () => {
    const withView = inline(file([fp(0, norm(1, 0, 1))], {}, { viewport: { azimuth: 45, elevation: 0 } }));
    const el = make({ width: "240", "no-grid": "", interactive: "" }, withView);
    await mount(el);
    expect([label(el, 0), label(el, 1)]).toEqual(["Azimuth: 45°", "Elevation: 0°"]);
    el.setView(-60, 40);
    el.reset();
    expect([label(el, 0), label(el, 1)]).toEqual(["Azimuth: 45°", "Elevation: 0°"]);
    const over = make({ width: "240", "no-grid": "", interactive: "", elevation: "10" }, withView);
    await mount(over);
    expect([label(over, 0), label(over, 1)]).toEqual(["Azimuth: 45°", "Elevation: 10°"]);
    over.setView(0, 0);
    over.reset();
    expect([label(over, 0), label(over, 1)]).toEqual(["Azimuth: 45°", "Elevation: 10°"]);
    over.removeAttribute("elevation");
    expect(label(over, 1)).toBe("Elevation: 0°");
    over.setView(0, 30);
    over.reset();
    expect([label(over, 0), label(over, 1)]).toEqual(["Azimuth: 45°", "Elevation: 0°"]);
  });

  it("setView() and reset() before anything is loaded do nothing", () => {
    expect(() => { make().setView(1, 2); make().reset(); }).not.toThrow();
  });
});

describe("change events", () => {
  it("fires change with { id, x, y, z } while dragging", async () => {
    const el = make({ width: "240", "no-grid": "", interactive: "" }, inline(diagram));
    await mount(el);
    const changes: Record<string, number>[] = [];
    el.addEventListener("change", (e) => changes.push((e as CustomEvent).detail));
    drag(el.shadowRoot!.querySelector("circle[r='12']")!, 120, 120);
    expect(changes).toHaveLength(1);
    expect(changes[0].id).toBe(0);
    expect([changes[0].x, changes[0].y, changes[0].z]).toEqual([0, 0, 1]);
  });
});

describe("lifecycle", () => {
  it("renders again when re-attached, and cleans up when removed", async () => {
    const el = make({ width: "200" }, inline(diagram));
    await mount(el);
    el.remove();
    expect(svgOf(el)).toBeNull();
    expect((await mount(el)).type).toBe("load");
    expect(svgOf(el)).not.toBeNull();
  });
});

describe("render()", () => {
  it("draws into any element, from an object or a JSON string, and returns reset, setView and destroy", () => {
    const target = document.createElement("div");
    document.body.append(target);
    const handle = render(target, JSON.stringify(diagram), { width: 240, grid: false, interactive: true, azimuth: 30 });
    expect(target.querySelector("svg")!.getAttribute("width")).toBe("240");
    expect(target.querySelectorAll("input")[0].value).toBe("30");
    handle.setView(-20, 5);
    expect(target.querySelectorAll("input")[0].value).toBe("-20");
    handle.reset();
    expect(target.querySelectorAll("input")[0].value).toBe("30");
    handle.destroy();
    expect(target.querySelector("svg")).toBeNull();
  });

  it("throws on an invalid diagram", () => {
    expect(() => render(document.createElement("div"), { appName: "x" })).toThrow(/not a Riemann Sketchpad file/);
  });
});
