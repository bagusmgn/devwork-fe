// Satu-satunya file yang menyentuh localStorage. Naikkan VERSION jika bentuk data berubah (lalu buat migrasi).
const VERSION = 'v1';
const PREFIX = `devwork:${VERSION}:`;

// Notifikasi ke UI. Sebelum UI siap (mis. saat data pertama dimuat), pesan diantrikan dulu.
let listener = null;
const queue = [];

export function notify(message, type = 'error') {
  const n = { type, message };
  if (listener) listener(n);
  else queue.push(n);
}

export function attachNotifier(fn) {
  listener = fn;
  queue.splice(0).forEach(fn);
  return () => {
    if (listener === fn) listener = null;
  };
}

export function read(key, fallback) {
  let raw;
  try {
    raw = localStorage.getItem(PREFIX + key);
  } catch {
    notify('Penyimpanan browser tidak bisa diakses. Data tidak dapat dimuat.');
    return fallback;
  }
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    // Data rusak: simpan salinannya dulu supaya tidak hilang, lalu mulai dari kosong.
    try {
      localStorage.setItem(`${PREFIX}${key}:rusak:${Date.now()}`, raw);
    } catch {
      /* tidak ada ruang untuk cadangan, tetap lanjut */
    }
    notify(`Data "${key}" rusak dan sudah disalin ke cadangan terpisah.`);
    return fallback;
  }
}

export function removeKey(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* abaikan */
  }
}

// Mengembalikan true jika benar-benar tersimpan, false jika gagal.
export function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error('Gagal menyimpan ke localStorage:', err);
    notify('Gagal menyimpan: penyimpanan browser penuh. Unduh cadangan lalu hapus data yang tidak perlu.');
    return false;
  }
}
