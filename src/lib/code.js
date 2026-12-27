// Helper untuk backup kode: bahasa dari ekstensi, ukuran, deteksi file biner, dan tag.
export const MAX_CODE_BYTES = 300 * 1024;
export const MAX_VERSIONS = 30;

const EXT = {
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'jsx', ts: 'typescript', tsx: 'tsx',
  py: 'python', php: 'php', java: 'java', kt: 'kotlin', go: 'go', rs: 'rust', rb: 'ruby',
  c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp', hpp: 'cpp', cs: 'csharp', swift: 'swift',
  css: 'css', scss: 'scss', html: 'html', vue: 'vue', svelte: 'svelte',
  sql: 'sql', json: 'json', yml: 'yaml', yaml: 'yaml', xml: 'xml', toml: 'toml',
  md: 'markdown', sh: 'bash', bash: 'bash', ps1: 'powershell', dockerfile: 'docker', txt: 'text',
};

export const languageFromName = (name = '') => {
  const base = baseName(name).toLowerCase();
  if (base === 'dockerfile') return 'docker';
  const ext = base.includes('.') ? base.split('.').pop() : '';
  return EXT[ext] || 'text';
};

export const LANGUAGES = [...new Set(Object.values(EXT))].sort();

export const baseName = (name = '') => name.split(/[\\/]/).pop() || 'file.txt';
export const byteLength = (s) => new TextEncoder().encode(s).length;
export const countLines = (s) => (s ? s.split('\n').length : 0);
export const looksBinary = (s) => s.includes('\u0000');

export function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function parseTags(s = '') {
  return [...new Set(s.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 12);
}

// Versi terbaru selalu di indeks 0.
export const currentVersion = (item) => item.versions[0];

// Statistik dan pratinjau yang disimpan di index (isi kode sendiri ada di folder).
export const PREVIEW_LINES = 5;
export const codeStats = (code) => {
  const lines = code.split('\n');
  return {
    lines: countLines(code),
    bytes: byteLength(code),
    preview: lines.slice(0, PREVIEW_LINES).join('\n').slice(0, 400),
  };
};
export const versionStats = (code) => ({ lines: countLines(code), bytes: byteLength(code) });
