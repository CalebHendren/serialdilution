/**
 * Loads the instructor-facing config from ../config.js, checks it, fills
 * in anything missing or unusable with the defaults below, and exports a
 * frozen object that the rest of the app imports.
 *
 * A bad value never stops the app: it is replaced and reported with
 * console.warn, so an instructor can see what to fix in the browser console.
 */
import userConfig from "../config.js";

export const DEFAULTS = {
  appTitle: "Serial Dilution Practice",
  courseName: "",
  instructorName: "",

  attemptsAllowed: 3,
  toleranceFraction: 0.02,
  countableRange: [30, 300],
  showExactCounts: false,

  cleanLogProbability: 0.75,

  factorPool: [
    { label: "1/10",  weight: 40 },
    { label: "1/100", weight: 25 },
    { label: "1/5",   weight: 18 },
    { label: "1/2",   weight: 15 },
    { label: "2/3",   weight: 6  },
  ],

  volumePool: [
    { value: 0.1, weight: 50 },
    { value: 0.5, weight: 45 },
    { value: 1.0, weight: 5  },
  ],

  unitPool: [
    { value: "µL", weight: 60 },
    { value: "mL", weight: 40 },
  ],

  // [transfer, diluent] pairs; transfer / (transfer + diluent) = factor.
  stepVolumes: {
    "µL": {
      "1/10":  [[100, 900], [10, 90], [200, 1800], [50, 450]],
      "1/100": [[10, 990], [100, 9900]],
      "1/5":   [[100, 400], [200, 800], [50, 200]],
      "1/2":   [[500, 500], [100, 100], [200, 200], [1000, 1000]],
      "2/3":   [[200, 100], [400, 200], [1000, 500]],
    },
    "mL": {
      "1/10":  [[1, 9], [0.5, 4.5], [2, 18]],
      "1/100": [[0.1, 9.9], [1, 99]],
      "1/5":   [[1, 4], [2, 8]],
      "1/2":   [[1, 1], [0.5, 0.5], [2, 2]],
      "2/3":   [[2, 1], [1, 0.5]],
    },
  },

  defaultTheme: "light",
  defaultColorMode: "system",
  showCalculatorOnDesktop: true,
};

/** Steps used by "clean" problems, whatever the factorPool holds. */
export const CLEAN_LABELS = ["1/10", "1/100"];

const isPositive = (n) => Number.isFinite(n) && n > 0;
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** "1/10" → [1, 10]; null unless it is a fraction between 0 and 1. */
function parseLabel(label) {
  const m = /^(\d+)\/(\d+)$/.exec(label);
  if (!m) return null;
  const n = Number(m[1]), d = Number(m[2]);
  return n > 0 && n < d ? [n, d] : null;
}

/** Accept "uL" and the Greek-mu "μL" as well as the micro-sign "µL". */
function normalizeUnit(unit) {
  return /^[uµμ]l$/i.test(unit) ? "µL" : /^ml$/i.test(unit) ? "mL" : null;
}

/** Make up one sensible [transfer, diluent] pair for a factor. */
function derivePair([n, d], unit) {
  const [scales, maxTotal] = unit === "µL"
    ? [[100, 10, 1], 10000]
    : [[1, 0.1, 0.01], 100];
  const scale = scales.find(s => d * s <= maxTotal) ?? scales[scales.length - 1];
  const tidy = (v) => parseFloat(v.toPrecision(12));
  return [tidy(n * scale), tidy((d - n) * scale)];
}

/**
 * Merge `user` over the defaults and validate the result.
 * Returns { config, warnings }. Pure, so tests can feed it bad configs.
 */
