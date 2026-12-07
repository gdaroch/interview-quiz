import { QUESTIONS_PER_ROUND } from "./config.js";
import { createRound, filterByTopics, getTopics, isCorrect, countCorrect } from "./round.js";
import { highlightCode } from "./highlight.js";
import { renderSection } from "./guide.js";
import { t, getLanguage, SUPPORTED } from "./i18n/index.js";

/**
 * Finds an element by its id.
 * @param {string} id - The id of the element.
 * @returns {HTMLElement} The element.
 */
const $ = (id) => document.getElementById(id);

/** The whole game state. The screen is drawn from this object. */
export const state = {
  screen: "start",
  round: [],
  index: 0,
  selections: [],
  selected: null,
  submitted: false,
  score: 0,
  selectedTopics: new Set(),
  // The guide reader is separate from the round: the last id is the visible section, empty means closed.
  guide: { stack: [] },
};

let bank = [];
let guide = new Map();

/**
 * Shows only the screen with the given name and hides the others.
 * @param {string} name - One of "start", "question", "results", "error".
 * @returns {void}
 */
function showScreen(name) {
  for (const key of ["start", "question", "results", "error"]) {
    $(`screen-${key}`).hidden = key !== name;
  }
}

/**
 * Builds one option row for the question screen.
 * @param {object} q - The current question.
 * @param {number} idx - The position of the option in the shuffled list.
 * @returns {HTMLLabelElement} The option row.
 */
function buildOption(q, idx) {
  const label = document.createElement("label");
  label.className = "option";
  const input = document.createElement("input");
  input.type = "radio";
  input.name = "option";
  input.value = idx;
  const span = document.createElement("span");
  span.textContent = q.options[idx];
  label.append(input, span);

  if (state.selected === idx) {
    input.checked = true;
    label.classList.add("selected");
  }

  if (state.submitted) {
    input.disabled = true;
    label.classList.add("locked");
    const tag = document.createElement("span");
    tag.className = "tag";
    if (isCorrect(q, idx)) {
      label.classList.add("correct");
      tag.textContent = t("tag.correct");
      label.append(tag);
    } else if (idx === state.selected) {
      label.classList.add("incorrect");
      tag.textContent = t("tag.yourAnswer");
      label.append(tag);
    }
  }
  return label;
}

/**
 * Shows the code snippet of a question as text, then colors it.
 * @param {object} q - The current question.
 * @returns {void}
 */
export function renderCode(q) {
  const pre = $("q-code");
  const body = $("q-code-body");
  pre.hidden = !q.code;
  body.className = "";
  if (!q.code) {
    body.textContent = "";
    return;
  }
  // textContent keeps "<" and "&" literal; the highlighter re-reads this text.
  body.textContent = q.code.lines.join("\n");
  highlightCode(body, q.code.language);
}

/**
 * Draws the question screen: progress, text, code, options, feedback and buttons.
 * @returns {void}
 */
export function renderQuestion() {
  const q = state.round[state.index];
  const total = state.round.length;
  const last = state.index === total - 1;

  $("q-progress").textContent = t("question.progress", { n: state.index + 1, total });
  $("q-score").textContent = t("question.score", { score: state.score });
  $("q-bar").style.width = `${(state.index / total) * 100}%`;
  $("q-topic").textContent = q.topic;
  $("q-text").textContent = q.question;
  renderCode(q);

  $("q-options").replaceChildren(...q.options.map((_, idx) => buildOption(q, idx)));

  $("q-feedback").hidden = !state.submitted;
  if (state.submitted) {
    const right = isCorrect(q, state.selected);
    $("q-verdict").textContent = right ? t("question.correct") : t("question.incorrect");
    $("q-verdict").className = `verdict ${right ? "ok" : "bad"}`;
    $("q-explanation").textContent = q.explanation;
  }

  $("btn-submit").hidden = state.submitted;
  $("btn-submit").disabled = state.selected === null;
  $("btn-guide").hidden = !state.submitted;
  $("btn-next").hidden = !state.submitted;
  $("btn-next").textContent = last ? t("question.seeResults") : t("question.next");
}

/**
 * Draws the results screen with the score out of the round length.
 * @returns {void}
 */
export function renderResults() {
  const total = state.round.length;
  const score = countCorrect(state.round, state.selections);
  $("r-score").textContent = score;
  $("r-total").textContent = total;
  $("r-note").textContent = score / total >= 0.8 ? t("results.great") : t("results.keep");
}

