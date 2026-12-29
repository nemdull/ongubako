// 共有したときに出る絵（1200×630）を SVG で書き出す。画面と同じ「エフェクターボード」の見立て
//   node tools/og.mjs <出力先フォルダ> → python3 tools/svg2png.py <そのフォルダ> .
import {mkdirSync, writeFileSync} from 'node:fs';
import {APPS, BOARD, byId, esc, ink, isDark} from './apps.mjs';

const CREAM = '#FFF6E0', INK = '#171717';
const F_NAME = 'Dela Gothic One', F_DOT = 'DotGothic16', F_TAPE = 'Yusei Magic', F_UI = 'Zen Kaku Gothic New';
const text = (x, y, s, size, font, fill, extra = '') => `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
/* 文字の幅のおおよそ（全角 1・半角 .58）。はみ出す名前だけ小さくする */
const wide = (s) => [...s].reduce((a, c) => a + (c.charCodeAt(0) < 0x2000 ? 0.62 : 1), 0);

/* 小さいペダル（60×80 の座標）。画面の .mini と同じ寸法 */
function pedal(a, x, y, k, on) {
  const m = a.mini || {}, i = ink(a.c), dk = isDark(a.c), knob = dk ? '#C9CDD3' : '#141414', line = dk ? '#141414' : CREAM;
  let win;
  if (m.paper) win = `<g transform="rotate(-3 30 28)"><rect x="11.5" y="15" width="40" height="31" fill="#000" opacity=".35"/><rect x="10" y="13" width="40" height="31" rx="1" fill="#F7F4EA"/>${[18, 24, 30, 36, 42].map((v) => `<rect x="10" y="${v}" width="40" height="1" fill="#9E9A8E"/>`).join('')}</g>`;
  else if (m.frets) win = `<rect x="8" y="14" width="44" height="21" rx="2" fill="#2A1F18"/>${[17, 26, 35, 44].map((v) => `<rect x="${v}" y="14" width="1" height="21" fill="#B9BCC2"/>`).join('')}${[17, 21, 25, 29, 33].map((v) => `<rect x="8" y="${v}" width="44" height="1" fill="#DCDCDC"/>`).join('')}<circle cx="30.5" cy="25.5" r="3" fill="#FF3B30"/>`;
  else if (m.meter) win = '<path d="M9 35 V24 A11 11 0 0 1 20 13 H40 A11 11 0 0 1 51 24 V35 Z" fill="#FDFDF8" stroke="#222" stroke-width="1.5"/><path d="M15 27 A17 17 0 0 1 45 27" fill="none" stroke="#222" stroke-width="1" stroke-dasharray="1 2.6"/><line x1="30" y1="34.4" x2="35.5" y2="18.5" stroke="#FF3B30" stroke-width="1.8"/>';
  else if (m.stage) win = '<rect x="9" y="14" width="42" height="24" rx="2" fill="#F4F0E4" stroke="#222" stroke-width="1.5"/><circle cx="30" cy="20.7" r="2.7" fill="#171717"/><circle cx="18" cy="31" r="2.7" fill="#171717"/><circle cx="42" cy="31" r="2.7" fill="#171717"/>';
  else { const s = Math.min(10, 40 / Math.max(1, wide(a.mark))); win = `<rect x="7" y="13" width="46" height="19" rx="3.6" fill="#000" opacity=".55"/><rect x="8" y="14" width="44" height="17" rx="3" fill="${m.lcd ? '#C9D94A' : '#070707'}"/>${text(30, 22.5 + s * 0.36, a.mark, s.toFixed(2), F_DOT, m.lcd ? '#222D10' : '#FF3B30', 'text-anchor="middle"')}`; }
  const kn = (cx, cy, r, ang) => `<circle cx="${cx + 1}" cy="${cy + 1.5}" r="${r}" fill="#000" opacity=".4"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${knob}"/><line x1="${cx}" y1="${cy - r + 1}" x2="${cx}" y2="${cy - r * 0.15}" stroke="${line}" stroke-width="${r > 7 ? 2 : 1.6}" stroke-linecap="round" transform="rotate(${ang} ${cx} ${cy})"/>`;
  const A = [-40, 55, 10, 55, -40, 10];
  const knobs = !m.k ? '' : m.k === 1 ? kn(30, 46, 9, -40) : m.k === 6 ? [0, 1, 2, 3, 4, 5].map((n) => kn(16 + (n % 3) * 14, 39.5 + (n > 2 ? 12 : 0), 4.5, A[n])).join('') : Array.from({length: m.k}, (_, n) => kn(30 + (n - (m.k - 1) / 2) * 17, 43, 6, A[n])).join('');
  const r = m.big ? 14 : 8, cy = m.big ? 56 : m.k === 1 || m.k === 6 ? 65.5 : 64;
  const lamp = on ? `<circle cx="30" cy="8" r="9" fill="url(#glow)"/><circle cx="30" cy="8" r="4.5" fill="#D6D9DE"/><circle cx="30" cy="8" r="3" fill="#FF3B30"/>` : '<circle cx="30" cy="8" r="4.5" fill="#D6D9DE"/><circle cx="30" cy="8" r="3" fill="#4A120E"/>';
  return `<g transform="translate(${x} ${y}) scale(${k})" color="${i}">
<rect x="5" y="6" width="60" height="80" rx="9" fill="#000" opacity=".6"/>
<rect x="-4" y="20" width="5" height="11" rx="2" fill="#8B9099"/><rect x="59" y="20" width="5" height="11" rx="2" fill="#8B9099"/>
<rect width="60" height="80" rx="9" fill="${a.c}"/><path d="M0 71 A9 9 0 0 0 9 80 H51 A9 9 0 0 0 60 71 V67 A9 9 0 0 1 51 76 H9 A9 9 0 0 1 0 67 Z" fill="#000" opacity=".25"/><path d="M0 9 A9 9 0 0 1 9 0 H51 A9 9 0 0 1 60 9 V10.2 A9 9 0 0 0 51 1.2 H9 A9 9 0 0 0 0 10.2 Z" fill="#fff" opacity=".5"/>
${lamp}${win}${knobs}
<circle cx="31.5" cy="${cy + 2}" r="${r + 2.5}" fill="#000" opacity=".35"/><circle cx="30" cy="${cy}" r="${r + 2.5}" fill="#8B9099"/><circle cx="30" cy="${cy}" r="${r}" fill="#ECEEF1"/></g>`;
}
const tape = (x, y, w, h, rot, fill = '#EDE6CF') => {
  const n = 6, L = [], R = [];
  for (let i = 0; i <= n; i++) { const v = y + h * i / n; L.push(`${x + (i % 2 ? h * 0.1 : 0)},${v.toFixed(1)}`); R.unshift(`${x + w - (i % 2 ? h * 0.1 : 0)},${v.toFixed(1)}`); }
  return {open: `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><polygon points="${[...L, ...R].join(' ')}" fill="${fill}"/>`, close: '</g>'};
};
const badge = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="4" y="5" width="106" height="38" rx="6" fill="#000"/><rect width="106" height="38" rx="6" fill="${INK}" stroke="${CREAM}" stroke-width="2.5"/>${text(53, 27, '音具箱', 22, F_NAME, CREAM, 'text-anchor="middle" letter-spacing="1.4"')}</g>`;
const frame = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs>
<pattern id="v" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#1D1D1D"/><circle cx="2" cy="2" r="1.3" fill="#fff" opacity=".055"/><circle cx="7" cy="6" r="1.4" fill="#000" opacity=".4"/></pattern>
<radialGradient id="glow"><stop offset=".3" stop-color="#FF3B30" stop-opacity=".9"/><stop offset="1" stop-color="#FF3B30" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="630" fill="url(#v)"/>${body}</svg>`;
const rail = (y, h) => `<rect x="-10" y="${y + 6}" width="1220" height="${h}" fill="#000"/><rect x="-10" y="${y}" width="1220" height="${h}" fill="#292929"/><rect x="-10" y="${y}" width="1220" height="4" fill="#fff" opacity=".07"/><rect x="-10" y="${y + h - 8}" width="1220" height="8" fill="#000" opacity=".55"/>`;
const cable = (x1, x2, y, up) => { const r = Math.min(16, (x2 - x1) / 2), d = `M${x1} ${y} V${y - up + r} Q${x1} ${y - up} ${x1 + r} ${y - up} H${x2 - r} Q${x2} ${y - up} ${x2} ${y - up + r} V${y}`; return `<path d="${d}" fill="none" stroke="#000" stroke-width="8" opacity=".45" transform="translate(4 5)"/><path d="${d}" fill="none" stroke="#8C8C8C" stroke-width="7"/>`; };

