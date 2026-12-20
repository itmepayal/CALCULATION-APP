import { Decimal } from "decimal.js";
import { formatNumber, PrecisionMode } from "./math";

Decimal.set({ precision: 50, rounding: Decimal.ROUND_HALF_UP });

export type StandardOperator = "+" | "−" | "×" | "÷";

export interface StandardCalculatorState {
  expression: string;
  exactResult: string;
  lastAnswer: string | null;
  memory: string;
  justEvaluated: boolean;
  error: "" | "Error" | "Cannot divide by zero";
  repeatOperator: StandardOperator | null;
  repeatOperand: string | null;
  historySaved: boolean;
}

export interface KeyResult {
  state: StandardCalculatorState;
  saved?: { expression: string; result: string };
  limitReached?: boolean;
  answerUnavailable?: boolean;
}

const TRAILING_OPERATOR_RE = /[+\-−×÷]$/;
const ENTRY_BOUNDARY_RE = /[+−×÷(]/;

const formatResult = (value: Decimal, precision: PrecisionMode): string =>
  formatNumber(value, precision);

export function evaluateStandardExpression(expression: string): Decimal {
  const tokens = expression.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[()+\-*/%]/g);
  const compact = expression.replace(/\s+/g, "").replace(/[×÷−]/g, (op) => ({ "×": "*", "÷": "/", "−": "-" })[op]!);
  if (!tokens?.length || tokens.join("") !== compact) throw new Error("Invalid expression");
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  type Value = { value: Decimal; percent: boolean };
  const sum = (): Value => {
    let left = product();
    while (peek() === "+" || peek() === "-") {
      const op = take();
      const right = product();
      const delta = right.percent ? left.value.mul(right.value) : right.value;
      left = { value: op === "+" ? left.value.plus(delta) : left.value.minus(delta), percent: false };
    }
    return left;
  };
  const product = (): Value => {
    let left = unary();
    while (peek() === "*" || peek() === "/") {
      const op = take();
      const right = unary();
      if (op === "/" && right.value.isZero()) throw new Error("Cannot divide by zero");
      left = { value: op === "*" ? left.value.mul(right.value) : left.value.div(right.value), percent: false };
      if (!left.value.isFinite()) throw new Error("Error");
    }
    return left;
  };
  const unary = (): Value => {
    if (peek() === "+") { take(); return unary(); }
    if (peek() === "-") { take(); const result = unary(); return { ...result, value: result.value.negated() }; }
    return postfix();
  };
  const postfix = (): Value => {
    const result = primary();
    if (peek() === "%") { take(); return { value: result.value.div(100), percent: true }; }
    return result;
  };
  const primary = (): Value => {
    const token = take();
    if (token === "(") {
      const value = sum();
      if (take() !== ")") throw new Error("Invalid expression");
      return value;
    }
    if (!token || !/^(?:\d|\.)/.test(token)) throw new Error("Invalid expression");
    return { value: new Decimal(token), percent: false };
  };
  const value = sum();
  if (index !== tokens.length || !value.value.isFinite()) throw new Error("Invalid expression");
  return value.value;
}

export function createStandardState(expression = ""): StandardCalculatorState {
  let exactResult = "0";
  let justEvaluated = false;
  if (expression) {
    try {
      exactResult = evaluateStandardExpression(expression).toString();
      justEvaluated = true;
    } catch {
      exactResult = "0";
    }
  }
  return {
    expression,
    exactResult,
    // Restoring or entering an expression is not a successful calculation.
    lastAnswer: null,
    memory: "0",
    justEvaluated,
    error: "",
    repeatOperator: null,
    repeatOperand: null,
    historySaved: false,
  };
}

