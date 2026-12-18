export type AngleMode = "DEG" | "RAD" | "GRAD";
export type PrecisionMode = "auto" | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error("Invalid factorial");
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round(a * b)) / gcd(a, b);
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
  value: number,
  precision: PrecisionMode = "auto",
): string {
  if (!Number.isFinite(value)) {
    throw new Error("Math error");
  }
  const cleaned = Math.abs(value) < 1e-12 ? 0 : value;
  if (precision === "auto") {
    return String(Number(cleaned.toPrecision(10)));
  }
  return Number(cleaned.toFixed(precision)).toString();
}

/**
 * Preprocesses implicit multiplication and human math symbols into JS Math calls.
 */
function preprocessExpression(raw: string): string {
  let expr = raw
    .trim()
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/°/g, "")
    .replace(/π/g, "Math.PI")
    // Standalone Euler's constant `e` (not part of scientific notation like 1e5 or words)
    .replace(/(^|[^0-9a-zA-Z_.])e(?![a-zA-Z0-9_+-])/g, "$1Math.E")
    // n-th root: 3√(8) or 3√8 -> ((8)**(1/(3)))
    .replace(/(\d+(?:\.\d+)?)√\(([^()]+)\)/g, "(($2)**(1/($1)))")
    .replace(/(\d+(?:\.\d+)?)√(\d+(?:\.\d+)?)/g, "(($2)**(1/($1)))")
    // Cube root: ∛(x) or ∛x
    .replace(/∛\(/g, "Math.cbrt(")
    .replace(/∛(\d+(?:\.\d+)?)/g, "Math.cbrt($1)")
    // Square root: √(x) or √x
    .replace(/√\(/g, "Math.sqrt(")
    .replace(/√(\d+(?:\.\d+)?)/g, "Math.sqrt($1)")
    // Factorial: 5! or (3+2)!
    .replace(/(\d+)!/g, (_, n) => String(factorial(Number(n))))
    .replace(/\^/g, "**");

  // Implicit multiplication: 2(3), (2)(3), 2Math.PI, 2sin(
  expr = expr
    .replace(/(\d|\))(\()/g, "$1*$2")
    .replace(/(\))(\d)/g, "$1*$2")
    .replace(/(\d)(Math\.(?:PI|E))/g, "$1*$2")
    .replace(/(Math\.(?:PI|E))(\d|\()/g, "$1*$2")
    .replace(/(\d)(a?(?:sin|cos|tan)|log|ln)\(/g, "$1*$2(");

  expr = expr
    .replace(/\basin\(/g, "Math.asin(")
    .replace(/\bacos\(/g, "Math.acos(")
    .replace(/\batan\(/g, "Math.atan(")
    .replace(/\bsin\(/g, "Math.sin(")
    .replace(/\bcos\(/g, "Math.cos(")
    .replace(/\btan\(/g, "Math.tan(")
    .replace(/\blog\(/g, "Math.log10(")
    .replace(/\bln\(/g, "Math.log(")
    .replace(/\babs\(/g, "Math.abs(");

  return expr;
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

  const expr = preprocessExpression(trimmed);

  const tokens = expr.match(/Math\.(?:PI|E|asin|acos|atan|sin|cos|tan|log10|log|sqrt|cbrt|abs)|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|\*\*|[()+\-*/%!]|\s+/g);
  if (!tokens) throw new Error("Invalid expression");
  const compact = tokens.filter((token) => !/^\s+$/.test(token));
  if (compact.join("") !== expr.replace(/\s+/g, "")) throw new Error("Invalid expression");
  let index = 0;
  const peek = () => compact[index];
  const take = () => compact[index++];
  const requireFinite = (value: number) => {
    if (!Number.isFinite(value)) throw new Error("Math error");
    return value;
  };
  type ParsedValue = { value: number; percent: boolean };
  const parseExpression = (): ParsedValue => {
    let left = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const operator = take();
      const right = parseTerm();
      const delta = right.percent ? left.value * right.value : right.value;
      left = { value: requireFinite(operator === "+" ? left.value + delta : left.value - delta), percent: false };
    }
    return left;
  };
  const parseTerm = (): ParsedValue => {
    let left = parseUnary();
    while (["*", "/"].includes(peek() ?? "")) {
      const operator = take();
      const right = parseUnary();
      if (operator === "/" && right.value === 0) throw new Error("Division by zero");
      left = { value: requireFinite(operator === "*" ? left.value * right.value : left.value / right.value), percent: false };
    }
    return left;
  };
  const parseUnary = (): ParsedValue => {
    if (peek() === "+") { take(); return parseUnary(); }
    if (peek() === "-") { take(); const value = parseUnary(); return { value: -value.value, percent: value.percent }; }
    return parsePower();
  };
  const parsePower = (): ParsedValue => {
    let result = parsePostfix();
    if (peek() === "**") { take(); const exponent = parseUnary(); result = { value: requireFinite(result.value ** exponent.value), percent: false }; }
    return result;
  };
  const parsePostfix = (): ParsedValue => {
    let result = parsePrimary();
    while (peek() === "%" || peek() === "!") {
      const operator = take();
      if (operator === "%") result = { value: result.value / 100, percent: true };
      else result = { value: factorial(result.value), percent: false };
    }
    return result;
  };
  const parsePrimary = (): ParsedValue => {
    const token = take();
    if (!token) throw new Error("Invalid expression");
    if (token === "(") {
      const inner = parseExpression();
      if (take() !== ")") throw new Error("Invalid expression");
      return inner;
    }
    if (/^(?:\d|\.)/.test(token)) return { value: Number(token), percent: false };
    const constants: Record<string, number> = { "Math.PI": Math.PI, "Math.E": Math.E };
    if (token in constants) return { value: constants[token], percent: false };
    const angleFactor =
      angleMode === "DEG"
        ? Math.PI / 180
        : angleMode === "GRAD"
          ? Math.PI / 200
          : 1;
    const functions: Record<string, (value: number) => number> = {
      "Math.sin": (v) => Math.sin(v * angleFactor),
      "Math.cos": (v) => Math.cos(v * angleFactor),
      "Math.tan": (v) => {
        const rad = v * angleFactor;
        if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error("Undefined");
        return Math.tan(rad);
      },
      "Math.asin": (v) => Math.asin(v) / angleFactor,
      "Math.acos": (v) => Math.acos(v) / angleFactor,
      "Math.atan": (v) => Math.atan(v) / angleFactor,
      "Math.log10": Math.log10,
      "Math.log": Math.log,
      "Math.sqrt": Math.sqrt,
      "Math.cbrt": Math.cbrt,
      "Math.abs": Math.abs,
    };
    const fn = functions[token];
    if (!fn || take() !== "(") throw new Error("Invalid expression");
    const argument = parseExpression();
    if (take() !== ")") throw new Error("Invalid expression");
    return { value: requireFinite(fn(argument.value)), percent: false };
  };
  const parsed = parseExpression();
  if (index !== compact.length) throw new Error("Invalid expression");
  return formatNumber(parsed.value, precision);
}

/**
 * Evaluates a math function string f(x) at a given x for the Graph Calculator.
 */
export function evaluateGraphPoint(rawExpr: string, x: number): number {
  let expr = rawExpr
    .trim()
    .replace(/^y\s*=\s*/i, "")
    .replace(/^f\(x\)\s*=\s*/i, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/π/g, "Math.PI")
    .replace(/(^|[^0-9a-zA-Z_.])e(?![a-zA-Z0-9_+-])/g, "$1Math.E")
    .replace(/\^/g, "**")
    .replace(/(\d)(x)/gi, "$1*$2")
    .replace(/(x)(\d)/gi, "$1*$2")
    .replace(/(\d)\(/g, "$1*(")
    .replace(/\)(\d|x)/gi, ")*$1")
    .replace(/\basin\(/g, "Math.asin(")
    .replace(/\bacos\(/g, "Math.acos(")
    .replace(/\batan\(/g, "Math.atan(")
    .replace(/\bsin\(/g, "Math.sin(")
    .replace(/\bcos\(/g, "Math.cos(")
    .replace(/\btan\(/g, "Math.tan(")
    .replace(/\blog\(/g, "Math.log10(")
    .replace(/\bln\(/g, "Math.log(")
    .replace(/\bsqrt\(/g, "Math.sqrt(")
    .replace(/\bcbrt\(/g, "Math.cbrt(")
    .replace(/\babs\(/g, "Math.abs(");

  const stripped = expr
    .replace(
      /Math\.(PI|E|asin|acos|atan|sin|cos|tan|log10|log|sqrt|cbrt|abs)/g,
      "",
    )
    .replace(/\bx\b/gi, "");

  if (!expr.trim() || !/^[0-9+\-*/().\s*]*$/.test(stripped)) {
    return NaN;
  }

  try {
    const val = Function("x", `"use strict"; return (${expr});`)(x) as number;
    return typeof val === "number" && Number.isFinite(val) ? val : NaN;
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
        if (Number.isFinite(rootY) && Math.abs(rootY) < 0.5) {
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