/* ボード全体の絵：34 台のうち、名前で分かる 12 台を 2 段に。右側に題 */
function boardArt() {
  const rows = [['tuner', 'timetable', 'setlist', 'norma', 'circle', 'nomiss', 'delay'], ['metronome', 'tempo', 'stageplot', 'capo', 'rhythm', 'drone', 'flyer']];
  const k = 2.02, step = 166;
  let out = '';
  rows.forEach((row, r) => {
    const y = 34 + r * 392 - (r ? 10 : 0), x0 = 42;
    out += rail(y - 18, 212);
    row.forEach((_, i) => { if (i) out += cable(x0 + (i - 1) * step + 62 * k, x0 + i * step - 2 * k, y + 50, 34); });
    row.forEach((id, i) => { out += pedal(byId[id], x0 + i * step, y, k, id === 'metronome'); });
  });
  const t = tape(610, 322, 520, 58, -1.2);
  return frame(`${out}<rect y="231" width="1200" height="163" fill="#1D1D1D"/><rect y="231" width="1200" height="163" fill="url(#v)"/>${badge(60, 254, 2.9)}${text(412, 296, 'ミュージシャンの道具箱', 47, F_NAME, CREAM)}<g transform="translate(-198 0)">${t.open}${text(870, 361, `ペダル 1 台が、道具 1 つ。全 ${APPS.length} 台`, 28, F_TAPE, '#1C1C22', 'text-anchor="middle"')}${t.close}</g>`);
}
/* 道具ごとの絵：左にそのペダルを大きく、右に名前と、何ができるか */
export function pedalArt(a, lead) {
  const k = 6.1, x = 74, y = 62, all = BOARD.flat().filter((id) => id !== a.id), near = all.indexOf(all[(APPS.indexOf(a) * 5) % all.length]);
  const size = Math.min(86, 640 / wide(a.name)), lines = lead, tw = Math.max(...lines.map(wide)) * 32 + 76;
  const t = tape(498, 318, tw, 26 + lines.length * 46, -1);
  const small = [0, 1, 2, 3].map((n) => byId[all[(near + n) % all.length]]);
  return frame(`${rail(486, 160)}${small.map((s, n) => pedal(s, 640 + n * 142, 520, 1.55)).join('')}<rect x="478" y="176" width="800" height="70" fill="url(#v)"/>
${pedal(a, x, y, k, true)}${badge(500, 60, 1.35)}${text(666, 97, a.model, 25, F_NAME, '#A7A39A', 'letter-spacing="3"')}${text(496, 258, a.name, size.toFixed(1), F_NAME, CREAM)}
${t.open}${lines.map((l, n) => text(536, 366 + n * 46, l, 32, F_TAPE, '#1C1C22')).join('')}${t.close}`);
}
/* ホーム画面に置いたときの絵（正方形・角は端末が丸める） */
function iconArt(px, pad) {
  const k = (100 - pad * 2) / 86, a = byId.metronome;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 100 100"><defs><radialGradient id="glow"><stop offset=".3" stop-color="#FF3B30" stop-opacity=".9"/><stop offset="1" stop-color="#FF3B30" stop-opacity="0"/></radialGradient></defs><rect width="100" height="100" fill="#1D1D1D"/><rect y="60" width="100" height="26" fill="#292929"/>${pedal({...a, mark: '音具', mini: {k: 3}}, 50 - 31 * k, pad, k, true)}</svg>`;
}

if (process.argv[1] && process.argv[1].endsWith('og.mjs')) {
  const out = process.argv[2]; if (!out) throw new Error('出力先のフォルダを付けてください');
  mkdirSync(out, {recursive: true});
  writeFileSync(`${out}/og.svg`, boardArt());
  for (const [name, px, pad] of [['icon-180', 180, 9], ['icon-192', 192, 9], ['icon-512', 512, 9], ['icon-mask', 512, 19]]) writeFileSync(`${out}/${name}.svg`, iconArt(px, pad));
  let PAGES = null;
  try { ({PAGES} = await import('./pages.mjs')); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
  if (PAGES) { mkdirSync(`${out}/og`, {recursive: true}); for (const a of APPS) writeFileSync(`${out}/og/${a.id}.svg`, pedalArt(a, PAGES[a.id].tape)); }
}
