import { STATUSES } from './constants';

// Pencarian global lintas task, proyek, note, ADR, rilis, dan insiden.
export function search(data, query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const has = (...parts) => parts.some((p) => typeof p === 'string' && p.toLowerCase().includes(q));
  const statusLabel = (v) => STATUSES.find((s) => s.value === v)?.label ?? v;
  const enc = encodeURIComponent(query.trim());
  const out = [];

  for (const t of data.tasks) {
    const extra = [...(t.links || []).flatMap((l) => [l.label, l.url]), ...(t.checklist || []).map((i) => i.text)];
    if (has(t.title, t.description, t.blockedReason, t.waitingOn, ...extra)) {
      out.push({ key: `t-${t.id}`, kind: 'Task', title: t.title, sub: statusLabel(t.status), to: `/tasks?task=${t.id}` });
    }
  }
  for (const p of data.projects) {
    if (has(p.name, p.description)) out.push({ key: `p-${p.id}`, kind: 'Proyek', title: p.name, sub: 'Projects', to: '/projects' });
  }
  for (const n of data.notes) {
    const a = n.adr || {};
    if (has(n.title, n.body, a.context, a.options, a.decision, a.consequences)) {
      out.push({ key: `n-${n.id}`, kind: n.kind === 'adr' ? 'ADR' : 'Note', title: n.title, sub: 'Notes', to: `/notes?q=${enc}` });
    }
  }
  for (const r of data.releases) {
    if (has(r.title, r.version, r.symptom, r.rootCause, r.fix)) {
      out.push({ key: `r-${r.id}`, kind: r.type === 'incident' ? 'Insiden' : 'Rilis', title: r.title, sub: r.version || 'Releases', to: `/releases?q=${enc}` });
    }
  }
  for (const c of data.codeBackups || []) {
    if (has(c.name, c.language, ...(c.tags || []), c.preview)) {
      out.push({ key: `c-${c.id}`, kind: 'Kode', title: c.name, sub: c.language, to: `/code-backup?q=${enc}` });
    }
  }
  return out.slice(0, 30);
}
