import { weekRange, toDateStr, formatMinutes, todayStr } from './date';

const RESULT = { success: 'berhasil', rollback: 'rollback', failed: 'gagal' };

// Ringkasan minggu berjalan dalam bentuk teks biasa, siap disalin ke laporan atau standup.
export function buildWeekly(data, today = todayStr()) {
  const [start, end] = weekRange(today);
  const inWeek = (iso) => {
    const d = toDateStr(new Date(iso));
    return d >= start && d <= end;
  };
  const projectName = (id) => data.projects.find((p) => p.id === id)?.name;
  const withProject = (t) => (projectName(t.projectId) ? ` (${projectName(t.projectId)})` : '');

  const done = data.tasks.filter((t) => t.status === 'done' && inWeek(t.updatedAt));
  const inProgress = data.tasks.filter((t) => t.status === 'in_progress');
  const blocked = data.tasks.filter((t) => t.status === 'blocked');
  const minutes = data.timeEntries.filter((e) => e.date >= start && e.date <= end).reduce((s, e) => s + e.minutes, 0);
  const releases = data.releases.filter((r) => r.date >= start && r.date <= end);

  const lines = [`Ringkasan ${start} s/d ${end}`, '', `Selesai (${done.length}):`];
  done.forEach((t) => lines.push(`- ${t.title}${withProject(t)}`));
  if (!done.length) lines.push('- Belum ada');
  lines.push('', `Sedang dikerjakan (${inProgress.length}):`);
  inProgress.forEach((t) => lines.push(`- ${t.title}${withProject(t)}`));
  if (!inProgress.length) lines.push('- Belum ada');
  lines.push('', `Terblokir (${blocked.length}):`);
  blocked.forEach((t) => {
    const why = t.blockedReason ? ` — ${t.blockedReason}` : '';
    const wait = t.waitingOn ? ` (menunggu ${t.waitingOn})` : '';
    lines.push(`- ${t.title}${withProject(t)}${why}${wait}`);
  });
  if (!blocked.length) lines.push('- Tidak ada');
  lines.push('', `Waktu tercatat: ${formatMinutes(minutes)}`);
  lines.push('', `Rilis & insiden (${releases.length}):`);
  releases.forEach((r) => {
    const kind = r.type === 'incident' ? 'Insiden' : 'Rilis';
    const ver = r.version ? ` ${r.version}` : '';
    lines.push(`- ${kind}${ver}: ${r.title} — ${RESULT[r.result] ?? r.result}`);
  });
  if (!releases.length) lines.push('- Tidak ada');

  return {
    text: lines.join('\n'),
    stats: { done: done.length, inProgress: inProgress.length, blocked: blocked.length, releases: releases.length, minutes },
  };
}
