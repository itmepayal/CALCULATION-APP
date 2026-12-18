import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Decimal } from "decimal.js";
import {
  convertCurrencyDecimal,
  currencyFlag,
  currencyFractionDigits,
  currencySearchText,
  formatCurrencyAmount,
  parseCurrencyAmount,
  parseCurrencyRateRows,
  validateCurrencyRatesCache,
} from "../currency";
import { getCurrencyMetadata } from "../currencyMetadata";

describe("Currency metadata & flags", () => {
  it("maps major currencies to accurate flags", () => {
    const expected: Record<string, string> = {
      INR: "🇮🇳",
      USD: "🇺🇸",
      EUR: "🇪🇺",
      GBP: "🇬🇧",
      AED: "🇦🇪",
      JPY: "🇯🇵",
      CAD: "🇨🇦",
      AUD: "🇦🇺",
      CHF: "🇨🇭",
      CNY: "🇨🇳",
      SAR: "🇸🇦",
      SGD: "🇸🇬",
      NZD: "🇳🇿",
      BRL: "🇧🇷",
      ZAR: "🇿🇦",
    };
    for (const [code, flag] of Object.entries(expected)) {
      assert.equal(currencyFlag(code), flag, `Expected ${code} -> ${flag}`);
    }
  });

  it("does not assign single-country flags to multi-country regional or supranational currencies", () => {
    for (const code of ["XOF", "XAF", "XCD", "XPF", "XDR"]) {
      const meta = getCurrencyMetadata(code);
      if (!meta) throw new Error(`Missing metadata for ${code}`);
      assert.equal(meta.flag, undefined, `${code} should not have a single-country flag`);
      assert.ok(
        meta.flagKind === "regional" || meta.flagKind === "supranational",
        `${code} should be regional or supranational`,
      );
    }
  });

  it("supports searching by country, currency name, ISO code, and symbol", () => {
    const inrText = currencySearchText({ code: "INR", name: "Indian Rupee", symbol: "₹" });
    assert.ok(inrText.includes("india"));
    assert.ok(inrText.includes("inr"));
    assert.ok(inrText.includes("₹"));

    const eurText = currencySearchText({ code: "EUR", name: "Euro", symbol: "€" });
    assert.ok(eurText.includes("european union"));
  });
});

describe("Currency conversion & formatting", () => {
  const rates = { USD: 1, INR: 84.5, EUR: 0.92, JPY: 150.25, BHD: 0.376 };

  it("converts amounts accurately with Decimal precision", () => {
    const usdToInr = convertCurrencyDecimal("100", "USD", "INR", rates);
    assert.equal(usdToInr.toFixed(2), "8450.00");

    const eurToInr = convertCurrencyDecimal("10", "EUR", "INR", rates);
    const expected = new Decimal(10).times(84.5).dividedBy(0.92);
    assert.ok(eurToInr.minus(expected).abs().lt("1e-12"));
  });

  it("handles zero and same-currency conversions", () => {
    assert.equal(convertCurrencyDecimal("0", "USD", "INR", rates).toNumber(), 0);
    assert.equal(convertCurrencyDecimal("42.5", "USD", "USD", rates).toString(), "42.5");
  });

  it("rejects negative, invalid, or missing-rate conversions", () => {
    assert.throws(() => parseCurrencyAmount("-10"));
    assert.throws(() => parseCurrencyAmount("abc"));
    assert.throws(() => convertCurrencyDecimal("10", "USD", "ZZZ", rates));
  });

  it("applies ISO 4217 decimal precision and regional digit grouping", () => {
    assert.equal(currencyFractionDigits("JPY"), 0);
    assert.equal(currencyFractionDigits("BHD"), 3);
    assert.equal(currencyFractionDigits("USD"), 2);

    assert.equal(
      formatCurrencyAmount("123456.78", { code: "INR", name: "Indian Rupee", symbol: "₹" }),
      "₹ 1,23,456.78",
    );
    assert.equal(
      formatCurrencyAmount("123456.78", { code: "USD", name: "US Dollar", symbol: "$" }),
      "$ 123,456.78",
    );
    assert.equal(
      formatCurrencyAmount("1500.6", { code: "JPY", name: "Japanese Yen", symbol: "¥" }),
      "¥ 1,501",
    );
  });

  it("parses and validates Frankfurter v2 rate payloads", () => {
    const cache = parseCurrencyRateRows(
      [
        { base: "USD", quote: "INR", rate: 84.5, date: "2026-12-17" },
        { base: "USD", quote: "EUR", rate: 0.92, date: "2026-12-17" },
      ],
      [
        { iso_code: "USD", name: "United States Dollar", symbol: "$", type: "currency" },
        { iso_code: "INR", name: "Indian Rupee", symbol: "₹", type: "currency" },
        { iso_code: "EUR", name: "Euro", symbol: "€", type: "currency" },
      ],
    );
    assert.equal(validateCurrencyRatesCache(cache), true);
    assert.equal(cache.rates.INR, 84.5);
  });
});
