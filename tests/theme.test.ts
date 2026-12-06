// Runs the inline theme script from the built homepage against a stand-in
// browser, to check what it does with the system setting and a saved choice.
import { describe, expect, it } from 'vitest';
import { page } from './dist';

const script = page('/').querySelector('script')?.textContent ?? '';

interface Options {
  systemDark?: boolean;
  saved?: string | null;
  storageBroken?: boolean;
}

function run({ systemDark = false, saved = null, storageBroken = false }: Options = {}) {
  const store = new Map<string, string>();
  if (saved !== null) store.set('theme', saved);
  const fail = () => {
    throw new Error('storage unavailable');
  };
  const localStorage = {
    getItem: (key: string) => (storageBroken ? fail() : (store.get(key) ?? null)),
    setItem: (key: string, value: string) => (storageBroken ? fail() : void store.set(key, value)),
    removeItem: (key: string) => (storageBroken ? fail() : void store.delete(key)),
  };
  const listeners: Record<string, () => void> = {};
  const attributes: Record<string, string> = {};
  const button = {
    hidden: true,
    setAttribute: (name: string, value: string) => void (attributes[name] = value),
    addEventListener: (type: string, fn: () => void) => void (listeners[`button:${type}`] = fn),
  };
  const year = { textContent: '2020' };
  const root = { dataset: {} as Record<string, string> };
  const document = {
    documentElement: root,
    querySelector: (selector: string) =>
      selector === '.theme-toggle' ? button : selector === 'footer .year' ? year : null,
    addEventListener: (type: string, fn: () => void) => void (listeners[type] = fn),
  };
  const media = {
    matches: systemDark,
    addEventListener: (type: string, fn: () => void) => void (listeners[`media:${type}`] = fn),
  };
  new Function('document', 'localStorage', 'matchMedia', script)(document, localStorage, () => media);
  const themeBeforeLoad = root.dataset.theme;
  listeners.DOMContentLoaded?.();
  return {
    root,
    button,
    year,
    attributes,
    store,
    themeBeforeLoad,
    click: () => listeners['button:click']?.(),
    systemChanges: (dark: boolean) => {
      media.matches = dark;
      listeners['media:change']?.();
    },
  };
}

describe('theme script', () => {
  it('exists on the page', () => expect(script).toContain('theme'));

  it('leaves the button\'s icons alone', () => expect(run().button).not.toHaveProperty('textContent'));

  it('brings the footer year up to date', () =>
    expect(run().year.textContent).toBe(String(new Date().getFullYear())));

  it('follows the system when nothing is saved', () => {
    const light = run({ systemDark: false });
    expect(light.root.dataset.theme).toBeUndefined();
    expect(light.button.hidden).toBe(false);
    expect(light.attributes['aria-label']).toBe('Switch to dark mode');
    expect(run({ systemDark: true }).attributes['aria-label']).toBe('Switch to light mode');
  });

  it('applies a saved choice before the page loads', () => {
    const r = run({ systemDark: false, saved: 'dark' });
    expect(r.themeBeforeLoad).toBe('dark');
    expect(r.attributes['aria-label']).toBe('Switch to light mode');
  });

  it('ignores a saved value it does not understand', () =>
    expect(run({ saved: 'purple' }).root.dataset.theme).toBeUndefined());

  it('switches away from the system theme and remembers it', () => {
    const r = run({ systemDark: false });
    r.click();
    expect(r.root.dataset.theme).toBe('dark');
    expect(r.store.get('theme')).toBe('dark');
    expect(r.attributes['aria-label']).toBe('Switch to light mode');
  });

  it('goes back to following the system when toggled back', () => {
    const r = run({ systemDark: false });
    r.click();
    r.click();
    expect(r.root.dataset.theme).toBeUndefined();
    expect(r.store.has('theme')).toBe(false);
  });

  it('updates the button when the system setting changes', () => {
    const r = run({ systemDark: false });
    r.systemChanges(true);
    expect(r.attributes['aria-label']).toBe('Switch to light mode');
  });

  it('still toggles when storage is unavailable', () => {
    const r = run({ systemDark: true, storageBroken: true });
    expect(r.button.hidden).toBe(false);
    r.click();
    expect(r.root.dataset.theme).toBe('light');
    expect(r.attributes['aria-label']).toBe('Switch to dark mode');
  });
});
