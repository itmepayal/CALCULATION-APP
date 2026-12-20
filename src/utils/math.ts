import { Decimal } from "decimal.js";

const MathDecimal = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_UP,
  toExpNeg: -7,
  toExpPos: 12,
});

export type AngleMode = "DEG" | "RAD" | "GRAD";
export type PrecisionMode =
  | "auto"
  | 0
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15;

export function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error("Invalid factorial");
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function gcd(a: number, b: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
    throw new RangeError("GCD requires safe integer inputs.");
  }
  const result = gcdBigInt(BigInt(a), BigInt(b));
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError("GCD exceeds the supported number range.");
  return Number(result);
}

export function lcm(a: number, b: number): number {
  const result = lcmBigInt(BigInt(requireSafeInteger(a)), BigInt(requireSafeInteger(b)));
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError("LCM exceeds the supported number range.");
  return Number(result);
}

function requireSafeInteger(value: number): number {
  if (!Number.isSafeInteger(value)) throw new RangeError("LCM requires safe integer inputs.");
  return value;
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

export function euclideanGcdSteps(a: bigint, b: bigint): { gcd: bigint; steps: string[] } {
  let dividend = a < 0n ? -a : a;
  let divisor = b < 0n ? -b : b;
  const steps: string[] = [];
  while (divisor !== 0n) {
    const quotient = dividend / divisor;
    const remainder = dividend % divisor;
    steps.push(`${dividend} = ${divisor} × ${quotient} + ${remainder}`);
    [dividend, divisor] = [divisor, remainder];
  }
  return { gcd: dividend, steps };
}

export function lcmBigInt(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  const result = (a / gcdBigInt(a, b)) * b;
  return result < 0n ? -result : result;
}

/**
 * Converts a finite decimal into a simplified fraction string (e.g. "0.75" -> "3/4").
 */
export function decimalToFraction(
  value: number,
  maxDen = 10000,
): string | null {
  if (!Number.isFinite(value)) return null;
  if (Number.isInteger(value)) return `${value}/1`;
  const sign = value < 0 ? "-" : "";
  const absVal = Math.abs(value);
  if (absVal > Number.MAX_SAFE_INTEGER / maxDen) return null;
  let bestNum = 1;
  let bestDen = 1;
  let bestErr = Math.abs(absVal - 1);

  for (let den = 1; den <= maxDen; den++) {
    const num = Math.round(absVal * den);
    const err = Math.abs(absVal - num / den);
    if (err < bestErr) {
      bestErr = err;
      bestNum = num;
      bestDen = den;
      if (err < 1e-10) break;
    }
  }
  if (bestErr > 1e-6) return null;
  const divisor = gcd(bestNum, bestDen);
  return `${sign}${bestNum / divisor}/${bestDen / divisor}`;
}

export function formatNumber(
  value: number | Decimal,
  precision: PrecisionMode = "auto",
): string {
  const dec = value instanceof Decimal ? value : new MathDecimal(value);
  if (!dec.isFinite()) {
    throw new Error("Math error");
  }
  const threshold = new MathDecimal("1e-45");
  const cleaned = dec.isZero() || dec.abs().lt(threshold) ? new MathDecimal(0) : dec;
  if (precision === "auto") {
    return new MathDecimal(
      cleaned.toSignificantDigits(12, Decimal.ROUND_HALF_UP).toString(),
    ).toString();
  }
  const rounded = cleaned.toDecimalPlaces(precision, Decimal.ROUND_HALF_UP);
  return (rounded.isZero() ? new MathDecimal(0) : rounded).toString();
}

type Token =
  | { type: "num"; value: string }
  | { type: "const"; name: "PI" | "E" }
  | { type: "var" }
  | { type: "func"; name: string }
  | { type: "op"; value: string };

const FUNC_NAMES = new Set([
  "asinh",
  "acosh",
  "atanh",
  "sinh",
  "cosh",
  "tanh",
  "atan2",
  "asin",
  "acos",
  "atan",
  "sin",
  "cos",
  "tan",
  "log10",
  "log",
  "ln",
  "sqrt",
  "cbrt",
  "abs",
]);

function tokenizeMathExpression(raw: string, allowVariableX: boolean): Token[] {
  const input = raw.trim();
  if (!input) throw new Error("Invalid expression");

  const rawTokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Numeric literal including optional scientific notation (supports ASCII '-' and Unicode '−')
    if (/\d/.test(ch) || (ch === "." && i + 1 < input.length && /\d/.test(input[i + 1]))) {
      const slice = input.slice(i);
      const match = slice.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+\-−]?\d+)?/);
      if (!match) throw new Error("Invalid expression");
      const normalized = match[0].replace(/−/g, "-");
      const dec = new MathDecimal(normalized);
      if (!dec.isFinite()) throw new Error("Math error");
      rawTokens.push({ type: "num", value: normalized });
      i += match[0].length;
      continue;
    }

    // Identifiers: functions, mod, e, x
    if (/[a-zA-Z]/.test(ch)) {
      const slice = input.slice(i);
      const match = slice.match(/^[a-zA-Z0-9_]+/);
      if (!match) throw new Error("Invalid expression");
      const word = match[0];
      const lower = word.toLowerCase();

      if (FUNC_NAMES.has(lower)) {
        rawTokens.push({ type: "func", name: lower });
        i += word.length;
        continue;
      }
      if (lower === "mod") {
        rawTokens.push({ type: "op", value: "mod" });
        i += word.length;
        continue;
      }
      if (word === "e") {
        rawTokens.push({ type: "const", name: "E" });
        i += 1;
        continue;
      }
      if (allowVariableX && lower === "x") {
        rawTokens.push({ type: "var" });
        i += 1;
        continue;
      }
      throw new Error("Invalid expression");
    }

    if (ch === "π") {
      rawTokens.push({ type: "const", name: "PI" });
      i += 1;
      continue;
    }

    if (ch === "*" && input[i + 1] === "*") {
      rawTokens.push({ type: "op", value: "^" });
      i += 2;
      continue;
    }

    const opMap: Record<string, string> = {
      "×": "*",
      "÷": "/",
      "−": "-",
      "^": "^",
      "*": "*",
      "/": "/",
      "+": "+",
      "-": "-",
      "%": "%",
      "!": "!",
      "°": "°",
      "(": "(",
      ")": ")",
      ",": ",",
      "√": "√",
      "∛": "∛",
    };

    if (ch in opMap) {
      rawTokens.push({ type: "op", value: opMap[ch] });
      i += 1;
      continue;
    }

    throw new Error("Invalid expression");
  }

  // Insert implicit multiplication tokens where mathematically unambiguous
  const tokens: Token[] = [];
  const endsAtom = (t: Token): boolean =>
    t.type === "num" ||
    t.type === "const" ||
    t.type === "var" ||
    (t.type === "op" && (t.value === ")" || t.value === "%" || t.value === "!" || t.value === "°"));

  const startsAtom = (t: Token, prev: Token): boolean => {
    if (t.type === "func" || t.type === "const" || t.type === "var") return true;
    if (t.type === "op" && (t.value === "(" || t.value === "∛")) return true;
    if (t.type === "op" && t.value === "√" && prev.type !== "num") return true;
    if (
      t.type === "num" &&
      (prev.type === "const" ||
        prev.type === "var" ||
        (prev.type === "op" && (prev.value === ")" || prev.value === "%" || prev.value === "!" || prev.value === "°")))
    ) {
      return true;
    }
    return false;
  };

  for (const token of rawTokens) {
    const prev = tokens[tokens.length - 1];
    if (prev && endsAtom(prev) && startsAtom(token, prev)) {
      tokens.push({ type: "op", value: "*" });
    }
    tokens.push(token);
  }

  return tokens;
}

