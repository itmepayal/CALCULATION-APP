import { AngleMode, PrecisionMode, evaluateExpression } from "./math";

export function evaluateCalculatorPreview(
  rawExpression: string,
  angleMode: AngleMode = "DEG",
  precision: PrecisionMode = "auto",
): string | null {
  const expression = rawExpression.trim();
  if (!expression || /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(expression)) {
    return null;
  }

  if (
    /[+\-−×÷*/^]$/.test(expression) ||
    /\($/.test(expression) ||
    /(?:\d|\.)[eE][+-]?$/.test(expression)
  ) return null;

  let depth = 0;
  for (const character of expression) {
    if (character === "(") depth += 1;
    if (character === ")") depth -= 1;
    if (depth < 0) return "Error";
  }

  const completedExpression = `${expression}${")".repeat(depth)}`;
  try {
    return evaluateExpression(completedExpression, angleMode, precision);
  } catch (error) {
    if (error instanceof Error && /divid|division by zero/i.test(error.message)) {
      return "Cannot divide by zero";
    }
    return "Error";
  }
}
