# Tasks

## 1. Data per language

- [x] 1.1 Move `src/data/questions.json` and `src/data/guide.json` to `src/data/en/` with `git mv`; verify `git status` shows renames and the files are byte-identical.
- [x] 1.2 Create `src/data/es/` as a copy of `en/`, changing only the `topic` of every question and the `title` of every chapter to the Spanish names of the glossary; verify the two files parse and each differs from `en/` only in those fields.
- [x] 1.3 Add `docs/translation-guide.md` with the glossary and rules of the design (terms in English, interview answers translated, code comments translated, fields never edited, topic name table, delivery in batches by topic); verify it lists all 12 topics.

## 2. i18n module

- [x] 2.1 Create `src/i18n/en.js` and `src/i18n/es.js` with every UI text now in `index.html` and `ui.js` (including `{n}`/`{total}`/`{score}` placeholders); verify with a unit test that both files have exactly the same keys.
- [x] 2.2 Create `src/i18n/index.js` with `t(key, params)`, `getLanguage`, `setLanguage`, `detectLanguage(storage, navigatorLanguage)` and `SUPPORTED`, with every storage access inside try/catch; verify unit tests cover placeholders, missing key returning the key, saved choice, `es-CL`, `en-US`, unknown saved value and unreadable storage.
- [x] 2.3 Add `translatePage()` that fills every `data-i18n` element and sets `<html lang>`; verify with a unit test (fake DOM like `ui.test.js`) that text and `lang` follow the language.

## 3. UI and startup

- [x] 3.1 Mark the static text of `index.html` with `data-i18n` (including the `aria-label` of topics and the guide buttons) and add the EN | ES selector to the start screen only; verify no selector exists in the question, results, error or guide markup.
- [x] 3.2 Replace the hardcoded strings of `ui.js` by `t()` calls and update `src/ui.test.js` to fix the language; verify `npm test` passes in both languages for progress, score, verdict, tags and results note.
- [x] 3.3 Make startup in `src/main.js` async: resolve the language, load the pair of files of that language with `import.meta.glob`, validate as today (English errors) and call `initUI`; verify `npm run build` produces separate chunks per language file and the app starts in the browser.
- [x] 3.4 Wire the selector: choosing a language stores it, reloads and validates that language's data, calls `translatePage()` and `showStart()` so all topics are selected again; verify with a unit test that topics are reset and with a failing-data case that the English error screen is shown.

## 4. Parity test

- [x] 4.1 Add `src/data/parity.test.js` checking, between `en` and `es`, the same question ids, `answer`, `guideId` and option counts; same sections and `#id` links; one-to-one topics; chapter titles equal to the topics of their language (export the link extractor from `src/guide.js` if needed); verify it passes now.
- [x] 4.2 Verify the test fails with a clear message for each rule by temporarily breaking a copy of the data inside the test (an id removed, an `answer` changed, a topic mapped twice) and keep these cases as tests.

## 5. e2e and docs

- [x] 5.1 Fix the language in the e2e test (browser locale `en-US` in `playwright.config.js`); verify `npm run test:e2e` still passes the existing happy path.
- [x] 5.2 Add a happy-path e2e step that switches to Spanish on the start screen, checks the start texts and topic names are Spanish and that the choice survives a reload; verify the e2e run passes.
- [x] 5.3 Update `README.md` (languages, where the data lives, how to add a language, link to the translation guide); verify no reference to the old `src/data/*.json` paths remains with `grep`.