export function angleToRadians(value: number, angleMode: AngleMode): number {
  if (angleMode === "DEG") return (value * Math.PI) / 180;
  if (angleMode === "GRAD") return (value * Math.PI) / 200;
  return value;
}

export function radiansToAngle(radians: number, angleMode: AngleMode): number {
  if (angleMode === "DEG") return (radians * 180) / Math.PI;
  if (angleMode === "GRAD") return (radians * 200) / Math.PI;
  return radians;
}

function evalTrig(
  name: "sin" | "cos" | "tan" | "asin" | "acos" | "atan",
  v: number,
  angleMode: AngleMode,
): number {
  if (name === "asin" || name === "acos" || name === "atan") {
    const rad = name === "asin" ? Math.asin(v) : name === "acos" ? Math.acos(v) : Math.atan(v);
    if (!Number.isFinite(rad)) throw new Error("Math error");
    if (angleMode === "DEG") {
      if (name === "asin") {
        if (v === 0) return 0;
        if (v === 0.5) return 30;
        if (v === -0.5) return -30;
        if (v === 1) return 90;
        if (v === -1) return -90;
      } else if (name === "acos") {
        if (v === 1) return 0;
        if (v === 0.5) return 60;
        if (v === 0) return 90;
        if (v === -0.5) return 120;
        if (v === -1) return 180;
      } else if (name === "atan") {
        if (v === 0) return 0;
        if (v === 1) return 45;
        if (v === -1) return -45;
      }
    } else if (angleMode === "GRAD") {
      if (name === "asin") {
        if (v === 0) return 0;
        if (v === 1) return 100;
        if (v === -1) return -100;
      } else if (name === "acos") {
        if (v === 1) return 0;
        if (v === 0) return 100;
        if (v === -1) return 200;
      } else if (name === "atan") {
        if (v === 0) return 0;
        if (v === 1) return 50;
        if (v === -1) return -50;
      }
    }
    const out = radiansToAngle(rad, angleMode);
    return Math.abs(out) < 1e-15 ? 0 : out;
  }

  if (angleMode === "DEG") {
    const deg = ((v % 360) + 360) % 360;
    if (name === "sin") {
      if (deg === 0 || deg === 180) return 0;
      if (deg === 30 || deg === 150) return 0.5;
      if (deg === 210 || deg === 330) return -0.5;
      if (deg === 90) return 1;
      if (deg === 270) return -1;
      return Math.sin(angleToRadians(deg, "DEG"));
    }
    if (name === "cos") {
      if (deg === 90 || deg === 270) return 0;
      if (deg === 60 || deg === 300) return 0.5;
      if (deg === 120 || deg === 240) return -0.5;
      if (deg === 0) return 1;
      if (deg === 180) return -1;
      return Math.cos(angleToRadians(deg, "DEG"));
    }
    if (deg === 90 || deg === 270) throw new Error("Undefined");
    if (deg === 0 || deg === 180) return 0;
    if (deg === 45 || deg === 225) return 1;
    if (deg === 135 || deg === 315) return -1;
    return Math.tan(angleToRadians(deg, "DEG"));
  }

  if (angleMode === "GRAD") {
    const grad = ((v % 400) + 400) % 400;
    if (name === "sin") {
      if (grad === 0 || grad === 200) return 0;
      if (grad === 100) return 1;
      if (grad === 300) return -1;
      return Math.sin(angleToRadians(grad, "GRAD"));
    }
    if (name === "cos") {
      if (grad === 100 || grad === 300) return 0;
      if (grad === 0) return 1;
      if (grad === 200) return -1;
      return Math.cos(angleToRadians(grad, "GRAD"));
    }
    if (grad === 100 || grad === 300) throw new Error("Undefined");
    if (grad === 0 || grad === 200) return 0;
    if (grad === 50 || grad === 250) return 1;
    if (grad === 150 || grad === 350) return -1;
    return Math.tan(angleToRadians(grad, "GRAD"));
  }

  // RAD
  const rad = angleToRadians(v, "RAD");
  if (name === "sin") {
    const r = Math.sin(rad);
    return Math.abs(r) < 1e-15 ? 0 : r;
  }
  if (name === "cos") {
    const r = Math.cos(rad);
    return Math.abs(r) < 1e-15 ? 0 : r;
  }
  if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error("Undefined");
  const r = Math.tan(rad);
  return Math.abs(r) < 1e-15 ? 0 : r;
}

