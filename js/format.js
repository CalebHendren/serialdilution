/**
 * Number formatting + parsing helpers used throughout the UI and
 * solution rendering. Handles scientific notation, sig-fig rounding,
 * comma grouping, Unicode superscript exponents, and fraction display.
 */

export function toSuperscript(num) {
  const map = {
    "-": "⁻", "+": "", "0": "⁰", "1": "¹", "2": "²", "3": "³",
    "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  };
  return String(num).split("").map(c => map[c] ?? c).join("");
}

export function roundToSigFigs(n, sig) {
  if (n === 0) return 0;
  const d = Math.ceil(Math.log10(Math.abs(n)));
  const power = sig - d;
  const factor = Math.pow(10, power);
  return Math.round(n * factor) / factor;
}

export function formatNumber(n, sciMode, sigFigs = 3) {
  if (!isFinite(n)) return "—";

  if (sciMode) {
    const exp = n.toExponential(sigFigs - 1);
    const m = exp.match(/^(-?\d+(?:\.\d+)?)e([+-]?\d+)$/);
    if (!m) return exp;
    const mantissa = m[1];
    const exponent = parseInt(m[2], 10);
    return `${mantissa} × 10${toSuperscript(exponent)}`;
  }

  const rounded = roundToSigFigs(n, sigFigs);
  if (rounded >= 1000) {
    return Math.round(rounded).toLocaleString("en-US");
  }
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

const SUPERSCRIPT_DIGITS = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
  "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
  "⁺": "+", "⁻": "-",
};

// 1500000 · 1,500,000 · 1 500 000 · 1.5 · .5 — separators only where
// thousands separators belong, so "1,5" is rejected instead of read as 15.
const MANTISSA = String.raw`[+-]?(?:\d{1,3}(?:,\d{3})+(?:\.\d*)?|\d{1,3}(?: \d{3})+(?:\.\d*)?|\d+(?:\.\d*)?|\.\d+)`;
const EXPONENT = String.raw`\(?([+-]?\d+)\)?`;
const PLAIN = new RegExp(`^(${MANTISSA})(?: ?e ?${EXPONENT})?$`, "i");
const TIMES_TEN = new RegExp(`^(?:(${MANTISSA}) ?[×x*·⋅•] ?)?10 ?(?:\\^|\\*\\*) ?${EXPONENT}$`, "i");

/**
 * Parse a user-entered answer. Accepts "1200000", "1,200,000", "1.2e6",
 * "1.2 × 10^6" (also with x, * or ·, and with ** for ^), "10^6",
 * "1.2 × 10⁶" (the form the app itself displays), and an optional
 * trailing "CFU" or "CFU/mL". Sci forms work even when sci mode is off.
 * Returns NaN for anything else.
 */
export function parseAnswer(raw) {
  if (typeof raw !== "string") return NaN;
  const s = raw
    .replace(/\s+/g, " ")
    .replace(/−/g, "-")
    .replace(/ ?cfu(?: ?(?:\/|per) ?ml)? ?$/i, "")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g,
      run => "^" + [...run].map(c => SUPERSCRIPT_DIGITS[c]).join(""))
    .trim();
  const m = TIMES_TEN.exec(s) ?? PLAIN.exec(s);
  if (!m) return NaN;
  const mantissa = (m[1] ?? "1").replace(/[, ]/g, "");
  return Number(`${mantissa}e${m[2] ?? 0}`);
}

/**
 * Format a transfer/diluent volume — strips trailing zeros after the
 * decimal point ("9.0" → "9"), keeps significant decimals.
 */
export function formatVol(v) {
  if (Number.isInteger(v)) return v.toLocaleString("en-US");
  return parseFloat(v.toFixed(3)).toLocaleString("en-US", {
    maximumFractionDigits: 3,
  });
}

/**
 * If `intVal` is a clean power of 10 (10, 100, 1000, …), return its
 * exponent. Otherwise return null.
 */
export function powerOfTenExponent(intVal) {
  if (intVal <= 0) return null;
  const log = Math.log10(intVal);
  const r = Math.round(log);
  if (Math.abs(log - r) < 1e-9 && Math.pow(10, r) === intVal) return r;
  return null;
}

/**
 * Format a stepwise dilution label for use in a "× FACTOR" context.
 * In sci mode, drops the redundant "1 ×" mantissa: "× 1 × 10⁻²" →
 * "× 10⁻²".
 */
export function formatStepLabel(lbl, sci) {
  if (!sci) return lbl;
  const [n, d] = lbl.split("/").map(Number);
  if (n === 1) {
    const exp = powerOfTenExponent(d);
    if (exp !== null && exp > 0) {
      return `10${toSuperscript(-exp)}`;
    }
  }
  return lbl;
}

/**
 * Format a fraction for standalone display (e.g. solution-table cells).
 * Power-of-ten denominators become "1 × 10⁻ⁿ" in sci mode.
 */
export function formatFractionForSolution(num, den, sci) {
  if (sci && num === 1) {
    const exp = powerOfTenExponent(den);
    if (exp !== null && exp > 0) {
      return `1 × 10${toSuperscript(-exp)}`;
    }
  }
  const denStr = den.toLocaleString("en-US");
  if (num === 1) return `1/${denStr}`;
  return `${num}/${denStr}`;
}

/**
 * Format an intermediate value in the worked solution. Unlike
 * formatNumber it does not round to 3 significant figures, so each line
 * follows from the one above. In sci mode, values under 1,000 stay plain.
 */
export function formatPlainNumber(n, sci) {
  if (!sci || Math.abs(n) < 1000) return n.toLocaleString("en-US");
  const [mantissa, exponent] = n.toExponential(7).split("e");
  return `${parseFloat(mantissa)} × 10${toSuperscript(parseInt(exponent, 10))}`;
}