export function buildConfig(user) {
  const warnings = [];
  const warn = (msg) => warnings.push(msg);

  const given = Object.fromEntries(
    Object.entries(isObject(user) ? user : {}).filter(([, v]) => v !== undefined),
  );
  for (const key of Object.keys(given)) {
    if (!(key in DEFAULTS)) warn(`"${key}" is not a known setting; ignored.`);
  }
  const config = { ...DEFAULTS, ...given };

  const check = (key, ok, expected) => {
    if (ok(config[key])) return;
    warn(`${key} must be ${expected}; using the default.`);
    config[key] = DEFAULTS[key];
  };
  const isBool = (v) => typeof v === "boolean";
  const isString = (v) => typeof v === "string";

  check("appTitle", isString, "text");
  check("courseName", isString, "text");
  check("instructorName", isString, "text");
  check("attemptsAllowed", v => Number.isInteger(v) && v >= 1, "a whole number, 1 or more");
  check("toleranceFraction", v => Number.isFinite(v) && v >= 0 && v < 1, "from 0 up to (not including) 1");
  check("countableRange",
    v => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger) && v[0] > 0 && v[0] < v[1],
    "two whole numbers, [low, high]");
  check("cleanLogProbability", v => Number.isFinite(v) && v >= 0 && v <= 1, "from 0 to 1");
  check("defaultTheme", isString, "a theme key");
  check("defaultColorMode", v => ["light", "dark", "system"].includes(v), `"light", "dark" or "system"`);
  check("showCalculatorOnDesktop", isBool, "true or false");
  check("showExactCounts", isBool, "true or false");

  /* Weighted pools: drop entries that can't be used. */
  const cleanPool = (key, convert) => {
    const pool = Array.isArray(config[key]) ? config[key] : [];
    const good = pool.map(item => {
      const converted = isObject(item) && isPositive(item.weight) ? convert(item) : null;
      if (!converted) warn(`${key}: entry ${JSON.stringify(item)} is not usable; ignored.`);
      return converted;
    }).filter(Boolean);
    if (good.length) return good;
    warn(`${key} has no usable entries; using the default.`);
    return DEFAULTS[key].map(convert);
  };

  // The label is what students see, so the factor always comes from it.
  config.factorPool = cleanPool("factorPool", ({ label, factor, weight }) => {
    const frac = parseLabel(label);
    if (!frac) return null;
    const value = frac[0] / frac[1];
    if (factor !== undefined && !(Math.abs(factor - value) < 1e-9)) {
      warn(`factorPool: factor ${factor} does not match label "${label}"; using the label.`);
    }
    return { label, factor: value, weight };
  });
  config.volumePool = cleanPool("volumePool", ({ value, weight }) =>
    isPositive(value) ? { value, weight } : null);
  config.unitPool = cleanPool("unitPool", ({ value, weight }) => {
    const unit = normalizeUnit(value);
    return unit ? { value: unit, weight } : null;
  });

  /* Step volumes: user pairs replace the default pairs factor by factor,
     and every unit ends up with at least one pair for every factor. */
  const userVolumes = {};
  for (const [unit, byLabel] of Object.entries(isObject(given.stepVolumes) ? given.stepVolumes : {})) {
    const key = normalizeUnit(unit);
    if (key && isObject(byLabel)) userVolumes[key] = byLabel;
    else warn(`stepVolumes: "${unit}" is not usable; use "µL" or "mL".`);
  }
  const labels = new Set([...CLEAN_LABELS, ...config.factorPool.map(f => f.label)]);
  config.stepVolumes = {};
  for (const unit of Object.keys(DEFAULTS.stepVolumes)) {
    const source = { ...DEFAULTS.stepVolumes[unit], ...userVolumes[unit] };
    config.stepVolumes[unit] = {};
    for (const label of labels) {
      const frac = parseLabel(label);
      const factor = frac[0] / frac[1];
      const pairs = (Array.isArray(source[label]) ? source[label] : []).filter(pair => {
        const ok = Array.isArray(pair) && pair.length === 2 && pair.every(isPositive) &&
          Math.abs(pair[0] / (pair[0] + pair[1]) - factor) < 1e-9;
        if (!ok) warn(`stepVolumes ${unit} ${label}: ${JSON.stringify(pair)} does not make a ${label} dilution; ignored.`);
        return ok;
      });
      if (!pairs.length) {
        pairs.push(derivePair(frac, unit));
        warn(`stepVolumes ${unit} has no usable pair for ${label}; using ${JSON.stringify(pairs[0])}.`);
      }
      config.stepVolumes[unit][label] = pairs;
    }
  }

  return { config: Object.freeze(config), warnings };
}

const built = buildConfig(userConfig);
built.warnings.forEach(w => console.warn(`config.js: ${w}`));

export const config = built.config;
export const [MIN_COUNTABLE, MAX_COUNTABLE] = config.countableRange;
