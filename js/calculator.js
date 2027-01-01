/**
 * Simple 4-function calculator widget: rendering, clicks and keyboard.
 * Hidden by default on mobile, auto-shown on desktop. The arithmetic is
 * in calc-engine.js. State is not persisted across refreshes.
 */

import { createCalc } from "./calc-engine.js";

const calc = createCalc();

/* Physical keys that differ from the calculator's own key names. */
const KEYBOARD = {
  "-": "−", "*": "×", "x": "×", "Enter": "=",
  "Backspace": "back", "Delete": "clear", "Escape": "clear",
};
const CALC_KEY = /^(?:[\d.+−×/=]|back|clear)$/;

function calcRender() {
  const root = document.getElementById("calculatorContainer");
  if (root.hidden) return;
  root.querySelector(".calc-display-val").textContent = calc.display;
  root.querySelector(".calc-history").textContent = calc.history;
  root.querySelectorAll(".calc-key.op").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.key === calc.pendingOperator);
  });
}

function press(key) {
  calc.press(key);
  calcRender();
}

export function calcClear() {
  press("clear");
}

/** Typing works only while focus is inside the calculator, so it never
    competes with the answer box or the browser's own shortcuts. */
function onKeydown(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // Enter on a button presses that button.
  if (e.key === "Enter" && e.target.closest("button")) return;
  const key = KEYBOARD[e.key] ?? e.key;
  if (!CALC_KEY.test(key)) return;
  e.preventDefault();
  press(key);
  // Leave the button last clicked, so that Enter now means "equals".
  e.currentTarget.querySelector(".calc-display").focus({ preventScroll: true });
}

export function renderCalculator() {
  const c = document.getElementById("calculatorContainer");
  c.hidden = false;
  c.innerHTML = `
    <div class="calculator" role="region" aria-label="Calculator">
      <div class="calc-header">
        <span class="calc-title">Calculator</span>
        <button type="button" class="calc-close" aria-label="Hide calculator">✕</button>
      </div>
      <div class="calc-history" aria-hidden="true"></div>
      <div class="calc-display" role="textbox" aria-readonly="true" aria-label="Calculator display" tabindex="0" aria-live="polite" aria-atomic="true">
        <span class="calc-display-val">0</span>
      </div>
      <div class="calc-keys">
        <button type="button" class="calc-key fn" data-key="clear" aria-label="AC, all clear">AC</button>
        <button type="button" class="calc-key fn" data-key="sign" aria-label="Toggle sign">±</button>
        <button type="button" class="calc-key fn" data-key="back" aria-label="Backspace">⌫</button>
        <button type="button" class="calc-key op" data-key="/" aria-label="Divide">÷</button>

        <button type="button" class="calc-key" data-key="7">7</button>
        <button type="button" class="calc-key" data-key="8">8</button>
        <button type="button" class="calc-key" data-key="9">9</button>
        <button type="button" class="calc-key op" data-key="×" aria-label="Multiply">×</button>

        <button type="button" class="calc-key" data-key="4">4</button>
        <button type="button" class="calc-key" data-key="5">5</button>
        <button type="button" class="calc-key" data-key="6">6</button>
        <button type="button" class="calc-key op" data-key="−" aria-label="Subtract">−</button>

        <button type="button" class="calc-key" data-key="1">1</button>
        <button type="button" class="calc-key" data-key="2">2</button>
        <button type="button" class="calc-key" data-key="3">3</button>
        <button type="button" class="calc-key op" data-key="+" aria-label="Add">+</button>

        <button type="button" class="calc-key zero" data-key="0">0</button>
        <button type="button" class="calc-key" data-key=".">.</button>
        <button type="button" class="calc-key eq" data-key="=" aria-label="Equals">=</button>
      </div>
    </div>`;

  c.querySelectorAll(".calc-key").forEach(btn => {
    btn.addEventListener("click", () => press(btn.dataset.key));
  });
  c.querySelector(".calculator").addEventListener("keydown", onKeydown);

  c.querySelector(".calc-close").addEventListener("click", () => {
    clearCalculator();
    const calcBtn = document.getElementById("calculatorBtn");
    calcBtn.textContent = "Show calculator";
    calcBtn.focus();
  });

  calcRender();
  document.body.classList.add("calc-shown");
}

export function clearCalculator() {
  const c = document.getElementById("calculatorContainer");
  c.hidden = true;
  c.innerHTML = "";
  document.body.classList.remove("calc-shown");
}
