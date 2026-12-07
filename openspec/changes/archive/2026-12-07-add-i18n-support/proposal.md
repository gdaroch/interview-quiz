# Proposal

## Why

The game and all its content are English-only. The player base also reads Spanish, and the study material is meant to be practiced in both languages. This change builds the infrastructure for two languages (English and Spanish) so the translation of the 415 questions and 111 guide sections can then be done separately, in batches, without touching code (a second change).

## What Changes

- Study data is split per language: `src/data/en/{questions,guide}.json` and `src/data/es/{questions,guide}.json`. Only the files of the active language are loaded.
- The UI text moves out of `index.html` and `ui.js` into per-language dictionaries (`src/i18n/en.js`, `src/i18n/es.js`) read through a minimal `t(key, params)` helper, with no i18n library. The static HTML is marked with `data-i18n` and filled at startup; `<html lang>` follows the active language.
- A language selector (EN | ES) is added to the start screen only. There is no language switch during a round or with the guide open.
- The initial language comes from the saved choice (`localStorage`), otherwise from `navigator.language` (`es*` selects Spanish, anything else English). Changing language redraws the start screen and selects all topics again.
- Topics are not changed in the code: the `topic` text is simply translated inside each language's question file (for example `Security` / `Seguridad`).
- Validation error messages stay in English in both languages.
- A parity test checks that `en` and `es` stay in sync (same ids, answers, `guideId`, number of options, guide links; one topic of each language maps to exactly one topic of the other; chapter titles match topics).
- The initial `es` data files are a **copy** of the `en` ones, so the app is fully working in both languages (translated UI, English content) until the content translation arrives.
- A translation glossary and style guide is added to the repo so the content can be translated elsewhere and still pass the parity test.
- Unit and e2e tests fix the language they run in.
- **BREAKING**: `src/data/questions.json` and `src/data/guide.json` move to `src/data/en/`. The "English interface" requirement is replaced by an active-language one.

## Capabilities

### New Capabilities
- `language-selection`: the supported languages, the selector on the start screen, how the initial language is chosen and remembered, which data files each language loads, and that validation errors stay in English.

### Modified Capabilities
- `quiz-round`: the "English interface" requirement becomes "Interface in the active language" (all user-facing text is in the language the player has selected).

## Impact

- Code: `index.html`, `src/main.js`, `src/ui.js`, new `src/i18n/` (dictionaries and `t`), data file locations; `src/validate.js` and `src/guide.js` keep their English messages.
- Data: the two JSON files move into `en/`; `es/` is created as a copy.
- Tests: `src/ui.test.js` and `e2e/quiz.spec.js` fix the language; new tests for the `t` helper, language detection and `en`/`es` parity.
- Docs: `README.md`, and a new translation glossary file in the repo.
- Out of scope: translating the content (second change), switching language mid-round, more than two languages, translating validation errors.
