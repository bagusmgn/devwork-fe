// Ekspor dan impor cadangan JSON. Semua data impor divalidasi dan dibersihkan dulu.
import { STATUSES, PRIORITIES, RELEASE_TYPES, RELEASE_RESULTS, RECURRENCE } from './constants';
import { newId } from './id';

export const BACKUP_KEYS = ['projects', 'tasks', 'timeEntries', 'notes', 'releases', 'templates'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const str = (v) => (typeof v === 'string' ? v : '');
const stamp = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : new Date().toISOString());
const base = (r) => ({ createdAt: stamp(r.createdAt), updatedAt: stamp(r.updatedAt) });
const oneOf = (v, values, fallback) => (values.includes(v) ? v : fallback);
const posInt = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n <= 100000 ? n : null;
};
const cleanLinks = (v) =>
  (Array.isArray(v) ? v : [])
    .filter((l) => l && typeof l.url === 'string' && l.url.trim())
    .map((l) => ({ id: str(l.id) || newId(), label: str(l.label).trim() || l.url.trim(), url: l.url.trim() }));
const cleanSteps = (v) =>
  (Array.isArray(v) ? v : [])
    .filter((i) => i && typeof i.text === 'string' && i.text.trim())
    .map((i) => ({ id: str(i.id) || newId(), text: i.text.trim(), done: i.done === true }));
const cleanLines = (v) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim()) : []);
const STATUS_VALUES = STATUSES.map((s) => s.value);

const CLEAN = {
  projects: (r) => {
    const name = str(r.name).trim();
    return name ? { ...base(r), name, description: str(r.description) } : null;
  },
  tasks: (r) => {
    const title = str(r.title).trim();
    if (!title) return null;
    return {
      ...base(r),
      title,
      description: str(r.description),
      projectId: str(r.projectId),
      status: oneOf(r.status, STATUS_VALUES, 'backlog'),
      priority: oneOf(r.priority, PRIORITIES, 'Medium'),
      dueDate: DATE_RE.test(r.dueDate) ? r.dueDate : '',
      estimateMinutes: posInt(r.estimateMinutes),
      blockedReason: str(r.blockedReason),
      waitingOn: str(r.waitingOn),
      links: cleanLinks(r.links),
      checklist: cleanSteps(r.checklist),
    };
  },
  timeEntries: (r) => {
    const minutes = Number(r.minutes);
    if (!str(r.taskId) || !DATE_RE.test(r.date) || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return null;
    return { ...base(r), taskId: r.taskId, date: r.date, minutes, note: str(r.note) };
  },
  notes: (r) => {
    const title = str(r.title).trim();
    if (!title) return null;
    const kind = oneOf(r.kind, ['note', 'adr'], 'note');
    const a = r.adr && typeof r.adr === 'object' ? r.adr : {};
    return {
      ...base(r),
      title,
      kind,
      body: str(r.body),
      projectId: str(r.projectId),
      adr: kind === 'adr'
        ? { context: str(a.context), options: str(a.options), decision: str(a.decision), consequences: str(a.consequences) }
        : null,
    };
  },
  releases: (r) => {
    const title = str(r.title).trim();
    if (!title) return null;
    return {
      ...base(r),
      type: oneOf(r.type, RELEASE_TYPES.map((t) => t.value), 'deploy'),
      date: DATE_RE.test(r.date) ? r.date : new Date().toISOString().slice(0, 10),
      version: str(r.version),
      environment: str(r.environment),
      result: oneOf(r.result, RELEASE_RESULTS.map((t) => t.value), 'success'),
      title,
      projectId: str(r.projectId),
      symptom: str(r.symptom),
      rootCause: str(r.rootCause),
      fix: str(r.fix),
    };
  },
  templates: (r) => {
    const name = str(r.name).trim();
    if (!name) return null;
    return {
      ...base(r),
      name,
      title: str(r.title).trim() || name,
      description: str(r.description),
      priority: oneOf(r.priority, PRIORITIES, 'Medium'),
      projectId: str(r.projectId),
      recur: oneOf(r.recur, RECURRENCE.map((t) => t.value), 'none'),
      steps: cleanLines(r.steps),
      lastCreated: DATE_RE.test(r.lastCreated) ? r.lastCreated : '',
    };
  },
};

export function buildBackup(data) {
  const payload = {
    app: 'devwork',
    format: 2,
    exportedAt: new Date().toISOString(),
    data: Object.fromEntries(BACKUP_KEYS.map((k) => [k, data[k] ?? []])),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackup(text) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('File bukan JSON yang valid.');
  }
  const src = json?.app === 'devwork' && json.data && typeof json.data === 'object' ? json.data : null;
  if (!src) throw new Error('File ini bukan cadangan DevWork.');

  const data = {};
  let total = 0;
  let kept = 0;
  for (const key of BACKUP_KEYS) {
    const list = Array.isArray(src[key]) ? src[key] : [];
    const seen = new Set();
    data[key] = [];
    total += list.length;
    for (const raw of list) {
      if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id || seen.has(raw.id)) continue;
      const clean = CLEAN[key](raw);
      if (!clean) continue;
      seen.add(raw.id);
      data[key].push({ ...clean, id: raw.id });
      kept += 1;
    }
  }

  // Catatan waktu yang task-nya tidak ada di file tidak berguna, buang.
  const taskIds = new Set(data.tasks.map((t) => t.id));
  data.timeEntries = data.timeEntries.filter((e) => taskIds.has(e.taskId));

  return { data, skipped: total - kept };
}
