export * from "./unitConverter";
export interface StatsResult { count: number; sum: number; mean: number; median: number; mode: string; variance: number; stdDev: number; min: number; max: number }

export function calculateStatistics(numbers: number[]): StatsResult | null {
  if (numbers.length === 0 || numbers.some((n) => !Number.isFinite(n))) return null;
  const sorted = [...numbers].sort((a, b) => a - b); const count = sorted.length; const sum = sorted.reduce((a, b) => a + b, 0); const mean = sum / count; const mid = Math.floor(count / 2);
  const median = count % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const freq = new Map<number, number>(); let maxFreq = 0;
  for (const n of sorted) { const f = (freq.get(n) ?? 0) + 1; freq.set(n, f); if (f > maxFreq) maxFreq = f; }
  const modes = [...freq.entries()].filter(([, f]) => f === maxFreq).map(([v]) => v); const mode = maxFreq <= 1 ? "None" : modes.join(", ");
  const variance = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / count;
  return { count, sum, mean, median, mode, variance, stdDev: Math.sqrt(variance), min: sorted[0], max: sorted[count - 1] };
}

export function convertBase(rawValue: string, fromBase: 2 | 8 | 10 | 16): { bin: string; oct: string; dec: string; hex: string } | null {
  const trimmed = rawValue.trim(); if (!trimmed) return null;
  const validRegex: Record<2 | 8 | 10 | 16, RegExp> = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^-?\d+$/, 16: /^[0-9a-fA-F]+$/ };
  if (!validRegex[fromBase].test(trimmed)) return null;
  const decimal = parseInt(trimmed, fromBase); if (!Number.isSafeInteger(decimal)) return null;
  return { bin: decimal.toString(2), oct: decimal.toString(8), dec: decimal.toString(10), hex: decimal.toString(16).toUpperCase() };
}