function nthRoot(degree: number, radicand: number): number {
  if (degree === 0) throw new Error("Division by zero");
  if (radicand < 0) {
    if (Number.isInteger(degree) && Math.abs(degree % 2) === 1) {
      return -Math.pow(-radicand, 1 / degree);
    }
    throw new Error("Math error");
  }
  if (radicand === 0 && degree < 0) throw new Error("Division by zero");
  return Math.pow(radicand, 1 / degree);
}

function evaluateTokens(
  tokens: Token[],
  angleMode: AngleMode,
  xValue?: number,
): Decimal {
  let index = 0;
  const peek = (): Token | undefined => tokens[index];
  const take = (): Token | undefined => tokens[index++];
  const isOp = (t: Token | undefined, op: string): boolean =>
    t?.type === "op" && t.value === op;

  const requireFinite = (value: Decimal): Decimal => {
    if (!value.isFinite()) throw new Error("Math error");
    return value;
  };

  type ParsedValue = { value: Decimal; percent: boolean };

  const parseExpression = (): ParsedValue => {
    let left = parseTerm();
    while (isOp(peek(), "+") || isOp(peek(), "-")) {
      const opToken = take() as { type: "op"; value: string };
      const right = parseTerm();
      const delta = right.percent ? left.value.mul(right.value) : right.value;
      left = {
        value: requireFinite(
          opToken.value === "+" ? left.value.plus(delta) : left.value.minus(delta),
        ),
        percent: false,
      };
    }
    return left;
  };

  const parseTerm = (): ParsedValue => {
    let left = parseUnary();
    while (isOp(peek(), "*") || isOp(peek(), "/") || isOp(peek(), "mod")) {
      const opToken = take() as { type: "op"; value: string };
      const right = parseUnary();
      if ((opToken.value === "/" || opToken.value === "mod") && right.value.isZero()) {
        throw new Error("Division by zero");
      }
      const value =
        opToken.value === "*"
          ? left.value.mul(right.value)
          : opToken.value === "/"
            ? left.value.div(right.value)
            : left.value.mod(right.value);
      left = { value: requireFinite(value), percent: false };
    }
    return left;
  };

  const parseUnary = (): ParsedValue => {
    if (isOp(peek(), "+")) {
      take();
      return parseUnary();
    }
    if (isOp(peek(), "-")) {
      take();
      const value = parseUnary();
      return { value: value.value.negated(), percent: value.percent };
    }
    return parsePower();
  };

  const parsePower = (): ParsedValue => {
    const base = parsePostfix();
    if (isOp(peek(), "^")) {
      take();
      const exponent = parseUnary();
      return { value: requireFinite(base.value.pow(exponent.value)), percent: false };
    }
    if (isOp(peek(), "√")) {
      take();
      const radicand = parseUnary();
      return {
        value: requireFinite(
          new MathDecimal(nthRoot(base.value.toNumber(), radicand.value.toNumber())),
        ),
        percent: false,
      };
    }
    return base;
  };

  const parsePostfix = (): ParsedValue => {
    let result = parsePrimary();
    while (isOp(peek(), "%") || isOp(peek(), "!") || isOp(peek(), "°")) {
      const opToken = take() as { type: "op"; value: string };
      if (opToken.value === "%") {
        result = { value: result.value.div(100), percent: true };
      } else if (opToken.value === "!") {
        result = {
          value: requireFinite(new MathDecimal(factorial(result.value.toNumber()))),
          percent: false,
        };
      } else if (opToken.value === "°") {
        if (angleMode === "RAD") {
          result = {
            value: result.value.mul(MathDecimal.acos(-1)).div(180),
            percent: false,
          };
        } else if (angleMode === "GRAD") {
          result = {
            value: result.value.mul(10).div(9),
            percent: false,
          };
        }
      }
    }
    return result;
  };

  const parsePrimary = (): ParsedValue => {
    const token = take();
    if (!token) throw new Error("Invalid expression");

    if (token.type === "op" && token.value === "(") {
      const inner = parseExpression();
      const closing = take();
      if (!isOp(closing, ")")) throw new Error("Invalid expression");
      return inner;
    }

    if (token.type === "num") {
      return { value: new MathDecimal(token.value), percent: false };
    }

    if (token.type === "const") {
      return {
        value:
          token.name === "PI"
            ? MathDecimal.acos(-1)
            : new MathDecimal(1).exp(),
        percent: false,
      };
    }

    if (token.type === "var") {
      if (xValue === undefined) throw new Error("Invalid expression");
      return { value: new MathDecimal(xValue), percent: false };
    }

    if (token.type === "op" && (token.value === "√" || token.value === "∛")) {
      const arg = isOp(peek(), "(") ? parsePrimary() : parseUnary();
      if (token.value === "√") {
        if (arg.value.isNegative()) throw new Error("Math error");
        return { value: requireFinite(arg.value.sqrt()), percent: false };
      }
      return { value: requireFinite(arg.value.cbrt()), percent: false };
    }

    if (token.type === "func") {
      if (!isOp(take(), "(")) throw new Error("Invalid expression");
      const arg = parseExpression();
      if (token.name === "atan2") {
        if (!isOp(take(), ",")) throw new Error("Invalid expression");
        const arg2 = parseExpression();
        if (!isOp(take(), ")")) throw new Error("Invalid expression");
        const y = arg.value.toNumber();
        const x = arg2.value.toNumber();
        if (!Number.isFinite(y) || !Number.isFinite(x)) throw new Error("Math error");
        if (y === 0 && x === 0) throw new Error("Undefined");
        const rad = Math.atan2(y, x);
        let out = radiansToAngle(rad, angleMode);
        if (Math.abs(out) < 1e-15) out = 0;
        else if (
          (angleMode === "DEG" || angleMode === "GRAD") &&
          Math.abs(out - Math.round(out)) < 1e-12
        ) {
          out = Math.round(out);
        }
        return { value: requireFinite(new MathDecimal(out)), percent: false };
      }
      if (!isOp(take(), ")")) throw new Error("Invalid expression");
      const vDec = arg.value;
      const v = vDec.toNumber();
      let out: Decimal;
      switch (token.name) {
        case "sin":
        case "cos":
        case "tan":
        case "asin":
        case "acos":
        case "atan":
          out = new MathDecimal(evalTrig(token.name, v, angleMode));
          break;
        case "sinh":
          out = new MathDecimal(Math.sinh(v));
          break;
        case "cosh":
          out = new MathDecimal(Math.cosh(v));
          break;
        case "tanh":
          out = new MathDecimal(Math.tanh(v));
          break;
        case "asinh":
          out = new MathDecimal(Math.asinh(v));
          break;
        case "acosh":
          if (v < 1) throw new Error("Math error");
          out = new MathDecimal(Math.acosh(v));
          break;
        case "atanh":
          if (Math.abs(v) >= 1) throw new Error("Math error");
          out = new MathDecimal(Math.atanh(v));
          break;
        case "log":
        case "log10":
          if (vDec.lte(0)) throw new Error("Math error");
          out = vDec.log(10);
          break;
        case "ln":
          if (vDec.lte(0)) throw new Error("Math error");
          out = vDec.ln();
          break;
        case "sqrt":
          if (vDec.isNegative()) throw new Error("Math error");
          out = vDec.sqrt();
          break;
        case "cbrt":
          out = vDec.cbrt();
          break;
        case "abs":
          out = vDec.abs();
          break;
        default:
          throw new Error("Invalid expression");
      }
      return { value: requireFinite(out), percent: false };
    }

    throw new Error("Invalid expression");
  };

  const parsed = parseExpression();
  if (index !== tokens.length) throw new Error("Invalid expression");
  return parsed.value;
}

