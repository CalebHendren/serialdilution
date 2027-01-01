/**
 * Answer checking + end-of-problem UI transitions.
 */

import { state } from "./state.js";
import { config } from "./config.js";
import { parseAnswer, formatNumber, roundToSigFigs } from "./format.js";
import { diagnose, matches } from "./diagnose.js";
import {
  setAttemptsDots,
  setAllCorrect,
  showFeedback,
} from "./render.js";
import { renderSolution } from "./solution.js";

export function checkAnswer() {
  if (state.finished) return;

  const input = document.getElementById("answerInput");
  const raw = input.value;
  const parsed = parseAnswer(raw);

  if (!isFinite(parsed) || parsed <= 0) {
    showFeedback(
      "warning",
      "Please enter a positive number, such as <code>1,500,000</code>, <code>1.5e6</code> or <code>1.5 x 10^6</code>. No attempt was used.",
    );
    return;
  }

  // Graded at 3 significant figures, so compare repeats the same way:
  // 1.5e6 and 1,500,000 are one answer.
  const answer = roundToSigFigs(parsed, 3);
  if (state.triedAnswers.includes(answer)) {
    showFeedback(
      "warning",
      "You already tried that answer. Try a different one. No attempt was used.",
    );
    return;
  }

  const target = state.problem.originalCfuPerMl;
  const correct = matches(answer, target, config.toleranceFraction);

  state.attemptsUsed++;
  setAttemptsDots();

  if (correct) {
    state.finished = true;
    setAllCorrect();
    showFeedback(
      "success",
      `<strong>Correct!</strong> The original concentration was ${answerHTML(target)}.`,
    );
    renderSolution(state.problem);
    finishUI();
    return;
  }

  state.triedAnswers.push(answer);
  const remaining = config.attemptsAllowed - state.attemptsUsed;
  if (remaining > 0) {
    const hint = diagnose(state.problem, answer, config.toleranceFraction) ??
      (remaining === 1
        ? `Be sure you used the <em>countable</em> plate and divided by the volume plated.`
        : `Check whether you used the right plate and the correct total dilution factor.`);
    showFeedback(
      "error",
      `<strong>Not quite.</strong> You have <strong>${remaining} attempt${remaining === 1 ? "" : "s"}</strong> left. ${hint}`,
    );
  } else {
    state.finished = true;
    showFeedback(
      "error",
      `<strong>Out of attempts.</strong> The correct answer was ${answerHTML(target)}. Walk through the worked solution below.`,
    );
    renderSolution(state.problem);
    finishUI();
  }
}

/** The correct answer, marked so updateFeedbackNotation can find it. */
function answerHTML(target) {
  // Rounded first, as in the worked solution, so the two always agree.
  const rounded = roundToSigFigs(target, 3);
  return `<span class="math" data-cfu="${rounded}">${formatNumber(rounded, state.sciMode)} CFU/mL</span>`;
}

/** Rewrite the answer in the current feedback after a notation change. */
export function updateFeedbackNotation() {
  document.querySelectorAll("#feedbackContainer [data-cfu]").forEach(el => {
    el.textContent = `${formatNumber(Number(el.dataset.cfu), state.sciMode)} CFU/mL`;
  });
}

function finishUI() {
  document.getElementById("submitBtn").disabled = true;
  document.getElementById("answerInput").disabled = true;
  // Disabling the focused control drops keyboard focus, so move it on.
  document.getElementById("solutionHead").focus({ preventScroll: true });
  // Scroll the solution into view. An explicit `behavior: "smooth"`
  // overrides the CSS reduced-motion rule, so check the media query here.
  // Scroll the container itself rather than its first child: template
  // literals start with whitespace, so `firstChild` would be a text node.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(() => {
    const sol = document.getElementById("solutionContainer");
    if (sol && sol.children.length > 0) {
      sol.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  }, 100);
}
