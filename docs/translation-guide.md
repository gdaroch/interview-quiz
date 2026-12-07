# Translation guide

How to translate the study content (`src/data/es/questions.json` and `src/data/es/guide.json`) so it keeps passing the English/Spanish parity test. The English files in `src/data/en/` are the source of truth.

## Rules

- Technical terms stay in English (for example `closure`, `middleware`, `race condition`, `hash`, `token`). Translate the prose around them.
- Translate the prose: `question`, `options`, `explanation`, section `title` and the Markdown `lines` of the guide.
- Translate the `In an interview:` model answers to Spanish.
- Translate the comments inside code. Never change the code itself.
- Never edit these fields: `id`, `answer`, `guideId`, `code.language`, and the section links (`[text](#section-id)`: the text can be translated, the `#section-id` cannot).
- Keep the same number of `options`, in the same order, so `answer` stays correct.
- Keep the same sections, chapter ids and links as the English guide.
- Use the topic names of the table below for every `topic` and every chapter `title`. A guide chapter title must equal the `topic` of its questions.
- Keep the JSON formatting of the English files (2-space indentation), so diffs stay small.

## Topic names

| English (`en`) | Spanish (`es`) |
| --- | --- |
| JavaScript | JavaScript |
| TypeScript | TypeScript |
| React | React |
| Node.js & HTTP | Node.js & HTTP |
| Testing | Testing |
| AI & Claude Code | AI & Claude Code |
| Security | Seguridad |
| Architecture | Arquitectura |
| OOP & Patterns | POO y patrones |
| Databases | Bases de datos |
| Algorithms | Algoritmos |
| Infra & System Design | Infra y diseño de sistemas |

## Delivery

Deliver the translation in batches by topic (one topic, with its questions and its guide chapter, per batch). After each batch run `npm test`: the parity test checks ids, `answer`, `guideId`, option counts, sections, links and topic names.