/** Inserts a saved numeric answer as a complete operand, never into a number. */
export function insertAnswerOperand(
  expression: string,
  answer: string,
  replaceExpression = false,
): string {
  const source = replaceExpression ? "" : expression;
  const trimmed = source.trimEnd();
  const operand = answer.startsWith("-") ? `(${answer})` : answer;
  if (!trimmed) return operand;
  if (trimmed === "-") return `${trimmed}${answer.startsWith("-") ? `(${answer})` : answer}`;
  if (/[+−×÷^(]$/.test(trimmed) || /(?:mod)\s*$/i.test(trimmed)) {
    return `${trimmed}${operand}`;
  }
  return `${trimmed}+${operand}`;
}

export function standardDisplay(state: StandardCalculatorState, precision: PrecisionMode): string {
  if (state.error) return state.error;
  try {
    if (state.justEvaluated) return formatResult(new Decimal(state.exactResult), precision);
    if (!state.expression.trim() || /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(state.expression)) return "";
    if (/[+\-−×÷]$/.test(state.expression)) return "";
    let depth = 0;
    for (const char of state.expression) {
      if (char === "(") depth += 1;
      if (char === ")") depth -= 1;
      if (depth < 0) return "Error";
    }
    return formatResult(evaluateStandardExpression(`${state.expression}${")".repeat(depth)}`), precision);
  } catch (error) {
    return error instanceof Error && error.message === "Cannot divide by zero" ? error.message : "Error";
  }
}

function currentEntryBounds(expression: string): { start: number; end: number; text: string } {
  const wrapped = expression.match(/\((-?\d*\.?\d*)\)$/);
  if (wrapped) {
    const start = expression.length - wrapped[1].length - 1;
    return { start, end: start + wrapped[1].length, text: wrapped[1] };
  }
  let end = expression.length;
  let start = end;
  while (start > 0 && /[\d.]/.test(expression[start - 1])) start -= 1;
  if (start < end && expression[start - 1] === "-") {
    const beforeSign = expression[start - 2];
    if (start === 1 || ENTRY_BOUNDARY_RE.test(beforeSign ?? "")) start -= 1;
  }
  return { start, end, text: expression.slice(start, end) };
}

function currentDigitCount(expression: string): number {
  const { text } = currentEntryBounds(expression);
  return (text.match(/\d/g) ?? []).length;
}

function replaceCurrentEntry(expression: string, replacement: string): string {
  const { start, end } = currentEntryBounds(expression);
  return `${expression.slice(0, start)}${replacement}${expression.slice(end)}`;
}

function toggleCurrentSign(expression: string): string {
  if (!expression) return "-";
  const wrapped = expression.match(/^(.*)\((-?\d*\.?\d*)\)$/);
  if (wrapped) return `${wrapped[1]}${wrapped[2].startsWith("-") ? wrapped[2].slice(1) : `(-${wrapped[2]})`}`;
  if (expression.endsWith("%") || expression.endsWith(")")) return expression;
  const { start, text } = currentEntryBounds(expression);
  if (!text) return `${expression}-`;
  if (new Decimal(text).isZero()) return expression;
  const replacement = text.startsWith("-") ? text.slice(1) : `(-${text})`;
  return `${expression.slice(0, start)}${replacement}`;
}

function applyOperator(left: Decimal, operator: StandardOperator, right: Decimal): Decimal {
  if (operator === "+") return left.plus(right);
  if (operator === "−") return left.minus(right);
  if (operator === "×") return left.mul(right);
  if (right.isZero()) throw new Error("Cannot divide by zero");
  return left.div(right);
}

function lastBinaryOperation(expression: string): { index: number; operator: StandardOperator } | null {
  let depth = 0;
  let found: { index: number; operator: StandardOperator } | null = null;
  for (let index = 0; index < expression.length; index += 1) {
    const char = expression[index];
    if (char === "(") depth += 1;
    else if (char === ")") depth -= 1;
    else if (depth === 0 && ["+", "−", "×", "÷"].includes(char)) {
      const previous = expression[index - 1];
      if ((char === "+" || char === "−") && (index === 0 || /[+−×÷(]/.test(previous ?? ""))) continue;
      found = { index, operator: char as StandardOperator };
    }
  }
  return found;
}

export function pressStandardKey(
  state: StandardCalculatorState,
  key: string,
  precision: PrecisionMode = "auto",
): KeyResult {
  const next = { ...state };
  if (state.expression.length >= 256 && (/^\d$/.test(key) || [".", "%", "+", "−", "×", "÷"].includes(key))) {
    return { state: next, limitReached: true };
  }
  if (key === "AC") return {
    state: {
      ...createStandardState(),
      lastAnswer: state.lastAnswer,
      memory: state.memory,
    },
  };
  if (key === "ANS") {
    if (state.lastAnswer === null) return { state: next, answerUnavailable: true };
    next.expression = insertAnswerOperand(
      next.expression,
      state.lastAnswer,
      next.justEvaluated,
    );
    next.justEvaluated = false;
    next.error = "";
    next.repeatOperator = null;
    next.repeatOperand = null;
    next.historySaved = false;
    return { state: next };
  }
  if (key === "MC") return { state: { ...next, memory: "0" } };
  if (next.error) {
    if (/^\d$/.test(key)) return { state: { ...createStandardState(key), memory: next.memory } };
    if (key !== "DEL") return { state: next };
  }
  if (/^\d$/.test(key)) {
    const { expression } = next;
    if (next.justEvaluated) {
      next.expression = key;
      next.justEvaluated = false;
    } else if (currentDigitCount(expression) >= 15 || expression.endsWith("%")) {
      return { state: next, limitReached: expression.endsWith("%") ? false : true };
    } else {
      const { start, end, text } = currentEntryBounds(expression);
      if (text === "0" || text === "-0") {
        const prefix = text === "-0" ? "-" : "";
        next.expression = `${expression.slice(0, start)}${prefix}${key}${expression.slice(end)}`;
      } else {
        next.expression = `${expression.slice(0, end)}${key}${expression.slice(end)}`;
      }
    }
    next.error = "";
    next.historySaved = false;
    return { state: next };
  }
  if (key === ".") {
    const source = next.justEvaluated ? "" : next.expression;
    if (source.endsWith("%")) return { state: next };
    const { text } = currentEntryBounds(source);
    if (text.includes(".")) return { state: next };
    const { end } = currentEntryBounds(source);
    next.expression = `${source.slice(0, end)}${text ? "." : "0."}${source.slice(end)}`;
    next.justEvaluated = false;
    next.error = "";
    return { state: next };
  }
  if (key === "DEL") {
    if (next.justEvaluated) return { state: { ...next, expression: "0", exactResult: "0", justEvaluated: false, error: "", repeatOperator: null, repeatOperand: null } };
    next.expression = next.expression.slice(0, -1);
    if (!next.expression || next.expression === "-") next.expression = "0";
    next.error = "";
    return { state: next };
  }
  if (key === "±") {
    if (next.justEvaluated) {
      next.exactResult = new Decimal(next.exactResult).isZero() ? "0" : new Decimal(next.exactResult).negated().toString();
      next.lastAnswer = next.exactResult;
      next.expression = next.exactResult;
    } else {
      next.expression = toggleCurrentSign(next.expression);
    }
    next.error = "";
    return { state: next };
  }
  if (key === "%") {
    if (next.justEvaluated) {
      next.expression = `${next.exactResult}%`;
      next.justEvaluated = false;
    } else if (!next.expression || TRAILING_OPERATOR_RE.test(next.expression) || next.expression.endsWith("%") || next.expression.endsWith("(")) return { state: next };
    else next.expression += "%";
    return { state: next };
  }
  if (["+", "−", "×", "÷"].includes(key)) {
    const operator = key as StandardOperator;
    if (next.error) return { state: next };
    if (next.justEvaluated) next.expression = next.exactResult;
    if (!next.expression) {
      if (operator !== "−") return { state: next };
      next.expression = "-";
    } else if (next.expression === "-" || next.expression === "−") {
      if (operator !== "−") return { state: next };
    } else if (TRAILING_OPERATOR_RE.test(next.expression)) {
      next.expression = `${next.expression.slice(0, -1)}${key}`;
    } else {
      next.expression += key;
    }
    next.justEvaluated = false;
    next.error = "";
    next.historySaved = false;
    return { state: next };
  }
  if (key === "M+") return updateMemory(next, 1);
  if (key === "M−" || key === "M-") return updateMemory(next, -1);
  if (key === "MS") return storeMemory(next);
  if (key === "MC") return { state: { ...next, memory: "0" } };
  if (key === "MR") {
    const memoryDec = new Decimal(next.memory);
    if (memoryDec.isZero() && (!next.expression || next.expression === "0")) {
      return { state: next };
    }
    const memory = memoryDec.toString();
    if (next.justEvaluated || !next.expression || next.expression === "0") next.expression = memory;
    else if (TRAILING_OPERATOR_RE.test(next.expression)) {
      next.expression += memoryDec.isNegative() ? `(${memory})` : memory;
    } else next.expression = replaceCurrentEntry(next.expression, memory);
    next.justEvaluated = false;
    next.error = "";
    return { state: next };
  }
  if (key === "=") {
    if (next.error) return { state: next };
    if (!next.expression.trim() || TRAILING_OPERATOR_RE.test(next.expression)) return { state: next };
    if (next.justEvaluated && next.repeatOperator && next.repeatOperand !== null) {
      try {
        next.exactResult = applyOperator(new Decimal(next.exactResult), next.repeatOperator, new Decimal(next.repeatOperand)).toString();
        next.lastAnswer = next.exactResult;
        return { state: { ...next, justEvaluated: true, error: "" } };
      } catch (error) {
        return { state: { ...next, error: error instanceof Error && error.message.includes("divide") ? "Cannot divide by zero" : "Error", justEvaluated: true } };
      }
    }
    try {
      const evaluated = evaluateStandardExpression(next.expression);
      const operation = lastBinaryOperation(next.expression);
      next.exactResult = evaluated.toString();
      next.lastAnswer = next.exactResult;
      next.repeatOperator = operation?.operator ?? null;
      if (operation) {
        const left = evaluateStandardExpression(next.expression.slice(0, operation.index));
        const rightText = next.expression.slice(operation.index + 1).trim();
        const right = evaluateStandardExpression(rightText);
        const isStandalonePercent = /^(?:-?(?:\d+(?:\.\d*)?|\.\d+)%|\(-?(?:\d+(?:\.\d*)?|\.\d+)%\))$/.test(rightText);
        const isRelativePercent = isStandalonePercent && (operation.operator === "+" || operation.operator === "−");
        next.repeatOperand = (isRelativePercent ? left.mul(right) : right).toString();
      } else {
        next.repeatOperand = null;
      }
      const shouldSave = !next.historySaved && next.expression.trim().length > 0;
      next.justEvaluated = true;
      next.error = "";
      next.historySaved = true;
      return { state: next, saved: shouldSave ? { expression: state.expression, result: next.exactResult } : undefined };
    } catch (error) {
      const message = error instanceof Error && error.message === "Cannot divide by zero" ? "Cannot divide by zero" : "Error";
      return { state: { ...next, error: message, justEvaluated: true } };
    }
  }
  return { state: next };
}

function storeMemory(state: StandardCalculatorState): KeyResult {
  try {
    const current = state.justEvaluated ? new Decimal(state.exactResult) : evaluateStandardExpression(state.expression);
    return {
      state: {
        ...state,
        memory: current.toString(),
        exactResult: current.toString(),
        lastAnswer: current.toString(),
        justEvaluated: true,
      },
    };
  } catch {
    return { state };
  }
}

function updateMemory(state: StandardCalculatorState, sign: 1 | -1): KeyResult {
  try {
    const current = state.justEvaluated ? new Decimal(state.exactResult) : evaluateStandardExpression(state.expression);
    const memory = new Decimal(state.memory);
    return { state: {
      ...state,
      memory: (sign === 1 ? memory.plus(current) : memory.minus(current)).toString(),
      exactResult: current.toString(),
      lastAnswer: current.toString(),
      justEvaluated: true,
    } };
  } catch {
    return { state };
  }
}

export function standardFraction(value: string, maxDenominator = 10000): string | null {
  const decimalValue = new Decimal(value);
  if (!decimalValue.isFinite()) return null;
  if (decimalValue.isInteger()) return `${decimalValue.toFixed(0)}/1`;
  const sign = decimalValue.isNegative() ? "-" : "";
  const positive = decimalValue.abs();
  for (let denominator = 1; denominator <= maxDenominator; denominator += 1) {
    const numerator = positive.mul(denominator).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
    if (positive.minus(numerator.div(denominator)).abs().lte("1e-40")) {
      const n = BigInt(numerator.toFixed(0));
      const d = BigInt(denominator);
      const divisor = bigintGcd(n, d);
      return `${sign}${n / divisor}/${d / divisor}`;
    }
  }
  return null;
}

function bigintGcd(a: bigint, b: bigint): bigint {
  let x = a;
  let y = b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x || 1n;
}
