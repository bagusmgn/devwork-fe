import { useRef } from 'react';
import { useData } from '../store/DataContext';
import { buildBackup, parseBackup } from '../lib/backup';
import { toDateStr } from '../lib/date';
import { notify } from '../services/storage';

export default function BackupCard() {
  const { projects, tasks, timeEntries, notes, releases, templates, replaceAll } = useData();
  const fileRef = useRef(null);

  const exportJson = () => {
    const blob = new Blob(
      [buildBackup({ projects, tasks, timeEntries, notes, releases, templates })],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devwork-backup-${toDateStr(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`Cadangan diunduh (${tasks.length} task, ${notes.length} note).`, 'success');
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { data, skipped } = parseBackup(await file.text());
      const ok = window.confirm(
        'Impor akan MENGGANTI semua data yang ada dengan isi file ini:\n' +
          `${data.projects.length} proyek, ${data.tasks.length} task, ${data.timeEntries.length} catatan waktu, ` +
          `${data.notes.length} note, ${data.releases.length} rilis/insiden, ${data.templates.length} template.\n\nLanjutkan?`
      );
      if (!ok) return;
      if (replaceAll(data)) {
        notify(`Impor berhasil${skipped ? `, ${skipped} data tidak valid dilewati` : ''}.`, 'success');
      } else {
        notify('Impor dibatalkan karena penyimpanan gagal. Data lama dipulihkan.');
      }
    } catch (err) {
      notify(err.message || 'Impor gagal.');
    }
  };

  return (
    <section className="card backup-card">
      <div>
        <h2>Cadangan data</h2>
        <p className="muted small">Data tersimpan di browser ini. Unduh cadangan secara berkala agar tidak hilang saat cache dibersihkan.</p>
      </div>
      <div className="backup-actions">
        <button type="button" className="btn" onClick={exportJson}>Ekspor JSON</button>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>Impor JSON</button>
        <input ref={fileRef} type="file" accept="application/json,.json" aria-label="Pilih file cadangan" onChange={onFile} hidden />
      </div>
    </section>
  );
}
