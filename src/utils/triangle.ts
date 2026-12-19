function positiveFinite(value: number, name: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a finite, positive number`);
  return value;
}

function finiteResult(value: number, name = "Result"): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} is outside the supported numeric range`);
  return value;
}

function validSides(a: number, b: number, c: number): [number, number, number] {
  const sides = [positiveFinite(a, "Side a"), positiveFinite(b, "Side b"), positiveFinite(c, "Side c")].sort((x, y) => x - y);
  if (!(sides[0] > sides[2] - sides[1])) throw new Error("These sides do not form a triangle");
  return sides as [number, number, number];
}

export function trianglePerimeter(a: number, b: number, c: number): number {
  validSides(a, b, c);
  return finiteResult(a + b + c, "Perimeter");
}

export function triangleAreaFromBaseHeight(base: number, height: number): number {
  return finiteResult((positiveFinite(base, "Base") * positiveFinite(height, "Height")) / 2, "Area");
}

/** Kahan's rearrangement of Heron's formula reduces cancellation for thin triangles. */
export function triangleAreaFromSides(a: number, b: number, c: number): number {
  const [x, y, z] = validSides(a, b, c);
  const normalized = (x / z + (y / z + 1)) * (1 - (x / z - y / z)) * (1 + (x / z - y / z)) * (x / z + (y / z - 1));
  return finiteResult((z * z * Math.sqrt(Math.max(0, normalized))) / 4, "Area");
}

export function triangleAreaFromIncludedAngle(sideA: number, sideB: number, angleDegrees: number): number {
  const a = positiveFinite(sideA, "Side a");
  const b = positiveFinite(sideB, "Side b");
  if (!Number.isFinite(angleDegrees) || angleDegrees <= 0 || angleDegrees >= 180) throw new Error("Included angle must be between 0° and 180°");
  return finiteResult((a * b * Math.sin((angleDegrees * Math.PI) / 180)) / 2, "Area");
}

export function missingTriangleAngle(angleA: number, angleB: number): number {
  for (const [name, angle] of [["Angle A", angleA], ["Angle B", angleB]] as const) {
    if (!Number.isFinite(angle) || angle <= 0 || angle >= 180) throw new Error(`${name} must be between 0° and 180°`);
  }
  const missing = 180 - angleA - angleB;
  if (missing <= 0) throw new Error("Angles must sum to less than 180°");
  return missing;
}

export type TriangleClassification = { bySides: "equilateral" | "isosceles" | "scalene"; byAngles: "acute" | "right" | "obtuse" };

export function classifyTriangle(a: number, b: number, c: number): TriangleClassification {
  const sides = validSides(a, b, c);
  const scale = sides[2];
  const equal = (x: number, y: number) => Math.abs(x - y) <= Number.EPSILON * 8 * Math.max(Math.abs(x), Math.abs(y));
  const [x, y, z] = sides;
  const nx = x / scale;
  const ny = y / scale;
  const nz = z / scale;
  const sideTolerance = Number.EPSILON * 16;
  const difference = nx * nx + ny * ny - nz * nz;
  return {
    bySides: equal(a, b) && equal(b, c) ? "equilateral" : equal(a, b) || equal(a, c) || equal(b, c) ? "isosceles" : "scalene",
    byAngles: Math.abs(difference) <= sideTolerance ? "right" : difference > 0 ? "acute" : "obtuse",
  };
}

export function pythagoreanHypotenuse(a: number, b: number): number {
  return finiteResult(Math.hypot(positiveFinite(a, "Leg a"), positiveFinite(b, "Leg b")), "Hypotenuse");
}

export function pythagoreanMissingLeg(hypotenuse: number, knownLeg: number): number {
  const c = positiveFinite(hypotenuse, "Hypotenuse");
  const leg = positiveFinite(knownLeg, "Known leg");
  if (c <= leg) throw new Error("Hypotenuse must be greater than the known leg");
  return finiteResult(Math.sqrt((c - leg) * (c + leg)), "Missing leg");
}

export function isPythagoreanRightTriangle(a: number, b: number, c: number): boolean {
  const sides = validSides(a, b, c);
  const [x, y, z] = sides;
  const lhs = (x / z) ** 2 + (y / z) ** 2;
  const rhs = 1;
  return Number.isFinite(lhs) && Number.isFinite(rhs) && Math.abs(lhs - rhs) <= Number.EPSILON * 16 * Math.max(lhs, rhs);
}
