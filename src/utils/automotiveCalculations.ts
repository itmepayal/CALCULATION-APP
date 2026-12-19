export interface FuelTripResult {
  totalDistanceKm: number;
  fuelRequiredLiters: number;
  fuelCost: number;
  additionalExpenses: number;
  totalTripCost: number;
  fuelCostPerKm: number;
  totalCostPerKm: number;
  costPerPerson: number;
}

function finite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number`);
  return value;
}

function positive(value: number, label: string): number {
  finite(value, label);
  if (value <= 0) throw new Error(`${label} must be greater than zero`);
  return value;
}

function nonNegative(value: number, label: string): number {
  finite(value, label);
  if (value < 0) throw new Error(`${label} must be zero or greater`);
  return value;
}

/** Distance divided by consumed fuel, with output in km/L. */
export function calculateMileageKmPerLiter(distanceKm: number, fuelConsumedLiters: number): number {
  const distance = positive(distanceKm, "Distance");
  const fuel = positive(fuelConsumedLiters, "Fuel consumed");
  const mileage = distance / fuel;
  return positive(finite(mileage, "Mileage"), "Mileage");
}

/** Computes a trip from one-way km; legs must be 1 (one-way) or 2 (round trip). */
export function calculateFuelTrip(
  oneWayDistanceKm: number,
  mileageKmPerLiter: number,
  fuelPricePerLiter: number,
  expenses: { tolls?: number; parking?: number; other?: number } = {},
  legs: number = 1,
  peopleSharing = 1,
): FuelTripResult {
  const distance = positive(oneWayDistanceKm, "One-way distance");
  const mileage = positive(mileageKmPerLiter, "Mileage");
  const price = nonNegative(fuelPricePerLiter, "Fuel price");
  if (legs !== 1 && legs !== 2) throw new Error("Trip legs must be 1 (one-way) or 2 (round trip)");
  if (!Number.isInteger(peopleSharing) || peopleSharing < 1 || !Number.isFinite(peopleSharing)) {
    throw new Error("People sharing costs must be a whole number of at least 1");
  }

  const tolls = nonNegative(expenses.tolls ?? 0, "Tolls");
  const parking = nonNegative(expenses.parking ?? 0, "Parking");
  const other = nonNegative(expenses.other ?? 0, "Other expenses");
  const totalDistanceKm = finite(distance * legs, "Total distance");
  const fuelRequiredLiters = finite(totalDistanceKm / mileage, "Fuel required");
  const fuelCost = finite(fuelRequiredLiters * price, "Fuel cost");
  const additionalExpenses = finite(tolls + parking + other, "Additional expenses");
  const totalTripCost = finite(fuelCost + additionalExpenses, "Total trip cost");

  return {
    totalDistanceKm,
    fuelRequiredLiters,
    fuelCost,
    additionalExpenses,
    totalTripCost,
    fuelCostPerKm: finite(fuelCost / totalDistanceKm, "Fuel cost per kilometer"),
    totalCostPerKm: finite(totalTripCost / totalDistanceKm, "Total cost per kilometer"),
    costPerPerson: finite(totalTripCost / peopleSharing, "Cost per person"),
  };
}
