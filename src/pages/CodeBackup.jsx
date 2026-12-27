import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../store/DataContext';
import { useCode } from '../store/CodeContext';
import Modal from '../components/Modal';
import { formatStamp } from '../lib/date';
import { notify } from '../services/storage';
import {
  MAX_CODE_BYTES, LANGUAGES, languageFromName, baseName, byteLength, countLines,
  formatBytes, looksBinary, parseTags,
} from '../lib/code';
import { Copy, Download, Upload, FolderPlus } from 'react-feather';

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

// Unduhan satu file ke folder Unduhan browser (dipakai saat browser tidak bisa menulis ke folder).
function downloadText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = baseName(filename);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function validate({ name, code }) {
  if (!name.trim()) return 'Nama file wajib diisi.';
  if (!code.trim()) return 'Kode tidak boleh kosong.';
  if (byteLength(code) > MAX_CODE_BYTES) return `Kode terlalu besar (maks ${formatBytes(MAX_CODE_BYTES)}).`;
  return '';
}

function CodeBlock({ code }) {
  const lines = code.split('\n');
  return (
    <div className="code" role="region" aria-label="Isi kode">
      <pre>
        {lines.map((line, i) => (
          <div className="code-line" key={i}>
            <span className="gutter" aria-hidden="true">{i + 1}</span>
            <span className="code-text">{line || ' '}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}

function FolderBar() {
  const { status, folderName, connect, grant, disconnect } = useCode();
  const messages = {
    unsupported: 'Browser ini tidak bisa menulis langsung ke folder. Pakai Chrome atau Edge di desktop. Di sini kamu tetap bisa mengunduh kode satu per satu.',
    nofolder: 'Belum ada folder backup. Pilih satu folder di komputermu, misalnya Documents/DevWork-Code.',
    locked: `Folder "${folderName}" perlu diizinkan lagi setelah aplikasi dibuka ulang.`,
    ready: `Kode disimpan langsung di folder "${folderName}". File bisa dibuka dengan editor apa pun.`,
  };
  return (
    <section className="card folder-bar">
      <div className="grow">
        <h2>Folder backup</h2>
        <p className="muted small">{messages[status]}</p>
      </div>
      {status === 'nofolder' && <button className="btn primary" onClick={connect}><FolderPlus size={14} aria-hidden="true" /> Pilih folder</button>}
      {status === 'locked' && <button className="btn primary" onClick={grant}>Buka folder</button>}
      {status === 'ready' && (
        <span className="row-actions">
          <button className="btn" onClick={connect}>Ganti folder</button>
          <button className="btn danger" onClick={() => { if (window.confirm('Lepas folder ini? File di komputer tidak dihapus.')) disconnect(); }}>Lepas</button>
        </span>
      )}
    </section>
  );
}

export default function CodeBackup() {
  const { projects } = useData();
  const code = useCode();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [projFilter, setProjFilter] = useState('');
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(null);

  const projectName = (id) => projects.find((p) => p.id === id)?.name;
  const visible = code.items
    .filter((c) => !projFilter || c.projectId === projFilter)
    .filter((c) => {
      const k = q.trim().toLowerCase();
      if (!k) return true;
      return [c.name, c.language, ...(c.tags || []), c.preview].join('\n').toLowerCase().includes(k);
    });
  const opened = code.items.find((c) => c.id === openId);
  const ready = code.status === 'ready';

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Backup kode</h1>
          <div className="muted small">Simpan satu fungsi atau satu file lengkap langsung ke folder di komputer.</div>
        </div>
        <button className="btn primary" onClick={() => setCreating(true)}>+ Simpan kode</button>
      </header>

      <FolderBar />

      <div className="toolbar">
        <input aria-label="Cari kode" placeholder="Cari nama, tag, atau pratinjau" value={q} onChange={(e) => setQ(e.target.value)} className="w-search" />
        <select aria-label="Filter proyek" value={projFilter} onChange={(e) => setProjFilter(e.target.value)} className="w-filter">
          <option value="">Semua proyek</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {visible.length === 0 && (
        <p className="muted">{code.items.length === 0 ? (ready ? 'Belum ada kode yang disimpan.' : 'Pilih folder backup untuk mulai menyimpan kode.') : 'Tidak ada yang cocok.'}</p>
      )}

      <div className="grid3">
        {visible.map((c) => (
          <section className="card code-card" key={c.id} onClick={() => setOpenId(c.id)} role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') setOpenId(c.id); }}>
            <div className="pills">
              <span className="pill">{c.language}</span>
              {projectName(c.projectId) && <span className="pill prj">{projectName(c.projectId)}</span>}
            </div>
            <h2 className="ellipsis">{c.name}</h2>
            <pre className="code-preview">{c.preview}</pre>
            <div className="muted small">
              {c.lines} baris · {formatBytes(c.bytes)} · {c.versions.length} versi · {formatStamp(c.updatedAt)}
            </div>
            {c.tags?.length > 0 && <div className="pills tag-row">{c.tags.map((t) => <span className="pill" key={t}>#{t}</span>)}</div>}
          </section>
        ))}
      </div>

      {creating && (
        <NewCodeModal
          projects={projects}
          onClose={() => setCreating(false)}
          onSaved={() => setCreating(false)}
        />
      )}

      {opened && (
        <Modal title={opened.name} onClose={() => setOpenId(null)} size="xl">
          <CodeDetail
            key={opened.id}
            item={opened}
            projects={projects}
            onDeleted={() => setOpenId(null)}
            onClose={() => setOpenId(null)}
          />
        </Modal>
      )}
    </>
  );
}

function NewCodeModal({ projects, onClose, onSaved }) {
  const { status, createItem } = useCode();
  const [form, setForm] = useState({ name: '', language: 'text', projectId: '', tags: '', code: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const canWriteFolder = status === 'ready';
  const canDownload = status === 'unsupported';

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_CODE_BYTES) return setErr(`File terlalu besar (maks ${formatBytes(MAX_CODE_BYTES)}).`);
    const text = await file.text();
    if (looksBinary(text)) return setErr('File ini tampaknya biner, bukan file teks.');
    setErr('');
    setForm((f) => ({ ...f, name: f.name || baseName(file.name), language: languageFromName(file.name), code: text }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate(form);
    if (problem) return setErr(problem);
    if (canDownload) {
      downloadText(form.name, form.code);
      return onClose();
    }
    setBusy(true);
    try {
      await createItem({
        name: form.name.trim(), language: form.language, projectId: form.projectId,
        tags: parseTags(form.tags), code: form.code,
      });
      notify('Kode tersimpan di folder backup.', 'success');
      onSaved();
    } catch (ex) {
      setErr('Gagal menulis ke folder. Coba pilih ulang folder backup.');
      console.error(ex);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Simpan kode baru" onClose={onClose} size="xl">
      <form className="form" onSubmit={submit}>
        <div className="form-row">
          <label>Nama file / fungsi
            <input value={form.name} onChange={set('name')} required autoFocus placeholder="utils/date.js" />
          </label>
          <label>Bahasa
            <select value={form.language} onChange={set('language')}>
              {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <label>Proyek
            <select value={form.projectId} onChange={set('projectId')}>
              <option value="">Tanpa proyek</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        </div>
        <label>Tag (pisahkan dengan koma)
          <input value={form.tags} onChange={set('tags')} placeholder="helper, tanggal, sql" />
        </label>
        <div className="upload-row">
          <label className="btn upload-btn">
            <Upload size={14} aria-hidden="true" /> Pilih file
            <input type="file" onChange={onFile} hidden />
          </label>
          <span className="muted small">atau tempel kode di bawah</span>
        </div>
        <label>Kode
          <textarea className="mono" rows={12} value={form.code} onChange={set('code')} spellCheck={false} placeholder="Tempel fungsi atau isi file di sini" />
        </label>
        <div className="muted small">{countLines(form.code)} baris · {formatBytes(byteLength(form.code))}</div>
        {!canWriteFolder && !canDownload && <p className="muted small">Pilih folder backup dulu untuk menyimpan.</p>}
        {canDownload && <p className="muted small">Browser ini hanya bisa mengunduh file ini ke komputer.</p>}
        {err && <p className="late small">{err}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button className="btn primary" disabled={busy || (!canWriteFolder && !canDownload)}>
            {canDownload ? 'Unduh file' : busy ? 'Menyimpan…' : 'Simpan ke folder'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function CodeDetail({ item, projects, onDeleted }) {
  const { readCode, updateItem, restoreVersion, removeItem } = useCode();
  const [cur, setCur] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  // Muat isi kode terbaru dari folder setiap kali riwayat berubah.
  useEffect(() => {
    let alive = true;
    readCode(item.id).then((text) => { if (alive) setCur(text); }).catch(() => {
      if (alive) setCur('');
      notify('Tidak bisa membaca file dari folder. Pastikan file masih ada.');
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, item.updatedAt]);

  const project = projects.find((p) => p.id === item.projectId);

  const startEdit = () => {
    setDraft({ name: item.name, language: item.language, projectId: item.projectId || '', tags: (item.tags || []).join(', '), code: cur ?? '', note: '' });
    setErr('');
    setEditing(true);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    const problem = validate(draft);
    if (problem) return setErr(problem);
    setBusy(true);
    try {
      await updateItem(item.id, {
        name: draft.name.trim(), language: draft.language, projectId: draft.projectId,
        tags: parseTags(draft.tags), code: draft.code, note: draft.note.trim(),
      });
      setEditing(false);
    } catch (ex) {
      setErr('Gagal menulis ke folder.');
      console.error(ex);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (cur == null) return;
    await copyText(cur);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (editing && draft) {
    return (
      <form className="form" onSubmit={saveEdit}>
        <div className="form-row">
          <label>Nama
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
          </label>
          <label>Bahasa
            <select value={draft.language} onChange={(e) => setDraft({ ...draft, language: e.target.value })}>
              {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <label>Proyek
            <select value={draft.projectId} onChange={(e) => setDraft({ ...draft, projectId: e.target.value })}>
              <option value="">Tanpa proyek</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        </div>
        <label>Tag
          <input value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} />
        </label>
        <label>Kode
          <textarea className="mono" rows={14} value={draft.code} spellCheck={false} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
        </label>
        <label>Catatan versi (opsional, jika kode berubah)
          <input value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="Mis. tambah validasi null" />
        </label>
        {err && <p className="late small">{err}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={() => setEditing(false)}>Batal</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </form>
    );
  }

  return (
    <div className="detail">
      <div className="pills">
        <span className="pill">{item.language}</span>
        {project && <span className="pill prj">{project.name}</span>}
        {(item.tags || []).map((t) => <span className="pill" key={t}>#{t}</span>)}
      </div>
      <div className="muted small">
        {item.lines} baris · {formatBytes(item.bytes)} · lokasi: {item.path} · diubah {formatStamp(item.updatedAt)}
      </div>

      {cur == null ? <p className="muted">Memuat dari folder…</p> : <CodeBlock code={cur} />}

      <div className="actions wrap">
        <button className="btn" onClick={copy} disabled={cur == null}><Copy size={14} aria-hidden="true" /> {copied ? 'Tersalin' : 'Salin'}</button>
        <button className="btn" onClick={() => cur != null && downloadText(item.name, cur)} disabled={cur == null}><Download size={14} aria-hidden="true" /> Unduh</button>
        <button className="btn" onClick={startEdit} disabled={cur == null}>Edit</button>
        <button className="btn danger" onClick={async () => {
          if (!window.confirm(`Hapus "${item.name}" beserta riwayat versinya dari folder?`)) return;
          try { await removeItem(item.id); onDeleted(); } catch { notify('Gagal menghapus dari folder.'); }
        }}>Hapus</button>
      </div>

      <div>
        <div className="detail-label">Riwayat versi ({item.versions.length})</div>
        <ul className="plain-list">
          {item.versions.map((v, i) => (
            <li className="list-row" key={v.id}>
              <div className="grow">
                <div className="t-title small">{i === 0 ? 'Saat ini' : v.note || 'Versi'} · {formatStamp(v.savedAt)}</div>
                <div className="muted small">{v.lines} baris · {formatBytes(v.bytes)}</div>
              </div>
              <span className="row-actions">
                <button className="btn" aria-label="Unduh versi ini" onClick={async () => {
                  try { downloadText(item.name, await readCode(item.id, v.id)); } catch { notify('Versi tidak ditemukan di folder.'); }
                }}><Download size={14} aria-hidden="true" /></button>
                {i > 0 && <button className="btn" onClick={async () => {
                  try { await restoreVersion(item.id, v.id, v.savedAt); } catch { notify('Gagal memulihkan versi.'); }
                }}>Pulihkan</button>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
