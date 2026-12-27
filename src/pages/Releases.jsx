import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../store/DataContext';
import Modal from '../components/Modal';
import { RELEASE_TYPES, RELEASE_RESULTS } from '../lib/constants';
import { formatShort, todayStr } from '../lib/date';

const EMPTY = {
  type: 'deploy', date: todayStr(), version: '', environment: 'production', result: 'success',
  title: '', projectId: '', symptom: '', rootCause: '', fix: '',
};
const label = (list, v) => list.find((x) => x.value === v)?.label ?? v;

export default function Releases() {
  const { releases, projects, addRelease, updateRelease, removeRelease } = useData();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const [type, setType] = useState('all');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const projectName = (id) => projects.find((p) => p.id === id)?.name;

  const visible = releases
    .filter((r) => type === 'all' || r.type === type)
    .filter((r) => [r.title, r.version, r.symptom, r.rootCause, r.fix].join(' ').toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));

  const openForm = (r) => {
    setForm(r ? { ...EMPTY, ...r, projectId: r.projectId || '' } : EMPTY);
    setEditing(r || {});
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const data = { ...form, title: form.title.trim() };
    if (editing.id) updateRelease(editing.id, data);
    else addRelease(data);
    setEditing(null);
  };

  const remove = (r) => {
    if (window.confirm(`Hapus catatan "${r.title}"?`)) removeRelease(r.id);
  };

  return (
    <>
      <header className="page-head">
        <h1>Rilis & insiden</h1>
        <button className="btn primary" onClick={() => openForm()}>+ Catat</button>
      </header>

      <div className="toolbar">
        <input aria-label="Cari rilis" placeholder="Cari versi, judul, penyebab" value={query} onChange={(e) => setQuery(e.target.value)} className="w-search" />
        <select aria-label="Filter jenis" value={type} onChange={(e) => setType(e.target.value)} className="w-filter">
          <option value="all">Semua</option>
          {RELEASE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>

      {visible.length === 0 && <p className="muted">{releases.length === 0 ? 'Belum ada catatan rilis atau insiden.' : 'Tidak ada yang cocok.'}</p>}

      <div className="grid3">
        {visible.map((r) => (
          <section className="card" key={r.id}>
            <div className="pills">
              <span className={`pill ${r.type === 'incident' ? 'high' : 'prj'}`}>{label(RELEASE_TYPES, r.type)}</span>
              <span className="pill">{label(RELEASE_RESULTS, r.result)}</span>
              {projectName(r.projectId) && <span className="pill">{projectName(r.projectId)}</span>}
            </div>
            <h2>{r.version ? `${r.version} · ` : ''}{r.title}</h2>
            <div className="muted small">{formatShort(r.date)}{r.environment ? ` · ${r.environment}` : ''}</div>
            {r.type === 'incident' && (
              <dl className="incident">
                {r.symptom && <div><dt>Gejala</dt><dd>{r.symptom}</dd></div>}
                {r.rootCause && <div><dt>Akar masalah</dt><dd>{r.rootCause}</dd></div>}
                {r.fix && <div><dt>Perbaikan</dt><dd>{r.fix}</dd></div>}
              </dl>
            )}
            <div className="row">
              <span />
              <span>
                <button className="btn" onClick={() => openForm(r)}>Edit</button>{' '}
                <button className="btn danger" onClick={() => remove(r)}>Hapus</button>
              </span>
            </div>
          </section>
        ))}
      </div>

      {editing && (
        <Modal title={editing.id ? 'Edit catatan' : 'Catat rilis / insiden'} onClose={() => setEditing(null)} size="lg">
          <form className="form" onSubmit={submit}>
            <div className="form-row">
              <label>Jenis
                <select value={form.type} onChange={set('type')}>
                  {RELEASE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </label>
              <label>Tanggal
                <input type="date" value={form.date} onChange={set('date')} required />
              </label>
              <label>Hasil
                <select value={form.result} onChange={set('result')}>
                  {RELEASE_RESULTS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </label>
            </div>
            <div className="form-row">
              <label>Versi
                <input value={form.version} onChange={set('version')} placeholder="v1.4.2" />
              </label>
              <label>Environment
                <input value={form.environment} onChange={set('environment')} placeholder="staging / production" />
              </label>
              <label>Proyek
                <select value={form.projectId} onChange={set('projectId')}>
                  <option value="">Tanpa proyek</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            </div>
            <label>Judul
              <input value={form.title} onChange={set('title')} required autoFocus placeholder="Rilis fitur checkout / insiden timeout DB" />
            </label>
            {form.type === 'incident' && (
              <>
                <label>Gejala
                  <textarea rows={2} value={form.symptom} onChange={set('symptom')} />
                </label>
                <label>Akar masalah
                  <textarea rows={2} value={form.rootCause} onChange={set('rootCause')} />
                </label>
                <label>Perbaikan
                  <textarea rows={2} value={form.fix} onChange={set('fix')} />
                </label>
              </>
            )}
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
