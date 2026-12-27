import { Link } from 'react-router-dom';
import { useData } from '../store/DataContext';
import { todayStr, formatMinutes, formatLongDate, formatShort } from '../lib/date';
import { normPriority, prioClass } from '../lib/task';
import { dailyHours, weeklyDone, statusBreakdown, releasesByMonth, weekCompare, pctChange } from '../lib/stats';
import { BarChart, LineChart, StackedBars, HBars } from '../components/Charts';
import BackupCard from '../components/BackupCard';
import WeeklySummary from '../components/WeeklySummary';
import ReminderCard from '../components/ReminderCard';

const MAX_FOCUS = 5;
const MAX_PROJECTS = 5;

function Delta({ value, suffix = '%', invert = false }) {
  if (value === 0) return <span className="delta flat">Sama seperti minggu lalu</span>;
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={`delta ${good ? 'up' : 'down'}`}>
      {value > 0 ? '▲' : '▼'} {Math.abs(value)}{suffix} vs minggu lalu
    </span>
  );
}

function DueLabel({ date, today }) {
  if (!date) return <span className="muted small nowrap">Tanpa due date</span>;
  if (date < today) return <span className="small nowrap late">Terlambat · {formatShort(date)}</span>;
  if (date === today) return <span className="small nowrap soon">Hari ini</span>;
  return <span className="muted small nowrap">Due {formatShort(date)}</span>;
}

