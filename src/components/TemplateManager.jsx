import { useState } from 'react';
import { useData } from '../store/DataContext';
import Modal from './Modal';
import { PRIORITIES, RECURRENCE } from '../lib/constants';
import { normPriority } from '../lib/task';

const EMPTY = { name: '', title: '', description: '', priority: 'Medium', projectId: '', recur: 'none', steps: '' };

export default function TemplateManager() {
  const { templates, projects, addTemplate, updateTemplate, removeTemplate } = useData();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const openForm = (tpl) => {
    setForm(tpl ? { ...EMPTY, ...tpl, steps: tpl.steps.join('\n') } : EMPTY);
    setEditing(tpl || {});
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const data = {
      name: form.name.trim(),
      title: form.title.trim() || form.name.trim(),
      description: form.description,
      priority: normPriority(form.priority),
      projectId: form.projectId,
      recur: form.recur,
      steps: form.steps.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    if (editing.id) updateTemplate(editing.id, data);
    else addTemplate({ ...data, lastCreated: '' });
    setEditing(null);
  };

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Template task</h2>
          <p className="muted small">Template dengan checklist siap pakai. Yang mingguan akan diingatkan di halaman Tasks.</p>
        </div>
        <button className="btn primary" onClick={() => openForm()}>+ Template</button>
      </div>
      {templates.length === 0 && <p className="muted empty">Belum ada template.</p>}
      <ul className="plain-list">
        {templates.map((tpl) => (
          <li key={tpl.id} className="list-row">
            <div className="grow">
              <div className="t-title">{tpl.name}</div>
              <div className="muted small">
                {tpl.steps.length} langkah · {RECURRENCE.find((r) => r.value === tpl.recur)?.label}
                {tpl.projectId ? ` · ${projects.find((p) => p.id === tpl.projectId)?.name ?? ''}` : ''}
              </div>
            </div>
            <button className="btn" onClick={() => openForm(tpl)}>Edit</button>{' '}
            <button className="btn danger" onClick={() => { if (window.confirm(`Hapus template "${tpl.name}"?`)) removeTemplate(tpl.id); }}>Hapus</button>
          </li>
        ))}
      </ul>

      {editing && (
        <Modal title={editing.id ? 'Edit template' : 'Template baru'} onClose={() => setEditing(null)}>
          <form className="form" onSubmit={submit}>
            <label>Nama template
              <input value={form.name} onChange={set('name')} required autoFocus placeholder="Rilis mingguan" />
            </label>
            <label>Judul task yang dibuat
              <input value={form.title} onChange={set('title')} placeholder="Kosongkan untuk memakai nama template" />
            </label>
            <div className="form-row">
              <label>Prioritas
                <select value={form.priority} onChange={set('priority')}>
                  {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
              <label>Proyek
                <select value={form.projectId} onChange={set('projectId')}>
                  <option value="">Proyek pertama</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label>Pengulangan
                <select value={form.recur} onChange={set('recur')}>
                  {RECURRENCE.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </label>
            </div>
            <label>Deskripsi
              <textarea rows={2} value={form.description} onChange={set('description')} />
            </label>
            <label>Checklist (satu langkah per baris)
              <textarea rows={6} value={form.steps} onChange={set('steps')} placeholder={'Tulis unit test\nReview PR\nDeploy staging\nVerifikasi'} />
            </label>
            <div className="actions">
              <button type="button" className="btn" onClick={() => setEditing(null)}>Batal</button>
              <button className="btn primary">Simpan</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
