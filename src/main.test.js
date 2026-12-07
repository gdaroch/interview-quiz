import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';

// Same fake DOM idea as ui.test.js: elements are created on first lookup by id.
const fakeElement = () => {
  const listeners = {};
  const el = {
    textContent: '',
    innerHTML: '',
    className: '',
    hidden: false,
    disabled: false,
    style: {},
    children: [],
    focus: vi.fn(),
    addEventListener: (type, fn) => {
      listeners[type] = fn;
    },
    dispatch: (type, event) => listeners[type]?.(event),
    replaceChildren: (...nodes) => {
      el.children = nodes;
    },
    append: (...nodes) => {
      el.children.push(...nodes);
    },
    classList: { add: vi.fn(), toggle: vi.fn(), contains: () => false },
    setAttribute: vi.fn(),
  };
  return el;
};

const makeDocument = () => {
  const elements = new Map();
  const get = (id) => {
    if (!elements.has(id)) elements.set(id, fakeElement());
    return elements.get(id);
  };
  return {
    getElementById: get,
    createElement: () => fakeElement(),
    querySelector: (selector) => get(selector),
    querySelectorAll: () => [],
    documentElement: { lang: '' },
  };
};

const fakeStorage = (initial = {}) => {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
};

const read = (lang, name) => readFileSync(new URL(`./data/${lang}/${name}`, import.meta.url), 'utf-8');
const topicsOf = (lang) => [...new Set(JSON.parse(read(lang, 'questions.json')).map((q) => q.topic))];
const flush = () => new Promise((resolve) => setTimeout(resolve, 50));

let doc;
let storage;
const $ = (id) => doc.getElementById(id);
const topicNames = () => $('start-topics').children.map((b) => b.textContent);
const pressedTopics = () => $('start-topics').children.filter((b) => b.setAttribute.mock.calls.some(([, v]) => v === 'true')).length;

const boot = async (badSpanishQuestions) => {
  vi.resetModules();
  vi.doMock('./style.css', () => ({}));
  if (badSpanishQuestions) vi.doMock('./data/es/questions.json?raw', () => ({ default: '{ not json' }));
  doc = makeDocument();
  storage = fakeStorage();
  vi.stubGlobal('document', doc);
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('navigator', { language: 'en-US' });
  await import('./main.js');
  await flush();
};

afterEach(() => {
  vi.doUnmock('./data/es/questions.json?raw');
  vi.unstubAllGlobals();
});

describe('language change from the start screen', () => {
  beforeEach(async () => {
    await boot(false);
  });

  it('starts in English with the English topics', () => {
    expect(topicNames()).toEqual(topicsOf('en'));
    expect(doc.documentElement.lang).toBe('en');
    expect($('screen-start').hidden).toBe(false);
  });

  it('shows the Spanish topics, sets lang and stores the choice', async () => {
    $('lang-es').dispatch('click');
    await flush();
    expect(topicNames()).toEqual(topicsOf('es'));
    expect(topicNames()).toContain('Seguridad');
    expect(doc.documentElement.lang).toBe('es');
    expect(storage.data.language).toBe('es');
    expect($('screen-start').hidden).toBe(false);
  });

  it('selects every topic again after the language changes', async () => {
    // Deselect one topic first (the topic button click toggles it).
    $('start-topics').children[0].dispatch('click');
    expect(pressedTopics()).toBe(topicNames().length - 1);
    $('lang-es').dispatch('click');
    await flush();
    expect(pressedTopics()).toBe(topicNames().length);
    expect($('btn-start').disabled).toBe(false);
  });
});

describe('bad data in the new language', () => {
  it('shows the error screen with English messages', async () => {
    await boot(true);
    $('lang-es').dispatch('click');
    await flush();
    expect($('screen-error').hidden).toBe(false);
    expect($('screen-start').hidden).toBe(true);
    const errors = doc.querySelector('#screen-error .errors').children;
    expect(errors.length).toBeGreaterThan(0);
    // The row is built from plain text nodes: the last child holds the English message.
    expect(errors[0].children.at(-1)).toMatch(/^: Invalid JSON/);
    expect(errors[0].children[0].textContent).toBe('questions.json');
  });
});
