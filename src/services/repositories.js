// UI tidak pernah memanggil localStorage langsung, hanya repository ini.
// Saat backend siap, ganti isi createRepository dengan panggilan REST (list/create/update/remove).
import { read, write } from './storage';
import { newId } from '../lib/id';

export const ENTITY_KEYS = ['projects', 'tasks', 'timeEntries', 'notes', 'releases', 'templates'];

const now = () => new Date().toISOString();

export function createRepository(entity) {
  const all = () => {
    const v = read(entity, []);
    return Array.isArray(v) ? v : [];
  };
  // Semua method mengembalikan null / false jika penulisan gagal, supaya UI tidak menampilkan data palsu.
  const save = (items) => write(entity, items);

  return {
    list: all,
    create(data) {
      const item = { ...data, id: newId(), createdAt: now(), updatedAt: now() };
      return save([...all(), item]) ? item : null;
    },
    update(id, patch) {
      let updated = null;
      const items = all().map((i) => {
        if (i.id !== id) return i;
        updated = { ...i, ...patch, updatedAt: now() };
        return updated;
      });
      return save(items) ? updated : null;
    },
    remove(id) {
      return save(all().filter((i) => i.id !== id));
    },
    removeBy(field, value) {
      return save(all().filter((i) => i[field] !== value));
    },
  };
}

export const projectRepo = createRepository('projects');
export const taskRepo = createRepository('tasks');
export const timeRepo = createRepository('timeEntries');
export const noteRepo = createRepository('notes');
export const releaseRepo = createRepository('releases');
export const templateRepo = createRepository('templates');

// Ganti seluruh data (dipakai saat impor). Jika salah satu gagal, data lama dikembalikan.
export function replaceAll(data) {
  const snapshot = Object.fromEntries(ENTITY_KEYS.map((k) => [k, read(k, [])]));
  const ok = ENTITY_KEYS.every((k) => write(k, data[k] ?? []));
  if (!ok) ENTITY_KEYS.forEach((k) => write(k, snapshot[k]));
  return ok;
}
