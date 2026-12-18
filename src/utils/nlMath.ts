import { AngleMode, evaluateExpression } from "./math";

export interface NLMathResult {
  success: boolean;
  expression: string;
  result: string;
  explanation: string;
}

/**
 * Offline deterministic Natural Language Math Parser supporting English & Hinglish/Hindi queries.
 * Examples:
 * - "2500 ka 18 percent batao" -> 2500 * 18 / 100 = 450
 * - "1500 me 12 percent jodo" -> 1500 + (1500 * 12 / 100) = 1680
 * - "1000 minus 15%" -> 1000 - (1000 * 15 / 100) = 850
 * - "square root of 144" -> √(144) = 12
 * - "2 power 8" -> 2^8 = 256
 */
export function parseNaturalMath(
  rawInput: string,
  angleMode: AngleMode = "DEG",
): NLMathResult {
  const cleaned = rawInput
    .trim()
    .toLowerCase()
    .replace(/,/g, "")
    .replace(/\b(?:batao|nikalo|kitna|hoga|hai|karo|calculate|what is|find|value of|please)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return {
      success: false,
      expression: "",
      result: "",
      explanation: "Enter a calculation in plain English or Hinglish.",
    };
  }

  // 1. Hinglish percentage: "<base> ka <pct> percent / %"
  let match = cleaned.match(
    /^(-?\d+(?:\.\d+)?)\s*(?:ka|ke|ki)\s*(-?\d+(?:\.\d+)?)\s*(?:percent|percentage|%|pratishat)$/,
  );
  if (match) {
    const [, base, pct] = match;
    const expr = `${base} × ${pct} ÷ 100`;
    const result = evaluateExpression(expr, angleMode);
    return {
      success: true,
      expression: expr,
      result,
      explanation: `${pct}% of ${base} = (${base} × ${pct}) ÷ 100 = ${result}`,
    };
  }

  // 2. Hinglish add/subtract percentage: "<base> me <pct>% jodo/ghatao"
  match = cleaned.match(
    /^(-?\d+(?:\.\d+)?)\s*(?:me|mein|m)\s*(-?\d+(?:\.\d+)?)\s*(?:percent|percentage|%)\s*(jodo|add|plus|badhao|ghatao|kam|minus|less)$/,
  );
  if (match) {
    const [, base, pct, op] = match;
    const isSub = ["ghatao", "kam", "minus", "less"].includes(op);
    const sign = isSub ? "−" : "+";
    const expr = `${base} ${sign} (${base} × ${pct} ÷ 100)`;
    const result = evaluateExpression(expr, angleMode);
    return {
      success: true,
      expression: expr,
      result,
      explanation: `${isSub ? "Subtracting" : "Adding"} ${pct}% of ${base}: ${expr} = ${result}`,
    };
  }

  // 3. English percentage: "<pct>% of <base>"
  match = cleaned.match(
    /^(-?\d+(?:\.\d+)?)\s*(?:percent|percentage|%)\s*(?:of)\s*(-?\d+(?:\.\d+)?)$/,
  );
  if (match) {
    const [, pct, base] = match;
    const expr = `${base} × ${pct} ÷ 100`;
    const result = evaluateExpression(expr, angleMode);
    return {
      success: true,
      expression: expr,
      result,
      explanation: `${pct}% of ${base} = (${base} × ${pct}) ÷ 100 = ${result}`,
    };
  }

  // 4. "<base> plus/minus <pct>%"
  match = cleaned.match(
    /^(-?\d+(?:\.\d+)?)\s*(plus|add|\+|minus|subtract|-)\s*(-?\d+(?:\.\d+)?)\s*(?:percent|percentage|%)$/,
  );
  if (match) {
    const [, base, op, pct] = match;
    const isSub = op === "minus" || op === "subtract" || op === "-";
    const sign = isSub ? "−" : "+";
    const expr = `${base} ${sign} (${base} × ${pct} ÷ 100)`;
    const result = evaluateExpression(expr, angleMode);
    return {
      success: true,
      expression: expr,
      result,
      explanation: `${base} ${sign} ${pct}% of ${base} = ${result}`,
    };
  }

  // 5. Square root / Cube root
  match = cleaned.match(
    /^(?:square root of|sqrt of|sqrt|vargmul)\s*(-?\d+(?:\.\d+)?)$/,
  );
  if (match) {
    const expr = `√(${match[1]})`;
    const result = evaluateExpression(expr, angleMode);
    return {
      success: true,
      expression: expr,
      result,
      explanation: `Square root of ${match[1]} is ${result}.`,
    };
  }

  match = cleaned.match(/^(?:cube root of|cbrt of|cbrt)\s*(-?\d+(?:\.\d+)?)$/);
  if (match) {
    const expr = `∛(${match[1]})`;
    const result = evaluateExpression(expr, angleMode);
    return {
      success: true,
      expression: expr,
      result,
      explanation: `Cube root of ${match[1]} is ${result}.`,
    };
  }

  // 6. General word-to-operator translation
  const translated = cleaned
    .replace(/\b(?:plus|and|add|jodo)\b/g, "+")
    .replace(/\b(?:minus|subtract|less|ghatao)\b/g, "-")
    .replace(/\b(?:times|multiplied by|multiply|guna|into|x)\b/g, "*")
    .replace(/\b(?:divided by|divide by|divide|bhag|upon)\b/g, "/")
    .replace(/\b(?:to the power of|power|raised to)\b/g, "^")
    .replace(/\b(?:factorial of)\s*(\d+)/g, "$1!")
    .replace(/\b(?:squared)\b/g, "^2")
    .replace(/\b(?:cubed)\b/g, "^3");

  try {
    const result = evaluateExpression(translated, angleMode);
    return {
      success: true,
      expression: translated,
      result,
      explanation: `Interpreted as "${translated}" = ${result}.`,
    };
  } catch {
    return {
      success: false,
      expression: "",
      result: "",
      explanation:
        'Could not parse that phrase offline. Try examples like "2500 ka 18 percent", "25% of 800", "square root of 144", or "120 divided by 4".',
    };
  }
}