export default function Dashboard() {
  const { tasks, projects, timeEntries, releases } = useData();
  const today = todayStr();
  const cmp = weekCompare(tasks, timeEntries, today);

  const focus = tasks
    .filter((t) => t.status === 'in_progress')
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
    .slice(0, MAX_FOCUS);
  const blocked = tasks.filter((t) => t.status === 'blocked');

  const withTasks = projects
    .map((p) => {
      const mine = tasks.filter((t) => t.projectId === p.id);
      const done = mine.filter((t) => t.status === 'done').length;
      return { id: p.id, name: p.name, total: mine.length, done, open: mine.length - done };
    })
    .filter((p) => p.total > 0)
    .sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
  const shown = withTasks.slice(0, MAX_PROJECTS);
  const hiddenCount = projects.length - shown.length;
  const projectName = (id) => projects.find((p) => p.id === id)?.name ?? 'Tanpa proyek';

  const stats = [
    { label: 'Task terbuka', value: cmp.open, sub: `${blocked.length} terblokir`, tone: 'accent' },
    {
      label: 'Selesai minggu ini', value: cmp.doneThis,
      sub: <Delta value={pctChange(cmp.doneThis, cmp.donePrev)} />, tone: 'ok',
    },
    {
      label: 'Waktu minggu ini', value: formatMinutes(cmp.minutesThis),
      sub: <Delta value={pctChange(cmp.minutesThis, cmp.minutesPrev)} />, tone: 'accent',
    },
    {
      label: 'Terlambat', value: cmp.overdue,
      sub: <span className="muted small">{cmp.dueWeek} jatuh tempo dalam 7 hari</span>, tone: cmp.overdue ? 'bad' : 'ok',
    },
  ];

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <div className="muted">{formatLongDate()}</div>
        </div>
        <Link className="btn primary" to="/tasks">Lihat semua task</Link>
      </header>

      <div className="stats">
        {stats.map((s) => (
          <section className={`card stat-card tone-${s.tone}`} key={s.label}>
            <div className="muted">{s.label}</div>
            <div className="stat">{s.value}</div>
            <div className="stat-sub">{s.sub}</div>
          </section>
        ))}
      </div>

      <div className="dash-grid">
        <section className="card dash-main">
          <div className="card-head">
            <div>
              <h2>Jam tercatat</h2>
              <div className="muted small">7 hari terakhir</div>
            </div>
            <Link className="link" to="/timelog">Time log</Link>
          </div>
          <BarChart data={dailyHours(timeEntries, today)} height={170} />
        </section>

        <section className="card dash-side">
          <div className="card-head">
            <div>
              <h2>Progress proyek</h2>
              <div className="muted small">task selesai per proyek</div>
            </div>
            <Link className="link" to="/projects">Semua</Link>
          </div>
          {projects.length === 0 && <p className="muted empty">Belum ada proyek.</p>}
          {projects.length > 0 && shown.length === 0 && <p className="muted empty">Belum ada task di proyek mana pun.</p>}
          {shown.map((p) => {
            const pct = Math.round((p.done / p.total) * 100);
            return (
              <div className="prog" key={p.id}>
                <div className="row">
                  <strong className="ellipsis">{p.name}</strong>
                  <span className="muted small nowrap">{pct}%</span>
                </div>
                <div className={pct === 100 ? 'bar done' : 'bar'}><div style={{ width: `${pct}%` }} /></div>
                <div className="muted small">{p.done} dari {p.total} task selesai</div>
              </div>
            );
          })}
          {hiddenCount > 0 && shown.length > 0 && <Link className="link small" to="/projects">+{hiddenCount} proyek lain</Link>}
        </section>
      </div>

      <div className="dash-grid">
        <section className="card dash-main">
          <div className="card-head">
            <div>
              <h2>Task selesai per minggu</h2>
              <div className="muted small">8 minggu terakhir, berdasarkan tanggal ubah terakhir</div>
            </div>
          </div>
          <LineChart data={weeklyDone(tasks, today)} height={150} />
        </section>

        <section className="card dash-side">
          <div className="card-head">
            <div>
              <h2>Status task</h2>
              <div className="muted small">{tasks.length} task</div>
            </div>
          </div>
          {tasks.length ? <HBars data={statusBreakdown(tasks)} /> : <p className="muted empty">Belum ada task.</p>}
        </section>
      </div>

      <div className="dash-grid">
        <section className="card dash-main">
          <div className="card-head">
            <div>
              <h2>Rilis & insiden</h2>
              <div className="muted small">6 bulan terakhir</div>
            </div>
            <Link className="link" to="/releases">Buka</Link>
          </div>
          <StackedBars data={releasesByMonth(releases, today)} height={150} />
          <div className="legend">
            <span><i className="dot" style={{ background: '#0071E3' }} /> Deploy</span>
            <span><i className="dot" style={{ background: '#FF3B30' }} /> Insiden</span>
          </div>
        </section>

        <section className="card dash-side">
          <div className="card-head">
            <h2>Fokus hari ini</h2>
            <Link className="link" to="/tasks">Semua</Link>
          </div>
          {focus.length === 0 && <p className="muted empty">Tidak ada task yang sedang dikerjakan.</p>}
          {focus.map((t) => (
            <div className="focus-row" key={t.id}>
              <div className="grow">
                <Link to={`/tasks?task=${t.id}`} className="t-title link">{t.title}</Link>
                <div className="pills">
                  <span className="pill prj">{projectName(t.projectId)}</span>
                  <span className={`pill ${prioClass(t.priority)}`}>{normPriority(t.priority)}</span>
                </div>
              </div>
              <DueLabel date={t.dueDate} today={today} />
            </div>
          ))}
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Terblokir</h2>
          <Link className="link" to="/tasks">Kelola</Link>
        </div>
        {blocked.length === 0 && <p className="muted empty">Tidak ada task yang terblokir.</p>}
        {blocked.map((t) => (
          <div className="focus-row" key={t.id}>
            <div className="grow">
              <Link to={`/tasks?task=${t.id}`} className="t-title link">{t.title}</Link>
              <div className="muted small">{t.blockedReason || 'Alasan belum diisi'}{t.waitingOn ? ` · menunggu ${t.waitingOn}` : ''}</div>
            </div>
            <DueLabel date={t.dueDate} today={today} />
          </div>
        ))}
      </section>

      <WeeklySummary />
      <ReminderCard />
      <BackupCard />
    </>
  );
}