/**
 * Selects every topic of the bank, so the start screen begins with all of them chosen.
 * @returns {void}
 */
function resetTopics() {
  state.selectedTopics = new Set(getTopics(bank));
}

/**
 * Switches a topic between selected and not selected, then redraws the start screen keeping focus on that topic.
 * @param {string} topic - The topic name.
 * @returns {void}
 */
export function toggleTopic(topic) {
  if (state.selectedTopics.has(topic)) state.selectedTopics.delete(topic);
  else state.selectedTopics.add(topic);
  renderStart();
  // The buttons were rebuilt, so put keyboard focus back on the one that was toggled.
  [...$("start-topics").children].find((button) => button.textContent === topic).focus();
}

/**
 * Builds one toggle button for a topic.
 * @param {string} topic - The topic name, also used as the label.
 * @returns {HTMLButtonElement} The topic button.
 */
function buildTopicButton(topic) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "topic-btn";
  button.textContent = topic;
  const on = state.selectedTopics.has(topic);
  button.setAttribute("aria-pressed", String(on));
  button.classList.toggle("selected", on);
  button.addEventListener("click", () => toggleTopic(topic));
  return button;
}

/**
 * Marks the button of the active language as pressed and the others as not pressed.
 * @returns {void}
 */
function renderLanguageSelector() {
  for (const lang of SUPPORTED) {
    const on = lang === getLanguage();
    $(`lang-${lang}`).setAttribute("aria-pressed", String(on));
    $(`lang-${lang}`).classList.toggle("selected", on);
  }
}

/**
 * Draws the start screen: topic buttons, the number of questions a round will have, and the Start state.
 * @returns {void}
 */
function renderStart() {
  $("start-topics").replaceChildren(...getTopics(bank).map(buildTopicButton));
  const pool = filterByTopics(bank, state.selectedTopics);
  $("start-count").textContent = Math.min(QUESTIONS_PER_ROUND, pool.length);
  $("btn-start").disabled = state.selectedTopics.size === 0;
  renderLanguageSelector();
}

/**
 * Shows the current screen and moves focus to its main control.
 * @returns {void}
 */
export function render() {
  showScreen(state.screen);
  if (state.screen === "start") {
    renderStart();
    $("btn-start").focus();
  } else if (state.screen === "question") {
    renderQuestion();
    // Keep keyboard focus after the rebuild: Next, the chosen radio, or the first radio.
    const target = state.submitted
      ? $("btn-next")
      : document.querySelector("#q-options input:checked") || document.querySelector("#q-options input");
    target.focus();
  } else {
    renderResults();
    $("btn-again").focus();
  }
}

/**
 * Starts a new round with a zero score and shows the first question.
 * @returns {void}
 */
export function startRound() {
  state.round = createRound(filterByTopics(bank, state.selectedTopics), QUESTIONS_PER_ROUND);
  state.index = 0;
  state.selections = [];
  state.selected = null;
  state.submitted = false;
  state.score = 0;
  state.screen = "question";
  render();
}

/**
 * Goes back to the start screen with all topics selected again.
 * @returns {void}
 */
export function showStart() {
  resetTopics();
  state.screen = "start";
  render();
}

/**
 * Remembers the chosen option. It can change freely until the answer is submitted.
 * @param {number} index - The position of the chosen option.
 * @returns {void}
 */
export function selectOption(index) {
  if (state.submitted) return;
  state.selected = index;
  render();
}

/**
 * Locks the chosen answer, updates the score and shows the feedback.
 * @returns {void}
 */
export function submitAnswer() {
  // Ignore a second submit, or a submit with nothing chosen.
  if (state.submitted || state.selected === null) return;
  state.submitted = true;
  state.selections[state.index] = state.selected;
  if (isCorrect(state.round[state.index], state.selected)) state.score++;
  render();
}

/**
 * Moves to the next question, or to the results after the last one.
 * @returns {void}
 */
export function nextQuestion() {
  if (!state.submitted) return;
  if (state.index === state.round.length - 1) {
    state.screen = "results";
  } else {
    state.index++;
    state.selected = null;
    state.submitted = false;
  }
  render();
}

/**
 * Draws the guide dialog from the stack: the visible section, the Back button, and open or closed.
 * @returns {void}
 */
