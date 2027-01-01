/**
 * Calculator logic without any DOM, so it can be tested on its own.
 * Keys: "0"–"9", ".", "+", "−", "×", "/", "=", "clear", "back", "sign".
 */

const ERROR = "Error";
const MAX_DIGITS = 14;

export function formatCalcNum(n) {
  if (!Number.isFinite(n)) return ERROR;
  const abs = Math.abs(n);
  if (abs !== 0 && (abs > 1e12 || abs < 1e-6)) {
    return n.toExponential(6)
      .replace(/(\.\d*?)0+e/, "$1e")
      .replace(/\.e/, "e")
      .replace(/e\+?/, "e");
  }
  return String(parseFloat(n.toPrecision(12)));
}

function evaluate(a, b, op) {
  switch (op) {
    case "+": return a + b;
    case "−": return a - b;
    case "×": return a * b;
    default:  return b === 0 ? NaN : a / b;
  }
}

export function createCalc() {
  const calc = {};

  // `replaceNext`: the display shows a result or an operand already taken,
  // so the next digit starts a new number.
  function reset(display = "0") {
    calc.display = display;
    calc.previous = null;
    calc.operator = null;
    calc.replaceNext = true;
  }

  function digit(d) {
    if (calc.replaceNext) {
      calc.display = d === "." ? "0." : d;
      calc.replaceNext = false;
    } else if (d === ".") {
      if (!calc.display.includes(".")) calc.display += ".";
    } else if (calc.display === "0" || calc.display === "-0") {
      calc.display = calc.display.replace("0", d);
    } else if (calc.display.replace(/[-.]/g, "").length < MAX_DIGITS) {
      calc.display += d;
    }
  }

  function operator(op) {
    if (calc.display === ERROR) return;
    const current = parseFloat(calc.display);
    if (calc.operator !== null && !calc.replaceNext) {
      const result = evaluate(calc.previous, current, calc.operator);
      if (!Number.isFinite(result)) return reset(ERROR);
      calc.display = formatCalcNum(result);
      calc.previous = result;
    } else {
      calc.previous = current;
    }
    calc.operator = op;
    calc.replaceNext = true;
  }

  function equals() {
    if (calc.operator === null) return;
    reset(formatCalcNum(evaluate(calc.previous, parseFloat(calc.display), calc.operator)));
  }

  function back() {
    if (calc.replaceNext) return reset();
    calc.display = calc.display.slice(0, -1);
    if (calc.display === "" || calc.display === "-") calc.display = "0";
  }

  function sign() {
    if (calc.display === ERROR) return;
    if (calc.replaceNext && (calc.operator !== null || calc.display === "0")) {
      // Right after an operator: start a negative number instead of
      // flipping the operand that was already taken.
      calc.display = "-0";
      calc.replaceNext = false;
    } else {
      calc.display = calc.display.startsWith("-")
        ? calc.display.slice(1)
        : "-" + calc.display;
    }
  }

  function press(key) {
    if (/^[\d.]$/.test(key)) digit(key);
    else if (/^[+−×/]$/.test(key)) operator(key);
    else if (key === "=") equals();
    else if (key === "clear") reset();
    else if (key === "back") back();
    else if (key === "sign") sign();
  }

  reset();
  return {
    press,
    get display() { return calc.display; },
    /** The operator waiting for its second number, or null. */
    get pendingOperator() { return calc.replaceNext ? calc.operator : null; },
    get history() {
      return calc.operator === null ? "" : `${formatCalcNum(calc.previous)} ${calc.operator}`;
    },
  };
}
