/**
 * Serial Dilution Practice — Instructor Configuration
 * ----------------------------------------------------
 * Edit the values below to tune the app for your course.
 *
 * No build step is required — save this file, reload the browser, and the
 * app picks up the new settings. Anything you leave out falls back to the
 * in-app defaults (see js/config.js), so it's safe to remove keys you
 * don't care about. A value the app can't use is replaced by its default,
 * with a warning in the browser console (F12).
 *
 * The theme keys are:
 *   "light"     Light (Chattanooga State)
 *   "hc-light"  High Contrast
 *   "dark"      Dark (Chattanooga State)
 *   "hc-dark"   Dark High Contrast
 * "hc-light" and "hc-dark" meet WCAG 2.1 AAA contrast.
 */
export default {
  // ============================================================
  // Branding (optional — leave as "" to hide)
  // ============================================================
  appTitle: "Serial Dilution Practice",
  courseName: "",        // e.g. "BIOL 2420 — Preliminary Microbiology"
  instructorName: "",    // e.g. "Dr. R. Koch"

  // ============================================================
  // Gameplay
  // ============================================================
  // How many guesses students get before the worked solution reveals.
  attemptsAllowed: 3,

  // Accept answers within ± this fraction of the true value.
  // 0.02 = ±2%. Bump to 0.05 for early-semester forgiveness.
  toleranceFraction: 0.02,

  // The "countable" colony range on a plate.
  countableRange: [30, 300],

  // false: plates outside the countable range are labeled TFTC (too few
  //        to count) or TNTC (too numerous to count), as in a real lab.
  // true:  every plate shows its exact colony count, so students must
  //        pick out the countable plate from the numbers.
  showExactCounts: false,

  // ============================================================
  // Problem generation
  // ============================================================
  // Fraction of problems where every step is 1/10 or 1/100 (a clean
  // log-decade series). The rest use the mixed factorPool below.
  cleanLogProbability: 0.75,

  // ---- Optional pools ----
  // These have built-in defaults (listed in js/config.js). To change one,
  // remove the "//" in front of its lines and edit the values. Higher
  // weight = appears more often.

  // Dilution factors used when a problem goes "mixed".
  // factorPool: [
  //   { label: "1/10", weight: 40 },
  //   { label: "1/5",  weight: 20 },
  //   { label: "1/4",  weight: 10 },
  // ],

  // Plated volumes in mL.
  // volumePool: [
  //   { value: 0.1, weight: 50 },
  //   { value: 0.5, weight: 50 },
  // ],

  // The unit used for all three dilution steps in a problem.
  // unitPool: [
  //   { value: "µL", weight: 60 },
  //   { value: "mL", weight: 40 },
  // ],

  // [transfer, diluent] volume pairs for a factor, where
  // transfer / (transfer + diluent) = factor. List only the factors you
  // want to change. A factor with no pairs gets one made up for it.
  // stepVolumes: {
  //   "µL": { "1/4": [[100, 300], [250, 750]] },
  //   "mL": { "1/4": [[1, 3]] },
  // },

  // ============================================================
  // Appearance defaults
  // ============================================================
  // First-load theme if the student has not picked one yet.
  // One of: light, hc-light, dark, hc-dark. With defaultColorMode
  // "system", a dark OS gets the dark partner of this theme
  // (light → dark, hc-light → hc-dark).
  defaultTheme: "light",

  // First-load color mode: "light", "dark", or "system".
  // "system" follows the student's OS preference.
  defaultColorMode: "system",

  // Whether the calculator opens automatically on desktop. Students can
  // still toggle it on mobile; this only affects desktop's auto-show.
  showCalculatorOnDesktop: true,
};