export function renderGuide() {
  const dialog = $("guide-dialog");
  const stack = state.guide.stack;
  if (stack.length === 0) {
    if (dialog.open) dialog.close();
    return;
  }
  const section = guide.get(stack[stack.length - 1]);
  if (!section) return;
  $("guide-chapter").textContent = section.chapterTitle;
  $("guide-title").textContent = section.title;
  // The only innerHTML in the app: markdown-it runs with raw HTML disabled and the source is the repository's guide.json.
  $("guide-body").innerHTML = renderSection(section);
  $("guide-back").hidden = stack.length <= 1;
  $("guide-body").scrollTop = 0;
  if (!dialog.open) dialog.showModal();
  // The clicked link was replaced, so move focus to the title to keep the keyboard place.
  $("guide-title").focus();
}

/**
 * Opens the guide at the section of the current question. Only works after answering.
 * @returns {void}
 */
export function openGuide() {
  if (!state.submitted) return;
  state.guide.stack = [state.round[state.index].guideId];
  renderGuide();
}

/**
 * Shows another guide section on top of the current one. Unknown ids are ignored.
 * @param {string} id - The id of the section to show.
 * @returns {void}
 */
export function followGuideLink(id) {
  if (!guide.has(id)) return;
  state.guide.stack.push(id);
  renderGuide();
}

/**
 * Goes back to the previous guide section. Does nothing on the first one.
 * @returns {void}
 */
export function guideBack() {
  if (state.guide.stack.length <= 1) return;
  state.guide.stack.pop();
  renderGuide();
}

/**
 * Closes the guide and forgets the visited sections.
 * @returns {void}
 */
export function closeGuide() {
  state.guide.stack = [];
  renderGuide();
}

/**
 * Builds one error row: question reference, field and message.
 * @param {{questionRef: string, field: string, message: string}} err - One validation error.
 * @returns {HTMLLIElement} The list item.
 */
function buildError(err) {
  const li = document.createElement("li");
  const ref = document.createElement("code");
  ref.textContent = err.questionRef;
  const field = document.createElement("code");
  field.textContent = err.field;
  // The separators are plain text nodes, so no innerHTML is needed.
  li.append(ref, " · field ", field, `: ${err.message}`);
  return li;
}

/**
 * Shows only the error screen with one row per validation error.
 * @param {Array<object>} errors - The validation errors to list.
 * @returns {void}
 */
export function showErrors(errors) {
  document.querySelector("#screen-error .errors").replaceChildren(...errors.map(buildError));
  showScreen("error");
}

/**
 * Replaces the question bank and the guide index, for example after a language change.
 * @param {Array<object>} questions - The validated question bank.
 * @param {Map<string, {title: string, chapterTitle: string, lines: Array<string>}>} guideIndex - The guide sections by id.
 * @returns {void}
 */
export function setData(questions, guideIndex) {
  bank = questions;
  guide = guideIndex;
}

/**
 * Stores the question bank and the guide index, connects the events once and shows the start screen.
 * @param {Array<object>} questions - The validated question bank.
 * @param {Map<string, {title: string, chapterTitle: string, lines: Array<string>}>} guideIndex - The guide sections by id.
 * @param {(lang: string) => void} [onLanguageChange] - Called with the language code when a selector button is clicked.
 * @returns {void}
 */
export function initUI(questions, guideIndex, onLanguageChange) {
  setData(questions, guideIndex);
  for (const lang of SUPPORTED) {
    $(`lang-${lang}`).addEventListener("click", () => onLanguageChange?.(lang));
  }
  $("btn-start").addEventListener("click", startRound);
  $("btn-again").addEventListener("click", showStart);
  $("btn-submit").addEventListener("click", submitAnswer);
  $("btn-next").addEventListener("click", nextQuestion);
  $("q-options").addEventListener("change", (e) => selectOption(Number(e.target.value)));
  $("btn-guide").addEventListener("click", openGuide);
  $("guide-back").addEventListener("click", guideBack);
  $("guide-close").addEventListener("click", closeGuide);
  // One delegated listener: the links are rebuilt on every section change.
  $("guide-body").addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    e.preventDefault();
    followGuideLink(link.getAttribute("href").slice(1));
  });
  // Escape and the Close button both end here, so the stack is always emptied.
  $("guide-dialog").addEventListener("close", () => {
    state.guide.stack = [];
  });
  showStart();
}
