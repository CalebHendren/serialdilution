import test from "node:test";
import assert from "node:assert/strict";
import { createCalc } from "../../js/calc-engine.js";

/** Press space-separated keys; multi-digit numbers are typed digit by digit. */
function run(keys) {
  const calc = createCalc();
  for (const token of keys.split(" ")) {
    for (const key of /^[\d.]+$/.test(token) ? token : [token]) calc.press(key);
  }
  return calc.display;
}

const cases = {
  "arithmetic": [["12 + 3 =", "15"], ["7 − 9 =", "-2"], ["6 × 7 =", "42"], ["1 / 8 =", "0.125"], [".1 + .2 =", "0.3"]],
  "chains run left to right": [["2 + 3 × 4 =", "20"], ["100 / 4 / 5 =", "5"]],
  "the last operator pressed wins": [["8 + × 2 =", "16"]],
  "sign after an operator starts a negative number": [["5 × sign 3 =", "-15"], ["5 + sign sign 3 =", "8"], ["5 × 3 sign =", "-15"]],
  "sign first": [["sign 5 =", "-5"], ["sign .5", "-0.5"], ["5 sign sign", "5"]],
  "sign on a result": [["2 + 3 = sign", "-5"], ["2 + 3 = sign × 2 =", "-10"]],
  "division by zero": [["1 / 0 =", "Error"], ["1 / 0 + 5", "5"], ["1 / 0 = sign", "Error"], ["1 / 0 = 4 + 1 =", "5"], ["1 / 0 = + 2", "2"]],
  "a digit after = starts over": [["2 + 3 = 7", "7"]],
  "backspace": [["123 back", "12"], ["5 sign back", "0"], ["5 + 3 back 4 =", "9"], ["2 + 3 = back", "0"]],
  "large and small results": [["3000000000 × 1000 =", "3e12"], ["1 / 10000000 =", "1e-7"]],
  "one decimal point": [["1.2.3", "1.23"]],
};

for (const [name, list] of Object.entries(cases)) {
  test(name, () => {
    for (const [keys, expected] of list) assert.equal(run(keys), expected, keys);
  });
}

test("a pending operator is highlighted and shown in the history", () => {
  const calc = createCalc();
  calc.press("5"); calc.press("×");
  assert.equal(calc.pendingOperator, "×");
  assert.equal(calc.history, "5 ×");
  calc.press("2");
  assert.equal(calc.pendingOperator, null);
  calc.press("=");
  assert.equal(calc.history, "");
});