/**
 * Safely evaluates standard and scientific calculator expressions.
 */
export function evaluateExpression(
  raw: string,
  angleMode: AngleMode = "DEG",
  precision: PrecisionMode = "auto",
): string {
  const trimmed = raw.trim();
  if (!trimmed) return "0";
  let depth = 0;
  for (const ch of trimmed) {
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    if (depth < 0) throw new Error("Invalid expression");
  }
  const balanced = depth > 0 ? `${trimmed}${")".repeat(depth)}` : trimmed;
  const tokens = tokenizeMathExpression(balanced, false);
  const value = evaluateTokens(tokens, angleMode);
  return formatNumber(value, precision);
}

function stripGraphPrefix(rawExpr: string): string {
  return rawExpr
    .trim()
    .replace(/^y\s*=\s*/i, "")
    .replace(/^f\s*\(\s*x\s*\)\s*=\s*/i, "");
}

/**
 * Validates whether a graph expression is syntactically valid (independent of domain at any single x).
 */
export function validateGraphExpression(rawExpr: string): boolean {
  const body = stripGraphPrefix(rawExpr);
  if (!body) return false;
  try {
    const tokens = tokenizeMathExpression(body, true);
    evaluateTokens(tokens, "RAD", 1);
    return true;
  } catch (error) {
    if (error instanceof Error && error.message === "Invalid expression") {
      return false;
    }
    // Domain errors (e.g., sqrt(x - 5) at x = 1 or 1/0) are still syntactically valid expressions
    return true;
  }
}

