import { afterEach, expect, it, vi } from 'vitest';
import { __resetLangForTests, hydrateLang, LANG_STORAGE_KEY, setLang } from '../src/i18n';

afterEach(() => {
  vi.unstubAllGlobals();
  __resetLangForTests();
});

it('takes the map locale before a stored value and saves language independently of progress', () => {
  const stored = new Map([[LANG_STORAGE_KEY, 'tr'], ['game-progress', 'existing']]);
  vi.stubGlobal('window', {
    location: { search: '?lang=en' },
    localStorage: { getItem: (key: string) => stored.get(key), setItem: (key: string, value: string) => stored.set(key, value) },
  });
  expect(hydrateLang()).toBe('en');
  setLang('tr');
  setLang('en');
  expect(stored.get('game-progress')).toBe('existing');
  expect(stored.get(LANG_STORAGE_KEY)).toBe('en');
  __resetLangForTests();
  window.location.search = '?lang=invalid';
  expect(hydrateLang()).toBe('en');
});
