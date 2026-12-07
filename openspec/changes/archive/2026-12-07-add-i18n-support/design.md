# Design

## Context

Today `main.js` imports `guide.json` and `questions.json` with `?raw`, validates them and calls `initUI(bank, guideIndex)` once. `ui.js` has about a dozen hardcoded strings (`Correct!`, `Question X of Y`, `Score: N`, `Next`, `See results`, tags `Correct` / `Your answer`, result notes) and `index.html` has the rest as static text. `topic` is both the visible label and the filter key (`getTopics`, `filterByTopics` in `round.js` work on the text). Guide chapter titles equal the topic names. Validation messages in `validate.js` and `guide.js` are English and are meant for whoever edits the JSON. See proposal.md for scope.

## Goals / Non-Goals

**Goals:**
- Two languages with one JSON pair each, loaded only for the active language.
- UI texts in dictionaries with a minimal `t`, no library.
- Language switch only on the start screen, so the round and guide state never has to be translated.
- A parity check that makes the later content translation safe to do anywhere.

**Non-Goals:**
- Translating the content (second change).
- Switching language mid-round, or more than two languages.
- Translating validation errors.
- Changing how topics are filtered.

## Decisions

### Data per language, loaded on demand
Files move to `src/data/en/` and `src/data/es/`. `main.js` picks the pair with `import.meta.glob("./data/*/*.json", { query: "?raw", import: "default" })`, which Vite turns into one lazy chunk per file, so only the active language is downloaded. Startup becomes async: resolve language, load both raw files, parse and validate exactly as today, then `initUI`.
Alternative: eager import of both languages. Rejected: it ships about 430 KB of unused JSON.

### Language switch re-runs the loading, not the UI state
The selector calls a function that sets the language, loads and validates the new data, stores the new bank and guide in `ui.js` and calls `showStart()`. Since `showStart` already resets topics to all selected, the topic reset required by the spec comes for free. The switch is only reachable from the start screen, so `state.round`, `state.guide` and the shuffled options never exist in the old language. Errors found in the new language's data go to the existing error screen.
Alternative: keep both banks in memory and swap. Rejected: it needs both loaded, which defeats lazy loading.

### Minimal i18n module
`src/i18n/en.js` and `src/i18n/es.js` export flat key-value dictionaries. `src/i18n/index.js` exports `t(key, params)` (replaces `{name}` placeholders, returns the key itself if missing so a gap is visible), `getLanguage`, `setLanguage`, `detectLanguage` and `SUPPORTED`. Static HTML text carries `data-i18n="key"` (plus `data-i18n-aria-label` style attributes only where an `aria-label` needs text) and a `translatePage()` function rewrites it on startup and on every language change; it also sets `document.documentElement.lang`. Dynamic text in `ui.js` calls `t()` at render time, so each redraw is already in the right language.
Alternative: an i18n library (i18next and similar). Rejected: about 20 strings and no plurals or formatting needs.

### Initial language and persistence
`detectLanguage` reads `localStorage` first, then `navigator.language` (`es*` gives `es`, otherwise `en`). Every storage access is wrapped in try/catch: an unreadable or unknown saved value falls back to the browser language, and a failed write still changes the language for the visit. `navigator` and `localStorage` are passed in as arguments with browser defaults, so the function is testable without a DOM.

### Topics stay as translated text (option A)
No code change in `round.js` or the topic buttons. Each language file carries its own `topic` strings. The risk (one topic spelled two ways) is covered by the parity test, not by a data model change. Option B (stable topic key plus dictionary label) was rejected because it changes 415 records, two specs and the "new topic needs no other change" behavior, to solve a cross-language selection problem that the start-screen-only switch already avoids.

### Parity test
A Vitest test reads both languages from disk and checks: same question ids; same `answer`, `guideId` and option count per id; same section ids per chapter; the same `#id` links per section (reusing the link extractor logic of `guide.js`, which may be exported for this); a one-to-one map between `en` topics and `es` topics; chapter titles equal to the topics of the questions in their own language. It is a data check, not a runtime one: the app does not validate parity at startup.
Alternative: validate parity at startup. Rejected: the player would see errors for a translator's mistake and it needs both languages loaded.

### The initial Spanish data is a copy
`es/*.json` starts as an exact copy of `en/*.json`, with only the topic names and chapter titles already in their Spanish form from the glossary. This keeps the parity test green, the app complete in both languages and makes the content change a pure replacement of file content. Until the second change lands, Spanish shows English questions with a Spanish interface; this is accepted and not released as final.

### Translation glossary
`docs/translation-guide.md` holds the rules for the content translator: technical terms stay in English, prose is translated, the `In an interview:` model answers are translated to Spanish, comments inside code are translated and code is not changed, `id`, `answer`, `guideId`, `code.language` and section links are never edited, and the table of topic names (`Security` to `Seguridad`, `Architecture` to `Arquitectura`, `OOP & Patterns` to `POO y patrones`, `Databases` to `Bases de datos`, `Algorithms` to `Algoritmos`, `Infra & System Design` to `Infra y diseño de sistemas`; `JavaScript`, `TypeScript`, `React`, `Node.js & HTTP`, `Testing` and `AI & Claude Code` unchanged). It also asks for delivery in batches by topic.

### Tests fix the language
Unit tests call the i18n setters or pass the language explicitly so they never depend on the machine. The e2e config sets the browser locale to English and the e2e test seeds `localStorage` or uses the selector, so the existing strings (`Question 1 of N`) keep working. Playwright's happy-path scope stays; one extra step switches to Spanish and checks the start screen.

## Risks / Trade-offs

- [Spanish shows English content until the second change] → Not released between the two changes; the glossary and parity test make the second change mechanical.
- [A dictionary key is missing in one language] → A unit test compares the key sets of `en.js` and `es.js`; `t` returns the key so gaps are visible.
- [Async startup delays the first paint] → Only one language's JSON loads; the start screen waits for it, as the game cannot start without validated data anyway.
- [Moving data files breaks imports and docs] → Update every reference (`main.js`, tests, README) in the same change.
- [`innerHTML` guide rendering] → Unchanged: the guide of the active language goes through the same markdown-it with raw HTML disabled.

## Migration Plan

1. Move `questions.json` and `guide.json` to `src/data/en/` and copy them to `src/data/es/` (adjusting topic and chapter names).
2. Add the i18n module and dictionaries, then move the strings out of `ui.js` and `index.html`.
3. Make startup async and add the selector.
4. Add the parity test, update the unit and e2e tests, README and the translation guide.
Rollback is reverting the change: no persisted data format changes, only an optional `localStorage` language key that old code ignores.
