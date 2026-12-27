// Penulisan kode langsung ke folder di komputer pengguna memakai File System Access API (Chrome / Edge desktop).
//
// Struktur folder yang dipilih pengguna:
//   <path kode>                  file kode terbaru, bisa dibuka langsung di editor
//   .riwayat/<id>/<versi>.txt    salinan setiap versi
//   devwork-index.json           metadata (nama, bahasa, proyek, tag, daftar versi)
import { idbGet, idbSet, idbDel } from './idb';

const KEY = 'code-folder';
const INDEX = 'devwork-index.json';
const HISTORY = '.riwayat';

export const fsSupported = () => typeof window !== 'undefined' && 'showDirectoryPicker' in window;

export async function pickFolder() {
  const handle = await window.showDirectoryPicker({ mode: 'readwrite', id: 'devwork-code' });
  await idbSet(KEY, handle);
  return handle;
}

export const savedFolder = () => idbGet(KEY);
export const forgetFolder = () => idbDel(KEY);

export async function ensurePermission(handle) {
  const opts = { mode: 'readwrite' };
  if ((await handle.queryPermission(opts)) === 'granted') return true;
  return (await handle.requestPermission(opts)) === 'granted';
}

// Nama file dari judul kode: karakter terlarang dibuang, '/' menjadi subfolder.
export function sanitizePath(name) {
  const parts = name
    .split('/')
    .map((seg) => seg.replace(/[<>:"|?*\\\u0000-\u001f]/g, '_').trim())
    .filter((seg) => seg && seg !== '.' && seg !== '..');
  if (parts[0] === HISTORY) parts[0] = '_' + HISTORY;
  return parts.join('/') || 'kode.txt';
}

export const historyPath = (id, versionId) => `${HISTORY}/${id}/${versionId}.txt`;

async function dirAt(root, segments, create) {
  let d = root;
  for (const s of segments) d = await d.getDirectoryHandle(s, { create });
  return d;
}

export async function writeAt(root, relPath, text) {
  const parts = relPath.split('/').filter(Boolean);
  const file = parts.pop();
  const dir = await dirAt(root, parts, true);
  const fh = await dir.getFileHandle(file, { create: true });
  const w = await fh.createWritable();
  await w.write(text);
  await w.close();
}

export async function readAt(root, relPath) {
  const parts = relPath.split('/').filter(Boolean);
  const file = parts.pop();
  const dir = await dirAt(root, parts, false);
  const fh = await dir.getFileHandle(file);
  return (await fh.getFile()).text();
}

export async function removeAt(root, relPath) {
  const parts = relPath.split('/').filter(Boolean);
  const file = parts.pop();
  try {
    const dir = await dirAt(root, parts, false);
    await dir.removeEntry(file);
  } catch {
    /* sudah tidak ada */
  }
}

export async function removeDirAt(root, relPath) {
  const parts = relPath.split('/').filter(Boolean);
  const name = parts.pop();
  try {
    const dir = await dirAt(root, parts, false);
    await dir.removeEntry(name, { recursive: true });
  } catch {
    /* sudah tidak ada */
  }
}

export async function readIndex(root) {
  try {
    const fh = await root.getFileHandle(INDEX);
    const json = JSON.parse(await (await fh.getFile()).text());
    return json.items && typeof json.items === 'object' ? json.items : {};
  } catch (err) {
    if (err.name === 'NotFoundError') return {};
    throw err;
  }
}

export async function writeIndex(root, items) {
  await writeAt(root, INDEX, JSON.stringify({ version: 1, items }, null, 2));
}
