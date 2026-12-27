// Tema: 'system' (ikut OS), 'light', atau 'dark'. Disimpan di preferensi lokal.
import { read, write } from './storage';

const KEY = 'theme';
const META = { light: '#FFFFFF', dark: '#0B0D12' };

export const getTheme = () => {
  const v = read(KEY, 'system');
  return v === 'light' || v === 'dark' ? v : 'system';
};

export const effectiveTheme = (pref = getTheme()) =>
  pref === 'system'
    ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : pref;

export function applyTheme(pref = getTheme()) {
  const root = document.documentElement;
  if (pref === 'system') delete root.dataset.theme;
  else root.dataset.theme = pref;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', META[effectiveTheme(pref)]);
}

export function setTheme(pref) {
  write(KEY, pref);
  applyTheme(pref);
}
