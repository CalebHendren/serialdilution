/**
 * Theme + color-mode controller.
 *
 * Three concepts:
 *   - `preference` → what the student picked: a theme key, or "system" to
 *                    follow the OS. Shown in the picker and saved.
 *   - `theme`      → one of the four named themes (see THEMES).
 *                    Drives [data-theme] on <html> and the look of the page.
 *   - `colorMode`  → "light" | "dark", from the theme. Written to
 *                    [data-color-mode] on <html> so browser-native widgets
 *                    (scrollbars, native form controls) match.
 *
 * Themes are paired so the light/dark toggle keeps the contrast level:
 *   light    ↔ dark
 *   hc-light ↔ hc-dark
 *
 * Keep THEMES / LEGACY_THEMES in step with the pre-paint script in
 * index.html and the selectors in styles/themes.css.
 */

import { config } from "./config.js";
import { KEYS, load, save } from "./storage.js";

/** The preference that follows the OS light/dark setting. */
const SYSTEM = "system";

export const THEMES = [
  { key: "light",    label: "Light",              mode: "light" },
  { key: "hc-light", label: "High Contrast",      mode: "light" },
  { key: "dark",     label: "Dark",               mode: "dark"  },
  { key: "hc-dark",  label: "Dark High Contrast", mode: "dark"  },
];

const PAIRS = {
  "light":    "dark",
  "dark":     "light",
  "hc-light": "hc-dark",
  "hc-dark":  "hc-light",
};

/* Theme keys from earlier versions. Saved choices (and old config.js
   files) that use them map to the nearest current theme. */
const LEGACY_THEMES = {
  "light-default": "light",
  "clean-slate":   "light",
  "lab-slate":     "dark",
  "midnight":      "dark",
};

const THEME_KEYS = new Set(THEMES.map(t => t.key));

/** Picker entries: every theme, plus "follow the OS". */
export const THEME_OPTIONS = [{ key: SYSTEM, label: "System" }, ...THEMES];

/** Return a valid theme key for `key`, or null. */
function normalizeTheme(key) {
  if (THEME_KEYS.has(key)) return key;
  return LEGACY_THEMES[key] ?? null;
}

function modeOf(themeKey) {
  return THEMES.find(t => t.key === themeKey)?.mode ?? "light";
}

function resolveSystemMode() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function defaultThemeForMode(mode) {
  const configured = normalizeTheme(config.defaultTheme);
  if (configured) {
    // Keep the configured contrast level, flipped to the requested mode.
    return modeOf(configured) === mode ? configured : PAIRS[configured];
  }
  return mode === "dark" ? "dark" : "light";
}

/**
 * The preference to start with: the saved one, else the config default.
 */
function initialPreference() {
  const saved = load(KEYS.theme);
  if (saved === SYSTEM) return SYSTEM;
  const savedTheme = normalizeTheme(saved);
  if (savedTheme) return savedTheme;

  const savedMode = load(KEYS.colorMode);
  const mode = (savedMode === "light" || savedMode === "dark")
    ? savedMode
    : config.defaultColorMode;
  return mode === SYSTEM ? SYSTEM : defaultThemeForMode(mode);
}

let preference = SYSTEM;
let currentTheme = null;
let onChangeCb = null;

/** Resolve the preference, paint it, and tell the toolbar. */
function apply() {
  currentTheme = preference === SYSTEM
    ? defaultThemeForMode(resolveSystemMode())
    : preference;
  const mode = modeOf(currentTheme);
  const root = document.documentElement;
  root.setAttribute("data-theme", currentTheme);
  root.setAttribute("data-color-mode", mode);
  if (onChangeCb) onChangeCb({ preference, theme: currentTheme, mode });
}

function announce() {
  const announcer = document.getElementById("themeAnnouncer");
  if (!announcer) return;
  const label = THEMES.find(t => t.key === currentTheme).label;
  announcer.textContent = preference === SYSTEM
    ? `Theme: System, now ${label}`
    : `Theme: ${label}`;
}

/** Apply and save a theme key or "system". */
export function setTheme(key) {
  const next = key === SYSTEM ? SYSTEM : normalizeTheme(key);
  if (!next) return;
  preference = next;
  apply();
  // Both keys are saved because the pre-paint script reads both.
  save(KEYS.theme, preference);
  save(KEYS.colorMode, preference === SYSTEM ? SYSTEM : modeOf(preference));
  announce();
}

export function toggleMode() {
  setTheme(PAIRS[currentTheme]);
}

/**
 * Initialize the theme system. Must be called once on startup.
 * `onChange` receives `{ preference, theme, mode }` now and whenever the
 * theme changes (used to keep the toolbar's select/toggle in sync).
 */
export function initTheme(onChange) {
  onChangeCb = onChange;
  preference = initialPreference();
  apply();

  // Rewrite a legacy saved key so the pre-paint script sees a current one.
  const saved = load(KEYS.theme);
  if (saved && saved !== preference) save(KEYS.theme, preference);

  // Follow mid-session OS changes for as long as the preference is System.
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = () => { if (preference === SYSTEM) apply(); };
  if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
  else mq.addListener(onSystemChange); // older Safari
}
