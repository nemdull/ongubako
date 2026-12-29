// ファイルの中身だけを見るテスト（ブラウザなし・追加の部品なし）:  node tests/check.mjs
import {existsSync, readFileSync} from 'node:fs';
import vm from 'node:vm';
import {APPS, BOARD, CAT, ROOT, byId} from '../tools/apps.mjs';
import {CORE, SITE, files} from '../tools/build.mjs';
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
const hosts = [html, read('app.css'), read('fonts.css'), read('sw.js')].flatMap((s) => [...s.matchAll(/(?:src|href)="(https?:\/\/[^/"]+)|url\(["']?(https?:[^)]+)|(fetch|import)\(["'`]https?:/g)].map((m) => m[1] || m[0]));
ok('よその通信先がない', hosts.every((h) => h === 'https://nemdull.github.io') && !/https?:/.test((html.match(/Security-Policy" content="([^"]*)/) || [])[1]));
const csp = (html.match(/Content-Security-Policy" content="([^"]*)"/) || [])[1] || '';
ok('CSP：はじめは全部禁止、送信もなし', csp.startsWith("default-src 'none'") && /connect-src 'none'/.test(csp) && /form-action 'none'/.test(csp) && /script-src 'self';/.test(csp) && !/\*|unsafe-eval/.test(csp));

const all = files();
ok('道具ごとのページが最新（ちがうときは node tools/build.mjs）', Object.entries(all).every(([f, body]) => existsSync(ROOT + f) && read(f) === body));
const heads = APPS.map((a) => all[`${a.id}/index.html`]);
ok('ページごとに、題と説明がちがう', new Set(heads.map((h) => meta(h, 'og:title'))).size === APPS.length && new Set(heads.map((h) => meta(h, 'description'))).size === APPS.length);
ok('題は 45 字、説明は 110 字まで', APPS.every((a) => [...PAGES[a.id].title].length <= 41 && [...PAGES[a.id].desc].length <= 110));
ok('ページごとに 1200x630 の絵がある', APPS.every((a, i) => meta(heads[i], 'og:image') === `${SITE}og/${a.id}.png` && pngSize(`og/${a.id}.png`) === '1200x630'));
const fcss = read('fonts.css'), face = (k) => fcss.split('\n').filter((l) => l.includes(`fonts/${k}-`));
ok('書体のファイルが全部ある', [...fcss.matchAll(/url\(([^)]+)\)/g)].every((m) => existsSync(ROOT + m[1])));
/* 画面の文字が「はじめに読む分」から漏れていないか。漏れると、電波がないときにその字だけ別の書体になる */
const inRange = (line, u) => line.match(/unicode-range:([^}]*)/)[1].split(',').some((r) => { const [a, b] = r.slice(2).split('-').map((x) => parseInt(x, 16)); return u >= a && u <= (b || a); });
const late = [...new Set([...js, ...html, ...heads.join('')])].filter((c) => /[\u3400-\u9fff]/.test(c) && !inRange(face('zen500').at(-1), c.codePointAt(0)));
ok(`画面の漢字が全部、はじめに読む書体に入っている（ちがうときは node tools/fonts.mjs）${late.join('')}`, !late.length);
const man = JSON.parse(read('manifest.webmanifest'));
ok('ホーム画面用の絵がある', man.icons.every((i) => pngSize(i.src) === i.sizes) && pngSize('icon-180.png') === '180x180');
const kept = JSON.parse(read('sw.js').match(/const FILES = (\[.*?\]);/)[1]);
ok('電波なし用に、全部のページと部品をしまう', kept.length === APPS.length + 1 + CORE.length && CORE.every((f) => kept.includes(f) && existsSync(ROOT + f)) && APPS.every((a) => kept.includes(a.id + '/')));
console.log(ng ? `NG ${ng} 件` : '全部 OK');
process.exit(ng ? 1 : 0);
