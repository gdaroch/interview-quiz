import en from "./en.js";
import es from "./es.js";

/** The languages the game supports. */
export const SUPPORTED = ["en", "es"];

const dictionaries = { en, es };
const STORAGE_KEY = "language";

let current = "en";

/**
 * Returns the browser storage, or null when the browser does not give access to it.
 * @returns {Storage|null} The storage, or null.
 */
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Returns the active language.
 * @returns {string} One of the SUPPORTED codes.
 */
export function getLanguage() {
  return current;
}

/**
 * Makes a language active and remembers it. A failed write does not stop the change.
 * @param {string} lang - One of the SUPPORTED codes. Other values are ignored.
 * @param {Storage|null} [storage] - Where to remember the choice. Defaults to localStorage.
 * @returns {void}
 */
export function setLanguage(lang, storage = defaultStorage()) {
  if (!SUPPORTED.includes(lang)) return;
  current = lang;
  try {
    storage?.setItem(STORAGE_KEY, lang);
  } catch {
    // The choice only lasts for this visit.
  }
}

/**
 * Picks the language to start with: the saved choice, else the browser language.
 * @param {Storage|null} [storage] - Where the choice was saved. Defaults to localStorage.
 * @param {string} [navigatorLanguage] - The browser language, such as "es-CL". Defaults to navigator.language.
 * @returns {string} One of the SUPPORTED codes.
 */
export function detectLanguage(storage = defaultStorage(), navigatorLanguage = globalThis.navigator?.language) {
  try {
    const saved = storage?.getItem(STORAGE_KEY);
    if (SUPPORTED.includes(saved)) return saved;
  } catch {
    // An unreadable storage is the same as nothing saved.
  }
  return String(navigatorLanguage ?? "").toLowerCase().startsWith("es") ? "es" : "en";
}

/**
 * Returns a text of the active language, with the {name} placeholders filled in.
 * @param {string} key - The dictionary key.
 * @param {Record<string, string|number>} [params] - Values for the placeholders.
 * @returns {string} The text, or the key itself when it is missing so the gap is visible.
 */
export function t(key, params = {}) {
  const text = dictionaries[current][key];
  if (text === undefined) return key;
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

/**
 * Fills every data-i18n element of the page and sets the page language attribute.
 * @returns {void}
 */
export function translatePage() {
  document.documentElement.lang = current;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.getAttribute("data-i18n"));
  }
  for (const el of document.querySelectorAll("[data-i18n-aria-label]")) {
    el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria-label")));
  }
}
