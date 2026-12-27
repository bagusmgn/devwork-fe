// Statistik dashboard dari data nyata. Semua tanggal memakai zona lokal.
import { STATUSES } from './constants';
import { addDays, toDateStr, weekRange, todayStr, formatShort } from './date';

const dayLabel = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'short' });
const monthLabel = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('id-ID', { month: 'short' });
const hours = (m) => Math.round((m / 60) * 10) / 10;

// Jam tercatat per hari, 7 hari terakhir (termasuk hari ini).
export function dailyHours(entries, today = todayStr(), days = 7) {
  return Array.from({ length: days }, (_, i) => {
    const d = addDays(today, i - (days - 1));
    const minutes = entries.filter((e) => e.date === d).reduce((s, e) => s + e.minutes, 0);
    return { label: dayLabel(d), value: hours(minutes), title: `${formatShort(d)}: ${hours(minutes)} jam` };
  });
}

// Task selesai per minggu, berdasarkan tanggal ubah terakhir (tidak ada riwayat penyelesaian di data).
export function weeklyDone(tasks, today = todayStr(), weeks = 8) {
  const [thisStart] = weekRange(today);
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(thisStart, -7 * (weeks - 1 - i));
    const end = addDays(start, 6);
    const count = tasks.filter((t) => {
      if (t.status !== 'done') return false;
      const d = toDateStr(new Date(t.updatedAt));
      return d >= start && d <= end;
    }).length;
    return { label: formatShort(start), value: count, title: `${formatShort(start)} – ${formatShort(end)}: ${count} task` };
  });
}

// Jumlah task per status.
export function statusBreakdown(tasks) {
  return STATUSES.map((s) => ({
    label: s.label,
    value: tasks.filter((t) => t.status === s.value).length,
  }));
}

// Rilis dan insiden per bulan, 6 bulan terakhir.
export function releasesByMonth(releases, today = todayStr(), months = 6) {
  const [y, m] = today.split('-').map(Number);
  return Array.from({ length: months }, (_, i) => {
    const date = new Date(y, m - 1 - (months - 1 - i), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const rel = releases.filter((r) => r.date.startsWith(key));
    return {
      label: monthLabel(`${key}-01`),
      deploy: rel.filter((r) => r.type === 'deploy').length,
      incident: rel.filter((r) => r.type === 'incident').length,
    };
  });
}

// Perbandingan minggu ini dengan minggu lalu.
export function weekCompare(tasks, entries, today = todayStr()) {
  const [thisStart, thisEnd] = weekRange(today);
  const prevStart = addDays(thisStart, -7);
  const prevEnd = addDays(thisStart, -1);
  const doneIn = (s, e) => tasks.filter((t) => {
    if (t.status !== 'done') return false;
    const d = toDateStr(new Date(t.updatedAt));
    return d >= s && d <= e;
  }).length;
  const minutesIn = (s, e) => entries.filter((x) => x.date >= s && x.date <= e).reduce((sum, x) => sum + x.minutes, 0);

  const open = tasks.filter((t) => t.status !== 'done');
  const overdue = open.filter((t) => t.dueDate && t.dueDate < today);
  const dueWeek = open.filter((t) => t.dueDate && t.dueDate >= today && t.dueDate <= addDays(today, 7));

  return {
    doneThis: doneIn(thisStart, thisEnd),
    donePrev: doneIn(prevStart, prevEnd),
    minutesThis: minutesIn(thisStart, thisEnd),
    minutesPrev: minutesIn(prevStart, prevEnd),
    open: open.length,
    overdue: overdue.length,
    dueWeek: dueWeek.length,
  };
}

export const pctChange = (now, before) => {
  if (!before) return now ? 100 : 0;
  return Math.round(((now - before) / before) * 100);
};
