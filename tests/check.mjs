// ファイルの中身だけを見るテスト（ブラウザなし・追加の部品なし）:  node tests/check.mjs
import {existsSync, readFileSync} from 'node:fs';
import vm from 'node:vm';
import {APPS, BOARD, CAT, ROOT, byId} from '../tools/apps.mjs';
import {SITE, files} from '../tools/build.mjs';
import {PAGES} from '../tools/pages.mjs';
let ng = 0;
const ok = (name, cond) => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}`); };
const read = (p) => readFileSync(ROOT + p, 'utf8');
const pngSize = (p) => { const b = readFileSync(ROOT + p); return b.toString('latin1', 1, 4) === 'PNG' ? `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` : ''; };
const html = read('index.html');

ok('道具の番号に重なりがない', new Set(APPS.map((a) => a.id)).size === APPS.length && new Set(APPS.map((a) => a.model)).size === APPS.length);
ok('全部の道具がボードに並ぶ', APPS.every((a) => a.front || BOARD[a.cat].includes(a.id)) && BOARD.flat().every((id) => byId[id]) && BOARD.length === CAT.length);
const js = read('app.js');
try { new vm.Script(js); ok('コードが読める', true); } catch (e) { ok('コードが読める: ' + e.message, false); }
ok('全部の道具に画面と説明書がある', APPS.every((a) => js.includes(`VIEWS.${a.id} = `) && a.how.length > 1));

const meta = (h, k) => (h.match(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)"`)) || [])[1] || '';
ok('共有用の題・説明・絵がある', ['og:title', 'og:description', 'og:image', 'og:url'].every((k) => meta(html, k)) && meta(html, 'twitter:card') === 'summary_large_image');
ok('共有用の絵が 1200x630', meta(html, 'og:image') === SITE + 'og.png' && pngSize('og.png') === '1200x630');
const hosts = new Set([...html.matchAll(/(?:src|href)="(https?:\/\/[^/"]+)/g)].map((m) => m[1]));
const ALLOWED = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'https://nemdull.github.io'];
ok('知らない通信先がない', [...hosts].every((h) => ALLOWED.includes(h)));
const csp = (html.match(/Content-Security-Policy" content="([^"]*)"/) || [])[1] || '';
ok('CSP：はじめは全部禁止、送信もなし', csp.startsWith("default-src 'none'") && /connect-src 'none'/.test(csp) && /form-action 'none'/.test(csp) && /script-src 'self';/.test(csp) && !/\*|unsafe-eval/.test(csp));

const all = files();
ok('道具ごとのページが最新（ちがうときは node tools/build.mjs）', Object.entries(all).every(([f, body]) => existsSync(ROOT + f) && read(f) === body));
const heads = APPS.map((a) => all[`${a.id}/index.html`]);
ok('ページごとに、題と説明がちがう', new Set(heads.map((h) => meta(h, 'og:title'))).size === APPS.length && new Set(heads.map((h) => meta(h, 'description'))).size === APPS.length);
ok('題は 45 字、説明は 110 字まで', APPS.every((a) => [...PAGES[a.id].title].length <= 41 && [...PAGES[a.id].desc].length <= 110));
ok('ページごとに 1200x630 の絵がある', APPS.every((a, i) => meta(heads[i], 'og:image') === `${SITE}og/${a.id}.png` && pngSize(`og/${a.id}.png`) === '1200x630'));
console.log(ng ? `NG ${ng} 件` : '全部 OK');
process.exit(ng ? 1 : 0);
