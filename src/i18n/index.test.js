import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SUPPORTED, t, getLanguage, setLanguage, detectLanguage, translatePage } from './index.js';

const fakeStorage = (initial = {}) => {
  const data = { ...initial };
  return {
    data,
    getItem: vi.fn((key) => data[key] ?? null),
    setItem: vi.fn((key, value) => {
      data[key] = value;
    }),
  };
};

const throwingStorage = () => ({
  getItem: () => {
    throw new Error('storage unreadable');
  },
  setItem: () => {
    throw new Error('storage full');
  },
});

beforeEach(() => {
  setLanguage('en', null);
});

describe('SUPPORTED', () => {
  it('lists English and Spanish', () => {
    expect(SUPPORTED).toEqual(['en', 'es']);
  });
});

describe('t', () => {
  it('returns the text of the active language', () => {
    expect(t('start.start')).toBe('Start');
    setLanguage('es', null);
    expect(t('start.start')).toBe('Comenzar');
  });

  it('fills the placeholders', () => {
    expect(t('question.progress', { n: 2, total: 10 })).toBe('Question 2 of 10');
    setLanguage('es', null);
    expect(t('question.progress', { n: 2, total: 10 })).toBe('Pregunta 2 de 10');
  });

  it('fills a placeholder with 0', () => {
    expect(t('question.score', { score: 0 })).toBe('Score: 0');
  });

  it('keeps a placeholder that has no value', () => {
    expect(t('question.progress', { n: 1 })).toBe('Question 1 of {total}');
    expect(t('question.progress')).toBe('Question {n} of {total}');
  });

  it('returns the key itself when it is missing', () => {
    expect(t('does.not.exist')).toBe('does.not.exist');
  });
});

describe('getLanguage / setLanguage', () => {
  it('starts in English and changes to a supported language', () => {
    expect(getLanguage()).toBe('en');
    setLanguage('es', null);
    expect(getLanguage()).toBe('es');
  });

  it('ignores an unsupported language and does not store it', () => {
    const storage = fakeStorage();
    setLanguage('fr', storage);
    expect(getLanguage()).toBe('en');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('stores the choice', () => {
    const storage = fakeStorage();
    setLanguage('es', storage);
    expect(storage.setItem).toHaveBeenCalledWith('language', 'es');
  });

  it('still changes the language when the write fails', () => {
    expect(() => setLanguage('es', throwingStorage())).not.toThrow();
    expect(getLanguage()).toBe('es');
  });
});

describe('detectLanguage', () => {
  it('uses the saved choice over the browser language', () => {
    expect(detectLanguage(fakeStorage({ language: 'es' }), 'en-US')).toBe('es');
    expect(detectLanguage(fakeStorage({ language: 'en' }), 'es-CL')).toBe('en');
  });

  it('uses Spanish for a Spanish browser such as es-CL', () => {
    expect(detectLanguage(fakeStorage(), 'es-CL')).toBe('es');
    expect(detectLanguage(fakeStorage(), 'es')).toBe('es');
  });

  it('uses English for any other browser language', () => {
    expect(detectLanguage(fakeStorage(), 'en-US')).toBe('en');
    expect(detectLanguage(fakeStorage(), 'fr-FR')).toBe('en');
    expect(detectLanguage(fakeStorage(), undefined)).toBe('en');
  });

  it('falls back to the browser language for an unknown saved value', () => {
    expect(detectLanguage(fakeStorage({ language: 'fr' }), 'es-CL')).toBe('es');
    expect(detectLanguage(fakeStorage({ language: 'fr' }), 'en-US')).toBe('en');
  });

  it('falls back to the browser language when the storage throws', () => {
    expect(detectLanguage(throwingStorage(), 'es-CL')).toBe('es');
    expect(detectLanguage(throwingStorage(), 'en-US')).toBe('en');
  });

  it('works without a storage', () => {
    expect(detectLanguage(null, 'es-CL')).toBe('es');
  });
});

describe('translatePage', () => {
  const makeElement = (attrs) => ({
    textContent: 'old',
    attrs: { ...attrs },
    getAttribute: (name) => attrs[name],
    setAttribute(name, value) {
      this.attrs[name] = value;
    },
  });

  let textEl;
  let ariaEl;
  let root;

  beforeEach(() => {
    textEl = makeElement({ 'data-i18n': 'start.start' });
    ariaEl = makeElement({ 'data-i18n-aria-label': 'start.topics', 'aria-label': 'old' });
    root = { lang: '' };
    vi.stubGlobal('document', {
      documentElement: root,
      querySelectorAll: (selector) => {
        if (selector === '[data-i18n]') return [textEl];
        if (selector === '[data-i18n-aria-label]') return [ariaEl];
        return [];
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fills the text, the aria-label and the page language in English', () => {
    translatePage();
    expect(textEl.textContent).toBe('Start');
    expect(ariaEl.attrs['aria-label']).toBe('Topics');
    expect(root.lang).toBe('en');
  });

  it('follows the language when it changes', () => {
    setLanguage('es', null);
    translatePage();
    expect(textEl.textContent).toBe('Comenzar');
    expect(ariaEl.attrs['aria-label']).toBe('Temas');
    expect(root.lang).toBe('es');
    setLanguage('en', null);
    translatePage();
    expect(textEl.textContent).toBe('Start');
    expect(root.lang).toBe('en');
  });
});
