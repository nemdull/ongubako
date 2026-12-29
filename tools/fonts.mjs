// 書体を小さく切り分けて、fonts/ と fonts.css に書き出す（追加の部品なし。TTF を読んで WOFF2 を作る）
//   node tools/fonts.mjs <google/fonts の ofl フォルダ> <googlefonts/nam-files の slices/japanese_default.txt>
// 00 は画面の文字ぜんぶ。01〜03 はよく使う漢字、04〜 は残り。曲名などに入力されたときだけ、要る分を読みこむ
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {brotliCompressSync, constants} from 'node:zlib';
import {ROOT} from './apps.mjs';
import {PAGES} from './pages.mjs';

const FACES = [
  ['dela', 'Dela Gothic One', 400, 'delagothicone/DelaGothicOne-Regular.ttf'], ['dot', 'DotGothic16', 400, 'dotgothic16/DotGothic16-Regular.ttf'],
  ['yusei', 'Yusei Magic', 400, 'yuseimagic/YuseiMagic-Regular.ttf'], ['zen500', 'Zen Kaku Gothic New', 500, 'zenkakugothicnew/ZenKakuGothicNew-Medium.ttf'],
  ['zen700', 'Zen Kaku Gothic New', 700, 'zenkakugothicnew/ZenKakuGothicNew-Bold.ttf'], ['zen900', 'Zen Kaku Gothic New', 900, 'zenkakugothicnew/ZenKakuGothicNew-Black.ttf']
];
const COMMON = 3, BLOCKS = 8;
/* WOFF2 で決まっている表の番号 */
const TAGS = 'cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB'.match(/.{4}(?: |$)/g).map((t) => t.slice(0, 4));

