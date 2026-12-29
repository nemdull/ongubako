// 道具の一覧（APPS・BOARD・CAT）を、アプリ本体のコードから読み出す。同じ一覧を 2 か所に書かないため
import {readFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
export const ROOT = fileURLToPath(new URL('../', import.meta.url));
const src = readFileSync(ROOT + (existsSync(ROOT + 'app.js') ? 'app.js' : 'index.html'), 'utf8');
const pick = (name) => {
  const m = src.match(new RegExp(`^const ${name} = (\\[[\\s\\S]*?\\]);$`, 'm'));
  if (!m) throw new Error(`${name} が見つかりません`);
  return new Function(`return ${m[1]}`)();
};
export const APPS = pick('APPS'), BOARD = pick('BOARD'), CAT = pick('CAT');
export const byId = Object.fromEntries(APPS.map((a) => [a.id, a]));
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
export const isDark = (hex) => lum(hex) < 0.27;
export const ink = (hex) => (lum(hex) > 0.55 ? '#171717' : '#FFF6E0');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
