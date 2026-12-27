import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../store/DataContext';
import Modal from '../components/Modal';
import { STATUSES, PRIORITIES } from '../lib/constants';
import { formatShort, formatFull, formatStamp, formatMinutes, todayStr, weekRange } from '../lib/date';
import { normPriority, prioClass, progressOf } from '../lib/task';
import { newId } from '../lib/id';
import { Edit2, Trash2, X } from 'react-feather';

const EMPTY = {
  title: '', description: '', projectId: '', status: 'backlog', priority: 'Medium',
  dueDate: '', estimate: '', blockedReason: '', waitingOn: '',
};
const DRAG_THRESHOLD = 6;

export default function Tasks() {
  const { tasks, projects, timeEntries, templates, addTask, updateTask, removeTask, updateTemplate } = useData();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [dragId, setDragId] = useState(null);
  const [overCol, setOverCol] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const drag = useRef(null);
  const justDragged = useRef(false);

  const projectName = (id) => projects.find((p) => p.id === id)?.name ?? 'Tanpa proyek';
  const visible = tasks.filter((t) => !filter || t.projectId === filter);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // Buka detail dari pencarian global (?task=id).
  useEffect(() => {
    const id = params.get('task');
    if (id) {
      setDetailId(id);
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  // Pintasan keyboard: tekan N untuk task baru (kecuali saat sedang mengetik atau modal terbuka).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'n' && e.key !== 'N') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || document.querySelector('.modal')) return;
      if (projects.length) openForm();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const openForm = (task) => {
    if (task) {
      setForm({
        ...EMPTY,
        title: task.title,
        description: task.description ?? '',
        projectId: task.projectId,
        status: task.status,
        priority: normPriority(task.priority),
        dueDate: task.dueDate ?? '',
        estimate: task.estimateMinutes ? String(task.estimateMinutes) : '',
        blockedReason: task.blockedReason ?? '',
        waitingOn: task.waitingOn ?? '',
      });
    } else {
      setForm({ ...EMPTY, projectId: filter || projects[0]?.id || '' });
    }
    setEditing(task || {});
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.projectId) return;
    const blocked = form.status === 'blocked';
    const data = {
      title: form.title.trim(),
      description: form.description,
      projectId: form.projectId,
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate,
      estimateMinutes: Number(form.estimate) > 0 ? Math.round(Number(form.estimate)) : null,
      blockedReason: blocked ? form.blockedReason.trim() : '',
      waitingOn: blocked ? form.waitingOn.trim() : '',
    };
    if (editing.id) updateTask(editing.id, data);
    else addTask({ ...data, links: [], checklist: [] });
    setEditing(null);
  };

  const remove = (t) => {
    if (window.confirm(`Hapus task "${t.title}"?`)) removeTask(t.id);
  };

  // Template berulang yang belum dibuat minggu ini.
  const [wStart, wEnd] = weekRange(todayStr());
  const pendingRecurring = templates.filter(
    (tpl) => tpl.recur === 'weekly' && !(tpl.lastCreated >= wStart && tpl.lastCreated <= wEnd)
  );

  const createFromTemplate = (tpl) => {
    const projectId = tpl.projectId && projects.some((p) => p.id === tpl.projectId) ? tpl.projectId : projects[0]?.id;
    if (!projectId) return null;
    const item = addTask({
      title: tpl.title,
      description: tpl.description,
      projectId,
      status: 'backlog',
      priority: normPriority(tpl.priority),
      dueDate: '',
      estimateMinutes: null,
      blockedReason: '',
      waitingOn: '',
      links: [],
      checklist: tpl.steps.map((text) => ({ id: newId(), text, done: false })),
    });
    updateTemplate(tpl.id, { lastCreated: todayStr() });
    return item;
  };

  // Drag memakai pointer events (mouse, pen, sentuh). HTML5 drag-and-drop tidak jalan di HP.
  const onPointerDown = (t) => (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button, select, input, textarea, a')) return;
    justDragged.current = false;
    drag.current = { id: t.id, x: e.clientX, y: e.clientY, pointerId: e.pointerId, active: false, over: null };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < DRAG_THRESHOLD) return;
      d.active = true;
      setDragId(d.id);
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
    }
    const col = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-status]');
    const over = col ? col.dataset.status : null;
    if (over !== d.over) {
      d.over = over;
      setOverCol(over);
    }
  };

  const onPointerEnd = (e, commit) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    if (d.active && commit) {
      justDragged.current = true; // klik yang menyusul setelah drag diabaikan
      if (d.over) {
        const t = tasks.find((x) => x.id === d.id);
        if (t && t.status !== d.over) updateTask(d.id, { status: d.over });
      }
    }
    setDragId(null);
    setOverCol(null);
  };

  const onCardClick = (t) => {
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    setDetailId(t.id);
  };

  // Detail dicari lewat id, jadi selalu mengikuti data terbaru (dan tertutup sendiri jika task dihapus).
  const detail = tasks.find((t) => t.id === detailId);
  const detailEntries = detail ? timeEntries.filter((e) => e.taskId === detail.id) : [];

  return (
    <>
      <header className="page-head">
        <h1>Tasks</h1>
        <div className="head-actions">
          {templates.length > 0 && projects.length > 0 && (
            <select aria-label="Buat dari template" className="w-filter" value="" onChange={(e) => {
              const tpl = templates.find((x) => x.id === e.target.value);
              if (tpl) createFromTemplate(tpl);
            }}>
              <option value="">Dari template…</option>
              {templates.map((tpl) => <option key={tpl.id} value={tpl.id}>{tpl.name}</option>)}
            </select>
          )}
          <button className="btn primary" onClick={() => openForm()} disabled={projects.length === 0}>+ New task</button>
        </div>
      </header>

      {pendingRecurring.length > 0 && (
        <section className="card banner">
          <span>{pendingRecurring.length} template mingguan belum dibuat minggu ini.</span>
          <button type="button" className="btn primary" disabled={projects.length === 0} onClick={() => pendingRecurring.forEach(createFromTemplate)}>
            Buat sekarang
          </button>
        </section>
      )}

      {projects.length === 0 ? (
        <p className="muted">Buat proyek dulu di halaman Projects sebelum menambah task.</p>
      ) : (
        <select aria-label="Filter proyek" value={filter} onChange={(e) => setFilter(e.target.value)} className="w-filter">
          <option value="">Semua proyek</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      )}

      <div className="board">
        {STATUSES.map((s) => {
          const items = visible.filter((t) => t.status === s.value);
          return (
            <section className={overCol === s.value ? 'col over' : 'col'} key={s.value} data-status={s.value} aria-label={`Kolom ${s.label}`}>
              <h2>{s.label} <span className="muted">{items.length}</span></h2>
              {items.map((t) => {
                const pr = progressOf(t.checklist);
                return (
                  <article
                    className={dragId === t.id ? 'task dragging' : 'task'}
                    key={t.id}
                    onPointerDown={onPointerDown(t)}
                    onPointerMove={onPointerMove}
                    onPointerUp={(e) => onPointerEnd(e, true)}
                    onPointerCancel={(e) => onPointerEnd(e, false)}
                    onClick={() => onCardClick(t)}
                  >
                    <button type="button" className="t-title task-open">{t.title}</button>
                    <div className="pills">
                      <span className="pill prj">{projectName(t.projectId)}</span>
                      <span className={`pill ${prioClass(t.priority)}`}>{normPriority(t.priority)}</span>
                      {pr.total > 0 && <span className="pill">✓ {pr.done}/{pr.total}</span>}
                    </div>
                    {t.status === 'blocked' && (t.blockedReason || t.waitingOn) && (
                      <div className="blocked-note small">
                        {t.blockedReason || 'Terblokir'}{t.waitingOn ? ` · menunggu ${t.waitingOn}` : ''}
                      </div>
                    )}
                    <div className="muted small">{t.dueDate ? `Due ${formatShort(t.dueDate)}` : 'Tanpa due date'}</div>
                    <div className="task-foot" onClick={(e) => e.stopPropagation()}>
                      <select className="status-select" aria-label={`Ubah status ${t.title}`} value={t.status} onChange={(e) => updateTask(t.id, { status: e.target.value })}>
                        {STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                      <span className="icon-actions">
                        <button className="icon-btn" onClick={() => openForm(t)} aria-label={`Edit task ${t.title}`} title="Edit"><Edit2 size={16} aria-hidden="true" /></button>
                        <button className="icon-btn danger" onClick={() => remove(t)} aria-label={`Hapus task ${t.title}`} title="Hapus"><Trash2 size={16} aria-hidden="true" /></button>
                      </span>
                    </div>
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>

      {detail && (
        <Modal title={detail.title} onClose={() => setDetailId(null)} size="lg">
          <TaskDetail
            key={detail.id}
            task={detail}
            projectName={projectName(detail.projectId)}
            entries={detailEntries}
            updateTask={updateTask}
            onEdit={() => { setDetailId(null); openForm(detail); }}
            onDelete={() => { remove(detail); setDetailId(null); }}
            onClose={() => setDetailId(null)}
          />
        </Modal>
      )}

      {editing && (
        <Modal title={editing.id ? 'Edit task' : 'New task'} onClose={() => setEditing(null)}>
          <form className="form" onSubmit={submit}>
            <label>Judul
              <input value={form.title} onChange={set('title')} required autoFocus />
            </label>
            <label>Proyek
              <select value={form.projectId} onChange={set('projectId')} required>
                <option value="" disabled>Pilih proyek</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label>Status
              <select value={form.status} onChange={set('status')}>
                {STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            {form.status === 'blocked' && (
              <>
                <label>Alasan blocked
                  <input value={form.blockedReason} onChange={set('blockedReason')} placeholder="Mis. menunggu API staging" />
                </label>
                <label>Menunggu siapa / apa
                  <input value={form.waitingOn} onChange={set('waitingOn')} placeholder="Mis. tim infra, review PM" />
                </label>
              </>
            )}
            <div className="form-row">
              <label>Prioritas
                <select value={form.priority} onChange={set('priority')}>
                  {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
              <label>Due date
                <input type="date" value={form.dueDate} onChange={set('dueDate')} />
              </label>
              <label>Estimasi (menit)
                <input type="number" min="1" step="1" value={form.estimate} onChange={set('estimate')} placeholder="120" />
              </label>
            </div>
            <label>Deskripsi
              <textarea rows={3} value={form.description} onChange={set('description')} />
            </label>
            <div className="actions">
              <button type="button" className="btn" onClick={() => setEditing(null)}>Batal</button>
              <button className="btn primary">Simpan</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

// Isi popup detail: checklist, link, status blocked, dan perbandingan estimasi vs aktual.
function TaskDetail({ task, projectName, entries, updateTask, onEdit, onDelete, onClose }) {
  const [step, setStep] = useState('');
  const [link, setLink] = useState({ label: '', url: '' });
  const [linkErr, setLinkErr] = useState('');
  const checklist = task.checklist ?? [];
  const links = task.links ?? [];
  const pr = progressOf(checklist);
  const actual = entries.reduce((s, e) => s + e.minutes, 0);
  const est = task.estimateMinutes;
  const statusLabel = STATUSES.find((s) => s.value === task.status)?.label ?? task.status;

  const toggleStep = (id) =>
    updateTask(task.id, { checklist: checklist.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) });
  const removeStep = (id) => updateTask(task.id, { checklist: checklist.filter((i) => i.id !== id) });
  const addStep = (e) => {
    e.preventDefault();
    const text = step.trim();
    if (!text) return;
    updateTask(task.id, { checklist: [...checklist, { id: newId(), text, done: false }] });
    setStep('');
  };

  const addLink = (e) => {
    e.preventDefault();
    let url = link.url.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      new URL(url);
    } catch {
      setLinkErr('URL tidak valid.');
      return;
    }
    setLinkErr('');
    updateTask(task.id, { links: [...links, { id: newId(), label: link.label.trim() || url, url }] });
    setLink({ label: '', url: '' });
  };
  const removeLink = (id) => updateTask(task.id, { links: links.filter((l) => l.id !== id) });

  return (
    <div className="detail">
      <div className="pills">
        <span className="pill prj">{projectName}</span>
        <span className={`pill ${prioClass(task.priority)}`}>{normPriority(task.priority)}</span>
        <span className="pill">{statusLabel}</span>
      </div>

      {task.status === 'blocked' && (
        <div className="blocked-box">
          <strong>Terblokir</strong>
          <div>{task.blockedReason || 'Alasan belum diisi.'}</div>
          {task.waitingOn && <div className="muted small">Menunggu: {task.waitingOn}</div>}
        </div>
      )}

      <dl className="detail-meta">
        <div><dt>Due date</dt><dd>{task.dueDate ? formatFull(task.dueDate) : 'Tanpa due date'}</dd></div>
        <div>
          <dt>Estimasi vs aktual</dt>
          <dd>
            {est ? formatMinutes(est) : 'Belum diestimasi'} · {entries.length ? formatMinutes(actual) : 'belum ada catatan waktu'}
            {est && actual > 0 && <span className={actual > est ? 'late small' : 'muted small'}>{actual > est ? ' (melebihi)' : ' (dalam estimasi)'}</span>}
          </dd>
        </div>
        <div><dt>Dibuat</dt><dd>{formatStamp(task.createdAt)}</dd></div>
      </dl>

      <div>
        <div className="detail-label">Deskripsi</div>
        <p className="detail-desc">{task.description || 'Belum ada deskripsi.'}</p>
      </div>

      <div>
        <div className="card-head">
          <div className="detail-label">Checklist {pr.total > 0 && `· ${pr.done}/${pr.total} (${pr.pct}%)`}</div>
        </div>
        {pr.total > 0 && <div className="bar"><div style={{ width: `${pr.pct}%` }} /></div>}
        <ul className="plain-list">
          {checklist.map((i) => (
            <li key={i.id} className="list-row">
              <label className="check">
                <input type="checkbox" checked={i.done} onChange={() => toggleStep(i.id)} />
                <span className={i.done ? 'done-text' : ''}>{i.text}</span>
              </label>
              <button type="button" className="icon-btn danger" aria-label={`Hapus langkah ${i.text}`} onClick={() => removeStep(i.id)}><X size={14} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
        <form className="inline-form" onSubmit={addStep}>
          <input aria-label="Langkah baru" placeholder="Tambah langkah" value={step} onChange={(e) => setStep(e.target.value)} />
          <button type="submit" className="btn">Tambah</button>
        </form>
      </div>

      <div>
        <div className="detail-label">Link</div>
        <ul className="plain-list">
          {links.map((l) => (
            <li key={l.id} className="list-row">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="link ellipsis">{l.label}</a>
              <button type="button" className="icon-btn danger" aria-label={`Hapus link ${l.label}`} onClick={() => removeLink(l.id)}><X size={14} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
        <form className="inline-form" onSubmit={addLink}>
          <input aria-label="Label link" placeholder="Label (PR, ticket, dashboard)" value={link.label} onChange={(e) => setLink({ ...link, label: e.target.value })} />
          <input aria-label="URL link" placeholder="https://…" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} />
          <button type="submit" className="btn">Tambah</button>
        </form>
        {linkErr && <p className="late small">{linkErr}</p>}
      </div>

      <div className="actions">
        <button className="btn danger" onClick={onDelete}>Hapus</button>
        <button className="btn" onClick={onEdit}>Edit</button>
        <button className="btn primary" onClick={onClose}>Tutup</button>
      </div>
    </div>
  );
}
