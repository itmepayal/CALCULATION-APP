import { Decimal } from "decimal.js";

function positive(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be finite and greater than zero`);
  return value;
}

function finiteResult(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`${label} is outside the supported numeric range`);
  return value;
}

export function calculateRoomArea(length: number, width: number): number {
  const area = new Decimal(positive(length, "Room length")).mul(positive(width, "Room width"));
  const result = finiteResult(area.toNumber(), "Room area");
  if (result <= 0) throw new Error("Room area is below the supported numeric range");
  return result;
}

export interface TileEstimate {
  roomArea: number;
  adjustedArea: number;
  requiredTiles: number;
}

/** Area-based whole-tile estimate; it does not model layout, cuts, grout, or orientation. */
export function estimateTiles(roomArea: number, tileArea: number, wastagePercent = 10): TileEstimate {
  const room = positive(roomArea, "Room area");
  const tile = positive(tileArea, "Tile area");
  if (!Number.isFinite(wastagePercent) || wastagePercent < 0) throw new Error("Wastage must be a finite non-negative percentage");
  const adjustedAreaDecimal = new Decimal(room).mul(new Decimal(100).plus(wastagePercent).div(100));
  const adjustedArea = finiteResult(adjustedAreaDecimal.toNumber(), "Adjusted area");
  const tileCount = adjustedAreaDecimal.div(tile).ceil();
  if (!tileCount.isFinite() || tileCount.gt(Number.MAX_SAFE_INTEGER)) throw new Error("Tile count exceeds the supported range");
  return { roomArea: room, adjustedArea, requiredTiles: tileCount.toNumber() };
}

export interface OhmsLawResult {
  voltage: number;
  powerWatts: number;
  powerKilowatts: number;
}

/** Signed current is allowed; resistance is non-negative for this passive-load model. */
export function calculateOhmsLaw(currentAmps: number, resistanceOhms: number): OhmsLawResult {
  if (!Number.isFinite(currentAmps)) throw new Error("Current must be finite");
  if (!Number.isFinite(resistanceOhms) || resistanceOhms < 0) throw new Error("Resistance must be finite and non-negative");
  const voltage = finiteResult(currentAmps * resistanceOhms, "Voltage");
  const powerWatts = finiteResult(currentAmps * currentAmps * resistanceOhms, "Power");
  return { voltage, powerWatts, powerKilowatts: finiteResult(powerWatts / 1000, "Power") };
}
