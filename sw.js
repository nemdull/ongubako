/* tools/build.mjs が作る。手で直さない（元は tools/sw.template.js）
   画面・コード・書体を端末にしまって、電波がなくても開けるようにする。よそへの通信はしない */
const V = '3173e64d0b27', PAGES = 'ongubako-' + V, FONTS = 'ongubako-font-1b6c91a0909b';
const FILES = ["","metronome/","tempo/","setlist/","capo/","nomiss/","drone/","chordchange/","fretboard/","notenames/","norma/","stagetimer/","delay/","tuner/","loop/","rhythm/","interval/","fretquiz/","timetable/","stageplot/","flyer/","guestlist/","prompter/","split/","circle/","keyfinder/","dice/","transposing/","range/","freq/","testtone/","lufs/","power/","tension/","cab/","app.css","app.js","fonts.css","manifest.webmanifest","icon-180.png","fonts/dela-00.woff2","fonts/dot-00.woff2","fonts/yusei-00.woff2","fonts/zen500-00.woff2","fonts/zen700-00.woff2","fonts/zen900-00.woff2"];
const ROOT = new URL('./', self.location).href;

self.addEventListener('install', (e) => {
  /* 全部そろったときだけ入れ替える。途中で電波が切れたら、次に開いたときにやり直す */
  e.waitUntil(caches.open(PAGES).then((c) => c.addAll(FILES.map((f) => new Request(ROOT + f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ongubako-') && k !== PAGES && k !== FONTS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = e.request.url.split(/[?#]/)[0];
  if (e.request.method !== 'GET' || !url.startsWith(ROOT)) return;
  let f = url.slice(ROOT.length).replace(/(^|\/)index\.html$/, '$1');
  if (e.request.mode === 'navigate' && FILES.includes(f + '/')) f += '/';
  if (FILES.includes(f)) e.respondWith(caches.open(PAGES).then((c) => c.match(ROOT + f)).then((r) => r || fetch(e.request)));
  else if (/^fonts\/[\w-]+\.woff2$/.test(f)) {
    /* 曲名などに使われた漢字の分は、使ったときにしまう */
    e.respondWith(caches.open(FONTS).then((c) => c.match(url).then((r) => r || fetch(e.request).then((n) => { if (n.ok) c.put(url, n.clone()); return n; }))));
  }
});
