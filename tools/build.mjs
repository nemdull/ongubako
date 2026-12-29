// 道具ごとのページ（<id>/index.html）と sitemap.xml・sw.js を、index.html と app.js の一覧から作る
//   node tools/build.mjs    index.html・app.js の説明書・tools/pages.mjs を直したら、必ず動かす
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {APPS, BOARD, CAT, ROOT, byId, esc, ink} from './apps.mjs';
import {PAGES} from './pages.mjs';

export const SITE = 'https://nemdull.github.io/ongubako/';
const swap = (s, from, to) => {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(`置きかえる所が ${n} か所あります: ${from.slice(0, 60)}`);
  return s.replace(from, () => to);
};
const swapRe = (s, re, to) => { if (!re.test(s)) throw new Error(`見つかりません: ${re}`); return s.replace(re, () => to); };
const order = (ci) => [...APPS.filter((a) => a.front && a.cat === ci).map((a) => a.id), ...BOARD[ci]];

/* ボードのページ。コードが動かないときのための一覧だけを入れる */
const LIST = /<!-- 一覧 -->[\s\S]*?<!-- \/一覧 -->/;
export function renderHome(html) {
  const list = CAT.map((c, ci) => `<h2 class="tape cat">${esc(c)}</h2><ul class="list">${order(ci).map((id) => `<li><a href="${id}/">${esc(byId[id].name)}</a></li>`).join('')}</ul>`).join('');
  return swapRe(html, LIST, `<!-- 一覧 --><noscript>${list}</noscript><!-- /一覧 -->`);
}
/* 道具のページ。ボードのページと同じ中身に、題・説明・絵・説明の紙を付ける */
export function renderPage(home, a) {
  const p = PAGES[a.id], title = `${p.title}｜音具箱`, url = `${SITE}${a.id}/`, img = `${SITE}og/${a.id}.png`;
  const near = order(a.cat).filter((id) => id !== a.id);
  const at = order(a.cat).indexOf(a.id), links = Array.from({length: Math.min(6, near.length)}, (_, n) => byId[near[(at + n) % near.length]]);
  let h = home;
  const meta = (key, val) => { h = swapRe(h, new RegExp(`(?<=<meta (?:property|name)="${key}" content=")[^"]*(?=">)`), esc(val)); };
  h = swapRe(h, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  h = swapRe(h, /(?<=<link rel="canonical" href=")[^"]*(?=">)/, url);
  meta('description', p.desc); meta('og:url', url); meta('og:title', title); meta('og:description', p.desc); meta('og:image', img);
  meta('og:image:alt', `${a.name}のペダルの絵`);
  h = swapRe(h, LIST, '');
  h = h.replace(/(<(?:link|script)[^>]* (?:href|src)=")(?!https?:|\/)/g, '$1../');
  h = swap(h, '<h1 class="badge">音具箱<small>β</small></h1>', '<p class="badge">音具箱<small>β</small></p>');
  h = swap(h, '<div class="stage" id="stage" hidden>', '<div class="stage" id="stage">');
  h = swap(h, '<div class="pedal" id="pedal">', `<div class="pedal" id="pedal" style="--c:${a.c};--i:${ink(a.c)}">`);
  h = swap(h, '<!-- 紙 -->', `<article class="leaf" id="leaf" data-id="${a.id}">
      <h1>${p.title.split('｜').map((x, i) => (i ? `<small>${esc(x)}</small>` : esc(x))).join('')}</h1>
      <p>${esc(p.lead)}</p>
      <h2>使い方</h2>
      <ol>${a.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <h2>いっしょに使う道具</h2>
      <ul>${links.map((x) => `<li><a href="../${x.id}/" data-go="${x.id}">${esc(x.name)}</a></li>`).join('')}</ul>
      <p><a href="../" data-go="home">ボードを見る（全 ${APPS.length} 台）</a></p>
      <p class="small">登録なし・無料・広告なし。入れた内容は、この端末の中にだけ残ります。</p>
    </article>`);
  return h;
}
export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...APPS.map((a) => a.id + '/')].map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`;
/* 電波なしで開くための sw.js。しまうファイルの中身から版の番号を作るので、どれかが変わると端末の側も入れ替わる */
const hash = (list) => { const h = createHash('sha256'); list.forEach((b) => h.update(b)); return h.digest('hex').slice(0, 12); };
export const CORE = ['app.css', 'app.js', 'fonts.css', 'manifest.webmanifest', 'icon-180.png', ...['dela', 'dot', 'yusei', 'zen500', 'zen700', 'zen900'].map((k) => `fonts/${k}-00.woff2`)];
function worker(pages) {
  const body = readFileSync(ROOT + 'tools/sw.template.js', 'utf8'), core = CORE.map((f) => readFileSync(ROOT + f));
  const list = [...Object.keys(pages).filter((f) => f.endsWith('.html')).map((f) => f.replace('index.html', '')), ...CORE];
  return body.replace('__VERSION__', hash([body, ...Object.values(pages), ...core])).replace('__FONTS__', hash([readFileSync(ROOT + 'fonts.css')])).replace('__FILES__', () => JSON.stringify(list));
}
/* 書き出すファイルの全部。tests/check.mjs が、いまのファイルと同じかを見る */
export function files() {
  const home = renderHome(readFileSync(ROOT + 'index.html', 'utf8'));
  const pages = {'index.html': home, ...Object.fromEntries(APPS.map((a) => [`${a.id}/index.html`, renderPage(home, a)]))};
  return {...pages, 'sitemap.xml': sitemap(), 'sw.js': worker(pages)};
}
if (process.argv[1] && process.argv[1].endsWith('build.mjs')) {
  const all = files();
  for (const [f, body] of Object.entries(all)) { if (f.includes('/')) mkdirSync(ROOT + f.split('/')[0], {recursive: true}); writeFileSync(ROOT + f, body); }
  console.log(`${Object.keys(all).length} 個のファイルを書き出しました`);
}
