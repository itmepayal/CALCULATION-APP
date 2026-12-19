export * from "./unitConverter";
export interface StatsResult { count: number; sum: number; mean: number; median: number; mode: string; variance: number; stdDev: number; min: number; max: number }

export function calculateStatistics(numbers: number[]): StatsResult | null {
  if (numbers.length === 0 || numbers.length > 100_000 || numbers.some((n) => !Number.isFinite(n))) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  const count = sorted.length;
  let partialSum = 0;
  let compensation = 0;
  for (const value of sorted) {
    const next = partialSum + value;
    compensation += Math.abs(partialSum) >= Math.abs(value)
      ? partialSum - next + value
      : value - next + partialSum;
    partialSum = next;
  }
  const sum = partialSum + compensation;
  if (!Number.isFinite(sum)) return null;
  const mean = sum / count;
  if (!Number.isFinite(mean)) return null;
  const mid = Math.floor(count / 2);
  const median = count % 2 === 0 ? sorted[mid - 1] / 2 + sorted[mid] / 2 : sorted[mid];

  const frequencies = new Map<number, number>();
  let maxFrequency = 0;
  for (const value of sorted) {
    const frequency = (frequencies.get(value) ?? 0) + 1;
    frequencies.set(value, frequency);
    maxFrequency = Math.max(maxFrequency, frequency);
  }
  const modes = [...frequencies.entries()]
    .filter(([, frequency]) => frequency === maxFrequency)
    .map(([value]) => value)
    .sort((a, b) => a - b);
  const mode = maxFrequency <= 1 ? "None" : modes.join(", ");

  // Population variance, accumulated with Welford's algorithm to reduce cancellation.
  let runningMean = 0;
  let sumSquaredDeviations = 0;
  for (let index = 0; index < count; index += 1) {
    const delta = sorted[index] - runningMean;
    runningMean += delta / (index + 1);
    sumSquaredDeviations += delta * (sorted[index] - runningMean);
    if (!Number.isFinite(runningMean) || !Number.isFinite(sumSquaredDeviations)) return null;
  }
  const variance = Math.max(0, sumSquaredDeviations / count);
  return { count, sum, mean, median, mode, variance, stdDev: Math.sqrt(variance), min: sorted[0], max: sorted[count - 1] };
}

export function convertBase(rawValue: string, fromBase: 2 | 8 | 10 | 16): { bin: string; oct: string; dec: string; hex: string } | null {
  const trimmed = rawValue.trim(); if (!trimmed || ![2, 8, 10, 16].includes(fromBase)) return null;
  const validRegex: Record<2 | 8 | 10 | 16, RegExp> = { 2: /^[+-]?[01]+$/, 8: /^[+-]?[0-7]+$/, 10: /^[+-]?\d+$/, 16: /^[+-]?[0-9a-fA-F]+$/ };
  if (!validRegex[fromBase].test(trimmed)) return null;
  const negative = trimmed.startsWith("-");
  const digits = trimmed.replace(/^[+-]/, "").toLowerCase();
  let decimal = 0n;
  for (const digit of digits) {
    const value = parseInt(digit, 16);
    if (value >= fromBase) return null;
    decimal = decimal * BigInt(fromBase) + BigInt(value);
  }
  if (negative) decimal = -decimal;
  return { bin: decimal.toString(2), oct: decimal.toString(8), dec: decimal.toString(10), hex: decimal.toString(16).toUpperCase() };
}

export function calculateCombination(n: number, r: number): bigint | null {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(r) || n < 0 || r < 0 || r > n || n > 10_000) return null;
  const k = Math.min(r, n - r);
  let result = 1n;
  for (let i = 1; i <= k; i += 1) result = (result * BigInt(n - k + i)) / BigInt(i);
  return result;
}
