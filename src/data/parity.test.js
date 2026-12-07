import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const readLanguage = (lang) => {
  const read = (name) => JSON.parse(readFileSync(new URL(`./${lang}/${name}`, import.meta.url), 'utf-8'));
  return { questions: read('questions.json'), guide: read('guide.json') };
};

// Same rule as SECTION_LINK in guide.js (not exported), skipping fenced code blocks like findLinks does.
const SECTION_LINK = /\]\(#([^)\s]*)\)/g;
const findLinks = (lines) => {
  const ids = [];
  let inFence = false;
  for (const line of lines) {
    if (line.startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    for (const match of line.matchAll(SECTION_LINK)) ids.push(match[1]);
  }
  return ids;
};

const byId = (items) => new Map(items.map((item) => [item.id, item]));
const sorted = (values) => [...values].sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Compares the data of two languages and lists every difference found.
 * @param {{questions: Array<object>, guide: {chapters: Array<object>}}} en - The English data.
 * @param {{questions: Array<object>, guide: {chapters: Array<object>}}} es - The Spanish data.
 * @returns {Array<string>} One message per problem, naming the id and the field. Empty when in sync.
 */
function checkParity(en, es) {
  const problems = [];

  // Questions: same ids, and the same answer, guideId and option count per id.
  const enQuestions = byId(en.questions);
  const esQuestions = byId(es.questions);
  for (const id of enQuestions.keys()) {
    if (!esQuestions.has(id)) problems.push(`question "${id}": missing in es`);
  }
  for (const id of esQuestions.keys()) {
    if (!enQuestions.has(id)) problems.push(`question "${id}": missing in en`);
  }
  for (const [id, q] of enQuestions) {
    const other = esQuestions.get(id);
    if (!other) continue;
    if (q.answer !== other.answer) problems.push(`question "${id}": field "answer" differs (en ${q.answer}, es ${other.answer})`);
    if (q.guideId !== other.guideId) problems.push(`question "${id}": field "guideId" differs (en ${q.guideId}, es ${other.guideId})`);
    if (q.options.length !== other.options.length) {
      problems.push(`question "${id}": field "options" has a different count (en ${q.options.length}, es ${other.options.length})`);
    }
  }

  // Guide: same sections per chapter, and the same #id links per section.
  const enChapters = byId(en.guide.chapters);
  const esChapters = byId(es.guide.chapters);
  for (const [chapterId, chapter] of enChapters) {
    const other = esChapters.get(chapterId);
    if (!other) {
      problems.push(`chapter "${chapterId}": missing in es`);
      continue;
    }
    const enSections = byId(chapter.sections);
    const esSections = byId(other.sections);
    for (const id of enSections.keys()) {
      if (!esSections.has(id)) problems.push(`section "${id}": missing in es (chapter "${chapterId}")`);
    }
    for (const id of esSections.keys()) {
      if (!enSections.has(id)) problems.push(`section "${id}": missing in en (chapter "${chapterId}")`);
    }
    for (const [id, section] of enSections) {
      const otherSection = esSections.get(id);
      if (!otherSection) continue;
      const enLinks = sorted(findLinks(section.lines));
      const esLinks = sorted(findLinks(otherSection.lines));
      if (!same(enLinks, esLinks)) {
        problems.push(`section "${id}": field "lines" has different links (en [${enLinks}], es [${esLinks}])`);
      }
    }
  }
  for (const chapterId of esChapters.keys()) {
    if (!enChapters.has(chapterId)) problems.push(`chapter "${chapterId}": missing in en`);
  }

  // Topics: one en topic maps to exactly one es topic and the other way round.
  const enToEs = new Map();
  const esToEn = new Map();
  for (const [id, q] of enQuestions) {
    const other = esQuestions.get(id);
    if (!other) continue;
    if (!enToEs.has(q.topic)) enToEs.set(q.topic, new Set());
    enToEs.get(q.topic).add(other.topic);
    if (!esToEn.has(other.topic)) esToEn.set(other.topic, new Set());
    esToEn.get(other.topic).add(q.topic);
  }
  for (const [topic, others] of enToEs) {
    if (others.size > 1) problems.push(`topic "${topic}" (en): maps to several es topics (${[...others].join(', ')})`);
  }
  for (const [topic, others] of esToEn) {
    if (others.size > 1) problems.push(`topic "${topic}" (es): maps to several en topics (${[...others].join(', ')})`);
  }

  // Chapter titles equal the topics of the questions, in each language.
  for (const [lang, data] of [['en', en], ['es', es]]) {
    const topics = new Set(data.questions.map((q) => q.topic));
    const titles = new Set(data.guide.chapters.map((c) => c.title));
    for (const topic of topics) {
      if (!titles.has(topic)) problems.push(`topic "${topic}" (${lang}): no chapter has this title`);
    }
    for (const title of titles) {
      if (!topics.has(title)) problems.push(`chapter title "${title}" (${lang}): no question has this topic`);
    }
  }

  return problems;
}

const en = readLanguage('en');
const es = readLanguage('es');
const copy = () => ({ en: structuredClone(en), es: structuredClone(es) });

describe('en/es data parity', () => {
  it('has the same ids, answers, guide references, sections, links and topics', () => {
    expect(checkParity(en, es)).toEqual([]);
  });

  it('maps every topic one to one between languages', () => {
    const pairs = new Map(en.questions.map((q) => [q.topic, es.questions.find((o) => o.id === q.id).topic]));
    expect(new Set(pairs.values()).size).toBe(pairs.size);
  });

  it('gives every chapter of each language a title that is a topic of that language', () => {
    for (const data of [en, es]) {
      const topics = new Set(data.questions.map((q) => q.topic));
      for (const chapter of data.guide.chapters) expect(topics.has(chapter.title), chapter.title).toBe(true);
    }
  });
});

describe('checkParity detects broken data', () => {
  it('a question id removed from es', () => {
    const data = copy();
    const removed = data.es.questions.shift().id;
    expect(checkParity(data.en, data.es)).toContain(`question "${removed}": missing in es`);
  });

  it('a question id removed from en', () => {
    const data = copy();
    const removed = data.en.questions.shift().id;
    expect(checkParity(data.en, data.es)).toContain(`question "${removed}": missing in en`);
  });

  it('an answer changed', () => {
    const data = copy();
    const q = data.es.questions[0];
    q.answer = (q.answer + 1) % q.options.length;
    const problems = checkParity(data.en, data.es);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(new RegExp(`question "${q.id}": field "answer" differs`));
  });

  it('a guideId changed', () => {
    const data = copy();
    data.es.questions[0].guideId = 'other-section';
    expect(checkParity(data.en, data.es)[0]).toMatch(/field "guideId" differs/);
  });

  it('an option removed', () => {
    const data = copy();
    data.es.questions[0].options.pop();
    expect(checkParity(data.en, data.es)[0]).toMatch(/field "options" has a different count/);
  });

  it('a section removed from es', () => {
    const data = copy();
    const removed = data.es.guide.chapters[0].sections.pop().id;
    expect(checkParity(data.en, data.es)).toContain(`section "${removed}": missing in es (chapter "${data.es.guide.chapters[0].id}")`);
  });

  it('a link removed from a section', () => {
    const data = copy();
    const target = data.es.guide.chapters.flatMap((c) => c.sections).find((s) => findLinks(s.lines).length > 0);
    target.lines = target.lines.map((line) => line.replace(SECTION_LINK, '](https://example.com)'));
    expect(checkParity(data.en, data.es).join('\n')).toContain(`section "${target.id}": field "lines" has different links`);
  });

  it('a topic mapped twice', () => {
    const data = copy();
    // Two different en topics now share one es topic.
    const enTopic = data.en.questions[0].topic;
    const other = data.en.questions.find((q) => q.topic !== enTopic);
    const target = data.es.questions.find((q) => q.id === other.id);
    const first = data.es.questions.find((q) => q.id === data.en.questions[0].id);
    target.topic = first.topic;
    const problems = checkParity(data.en, data.es);
    expect(problems).toContain(`topic "${first.topic}" (es): maps to several en topics (${enTopic}, ${other.topic})`);
  });

  it('a topic that differs from its chapter title', () => {
    const data = copy();
    data.es.guide.chapters[0].title = 'Renamed';
    const problems = checkParity(data.en, data.es);
    expect(problems).toContain('chapter title "Renamed" (es): no question has this topic');
  });
});
