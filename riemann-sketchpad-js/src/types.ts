export type ColorName = "black" | "brown" | "green" | "purple" | "red" | "yellow";
export type SizeName = "small" | "medium" | "large";
export type StrokeStyleName = "solid" | "dashed";
export type ThicknessName = "thin" | "normal" | "thick";

export interface Meta {
  visible: boolean;
  label: string | null;
  labelVisible: boolean;
  labelOffsetX: number;
  labelOffsetY: number;
  labelAnchorAngle: number;
  labelAnchorT: number;
  isLocked: boolean;
  color: ColorName;
  size: SizeName;
  strokeStyle: StrokeStyleName;
  strokeThickness: ThicknessName;
}

interface Base {
  id: number;
  meta: Meta;
}

export type TwoParentType = "Midpoint" | "ReflectionPoint" | "Line" | "Segment" | "PerpendicularLine" | "Circle";

export type IntersectionType = "GeodesicGeodesicIntersection" | "GeodesicCircleIntersection" | "CircleCircleIntersection";

/** A parsed and validated object. Only free data is stored; everything else is computed. */
export type ObjectDef = Base &
  (
    | { type: "FreePoint"; x: number; y: number; z: number }
    | { type: "FreePointOnLine" | "FreePointOnSegment"; parent: number; t: number }
    | { type: "FreePointOnCircle"; parent: number; theta: number }
    | { type: TwoParentType; parents: [number, number] }
    | { type: IntersectionType; parents: [number, number]; sign: number }
    | { type: "Angle"; parents: [number, number, number] }
    | { type: "Region"; pointIds: number[] }
  );

export interface Viewport {
  azimuth: number;
  elevation: number;
}

/** A parsed diagram: objects in ascending id order. */
export interface Diagram {
  objects: ObjectDef[];
  /** The camera the file was saved with, in degrees. */
  viewport: Viewport;
}

export type Kind = "point" | "geodesic" | "circle" | "angle" | "region";
export type Vec3 = [number, number, number];

/**
 * The result of computing one object from the current free data, on the unit sphere.
 * A geodesic has the plane normal (nx, ny, nz) and two defining positions; a circle has its centre,
 * its spherical radius and the cosine of it; an angle has the vertex, the unit tangents at the
 * vertex towards the first and third points, and the measure in radians in [0, 2pi).
 */
export type Computed =
  | { defined: false; kind: Kind }
  | { defined: true; kind: "point"; x: number; y: number; z: number }
  | {
      defined: true; kind: "geodesic"; geodesicType: "line" | "segment";
      nx: number; ny: number; nz: number; x1: number; y1: number; z1: number; x2: number; y2: number; z2: number;
    }
  | { defined: true; kind: "circle"; cx: number; cy: number; cz: number; radius: number; cosRadius: number }
  | {
      defined: true; kind: "angle"; vx: number; vy: number; vz: number;
      ax: number; ay: number; az: number; cx: number; cy: number; cz: number; measure: number;
    }
  | { defined: true; kind: "region"; points: Vec3[]; area: number };

export type DefinedOf<K extends Kind> = Extract<Computed, { defined: true; kind: K }>;

/**
 * Free data per free object id: [x, y, z] for FreePoint, [t] for a point on a line or segment,
 * [theta] on a circle.
 */
export type FreeValues = Map<number, number[]>;

export interface Options {
  width?: number;
  height?: number;
  interactive?: boolean;
  azimuth?: number;
  elevation?: number;
  grid?: boolean;
  backFace?: boolean;
  background?: string;
  alt?: string;
}
