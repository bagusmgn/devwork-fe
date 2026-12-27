import { useEffect, useState } from 'react';
import { attachNotifier } from '../services/storage';

export default function Toast() {
  const [note, setNote] = useState(null);

  useEffect(() => {
    let timer;
    const show = (n) => {
      setNote({ ...n, id: Date.now() + Math.random() });
      clearTimeout(timer);
      timer = setTimeout(() => setNote(null), 4500);
    };
    const detach = attachNotifier(show);
    return () => {
      detach();
      clearTimeout(timer);
    };
  }, []);

  if (!note) return null;
  return (
    <div key={note.id} className={`toast ${note.type}`} role={note.type === 'error' ? 'alert' : 'status'}>
      <span>{note.message}</span>
      <button type="button" className="toast-x" aria-label="Tutup pesan" onClick={() => setNote(null)}>
        ×
      </button>
    </div>
  );
}
