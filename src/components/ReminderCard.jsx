import { useState } from 'react';
import { getPrefs, setPrefs } from '../services/prefs';

export default function ReminderCard() {
  const [enabled, setEnabled] = useState(() => !!getPrefs().reminders);
  const [msg, setMsg] = useState('');
  const supported = typeof window !== 'undefined' && 'Notification' in window;

  const toggle = async () => {
    if (enabled) {
      setPrefs({ reminders: false });
      setEnabled(false);
      setMsg('Pengingat dimatikan.');
      return;
    }
    if (!supported) {
      setMsg('Browser ini tidak mendukung notifikasi.');
      return;
    }
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm !== 'granted') {
      setMsg('Izin notifikasi ditolak. Aktifkan lewat pengaturan browser.');
      return;
    }
    setPrefs({ reminders: true });
    setEnabled(true);
    setMsg('Pengingat aktif.');
  };

  return (
    <section className="card backup-card">
      <div>
        <h2>Pengingat due date</h2>
        <p className="muted small">
          {msg || 'Notifikasi browser untuk task yang jatuh tempo hari ini atau terlambat. Hanya berjalan selama aplikasi terbuka.'}
        </p>
      </div>
      <button type="button" className={enabled ? 'btn' : 'btn primary'} onClick={toggle} disabled={!supported}>
        {enabled ? 'Matikan' : 'Aktifkan'}
      </button>
    </section>
  );
}
