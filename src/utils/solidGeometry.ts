function positive(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be a finite, positive number`);
  return value;
}

function result(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} is outside the supported numeric range`);
  return value;
}

export type SolidMeasures = { volume: number; surfaceArea: number };
export type OpenSolidMeasures = { volume: number; curvedSurfaceArea: number; totalSurfaceArea: number; slantHeight?: number };
export type PrismPyramidMeasures = { volume: number; lateralSurfaceArea: number; totalSurfaceArea: number; slantHeight?: number };

export function cubeMeasures(side: number): SolidMeasures & { lateralSurfaceArea: number } {
  const a = positive(side, "Side");
  return {
    volume: result(a ** 3, "Volume"),
    surfaceArea: result(6 * a ** 2, "Surface area"),
    lateralSurfaceArea: result(4 * a ** 2, "Lateral surface area"),
  };
}

export function cuboidMeasures(length: number, width: number, height: number): SolidMeasures & { lateralSurfaceArea: number } {
  const l = positive(length, "Length");
  const w = positive(width, "Width");
  const h = positive(height, "Height");
  return {
    volume: result(l * w * h, "Volume"),
    surfaceArea: result(2 * (l * w + w * h + h * l), "Surface area"),
    lateralSurfaceArea: result(2 * h * (l + w), "Lateral surface area"),
  };
}

export function sphereMeasures(radius: number): SolidMeasures {
  const r = positive(radius, "Radius");
  return { volume: result((4 / 3) * Math.PI * r ** 3, "Volume"), surfaceArea: result(4 * Math.PI * r ** 2, "Surface area") };
}

export function hemisphereMeasures(radius: number): OpenSolidMeasures {
  const r = positive(radius, "Radius");
  const baseArea = Math.PI * r ** 2;
  return {
    volume: result((2 / 3) * Math.PI * r ** 3, "Volume"),
    curvedSurfaceArea: result(2 * baseArea, "Curved surface area"),
    totalSurfaceArea: result(3 * baseArea, "Total surface area"),
  };
}

export function cylinderMeasures(radius: number, height: number): OpenSolidMeasures {
  const r = positive(radius, "Radius");
  const h = positive(height, "Height");
  const base = Math.PI * r ** 2;
  const curved = 2 * Math.PI * r * h;
  return {
    volume: result(base * h, "Volume"),
    curvedSurfaceArea: result(curved, "Curved surface area"),
    totalSurfaceArea: result(curved + 2 * base, "Total surface area"),
  };
}

export function coneMeasures(radius: number, verticalHeight: number): OpenSolidMeasures {
  const r = positive(radius, "Radius");
  const h = positive(verticalHeight, "Vertical height");
  const slant = Math.hypot(r, h);
  return {
    volume: result((Math.PI * r ** 2 * h) / 3, "Volume"),
    curvedSurfaceArea: result(Math.PI * r * slant, "Curved surface area"),
    totalSurfaceArea: result(Math.PI * r * (slant + r), "Total surface area"),
    slantHeight: result(slant, "Slant height"),
  };
}

export function prismMeasures(baseArea: number, basePerimeter: number, height: number): PrismPyramidMeasures {
  const b = positive(baseArea, "Base area");
  const p = positive(basePerimeter, "Base perimeter");
  const h = positive(height, "Prism height");
  const lateral = p * h;
  return { volume: result(b * h, "Volume"), lateralSurfaceArea: result(lateral, "Lateral surface area"), totalSurfaceArea: result(2 * b + lateral, "Total surface area") };
}

/** Lateral-area formula assumes a regular pyramid with one shared face slant height. */
export function regularPyramidMeasures(baseArea: number, basePerimeter: number, verticalHeight: number, faceSlantHeight: number): PrismPyramidMeasures {
  const b = positive(baseArea, "Base area");
  const p = positive(basePerimeter, "Base perimeter");
  const h = positive(verticalHeight, "Vertical height");
  const slant = positive(faceSlantHeight, "Face slant height");
  const lateral = (p * slant) / 2;
  return { volume: result((b * h) / 3, "Volume"), lateralSurfaceArea: result(lateral, "Lateral surface area"), totalSurfaceArea: result(b + lateral, "Total surface area"), slantHeight: slant };
}

export function coneFrustumMeasures(largeRadius: number, smallRadius: number, height: number): OpenSolidMeasures {
  const R = positive(largeRadius, "Large radius");
  const r = positive(smallRadius, "Small radius");
  const h = positive(height, "Height");
  if (r >= R) throw new Error("Large radius must be greater than small radius");
  const slant = Math.hypot(h, R - r);
  const curved = Math.PI * (R + r) * slant;
  return {
    volume: result((Math.PI * h * (R ** 2 + R * r + r ** 2)) / 3, "Volume"),
    curvedSurfaceArea: result(curved, "Curved surface area"),
    totalSurfaceArea: result(curved + Math.PI * R ** 2 + Math.PI * r ** 2, "Total surface area"),
    slantHeight: result(slant, "Slant height"),
  };
}
