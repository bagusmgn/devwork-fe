import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { Home, CheckSquare, Folder, FileText, Clock, Package, Bell, Archive } from 'react-feather';
import Toast from './Toast';
import SearchBox from './SearchBox';
import ThemeToggle from './ThemeToggle';
import logo from '../assets/devwork-logo.svg';
import { useData } from '../store/DataContext';
import { getPrefs, setPrefs } from '../services/prefs';
import { dueReminders } from '../lib/reminders';
import { todayStr } from '../lib/date';

const groups = [
  {
    title: 'Utama',
    items: [
      { to: '/', label: 'Dashboard', icon: Home, end: true },
      { to: '/tasks', label: 'Tasks', icon: CheckSquare },
      { to: '/projects', label: 'Projects', icon: Folder },
    ],
  },
  {
    title: 'Catatan',
    items: [
      { to: '/notes', label: 'Notes & ADR', icon: FileText },
      { to: '/releases', label: 'Rilis & insiden', icon: Package },
      { to: '/code-backup', label: 'Backup kode', icon: Archive },
    ],
  },
  {
    title: 'Waktu',
    items: [{ to: '/timelog', label: 'Time log', icon: Clock }],
  },
];
const flat = groups.flatMap((g) => g.items);

// Pengingat browser. Hanya berjalan selama aplikasi terbuka (tanpa server, tidak ada notifikasi saat tab ditutup).
function useReminders(tasks) {
  useEffect(() => {
    const tick = () => {
      const prefs = getPrefs();
      if (!prefs.reminders || !('Notification' in window) || Notification.permission !== 'granted') return;
      const today = todayStr();
      const due = dueReminders(tasks, today, prefs);
      if (!due.length) return;
      due.forEach((t) => {
        new Notification(t.dueDate < today ? 'Task terlambat' : 'Task jatuh tempo hari ini', { body: t.title, tag: t.id });
      });
      const notified = { ...prefs.notified };
      due.forEach((t) => { notified[t.id] = today; });
      setPrefs({ notified });
    };
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, [tasks]);
}

export default function Layout() {
  const { tasks } = useData();
  const { pathname } = useLocation();
  useReminders(tasks);

  const current = flat.find((l) => (l.end ? pathname === l.to : pathname.startsWith(l.to)));
  const overdue = tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate < todayStr()).length;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img src={logo} alt="DevWork" className="brand-logo" />
        </div>
        {groups.map((g) => (
          <div className="nav-group" key={g.title}>
            <div className="nav-title">{g.title}</div>
            {g.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
                <span className="nav-icon"><Icon size={16} aria-hidden="true" /></span>
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        ))}
        <div className="foot">Data tersimpan di browser ini</div>
      </aside>

      <div className="content">
        <header className="app-head">
          <div className="crumbs">
            <span className="muted">DevWork</span>
            <span className="muted"> / </span>
            <strong>{current?.label ?? 'DevWork'}</strong>
          </div>
          <div className="head-right">
            <SearchBox variant="top" />
            <ThemeToggle />
            <Link to="/tasks" className="icon-round" title={overdue ? `${overdue} task terlambat` : 'Tidak ada task terlambat'} aria-label="Task terlambat">
              <Bell size={18} aria-hidden="true" />
              {overdue > 0 && <span className="badge">{overdue}</span>}
            </Link>
          </div>
        </header>
        <main className="main">
          <Outlet />
        </main>
      </div>

      <Toast />
    </div>
  );
}
