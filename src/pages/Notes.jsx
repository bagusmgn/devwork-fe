import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../store/DataContext';
import Modal from '../components/Modal';
import { formatStamp } from '../lib/date';

const EMPTY = { title: '', kind: 'note', body: '', projectId: '', context: '', options: '', decision: '', consequences: '' };

export default function Notes() {
  const { notes, projects, addNote, updateNote, removeNote } = useData();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const projectName = (id) => projects.find((p) => p.id === id)?.name;
  const haystack = (n) => [n.title, n.body, n.adr?.context, n.adr?.options, n.adr?.decision, n.adr?.consequences].join(' ').toLowerCase();
  const visible = notes
    .filter((n) => !filter || n.projectId === filter)
    .filter((n) => haystack(n).includes(query.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const openForm = (n) => {
    if (n) {
      setForm({
        ...EMPTY,
        title: n.title,
        kind: n.kind === 'adr' ? 'adr' : 'note',
        body: n.body || '',
        projectId: n.projectId || '',
        context: n.adr?.context || '',
        options: n.adr?.options || '',
        decision: n.adr?.decision || '',
        consequences: n.adr?.consequences || '',
      });
    } else {
      setForm(EMPTY);
    }
    setEditing(n || {});
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const isAdr = form.kind === 'adr';
    const data = {
      title: form.title.trim(),
      kind: isAdr ? 'adr' : 'note',
      body: isAdr ? '' : form.body,
      projectId: form.projectId,
      adr: isAdr
        ? { context: form.context, options: form.options, decision: form.decision, consequences: form.consequences }
        : null,
    };
    if (editing.id) updateNote(editing.id, data);
    else addNote(data);
    setEditing(null);
  };

  const remove = (n) => {
    if (window.confirm(`Hapus note "${n.title}"?`)) removeNote(n.id);
  };

  return (
    <>
      <header className="page-head">
        <h1>Notes</h1>
        <button className="btn primary" onClick={() => openForm()}>+ New note</button>
      </header>

      <div className="toolbar">
        <input aria-label="Cari note" placeholder="Cari note dan ADR" value={query} onChange={(e) => setQuery(e.target.value)} className="w-search" />
        <select aria-label="Filter proyek" value={filter} onChange={(e) => setFilter(e.target.value)} className="w-filter">
          <option value="">Semua proyek</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {visible.length === 0 && <p className="muted">{notes.length === 0 ? 'Belum ada note.' : 'Tidak ada note yang cocok.'}</p>}

      <div className="grid3">
        {visible.map((n) => (
          <section className="card" key={n.id}>
            <div className="pills">
              {n.kind === 'adr' && <span className="pill adr">ADR</span>}
              {projectName(n.projectId) && <span className="pill prj">{projectName(n.projectId)}</span>}
            </div>
            <h2>{n.title}</h2>
            {n.kind === 'adr' ? (
              <p className="muted clamp">
                <strong>Keputusan:</strong> {n.adr?.decision || '—'}
              </p>
            ) : (
              <p className="muted clamp">{n.body}</p>
            )}
            <div className="row">
              <span className="muted small">Diubah {formatStamp(n.updatedAt)}</span>
              <span>
                <button className="btn" onClick={() => openForm(n)}>Edit</button>{' '}
                <button className="btn danger" onClick={() => remove(n)}>Hapus</button>
              </span>
            </div>
          </section>
        ))}
      </div>

      {editing && (
        <Modal title={editing.id ? 'Edit note' : 'New note'} onClose={() => setEditing(null)} size="lg">
          <form className="form" onSubmit={submit}>
            <label>Judul
              <input value={form.title} onChange={set('title')} required autoFocus />
            </label>
            <div className="form-row">
              <label>Jenis
                <select value={form.kind} onChange={set('kind')}>
                  <option value="note">Catatan</option>
                  <option value="adr">ADR (keputusan teknis)</option>
                </select>
              </label>
              <label>Proyek (opsional)
                <select value={form.projectId} onChange={set('projectId')}>
                  <option value="">Tanpa proyek</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            </div>
            {form.kind === 'adr' ? (
              <>
                <label>Konteks
                  <textarea rows={3} value={form.context} onChange={set('context')} placeholder="Masalah apa yang harus diselesaikan?" />
                </label>
                <label>Opsi yang dipertimbangkan
                  <textarea rows={3} value={form.options} onChange={set('options')} />
                </label>
                <label>Keputusan
                  <textarea rows={2} value={form.decision} onChange={set('decision')} />
                </label>
                <label>Konsekuensi
                  <textarea rows={3} value={form.consequences} onChange={set('consequences')} />
                </label>
              </>
            ) : (
              <label>Isi
                <textarea rows={8} value={form.body} onChange={set('body')} />
              </label>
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