export interface GraphViewport {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  pad: number;
  plotW: number;
  plotH: number;
}

export function mathToScreen(
  x: number,
  y: number,
  vp: GraphViewport,
): { sx: number; sy: number } {
  const sx = vp.pad + ((x - vp.minX) / (vp.maxX - vp.minX)) * vp.plotW;
  const sy = vp.pad + (1 - (y - vp.minY) / (vp.maxY - vp.minY)) * vp.plotH;
  return { sx, sy };
}

export function screenToMath(
  sx: number,
  sy: number,
  vp: GraphViewport,
): { x: number; y: number } {
  const x = vp.minX + ((sx - vp.pad) / vp.plotW) * (vp.maxX - vp.minX);
  const y = vp.minY + (1 - (sy - vp.pad) / vp.plotH) * (vp.maxY - vp.minY);
  return { x, y };
}

export interface GraphSampleResult {
  segments: { x: number; y: number; sx: number; sy: number }[][];
  pathD: string;
}

/**
 * Samples f(x) across [minX, maxX] into continuous curve segments,
 * breaking across undefined domains and vertical asymptotes/discontinuities.
 */
export function sampleGraphCurve(
  rawExpr: string,
  vp: GraphViewport,
  steps = 280,
  customEval?: (x: number) => number,
): GraphSampleResult {
  const yRange = vp.maxY - vp.minY;
  const halfSpan = yRange / 2;
  const yCullMin = vp.minY - halfSpan * 4;
  const yCullMax = vp.maxY + halfSpan * 4;
  const evalFn = customEval ?? ((x: number) => evaluateGraphPoint(rawExpr, x));

  const segments: { x: number; y: number; sx: number; sy: number }[][] = [];
  let current: { x: number; y: number; sx: number; sy: number }[] = [];
  let d = "";
  let prevX = vp.minX;
  let prevY = NaN;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = vp.minX + t * (vp.maxX - vp.minX);
    const y = evalFn(x);

    if (!Number.isFinite(y) || y < yCullMin || y > yCullMax) {
      if (current.length > 0) {
        segments.push(current);
        current = [];
      }
      prevX = x;
      prevY = NaN;
      continue;
    }

    let penUp = current.length === 0;
    if (!penUp && Number.isFinite(prevY)) {
      const jump = Math.abs(y - prevY);
      if (jump > yRange * 0.8) {
        const midY = evalFn((prevX + x) / 2);
        const low = Math.min(prevY, y);
        const high = Math.max(prevY, y);
        if (
          !Number.isFinite(midY) ||
          midY < low - yRange * 0.25 ||
          midY > high + yRange * 0.25 ||
          (prevY * y < 0 && jump > yRange * 1.2)
        ) {
          segments.push(current);
          current = [];
          penUp = true;
        }
      }
    }

    const { sx, sy } = mathToScreen(x, y, vp);
    current.push({ x, y, sx, sy });
    d += `${penUp ? "M" : "L"}${sx.toFixed(1)},${sy.toFixed(1)} `;
    prevX = x;
    prevY = y;
  }

  if (current.length > 0) {
    segments.push(current);
  }

  return { segments, pathD: d };
}

