import { describe, it, expect } from 'vitest';
import en from './en.js';
import es from './es.js';

describe('dictionaries', () => {
  it('have exactly the same keys in English and Spanish', () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
  });

  it('have no empty texts', () => {
    for (const [name, dict] of [['en', en], ['es', es]]) {
      for (const [key, text] of Object.entries(dict)) {
        expect(text, `${name}:${key}`).toBeTypeOf('string');
        expect(text.length, `${name}:${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('use the same placeholders in both languages for every key', () => {
    const names = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(en)) {
      expect(names(es[key]), key).toEqual(names(en[key]));
    }
  });
});
