import { createContext, useContext, useEffect, useState } from 'react';
import {
  fsSupported, pickFolder, savedFolder, forgetFolder, ensurePermission,
  readIndex, writeIndex, writeAt, readAt, removeAt, removeDirAt, sanitizePath, historyPath,
} from '../services/codeFolder';
import { read, removeKey, notify } from '../services/storage';
import { newId } from '../lib/id';
import { codeStats, versionStats, MAX_VERSIONS } from '../lib/code';

const CodeContext = createContext(null);
const nowIso = () => new Date().toISOString();

// Mengelola backup kode di folder pilihan pengguna. Isi kode tidak disimpan di localStorage.
export function CodeProvider({ children }) {
  const supported = fsSupported();
  const [dir, setDir] = useState(null);       // folder aktif (sudah diizinkan)
  const [pending, setPending] = useState(null); // folder tersimpan, menunggu izin ulang
  const [map, setMap] = useState({});

  const save = async (root, next) => {
    await writeIndex(root, next);
    setMap(next);
  };

  // Memindahkan kode lama dari localStorage (versi sebelumnya) ke folder, lalu menghapusnya dari localStorage.
  const migrateLegacy = async (root, items) => {
    const legacy = read('codeBackups', null);
    if (!Array.isArray(legacy) || !legacy.length) return items;
    const next = { ...items };
    for (const raw of legacy) {
      if (!raw?.id || !Array.isArray(raw.versions) || !raw.versions.length) continue;
      const path = sanitizePath(raw.name || 'kode.txt');
      const versions = [];
      for (const v of raw.versions) {
        await writeAt(root, historyPath(raw.id, v.id), v.code);
        versions.push({ id: v.id, savedAt: v.savedAt, note: v.note || '', ...versionStats(v.code) });
      }
      await writeAt(root, path, raw.versions[0].code);
      next[raw.id] = {
        id: raw.id, name: raw.name, path, language: raw.language, projectId: raw.projectId || '',
        tags: raw.tags || [], createdAt: raw.createdAt, updatedAt: raw.updatedAt,
        ...codeStats(raw.versions[0].code), versions,
      };
    }
    removeKey('codeBackups');
    notify(`${legacy.length} kode lama dipindahkan ke folder backup.`, 'success');
    return next;
  };

  const load = async (root) => {
    let items = await readIndex(root);
    items = await migrateLegacy(root, items);
    await writeIndex(root, items);
    setDir(root);
    setPending(null);
    setMap(items);
  };

  // Saat aplikasi dibuka: buka folder tersimpan bila izinnya masih berlaku, jika tidak minta izin ulang.
  useEffect(() => {
    if (!supported) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const h = await savedFolder();
        if (!h || cancelled) return;
        if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') await load(h);
        else setPending(h);
      } catch {
        notify('Folder backup kode tidak bisa dibuka.');
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported]);

  const connect = async () => {
    try {
      const h = await pickFolder();
      if (!(await ensurePermission(h))) return notify('Izin folder ditolak.');
      await load(h);
    } catch (err) {
      if (err.name !== 'AbortError') notify('Gagal memilih folder backup.');
    }
  };

  const grant = async () => {
    try {
      if (pending && (await ensurePermission(pending))) await load(pending);
      else notify('Izin folder ditolak.');
    } catch {
      notify('Gagal membuka folder backup.');
    }
  };

  const disconnect = async () => {
    await forgetFolder();
    setDir(null);
    setPending(null);
    setMap({});
  };

  const readCode = async (id, versionId) => {
    const item = map[id];
    if (!item || !dir) return '';
    return readAt(dir, versionId ? historyPath(id, versionId) : item.path);
  };

  const createItem = async ({ name, language, projectId, tags, code }) => {
    if (!dir) throw new Error('Folder backup belum dipilih.');
    const id = newId();
    const v = { id: newId(), savedAt: nowIso(), note: 'Versi awal' };
    const path = sanitizePath(name);
    await writeAt(dir, path, code);
    await writeAt(dir, historyPath(id, v.id), code);
    const ts = nowIso();
    await save(dir, {
      ...map,
      [id]: {
        id, name, path, language, projectId, tags, createdAt: ts, updatedAt: ts,
        ...codeStats(code), versions: [{ ...v, ...versionStats(code) }],
      },
    });
    return id;
  };

  // Mengubah metadata dan/atau isi kode. Perubahan isi membuat versi baru.
  const updateItem = async (id, { code, note, ...meta }) => {
    const cur = map[id];
    if (!cur) return;
    const ts = nowIso();
    let next = { ...cur, ...meta, updatedAt: ts };
    const oldCode = await readCode(id);
    const changed = code !== undefined && code !== oldCode;
    let content = changed ? code : oldCode;

    if (changed) {
      const v = { id: newId(), savedAt: ts, note: note || 'Perubahan' };
      await writeAt(dir, historyPath(id, v.id), code);
      const versions = [{ ...v, ...versionStats(code) }, ...cur.versions];
      for (const dropped of versions.slice(MAX_VERSIONS)) await removeAt(dir, historyPath(id, dropped.id));
      next = { ...next, versions: versions.slice(0, MAX_VERSIONS), ...codeStats(code) };
    }

    const newPath = sanitizePath(next.name);
    if (newPath !== cur.path) await removeAt(dir, cur.path);
    if (newPath !== cur.path || changed) await writeAt(dir, newPath, content);
    next.path = newPath;

    await save(dir, { ...map, [id]: next });
  };

  const restoreVersion = async (id, versionId, savedAt) => {
    const code = await readCode(id, versionId);
    await updateItem(id, { code, note: `Dipulihkan dari ${new Date(savedAt).toLocaleString('id-ID')}` });
  };

  const removeItem = async (id) => {
    const cur = map[id];
    if (!cur) return;
    await removeAt(dir, cur.path);
    await removeDirAt(dir, `.riwayat/${id}`);
    const next = { ...map };
    delete next[id];
    await save(dir, next);
  };

  const status = !supported ? 'unsupported' : dir ? 'ready' : pending ? 'locked' : 'nofolder';
  const items = Object.values(map).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const value = {
    supported, status, items, folderName: dir?.name || pending?.name || '',
    connect, grant, disconnect, readCode, createItem, updateItem, restoreVersion, removeItem,
  };
  return <CodeContext.Provider value={value}>{children}</CodeContext.Provider>;
}

export const useCode = () => useContext(CodeContext);
