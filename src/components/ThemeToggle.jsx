import { useState, useEffect } from 'react';
import { Sun, Moon } from 'react-feather';
import { getTheme, setTheme, effectiveTheme } from '../services/theme';

export default function ThemeToggle() {
  const [current, setCurrent] = useState(() => effectiveTheme(getTheme()));

  // Ikut perubahan tema sistem bila pengguna belum memilih manual.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => { if (getTheme() === 'system') setCurrent(effectiveTheme('system')); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggle = () => {
    const next = current === 'dark' ? 'light' : 'dark';
    setTheme(next);
    setCurrent(next);
  };
  const isDark = current === 'dark';

  return (
    <button
      type="button"
      className="icon-round theme-toggle"
      onClick={toggle}
      aria-label={isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
      title={isDark ? 'Tema terang' : 'Tema gelap'}
    >
      {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
