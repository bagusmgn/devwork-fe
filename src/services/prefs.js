// Preferensi lokal (bukan data kerja, jadi tidak ikut cadangan).
import { read, write } from './storage';

const KEY = 'prefs';
export const getPrefs = () => {
  const p = read(KEY, {});
  return { reminders: false, notified: {}, ...(p && typeof p === 'object' ? p : {}) };
};
export const setPrefs = (patch) => write(KEY, { ...getPrefs(), ...patch });
