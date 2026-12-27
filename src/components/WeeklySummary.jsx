import { useMemo, useState } from 'react';
import { useData } from '../store/DataContext';
import { buildWeekly } from '../lib/weekly';
import { formatMinutes } from '../lib/date';

export default function WeeklySummary() {
  const data = useData();
  const [copied, setCopied] = useState(false);
  const { text, stats } = useMemo(() => buildWeekly(data), [data]);

  const copy = async () => {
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
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="card">
      <div className="card-head">
        <h2>Ringkasan minggu ini</h2>
        <button type="button" className="btn" onClick={copy}>{copied ? 'Tersalin' : 'Salin'}</button>
      </div>
      <div className="chips">
        <span className="chip">Selesai {stats.done}</span>
        <span className="chip">Berjalan {stats.inProgress}</span>
        <span className="chip">Terblokir {stats.blocked}</span>
        <span className="chip">Rilis/insiden {stats.releases}</span>
        <span className="chip">{formatMinutes(stats.minutes)}</span>
      </div>
      <pre className="summary">{text}</pre>
    </section>
  );
}
