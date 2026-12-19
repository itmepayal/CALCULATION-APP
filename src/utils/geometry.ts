/** Validated geometry calculations shared by the Specialized Hub UI. */
export type AngleUnit = "degrees" | "radians";

function nonNegative(value: number, name: string): number {
  if (!Number.isFinite(value) || value < 0) throw new Error(`${name} must be a finite, non-negative number`);
  return value;
}

function finiteResult(value: number): number {
  if (!Number.isFinite(value)) throw new Error("Result is outside the supported numeric range");
  return value;
}

export function circleArea(radius: number): number {
  const r = nonNegative(radius, "Radius");
  return finiteResult(Math.PI * r * r);
}

export function circleAreaFromDiameter(diameter: number): number {
  const d = nonNegative(diameter, "Diameter");
  return circleArea(d / 2);
}

export function circleCircumference(radius: number): number {
  return finiteResult(2 * Math.PI * nonNegative(radius, "Radius"));
}

export function circleRadiusFromArea(area: number): number {
  return Math.sqrt(nonNegative(area, "Area") / Math.PI);
}

export function circleDiameterFromArea(area: number): number {
  return 2 * circleRadiusFromArea(area);
}

export function circleAreaFromCircumference(circumference: number): number {
  const c = nonNegative(circumference, "Circumference");
  return finiteResult((c * c) / (4 * Math.PI));
}

function radians(angle: number, unit: AngleUnit): number {
  const theta = nonNegative(angle, "Angle");
  if (unit === "radians") return theta;
  if (unit === "degrees") return (theta * Math.PI) / 180;
  throw new Error("Unsupported angle unit");
}

export function circleSectorArea(radius: number, angle: number, unit: AngleUnit = "degrees"): number {
  const r = nonNegative(radius, "Radius");
  const theta = radians(angle, unit);
  return finiteResult((theta / (2 * Math.PI)) * circleArea(r));
}

export function circleSegmentArea(radius: number, angle: number, unit: AngleUnit = "degrees"): number {
  const r = nonNegative(radius, "Radius");
  const theta = radians(angle, unit);
  return finiteResult((r * r / 2) * (theta - Math.sin(theta)));
}

export function annulusArea(outerRadius: number, innerRadius: number): number {
  const outer = nonNegative(outerRadius, "Outer radius");
  const inner = nonNegative(innerRadius, "Inner radius");
  if (inner > outer) throw new Error("Inner radius cannot exceed outer radius");
  return finiteResult(Math.PI * (outer - inner) * (outer + inner));
}

function sideCount(sides: number): number {
  if (!Number.isSafeInteger(sides) || sides < 3) throw new Error("Polygon sides must be an integer of at least 3");
  return sides;
}

export function regularPolygonAreaFromSide(sides: number, sideLength: number): number {
  const n = sideCount(sides);
  const s = nonNegative(sideLength, "Side length");
  const angle = Math.PI / n;
  return finiteResult((n * s * s) / (4 * Math.tan(angle)));
}

export function regularPolygonAreaFromPerimeterApothem(perimeter: number, apothem: number): number {
  return finiteResult((nonNegative(perimeter, "Perimeter") * nonNegative(apothem, "Apothem")) / 2);
}

export function regularPolygonAreaFromCircumradius(sides: number, circumradius: number): number {
  const n = sideCount(sides);
  const r = nonNegative(circumradius, "Circumradius");
  return finiteResult((n * r * r * Math.sin((2 * Math.PI) / n)) / 2);
}

export function regularPolygonAreaFromApothem(sides: number, apothem: number): number {
  const n = sideCount(sides);
  const a = nonNegative(apothem, "Apothem");
  return finiteResult(n * a * a * Math.tan(Math.PI / n));
}

export function regularPolygonPerimeter(sides: number, sideLength: number): number {
  return finiteResult(sideCount(sides) * nonNegative(sideLength, "Side length"));
}

export function regularPolygonApothemFromSide(sides: number, sideLength: number): number {
  const n = sideCount(sides);
  return finiteResult(nonNegative(sideLength, "Side length") / (2 * Math.tan(Math.PI / n)));
}

export function regularPolygonCircumradiusFromSide(sides: number, sideLength: number): number {
  const n = sideCount(sides);
  return finiteResult(nonNegative(sideLength, "Side length") / (2 * Math.sin(Math.PI / n)));
}

export function irregularPolygonArea(vertices: readonly { x: number; y: number }[]): number {
  if (vertices.length < 3) throw new Error("A polygon needs at least 3 vertices");
  let twiceArea = 0;
  for (let i = 0; i < vertices.length; i++) {
    const current = vertices[i];
    const next = vertices[(i + 1) % vertices.length];
    if (!Number.isFinite(current.x) || !Number.isFinite(current.y)) throw new Error("Coordinates must be finite");
    twiceArea += current.x * next.y - next.x * current.y;
  }
  return finiteResult(Math.abs(twiceArea) / 2);
}
