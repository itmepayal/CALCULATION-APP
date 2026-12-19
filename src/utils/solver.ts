import { decimalToFraction } from "./math";

export interface SolverStep {
  title: string;
  detail: string;
}

export interface SolverResult {
  success: boolean;
  answer: string;
  formula?: string;
  steps: SolverStep[];
  note?: string;
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const clean = Object.is(n, -0) ? 0 : n;
  return String(Number(clean.toPrecision(12)));
}

const MAX_EXPRESSION_LENGTH = 512;
const MAX_TOKEN_COUNT = 256;
const MAX_NESTING_DEPTH = 64;

function isSolverFailure(answer: string, note: string): SolverResult {
  return { success: false, answer, steps: [], note };
}

/**
 * Parses a polynomial side in x up to degree 3: returns [c0, c1, c2, c3] for c0 + c1*x + c2*x^2 + c3*x^3.
 * Returns null if unsupported syntax (e.g. non-polynomial functions or variables other than x).
 */
export function parsePolynomialSide(raw: string): [number, number, number, number] | null {
  if (typeof raw !== "string" || raw.length > MAX_EXPRESSION_LENGTH) return null;
  if (/\d\s+\d/.test(raw)) return null;
  const source = raw
    .replace(/\s+/g, "")
    .replace(/×/g, "*")
    .replace(/−/g, "-")
    .toLowerCase();
  if (!source) return null;
  const normalized = source
    .replace(/(\d)(x|\()/g, "$1*$2")
    .replace(/(x|\))(\d|x|\()/g, "$1*$2");
  const tokens = normalized.match(/(?:\d+(?:\.\d*)?|\.\d+)|x|[()+\-*/^]/g);
  if (!tokens || tokens.length > MAX_TOKEN_COUNT || tokens.join("") !== normalized) return null;
  let index = 0;
  let depth = 0;
  type Polynomial = [number, number, number, number];
  const add = (a: Polynomial, b: Polynomial, sign = 1): Polynomial => [
    a[0] + sign * b[0], a[1] + sign * b[1], a[2] + sign * b[2], a[3] + sign * b[3],
  ];
  const multiply = (a: Polynomial, b: Polynomial): Polynomial => {
    const result: Polynomial = [0, 0, 0, 0];
    for (let left = 0; left < 4; left++) {
      for (let right = 0; right < 4; right++) {
        if (left + right > 3 && a[left] !== 0 && b[right] !== 0) throw new Error("Degree exceeds 3");
        if (left + right <= 3) result[left + right] += a[left] * b[right];
      }
    }
    return result;
  };
  const parseSum = (): Polynomial => {
    let value = parseProduct();
    while (tokens[index] === "+" || tokens[index] === "-") {
      const sign = tokens[index++] === "+" ? 1 : -1;
      value = add(value, parseProduct(), sign);
    }
    return value;
  };
  const parseProduct = (): Polynomial => {
    let value = parseUnary();
    while (tokens[index] === "*" || tokens[index] === "/") {
      const operator = tokens[index++];
      const right = parseUnary();
      if (operator === "*") {
        value = multiply(value, right);
      } else {
        if (right[0] === 0 || right[1] !== 0 || right[2] !== 0 || right[3] !== 0) {
          throw new Error("Only division by a non-zero constant is supported.");
        }
        value = value.map((coefficient) => coefficient / right[0]) as Polynomial;
      }
    }
    return value;
  };
  const parseUnary = (): Polynomial => {
    if (tokens[index] === "+") { index++; return parseUnary(); }
    if (tokens[index] === "-") { index++; return parseUnary().map((coefficient) => -coefficient) as Polynomial; }
    return parsePower();
  };
  const parsePower = (): Polynomial => {
    let value = parsePrimary();
    if (tokens[index] === "^") {
      index++;
      const exponent = parseUnary();
      if (exponent[1] !== 0 || exponent[2] !== 0 || exponent[3] !== 0 || !Number.isInteger(exponent[0]) || exponent[0] < 0 || exponent[0] > 3) throw new Error("Unsupported exponent");
      const original = value;
      value = [1, 0, 0, 0];
      for (let power = 0; power < exponent[0]; power++) value = multiply(value, original);
    }
    return value;
  };
  const parsePrimary = (): Polynomial => {
    const token = tokens[index++];
    if (!token) throw new Error("Unexpected end");
    if (token === "(") {
      depth++;
      if (depth > MAX_NESTING_DEPTH) throw new Error("Expression is nested too deeply");
      const value = parseSum();
      if (tokens[index++] !== ")") throw new Error("Missing closing bracket");
      depth--;
      return value;
    }
    if (token === "x") return [0, 1, 0, 0];
    const number = Number(token);
    if (!Number.isFinite(number)) throw new Error("Invalid number");
    return [number, 0, 0, 0];
  };
  try {
    const coefficients = parseSum();
    return index === tokens.length && coefficients.every(Number.isFinite) ? coefficients : null;
  } catch {
    return null;
  }
}

export function formatPolynomial(coeffs: [number, number, number, number]): string {
  const parts: string[] = [];
  for (let deg = 3; deg >= 0; deg--) {
    const c = coeffs[deg];
    if (c === 0) continue;
    const sign = c < 0 ? "−" : "+";
    const absC = Math.abs(c);
    const coeffStr = deg === 0 || absC !== 1 ? fmt(absC) : "";
    const varStr = deg === 0 ? "" : deg === 1 ? "x" : `x^${deg}`;
    parts.push(`${parts.length === 0 ? (c < 0 ? "−" : "") : ` ${sign} `}${coeffStr}${varStr}`);
  }
  return parts.length ? parts.join("") : "0";
}

/**
 * Simplifies algebraic polynomial expressions in x (collects like terms).
 */
export function simplifyAlgebraic(raw: string): SolverResult {
  const coeffs = parsePolynomialSide(raw);
  if (!coeffs) {
    return {
      success: false,
      answer: "Unsupported expression",
      steps: [],
      note: "Enter a polynomial in x up to degree 3 using addition, subtraction, multiplication, powers, and brackets.",
    };
  }

  const simplified = formatPolynomial(coeffs);
  return {
    success: true,
    answer: simplified,
    formula: /[()]/.test(raw) ? "Expand products and combine like terms" : "Combine like terms with matching powers of x",
    steps: [
      { title: "Original expression", detail: raw.trim() },
      ...(/[()]/.test(raw) ? [{ title: "Expand products", detail: "Multiply each term in every factor, then combine like terms." }] : []),
      {
        title: "Group coefficients by power",
        detail: `x³: ${fmt(coeffs[3])}, x²: ${fmt(coeffs[2])}, x: ${fmt(coeffs[1])}, constant: ${fmt(coeffs[0])}`,
      },
      { title: "Simplified expression", detail: simplified },
    ],
  };
}

/**
 * Solves an equation in x (linear, quadratic, or cubic) with step-by-step explanations.
 */
export function solveEquation(raw: string): SolverResult {
  if (typeof raw !== "string" || raw.length > MAX_EXPRESSION_LENGTH) {
    return isSolverFailure("Invalid equation", "Equation must be no longer than 512 characters.");
  }
  const parts = raw.split("=");
  if (parts.length !== 2) {
    return {
      success: false,
      answer: "Invalid equation",
      steps: [],
      note: "Enter an equation with one '=' sign, such as 2x + 5 = 15 or x^2 - 5x + 6 = 0.",
    };
  }

  const lhs = parsePolynomialSide(parts[0]);
  const rhs = parsePolynomialSide(parts[1]);
  if (!lhs || !rhs) {
    return {
      success: false,
      answer: "Unsupported equation",
      steps: [],
      note: "Step-by-step solving supports polynomial equations in x up to degree 3.",
    };
  }

  // Move everything to LHS: lhs - rhs = 0
  const net: [number, number, number, number] = [
    lhs[0] - rhs[0],
    lhs[1] - rhs[1],
    lhs[2] - rhs[2],
    lhs[3] - rhs[3],
  ];
  if (!net.every(Number.isFinite)) {
    return isSolverFailure("Result out of range", "Equation coefficients exceed the supported numeric range.");
  }

  const standardForm = `${formatPolynomial(net)} = 0`;

  // Cubic
  if (net[3] !== 0) {
    return solveCubic(net, raw, standardForm);
  }

  // Quadratic: ax^2 + bx + c = 0
  if (net[2] !== 0) {
    return solveQuadraticCoeffs(net[2], net[1], net[0], raw, standardForm);
  }

  // Linear: bx + c = 0
  const b = net[1];
  const c = net[0];
  if (b === 0) {
    if (c === 0) {
      return {
        success: true,
        answer: "Infinitely many solutions",
        steps: [
          { title: "Standard form", detail: "0 = 0" },
          { title: "Conclusion", detail: "Both sides are identical for all real x." },
        ],
      };
    }
    return {
      success: true,
      answer: "No solution",
      steps: [
        { title: "Standard form", detail: standardForm },
        { title: "Conclusion", detail: `${fmt(c)} = 0 is a contradiction, so no solution exists.` },
      ],
    };
  }

  const x = -c / b;
  if (!Number.isFinite(x)) {
    return isSolverFailure("Result out of range", "The solution exceeds the supported numeric range.");
  }
  const frac = decimalToFraction(x);
  const steps: SolverStep[] = [
    { title: "Original equation", detail: raw.trim() },
    { title: "Move all terms to one side", detail: standardForm },
    { title: "Isolate x term", detail: `${fmt(b)}x = ${fmt(-c)}` },
    {
      title: "Divide by coefficient of x",
      detail: `x = ${fmt(-c)} / ${fmt(b)} = ${fmt(x)}${frac && !Number.isInteger(x) ? ` (${frac})` : ""}`,
    },
  ];

  return {
    success: true,
    answer: `x = ${fmt(x)}${frac && !Number.isInteger(x) ? ` (${frac})` : ""}`,
    formula: "ax + b = 0  ⇒  x = -b / a",
    steps,
  };
}

export function solveQuadraticCoeffs(
  a: number,
  b: number,
  c: number,
  original = `${a}x^2 + ${b}x + ${c} = 0`,
  standardForm = `${formatPolynomial([c, b, a, 0])} = 0`,
): SolverResult {
  if (![a, b, c].every(Number.isFinite)) {
    return isSolverFailure("Invalid coefficients", "Enter finite numeric coefficients.");
  }
  if (a === 0) {
    return solveEquation(`${b}x + ${c} = 0`);
  }

  const coefficientScale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
  const aa = a / coefficientScale;
  const bb = b / coefficientScale;
  const cc = c / coefficientScale;
  const disc = bb * bb - 4 * aa * cc;
  const rawDisc = b * b - 4 * a * c;
  const vertexX = -bb / (2 * aa);
  const rawVertexY = a * vertexX * vertexX + b * vertexX + c;
  const vertexY = Number.isFinite(rawVertexY)
    ? rawVertexY
    : (aa * vertexX * vertexX + bb * vertexX + cc) * coefficientScale;
  if (![disc, vertexX, vertexY].every(Number.isFinite)) {
    return isSolverFailure("Result out of range", "These coefficients exceed the supported numeric range.");
  }

  const displayDisc = Number.isFinite(rawDisc) ? fmt(rawDisc) : `${fmt(disc)} (scaled)`;
  const steps: SolverStep[] = [
    { title: "Original equation", detail: original.trim() },
    { title: "Standard form (ax² + bx + c = 0)", detail: standardForm },
    {
      title: "Identify coefficients",
      detail: `a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}`,
    },
    {
      title: "Compute discriminant (Δ = b² − 4ac)",
      detail: `Δ = (${fmt(b)})² − 4(${fmt(a)})(${fmt(c)}) = ${displayDisc}`,
    },
  ];

  if (disc > 0) {
    const sqrtD = Math.sqrt(disc);
    const q = -0.5 * (bb + (bb < 0 ? -sqrtD : sqrtD));
    const x1 = q / aa;
    const x2 = q === 0 ? (-bb - sqrtD) / (2 * aa) : cc / q;
    if (![x1, x2].every(Number.isFinite)) {
      return isSolverFailure("Result out of range", "The quadratic roots exceed the supported numeric range.");
    }
    steps.push({
      title: "Apply quadratic formula",
      detail: Number.isFinite(rawDisc)
        ? `x = (${fmt(-b)} ± √${fmt(rawDisc)}) / ${fmt(2 * a)}`
        : `x = (${fmt(-bb)} ± √${fmt(disc)}) / ${fmt(2 * aa)}`,
    });
    steps.push({
      title: "Two distinct real roots",
      detail: `x₁ = ${fmt(x1)}, x₂ = ${fmt(x2)}`,
    });
    steps.push({
      title: "Parabola vertex",
      detail: `(${fmt(vertexX)}, ${fmt(vertexY)})`,
    });
    return {
      success: true,
      answer: `x₁ = ${fmt(x1)},  x₂ = ${fmt(x2)}`,
      formula: "x = (−b ± √(b² − 4ac)) / (2a)",
      steps,
    };
  }

  if (disc === 0) {
    const x = -bb / (2 * aa);
    if (!Number.isFinite(x)) {
      return isSolverFailure("Result out of range", "The quadratic root exceeds the supported numeric range.");
    }
    steps.push({
      title: "Discriminant is 0 (one repeated root)",
      detail: `x = ${fmt(-bb)} / ${fmt(2 * aa)} = ${fmt(x)}`,
    });
    return {
      success: true,
      answer: `x = ${fmt(x)} (double root)`,
      formula: "x = −b / (2a)",
      steps,
    };
  }

  const realPart = -bb / (2 * aa);
  const imagPart = Math.sqrt(-disc) / Math.abs(2 * aa);
  if (![realPart, imagPart].every(Number.isFinite)) {
    return isSolverFailure("Result out of range", "The complex roots exceed the supported numeric range.");
  }
  steps.push({
    title: "Negative discriminant (complex conjugate roots)",
    detail: `x = ${fmt(realPart)} ± ${fmt(imagPart)}i`,
  });
  return {
    success: true,
    answer: `x = ${fmt(realPart)} ± ${fmt(imagPart)}i`,
    formula: "x = (−b ± i√|Δ|) / (2a)",
    steps,
  };
}

function solveCubic(
  net: [number, number, number, number],
  original: string,
  standardForm: string,
): SolverResult {
  const [d, c, b, a] = net;
  if (![a, b, c, d].every(Number.isFinite) || a === 0) {
    return isSolverFailure("Invalid cubic equation", "Cubic coefficients must be finite.");
  }
  const A = b / a;
  const B = c / a;
  const C = d / a;
  const p = B - (A * A) / 3;
  const q = (2 * A * A * A) / 27 - (A * B) / 3 + C;
  const halfQ = q / 2;
  const thirdP = p / 3;
  const discriminant = halfQ * halfQ + thirdP * thirdP * thirdP;
  if (![A, B, C, p, q, discriminant].every(Number.isFinite)) {
    return isSolverFailure("Result out of range", "These cubic coefficients exceed the supported numeric range.");
  }
  const roots: string[] = [];
  let detail: string;
  if (discriminant > 0) {
    const sqrtD = Math.sqrt(discriminant);
    const u = Math.cbrt(-halfQ + sqrtD);
    const v = Math.cbrt(-halfQ - sqrtD);
    const real = u + v - A / 3;
    const complexReal = -(u + v) / 2 - A / 3;
    const complexImag = (Math.sqrt(3) / 2) * (u - v);
    roots.push(fmt(real), `${fmt(complexReal)} + ${fmt(complexImag)}i`, `${fmt(complexReal)} − ${fmt(complexImag)}i`);
    detail = "One real root and one complex-conjugate pair (Cardano's formula).";
  } else if (discriminant < 0) {
    const radius = 2 * Math.sqrt(-thirdP);
    const cosine = Math.max(-1, Math.min(1, -halfQ / Math.sqrt(-(thirdP * thirdP * thirdP))));
    const angle = Math.acos(cosine);
    for (let k = 0; k < 3; k++) roots.push(fmt(radius * Math.cos((angle + 2 * Math.PI * k) / 3) - A / 3));
    detail = "Three distinct real roots (trigonometric form of Cardano's formula).";
  } else {
    const u = Math.cbrt(-halfQ);
    if (u === 0) {
      roots.push(fmt(-A / 3), fmt(-A / 3), fmt(-A / 3));
      detail = "One real root with multiplicity three.";
    } else {
      roots.push(fmt(2 * u - A / 3), fmt(-u - A / 3), fmt(-u - A / 3));
      detail = "Two distinct real roots; one has multiplicity two.";
    }
  }
  if (roots.some((root) => root === "NaN" || root === "Infinity" || root === "-Infinity")) {
    return isSolverFailure("Result out of range", "The equation's roots exceed the supported numeric range.");
  }
  return {
    success: true,
    answer: `x₁ = ${roots[0]}, x₂ = ${roots[1]}, x₃ = ${roots[2]}`,
    formula: "Solve the depressed cubic using Cardano's formula",
    steps: [
      { title: "Original equation", detail: original.trim() },
      { title: "Standard cubic form", detail: standardForm },
      { title: "Discriminant", detail: `Δ = ${fmt(discriminant)}` },
      { title: "Root classification", detail },
      { title: "Solutions", detail: roots.join(", ") },
    ],
  };
}
