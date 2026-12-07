import "./style.css";
import { buildGuideIndex, validateGuide } from "./guide.js";
import { detectLanguage, getLanguage, setLanguage, translatePage } from "./i18n/index.js";
import { parseJson } from "./parse.js";
import { initUI, setData, showErrors, showStart } from "./ui.js";
import { validateBank } from "./validate.js";

// One lazy chunk per data file: only the files of the active language are downloaded.
const dataFiles = import.meta.glob("./data/*/*.json", { query: "?raw", import: "default" });

/**
 * Loads and validates the guide and the questions of a language.
 * @param {string} lang - The language code, the name of the folder inside src/data.
 * @returns {Promise<{errors: Array<object>, questions: Array<object>, guideIndex: Map<string, object>}>} The problems found, or the data.
 */
async function loadData(lang) {
  const [rawGuide, rawQuestions] = await Promise.all([
    dataFiles[`./data/${lang}/guide.json`](),
    dataFiles[`./data/${lang}/questions.json`](),
  ]);

  // With any error (bad JSON, bad guide or bad questions) in either file, only the error screen is shown
  // and no round can start. The errors of both files are listed together.
  const parsedGuide = parseJson(rawGuide, "guide.json");
  const guideErrors = parsedGuide.errors ?? validateGuide(parsedGuide.data);
  const guideUsable = guideErrors.length === 0;
  const guideIndex = guideUsable ? buildGuideIndex(parsedGuide.data) : new Map();

  // Without a usable guide the guideId existence check is skipped: it would only give misleading errors.
  const parsedBank = parseJson(rawQuestions, "questions.json");
  const bankErrors = parsedBank.errors ?? validateBank(parsedBank.data, guideUsable ? new Set(guideIndex.keys()) : undefined);

  return { errors: [...guideErrors, ...bankErrors], questions: parsedBank.data, guideIndex };
}

/**
 * Switches the active language from the start screen: loads its data and redraws the start screen.
 * @param {string} lang - The language code chosen by the player.
 * @returns {Promise<void>}
 */
async function changeLanguage(lang) {
  if (lang === getLanguage()) return;
  setLanguage(lang);
  translatePage();
  const { errors, questions, guideIndex } = await loadData(lang);
  if (errors.length > 0) {
    showErrors(errors);
    return;
  }
  // showStart selects all topics of the new bank again.
  setData(questions, guideIndex);
  showStart();
}

/**
 * Starts the app: picks the language, loads its data and shows the start screen or the error screen.
 * @returns {Promise<void>}
 */
async function start() {
  // A null storage: the detected language is not saved, only an explicit choice is.
  setLanguage(detectLanguage(), null);
  translatePage();
  const { errors, questions, guideIndex } = await loadData(getLanguage());
  if (errors.length > 0) {
    showErrors(errors);
  } else {
    initUI(questions, guideIndex, changeLanguage);
  }
}

start();
