/**
 * Theme + color-mode controller.
 *
 * Two concepts:
 *   - `theme`      → one of the four named themes (see THEMES).
 *                    Drives [data-theme] on <html> and the look of the page.
 *   - `colorMode`  → "light" | "dark" | "system". When "system" we resolve
 *                    via prefers-color-scheme and continue listening for
 *                    changes. The resolved value is written to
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
 * Compute the theme + mode to apply on first load.
 * Honors any saved values; otherwise falls back to config defaults.
 */
function resolveInitial() {
  const savedTheme = normalizeTheme(load(KEYS.theme));
  if (savedTheme) {
    return { theme: savedTheme, mode: modeOf(savedTheme), source: "saved" };
  }

  const savedMode = load(KEYS.colorMode);
  const desired = (savedMode === "light" || savedMode === "dark")
    ? savedMode
    : (config.defaultColorMode || "system");
  const resolvedMode = desired === "light" || desired === "dark"
    ? desired
    : resolveSystemMode();
  return {
    theme: defaultThemeForMode(resolvedMode),
    mode: resolvedMode,
    source: desired === "system" ? "system" : "config",
  };
}

let currentTheme = null;
let currentMode = null;
let onChangeCb = null;

function applyToDOM(theme, mode) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.setAttribute("data-color-mode", mode);
}

function announce(theme) {
  const announcer = document.getElementById("themeAnnouncer");
  if (announcer) {
    const label = THEMES.find(t => t.key === theme)?.label ?? theme;
    announcer.textContent = `Theme: ${label}`;
  }
}

export function setTheme(themeKey, { announce: shouldAnnounce = true } = {}) {
  const key = normalizeTheme(themeKey);
  if (!key) return;
  currentTheme = key;
  currentMode = modeOf(key);
  applyToDOM(currentTheme, currentMode);
  save(KEYS.theme, currentTheme);
  save(KEYS.colorMode, currentMode);
  if (shouldAnnounce) announce(currentTheme);
  if (onChangeCb) onChangeCb({ theme: currentTheme, mode: currentMode });
}

export function toggleMode() {
  setTheme(PAIRS[currentTheme] ?? defaultThemeForMode(currentMode === "dark" ? "light" : "dark"));
}

export function getCurrentTheme() { return currentTheme; }
export function getCurrentMode()  { return currentMode; }

/**
 * Initialize theme system. Must be called once on startup.
 * `onChange` receives `{ theme, mode }` whenever the theme changes
 * (used to keep the toolbar's select/toggle in sync).
 */
export function initTheme(onChange) {
  onChangeCb = onChange || null;
  const { theme, mode, source } = resolveInitial();
  currentTheme = theme;
  currentMode = mode;
  applyToDOM(theme, mode);

  // Rewrite a legacy saved key so the pre-paint script sees a current one.
  const saved = load(KEYS.theme);
  if (saved && saved !== theme && source === "saved") save(KEYS.theme, theme);

  // If we're following the system pref (no saved choice yet), keep
  // listening so a mid-session OS change flips the page.
  if (source === "system") {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => {
      // Stop following the OS once the student has picked a theme.
      if (load(KEYS.theme)) {
        if (mq.removeEventListener) mq.removeEventListener("change", handler);
        else if (mq.removeListener) mq.removeListener(handler);
        return;
      }
      const newMode = e.matches ? "dark" : "light";
      const newTheme = defaultThemeForMode(newMode);
      currentTheme = newTheme;
      currentMode = newMode;
      applyToDOM(newTheme, newMode);
      if (onChangeCb) onChangeCb({ theme: newTheme, mode: newMode });
    };
    if (mq.addEventListener) mq.addEventListener("change", handler);
    else if (mq.addListener) mq.addListener(handler); // older Safari
  }

  return { theme, mode };
}
