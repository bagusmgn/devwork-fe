import { PRIORITIES } from './constants';

// Prioritas dinormalisasi supaya data lama / hasil impor yang tidak lengkap tidak membuat halaman crash.
export const normPriority = (p) => (PRIORITIES.includes(p) ? p : 'Medium');
export const prioClass = (p) => normPriority(p).toLowerCase();

export function progressOf(list = []) {
  const total = list.length;
  const done = list.filter((i) => i.done).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}