/**
 * Evaluates a math function string f(x) at a given x for the Graph Calculator.
 */
export function evaluateGraphPoint(rawExpr: string, x: number): number {
  const body = stripGraphPrefix(rawExpr);
  if (!body) return NaN;
  try {
    const tokens = tokenizeMathExpression(body, true);
    const val = evaluateTokens(tokens, "RAD", x).toNumber();
    return Number.isFinite(val) ? val : NaN;
  } catch {
    return NaN;
  }
}

/**
 * Finds approximate real roots (where f(x) = 0) in [minX, maxX] via sign-change bisection.
 */
export function findRootsInRange(
  rawExpr: string,
  minX: number,
  maxX: number,
  samples = 160,
): { x: number; y: number }[] {
  const roots: { x: number; y: number }[] = [];
  const step = (maxX - minX) / samples;
  let prevX = minX;
  let prevY = evaluateGraphPoint(rawExpr, prevX);
  if (Number.isFinite(prevY) && Math.abs(prevY) < 1e-4) {
    roots.push({ x: Number(prevX.toFixed(3)), y: 0 });
  }

  for (let i = 1; i <= samples; i++) {
    const x = minX + i * step;
    const y = evaluateGraphPoint(rawExpr, x);

    if (Number.isFinite(prevY) && Number.isFinite(y)) {
      if (Math.abs(y) < 1e-4) {
        roots.push({ x: Number(x.toFixed(3)), y: 0 });
      } else if (prevY * y < 0) {
        let lo = prevX;
        let hi = x;
        let fLo = prevY;
        for (let iter = 0; iter < 20; iter++) {
          const mid = (lo + hi) / 2;
          const fMid = evaluateGraphPoint(rawExpr, mid);
          if (!Number.isFinite(fMid)) break;
          if (fLo * fMid <= 0) {
            hi = mid;
          } else {
            lo = mid;
            fLo = fMid;
          }
        }
        const rootX = (lo + hi) / 2;
        const rootY = evaluateGraphPoint(rawExpr, rootX);
        if (Number.isFinite(rootY) && Math.abs(rootY) < 1e-2) {
          roots.push({ x: Number(rootX.toFixed(3)), y: 0 });
        }
      }
    }
    prevX = x;
    prevY = y;
  }

  return roots.filter(
    (r, idx, arr) => idx === 0 || Math.abs(r.x - arr[idx - 1].x) > 0.05,
  );
}

