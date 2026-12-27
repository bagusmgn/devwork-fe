// Task yang belum selesai dan sudah jatuh tempo hari ini / terlambat, dan belum diingatkan hari ini.
export function dueReminders(tasks, today, prefs) {
  const notified = prefs.notified || {};
  return tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate <= today && notified[t.id] !== today);
}
