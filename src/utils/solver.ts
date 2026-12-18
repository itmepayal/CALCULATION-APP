import { decimalToFraction, gcd } from "./math";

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
  const clean = Math.abs(n) < 1e-10 ? 0 : n;
  return String(Number(clean.toPrecision(8)));
}

/**
 * Parses a polynomial side in x up to degree 3: returns [c0, c1, c2, c3] for c0 + c1*x + c2*x^2 + c3*x^3.
 * Returns null if unsupported syntax (e.g. non-polynomial functions or variables other than x).
 */
export function parsePolynomialSide(raw: string): [number, number, number, number] | null {
  const source = raw
    .replace(/\s+/g, "")
    .replace(/×/g, "*")
    .replace(/−/g, "-")
    .toLowerCase();
  if (!source) return [0, 0, 0, 0];
  const normalized = source
    .replace(/(\d)(x|\()/g, "$1*$2")
    .replace(/(x|\))(\d|x|\()/g, "$1*$2");
  const tokens = normalized.match(/(?:\d+(?:\.\d*)?|\.\d+)|x|[()+\-*/^]/g);
  if (!tokens || tokens.join("") !== normalized) return null;
  let index = 0;
  type Polynomial = [number, number, number, number];
  const add = (a: Polynomial, b: Polynomial, sign = 1): Polynomial => [
    a[0] + sign * b[0], a[1] + sign * b[1], a[2] + sign * b[2], a[3] + sign * b[3],
  ];
  const multiply = (a: Polynomial, b: Polynomial): Polynomial => {
    const result: Polynomial = [0, 0, 0, 0];
    for (let left = 0; left < 4; left++) {
      for (let right = 0; right < 4; right++) {
        if (left + right > 3 && Math.abs(a[left] * b[right]) > 1e-10) throw new Error("Degree exceeds 3");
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
    while (tokens[index] === "*") {
      index++;
      value = multiply(value, parseUnary());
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
      const value = parseSum();
      if (tokens[index++] !== ")") throw new Error("Missing closing bracket");
      return value;
    }
    if (token === "x") return [0, 1, 0, 0];
    const number = Number(token);
    if (!Number.isFinite(number)) throw new Error("Invalid number");
    return [number, 0, 0, 0];
  };
  try {
    const coefficients = parseSum();
    return index === tokens.length ? coefficients : null;
  } catch {
    return null;
  }
}

export function formatPolynomial(coeffs: [number, number, number, number]): string {
  const parts: string[] = [];
  for (let deg = 3; deg >= 0; deg--) {
    const c = coeffs[deg];
    if (Math.abs(c) < 1e-10) continue;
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

  const standardForm = `${formatPolynomial(net)} = 0`;

  // Cubic
  if (Math.abs(net[3]) > 1e-10) {
    return solveCubic(net, raw, standardForm);
  }

  // Quadratic: ax^2 + bx + c = 0
  if (Math.abs(net[2]) > 1e-10) {
    return solveQuadraticCoeffs(net[2], net[1], net[0], raw, standardForm);
  }

  // Linear: bx + c = 0
  const b = net[1];
  const c = net[0];
  if (Math.abs(b) < 1e-10) {
    if (Math.abs(c) < 1e-10) {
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
  if (Math.abs(a) < 1e-10) {
    return solveEquation(`${b}x + ${c} = 0`);
  }

  const disc = b * b - 4 * a * c;
  const vertexX = -b / (2 * a);
  const vertexY = a * vertexX * vertexX + b * vertexX + c;

  const steps: SolverStep[] = [
    { title: "Original equation", detail: original.trim() },
    { title: "Standard form (ax² + bx + c = 0)", detail: standardForm },
    {
      title: "Identify coefficients",
      detail: `a = ${fmt(a)}, b = ${fmt(b)}, c = ${fmt(c)}`,
    },
    {
      title: "Compute discriminant (Δ = b² − 4ac)",
      detail: `Δ = (${fmt(b)})² − 4(${fmt(a)})(${fmt(c)}) = ${fmt(disc)}`,
    },
  ];

  if (disc > 1e-10) {
    const sqrtD = Math.sqrt(disc);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    steps.push({
      title: "Apply quadratic formula",
      detail: `x = (${fmt(-b)} ± √${fmt(disc)}) / ${fmt(2 * a)}`,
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

  if (Math.abs(disc) <= 1e-10) {
    const x = -b / (2 * a);
    steps.push({
      title: "Discriminant is 0 (one repeated root)",
      detail: `x = ${fmt(-b)} / ${fmt(2 * a)} = ${fmt(x)}`,
    });
    return {
      success: true,
      answer: `x = ${fmt(x)} (double root)`,
      formula: "x = −b / (2a)",
      steps,
    };
  }

  const realPart = -b / (2 * a);
  const imagPart = Math.sqrt(-disc) / Math.abs(2 * a);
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
  const [d, c, b, a] = net; // ax^3 + bx^2 + cx + d = 0
  // Find one real root numerically via Newton-Raphson / bisection
  const f = (x: number) => ((a * x + b) * x + c) * x + d;
  const df = (x: number) => (3 * a * x + 2 * b) * x + c;

  let root1 = 0;
  for (let guess of [0, 1, -1, 2, -2, 5, -5, 10, -10]) {
    let x = guess;
    for (let i = 0; i < 40; i++) {
      const fx = f(x);
      const dfx = df(x);
      if (Math.abs(fx) < 1e-10) break;
      if (Math.abs(dfx) < 1e-12) {
        x += 0.1;
        continue;
      }
      x -= fx / dfx;
    }
    if (Math.abs(f(x)) < 1e-6) {
      root1 = x;
      break;
    }
  }

  // Synthetic division by (x - root1) -> qa*x^2 + qb*x + qc = 0
  const qa = a;
  const qb = b + qa * root1;
  const qc = c + qb * root1;

  const quad = solveQuadraticCoeffs(qa, qb, qc);
  const steps: SolverStep[] = [
    { title: "Original equation", detail: original.trim() },
    { title: "Standard cubic form", detail: standardForm },
    { title: "First real root (numerical)", detail: `x₁ ≈ ${fmt(root1)}` },
    {
      title: "Reduce to quadratic via synthetic division",
      detail: `${formatPolynomial([qc, qb, qa, 0])} = 0`,
    },
    { title: "Remaining roots", detail: quad.answer },
  ];

  return {
    success: true,
    answer: `x₁ = ${fmt(root1)},  ${quad.answer}`,
    formula: "ax³ + bx² + cx + d = 0 (deflated by (x − x₁))",
    steps,
  };
}

/**
 * Simplifies a fraction num/den with step-by-step GCD reduction.
 */
export function simplifyFraction(num: number, den: number): SolverResult {
  if (!Number.isInteger(num) || !Number.isInteger(den) || den === 0) {
    return {
      success: false,
      answer: "Invalid fraction",
      steps: [],
      note: "Enter integer numerator and non-zero integer denominator.",
    };
  }
  const sign = (num < 0) !== (den < 0) ? -1 : 1;
  const absN = Math.abs(num);
  const absD = Math.abs(den);
  const divisor = gcd(absN, absD);
  const sNum = sign * (absN / divisor);
  const sDen = absD / divisor;
  const decimal = num / den;

  const steps: SolverStep[] = [
    { title: "Original fraction", detail: `${num} / ${den}` },
    { title: "Find GCD of numerator & denominator", detail: `GCD(${absN}, ${absD}) = ${divisor}` },
    {
      title: "Divide both by GCD",
      detail: `${sNum}/${sDen}${sDen === 1 ? ` = ${sNum}` : ""}`,
    },
    { title: "Decimal equivalent", detail: fmt(decimal) },
  ];

  if (Math.abs(sNum) > sDen && sDen > 1) {
    const whole = Math.trunc(sNum / sDen);
    const rem = Math.abs(sNum % sDen);
    steps.push({ title: "Mixed number", detail: `${whole} ${rem}/${sDen}` });
  }

  return {
    success: true,
    answer: sDen === 1 ? String(sNum) : `${sNum}/${sDen}`,
    formula: "(a ÷ GCD) / (b ÷ GCD)",
    steps,
  };
}

/**
 * Simplifies a ratio (e.g. [12, 18] -> "2 : 3").
 */
export function simplifyRatio(values: number[]): SolverResult {
  if (values.length < 2 || values.some((v) => !Number.isFinite(v) || v <= 0)) {
    return {
      success: false,
      answer: "Invalid ratio",
      steps: [],
      note: "Enter at least two positive numbers separated by ':' or ','.",
    };
  }

  // Scale decimals to integers if needed
  const ints = values.map((v) => Math.round(v * 1000));
  const common = ints.reduce((acc, v) => gcd(acc, v), ints[0]);
  const simplified = ints.map((v) => v / common);

  return {
    success: true,
    answer: simplified.join(" : "),
    formula: "Divide every term by their greatest common divisor",
    steps: [
      { title: "Original ratio", detail: values.join(" : ") },
      { title: "Simplified ratio", detail: simplified.join(" : ") },
    ],
  };
}
