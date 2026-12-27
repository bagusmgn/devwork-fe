import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../store/DataContext';
import { useCode } from '../store/CodeContext';
import { search } from '../lib/search';

export default function SearchBox({ variant }) {
  const data = useData();
  const code = useCode();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const results = useMemo(() => search({ ...data, codeBackups: code.items }, q), [data, code.items, q]);

  const go = (r) => {
    navigate(r.to);
    setQ('');
    setOpen(false);
  };

  return (
    <div className={`search search-${variant}`} role="search">
      <input
        aria-label="Cari task, proyek, note, ADR, rilis"
        placeholder="Cari…"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { setQ(''); setOpen(false); e.currentTarget.blur(); }
          if (e.key === 'Enter' && results[0]) go(results[0]);
        }}
      />
      {open && q.trim() && (
        <ul className="search-pop">
          {results.length === 0 && <li className="muted small">Tidak ada hasil</li>}
          {results.map((r) => (
            <li key={r.key}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(r)}>
                <span className="t-title">{r.title}</span>
                <small className="muted">{r.kind} · {r.sub}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
