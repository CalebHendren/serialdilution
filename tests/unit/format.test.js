import test from "node:test";
import assert from "node:assert/strict";
import { parseAnswer, formatNumber, formatPlainNumber, formatFractionForSolution } from "../../js/format.js";

test("parseAnswer accepts the usual ways to write a number", () => {
  const same = [
    "1500000", "1,500,000", "1 500 000", "1.5e6", "1.5E6", "1.5 e6", "1.5e+6", "15e5",
    "1.5 x 10^6", "1.5X10^6", "1.5×10^6", "1.5*10^6", "1.5·10^6", "1.5 x 10**6",
    "1.5 × 10⁶", "1.5 x 10^(6)", " 1.5e6 CFU/mL ", "1.5e6 cfu", "1,500,000 CFU per mL",
  ];
  for (const s of same) assert.equal(parseAnswer(s), 1.5e6, s);
  assert.equal(parseAnswer("10^6"), 1e6);
  assert.equal(parseAnswer("10⁶"), 1e6);
  assert.equal(parseAnswer("2 × 10⁻³"), 0.002);
  assert.equal(parseAnswer("2 × 10^−3"), 0.002);
  assert.equal(parseAnswer(".5"), 0.5);
});

test("parseAnswer rejects what it can't read unambiguously", () => {
  for (const s of ["", "  ", "abc", "1,5", "1,50,000", "1500,000", "1.500.000", "1.5 x 106",
    "1.5 x 1000", "0x10", "1e", "x10^6", "1 5", "CFU", "Infinity", "1.5e6e6"]) {
    assert.ok(Number.isNaN(parseAnswer(s)), s);
  }
  assert.ok(Number.isNaN(parseAnswer(null)));
});

test("the app can read back the numbers it displays", () => {
  for (const n of [66, 1230, 53600, 1.5e6, 3e9]) {
    assert.equal(parseAnswer(formatNumber(n, true)), n);
    assert.equal(parseAnswer(formatNumber(n, false)), n);
  }
});

test("formatPlainNumber keeps small values plain and does not round", () => {
  assert.equal(formatPlainNumber(2.25, true), "2.25");
  assert.equal(formatPlainNumber(3.375, true), "3.375");
  assert.equal(formatPlainNumber(150, true), "150");
  assert.equal(formatPlainNumber(1500, true), "1.5 × 10³");
  assert.equal(formatPlainNumber(600750, true), "6.0075 × 10⁵");
  assert.equal(formatPlainNumber(600750, false), "600,750");
});

test("fractions", () => {
  assert.equal(formatFractionForSolution(1, 1000, true), "1 × 10⁻³");
  assert.equal(formatFractionForSolution(1, 1000, false), "1/1,000");
  assert.equal(formatFractionForSolution(4, 9, true), "4/9");
});