/**
 * Finds approximate intersections between two functions f(x) and g(x) in [minX, maxX].
 */
export function findIntersectionsInRange(
  exprA: string,
  exprB: string,
  minX: number,
  maxX: number,
  samples = 160,
): { x: number; y: number }[] {
  const hits: { x: number; y: number }[] = [];
  const step = (maxX - minX) / samples;
  let prevX = minX;
  let prevDiff =
    evaluateGraphPoint(exprA, prevX) - evaluateGraphPoint(exprB, prevX);

  for (let i = 1; i <= samples; i++) {
    const x = minX + i * step;
    const ya = evaluateGraphPoint(exprA, x);
    const yb = evaluateGraphPoint(exprB, x);
    const diff = ya - yb;

    if (Number.isFinite(prevDiff) && Number.isFinite(diff)) {
      if (prevDiff * diff <= 0 && Math.abs(prevDiff - diff) < 50) {
        let lo = prevX;
        let hi = x;
        let dLo = prevDiff;
        for (let iter = 0; iter < 20; iter++) {
          const mid = (lo + hi) / 2;
          const dMid =
            evaluateGraphPoint(exprA, mid) - evaluateGraphPoint(exprB, mid);
          if (!Number.isFinite(dMid)) break;
          if (dLo * dMid <= 0) {
            hi = mid;
          } else {
            lo = mid;
            dLo = dMid;
          }
        }
        const ix = (lo + hi) / 2;
        const iy = evaluateGraphPoint(exprA, ix);
        if (Number.isFinite(iy)) {
          hits.push({ x: Number(ix.toFixed(3)), y: Number(iy.toFixed(3)) });
        }
      }
    }
    prevX = x;
    prevDiff = diff;
  }

  return hits.filter(
    (p, idx, arr) => idx === 0 || Math.abs(p.x - arr[idx - 1].x) > 0.05,
  );
}