function readFont(path) {
  const b = readFileSync(path), t = {};
  for (let i = 0; i < b.readUInt16BE(4); i++) { const o = 12 + i * 16; t[b.toString('latin1', o, o + 4)] = b.subarray(b.readUInt32BE(o + 8), b.readUInt32BE(o + 8) + b.readUInt32BE(o + 12)); }
  const n = t.maxp.readUInt16BE(4), long = t.head.readInt16BE(50) === 1, loca = Array.from({length: n + 1}, (_, i) => (long ? t.loca.readUInt32BE(i * 4) : t.loca.readUInt16BE(i * 2) * 2));
  /* 文字 → 字形の番号（cmap の形式 12 か 4） */
  const map = new Map(), c = t.cmap;
  for (let i = 0; i < c.readUInt16BE(2); i++) {
    const pid = c.readUInt16BE(4 + i * 8), eid = c.readUInt16BE(6 + i * 8), o = c.readUInt32BE(8 + i * 8), fmt = c.readUInt16BE(o);
    if (!((pid === 3 && (eid === 1 || eid === 10)) || pid === 0)) continue;
    if (fmt === 12) for (let g = 0; g < c.readUInt32BE(o + 12); g++) { const p = o + 16 + g * 12, s = c.readUInt32BE(p), e = c.readUInt32BE(p + 4), id = c.readUInt32BE(p + 8); for (let u = s; u <= e; u++) map.set(u, id + u - s); }
    if (fmt === 4) {
      const sc = c.readUInt16BE(o + 6) / 2;
      for (let g = 0; g < sc; g++) {
        const e = c.readUInt16BE(o + 14 + g * 2), s = c.readUInt16BE(o + 16 + sc * 2 + g * 2), d = c.readUInt16BE(o + 16 + sc * 4 + g * 2), ro = o + 16 + sc * 6 + g * 2, r = c.readUInt16BE(ro);
        for (let u = s; u <= e && u !== 0xffff; u++) { const id = r ? c.readUInt16BE(ro + r + (u - s) * 2) : u; const gid = r && !id ? 0 : (id + d) & 0xffff; if (gid && !map.has(u)) map.set(u, gid); }
      }
    }
  }
  return {t, n, loca, map};
}
/* 番号はそのままに、使わない字形の中身だけを空にする。詰め情報（GPOS）の番号がずれない */
function subset(font, chars) {
  const {t, n, loca, map} = font, keep = new Set([0]), pairs = [];
  for (const u of chars) if (map.has(u)) { pairs.push([u, map.get(u)]); keep.add(map.get(u)); }
  for (const g of keep) { /* 部品を組み合わせた字形は、部品も残す */
    const s = loca[g]; if (loca[g + 1] === s || t.glyf.readInt16BE(s) >= 0) continue;
    for (let p = s + 10, f = 0x20; f & 0x20;) { f = t.glyf.readUInt16BE(p); keep.add(t.glyf.readUInt16BE(p + 2)); p += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 0x40 ? 4 : f & 0x80 ? 8 : 0); }
  }
  const parts = [], newLoca = Buffer.alloc((n + 1) * 4), hmtx = Buffer.from(t.hmtx), nh = t.hhea.readUInt16BE(34);
  let at = 0;
  for (let g = 0; g < n; g++) {
    newLoca.writeUInt32BE(at, g * 4);
    if (keep.has(g)) { const d = t.glyf.subarray(loca[g], loca[g + 1]), pad = (4 - d.length % 4) % 4; parts.push(d, Buffer.alloc(pad)); at += d.length + pad; }
    else if (g < nh - 1) hmtx.writeUInt32BE(0, g * 4);
  }
  newLoca.writeUInt32BE(at, n * 4);
  const groups = [];
  for (const [u, g] of pairs.sort((a, b) => a[0] - b[0])) { const l = groups.at(-1); if (l && u === l[1] + 1 && g === l[2] + u - l[0]) l[1] = u; else groups.push([u, u, g]); }
  const cmap = Buffer.alloc(28 + groups.length * 12);
  cmap.writeUInt16BE(1, 2); cmap.writeUInt16BE(3, 4); cmap.writeUInt16BE(10, 6); cmap.writeUInt32BE(12, 8); cmap.writeUInt16BE(12, 12); cmap.writeUInt32BE(16 + groups.length * 12, 16); cmap.writeUInt32BE(groups.length, 24);
  groups.forEach((g, i) => g.forEach((v, k) => cmap.writeUInt32BE(v, 28 + i * 12 + k * 4)));
  const head = Buffer.from(t.head); head.writeInt16BE(1, 50); head.writeUInt32BE(0, 8);
  const post = Buffer.from(t.post.subarray(0, 32)); post.writeUInt32BE(0x00030000, 0);
  const out = {'OS/2': t['OS/2'], cmap, glyf: Buffer.concat(parts), loca: newLoca, head, hhea: t.hhea, hmtx, maxp: t.maxp, name: t.name, post, gasp: t.gasp, GPOS: t.GPOS};
  return {tables: Object.fromEntries(Object.entries(out).filter(([, v]) => v)), chars: pairs.map((p) => p[0])};
}
const sum = (b) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + (((b[i] || 0) << 24) | ((b[i + 1] || 0) << 16) | ((b[i + 2] || 0) << 8) | (b[i + 3] || 0))) >>> 0; return s; };
const b128 = (v) => { const o = [v & 127]; while (v >>>= 7) o.unshift((v & 127) | 128); return Buffer.from(o); };
function woff2(tables) {
  const names = Object.keys(tables).filter((k) => k !== 'loca').sort(); names.splice(names.indexOf('glyf') + 1, 0, 'loca');
  /* 元の形に戻したときの検算の値を、head に入れておく */
  const sorted = Object.keys(tables).sort(), nT = sorted.length, dir = Buffer.alloc(12 + nT * 16), pw = Math.floor(Math.log2(nT));
  dir.writeUInt32BE(0x00010000, 0); dir.writeUInt16BE(nT, 4); dir.writeUInt16BE(16 << pw, 6); dir.writeUInt16BE(pw, 8); dir.writeUInt16BE(nT * 16 - (16 << pw), 10);
  let off = dir.length, total = 0;
  sorted.forEach((k, i) => { const o = 12 + i * 16, c = sum(tables[k]); dir.write(k, o, 'latin1'); dir.writeUInt32BE(c, o + 4); dir.writeUInt32BE(off, o + 8); dir.writeUInt32BE(tables[k].length, o + 12); off += (tables[k].length + 3) & ~3; total = (total + c) >>> 0; });
  tables.head.writeUInt32BE((0xB1B0AFBA - ((total + sum(dir)) >>> 0)) >>> 0, 8);
  const list = Buffer.concat(names.map((k) => { const i = TAGS.indexOf(k); if (i < 0) throw new Error(k); return Buffer.concat([Buffer.from([i | (k === 'glyf' || k === 'loca' ? 0xC0 : 0)]), b128(tables[k].length)]); }));
  const raw = Buffer.concat(names.map((k) => tables[k]));
  const data = brotliCompressSync(raw, {params: {[constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT, [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length}});
  const h = Buffer.alloc(48), len = 48 + list.length + data.length, pad = (4 - len % 4) % 4;
  h.write('wOF2', 0, 'latin1'); h.writeUInt32BE(0x00010000, 4); h.writeUInt32BE(len + pad, 8); h.writeUInt16BE(nT, 12); h.writeUInt32BE(off, 16); h.writeUInt32BE(data.length, 20); h.writeUInt16BE(1, 24);
  return Buffer.concat([h, list, data, Buffer.alloc(pad)]);
}
const [ofl, slices] = process.argv.slice(2); if (!slices) throw new Error('書体のフォルダと、文字の一覧を付けてください');
const ui = new Set([...JSON.stringify(PAGES), ...['index.html', 'app.js', 'app.css', 'tools/build.mjs'].map((f) => readFileSync(ROOT + f, 'utf8')).join('')].map((c) => c.codePointAt(0)).filter((u) => u >= 32));
for (const [a, b] of [[0x20, 0x7E], [0xA0, 0xFF], [0x2010, 0x2027], [0x3000, 0x3015], [0x3041, 0x30FF], [0xFF01, 0xFF5E]]) for (let u = a; u <= b; u++) ui.add(u);
/* gap：間の空きがこの数までなら、ひと続きに書く。ただし画面の文字はまたがない（要らない分まで読みに行くため） */
const range = (cs, gap) => { const r = [], bar = [...ui].sort((a, b) => a - b); for (const u of cs) { const l = r.at(-1); if (l && u <= l[1] + gap && (gap === 1 || !bar.some((x) => x > l[1] && x < u))) l[1] = u; else r.push([u, u]); } return r.map(([a, b]) => 'U+' + a.toString(16).toUpperCase() + (b > a ? '-' + b.toString(16).toUpperCase() : '')).join(','); };
/* 文字の一覧は、うしろのまとまりほど、よく使う漢字 */
const lists = readFileSync(slices, 'utf8').split('subsets {').slice(1).map((s) => [...s.matchAll(/codepoints: (\d+)/g)].map((m) => Number(m[1])).filter((u) => !ui.has(u))).reverse();
const flat = lists.flat(), cut = (list, n) => { const per = Math.ceil(list.length / n); return Array.from({length: n}, (_, i) => list.slice(i * per, (i + 1) * per)); };
const common = flat.slice(0, 2100), other = flat.slice(2100).sort((a, b) => a - b);
mkdirSync(ROOT + 'fonts', {recursive: true});
let css = '/* tools/fonts.mjs が作る。手で直さない。書体は SIL Open Font License 1.1（fonts/OFL-*.txt） */\n', first = 0, all = 0;
for (const [key, family, weight, file] of FACES) {
  const font = readFont(`${ofl}/${file}`);
  /* 残りの分は、範囲をおおざっぱに書いて先に置く。あとに書いた細かい範囲が勝つので、CSS が短くて済む */
  const sets = [[...ui], ...cut(common, COMMON), ...cut(other.filter((u) => font.map.has(u)), BLOCKS)];
  sets.map((set, i) => [set, i]).reverse().forEach(([set, i]) => {
    const s = subset(font, set); if (!s.chars.length) return;
    const data = woff2(s.tables), name = `${key}-${String(i).padStart(2, '0')}.woff2`;
    writeFileSync(`${ROOT}fonts/${name}`, data); all += data.length; if (!i) first += data.length;
    css += `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(fonts/${name}) format("woff2");unicode-range:${range(s.chars, i > COMMON ? 200 : 1)}}\n`;
  });
  copyFileSync(`${ofl}/${file.split('/')[0]}/OFL.txt`, `${ROOT}fonts/OFL-${file.split('/')[0]}.txt`);
}
writeFileSync(ROOT + 'fonts.css', css);
console.log(`はじめに読む分 ${Math.round(first / 1024)}KB／全部 ${Math.round(all / 1024)}KB／画面の文字 ${ui.size}`);
