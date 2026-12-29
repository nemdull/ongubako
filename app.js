(() => {
'use strict';
/* このファイルのある場所が、ボードの番地。道具は、その下の「道具の名前/」 */
const ROOT = new URL('.', document.currentScript.src).href;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const pad = (v, n) => String(v).padStart(n, ' ');
const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k, d) { try { const v = localStorage.getItem('ongubako2:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ongubako2:' + k, JSON.stringify(v)); } catch (e) { /* 保存できなくても動く */ } }
};
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v;
    else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
};

/* ---------- 登録簿 ---------- */
const CAT = ['練習', 'ライブ・バンド', '作曲・理論', '録音・機材'];
const APPS = [
  {id:'metronome', name:'メトロノーム', model:'MT-1', cat:0, c:'#F0642D', mark:'♩=', live:1, front:1, first:1, mini:{k:3},
    how:['大きいツマミを上下になぞると、テンポが変わります。左右の − ＋ なら 1 ずつ。', '表示を押すと、数字で入れられます。', '右のスイッチでスタートとストップ。左の TAP を曲に合わせて踏むと、その速さになります。', '鳴らしたままボードに戻れます。ほかのペダルを使っている間も鳴り続けます。', 'ここのテンポは「ボードのテンポ」。テンポ計測とディレイ計算でも同じ数字を使います。']},
  {id:'tempo', name:'テンポ計測', model:'TP-1', cat:0, c:'#F5C400', mark:'TAP', live:1, front:1, first:1, mini:{big:1},
    how:['曲に合わせて、大きいスイッチを 4 回以上踏みます。', '2 秒あくと、数え直しになります。', '計ったテンポは「ボードのテンポ」になり、メトロノームとディレイ計算にそのまま入ります。', 'メトロノームが鳴っているときは、その場で速さが変わります。', '右下の「鳴らす」で、そのテンポのメトロノームが開きます。']},
  {id:'setlist', name:'セットリスト', model:'SL-1', cat:1, c:'#8CC63F', mark:'SET', live:1, front:1, first:1, mini:{paper:1},
    how:['紙の行を押すと選べます。曲名と時間は、そのまま書き換えられます。', '時間は「4:30」か、分だけの数字で。', '下のボタンで、選んだ行を上下に動かす・消す。「コピー」で、貼りつけ用の文になります。', '右のスイッチで曲、左で MC を足します。持ち時間はツマミで。']},
  {id:'capo', name:'移調・カポ', model:'PS-1', cat:2, c:'#8D6CC8', mark:'♯♭', live:1, front:1, first:1, mini:{lcd:1, k:1},
    how:['上の画面にコード進行を入れます。', 'ツマミで半音ずつ上げ下げ。まわりの数字を押しても動きます。', '下の画面に、動かしたあとのコードと、カポの位置ごとの押さえ方が出ます。', '「開放 3/4」は、4 つのうち 3 つが開放弦で押さえやすいコード、という意味です。', 'スイッチで、動かしたあとのコードをコピーします。']},
  {id:'nomiss', name:'ノーミス+5', model:'NM-5', cat:0, c:'#EE6C9B', mark:'+5', live:1, first:1, mini:{k:2},
    how:['通して弾いて、ノーミスなら右、ミスしたら左を踏みます。', 'ノーミスが 3 回そろうと +5。ミスすると −5。', '目標のテンポで 3 回そろえば合格です。', 'クリックを「入」にすると、いまのテンポで鳴ります。']},
  {id:'drone', name:'基準音', model:'DR-1', cat:0, c:'#3E92E0', mark:'A=', live:1, mini:{k:1},
    how:['まわりの音名を押すか、ツマミを回して音を選びます。', 'スイッチで鳴らしっぱなし。鳴らしたままボードに戻って、ほかのペダルも使えます。', '「重ねる」で、純正律の 5 度や長三和音が足せます。ハモりの耳合わせに。', '基準の A は、数字を押すと直接入れられます。']},
  {id:'chordchange', name:'コードチェンジ', model:'CC-60', cat:0, c:'#EFE8D5', mark:'C⇄G', live:1, mini:{big:1},
    how:['テープに、行き来する 2 つのコードを書きます。', 'スイッチを踏むと 60 秒のカウントが始まります。', 'きれいに替えられるたびに 1 回踏みます。', '組み合わせごとに自己ベストが残ります。']},
  {id:'fretboard', name:'スケール指板', model:'SC-7', cat:2, c:'#232323', mark:'', live:1, mini:{frets:1, k:1},
    how:['ルートはツマミ、スケールは ◀ ▶ で選びます。', '指板の丸を押すと、その音が鳴ります。赤がルート。', '指板は横に動かせます。', 'スイッチで、スケールを下から順に鳴らします。']},
  {id:'notenames', name:'音名変換', model:'NT-12', cat:2, c:'#17A398', mark:'C=ハ', live:1, mini:{lcd:1, k:1},
    how:['まわりの音名を押すか、ツマミを回します。', '同じ音の、4 つの呼び方が出ます。', 'ドイツ音名の B はシ♭。シは H と書きます。', 'スイッチで、その音が鳴ります。']},
  {id:'norma', name:'ノルマ精算', model:'NR-1', cat:1, c:'#D5402B', mark:'￥', live:1, first:1, mini:{k:6},
    how:['6 つのツマミに、ライブの条件を入れます。数字を押すと直接入れられます。', 'ノルマに届かない分は自腹、こえた分はバック率を掛けた額が戻る計算です。', '条件は出演先で違うので、精算の前に確かめてください。', 'スイッチで、結果をコピーしてメンバーに送れます。']},
  {id:'stagetimer', name:'ステージタイマー', model:'ST-30', cat:1, c:'#2F4BA8', mark:'30:00', live:1, mini:{k:1},
    how:['ツマミで持ち時間を決めて、右のスイッチでスタート。もう一度踏むと一時停止。', '動かしたままボードに戻れます。残り時間は、ボードの小さいペダルにも出ます。', '残り 5 分と 1 分で知らせます。', '「ステージ」を入にすると、数字のほかが暗くなります。', '左のスイッチで最初に戻します。']},
  {id:'delay', name:'ディレイ計算', model:'DL-8', cat:3, c:'#C9CCD1', mark:'ms', live:1, first:1, mini:{k:2},
    how:['ツマミで音符を選ぶと、その長さがミリ秒で出ます。', 'テンポはツマミか、スイッチの TAP で。', '画面には、全部の音符のミリ秒が並びます。', 'Hz は、トレモロや LFO の速さに使えます。']},

  {id:'tuner', name:'チューナー', model:'TU-6', cat:0, c:'#F2F1EC', mark:'', live:1, first:1, mini:{meter:1, k:1},
    how:['ツマミか「次の弦」で、合わせる弦を選びます。', 'ON で、その弦の正しい音が鳴ります。鳴らしながらペグを回して、うなり（ワンワンという揺れ）が消えたら合っています。', '基準の A は、基準音のペダルと共通です。', 'マイクは使いません。耳で合わせる道具です。']},
  {id:'loop', name:'ループ再生', model:'LP-2', cat:0, c:'#7B2440', mark:'A-B', live:1, mini:{k:1},
    how:['「音源」で、手元の曲を選びます。曲はこの端末の中だけで扱います。', 'くり返したい所の頭で「A」、終わりで「B」。その間をくり返します。', '「速さ」で、音の高さを変えずにゆっくりにできます。', '表示の下の棒を動かすと、好きな場所へ飛べます。']},
  {id:'rhythm', name:'リズム感テスト', model:'RT-8', cat:0, c:'#86D9B6', mark:'●●○○', live:1, mini:{big:1},
    how:['START をふむと、クリックが 8 拍鳴って消えます。', '最初の拍から TAP をたたきはじめ、音が消えたあとも同じ速さで続けます。', '決めた回数をたたくと、あなたのテンポと、1 拍ごとのふらつきが出ます。', 'テンポは、ボードのテンポと共通です。']},
  {id:'interval', name:'音程あて', model:'IV-12', cat:0, c:'#B7A4EE', mark:'5度?', live:1, mini:{k:1},
    how:['「出題」をふむと、2 つの音が鳴ります。', 'どれだけ離れているかをツマミで選んで、「答える」。', '「もう一度」で聴き直せます。', 'むずかしさは 3 段階。「同時」にすると、和音で鳴ります。']},
  {id:'fretquiz', name:'指板おぼえ', model:'FQ-6', cat:0, c:'#8A5A3C', mark:'', live:1, mini:{frets:1, k:1},
    how:['「出題」をふむと、指板のどこかに ? が出ます。', 'その場所の音名をツマミで選んで、「答える」。', '「鳴らす」で、その場所の音がヒントに聴けます。', '範囲は、5 フレットまで・12 フレットまでを切り替えられます。']},
  {id:'timetable', name:'タイムテーブル', model:'TT-1', cat:1, c:'#6EC3F0', mark:'18:30', live:1, mini:{k:2},
    how:['紙に、出演者と持ち時間（分）を書きます。開演と転換の長さはツマミで。', '出る時刻は自動で計算して、行の左に出ます。', '「画像にする」で、SNS に貼れる画像になります。「文をコピー」は文字だけ。', '行を押して選ぶと、上へ・下へ・消すが使えます。']},
  {id:'stageplot', name:'セット図', model:'SP-4', cat:1, c:'#3F7F87', mark:'', live:1, mini:{stage:1},
    how:['図の下が客席です。置いてある物は、指でなぞって動かせます。', '下の「＋Vo」などを押すと、物が増えます。', '図の中の物を押して選ぶと、名前を書きかえたり、消したりできます。', '「画像にする」で、ライブハウスに送れる画像になります。']},
  {id:'flyer', name:'告知画像', model:'FL-1', cat:1, c:'#D6338B', mark:'LIVE', live:1, mini:{k:1},
    how:['紙の欄に、日付・会場・時間・料金・出演を書きます。', 'ツマミで色を選びます。', '「画像にする」で、正方形の告知画像になります。', '「文をコピー」で、同じ内容の文が SNS 用にコピーされます。']},
  {id:'guestlist', name:'取り置きメモ', model:'GL-1', cat:1, c:'#5E6B1E', mark:'', live:1, mini:{paper:1},
    how:['取り置きを頼まれた人の名前と枚数を書きます。', '合計の枚数と、当日もらう金額が出ます。', '「コピー」で、受付に渡せる一覧の文になります。', '名前は、この端末の中にだけ残ります。']},
  {id:'prompter', name:'カンペ', model:'PR-1', cat:1, c:'#3A3F4A', mark:'Aa', live:1, mini:{lcd:1, k:2},
    how:['「書く」で、自分で書いた MC や歌詞を入れます。', 'START で、文がゆっくり上に流れます。もう一度ふむと止まります。', '速さと文字の大きさはツマミで。', '流れている間は、画面が消えないようにします。']},
  {id:'split', name:'スタジオ割り勘', model:'SW-1', cat:1, c:'#F59A7A', mark:'÷', live:1, mini:{k:3},
    how:['1 時間の部屋代・時間・人数・機材レンタルを、ツマミで入れます。数字を押すと直接入れられます。', '1 人あたりは、選んだ単位で切り上げます。', '集めた合計と、あまる額も出ます。', '「コピー」で、メンバーに送れる文になります。']},
  {id:'circle', name:'五度圏', model:'CF-12', cat:2, c:'#D9A520', mark:'5th', live:1, mini:{k:1},
    how:['ツマミがそのまま五度圏です。右に 1 つ回すと、5 度上のキーになります。', '画面に、そのキーの調号と、よく使う 7 つのコードが出ます。', 'スイッチでメジャーとマイナーを切り替えます。', '「鳴らす」で、Ⅰ → Ⅳ → Ⅴ → Ⅰ が鳴ります。']},
  {id:'keyfinder', name:'キー判定', model:'KF-1', cat:2, c:'#4B3FA8', mark:'Key?', live:1, mini:{lcd:1},
    how:['上の画面に、曲のコードを入れます。', '下の画面に、合うコードが多い順でキーの候補が出ます。', '「外」は、そのキーの基本の 7 つに入らないコードです。', '「鳴らす」で、入れたコードが順に鳴ります。']},
  {id:'dice', name:'進行サイコロ', model:'DC-8', cat:2, c:'#C6E04A', mark:'?', live:1, mini:{big:1},
    how:['「振る」をふむと、よく使われるコード進行が 1 つ出ます。', 'キーはツマミで選びます。「キーも振る」を入れると、キーもおまかせ。', '「鳴らす」で、その進行がボードのテンポで鳴ります。', '曲作りのきっかけや、練習のお題にどうぞ。']},
  {id:'transposing', name:'移調楽器', model:'TR-3', cat:2, c:'#A9542A', mark:'B♭→C', live:1, mini:{lcd:1, k:1},
    how:['楽器の種類（B♭管・E♭管・F管）を選びます。', 'ツマミで音を選ぶと、楽譜の音と実音（ピアノで同じ高さの音）の対応が出ます。', 'スイッチで、ツマミの音を「楽譜」と「実音」のどちらにするか決めます。', '音の名前だけの読み替えです。オクターブは楽器によって違います。']},
  {id:'range', name:'音域チェック', model:'VR-1', cat:2, c:'#F2A7C0', mark:'hiA', live:1, mini:{k:1},
    how:['ツマミで音を上下に動かします。左右の − ＋ なら半音ずつ。', 'ON で、その音が鳴り続けます。合わせて声を出してみます。', '出せる一番低い音で「ここが最低」、一番高い音で「ここが最高」。', '表記は、mid2C＝C4（真ん中のド）、hiA＝A4（440Hz）の流儀です。']},
  {id:'freq', name:'周波数と音名', model:'FN-1', cat:3, c:'#2E7D4F', mark:'Hz', live:1, mini:{k:2},
    how:['音名とオクターブをツマミで選ぶと、周波数が出ます。', '上の数字を押すと、周波数を直接入れられます。いちばん近い音名と、ずれ（セント）が出ます。', '基準の A は、基準音のペダルと共通です。', '「鳴らす」で、その高さの音が鳴ります。']},
  {id:'testtone', name:'テスト音', model:'TS-1', cat:3, c:'#8E949C', mark:'SIN', live:1, mini:{k:3},
    how:['種類を選んで ON。サイン波・ピンクノイズ・スイープが出せます。', '周波数はツマミか、下の 4 つのボタンで。数字を押すと直接入れられます。', '音量は小さめから。高い音を大きく鳴らすと、耳とスピーカーを傷めます。', 'スイープは 10 秒で終わります。']},
  {id:'lufs', name:'ラウドネス測定', model:'LU-14', cat:3, c:'#1F2A44', mark:'LUFS', live:1, mini:{k:1},
    how:['「音源を選ぶ」で、手元の曲を選びます。曲はこの端末の中だけで測ります。', '曲全体の大きさ（LUFS）と、いちばん大きい瞬間（ピーク）が出ます。', '「目標」を決めると、あと何 dB かが出ます。', '配信サービスは、曲の大きさをそろえて再生します。目標の数字は、出す先の案内で確かめてください。']},
  {id:'power', name:'ボード電源', model:'PW-9', cat:3, c:'#2CC4C9', mark:'9V', live:1, mini:{k:1},
    how:['紙に、ペダルの名前と消費電流（mA）を書きます。', 'アダプターの容量をツマミで入れると、のこりが出ます。', '足りないときはランプが点きます。', '消費電流は、ペダル本体か説明書に書いてあります。']},
  {id:'tension', name:'弦テンション', model:'ST-6', cat:3, c:'#46698F', mark:'kg', live:1, mini:{k:2},
    how:['弦のセット・チューニング・スケール（弦の長さ）を選びます。', '弦ごとの張力と、6 本の合計が出ます。', 'エレキギター用のニッケル弦の目安です。巻き弦は近似なので、数 % ずれます。', 'ベースの弦は、まだ入っていません。']},
  {id:'cab', name:'キャビ計算', model:'CB-4', cat:3, c:'#D9BE8C', mark:'8Ω', live:1, mini:{k:2},
    how:['スピーカーの本数、1 本のΩ、つなぎ方を選びます。', '合わせたΩが出ます。', '真空管アンプは、同じ数字の端子につなぎます。', 'トランジスタのアンプは、表示の最小値より下げないでください。']}
];
const byId = Object.fromEntries(APPS.map((a) => [a.id, a]));
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const ink = (hex) => (lum(hex) > 0.55 ? '#171717' : '#FFF6E0');

/* ---------- 部品：7セグ ---------- */
const SEGMAP = {'0':'abcdef', '1':'bc', '2':'abdeg', '3':'abcdg', '4':'bcfg', '5':'acdfg', '6':'acdefg', '7':'abc', '8':'abcdefg', '9':'abcdfg', '-':'g', ' ':''};
const SEGPOLY = {a:'11,5 39,5 44,10 39,15 11,15 6,10', g:'11,45 39,45 44,50 39,55 11,55 6,50', d:'11,85 39,85 44,90 39,95 11,95 6,90', f:'5,12 10,17 10,43 5,48 0,43 0,17', b:'45,12 50,17 50,43 45,48 40,43 40,17', e:'5,52 10,57 10,83 5,88 0,83 0,57', c:'45,52 50,57 50,83 45,88 40,83 40,57'};
function segSVG(str) {
  let x = 14, out = '';
  for (const ch of String(str)) {
    if (ch === ':') { out += `<circle class="s1" cx="${x + 6}" cy="35" r="5.5"/><circle class="s1" cx="${x + 6}" cy="65" r="5.5"/>`; x += 24; continue; }
    if (ch === '.') { out += `<circle class="s1" cx="${x - 5}" cy="91" r="5.5"/>`; x += 5; continue; }
    const on = SEGMAP[ch] || '';
    for (const k of 'abcdefg') out += `<polygon class="${on.includes(k) ? 's1' : 's0'}" points="${SEGPOLY[k]}" transform="translate(${x} 0)"/>`;
    x += 62;
  }
  return `<svg viewBox="0 0 ${x + 2} 100" aria-hidden="true"><g transform="skewX(-7)">${out}</g></svg>`;
}
function setSeg(el, str, say) { if (el.dataset.raw === str) return; el.dataset.raw = str; el.dataset.v = String(str).trim(); el.innerHTML = segSVG(str); if (el.getAttribute('role') === 'img') el.setAttribute('aria-label', say || String(str).trim()); }

/* ---------- 部品：ツマミ ---------- */
const flutes = Array.from({length: 18}, (_, i) => `<line x1="50" y1="2.5" x2="50" y2="9" transform="rotate(${i * 20} 50 50)"/>`).join('');
const CAP_DIAL = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="var(--cap,#141414)"/><g stroke="var(--capf,#3A3A3A)" stroke-width="3.5" stroke-linecap="round">${flutes}</g><circle cx="50" cy="50" r="37" fill="var(--cap2,#222)"/><rect x="46.5" y="5" width="7" height="33" rx="3.5" fill="var(--capl,#FFF6E0)"/></svg>`;
const CAP_POINT = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 1 L64 30 A30 30 0 1 1 36 30 Z" fill="#F2ECD8" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><line x1="50" y1="10" x2="50" y2="50" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/><circle cx="50" cy="54" r="7" fill="#141414"/></svg>';
const TICKS = `<svg class="k-scale" viewBox="0 0 100 100" aria-hidden="true"><g stroke="currentColor" stroke-width="2.4" stroke-linecap="round">${Array.from({length: 11}, (_, i) => `<line x1="50" y1="${i % 5 === 0 ? 0.5 : 2.5}" x2="50" y2="7" transform="rotate(${-135 + i * 27} 50 50)"/>`).join('')}</g></svg>`;
const KN = {};
function makeKnob(o) {
  const opts = o.options || null, step = o.step || 1;
  const n = opts ? opts.length : Math.round((o.max - o.min) / step) + 1;
  /* circle：端で止まらず、ぐるっと 1 周つながるツマミ（五度圏） */
  const circ = !!(opts && o.circle);
  const stepAng = opts ? (circ ? 360 / n : (o.stepAngle || Math.min(30, 300 / Math.max(1, n - 1)))) : 270 / Math.max(1, n - 1);
  const a0 = circ ? 0 : -stepAng * (n - 1) / 2;
  const px = clamp((o.travel || 230) / Math.max(1, n - 1), 1.2, 26);
  const valueAt = (i) => (opts ? opts[i][0] : Math.round((o.min + i * step) * 1000) / 1000);
  const indexOf = (v) => (opts ? Math.max(0, opts.findIndex((x) => String(x[0]) === String(v))) : clamp(Math.round((num(v, o.min) - o.min) / step), 0, n - 1));
  let idx = indexOf(o.value), val = opts ? valueAt(idx) : clamp(num(o.value, o.min), o.min, o.max);
  let rot = idx;
  const at = () => (circ ? rot : idx);
  const show = (v) => (o.fmt ? o.fmt(v) : String(v));
  const full = !!opts && !circ && stepAng * (n - 1) > 250;
  const el = h('div', {class: `knob k-${o.size || 'm'} ${opts ? 'rotary' : 'dial'}${full ? ' full' : ''}${circ ? ' ring' : ''}`, id: o.id, tabindex: '0', role: 'slider', 'aria-label': o.label});
  const face = h('div', {class: 'k-face'}), sq = h('div', {class: 'k-sq'});
  face.append(sq);
  let optBtns = [];
  if (opts) {
    /* 目盛りの文字は、点の外側に「内側の端」をそろえて置く。長い文字でも点やツマミに重ならない */
    const rd = 30, rl = 33;
    let dots = '';
    optBtns = opts.map((op, i) => {
      const a = (a0 + i * stepAng) * Math.PI / 180, sn = Math.sin(a), cs = Math.cos(a);
      dots += `<circle cx="${(50 + rd * sn).toFixed(2)}" cy="${(50 - rd * cs).toFixed(2)}" r="1.5"/>`;
      return h('button', {class: 'k-opt', type: 'button', 'data-i': i, tabindex: '-1', style: `left:${(50 + rl * sn).toFixed(2)}%;top:${(50 - rl * cs).toFixed(2)}%;transform:translate(${(-50 + 50 * sn).toFixed(1)}%,${(-50 - 50 * cs).toFixed(1)}%)`, text: op[1]});
    });
    sq.append(h('div', {html: `<svg class="k-scale" viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor">${dots}</g></svg>`}).firstChild, ...optBtns);
  } else sq.append(h('div', {html: TICKS}).firstChild);
  const cap = h('div', {class: 'k-cap', html: opts ? CAP_POINT : CAP_DIAL});
  const wrap = h('div', {class: 'k-capwrap'}, cap, h('i', {class: 'k-half', 'data-side': '-1'}), h('i', {class: 'k-half r', 'data-side': '1'}));
  sq.append(wrap);
  let pmMinus = null, pmPlus = null;
  if (o.pm) { pmMinus = h('button', {class: 'k-pm minus', type: 'button', tabindex: '-1', 'aria-label': `${o.label}を1つ下げる`, text: '−'}); pmPlus = h('button', {class: 'k-pm plus', type: 'button', tabindex: '-1', 'aria-label': `${o.label}を1つ上げる`, text: '＋'}); sq.append(pmMinus, pmPlus); }
  el.append(face, h('div', {class: 'k-lbl', text: o.label}));
  let valBtn = null;
  if (!opts && o.showValue !== false) { valBtn = h('button', {class: 'k-val', type: 'button', tabindex: '-1', 'aria-label': `${o.label}を数字で入れる`}); el.append(valBtn); }
  const paint = () => {
    cap.style.setProperty('--a', (a0 + at() * stepAng).toFixed(2) + 'deg');
    el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', String(n - 1)); el.setAttribute('aria-valuenow', String(idx));
    el.setAttribute('aria-valuetext', opts ? opts[idx][1] : show(val)); el.dataset.v = String(val);
    if (valBtn) valBtn.textContent = show(val);
    optBtns.forEach((b, i) => b.setAttribute('aria-current', String(i === idx)));
  };
  const setIndex = (i, fire) => {
    if (circ) { rot = i; i = ((i % n) + n) % n; if (i === idx) { paint(); return; } }
    else { i = clamp(i, 0, n - 1); if (i === idx && val === valueAt(i)) return; }
    idx = i; val = valueAt(i); paint();
    if (opts && fire) { try { if (navigator.vibrate) navigator.vibrate(4); } catch (e) { /* 震えなくても動く */ } }
    if (fire && o.onInput) o.onInput(val);
  };
  const api = {
    el,
    get: () => val,
    set: (v, fire) => { if (opts) { idx = indexOf(v); val = valueAt(idx); } else { val = clamp(num(v, val), o.min, o.max); idx = indexOf(val); } rot = idx; paint(); if (fire && o.onInput) o.onInput(val); }
  };
  /* なぞると回る（上・右で増える）。動かさずに離したら、押した側へ 1 段 */
  let drag = null;
  wrap.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* つかめなくても動く */ }
    drag = {x: e.clientX, y: e.clientY, i: at(), moved: false, t: performance.now(), side: Number((e.target.dataset && e.target.dataset.side) || 0)};
    el.classList.add('grab'); el.focus({preventScroll: true});
  });
  wrap.addEventListener('pointermove', (e) => { if (!drag) return; const d = (drag.y - e.clientY) + (e.clientX - drag.x) * 0.6; if (Math.abs(d) > 5) drag.moved = true; if (drag.moved) setIndex(drag.i + Math.round(d / px), true); });
  wrap.addEventListener('pointerup', () => {
    if (!drag) return; const d = drag; drag = null; el.classList.remove('grab');
    if (!d.moved && d.side && performance.now() - d.t < 600) setIndex(at() + d.side, true);
  });
  wrap.addEventListener('pointercancel', () => { drag = null; el.classList.remove('grab'); });
  el.addEventListener('keydown', (e) => {
    const big = Math.max(1, Math.round(n / 10));
    const d = {ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: big, PageDown: -big}[e.key];
    if (d) { e.preventDefault(); setIndex(at() + d, true); } else if (e.key === 'Home') { e.preventDefault(); setIndex(circ ? rot - idx : 0, true); } else if (e.key === 'End') { e.preventDefault(); setIndex(circ ? rot - idx + n - 1 : n - 1, true); }
  });
  face.addEventListener('click', (e) => {
    const b = e.target.closest('.k-opt'); if (!b) return;
    const j = Number(b.dataset.i);
    if (circ) { let k = j - idx; if (k > n / 2) k -= n; if (k < -n / 2) k += n; setIndex(rot + k, true); } else setIndex(j, true);
  });
  if (pmMinus) { pmMinus.addEventListener('click', () => setIndex(at() - 1, true)); pmPlus.addEventListener('click', () => setIndex(at() + 1, true)); }
  if (valBtn) valBtn.addEventListener('click', async () => { const v = o.ask ? await o.ask() : await askNumber({title: o.label, value: val, min: o.min, max: o.max, unit: o.unit || ''}); if (v != null) api.set(v, true); });
  paint(); KN[o.id] = api;
  return api;
}

/* ---------- 部品：切り替えスイッチ・フットスイッチ・押しボタン ---------- */
const TOGGLE_SVG = '<svg viewBox="0 0 44 64" aria-hidden="true"><polygon points="37,32 29.5,45 14.5,45 7,32 14.5,19 29.5,19" fill="#C3C7CD" stroke="#70757E" stroke-width="2" stroke-linejoin="round"/><circle cx="22" cy="32" r="8.5" fill="#3A3D43"/><g class="bat"><rect x="16.5" y="7" width="11" height="26" rx="5.5" fill="#E4E6EA" stroke="#646973" stroke-width="2"/><circle cx="22" cy="12" r="7" fill="#F4F5F7" stroke="#646973" stroke-width="2"/></g></svg>';
function makeToggle(o) {
  const n = o.options.length;
  let idx = Math.max(0, o.options.findIndex((x) => String(x[0]) === String(o.value)));
  const el = h('div', {class: 'tgl', id: o.id, role: 'radiogroup', 'aria-label': o.label});
  const sw = h('button', {class: 't-sw', type: 'button', 'aria-label': `${o.label}を切り替える`, html: TOGGLE_SVG});
  const box = h('div', {class: 't-opts'}, o.options.map((op, i) => h('button', {type: 'button', role: 'radio', 'data-i': i, text: op[1]})));
  el.append(h('div', {class: 't-row'}, box, sw), h('div', {class: 'k-lbl', text: o.label}));
  const paint = () => { el.dataset.pos = n === 2 ? (idx === 0 ? 'up' : 'down') : ['up', 'mid', 'down'][idx]; el.dataset.v = String(o.options[idx][0]); $$('button', box).forEach((b, i) => b.setAttribute('aria-checked', String(i === idx))); };
  const set = (i, fire) => { i = ((i % n) + n) % n; if (i === idx) return; idx = i; paint(); clack(); if (fire && o.onInput) o.onInput(o.options[idx][0]); };
  sw.addEventListener('click', () => set(idx + 1, true));
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(Number(b.dataset.i), true); });
  paint();
  return {el, get: () => o.options[idx][0], set: (v) => { const i = o.options.findIndex((x) => String(x[0]) === String(v)); if (i >= 0) { idx = i; paint(); } }};
}
const FOOT_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="98,50 74,91.6 26,91.6 2,50 26,8.4 74,8.4" fill="#C3C7CD" stroke="#70757E" stroke-width="2.5" stroke-linejoin="round"/><circle cx="50" cy="50" r="35" fill="#8E939C"/><g class="dome"><circle cx="50" cy="50" r="30" fill="#ECEEF1" stroke="#646973" stroke-width="2.5"/><path d="M31 44 A21 21 0 0 1 52 29" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="13" fill="none" stroke="#C6CAD0" stroke-width="2"/></g></svg>';
function makeFoot(o) {
  const lbl = h('span', {class: 'f-lbl', text: o.label});
  const b = h('button', {class: 'fsw', id: o.id, type: 'button', style: `--s:${o.size || 92}px`, html: FOOT_SVG});
  b.append(lbl);
  b.setLabel = (t) => { lbl.textContent = t; };
  const press = () => { clack(); if (o.onPress) o.onPress(); };
  if (o.fast) {
    /* 踏んだ瞬間に反応させる（拍を計るスイッチ用） */
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('down'); press(); });
    const up = () => b.classList.remove('down');
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
    b.addEventListener('click', (e) => { e.preventDefault(); if (o.onClick) o.onClick(); });
  } else b.addEventListener('click', press);
  return b;
}
function makeBtn(o) {
  const b = h('button', {class: 'mbtn', id: o.id, type: 'button', 'aria-label': o.aria || o.label, html: `<i></i><span>${esc(o.label)}</span>`});
  b.addEventListener('click', () => { clack(); o.onPress(); });
  return b;
}

/* ---------- 音 ---------- */
let AC = null, wake = null, clackBuf = null;
function audio() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) throw new Error('no-audio');
  if (!AC) { AC = new C(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* 対応していない端末 */ } }
  if (AC.state !== 'running') { const p = AC.resume(); if (p && p.catch) p.catch(() => {}); }
  return AC;
}
const SOUND_HELP = '音を出せませんでした。音量と消音モードを確かめて、もういちど。';
function blip(t, f, vol, dur) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}
function pluckAt(midi, t) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 1);
}
function pluck(midi) { const ac = audio(); pluckAt(midi, ac.currentTime); }
/* スイッチの「カチッ」。音を使うペダルを一度鳴らしたあとだけ、小さく鳴る */
function clack() {
  try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* 振動なしで動く */ }
  if (!AC || AC.state !== 'running') return;
  try {
    if (!clackBuf) { const len = Math.floor(AC.sampleRate * 0.03); clackBuf = AC.createBuffer(1, len, AC.sampleRate); const d = clackBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = clackBuf; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8; g.gain.value = 0.12;
    s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
  } catch (e) { /* 無音でも動く */ }
}
/* 画面を点けたままにする。鳴っている・動いているペダルが 1 つでもある間だけ */
const awake = new Set();
let wakeAsking = false;
function syncWake() {
  try {
    if (awake.size) {
      if (navigator.wakeLock && !wake && !wakeAsking && document.visibilityState === 'visible') {
        wakeAsking = true;
        navigator.wakeLock.request('screen').then((w) => { wakeAsking = false; wake = w; w.addEventListener('release', () => { if (wake === w) wake = null; }); if (!awake.size) syncWake(); }).catch(() => { wakeAsking = false; });
      }
    } else if (wake) { const w = wake; wake = null; w.release().catch(() => {}); }
  } catch (e) { /* 画面を点けたままにできなくても動く */ }
}
function keepAwake(key, on) { if (on) awake.add(key); else awake.delete(key); syncWake(); }
document.addEventListener('visibilitychange', syncWake);
/* 拍は画面のタイマーで鳴らさず、音声側の時計に少し先まで予約する。
   ペダルを閉じてボードに戻っても鳴り続ける（owner は、鳴らしているペダル） */
const Metro = {
  bpm: 120, beats: 4, sub: 1, accent: true, running: false, owner: '', onBeat: null, onTick: null, _next: 0, _beat: 0, _sub: 0, _timer: 0, _raf: 0, _q: [],
  start(owner) {
    const ac = audio(); this.stop();
    this.owner = owner || 'metronome';
    this.running = true; this._beat = 0; this._sub = 0; this._q = []; this._next = ac.currentTime + 0.1;
    this._timer = setInterval(() => this._schedule(), 25); this._schedule();
    const draw = () => {
      if (!this.running) return;
      const now = AC.currentTime; let hit = -1;
      while (this._q.length && this._q[0].t <= now + 0.01) hit = this._q.shift().b;
      if (hit >= 0) { if (this.onBeat) this.onBeat(hit); if (this.onTick) this.onTick(hit); }
      this._raf = requestAnimationFrame(draw);
    };
    this._raf = requestAnimationFrame(draw); keepAwake('metro', true); boardState();
  },
  _schedule() {
    if (!this.running) return;
    const now = AC.currentTime;
    if (this._next < now - 0.25) this._next = now + 0.05;
    let guard = 0;
    while (this._next < now + 0.12 && guard++ < 64) {
      const beat = this._beat % this.beats;
      if (this._sub === 0) {
        const strong = beat === 0 && this.accent;
        blip(this._next, strong ? 1568 : 1046.5, strong ? 0.9 : 0.55, 0.05);
        this._q.push({t: this._next, b: beat});
        if (this._q.length > 32) this._q.splice(0, this._q.length - 32);
      } else blip(this._next, 784, 0.22, 0.03);
      this._next += 60 / this.bpm / this.sub;
      this._sub = (this._sub + 1) % this.sub;
      if (this._sub === 0) this._beat = (beat + 1) % this.beats;
    }
  },
  stop() {
    if (this._timer) clearInterval(this._timer); this._timer = 0;
    if (this._raf) cancelAnimationFrame(this._raf); this._raf = 0;
    const was = this.running;
    this.running = false; this._q = [];
    if (was) { keepAwake('metro', false); boardState(); }
  }
};
/* ボード全体で共有するテンポ。TAP で計ると、メトロノームとディレイ計算にも入る */
const Clock = {
  bpm: clamp(Math.round(num(store.get('clock', 120), 120)), 30, 260),
  set(v) {
    this.bpm = clamp(Math.round(num(v, this.bpm)), 30, 260); store.set('clock', this.bpm);
    if (!(Metro.running && Metro.owner !== 'metronome')) Metro.bpm = this.bpm;
    boardState();
  }
};
const Tap = {
  times: [],
  tap() {
    const now = performance.now(), t = this.times;
    if (t.length && now - t[t.length - 1] > 2000) t.length = 0;
    t.push(now); if (t.length > 9) t.shift();
    return t.length < 2 ? null : clamp(Math.round(60000 / ((t[t.length - 1] - t[0]) / (t.length - 1))), 30, 260);
  },
  reset() { this.times.length = 0; }
};

const fmtTime = (sec) => { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
const parseTime = (str) => {
  const t = String(str).trim().replace('：', ':');
  if (!t) return 0;
  if (t.includes(':')) { const [m, sec] = t.split(':'); return Math.max(0, Math.round(num(m) * 60 + num(sec))); }
  return Math.max(0, Math.round(num(t) * 60));
};
/* 基準音。鳴らしたままボードに戻れる */
const NOTE12 = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const Drone = {
  s: (() => { const d = store.get('drone', {}) || {}; return {pc: clamp(Math.round(num(d.pc, 9)), 0, 11), oct: clamp(Math.round(num(d.oct, 4)), 2, 5), a4: clamp(Math.round(num(d.a4, 440)), 430, 450), stack: clamp(Math.round(num(d.stack, 0)), 0, 2)}; })(),
  nodes: null,
  get on() { return !!this.nodes; },
  freq() { const s = this.s; return s.a4 * Math.pow(2, (12 * (s.oct + 1) + s.pc - 69) / 12); },
  name() { return NOTE12[this.s.pc] + this.s.oct; },
  apply() {
    store.set('drone', this.s); boardState();
    if (!this.nodes) return;
    const t = AC.currentTime, f = this.freq(), st = this.s.stack;
    this.nodes.parts.forEach((p, i) => { p.o.frequency.setTargetAtTime(f * p.mult, t, 0.02); p.g.gain.setTargetAtTime(i === 0 ? 1 : i === 1 ? (st >= 1 ? 0.6 : 0) : (st >= 2 ? 0.5 : 0), t, 0.03); });
  },
  start() {
    const ac = audio(), master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    const mk = (mult) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; g.gain.value = 0; o.connect(g); g.connect(master); o.start(); return {o, g, mult}; };
    /* 5度は 3:2、長3度は 5:4（純正律）。うなりのない響きで耳を合わせる */
    this.nodes = {master, parts: [mk(1), mk(1.5), mk(1.25)]};
    master.gain.setTargetAtTime(0.16, ac.currentTime, 0.05); keepAwake('drone', true); this.apply();
  },
  stop() {
    if (!this.nodes) return;
    const n = this.nodes; this.nodes = null;
    n.master.gain.setTargetAtTime(0, AC.currentTime, 0.04);
    setTimeout(() => { n.parts.forEach((p) => { try { p.o.stop(); } catch (e) { /* 止まっている */ } }); try { n.master.disconnect(); } catch (e) { /* 外れている */ } }, 300);
    keepAwake('drone', false); boardState();
  }
};
/* ステージタイマー。別のペダルを開いていても進む */
const Timer = {
  min: clamp(Math.round(num((store.get('stagetimer', {}) || {}).min, 30)), 1, 180), left: 0, endAt: 0, running: false, rang: false, onChange: null, _t: 0,
  setMin(m) { this.min = clamp(Math.round(num(m, this.min)), 1, 180); store.set('stagetimer', {min: this.min}); this._halt(); this.left = this.min * 60; this.rang = false; this._emit(); },
  start() {
    if (this.running || this.left <= 0) return;
    try { audio(); } catch (e) { /* 終わりの合図が鳴らないだけ */ }
    this.running = true; this.endAt = Date.now() + this.left * 1000; keepAwake('timer', true);
    this._t = setInterval(() => this._tick(), 200); this._emit();
  },
  pause() { this._halt(); this._emit(); },
  _halt() { if (this.running) keepAwake('timer', false); this.running = false; clearInterval(this._t); },
  _tick() {
    this.left = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
    if (this.left <= 0) {
      this._halt();
      if (!this.rang) {
        this.rang = true;
        try { if (AC && AC.state === 'running') [0, 0.35, 0.7].forEach((d) => blip(AC.currentTime + d, 1568, 0.6, 0.25)); } catch (e) { /* 音なしで知らせる */ }
        if (current && current !== 'stagetimer') toast('ステージタイマー：時間です');
      }
    }
    this._emit();
  },
  _emit() { boardState(); if (this.onChange) this.onChange(); }
};
Timer.left = Timer.min * 60;

/* ---------- ボード ---------- */
const board = $('#board'), rails = $('#rails'), front = $('#front');
const stage = $('#stage'), backdrop = $('#backdrop'), scroller = $('#scroller'), bar = $('#bar'), pedal = $('#pedal'), pin = $('#pin'), pbody = $('#pbody'), pfoot = $('#pfoot'), pname = $('#pname'), pmodel = $('#pmodel'), plamp = $('#plamp');
const sheet = $('#sheet'), card = $('#card'), toastEl = $('#toast'), clockBtn = $('#clock'), clockSeg = $('#clock-seg'), clockBeat = $('#clock-beat'), allOff = $('#alloff');
const miniHTML = (a) => {
  const m = a.mini || {};
  const win = m.paper ? '<i class="m-paper"></i>' : m.frets ? '<i class="m-frets"></i>' : m.meter ? '<i class="m-meter"></i>' : m.stage ? '<i class="m-stage"></i>' : `<i class="m-win ${m.lcd ? 'g' : ''}">${esc(a.mark)}</i>`;
  const knobs = m.k ? `<i class="m-knobs k${m.k}">${'<b></b>'.repeat(m.k)}</i>` : '';
  return `<a class="pb" href="${ROOT}${a.id}/" draggable="false" data-id="${a.id}" aria-label="${esc(a.name)}を開く"><span class="mini ${m.big ? 'big' : ''}${lum(a.c) < 0.27 ? ' dk' : ''}" style="--c:${a.c};--i:${ink(a.c)}"><i class="m-lamp"></i>${win}${knobs}<i class="m-sw"></i></span><span class="cap">${esc(a.name)}</span></a>`;
};
/* 手前の列に、よく踏む 4 台。奥は、分野ごとのレールに並べる */
const BOARD = [['tuner', 'drone', 'nomiss', 'chordchange', 'rhythm', 'interval', 'fretquiz', 'loop'], ['timetable', 'stagetimer', 'norma', 'guestlist', 'stageplot', 'flyer', 'prompter', 'split'], ['fretboard', 'circle', 'keyfinder', 'notenames', 'dice', 'transposing', 'range'], ['delay', 'tension', 'power', 'cab', 'freq', 'testtone', 'lufs']];
let railsHTML = '';
CAT.forEach((c, ci) => {
  const list = BOARD[ci].map((id) => byId[id]).filter((a) => a && a.live && !a.front);
  if (!list.length) return;
  railsHTML += `<h2 class="tape cat">${esc(c)}</h2>`;
  for (let i = 0; i < list.length; i += 4) railsHTML += `<div class="rail">${list.slice(i, i + 4).map(miniHTML).join('')}</div>`;
});
rails.innerHTML = railsHTML;
front.innerHTML = APPS.filter((a) => a.front).map(miniHTML).join('');

/* ボードは、そのまま状態表示になる。小さいペダルの窓にいまの値、ランプに「動いているか」が出る */
const pbOf = {};
$$('.pb').forEach((b) => { pbOf[b.dataset.id] = b; });
const setMark = (id, text) => { const w = pbOf[id] && $('.m-win', pbOf[id]); if (w && w.textContent !== text) w.textContent = text; };
const setOn = (id, on) => { if (pbOf[id]) pbOf[id].classList.toggle('on', !!on); };
function boardState() {
  setSeg(clockSeg, pad(Clock.bpm, 3));
  clockBtn.setAttribute('aria-label', `ボードのテンポ ${Clock.bpm}。押すとテンポ計測を開く`);
  setMark('metronome', '♩' + Clock.bpm);
  setMark('drone', Drone.name()); setOn('drone', Drone.on);
  setMark('stagetimer', fmtTime(Timer.left)); setOn('stagetimer', Timer.running);
  allOff.hidden = !(Metro.running || Drone.on || Timer.running);
  if (!(Metro.running && Metro.owner === 'metronome') && pbOf.metronome) { pbOf.metronome.classList.remove('hit'); clockBeat.classList.remove('on'); }
}
function boardMarks() {
  const cc = store.get('chordchange', null);
  if (cc && cc.a && cc.b) setMark('chordchange', `${cc.a}⇄${cc.b}`);
  const nm = store.get('nomiss', null);
  if (nm && nm.cur) setMark('nomiss', '♩' + nm.cur);
}
let hitTimer = 0;
Metro.onTick = () => {
  if (Metro.owner !== 'metronome') return;
  clockBeat.classList.add('on'); if (pbOf.metronome) pbOf.metronome.classList.add('hit');
  clearTimeout(hitTimer);
  hitTimer = setTimeout(() => { clockBeat.classList.remove('on'); if (pbOf.metronome) pbOf.metronome.classList.remove('hit'); }, 90);
};

/* ---------- 説明書・値札・数字入力・ひとこと ---------- */
let lastFocus = null, sheetCancel = null, toastTimer = 0;
function openSheet(html, kind) { lastFocus = document.activeElement; card.className = 'card ' + (kind || ''); card.innerHTML = html; sheet.hidden = false; const f = $('input,textarea,button', card); if (f) f.focus({preventScroll: true}); }
function closeSheet() { if (sheet.hidden) return; sheet.hidden = true; const c = sheetCancel; sheetCancel = null; if (c) c(); card.innerHTML = ''; if (lastFocus && lastFocus.focus) lastFocus.focus({preventScroll: true}); }
sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('[data-close]')) closeSheet(); });
function toast(msg) { toastEl.textContent = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.textContent = ''; }, 3600); }
function askNumber(o) {
  return new Promise((res) => {
    openSheet(`<h2><small>数字で入れる</small>${esc(o.title)}</h2><div class="lcd numin"><input id="num-in" type="number" inputmode="decimal" value="${esc(o.value)}" min="${o.min}" max="${o.max}" aria-label="${esc(o.title)}"><span>${esc(o.unit || '')}</span></div><p>${o.min} から ${o.max} まで。</p><div class="sh-row"><button class="sh-btn" id="num-no" type="button">やめる</button><button class="sh-btn main" id="num-ok" type="button">決定</button></div>`, 'num');
    const inp = $('#num-in'); inp.select();
    let done = false;
    const finish = (v) => { if (done) return; done = true; sheetCancel = null; res(v); closeSheet(); };
    sheetCancel = () => { if (!done) { done = true; res(null); } };
    $('#num-ok').addEventListener('click', () => { const v = num(inp.value, NaN); finish(Number.isFinite(v) ? clamp(v, o.min, o.max) : null); });
    $('#num-no').addEventListener('click', () => finish(null));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#num-ok').click(); } });
  });
}
function copyText(text, okMsg) {
  const fail = () => openSheet(`<h2><small>コピー用</small>下の文字を選んでコピー</h2><p>自動ではコピーできませんでした。</p><textarea class="copybox" id="copybox" rows="8" readonly>${esc(text)}</textarea><div class="sh-row"><button class="sh-btn main" type="button" data-close>閉じる</button></div>`);
  try { navigator.clipboard.writeText(text).then(() => toast(okMsg), fail); } catch (e) { fail(); }
}
const BOARD_HOW = ['ペダルを押すと、その 1 台に寄ります。左上の「ボード」で戻ります。手前の列は、よく踏む 4 台です。', 'メトロノーム・基準音・ステージタイマーは、ボードに戻っても動き続けます。動いている間は、小さいペダルのランプが点きます。', '右上は「ボードのテンポ」。メトロノーム・テンポ計測・ディレイ計算で同じ数字を使います。押すとテンポ計測が開きます。', 'ツマミは、上下になぞると回ります。まわりの文字や、下の数字を押しても変えられます。', '入れた内容は、この端末の中にだけ残ります。どこにも送りません。', 'ホーム画面に追加すると、電波がない所でもアプリのように開けます。iPhone は共有ボタン、Android はメニューの「ホーム画面に追加」から。'];
/* 電波なしで開く準備（sw.js）。画面・書体を端末にしまい終わると、controller が入る */
const offlineReady = () => !!(navigator.serviceWorker && navigator.serviceWorker.controller);
try { if (navigator.serviceWorker && window.isSecureContext) navigator.serviceWorker.register(ROOT + 'sw.js').catch(() => {}); } catch (e) { /* 電波があれば、そのまま使える */ }
function openBoardManual() { openSheet(`<h2><small>説明書</small>ボードの使い方</h2><ol>${BOARD_HOW.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p id="off-state"><span class="chip">${offlineReady() ? 'いま、電波がなくても開けます' : 'いまは、電波が要ります'}</span></p><div class="sh-row"><button class="sh-btn main" type="button" data-close>閉じる</button></div>`, 'manual'); }
function openManual(a) { openSheet(`<h2><small>説明書　${esc(a.model)}</small>${esc(a.name)}</h2><ol>${a.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><div class="sh-row"><button class="sh-btn main" type="button" data-close>閉じる</button></div>`, 'manual'); }

/* ---------- 画面の切り替え（ペダルに寄る・ボードに戻る） ---------- */
let current = null, cleanup = null, lastSrc = null, busy = false;
const VIEWS = {};
/* 道具のページ（検索や共有から来た人の入口）には、ペダルの下に説明の紙がある。ほかのペダルに替えたら、しまう */
const leaf = $('#leaf'), LEAF_PEEK = 46, TITLE = document.title;
const lamp = (on, color) => { plamp.className = 'lamp ' + (color || '') + (on ? ' on' : ''); };
/* 画面を離れるときは、その画面の後片付けだけをする。鳴っているペダルは止めない */
function leaveView() { if (cleanup) { try { cleanup(); } catch (e) { /* 片付けの失敗は無視 */ } cleanup = null; } Metro.onBeat = null; }
function fit() {
  pin.style.zoom = '';
  const cs = getComputedStyle(pedal), padV = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), mB = parseFloat(cs.marginBottom) + parseFloat(cs.marginTop);
  /* 下に説明の紙があるページでは、紙の頭がのぞく分だけ、ペダルを短くする */
  const room = scroller.clientHeight - (leaf && !leaf.hidden ? LEAF_PEEK : 0);
  pedal.style.minHeight = leaf && !leaf.hidden ? `${room - bar.offsetHeight - mB}px` : '';
  const availH = room - bar.offsetHeight - mB - padV, needH = pin.scrollHeight;
  /* 目盛りの文字が数ピクセルはみ出すのは見た目に問題ないので、幅は大きくはみ出したときだけ縮める */
  const overW = pin.scrollWidth - pin.clientWidth;
  let z = Math.min(availH / needH, overW > 10 ? pin.clientWidth / pin.scrollWidth : 1, 1);
  if (z >= 0.995) return;
  z = Math.max(0.74, z);
  pin.style.zoom = z.toFixed(3);
  /* 幅に合わせて伸びる図（指板・セット図）は、縮めても高さがあまり減らない。はみ出しが消えるまで、測り直して少しずつ縮める */
  for (let k = 0; k < 4 && z > 0.74; k++) {
    const over = bar.offsetHeight + mB + pedal.offsetHeight - room;
    if (over <= 0) break;
    z = Math.max(0.74, z * (1 - over / Math.max(1, pedal.getBoundingClientRect().height)) - 0.004);
    pin.style.zoom = z.toFixed(3);
  }
}
function zoom(dir, src, done) {
  if (calm || !src || !pedal.animate || !src.isConnected) return done();
  const r = src.getBoundingClientRect(), f = pedal.getBoundingClientRect(), ph = stage.getBoundingClientRect();
  if (!r.width || !f.width) return done();
  if (r.bottom < ph.top + 8 || r.top > ph.bottom - 8) {
    /* 元のペダルが画面の外にあるときは、寄らずにふわっと切り替える */
    const fd = stage.animate([{opacity: 0}, {opacity: 1}], {duration: 150, fill: 'both', direction: dir > 0 ? 'normal' : 'reverse'});
    let over = false;
    const end = () => { if (over) return; over = true; done(); fd.cancel(); };
    fd.onfinish = end; setTimeout(end, 320);
    return;
  }
  const small = `translate(${(r.left - f.left).toFixed(1)}px, ${(r.top - f.top).toFixed(1)}px) scale(${(r.width / f.width).toFixed(4)}, ${(r.height / f.height).toFixed(4)})`;
  const o = {duration: dir > 0 ? 360 : 240, easing: dir > 0 ? 'cubic-bezier(.22,.72,.2,1)' : 'cubic-bezier(.5,0,.85,.45)', fill: 'both', direction: dir > 0 ? 'normal' : 'reverse'};
  const anims = [
    pedal.animate([{transform: small}, {transform: 'translate(0px, 0px) scale(1, 1)'}], o),
    pin.animate([{opacity: 0}, {opacity: 0, offset: 0.3}, {opacity: 1}], o),
    bar.animate([{opacity: 0}, {opacity: 1}], o),
    backdrop.animate([{opacity: 0}, {opacity: 1}], o)
  ];
  /* 画面が裏に回るなどして動きが終わらなかったときも、必ず先へ進める */
  let over = false;
  const end = () => { if (over) return; over = true; done(); anims.forEach((x) => x.cancel()); };
  anims[0].onfinish = end; setTimeout(end, o.duration + 200);
}
function shell(a) {
  pedal.style.setProperty('--c', a.c); pedal.style.setProperty('--i', ink(a.c));
  pedal.className = 'pedal ' + (lum(a.c) > 0.55 ? 'on-light' : 'on-dark') + (lum(a.c) < 0.27 ? ' on-black' : '');
  pmodel.textContent = a.model; pname.textContent = a.name; pbody.innerHTML = ''; pfoot.innerHTML = ''; toastEl.textContent = ''; lamp(false);
}
function openApp(id, src) {
  const a = byId[id]; if (!a || !a.live || !VIEWS[id]) return showHome();
  if (busy) return;
  closeSheet(); leaveView(); current = id;
  if (lastSrc) lastSrc.style.visibility = '';
  lastSrc = src || (pbOf[id] && $('.mini', pbOf[id])) || null;
  if (leaf) leaf.hidden = leaf.dataset.id !== id;
  document.title = leaf && !leaf.hidden ? TITLE : `${a.name}｜音具箱`;
  shell(a); stage.hidden = false; scroller.scrollTop = 0;
  cleanup = VIEWS[id](pbody, pfoot, a) || null;
  fit();
  if (src) { busy = true; zoom(1, src, () => { busy = false; }); }
  if (lastSrc) lastSrc.style.visibility = 'hidden';
}
function showHome() { leaveView(); current = null; document.title = '音具箱｜ミュージシャンの道具箱'; stage.hidden = true; if (lastSrc) lastSrc.style.visibility = ''; boardMarks(); boardState(); }
/* 1 ペダル＝1 つの番地。開いたり戻ったりしたら、番地も合わせる（使えない環境では、番地はそのまま） */
const urlOf = (id) => ROOT + (id ? id + '/' : '');
function setUrl(id, replace) { try { if (location.href !== urlOf(id)) history[replace ? 'replaceState' : 'pushState'](null, '', urlOf(id)); } catch (e) { /* 番地が変わらなくても使える */ } }
/* いまの番地が指す道具。前の形（#setlist）のリンクも、そのまま使える */
function idHere() {
  const old = location.hash.slice(1); if (byId[old]) return old;
  const path = location.href.split(/[?#]/)[0]; if (!path.startsWith(ROOT)) return '';
  const id = path.slice(ROOT.length).split('/')[0]; return byId[id] ? id : '';
}
function go(id, src) { if (busy) return; openApp(id, src); setUrl(id); }
function goHome() {
  if (!current || busy) return;
  closeSheet(); leaveView();
  const src = lastSrc;
  busy = true;
  zoom(-1, src, () => { busy = false; showHome(); });
  setUrl('');
}
function route() {
  const id = idHere();
  if (id) { if (current !== id) openApp(id); if (byId[location.hash.slice(1)]) setUrl(id, true); } else if (current && !busy) showHome();
}
window.addEventListener('popstate', route);
window.addEventListener('hashchange', route);
window.addEventListener('resize', () => { if (current) fit(); });
$('#back').addEventListener('click', goHome);
$('#man').addEventListener('click', () => { if (current) openManual(byId[current]); });
clockBtn.addEventListener('click', () => go('tempo', pbOf.tempo && $('.mini', pbOf.tempo)));
$('#board-man').addEventListener('click', openBoardManual);
allOff.addEventListener('click', () => { Metro.stop(); Drone.stop(); Timer.pause(); });
$('#phone').addEventListener('click', (e) => {
  /* 別のタブで開く操作（Ctrl・⌘・Shift）は、ふつうのリンクとして動かす */
  const b = e.target.closest('.pb,[data-go]'); if (!b || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const id = b.dataset.id || b.dataset.go;
  if (id === 'home') { e.preventDefault(); goHome(); } else if (byId[id]) { e.preventDefault(); go(id, b.dataset.id ? $('.mini', b) : null); }
});
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!sheet.hidden) closeSheet(); else if (current) goHome(); });

/* ---------- メトロノーム ---------- */
VIEWS.metronome = (B, F) => {
  const d = store.get('metro', {}) || {};
  const s = {beats: clamp(Math.round(num(d.beats, 4)), 2, 7), sub: clamp(Math.round(num(d.sub, 1)), 1, 4), accent: d.accent !== false};
  if (Metro.running && Metro.owner !== 'metronome') Metro.stop();
  Object.assign(Metro, {bpm: Clock.bpm, beats: s.beats, sub: s.sub, accent: s.accent});
  const seg = h('button', {class: 'seg', id: 'm-bpm', type: 'button', style: '--h:62px', 'aria-label': 'テンポを数字で入れる'});
  const leds = h('div', {class: 'steps', id: 'm-leds', 'aria-hidden': 'true'});
  const save = () => store.set('metro', s);
  const drawLeds = () => { leds.innerHTML = Array.from({length: s.beats}, (_, i) => `<i class="${i === 0 ? 'first' : ''}"></i>`).join(''); };
  let tempo = null;
  const setBpm = (v, fromKnob) => { Clock.set(v); setSeg(seg, pad(Clock.bpm, 3)); if (!fromKnob && tempo) tempo.set(Clock.bpm); };
  tempo = makeKnob({id: 'm-tempo', label: 'テンポ', size: 'l', min: 30, max: 260, step: 1, value: Clock.bpm, travel: 300, showValue: false, pm: true, onInput: (v) => setBpm(v, true)});
  const beats = makeKnob({id: 'm-beats', label: '拍子', size: 'm', options: [2, 3, 4, 5, 6, 7].map((n) => [n, String(n)]), value: s.beats, onInput: (v) => { s.beats = Number(v); Metro.beats = s.beats; drawLeds(); save(); }});
  const sub = makeKnob({id: 'm-sub', label: '刻み', size: 'm', stepAngle: 40, options: [[1, 'なし'], [2, '8分'], [3, '3連'], [4, '16分']], value: s.sub, onInput: (v) => { s.sub = Number(v); Metro.sub = s.sub; Metro._sub = 0; save(); }});
  const acc = makeToggle({id: 'm-accent', label: '1拍目', options: [[1, '強'], [0, '並']], value: s.accent ? 1 : 0, onInput: (v) => { s.accent = !!Number(v); Metro.accent = s.accent; save(); }});
  const show = () => { goBtn.setLabel(Metro.running ? 'STOP' : 'START'); lamp(Metro.running); if (!Metro.running) $$('i', leds).forEach((x) => x.classList.remove('on')); };
  const goBtn = makeFoot({id: 'm-go', label: 'START', size: 100, onPress: () => {
    if (Metro.running) Metro.stop();
    else { try { Metro.start('metronome'); } catch (e) { toast(SOUND_HELP); } }
    show();
  }});
  const tap = makeFoot({id: 'm-tap', label: 'TAP', size: 66, fast: true, onPress: () => { const v = Tap.tap(); if (v) setBpm(v); }});
  seg.addEventListener('click', async () => { const v = await askNumber({title: 'テンポ', value: Clock.bpm, min: 30, max: 260, unit: 'BPM'}); if (v != null) setBpm(v); });
  Metro.onBeat = (b) => { $$('i', leds).forEach((x, i) => x.classList.toggle('on', i === b)); };
  B.append(h('div', {class: 'win colw'}, seg, leds, h('span', {class: 'unit', text: 'BPM'})), h('div', {class: 'row'}, beats.el, acc.el, sub.el), h('div', {class: 'row'}, tempo.el));
  F.append(tap, goBtn);
  drawLeds(); setSeg(seg, pad(Clock.bpm, 3)); Tap.reset(); show();
  /* 閉じても止めない。ボードに戻っても鳴り続け、小さいペダルのランプが拍で光る */
  return () => { Metro.onBeat = null; };
};

/* ---------- テンポ計測 ---------- */
VIEWS.tempo = (B, F) => {
  const seg = h('div', {class: 'seg', id: 't-bpm', role: 'img', style: '--h:84px'});
  const info = h('div', {class: 'lcd', id: 't-info'});
  let n = 0, t0 = 0;
  const idle = () => { setSeg(seg, '---', 'まだ計っていません'); info.innerHTML = `曲に合わせて 4回以上ふむ<small>いまのボードのテンポ ♩=${Clock.bpm}</small>`; n = 0; Tap.reset(); lamp(false); };
  const pad1 = makeFoot({id: 't-pad', label: 'TAP', size: 150, fast: true, onPress: () => {
    const now = performance.now(); if (now - t0 > 2000) n = 0; t0 = now; n += 1;
    const v = Tap.tap();
    lamp(true); setTimeout(() => lamp(false), 80);
    if (v) { Clock.set(v); setSeg(seg, pad(v, 3), `${v} BPM`); info.innerHTML = `${Math.min(n, 9)}回の平均<small>ボードのテンポに入りました ♩=${v}</small>`; }
    else info.innerHTML = 'そのまま続けてふむ<small>2秒あくと数え直し</small>';
  }});
  B.append(h('div', {class: 'win'}, seg, h('span', {class: 'unit', text: 'BPM'})), info);
  F.append(makeBtn({id: 't-reset', label: 'リセット', onPress: idle}), pad1, makeBtn({id: 't-open', label: '鳴らす', aria: 'この速さでメトロノームを開く', onPress: () => go('metronome')}));
  idle();
};

/* ---------- セットリスト ---------- */
VIEWS.setlist = (B, F) => {
  const sample = () => ({limit: 30, items: [{t: '1曲目（例）', s: 270, k: 'song'}, {t: '2曲目（例）', s: 245, k: 'song'}, {t: 'MC', s: 120, k: 'mc'}, {t: '3曲目（例）', s: 310, k: 'song'}, {t: '4曲目（例）', s: 285, k: 'song'}, {t: '5曲目（例）', s: 330, k: 'song'}]});
  let s = store.get('setlist', sample());
  if (!s || !Array.isArray(s.items)) s = sample();
  let sel = -1;
  const segTotal = h('div', {class: 'seg', id: 's-total', role: 'img', style: '--h:34px'});
  const segDiff = h('div', {class: 'seg green', id: 's-diff', role: 'img', style: '--h:34px'});
  const unitDiff = h('span', {class: 'unit', id: 's-diff-unit', text: 'のこり'});
  let limit = null;
  const rows = h('ol', {id: 's-rows'});
  const total = () => s.items.reduce((a, x) => a + x.s, 0);
  const summary = () => {
    const tot = total(), d = Math.max(0, num(s.limit)) * 60 - tot;
    setSeg(segTotal, pad(fmtTime(tot), 5), `合計 ${fmtTime(tot)}`);
    setSeg(segDiff, pad((d < 0 ? '-' : '') + fmtTime(Math.abs(d)), 5), d < 0 ? `${fmtTime(-d)} オーバー` : `のこり ${fmtTime(d)}`);
    segDiff.classList.toggle('green', d >= 0); segDiff.dataset.over = String(d < 0); unitDiff.textContent = d < 0 ? 'オーバー' : 'のこり';
    lamp(d < 0); store.set('setlist', s);
  };
  const mark = () => { $$('li', rows).forEach((li, i) => li.classList.toggle('sel', i === sel)); };
  const render = () => {
    let n = 0;
    rows.innerHTML = s.items.map((x, i) => {
      const no = x.k === 'mc' ? 'MC' : String(++n);
      return `<li data-i="${i}"><span class="no">${no}</span><input type="text" class="t" id="s-t-${i}" value="${esc(x.t)}" aria-label="${no === 'MC' ? 'MC のメモ' : no + '曲目の曲名'}"><input type="text" class="d" id="s-d-${i}" inputmode="decimal" value="${fmtTime(x.s)}" aria-label="時間"></li>`;
    }).join('');
    mark(); summary();
  };
  rows.addEventListener('input', (e) => { const li = e.target.closest('li'); if (!li) return; const x = s.items[Number(li.dataset.i)]; if (e.target.classList.contains('t')) x.t = e.target.value; if (e.target.classList.contains('d')) x.s = parseTime(e.target.value); summary(); });
  rows.addEventListener('change', (e) => { if (e.target.classList.contains('d')) { const li = e.target.closest('li'); e.target.value = fmtTime(s.items[Number(li.dataset.i)].s); } });
  rows.addEventListener('focusin', (e) => { const li = e.target.closest('li'); if (li) { sel = Number(li.dataset.i); mark(); } });
  rows.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) { sel = Number(li.dataset.i); mark(); } });
  const need = () => { if (sel < 0 || sel >= s.items.length) { toast('動かす行を、先に押して選んでください。'); return false; } return true; };
  const move = (d) => { if (!need()) return; const j = sel + d; if (j < 0 || j >= s.items.length) return; [s.items[sel], s.items[j]] = [s.items[j], s.items[sel]]; sel = j; render(); };
  limit = makeKnob({id: 's-limit', label: '持ち時間', size: 's', min: 5, max: 120, step: 5, value: s.limit, unit: '分', fmt: (v) => `${v}分`, onInput: (v) => { s.limit = v; summary(); }});
  const paper = h('div', {class: 'paper'}, rows);
  B.append(h('div', {class: 'row', style: 'gap:14px'}, h('div', {class: 'win lab'}, h('span', {class: 'unit', text: '合計'}), segTotal), h('div', {class: 'win lab'}, unitDiff, segDiff)), paper,
    h('div', {class: 'row'}, makeBtn({id: 's-up', label: '上へ', onPress: () => move(-1)}), makeBtn({id: 's-down', label: '下へ', onPress: () => move(1)}),
      makeBtn({id: 's-del', label: '消す', onPress: () => { if (!need()) return; s.items.splice(sel, 1); sel = Math.min(sel, s.items.length - 1); render(); }}), limit.el,
      makeBtn({id: 's-copy', label: 'コピー', onPress: () => {
        let n = 0;
        const body = s.items.map((x) => (x.k === 'mc' ? `MC ${x.t && x.t !== 'MC' ? x.t + ' ' : ''}${fmtTime(x.s)}` : `${++n}. ${x.t || '（曲名なし）'} ${fmtTime(x.s)}`)).join('\n');
        copyText(`セットリスト（持ち時間 ${num(s.limit)}分／合計 ${fmtTime(total())}）\n${body}`, 'コピーしました。LINE やメールに貼れます。');
      }})));
  F.append(makeFoot({id: 's-mc', label: 'MC を足す', size: 66, onPress: () => { s.items.push({t: 'MC', s: 120, k: 'mc'}); sel = s.items.length - 1; render(); rows.scrollTop = rows.scrollHeight; }}),
    makeBtn({id: 's-reset', label: '例に戻す', onPress: () => { s = sample(); sel = -1; limit.set(s.limit); render(); }}),
    makeFoot({id: 's-add', label: '曲を足す', size: 96, onPress: () => { s.items.push({t: '', s: 240, k: 'song'}); sel = s.items.length - 1; render(); rows.scrollTop = rows.scrollHeight; const last = $(`#s-t-${sel}`, rows); if (last) last.focus({preventScroll: true}); }}));
  render();
};

/* ---------- 移調・カポ ---------- */
VIEWS.capo = (B, F) => {
  const PC = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
  const SH = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], FL = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const CH = /^([A-G])([#♯b♭]?)((?:maj|min|dim|aug|sus|add|omit|m|M|\+|-|°|ø|Δ|\d|[#♯b♭]|\(|\)|,)*)(?:\/([A-G])([#♯b♭]?))?$/;
  const pcOf = (l, acc) => (PC[l] + (acc === '#' || acc === '♯' ? 1 : acc === 'b' || acc === '♭' ? -1 : 0) + 12) % 12;
  const shiftChord = (tok, n, flat) => {
    const m = CH.exec(tok); if (!m) return null;
    const names = flat ? FL : SH, r = (pcOf(m[1], m[2]) + n + 120) % 12;
    return {text: names[r] + m[3] + (m[4] ? '/' + names[(pcOf(m[4], m[5]) + n + 120) % 12] : ''), root: r, suf: m[3]};
  };
  const shiftText = (text, n, flat) => {
    const chords = [];
    const out = text.split(/(\s+|\|)/).map((tok) => { if (!tok || /^\s+$/.test(tok) || tok === '|') return tok; const r = shiftChord(tok, n, flat); if (!r) return tok; chords.push(r); return r.text; }).join('');
    return {out, chords};
  };
  const easy = (c) => { if (/dim|aug|°|ø|\+/.test(c.suf)) return false; return /^m(?!aj)/.test(c.suf) ? [9, 2, 4].includes(c.root) : [0, 2, 4, 7, 9].includes(c.root); };
  const s = store.get('capo', {src: 'C  G  Am  F', shift: 0, flat: false});
  const input = h('textarea', {id: 'k-in', rows: '2', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'コード進行'});
  input.value = s.src;
  const out = h('div', {id: 'k-out', class: 'big', 'aria-live': 'polite'}), list = h('div', {id: 'k-capo'});
  const paint = () => {
    const res = shiftText(s.src, s.shift, s.flat);
    out.textContent = res.out.trim() ? res.out.replace(/[ \t]+/g, ' ').trim() : '';
    out.dataset.raw = res.out;
    if (!res.chords.length) list.innerHTML = '<small>コードを入れると、カポの候補が出ます</small>';
    else {
      const o = [];
      for (let n = 0; n <= 7; n++) { const r = shiftText(s.src, s.shift - n, s.flat); o.push({n, text: r.out.replace(/\s+/g, ' ').trim(), score: r.chords.filter(easy).length, all: r.chords.length}); }
      o.sort((a, b) => b.score - a.score || a.n - b.n);
      list.innerHTML = o.slice(0, 3).map((x) => `<div class="cl"><b>${x.n === 0 ? 'カポなし' : 'カポ' + x.n}</b> ${esc(x.text)} <small style="display:inline">開放${x.score}/${x.all}</small></div>`).join('');
    }
    store.set('capo', s);
  };
  input.addEventListener('input', () => { s.src = input.value; paint(); });
  const shift = makeKnob({id: 'k-shift', label: '半音', size: 'x', options: Array.from({length: 13}, (_, i) => [i - 6, i - 6 === 0 ? '0' : (i - 6 > 0 ? '+' : '−') + Math.abs(i - 6)]), value: s.shift, onInput: (v) => { s.shift = Number(v); paint(); }});
  const acc = makeToggle({id: 'k-acc', label: '書き方', options: [['sharp', '♯'], ['flat', '♭']], value: s.flat ? 'flat' : 'sharp', onInput: (v) => { s.flat = v === 'flat'; paint(); }});
  B.append(h('div', {class: 'lcd'}, h('small', {text: 'コード進行を入れる（例が入っています）'}), input), h('div', {class: 'lcd'}, h('small', {text: '動かしたあと'}), out, h('hr'), list), h('div', {class: 'row'}, shift.el, acc.el));
  F.append(makeFoot({id: 'k-copy', label: 'コピー', size: 92, onPress: () => copyText(out.dataset.raw || '', 'コピーしました。')}));
  paint();
};

/* ---------- ノーミス+5 ---------- */
VIEWS.nomiss = (B, F) => {
  const fresh = () => ({cur: 70, goal: 120, streak: 0, path: [70], done: false, click: false});
  let s = store.get('nomiss', fresh());
  if (!s || !Array.isArray(s.path)) s = fresh();
  s.click = false;
  if (Metro.running) { Metro.stop(); toast('メトロノームを止めました。ここでは、このペダルのクリックを使います。'); }
  const seg = h('div', {class: 'seg', id: 'n-bpm', role: 'img', style: '--h:58px'});
  const lamps = h('div', {class: 'lamps', id: 'n-streak'}, [0, 1, 2].map(() => h('i', {class: 'lamp green'})));
  const info = h('div', {class: 'lcd', id: 'n-info'});
  let cur = null, goal = null;
  const paint = () => {
    setSeg(seg, pad(s.cur, 3), `${s.cur} BPM`);
    $$('i', lamps).forEach((d, i) => d.classList.toggle('on', i < s.streak));
    const msg = s.done ? '目標のテンポで3回。合格です' : `あと${3 - s.streak}回で ${s.cur >= s.goal ? '合格' : '+5'}`;
    info.innerHTML = `<span id="n-msg">${msg}</span><small id="n-path">${s.path.slice(-8).join(' → ')}</small>`;
    if (cur) cur.set(s.cur); if (goal) goal.set(s.goal);
    if (Metro.running && Metro.owner === 'nomiss') Metro.bpm = s.cur;
    store.set('nomiss', s);
  };
  const move = (v) => { v = clamp(Math.round(v), 40, 260); if (v !== s.cur) { s.cur = v; s.path.push(v); } };
  cur = makeKnob({id: 'n-cur', label: 'いま', size: 'm', min: 40, max: 260, step: 5, value: s.cur, onInput: (v) => { s.done = false; s.streak = 0; move(v); paint(); }});
  goal = makeKnob({id: 'n-goal', label: '目標', size: 'm', min: 40, max: 260, step: 5, value: s.goal, onInput: (v) => { s.goal = clamp(Math.round(v), 40, 260); s.done = false; if (s.streak > 2) s.streak = 0; paint(); }});
  const click = makeToggle({id: 'n-click', label: 'クリック', options: [[1, '入'], [0, '切']], value: 0, onInput: (v) => {
    if (!Number(v)) { Metro.stop(); lamp(false); return; }
    try { Metro.stop(); Object.assign(Metro, {bpm: s.cur, beats: 4, sub: 1, accent: true}); Metro.start('nomiss'); lamp(true); } catch (e) { toast(SOUND_HELP); click.set(0); }
  }});
  B.append(h('div', {class: 'win colw'}, seg, lamps, h('span', {class: 'unit', text: 'BPM'})), info, h('div', {class: 'row'}, cur.el, click.el, goal.el));
  F.append(makeFoot({id: 'n-ng', label: '× ミス', size: 84, onPress: () => { s.done = false; s.streak = 0; move(s.cur - 5); paint(); }}),
    makeBtn({id: 'n-reset', label: 'やり直す', onPress: () => { const g = s.goal; s = fresh(); s.goal = g; paint(); }}),
    makeFoot({id: 'n-ok', label: '○ ノーミス', size: 84, onPress: () => {
      if (s.done) return;
      s.streak += 1;
      if (s.streak >= 3) { if (s.cur >= s.goal) { s.done = true; s.streak = 3; } else { move(Math.min(s.goal, s.cur + 5)); s.streak = 0; } }
      paint();
    }}));
  paint();
  /* このペダルのクリックは、ここを離れたら止める（テンポがボードのテンポと別なので） */
  return () => { if (Metro.owner === 'nomiss') Metro.stop(); };
};

/* ---------- 基準音 ---------- */
VIEWS.drone = (B, F) => {
  const s = Drone.s;
  const seg = h('div', {class: 'seg', id: 'd-hz', role: 'img', style: '--h:52px'}), name = h('span', {class: 'wtext', id: 'd-name'});
  const apply = () => { const f = Drone.freq(); setSeg(seg, pad(f.toFixed(1), 6), `${f.toFixed(1)} ヘルツ`); name.textContent = `${Drone.name()}  A=${s.a4}`; Drone.apply(); };
  const pc = makeKnob({id: 'd-pc', label: '音', size: 'xl', options: NOTE12.map((n, i) => [i, n]), value: s.pc, onInput: (v) => { s.pc = Number(v); apply(); }});
  const oct = makeKnob({id: 'd-oct', label: '高さ', size: 'm', stepAngle: 40, options: [2, 3, 4, 5].map((n) => [n, String(n)]), value: s.oct, onInput: (v) => { s.oct = Number(v); apply(); }});
  const a4 = makeKnob({id: 'd-a4', label: '基準 A', size: 's', min: 430, max: 450, step: 1, value: s.a4, unit: 'Hz', onInput: (v) => { s.a4 = v; apply(); }});
  const stack = makeToggle({id: 'd-stack', label: '重ねる', options: [[2, '和音'], [1, '5度'], [0, 'なし']], value: s.stack, onInput: (v) => { s.stack = Number(v); apply(); }});
  const show = () => { goBtn.setLabel(Drone.on ? 'OFF' : 'ON'); lamp(Drone.on); };
  const goBtn = makeFoot({id: 'd-go', label: 'ON', size: 100, onPress: () => {
    if (Drone.on) Drone.stop();
    else { try { Drone.start(); } catch (e) { toast(SOUND_HELP); } }
    show();
  }});
  B.append(h('div', {class: 'win colw'}, seg, name, h('span', {class: 'unit', text: 'Hz'})), h('div', {class: 'row'}, pc.el), h('div', {class: 'row'}, oct.el, a4.el, stack.el));
  F.append(goBtn);
  apply(); show();
  /* 閉じても止めない。鳴らしたまま、ほかのペダルを使える */
};

/* ---------- コードチェンジ ---------- */
VIEWS.chordchange = (B, F) => {
  const s = store.get('chordchange', {a: 'C', b: 'G', best: {}});
  const aIn = h('input', {class: 'tapein y', id: 'c-a', type: 'text', maxlength: '6', autocapitalize: 'characters', autocomplete: 'off', 'aria-label': '1つめのコード'});
  const bIn = h('input', {class: 'tapein y b', id: 'c-b', type: 'text', maxlength: '6', autocapitalize: 'characters', autocomplete: 'off', 'aria-label': '2つめのコード'});
  aIn.value = s.a; bIn.value = s.b;
  const segN = h('div', {class: 'seg', id: 'c-count', role: 'img', style: '--h:56px'}), segT = h('div', {class: 'seg', id: 'c-left', role: 'img', style: '--h:56px'});
  const info = h('div', {class: 'lcd', id: 'c-note'});
  let running = false, count = 0, endAt = 0, timer = 0, lockUntil = 0, blink = 0;
  const key = () => [aIn.value.trim() || 'A', bIn.value.trim() || 'B'].sort().join('⇄');
  const idle = (msg) => { const b = s.best[key()]; info.innerHTML = `${msg || 'スイッチをふむと60秒スタート'}<small id="c-best">${b ? `この組み合わせの自己ベスト ${b}回` : 'この組み合わせはまだ記録なし'}</small>`; };
  const finish = () => {
    running = false; lockUntil = performance.now() + 1500; clearInterval(timer); clearInterval(blink); lamp(false);
    setSeg(segT, ' 0', '残り 0 秒'); foot.setLabel('もう1回');
    const k = key(), prev = s.best[k] || 0; let msg;
    if (count > prev) { s.best[k] = count; msg = prev ? `自己ベスト更新 ${prev}回 → ${count}回` : `${count}回。これが最初の記録`; } else msg = `${count}回。自己ベストは${prev}回`;
    s.a = aIn.value.trim() || s.a; s.b = bIn.value.trim() || s.b; store.set('chordchange', s); idle(msg);
    try { if (AC && AC.state === 'running') { blip(AC.currentTime, 1046.5, 0.5, 0.25); blip(AC.currentTime + 0.3, 1568, 0.5, 0.4); } } catch (e) { /* 音なしで終わる */ }
    keepAwake('cc', false);
  };
  const begin = () => {
    running = true; count = 0; setSeg(segN, ' 0', '0 回'); endAt = performance.now() + 60000; foot.setLabel('替えたらふむ');
    info.innerHTML = 'きれいに鳴るたびに1回ふむ<small id="c-best">60秒間</small>'; keepAwake('cc', true);
    let on = false; blink = setInterval(() => { on = !on; lamp(on); }, 500);
    timer = setInterval(() => { const left = Math.ceil((endAt - performance.now()) / 1000); if (left <= 0) finish(); else setSeg(segT, pad(left, 2), `残り ${left} 秒`); }, 100);
  };
  const foot = makeFoot({id: 'c-pad', label: 'START', size: 150, fast: true, onClick: () => { try { audio(); } catch (e) { /* 終わりの合図が鳴らないだけ */ } }, onPress: () => {
    if (running) { count += 1; setSeg(segN, pad(count, 2), `${count} 回`); return; }
    if (performance.now() > lockUntil) begin();
  }});
  aIn.addEventListener('input', () => { if (!running) idle(); }); bIn.addEventListener('input', () => { if (!running) idle(); });
  B.append(h('div', {class: 'row'}, h('span', {class: 'tapewrap'}, aIn), h('span', {class: 'swap', text: '⇄', 'aria-hidden': 'true'}), h('span', {class: 'tapewrap'}, bIn)),
    h('div', {class: 'row'}, h('div', {class: 'win'}, segN, h('span', {class: 'unit', text: '回'})), h('div', {class: 'win'}, segT, h('span', {class: 'unit', text: '秒'}))), info);
  F.append(foot);
  setSeg(segN, ' 0', '0 回'); setSeg(segT, '60', '残り 60 秒'); idle();
  return () => { clearInterval(timer); clearInterval(blink); keepAwake('cc', false); };
};

/* ---------- スケール指板 ---------- */
VIEWS.fretboard = (B, F) => {
  const SH = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], FL = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const DEG = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
  const INST = {guitar: ['ギター', [64, 59, 55, 50, 45, 40]], bass: ['ベース', [43, 38, 33, 28]], uke: ['ウクレレ', [69, 64, 60, 67]]};
  const SCALES = [['major', 'メジャー', [0, 2, 4, 5, 7, 9, 11]], ['minor', 'ナチュラルマイナー', [0, 2, 3, 5, 7, 8, 10]], ['majp', 'メジャーペンタ', [0, 2, 4, 7, 9]], ['minp', 'マイナーペンタ', [0, 3, 5, 7, 10]], ['blues', 'ブルース', [0, 3, 5, 6, 7, 10]], ['dorian', 'ドリアン', [0, 2, 3, 5, 7, 9, 10]], ['mixo', 'ミクソリディアン', [0, 2, 4, 5, 7, 9, 10]]];
  const s = store.get('fretboard', {inst: 'guitar', root: 9, scale: 'minp', label: 'name'});
  if (!INST[s.inst]) s.inst = 'guitar';
  let si = Math.max(0, SCALES.findIndex((x) => x[0] === s.scale));
  const box = h('div', {class: 'fb', id: 'f-box', tabindex: '0', 'aria-label': '指板の図。横に動かせます'}), info = h('div', {class: 'lcd grow', id: 'f-notes'});
  const names = () => ([5, 10, 3, 8, 1].includes(s.root) ? FL : SH);
  const draw = () => {
    const strings = INST[s.inst][1], set = SCALES[si][2], nm = names();
    const FW = 42, X0 = 40, GAP = 21, Y0 = 20, W = X0 + 12 * FW + 12, H = Y0 + (strings.length - 1) * GAP + 36, yMid = Y0 + (strings.length - 1) * GAP / 2;
    const fx = (n) => (n === 0 ? 18 : X0 + (n - 0.5) * FW);
    let g = `<rect x="${X0}" y="${Y0 - 11}" width="${12 * FW}" height="${(strings.length - 1) * GAP + 22}" fill="#2A1F18"/>`;
    [3, 5, 7, 9].forEach((n) => { g += `<circle cx="${fx(n)}" cy="${yMid}" r="4.5" fill="#54443A"/>`; });
    g += `<circle cx="${fx(12)}" cy="${yMid - GAP}" r="4.5" fill="#54443A"/><circle cx="${fx(12)}" cy="${yMid + GAP}" r="4.5" fill="#54443A"/>`;
    for (let n = 1; n <= 12; n++) g += `<line x1="${X0 + n * FW}" y1="${Y0 - 11}" x2="${X0 + n * FW}" y2="${Y0 + (strings.length - 1) * GAP + 11}" stroke="#9A9EA8" stroke-width="2"/>`;
    g += `<rect x="${X0 - 4}" y="${Y0 - 11}" width="5" height="${(strings.length - 1) * GAP + 22}" fill="#EDE6CF"/>`;
    strings.forEach((open, i) => { g += `<line class="str" x1="${X0}" y1="${Y0 + i * GAP}" x2="${W - 12}" y2="${Y0 + i * GAP}" stroke="#C9CCD6" stroke-width="${1 + i * 0.35}"/>`; });
    for (let n = 1; n <= 12; n++) g += `<text x="${fx(n)}" y="${H - 7}" text-anchor="middle" font-size="10" fill="#A3A6B4">${n}</text>`;
    strings.forEach((open, i) => {
      for (let n = 0; n <= 12; n++) {
        const midi = open + n, rel = ((midi - s.root) % 12 + 12) % 12;
        if (!set.includes(rel)) continue;
        const isRoot = rel === 0, label = s.label === 'deg' ? DEG[rel] : nm[midi % 12];
        g += `<g class="nd" data-midi="${midi}"><circle cx="${fx(n)}" cy="${Y0 + i * GAP}" r="9.5" fill="${isRoot ? '#FF3B30' : '#EDE6CF'}" stroke="#0D0E13" stroke-width="1.5"/><text x="${fx(n)}" y="${Y0 + i * GAP + 3.4}" text-anchor="middle" font-size="${label.length > 1 ? 8.5 : 10}" font-weight="700" fill="${isRoot ? '#FFF6E0' : '#1C1C22'}" pointer-events="none">${label}</text></g>`;
      }
    });
    box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${nm[s.root]} ${SCALES[si][1]} の指板">${g}</svg>`;
    info.innerHTML = `<span id="f-scale">${nm[s.root]} ${SCALES[si][1]}</span><small id="f-tones">${set.map((d) => nm[(s.root + d) % 12]).join(' ')}</small>`;
    s.scale = SCALES[si][0]; store.set('fretboard', s);
  };
  box.addEventListener('click', (e) => { const nd = e.target.closest('.nd'); if (!nd) return; try { pluck(Number(nd.dataset.midi)); } catch (err) { toast(SOUND_HELP); } });
  const root = makeKnob({id: 'f-root', label: 'ルート', size: 'x', options: FL.map((n, i) => [i, n]), value: s.root, onInput: (v) => { s.root = Number(v); draw(); }});
  const inst = makeToggle({id: 'f-inst', label: '楽器', options: [['guitar', 'ギター'], ['bass', 'ベース'], ['uke', 'ウクレレ']], value: s.inst, onInput: (v) => { s.inst = v; draw(); }});
  const lab = makeToggle({id: 'f-label', label: '丸の中', options: [['name', '音名'], ['deg', '度数']], value: s.label, onInput: (v) => { s.label = v; draw(); }});
  const step = (d) => { si = (si + d + SCALES.length) % SCALES.length; draw(); };
  B.append(box, h('div', {class: 'row'}, makeBtn({id: 'f-prev', label: '◀', aria: '前のスケール', onPress: () => step(-1)}), info, makeBtn({id: 'f-next', label: '▶', aria: '次のスケール', onPress: () => step(1)})),
    h('div', {class: 'row'}, root.el, h('div', {class: 'col'}, inst.el, lab.el)));
  F.append(makeFoot({id: 'f-play', label: '鳴らす', size: 92, onPress: () => {
    try { const ac = audio(), base = 52 + ((s.root - 4 + 12) % 12), t0 = ac.currentTime + 0.03; SCALES[si][2].concat(12).forEach((d, i) => pluckAt(base + d, t0 + i * 0.24)); } catch (e) { toast(SOUND_HELP); }
  }}));
  draw();
};

/* ---------- 音名変換 ---------- */
VIEWS.notenames = (B, F) => {
  const NN = [
    {en: ['C'], it: ['ド'], de: [['C', 'ツェー']], jp: ['ハ']},
    {en: ['C♯', 'D♭'], it: ['ド♯', 'レ♭'], de: [['Cis', 'チス'], ['Des', 'デス']], jp: ['嬰ハ', '変ニ']},
    {en: ['D'], it: ['レ'], de: [['D', 'デー']], jp: ['ニ']},
    {en: ['D♯', 'E♭'], it: ['レ♯', 'ミ♭'], de: [['Dis', 'ディス'], ['Es', 'エス']], jp: ['嬰ニ', '変ホ']},
    {en: ['E'], it: ['ミ'], de: [['E', 'エー']], jp: ['ホ']},
    {en: ['F'], it: ['ファ'], de: [['F', 'エフ']], jp: ['ヘ']},
    {en: ['F♯', 'G♭'], it: ['ファ♯', 'ソ♭'], de: [['Fis', 'フィス'], ['Ges', 'ゲス']], jp: ['嬰ヘ', '変ト']},
    {en: ['G'], it: ['ソ'], de: [['G', 'ゲー']], jp: ['ト']},
    {en: ['G♯', 'A♭'], it: ['ソ♯', 'ラ♭'], de: [['Gis', 'ギス'], ['As', 'アス']], jp: ['嬰ト', '変イ']},
    {en: ['A'], it: ['ラ'], de: [['A', 'アー']], jp: ['イ']},
    {en: ['A♯', 'B♭'], it: ['ラ♯', 'シ♭'], de: [['Ais', 'アイス'], ['B', 'ベー']], jp: ['嬰イ', '変ロ']},
    {en: ['B'], it: ['シ'], de: [['H', 'ハー']], jp: ['ロ']}
  ];
  let pc = store.get('notenames', 10);
  if (!(pc >= 0 && pc < 12)) pc = 10;
  const lcd = h('div', {class: 'lcd', id: 'nn-lcd'});
  const paint = () => {
    const n = NN[pc];
    lcd.innerHTML = `<dl><dt>ドレミ</dt><dd>${n.it.join(' / ')}</dd><dt>英語</dt><dd>${n.en.join(' / ')}</dd><dt>ドイツ</dt><dd>${n.de.map((d) => `${d[0]}<small style="display:inline">（${d[1]}）</small>`).join(' / ')}</dd><dt>日本</dt><dd>${n.jp.join(' / ')}</dd></dl>`;
    store.set('notenames', pc);
  };
  const knob = makeKnob({id: 'nn-pc', label: '音', size: 'xl', options: NN.map((n, i) => [i, n.en[n.en.length - 1]]), value: pc, onInput: (v) => { pc = Number(v); paint(); }});
  B.append(lcd, h('div', {class: 'print', text: 'ドイツ音名の B ＝ シ♭　／　シ ＝ H'}), h('div', {class: 'row'}, knob.el));
  F.append(makeFoot({id: 'nn-play', label: '鳴らす', size: 92, onPress: () => { try { pluck(60 + pc); } catch (e) { toast(SOUND_HELP); } }}));
  paint();
};

/* ---------- ノルマ精算 ---------- */
VIEWS.norma = (B, F) => {
  const s = store.get('norma', {price: 2500, quota: 20, sold: 14, rate: 50, members: 4, other: 0});
  const yen = (n) => `${n < 0 ? '−' : n > 0 ? '+' : ''}${new Intl.NumberFormat('ja-JP').format(Math.abs(Math.round(n)))}円`;
  const seg = h('div', {class: 'seg', id: 'r-per', role: 'img', style: '--h:48px'}), lcd = h('div', {class: 'lcd', id: 'r-lcd'});
  let summary = '';
  const calc = () => {
    const price = Math.max(0, num(s.price)), quota = Math.max(0, Math.round(num(s.quota))), sold = Math.max(0, Math.round(num(s.sold)));
    const rate = clamp(num(s.rate), 0, 100), members = Math.max(1, Math.round(num(s.members, 1))), other = Math.max(0, num(s.other));
    const short = Math.max(0, quota - sold), over = Math.max(0, sold - quota);
    const pay = short * price, back = Math.floor(over * price * rate / 100), net = back - pay - other, per = Math.round(net / members);
    const unit = price * rate / 100, even = other <= 0 ? quota : unit > 0 ? quota + Math.ceil(other / unit) : null;
    setSeg(seg, pad(per, 7), `1人あたり ${yen(per)}`); seg.classList.toggle('green', per >= 0); seg.dataset.yen = yen(per);
    const state = short > 0 ? `ノルマまであと${short}枚` : over > 0 ? `ノルマを${over}枚こえた` : 'ノルマちょうど';
    lcd.innerHTML = `<b id="r-state">${state}</b><div class="two"><span>全体 <span id="r-net">${yen(net)}</span></span><span>とんとん <span id="r-even">${even === null ? '届かない' : even + '枚'}</span></span><span>自腹 ${yen(-pay)}</span><span>バック ${yen(back)}</span></div>`;
    summary = `ライブの精算\nチケット ${price}円 × ノルマ ${quota}枚／売れた ${sold}枚／バック ${rate}%\n${state}\nバンド全体 ${yen(net)}（自腹 ${yen(-pay)}・バック ${yen(back)}${other ? '・ほかの費用 ' + yen(-other) : ''}）\n1人あたり ${yen(per)}（${members}人）`;
    lamp(net < 0); store.set('norma', s);
  };
  const K = [['price', 'チケット代', 0, 10000, 100, '円'], ['quota', 'ノルマ', 0, 60, 1, '枚'], ['sold', '売れた', 0, 120, 1, '枚'], ['rate', 'バック率', 0, 100, 5, '%'], ['members', '人数', 1, 12, 1, '人'], ['other', 'ほか費用', 0, 100000, 1000, '円']];
  const knobs = K.map(([k, label, min, max, step, unit]) => makeKnob({id: 'r-' + k, label, size: 's', min, max, step, value: s[k], unit, fmt: (v) => `${new Intl.NumberFormat('ja-JP').format(v)}${unit}`, onInput: (v) => { s[k] = v; calc(); }}).el);
  B.append(h('div', {class: 'win'}, seg, h('span', {class: 'unit', text: '円／1人'})), lcd, h('div', {class: 'grid3'}, knobs));
  F.append(makeFoot({id: 'r-copy', label: 'コピー', size: 92, onPress: () => copyText(summary, 'コピーしました。メンバーに送れます。')}));
  calc();
};

/* ---------- ステージタイマー ---------- */
VIEWS.stagetimer = (B, F, a) => {
  const seg = h('div', {class: 'seg', id: 'g-left', role: 'img', style: '--h:86px'}), state = h('div', {class: 'lcd', id: 'g-state'});
  const paint = () => {
    const left = Timer.left, running = Timer.running;
    setSeg(seg, pad(fmtTime(left), 5), `残り ${fmtTime(left)}`);
    state.textContent = left <= 0 ? '時間です' : !running ? '止まっています' : left <= 60 ? 'あと1分を切りました' : left <= 300 ? 'あと5分を切りました' : '進行中';
    goBtn.setLabel(left <= 0 ? 'END' : running ? 'PAUSE' : 'START');
    lamp(running || left <= 0);
  };
  const goBtn = makeFoot({id: 'g-go', label: 'START', size: 100, onPress: () => { if (Timer.running) Timer.pause(); else Timer.start(); }});
  const mins = makeKnob({id: 'g-min', label: '持ち時間', size: 'm', min: 1, max: 180, step: 1, value: Timer.min, travel: 330, unit: '分', fmt: (v) => `${v}分`, onInput: (v) => Timer.setMin(v)});
  const dark = makeToggle({id: 'g-dark', label: 'ステージ', options: [[1, '入'], [0, '切']], value: 0, onInput: (v) => { const on = !!Number(v); pedal.classList.toggle('dim', on); pedal.style.setProperty('--c', on ? '#050505' : a.c); }});
  B.append(h('div', {class: 'win'}, seg), state, h('div', {class: 'row'}, mins.el, dark.el));
  F.append(makeFoot({id: 'g-reset', label: 'RESET', size: 66, onPress: () => Timer.setMin(Timer.min)}), goBtn);
  Timer.onChange = paint; paint();
  /* 閉じても止めない。別のペダルを開いていても進み、ボードの小さいペダルに残り時間が出る */
  return () => { Timer.onChange = null; pedal.classList.remove('dim'); };
};

/* ---------- ディレイ計算 ---------- */
VIEWS.delay = (B, F) => {
  const ROWS = [['全', '全音符', 4], ['2分', '2分音符', 2], ['付4', '付点4分', 1.5], ['4分', '4分音符', 1], ['付8', '付点8分', 0.75], ['8分', '8分音符', 0.5], ['3連', '3連8分', 1 / 3], ['16分', '16分音符', 0.25]];
  let di = clamp(Math.round(num(store.get('delay', 4), 4)), 0, ROWS.length - 1);
  const seg = h('div', {class: 'seg', id: 'y-ms', role: 'img', style: '--h:54px'}), lcd = h('div', {class: 'lcd', id: 'y-lcd'});
  let tempo = null;
  const paint = () => {
    const q = 60000 / Clock.bpm, ms = q * ROWS[di][2];
    setSeg(seg, pad(ms.toFixed(1), 7), `${ms.toFixed(1)} ミリ秒`);
    lcd.innerHTML = `<b id="y-sel">${ROWS[di][1]}</b> ♩=${Clock.bpm}　<span id="y-hz">${(1000 / ms).toFixed(2)}</span>Hz<hr><div class="two" id="y-rows">${ROWS.map((r) => `<span>${r[0]} ${(q * r[2]).toFixed(1)}</span>`).join('')}</div>`;
    store.set('delay', di);
  };
  const setBpm = (v, fromKnob) => { Clock.set(v); if (!fromKnob && tempo) tempo.set(Clock.bpm); paint(); };
  const div = makeKnob({id: 'y-div', label: '音符', size: 'x', options: ROWS.map((r, i) => [i, r[0]]), value: di, onInput: (v) => { di = Number(v); paint(); }});
  tempo = makeKnob({id: 'y-bpm', label: 'テンポ', size: 'm', min: 30, max: 260, step: 1, value: Clock.bpm, travel: 300, unit: 'BPM', onInput: (v) => setBpm(v, true)});
  B.append(h('div', {class: 'win'}, seg, h('span', {class: 'unit', text: 'ms'})), lcd, h('div', {class: 'row'}, div.el, tempo.el));
  F.append(makeFoot({id: 'y-tap', label: 'TAP', size: 100, fast: true, onPress: () => { const v = Tap.tap(); lamp(true); setTimeout(() => lamp(false), 80); if (v) setBpm(v); }}));
  Tap.reset(); paint();
};


/* ---------- あとから足したペダルで共通に使う部品 ---------- */
const segEl = (id, hgt, cls) => h('div', {class: 'seg' + (cls ? ' ' + cls : ''), id, role: 'img', style: `--h:${hgt}px`});
const winEl = (seg, unit, cls) => h('div', {class: 'win' + (cls ? ' ' + cls : '')}, seg, unit ? h('span', {class: 'unit', text: unit}) : null);
const labWin = (unit, seg) => h('div', {class: 'win lab'}, typeof unit === 'string' ? h('span', {class: 'unit', text: unit}) : unit, seg);
const lcdEl = (id, cls) => h('div', {class: 'lcd' + (cls ? ' ' + cls : ''), id});
const rowEl = (...kids) => h('div', {class: 'row'}, kids);
const yenOf = (n) => new Intl.NumberFormat('ja-JP').format(Math.round(n)) + '円';
const hzOf = (midi) => Drone.s.a4 * Math.pow(2, (midi - 69) / 12);
const noteOf = (midi) => NOTE12[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
const rnd = (n) => Math.floor(Math.random() * n);
const digits = (v) => num(String(v).replace(/[^\d.]/g, ''));
const T = {};

/* 鳴らしっぱなしの音（チューナー・音域・テスト音）。そのペダルを離れたら止める */
function makeTone() {
  let n = null;
  return {
    get on() { return !!n; },
    start(freq, type, vol) {
      const ac = audio(); this.stop();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'triangle'; o.frequency.value = freq; g.gain.value = 0;
      o.connect(g); g.connect(ac.destination); o.start();
      g.gain.setTargetAtTime(vol == null ? 0.2 : vol, ac.currentTime, 0.03); n = {o, g};
    },
    set(freq, vol) { if (!n) return; const t = AC.currentTime; if (freq) n.o.frequency.setTargetAtTime(freq, t, 0.02); if (vol != null) n.g.gain.setTargetAtTime(vol, t, 0.03); },
    stop() {
      if (!n) return; const x = n; n = null;
      x.g.gain.setTargetAtTime(0, AC.currentTime, 0.03);
      setTimeout(() => { try { x.o.stop(); x.o.disconnect(); x.g.disconnect(); } catch (e) { /* 止まっている */ } }, 250);
    }
  };
}
/* 和音を鳴らす（五度圏・キー判定・進行サイコロ） */
const QUAL = {'': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], dim: [0, 3, 6], aug: [0, 4, 8]};
function strum(midis, t, dur) {
  midis.forEach((m, i) => {
    const o = AC.createOscillator(), g = AC.createGain(), t0 = t + i * 0.012;
    o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  });
}
function playChords(list, beats) {
  const ac = audio(), step = 60 / Clock.bpm * (beats || 2);
  let t = ac.currentTime + 0.05;
  list.forEach((c) => { strum((QUAL[c.q] || QUAL['']).map((d) => 48 + ((c.root % 12) + 12) % 12 + d), t, step * 0.95); t += step; });
  return list.length * step;
}
/* コードの読み取り（キー判定） */
const CHORD_RE = /^([A-G])([#♯b♭]?)((?:maj|min|dim|aug|sus|add|omit|m|M|\+|-|°|ø|Δ|\d|[#♯b♭]|\(|\)|,)*)(?:\/([A-G])([#♯b♭]?))?$/;
const LETTER_PC = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
function parseChord(tok) {
  const m = CHORD_RE.exec(tok); if (!m) return null;
  const root = (LETTER_PC[m[1]] + (/[#♯]/.test(m[2]) ? 1 : /[b♭]/.test(m[2]) ? -1 : 0) + 12) % 12, suf = m[3];
  const kind = /dim|°|ø|m7\(?[b♭]5/.test(suf) ? 'dim' : /^(m(?!aj)|min|-)/.test(suf) ? 'm' : /aug|\+/.test(suf) ? 'aug' : '';
  return {text: tok, root, suf, kind, q: kind === 'm' ? (/7/.test(suf) ? 'm7' : 'm') : kind === 'dim' ? 'dim' : kind === 'aug' ? 'aug' : /maj7|M7|Δ/.test(suf) ? 'M7' : /7/.test(suf) ? '7' : ''};
}
/* 音階を、正しい文字（♯・♭）でつづる */
function spellScale(tonic, steps) {
  const L = 'CDEFGAB', nat = [0, 2, 4, 5, 7, 9, 11], l0 = L.indexOf(tonic[0]);
  const t0 = (nat[l0] + (tonic.includes('♯') ? 1 : tonic.includes('♭') ? -1 : 0) + 12) % 12;
  return steps.map((st, k) => { const li = (l0 + k) % 7, d = ((t0 + st - nat[li]) % 12 + 12) % 12; return L[li] + ({0: '', 1: '♯', 2: '𝄪', 11: '♭', 10: '𝄫'}[d] || ''); });
}

/* 紙に書く一覧（名前＋数字）。行を押して選び、上へ・下へ・消すで並べ替える */
function paperList(o) {
  let sel = -1;
  const ol = h('ol', {id: o.id + '-rows'});
  const mark = () => $$('li', ol).forEach((li, i) => li.classList.toggle('sel', i === sel));
  const nos = () => $$('.no', ol).forEach((el, i) => { el.textContent = o.no ? o.no(o.items[i], i) : String(i + 1); });
  const render = () => {
    ol.innerHTML = o.items.map((x, i) => `<li data-i="${i}"><span class="no"></span><input type="text" class="t" id="${o.id}-t-${i}" value="${esc(x.t)}" aria-label="${esc(o.nameAria)} ${i + 1}" placeholder="${esc(o.ph || '')}"><input type="text" class="d" id="${o.id}-d-${i}" inputmode="numeric" value="${esc(o.fmt(x.n))}" aria-label="${esc(o.numAria)} ${i + 1}"></li>`).join('');
    nos(); mark(); o.onChange();
  };
  ol.addEventListener('input', (e) => { const li = e.target.closest('li'); if (!li) return; const x = o.items[Number(li.dataset.i)]; if (e.target.classList.contains('t')) x.t = e.target.value; else x.n = o.parse(e.target.value); nos(); o.onChange(); });
  ol.addEventListener('change', (e) => { if (e.target.classList.contains('d')) { const li = e.target.closest('li'); e.target.value = o.fmt(o.items[Number(li.dataset.i)].n); } });
  const pick = (e) => { const li = e.target.closest('li'); if (li) { sel = Number(li.dataset.i); mark(); } };
  ol.addEventListener('focusin', pick); ol.addEventListener('click', pick);
  const need = () => { if (sel < 0 || sel >= o.items.length) { toast('動かす行を、先に押して選んでください。'); return false; } return true; };
  const api = {
    el: h('div', {class: 'paper' + (o.cls ? ' ' + o.cls : '')}, ol), ol, render,
    add(item, focus) { o.items.push(item); sel = o.items.length - 1; render(); ol.scrollTop = ol.scrollHeight; if (focus) { const f = $(`#${o.id}-t-${sel}`, ol); if (f) f.focus({preventScroll: true}); } },
    move(d) { if (!need()) return; const j = sel + d; if (j < 0 || j >= o.items.length) return; [o.items[sel], o.items[j]] = [o.items[j], o.items[sel]]; sel = j; render(); },
    del() { if (!need()) return; o.items.splice(sel, 1); sel = Math.min(sel, o.items.length - 1); render(); },
    reset(items) { o.items.splice(0, o.items.length, ...items); sel = -1; render(); },
    tools: () => [makeBtn({id: o.id + '-up', label: '上へ', onPress: () => api.move(-1)}), makeBtn({id: o.id + '-down', label: '下へ', onPress: () => api.move(1)}), makeBtn({id: o.id + '-del', label: '消す', onPress: () => api.del()})]
  };
  return api;
}

/* 画像を作って渡す（タイムテーブル・セット図・告知画像）。保存は、使える画面でだけボタンを出す */
let DL = {save: ({filename, data}) => new Promise((ok) => { const u = URL.createObjectURL(data), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); ok({status: 'saved'}); })};
(async () => {
  for (let i = 0; i < 0 && !(window.claude && typeof window.claude.use === 'function'); i++) await new Promise((r) => setTimeout(r, 250));
  try { if (window.claude && typeof window.claude.use === 'function') { const d = await window.claude.use('downloads'); if (d) DL = d; } } catch (e) { /* ふつうのダウンロードのまま */ }
})();
/* 画像に使う文字の書体を読みこむ。電波が弱くても 2.5 秒で先へ進み、そのときは端末の書体で描く */
async function fontsFor(text) {
  let all;
  try { all = Promise.all([document.fonts.load('400 40px "Dela Gothic One"', text), document.fonts.load('900 40px "Zen Kaku Gothic New"', text), document.fonts.load('700 40px "Zen Kaku Gothic New"', text)]).catch(() => {}); } catch (e) { return; }
  await Promise.race([all, new Promise((r) => setTimeout(r, 2500))]);
}
let imaging = false;
async function buildImage(run) {
  if (imaging) return;
  imaging = true; toast('画像を作っています…');
  try { await run(); } catch (e) { toast('画像を作れませんでした。もう一度ふんでください。'); } finally { imaging = false; }
}
const FONT_D = (px) => `400 ${px}px "Dela Gothic One","Zen Kaku Gothic New","Hiragino Sans",sans-serif`;
const FONT_B = (px, w) => `${w || 900} ${px}px "Zen Kaku Gothic New","Hiragino Sans","Yu Gothic",sans-serif`;
function fitText(c, text, x, y, maxW, px, font) {
  let size = px; c.font = font(size);
  while (size > 12 && c.measureText(text).width > maxW) { size -= 2; c.font = font(size); }
  c.fillText(text, x, y); return size;
}
function showImage(canvas, filename, text) {
  canvas.toBlob((blob) => {
    if (!blob) { toast('画像を作れませんでした。もう一度ふんでください。'); return; }
    toastEl.textContent = '';
    const url = URL.createObjectURL(blob);
    openSheet(`<h2><small>できた画像</small>${esc(filename)}</h2><img class="shot" id="shot" alt="できた画像" src="${url}"><p id="img-msg" role="status">${DL ? '「保存する」で、この端末に保存できます。' : '画像を長押しすると、保存や共有ができます。'}</p><div class="sh-row">${DL ? '<button class="sh-btn main" id="img-save" type="button">保存する</button>' : ''}${text ? '<button class="sh-btn" id="img-copy" type="button">文をコピー</button>' : ''}<button class="sh-btn" type="button" data-close>閉じる</button></div>`, 'img');
    sheetCancel = () => URL.revokeObjectURL(url);
    const msg = $('#img-msg'), sv = $('#img-save'), cp = $('#img-copy');
    if (sv) sv.addEventListener('click', () => {
      DL.save({filename, data: blob}).then(() => { msg.textContent = '保存しました。'; }, (err) => { msg.textContent = err && err.code === 'declined' ? '保存をやめました。' : '保存できませんでした。画像を長押しして保存してください。'; });
    });
    if (cp) cp.addEventListener('click', () => { try { navigator.clipboard.writeText(text).then(() => { msg.textContent = '文をコピーしました。'; }, () => { msg.textContent = 'コピーできませんでした。'; }); } catch (e) { msg.textContent = 'コピーできませんでした。'; } });
  }, 'image/png');
}
/* 縮めて表示しているときの、見た目の大きさ（古い作りのブラウザは、縮める前の数字を返す） */
const ZOOM_QUIRK = (() => { try { const a = h('div', {style: 'position:absolute;left:-999px;top:0;zoom:.5'}, h('div', {style: 'width:100px;height:10px'})); document.body.append(a); const w = a.firstChild.getBoundingClientRect().width; a.remove(); return w > 75; } catch (e) { return false; } })();
const shownSize = (el) => { const r = el.getBoundingClientRect(), k = ZOOM_QUIRK ? Number(pin.style.zoom || 1) : 1; return {w: r.width * k, h: r.height * k}; };

/* ---------- チューナー ---------- */
VIEWS.tuner = (B, F) => {
  const SETS = {guitar: [40, 45, 50, 55, 59, 64], bass: [28, 33, 38, 43], uke: [67, 60, 64, 69]};
  const s = store.get('tuner', {inst: 'guitar', i: 0}) || {};
  if (!SETS[s.inst]) s.inst = 'guitar';
  s.i = clamp(Math.round(num(s.i)), 0, SETS[s.inst].length - 1);
  const tone = makeTone();
  const seg = segEl('tu-hz', 56), name = h('span', {class: 'wtext', id: 'tu-name'}), info = lcdEl('tu-info'), slot = h('div', {class: 'row', id: 'tu-slot'});
  let knob = null;
  const midi = () => SETS[s.inst][s.i];
  const sounding = () => hzOf(midi()) * (s.inst === 'bass' ? 2 : 1);
  const paint = () => {
    const f = hzOf(midi());
    setSeg(seg, pad(f.toFixed(1), 5), `${f.toFixed(1)} ヘルツ`);
    name.textContent = `${SETS[s.inst].length - s.i}弦  ${noteOf(midi())}  A=${Drone.s.a4}`;
    info.innerHTML = `鳴る音に弦を合わせる。うなりが消えたら合っています<small>${s.inst === 'bass' ? 'ベースは、スマホでも聞こえるように 1 オクターブ上を鳴らします。' : ''}マイクで針が動く版は、本番のサイトで入れます。</small>`;
    tone.set(sounding()); store.set('tuner', s);
  };
  const show = () => { goBtn.setLabel(tone.on ? 'OFF' : 'ON'); lamp(tone.on); };
  const inst = makeToggle({id: 'tu-inst', label: '楽器', options: [['guitar', 'ギター'], ['bass', 'ベース'], ['uke', 'ウクレレ']], value: s.inst, onInput: (v) => { s.inst = v; s.i = 0; build(); paint(); }});
  const build = () => {
    const strs = SETS[s.inst];
    knob = makeKnob({id: 'tu-str', label: '弦', size: 'x', stepAngle: 34, options: strs.map((m, i) => [i, `${strs.length - i}弦 ${NOTE12[m % 12]}`]), value: s.i, onInput: (v) => { s.i = Number(v); paint(); }});
    slot.replaceChildren(knob.el, inst.el);
  };
  const goBtn = makeFoot({id: 'tu-go', label: 'ON', size: 100, onPress: () => {
    if (tone.on) tone.stop(); else { try { tone.start(sounding(), 'triangle', 0.22); } catch (e) { toast(SOUND_HELP); } }
    show();
  }});
  B.append(h('div', {class: 'win colw'}, seg, name, h('span', {class: 'unit', text: 'Hz'})), info, slot);
  F.append(makeFoot({id: 'tu-next', label: '次の弦', size: 66, onPress: () => { s.i = (s.i + 1) % SETS[s.inst].length; knob.set(s.i); paint(); }}), goBtn);
  T.tuner = () => ({on: tone.on, i: s.i, inst: s.inst});
  build(); paint(); show();
  return () => tone.stop();
};

/* ---------- ループ再生 ---------- */
VIEWS.loop = (B, F) => {
  const au = new Audio(); au.preload = 'auto';
  try { au.preservesPitch = true; au.webkitPreservesPitch = true; } catch (e) { /* 対応していないブラウザは音程も一緒に変わる */ }
  let url = '', name = '', A = -1, Z = -1, raf = 0, rate = 100, dead = false;
  const seg = segEl('lp-pos', 54), info = lcdEl('lp-info');
  const range = h('input', {type: 'range', id: 'lp-seek', class: 'seek', min: '0', max: '1000', step: '1', value: '0', 'aria-label': '再生位置'});
  const mA = h('i', {class: 'mk', hidden: true}), mZ = h('i', {class: 'mk z', hidden: true});
  const file = h('input', {type: 'file', id: 'lp-file', accept: 'audio/*', hidden: true, 'aria-label': '音源のファイル'});
  const dur = () => (Number.isFinite(au.duration) ? au.duration : 0);
  const paint = () => {
    const d = dur(), t = au.currentTime || 0;
    setSeg(seg, pad(fmtTime(Math.floor(t)), 5), `いま ${fmtTime(Math.floor(t))}`);
    if (document.activeElement !== range || au.paused === false) range.value = d ? String(Math.round(t / d * 1000)) : '0';
    [[mA, A], [mZ, Z]].forEach(([m, v]) => { m.hidden = !(d && v >= 0); if (d && v >= 0) m.style.left = (v / d * 100).toFixed(2) + '%'; });
    info.innerHTML = url ? `<span id="lp-name">${esc(name)}</span><small id="lp-meta">全体 ${fmtTime(d)}　A ${A >= 0 ? fmtTime(A) : '--'}　B ${Z >= 0 ? fmtTime(Z) : '--'}　速さ ${rate}%</small>` : '「音源」で手元の曲を選ぶと、ここで再生できます<small>曲はこの端末の中だけで扱い、どこにも送りません。</small>';
    playBtn.setLabel(au.paused ? 'PLAY' : 'PAUSE'); lamp(!au.paused);
  };
  const tick = () => { if (A >= 0 && Z > A && au.currentTime >= Z) au.currentTime = A; paint(); raf = au.paused ? 0 : requestAnimationFrame(tick); };
  const need = () => { if (!url) { toast('先に「音源」で曲を選んでください。'); return false; } return true; };
  const speed = makeKnob({id: 'lp-rate', label: '速さ', size: 'm', min: 50, max: 120, step: 5, value: 100, unit: '%', fmt: (v) => `${v}%`, onInput: (v) => { rate = v; au.playbackRate = v / 100; paint(); }});
  const playBtn = makeFoot({id: 'lp-play', label: 'PLAY', size: 100, onPress: () => {
    if (!need()) return;
    if (au.paused) { au.playbackRate = rate / 100; const p = au.play(); if (p && p.catch) p.catch(() => { toast(SOUND_HELP); paint(); }); } else au.pause();
  }});
  au.addEventListener('play', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); keepAwake('loop', true); });
  au.addEventListener('pause', () => { keepAwake('loop', false); paint(); });
  au.addEventListener('loadedmetadata', paint);
  au.addEventListener('ended', () => { if (A >= 0 && Z > A) { au.currentTime = A; const p = au.play(); if (p && p.catch) p.catch(() => {}); } else paint(); });
  au.addEventListener('error', () => { if (url && !dead) toast('この音源は再生できませんでした。mp3 か m4a か wav を選んでください。'); });
  file.addEventListener('change', () => {
    const f = file.files && file.files[0]; if (!f) return;
    au.pause(); if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(f); name = f.name; A = -1; Z = -1; au.src = url; au.load(); paint();
  });
  range.addEventListener('input', () => { const d = dur(); if (d) { au.currentTime = Number(range.value) / 1000 * d; paint(); } });
  B.append(h('div', {class: 'win colw'}, seg, h('div', {class: 'seekbox'}, range, mA, mZ)), info, file,
    rowEl(makeBtn({id: 'lp-pick', label: '音源', aria: '音源を選ぶ', onPress: () => file.click()}),
      makeBtn({id: 'lp-a', label: 'A ここから', onPress: () => { if (need()) { A = au.currentTime; if (Z >= 0 && Z <= A) Z = -1; paint(); } }}),
      makeBtn({id: 'lp-b', label: 'B ここまで', onPress: () => { if (need()) { if (A < 0) { toast('先に A を決めてください。'); return; } if (au.currentTime <= A + 0.2) { toast('B は A より後ろで押してください。'); return; } Z = au.currentTime; au.currentTime = A; paint(); } }}),
      makeBtn({id: 'lp-clear', label: 'AB 消す', onPress: () => { A = -1; Z = -1; paint(); }}), speed.el));
  F.append(makeFoot({id: 'lp-back', label: '5秒戻る', size: 66, onPress: () => { if (need()) { au.currentTime = Math.max(A >= 0 && Z > A ? A : 0, au.currentTime - 5); paint(); } }}), playBtn);
  T.loop = () => ({a: A, z: Z, t: au.currentTime, paused: au.paused, rate: au.playbackRate, dur: dur()});
  paint();
  return () => { dead = true; au.pause(); cancelAnimationFrame(raf); keepAwake('loop', false); if (url) URL.revokeObjectURL(url); au.removeAttribute('src'); };
};

/* ---------- リズム感テスト ---------- */
VIEWS.rhythm = (B, F) => {
  let need = Number(store.get('rhythm', 16)); if (![8, 16, 32].includes(need)) need = 16;
  let phase = 'idle', taps = [], silentAt = 0, timers = [], dog = 0, tempo = null;
  const seg = segEl('rt-bpm', 60), info = lcdEl('rt-info');
  const leds = h('div', {class: 'steps', id: 'rt-leds', 'aria-hidden': 'true'}, Array.from({length: 8}, (_, i) => h('i', {class: i % 4 === 0 ? 'first' : ''})));
  const off = () => $$('i', leds).forEach((x) => x.classList.remove('on'));
  const clear = () => { timers.forEach(clearTimeout); timers = []; clearTimeout(dog); };
  const idle = (html) => {
    phase = 'idle'; clear(); lamp(false); off(); startBtn.setLabel('START');
    info.innerHTML = html || `クリックが 8 拍鳴って、消えます。消えたあとも同じ速さで ${need} 回たたく<small>START をふんだら、最初の拍から TAP をたたきはじめる</small>`;
  };
  const finish = () => {
    const iv = []; for (let i = 1; i < taps.length; i++) iv.push(taps[i] - taps[i - 1]);
    const mean = iv.reduce((a, b) => a + b, 0) / iv.length, sd = Math.sqrt(iv.reduce((a, b) => a + (b - mean) * (b - mean), 0) / iv.length);
    const bpm = 60000 / mean, diff = bpm - Clock.bpm, pct = Math.abs(diff) / Clock.bpm * 100;
    const verdict = pct < 1 && sd < 15 ? 'かなり正確' : pct < 3 && sd < 30 ? '安定している' : diff > 0 ? '走りぎみ（お手本より速い）' : 'もたりぎみ（お手本より遅い）';
    setSeg(seg, pad(bpm.toFixed(1), 5), `あなたのテンポ ${bpm.toFixed(1)}`);
    idle(`<b id="rt-verdict">${verdict}</b> ♩=${bpm.toFixed(1)}（${diff >= 0 ? '+' : '−'}${Math.abs(diff).toFixed(1)}）<small id="rt-detail">1 拍ごとのふらつき ±${sd.toFixed(0)} ミリ秒。お手本は ♩=${Clock.bpm}</small>`);
  };
  const watch = () => { clearTimeout(dog); dog = setTimeout(() => { if (phase === 'silent') idle('手が止まったので、ここまで。もう一度 START<small>音が消えたあとも、たたき続けてください</small>'); }, Math.max(2500, 60000 / Clock.bpm * 3)); };
  const start = () => {
    let ac; try { ac = audio(); } catch (e) { toast(SOUND_HELP); return; }
    if (Metro.running) Metro.stop();
    clear(); taps = []; phase = 'click'; lamp(true); startBtn.setLabel('やめる');
    const beat = 60 / Clock.bpm, t0 = ac.currentTime + 0.35;
    for (let i = 0; i < 8; i++) {
      blip(t0 + i * beat, i % 4 === 0 ? 1568 : 1046.5, i % 4 === 0 ? 0.9 : 0.55, 0.05);
      timers.push(setTimeout(() => { $$('i', leds).forEach((x, k) => x.classList.toggle('on', k === i)); }, 350 + i * beat * 1000));
    }
    silentAt = performance.now() + 350 + 7.5 * beat * 1000;
    timers.push(setTimeout(() => { phase = 'silent'; off(); info.innerHTML = `そのまま、同じ速さでたたき続ける<small id="rt-left">あと ${need} 回</small>`; watch(); }, 350 + 7.5 * beat * 1000));
    setSeg(seg, pad(Clock.bpm, 5), `お手本 ${Clock.bpm}`);
    info.innerHTML = 'クリックに合わせて TAP をたたく<small>8 拍で音が消えます</small>';
  };
  const startBtn = makeFoot({id: 'rt-start', label: 'START', size: 66, onPress: () => { if (phase === 'idle') start(); else idle(); }});
  const tap = makeFoot({id: 'rt-tap', label: 'TAP', size: 140, fast: true, onPress: () => {
    if (phase === 'idle') return;
    const now = performance.now();
    if (phase !== 'silent' && now < silentAt) return;
    phase = 'silent'; taps.push(now); watch();
    const left = need + 1 - taps.length, l = $('#rt-left'); if (l) l.textContent = left > 0 ? `あと ${left} 回` : '';
    if (left <= 0) { clearTimeout(dog); finish(); }
  }});
  tempo = makeKnob({id: 'rt-tempo', label: 'テンポ', size: 'm', min: 30, max: 260, step: 1, value: Clock.bpm, travel: 300, unit: 'BPM', onInput: (v) => { Clock.set(v); if (phase === 'idle') setSeg(seg, pad(Clock.bpm, 5)); }});
  const count = makeKnob({id: 'rt-need', label: 'たたく回数', size: 'm', stepAngle: 40, options: [[8, '8'], [16, '16'], [32, '32']], value: need, onInput: (v) => { need = Number(v); store.set('rhythm', need); if (phase === 'idle') idle(); }});
  B.append(h('div', {class: 'win colw'}, seg, leds, h('span', {class: 'unit', text: 'BPM'})), info, rowEl(tempo.el, count.el));
  F.append(startBtn, tap);
  setSeg(seg, pad(Clock.bpm, 5)); idle();
  return () => clear();
};

/* ---------- 音程あて ---------- */
VIEWS.interval = (B, F) => {
  const NAME = ['短2度', '長2度', '短3度', '長3度', '完全4度', '増4度', '完全5度', '短6度', '長6度', '短7度', '長7度', '8度'];
  const SHORT = ['短2', '長2', '短3', '長3', '完4', '増4', '完5', '短6', '長6', '短7', '長7', '8度'];
  const LEVELS = [[4, 5, 7, 12], [2, 3, 4, 5, 7, 9, 12], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]];
  const s = store.get('interval', {level: 0, mode: 'seq'}) || {};
  s.level = clamp(Math.round(num(s.level)), 0, 2); if (s.mode !== 'chord') s.mode = 'seq';
  let q = null, done = true, streak = 0, right = 0, total = 0;
  const seg = segEl('iv-streak', 52), score = h('span', {class: 'wtext', id: 'iv-score'}), info = lcdEl('iv-info');
  const paint = () => { setSeg(seg, pad(streak, 2), `連続 ${streak} 問正解`); score.textContent = `正解 ${right} / ${total}`; };
  const play = () => { if (!q) return; try { const ac = audio(), t = ac.currentTime + 0.05; pluckAt(q.root, t); pluckAt(q.root + q.semi, s.mode === 'seq' ? t + 0.62 : t); } catch (e) { toast(SOUND_HELP); } };
  const ask = () => {
    const pool = LEVELS[s.level]; q = {root: 52 + rnd(13), semi: pool[rnd(pool.length)]}; done = false;
    info.innerHTML = `2 つの音のへだたりを、ツマミで選ぶ<small>出るのは：${pool.map((x) => SHORT[x - 1]).join('・')}</small>`;
    mainBtn.setLabel('答える'); lamp(true); play();
  };
  const answer = () => {
    const ok = Number(knob.get()) === q.semi; done = true; total += 1; if (ok) { right += 1; streak += 1; } else streak = 0;
    info.innerHTML = `<b id="iv-result">${ok ? '正解' : 'ちがう'}</b> ${NAME[q.semi - 1]}<small>${noteOf(q.root)} → ${noteOf(q.root + q.semi)}。「もう一度」で聴き直せます</small>`;
    mainBtn.setLabel('次の問題'); lamp(false); paint();
  };
  const knob = makeKnob({id: 'iv-pick', label: '答え', size: 'xl', options: SHORT.map((x, i) => [i + 1, x]), value: 7});
  const level = makeToggle({id: 'iv-level', label: 'むずかしさ', options: [[2, 'ぜんぶ'], [1, 'ふつう'], [0, 'やさしい']], value: s.level, onInput: (v) => { s.level = Number(v); store.set('interval', s); }});
  const mode = makeToggle({id: 'iv-mode', label: '鳴らし方', options: [['seq', '順に'], ['chord', '同時']], value: s.mode, onInput: (v) => { s.mode = v; store.set('interval', s); }});
  const mainBtn = makeFoot({id: 'iv-main', label: '出題', size: 100, onPress: () => { if (done) ask(); else answer(); }});
  B.append(h('div', {class: 'win colw'}, seg, score, h('span', {class: 'unit', text: '連続'})), info, rowEl(knob.el), rowEl(level.el, mode.el));
  F.append(makeFoot({id: 'iv-again', label: 'もう一度', size: 66, onPress: () => { if (q) play(); else toast('先に「出題」をふんでください。'); }}), mainBtn);
  T.interval = () => q;
  info.innerHTML = '「出題」をふむと、2 つの音が鳴ります<small>どれだけ離れているかを、ツマミで答える</small>'; paint();
};

/* ---------- 指板おぼえ ---------- */
VIEWS.fretquiz = (B, F) => {
  const SETS = {guitar: [64, 59, 55, 50, 45, 40], bass: [43, 38, 33, 28]};
  const s = store.get('fretquiz', {inst: 'guitar', max: 5}) || {};
  if (!SETS[s.inst]) s.inst = 'guitar'; if (![5, 12].includes(s.max)) s.max = 5;
  let q = null, done = true, streak = 0, right = 0, total = 0;
  const box = h('div', {class: 'fb', id: 'fq-box'}), seg = segEl('fq-streak', 40), score = h('span', {class: 'wtext', id: 'fq-score'}), info = lcdEl('fq-info', 'grow');
  const draw = (reveal) => {
    const strs = SETS[s.inst], n = s.max, W = 322, X0 = 30, FW = (W - X0 - 8) / n, GAP = 22, Y0 = 18, H = Y0 + (strs.length - 1) * GAP + 30;
    const fx = (k) => (k === 0 ? 14 : X0 + (k - 0.5) * FW), yMid = Y0 + (strs.length - 1) * GAP / 2;
    let g = `<rect x="${X0}" y="${Y0 - 11}" width="${n * FW}" height="${(strs.length - 1) * GAP + 22}" fill="#2A1F18"/>`;
    [3, 5, 7, 9].filter((k) => k <= n).forEach((k) => { g += `<circle cx="${fx(k)}" cy="${yMid}" r="4" fill="#54443A"/>`; });
    if (n >= 12) g += `<circle cx="${fx(12)}" cy="${yMid - GAP}" r="4" fill="#54443A"/><circle cx="${fx(12)}" cy="${yMid + GAP}" r="4" fill="#54443A"/>`;
    for (let k = 1; k <= n; k++) g += `<line x1="${X0 + k * FW}" y1="${Y0 - 11}" x2="${X0 + k * FW}" y2="${Y0 + (strs.length - 1) * GAP + 11}" stroke="#9A9EA8" stroke-width="2"/><text x="${fx(k)}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#A3A6B4">${k}</text>`;
    g += `<rect x="${X0 - 4}" y="${Y0 - 11}" width="5" height="${(strs.length - 1) * GAP + 22}" fill="#EDE6CF"/>`;
    strs.forEach((o, i) => { g += `<line class="str" x1="${X0}" y1="${Y0 + i * GAP}" x2="${W - 8}" y2="${Y0 + i * GAP}" stroke="#C9CCD6" stroke-width="${1 + i * 0.35}"/>`; });
    if (q) g += `<g id="fq-mark"><circle cx="${fx(q.fret)}" cy="${Y0 + q.str * GAP}" r="10.5" fill="${reveal ? (reveal.ok ? '#36D46B' : '#FF3B30') : '#FFD84D'}" stroke="#0D0E13" stroke-width="1.5"/><text x="${fx(q.fret)}" y="${Y0 + q.str * GAP + 3.6}" text-anchor="middle" font-size="${reveal ? 9 : 12}" font-weight="700" fill="#171717">${reveal ? NOTE12[q.midi % 12] : '?'}</text></g>`;
    box.innerHTML = `<svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="${q ? `${q.str + 1}弦 ${q.fret} フレット` : '指板'}">${g}</svg>`;
  };
  const paint = () => { setSeg(seg, pad(streak, 2), `連続 ${streak} 問正解`); score.textContent = `${right}/${total}`; };
  const ask = () => {
    const strs = SETS[s.inst], str = rnd(strs.length), fret = rnd(s.max + 1);
    q = {str, fret, midi: strs[str] + fret}; done = false; draw();
    info.innerHTML = `${str + 1}弦 ${fret === 0 ? '開放' : fret + 'フレット'} の音は？<small>ツマミで音名を選んで「答える」</small>`;
    mainBtn.setLabel('答える'); lamp(true);
  };
  const answer = () => {
    const ok = Number(knob.get()) === q.midi % 12; done = true; total += 1; if (ok) { right += 1; streak += 1; } else streak = 0;
    draw({ok}); info.innerHTML = `<b id="fq-result">${ok ? '正解' : 'ちがう'}</b> ${NOTE12[q.midi % 12]}<small>${q.str + 1}弦 ${q.fret === 0 ? '開放' : q.fret + 'フレット'}</small>`;
    mainBtn.setLabel('次の問題'); lamp(false); paint();
    try { if (AC && AC.state === 'running') pluckAt(q.midi, AC.currentTime + 0.02); } catch (e) { /* 音なしで進む */ }
  };
  const knob = makeKnob({id: 'fq-pick', label: '答え', size: 'x', options: NOTE12.map((x, i) => [i, x]), value: 0});
  const inst = makeToggle({id: 'fq-inst', label: '楽器', options: [['guitar', 'ギター'], ['bass', 'ベース']], value: s.inst, onInput: (v) => { s.inst = v; store.set('fretquiz', s); q = null; done = true; mainBtn.setLabel('出題'); draw(); }});
  const span = makeToggle({id: 'fq-max', label: '範囲', options: [[5, '5fまで'], [12, '12fまで']], value: s.max, onInput: (v) => { s.max = Number(v); store.set('fretquiz', s); q = null; done = true; mainBtn.setLabel('出題'); draw(); }});
  const mainBtn = makeFoot({id: 'fq-main', label: '出題', size: 100, onPress: () => { if (done) ask(); else answer(); }});
  B.append(box, rowEl(h('div', {class: 'win colw', style: 'padding:6px 10px'}, seg, score), info), rowEl(knob.el, h('div', {class: 'col'}, inst.el, span.el)));
  F.append(makeFoot({id: 'fq-hear', label: '鳴らす', size: 66, onPress: () => { if (!q) { toast('先に「出題」をふんでください。'); return; } try { pluck(q.midi); } catch (e) { toast(SOUND_HELP); } }}), mainBtn);
  T.fretquiz = () => q;
  info.innerHTML = '「出題」をふむと、指板に ? が出ます<small>その場所の音名を、ツマミで答える</small>'; draw(); paint();
};

/* ---------- タイムテーブル ---------- */
const hmOf = (min) => `${Math.floor(min / 60) % 24}:${String(Math.round(min) % 60).padStart(2, '0')}`;
function wrapText(c, text, maxW) {
  const out = []; let line = '';
  for (const ch of String(text)) {
    if (ch === '\n') { out.push(line); line = ''; continue; }
    if (line && c.measureText(line + ch).width > maxW) { out.push(line); line = ch; } else line += ch;
  }
  if (line) out.push(line);
  return out;
}
VIEWS.timetable = (B, F) => {
  const sample = () => ({title: 'イベント名（例）', start: 1110, gap: 10, items: [{t: 'バンドA（例）', n: 30}, {t: 'バンドB（例）', n: 30}, {t: 'バンドC（例）', n: 40}]});
  let s = store.get('timetable', sample()); if (!s || !Array.isArray(s.items)) s = sample();
  s.start = clamp(Math.round(num(s.start, 1110)), 0, 1435); s.gap = clamp(Math.round(num(s.gap, 10)), 0, 60);
  const segS = segEl('tt-start', 34), segE = segEl('tt-end', 34, 'green');
  const title = h('input', {class: 'tapeline', id: 'tt-title', type: 'text', maxlength: '30', placeholder: 'イベント名', 'aria-label': 'イベント名'}); title.value = s.title || '';
  const times = () => { let t = s.start; return s.items.map((x, i) => { const st = t; t += x.n + (i < s.items.length - 1 ? s.gap : 0); return st; }); };
  const endMin = () => s.start + s.items.reduce((a, x) => a + x.n, 0) + Math.max(0, s.items.length - 1) * s.gap;
  const summary = () => { setSeg(segS, pad(hmOf(s.start), 5), `開演 ${hmOf(s.start)}`); setSeg(segE, pad(hmOf(endMin()), 5), `終演 ${hmOf(endMin())}`); store.set('timetable', s); };
  const list = paperList({id: 'tt', cls: 'wn', items: s.items, no: (x, i) => hmOf(times()[i]), parse: (v) => clamp(Math.round(digits(v)), 0, 600), fmt: (n) => `${n}分`, nameAria: '出演者', numAria: '持ち時間（分）', ph: '出演者', onChange: summary});
  const textOut = () => `${s.title || 'タイムテーブル'}\n${s.items.map((x, i) => `${hmOf(times()[i])} ${x.t || '（未定）'}（${x.n}分）`).join('\n')}\n終演 ${hmOf(endMin())}`;
  const image = async () => {
    const tm = times(); await fontsFor(textOut() + 'タイムテーブル転換');
    const W = 1080, rowH = 118, H = Math.max(1080, 470 + s.items.length * rowH), cv = h('canvas', {width: W, height: H}), c = cv.getContext('2d');
    c.fillStyle = '#1D1D1D'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#F5C400'; c.fillRect(70, 70, W - 140, 12);
    c.fillStyle = '#FFF6E0'; c.font = FONT_B(34); c.fillText('タイムテーブル', 70, 150);
    fitText(c, s.title || 'イベント', 70, 250, W - 140, 84, FONT_D);
    c.fillStyle = '#F5C400'; c.fillRect(70, 296, W - 140, 6);
    let y = 296 + rowH - 22;
    s.items.forEach((x, i) => {
      c.fillStyle = '#F5C400'; c.font = FONT_D(62); c.fillText(hmOf(tm[i]), 70, y);
      c.fillStyle = '#FFF6E0'; fitText(c, x.t || '（未定）', 320, y - 4, W - 320 - 210, 50, FONT_B);
      c.fillStyle = '#A7A39A'; c.font = FONT_B(30, 700); c.textAlign = 'right'; c.fillText(`${x.n}分`, W - 70, y - 6); c.textAlign = 'left';
      c.fillStyle = '#3A3A3A'; c.fillRect(70, y + 30, W - 140, 3);
      y += rowH;
    });
    c.fillStyle = '#FFF6E0'; c.font = FONT_D(44); c.fillText(`終演 ${hmOf(endMin())}`, 70, y + 26);
    c.fillStyle = '#8A8373'; c.font = FONT_B(26, 700); c.textAlign = 'right'; c.fillText(`転換 ${s.gap}分`, W - 70, y + 22);
    showImage(cv, 'timetable.png', textOut());
  };
  title.addEventListener('input', () => { s.title = title.value; store.set('timetable', s); });
  const start = makeKnob({id: 'tt-start-k', label: '開演', size: 's', min: 600, max: 1425, step: 15, value: Math.round(s.start / 15) * 15, travel: 300, fmt: hmOf, showValue: true, ask: () => askNumber({title: '開演（時）', value: Math.floor(s.start / 60), min: 0, max: 23, unit: '時'}).then((v) => (v == null ? null : clamp(Math.round(v) * 60 + (s.start % 60), 600, 1425))), onInput: (v) => { s.start = v; list.render(); }});
  const gap = makeKnob({id: 'tt-gap', label: '転換', size: 's', min: 0, max: 30, step: 5, value: Math.round(s.gap / 5) * 5, unit: '分', fmt: (v) => `${v}分`, onInput: (v) => { s.gap = v; list.render(); }});
  B.append(rowEl(h('span', {class: 'tapewrap'}, title)), h('div', {class: 'row', style: 'gap:14px'}, labWin('開演', segS), labWin('終演', segE)), list.el,
    rowEl(...list.tools(), start.el, gap.el));
  F.append(makeFoot({id: 'tt-image', label: '画像にする', size: 66, onPress: () => buildImage(image)}),
    makeBtn({id: 'tt-copy', label: '文をコピー', onPress: () => copyText(textOut(), 'コピーしました。')}),
    makeFoot({id: 'tt-add', label: '出演を足す', size: 96, onPress: () => list.add({t: '', n: 30}, true)}));
  list.render();
};

/* ---------- セット図 ---------- */
VIEWS.stageplot = (B, F) => {
  const KINDS = {vo: ['Vo', '#FF8A7A'], gt: ['Gt', '#F5C400'], ba: ['Ba', '#7CC4F2'], dr: ['Dr', '#A6D96A'], key: ['Key', '#C9B8F5'], amp: ['アンプ', '#C9CCD1'], mon: ['モニター', '#A9AEB6'], mic: ['マイク', '#FFFFFF']};
  const sample = () => ({band: 'バンド名（例）', items: [{k: 'dr', x: 50, y: 24}, {k: 'amp', x: 20, y: 28, l: 'Ba アンプ'}, {k: 'amp', x: 80, y: 28, l: 'Gt アンプ'}, {k: 'ba', x: 22, y: 52}, {k: 'gt', x: 78, y: 52}, {k: 'vo', x: 50, y: 60}, {k: 'mon', x: 22, y: 82}, {k: 'mon', x: 50, y: 82}, {k: 'mon', x: 78, y: 82}]});
  let s = store.get('stageplot', sample()); if (!s || !Array.isArray(s.items)) s = sample();
  s.items = s.items.filter((it) => it && KINDS[it.k]);
  let sel = -1, drag = null;
  const labelOf = (it) => it.l || KINDS[it.k][0];
  const save = () => store.set('stageplot', s);
  const stage = h('div', {class: 'stagebox', id: 'sp-stage'});
  const band = h('input', {class: 'tapeline', id: 'sp-band', type: 'text', maxlength: '24', placeholder: 'バンド名', 'aria-label': 'バンド名'}); band.value = s.band || '';
  const label = h('input', {class: 'tapeline s', id: 'sp-label', type: 'text', maxlength: '10', placeholder: '図の中の物を選ぶ', 'aria-label': '選んだ物の名前'});
  const pos = (it) => `translate(${(2 + it.x * 2.96).toFixed(1)} ${(2 + it.y * 1.86).toFixed(1)})`;
  const draw = () => {
    stage.innerHTML = `<svg viewBox="0 0 300 190" width="100%" role="img" aria-label="ステージの配置。下が客席"><rect x="2" y="2" width="296" height="186" fill="#F4F0E4" stroke="#171717" stroke-width="3"/><text x="9" y="15" font-size="9" font-weight="700" fill="#8A8373">下手</text><text x="291" y="15" text-anchor="end" font-size="9" font-weight="700" fill="#8A8373">上手</text><text x="150" y="183" text-anchor="middle" font-size="9" font-weight="700" fill="#8A8373">客席</text>${s.items.map((it, i) => `<g class="it" data-i="${i}" transform="${pos(it)}"><rect x="-29" y="-14" width="58" height="28" rx="5" fill="${KINDS[it.k][1]}" stroke="${i === sel ? '#FF3B30' : '#171717'}" stroke-width="${i === sel ? 3.5 : 1.8}"/><text y="4" text-anchor="middle" font-size="${labelOf(it).length > 5 ? 9 : labelOf(it).length > 3 ? 10.5 : 12.5}" font-weight="700" fill="#171717" pointer-events="none">${esc(labelOf(it))}</text></g>`).join('')}</svg>`;
    label.value = sel >= 0 ? labelOf(s.items[sel]) : ''; label.disabled = sel < 0;
  };
  stage.addEventListener('pointerdown', (e) => {
    const g = e.target.closest ? e.target.closest('.it') : null;
    if (!g) { sel = -1; draw(); return; }
    e.preventDefault(); sel = Number(g.dataset.i);
    const it = s.items[sel], sz = shownSize(stage);
    drag = {x: e.clientX, y: e.clientY, ox: it.x, oy: it.y, w: sz.w || 300, h: sz.h || 190};
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* つかめなくても動く */ }
    draw();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || sel < 0) return;
    const it = s.items[sel];
    it.x = clamp(drag.ox + (e.clientX - drag.x) / drag.w * 100, 10, 90); it.y = clamp(drag.oy + (e.clientY - drag.y) / drag.h * 100, 12, 86);
    const g = $(`.it[data-i="${sel}"]`, stage); if (g) g.setAttribute('transform', pos(it));
  });
  const drop = () => { if (drag) { drag = null; save(); } };
  stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);
  band.addEventListener('input', () => { s.band = band.value; save(); });
  label.addEventListener('input', () => { if (sel < 0) return; s.items[sel].l = label.value; save(); const t = $(`.it[data-i="${sel}"] text`, stage); if (t) t.textContent = labelOf(s.items[sel]); });
  const chips = h('div', {class: 'chips', id: 'sp-add', role: 'group', 'aria-label': '置く物を足す'}, Object.entries(KINDS).map(([k, v]) => h('button', {class: 'chipb', type: 'button', 'data-k': k, text: '＋' + v[0]})));
  chips.addEventListener('click', (e) => { const b = e.target.closest('.chipb'); if (!b) return; if (s.items.length >= 24) { toast('置けるのは 24 個までです。'); return; } s.items.push({k: b.dataset.k, x: 50, y: 44}); sel = s.items.length - 1; save(); draw(); });
  const image = async () => {
    await fontsFor((s.band || '') + s.items.map(labelOf).join('') + 'セット図客席下手上手');
    const W = 1600, H = 1200, cv = h('canvas', {width: W, height: H}), c = cv.getContext('2d'), sx = 80, sy = 190, sw = W - 160, sh = H - 340;
    c.fillStyle = '#F4F0E4'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#171717'; c.font = FONT_D(64); c.fillText('セット図', 80, 124);
    fitText(c, s.band || '', 420, 120, W - 500, 46, FONT_B);
    c.lineWidth = 6; c.strokeStyle = '#171717'; c.strokeRect(sx, sy, sw, sh);
    c.fillStyle = '#8A8373'; c.font = FONT_B(30, 700); c.fillText('下手', sx + 18, sy + 46); c.textAlign = 'right'; c.fillText('上手', sx + sw - 18, sy + 46);
    c.textAlign = 'center'; c.font = FONT_B(40); c.fillText('客席', W / 2, sy + sh + 74);
    s.items.forEach((it) => {
      const x = sx + it.x / 100 * sw, y = sy + it.y / 100 * sh, bw = 230, bh = 104;
      c.fillStyle = KINDS[it.k][1]; c.beginPath(); if (c.roundRect) c.roundRect(x - bw / 2, y - bh / 2, bw, bh, 16); else c.rect(x - bw / 2, y - bh / 2, bw, bh); c.fill(); c.lineWidth = 5; c.stroke();
      c.fillStyle = '#171717'; fitText(c, labelOf(it), x, y + 15, bw - 24, 42, FONT_B);
    });
    showImage(cv, 'setzu.png', '');
  };
  B.append(rowEl(h('span', {class: 'tapewrap'}, band)), stage, chips,
    rowEl(h('span', {class: 'tapewrap'}, label), makeBtn({id: 'sp-del', label: '消す', aria: '選んだ物を消す', onPress: () => { if (sel < 0) { toast('消す物を、図の中で押して選んでください。'); return; } s.items.splice(sel, 1); sel = -1; save(); draw(); }})));
  F.append(makeBtn({id: 'sp-reset', label: '例に戻す', onPress: () => { s = sample(); sel = -1; band.value = s.band; save(); draw(); }}),
    makeFoot({id: 'sp-image', label: '画像にする', size: 96, onPress: () => buildImage(image)}),
    makeBtn({id: 'sp-clear', label: '空にする', onPress: () => { s.items = []; sel = -1; save(); draw(); }}));
  T.stageplot = () => s;
  draw();
};

/* ---------- 告知画像 ---------- */
VIEWS.flyer = (B, F) => {
  const FIELDS = [['date', '日付', '12/20（日）'], ['venue', '会場', '会場名（例）'], ['open', 'OPEN', '18:00'], ['start', 'START', '18:30'], ['price', '料金', '¥2,500（+1D）'], ['acts', '出演', '出演者A / 出演者B'], ['note', 'ひとこと', '']];
  const THEMES = [['黒', '#171717', '#FFF6E0', '#F5C400'], ['赤', '#D5402B', '#FFF6E0', '#171717'], ['黄', '#F5C400', '#171717', '#D5402B']];
  const s = store.get('flyer', null) || Object.fromEntries(FIELDS.map((f) => [f[0], f[2]]).concat([['theme', 0]]));
  s.theme = clamp(Math.round(num(s.theme)), 0, 2);
  const ol = h('ol', {id: 'fl-rows'});
  ol.innerHTML = FIELDS.map(([k, lab, ph]) => `<li><span class="no s">${lab}</span><input type="text" class="t" id="fl-${k}" data-k="${k}" maxlength="${k === 'acts' || k === 'note' ? 60 : 24}" value="${esc(s[k] || '')}" placeholder="${esc(ph)}" aria-label="${lab}"></li>`).join('');
  ol.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { s[k] = e.target.value; store.set('flyer', s); } });
  const textOut = () => ['【ライブのお知らせ】', [s.date, s.venue].filter(Boolean).join(' '), (s.open || s.start) ? `OPEN ${s.open || '--'} / START ${s.start || '--'}` : '', s.price ? `料金 ${s.price}` : '', s.acts ? `出演：${s.acts}` : '', s.note].filter(Boolean).join('\n');
  const image = async () => {
    await fontsFor(textOut() + 'LIVEOPENSTART出演料金');
    const [, bg, fg, ac] = THEMES[s.theme], W = 1080, cv = h('canvas', {width: W, height: W}), c = cv.getContext('2d');
    c.fillStyle = bg; c.fillRect(0, 0, W, W);
    c.fillStyle = ac; c.fillRect(70, 70, 190, 62); c.fillStyle = bg; c.font = FONT_D(40); c.fillText('LIVE', 92, 117);
    c.fillStyle = fg; fitText(c, s.date || '日付', 70, 300, W - 140, 150, FONT_D);
    fitText(c, s.venue || '会場', 70, 400, W - 140, 64, FONT_B);
    c.fillStyle = ac; c.fillRect(70, 446, W - 140, 10);
    c.fillStyle = fg; c.font = FONT_B(34, 700); c.fillText('OPEN', 70, 530); c.fillText('START', 420, 530);
    c.font = FONT_D(84); c.fillText(s.open || '--:--', 70, 630); c.fillText(s.start || '--:--', 420, 630);
    if (s.price) { c.font = FONT_B(34, 700); c.fillText('料金', 770, 530); fitText(c, s.price, 770, 620, W - 840, 54, FONT_B); }
    c.fillStyle = ac; c.fillRect(70, 680, W - 140, 4);
    c.fillStyle = fg; c.font = FONT_B(30, 700); c.fillText('出演', 70, 742);
    c.font = FONT_B(54); let y = 818;
    wrapText(c, s.acts || '', W - 140).slice(0, 3).forEach((ln) => { c.fillText(ln, 70, y); y += 70; });
    if (s.note) { c.font = FONT_B(34, 700); wrapText(c, s.note, W - 140).slice(0, 2).forEach((ln, i) => c.fillText(ln, 70, Math.max(y + 10, 980) + i * 46)); }
    showImage(cv, 'live.png', textOut());
  };
  const theme = makeKnob({id: 'fl-theme', label: '色', size: 'm', stepAngle: 44, options: THEMES.map((t, i) => [i, t[0]]), value: s.theme, onInput: (v) => { s.theme = Number(v); store.set('flyer', s); swatch.style.background = THEMES[s.theme][1]; swatch.style.color = THEMES[s.theme][2]; swatch.style.borderColor = THEMES[s.theme][3]; }});
  const swatch = h('div', {class: 'swatch', id: 'fl-swatch', 'aria-hidden': 'true', text: 'LIVE', style: `background:${THEMES[s.theme][1]};color:${THEMES[s.theme][2]};border-color:${THEMES[s.theme][3]}`});
  B.append(h('div', {class: 'paper form'}, ol), rowEl(theme.el, swatch));
  F.append(makeBtn({id: 'fl-copy', label: '文をコピー', onPress: () => copyText(textOut(), 'コピーしました。SNS に貼れます。')}), makeFoot({id: 'fl-image', label: '画像にする', size: 96, onPress: () => buildImage(image)}));
  T.flyer = () => textOut();
};

/* ---------- 取り置きメモ ---------- */
VIEWS.guestlist = (B, F) => {
  const sample = () => ({price: 2500, items: [{t: '山田さん（例）', n: 2}, {t: '佐藤さん（例）', n: 1}, {t: '学校の友だち（例）', n: 3}]});
  let s = store.get('guestlist', sample()); if (!s || !Array.isArray(s.items)) s = sample();
  s.price = clamp(Math.round(num(s.price, 2500)), 0, 20000);
  const segN = segEl('gl-total', 34), segG = segEl('gl-groups', 34, 'green'), info = lcdEl('gl-info');
  const total = () => s.items.reduce((a, x) => a + x.n, 0);
  const summary = () => { setSeg(segN, pad(total(), 3), `合計 ${total()} 枚`); setSeg(segG, pad(s.items.length, 3), `${s.items.length} 組`); info.innerHTML = `当日もらう合計 <b id="gl-yen">${yenOf(total() * s.price)}</b><small>チケット ${yenOf(s.price)} × ${total()} 枚</small>`; store.set('guestlist', s); };
  const list = paperList({id: 'gl', items: s.items, parse: (v) => clamp(Math.round(digits(v)), 0, 99), fmt: (n) => `${n}枚`, nameAria: '名前', numAria: '枚数', ph: '名前', onChange: summary});
  const textOut = () => `取り置き（${s.items.length} 組・合計 ${total()} 枚）\n${s.items.map((x, i) => `${i + 1}. ${x.t || '（名前なし）'} ${x.n}枚`).join('\n')}`;
  const price = makeKnob({id: 'gl-price', label: 'チケット代', size: 's', min: 0, max: 10000, step: 100, value: s.price, unit: '円', fmt: yenOf, onInput: (v) => { s.price = v; summary(); }});
  B.append(h('div', {class: 'row', style: 'gap:14px'}, labWin('合計の枚数', segN), labWin('組', segG)), list.el, info,
    rowEl(...list.tools(), price.el, makeBtn({id: 'gl-copy', label: 'コピー', onPress: () => copyText(textOut(), 'コピーしました。受付に送れます。')})));
  F.append(makeBtn({id: 'gl-reset', label: '例に戻す', onPress: () => { const d = sample(); s.price = d.price; price.set(d.price); list.reset(d.items); }}),
    makeFoot({id: 'gl-add', label: '名前を足す', size: 96, onPress: () => list.add({t: '', n: 1}, true)}));
  list.render();
};

/* ---------- カンペ ---------- */
VIEWS.prompter = (B, F) => {
  const SAMPLE = '（例）こんばんは、◯◯です。\n今日は来てくれてありがとうございます。\n\n次の曲は、去年の夏に作った曲です。\n\n物販は、入口の横でやっています。\nこのあとも、最後まで楽しんでいってください。';
  const s = store.get('prompter', {text: SAMPLE, speed: 4, size: 26}) || {};
  if (typeof s.text !== 'string') s.text = SAMPLE;
  s.speed = clamp(Math.round(num(s.speed, 4)), 1, 10); s.size = clamp(Math.round(num(s.size, 26)), 18, 44);
  let off = 0, running = false, raf = 0, last = 0;
  const inner = h('div', {class: 'scrolltext', id: 'pr-text'}), view = h('div', {class: 'scrollwin', id: 'pr-view'}, inner, h('i', {class: 'readline'}));
  /* 最後の行が、読む線（上から 92px）を過ぎたところで止まる */
  const limit = () => Math.max(0, inner.scrollHeight - 200 - 92);
  const place = () => { inner.style.transform = `translateY(${(-off).toFixed(1)}px)`; view.dataset.off = String(Math.round(off)); };
  const apply = () => { inner.textContent = s.text || '（「書く」で、読む文を入れてください）'; inner.style.fontSize = s.size + 'px'; off = Math.min(off, limit()); place(); store.set('prompter', s); };
  const show = () => { goBtn.setLabel(running ? 'PAUSE' : 'START'); lamp(running); };
  const stop = () => { running = false; cancelAnimationFrame(raf); keepAwake('prompter', false); show(); };
  const step = (ts) => {
    if (!running) return;
    const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000)); last = ts;
    off += (6 + s.speed * 8) * dt;
    if (off >= limit()) { off = limit(); place(); stop(); return; }
    place(); raf = requestAnimationFrame(step);
  };
  const goBtn = makeFoot({id: 'pr-go', label: 'START', size: 100, onPress: () => {
    if (running) { stop(); return; }
    if (off >= limit() - 1) off = 0;
    running = true; last = performance.now(); keepAwake('prompter', true); raf = requestAnimationFrame(step); show();
  }});
  const speed = makeKnob({id: 'pr-speed', label: '速さ', size: 'm', min: 1, max: 10, step: 1, value: s.speed, onInput: (v) => { s.speed = v; store.set('prompter', s); }});
  const size = makeKnob({id: 'pr-size', label: '文字', size: 'm', min: 18, max: 44, step: 2, value: s.size, onInput: (v) => { s.size = v; apply(); }});
  const edit = () => {
    stop();
    openSheet(`<h2><small>カンペ</small>読む文を書く</h2><p>自分で書いた MC や歌詞を貼れます。この端末の中にだけ残ります。</p><textarea class="copybox" id="pr-edit" rows="10" aria-label="読む文">${esc(s.text)}</textarea><div class="sh-row"><button class="sh-btn" type="button" data-close>やめる</button><button class="sh-btn main" id="pr-save" type="button">これにする</button></div>`);
    $('#pr-save').addEventListener('click', () => { s.text = $('#pr-edit').value; off = 0; closeSheet(); apply(); });
  };
  B.append(view, rowEl(speed.el, makeBtn({id: 'pr-write', label: '書く', aria: '読む文を書く', onPress: edit}), size.el));
  F.append(makeFoot({id: 'pr-top', label: '頭へ', size: 66, onPress: () => { off = 0; place(); }}), goBtn);
  apply(); show();
  return () => { running = false; cancelAnimationFrame(raf); keepAwake('prompter', false); };
};

/* ---------- スタジオ割り勘 ---------- */
VIEWS.split = (B, F) => {
  const s = Object.assign({rate: 2400, hours: 2, people: 4, gear: 0, unit: 100}, store.get('split', {}) || {});
  const seg = segEl('sw-per', 50), lcd = lcdEl('sw-lcd');
  let summary = '';
  const calc = () => {
    const rate = Math.max(0, num(s.rate)), hours = Math.max(0, num(s.hours)), people = Math.max(1, Math.round(num(s.people, 1))), gear = Math.max(0, num(s.gear)), unit = [1, 10, 100].includes(Number(s.unit)) ? Number(s.unit) : 100;
    const total = Math.round(rate * hours + gear), per = Math.ceil(total / people / unit) * unit, collect = per * people, rest = collect - total;
    setSeg(seg, pad(per, 6), `1人 ${yenOf(per)}`); seg.dataset.yen = yenOf(per);
    lcd.innerHTML = `合計 <b id="sw-total">${yenOf(total)}</b><div class="two"><span>集める <span id="sw-collect">${yenOf(collect)}</span></span><span>あまり <span id="sw-rest">${yenOf(rest)}</span></span></div><small>部屋 ${yenOf(rate)} × ${hours} 時間${gear ? ' ＋ 機材 ' + yenOf(gear) : ''}</small>`;
    summary = `スタジオ代\n合計 ${yenOf(total)}（部屋 ${yenOf(rate)} × ${hours}時間${gear ? '・機材 ' + yenOf(gear) : ''}）\n1人 ${yenOf(per)} × ${people}人${rest ? `（あまり ${yenOf(rest)}）` : ''}`;
    store.set('split', s);
  };
  const K = [['rate', '1時間', 0, 12000, 100, '円', yenOf], ['hours', '時間', 0.5, 8, 0.5, '時間', (v) => `${v}時間`], ['people', '人数', 1, 12, 1, '人', (v) => `${v}人`], ['gear', '機材レンタル', 0, 10000, 100, '円', yenOf]];
  const knobs = K.map(([k, label, min, max, step, unit, fmt]) => makeKnob({id: 'sw-' + k, label, size: 's', min, max, step, value: s[k], unit, fmt, onInput: (v) => { s[k] = v; calc(); }}).el);
  const unit = makeToggle({id: 'sw-unit', label: '切り上げ', options: [[100, '100円'], [10, '10円'], [1, '1円']], value: s.unit, onInput: (v) => { s.unit = Number(v); calc(); }});
  B.append(winEl(seg, '円／1人'), lcd, h('div', {class: 'grid3'}, knobs.slice(0, 3)), rowEl(knobs[3], unit.el));
  F.append(makeFoot({id: 'sw-copy', label: 'コピー', size: 92, onPress: () => copyText(summary, 'コピーしました。メンバーに送れます。')}));
  calc();
};

/* ---------- 五度圏 ---------- */
VIEWS.circle = (B, F) => {
  const MAJ = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'], MIN = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  const s = store.get('circle', {i: 0, minor: false}) || {};
  s.i = clamp(Math.round(num(s.i)), 0, 11); s.minor = !!s.minor;
  const lcd = lcdEl('cf-lcd');
  const pcOf = (name) => (LETTER_PC[name[0]] + (name.includes('♯') ? 1 : name.includes('♭') ? -1 : 0) + 12) % 12;
  const keys = () => (s.minor ? MIN : MAJ);
  const chords = () => { const sc = spellScale(keys()[s.i], s.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]), q = s.minor ? ['m', 'dim', '', 'm', 'm', '', ''] : ['', 'm', 'm', '', '', 'm', 'dim']; return sc.map((n, k) => n + q[k]); };
  const paint = () => {
    const k = keys(), mode = s.minor ? 'マイナー' : 'メジャー', i = s.i;
    lcd.innerHTML = `<span class="big" id="cf-key">${k[i]} ${mode}</span><small id="cf-sig">${i === 0 ? '調号なし' : i <= 6 ? `♯ が ${i} つ` : `♭ が ${12 - i} つ`}</small><hr><small>${s.minor ? 'Ⅰm Ⅱdim ♭Ⅲ Ⅳm Ⅴm ♭Ⅵ ♭Ⅶ' : 'Ⅰ Ⅱm Ⅲm Ⅳ Ⅴ Ⅵm Ⅶdim'}</small><div id="cf-chords">${chords().join(' ')}</div><hr><small id="cf-rel">平行調 ${(s.minor ? MAJ : MIN)[i]}${s.minor ? '' : 'm'}　属調 ${k[(i + 1) % 12]}${s.minor ? 'm' : ''}　下属調 ${k[(i + 11) % 12]}${s.minor ? 'm' : ''}</small>`;
    store.set('circle', s);
  };
  const slot = h('div', {class: 'row'});
  const mode = makeToggle({id: 'cf-mode', label: '調', options: [[0, 'メジャー'], [1, 'マイナー']], value: s.minor ? 1 : 0, onInput: (v) => { s.minor = !!Number(v); build(); paint(); }});
  const build = () => {
    const knob = makeKnob({id: 'cf-key-k', label: 'キー（右に回すと 5 度上）', size: 'xl', circle: true, options: keys().map((n, i) => [i, s.minor ? n + 'm' : n]), value: s.i, onInput: (v) => { s.i = Number(v); paint(); }});
    slot.replaceChildren(knob.el, mode.el);
  };
  B.append(lcd, slot);
  build();
  F.append(makeFoot({id: 'cf-play', label: '鳴らす', size: 92, onPress: () => {
    const t = pcOf(keys()[s.i]), q = s.minor ? 'm' : '';
    try { playChords([{root: t, q}, {root: t + 5, q}, {root: t + 7, q}, {root: t, q}], 2); } catch (e) { toast(SOUND_HELP); }
  }}));
  paint();
};

/* ---------- キー判定 ---------- */
VIEWS.keyfinder = (B, F) => {
  const MAJ = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], MIN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  const DIA = [[0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [9, 'm'], [11, 'dim']];
  const s = store.get('keyfinder', {src: 'Am  F  C  G'}) || {}; if (typeof s.src !== 'string') s.src = '';
  const input = h('textarea', {id: 'kf-in', rows: '2', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'コード進行'}); input.value = s.src;
  const out = h('div', {id: 'kf-out', 'aria-live': 'polite'});
  let chords = [];
  const paint = () => {
    chords = s.src.split(/[\s|]+/).map(parseChord).filter(Boolean);
    store.set('keyfinder', s);
    if (!chords.length) { out.innerHTML = '<small>コードを入れると、キーの候補が出ます</small>'; return; }
    const rows = [];
    for (let k = 0; k < 12; k++) {
      const inKey = (c) => DIA.some(([d, kind]) => (k + d) % 12 === c.root && kind === c.kind);
      const hit = chords.filter(inKey).length, first = chords[0], last = chords[chords.length - 1];
      const isI = (c) => c.root === k && c.kind === '', isVI = (c) => c.root === (k + 9) % 12 && c.kind === 'm';
      const minor = (isVI(first) || isVI(last)) && !isI(first);
      rows.push({k, hit, minor, score: hit + (isI(first) || isVI(first) ? 0.5 : 0) + (isI(last) || isVI(last) ? 0.5 : 0), outs: chords.filter((c) => !inKey(c)).map((c) => c.text)});
    }
    rows.sort((a, b) => b.score - a.score || a.k - b.k);
    const top = rows.filter((r) => r.hit > 0).slice(0, 3);
    if (!top.length) { out.innerHTML = '<small>合うキーが見つかりません。コードの書き方を確かめてください</small>'; return; }
    const t = top[0], tonic = t.minor ? MIN[(t.k + 9) % 12] : MAJ[t.k];
    const dia = t.minor ? spellScale(tonic, [0, 2, 3, 5, 7, 8, 10]).map((n, i) => n + ['m', 'dim', '', 'm', 'm', '', ''][i]) : spellScale(tonic, [0, 2, 4, 5, 7, 9, 11]).map((n, i) => n + ['', 'm', 'm', '', '', 'm', 'dim'][i]);
    out.innerHTML = top.map((r, i) => `<div class="kr"><b>${i + 1}</b> ${r.minor ? `${MIN[(r.k + 9) % 12]} マイナー` : `${MAJ[r.k]} メジャー`} <small style="display:inline">合う ${r.hit}/${chords.length}${r.outs.length ? '　外：' + esc([...new Set(r.outs)].join(' ')) : ''}</small></div>`).join('')
      + `<hr><small>1 のキーの基本のコード</small><div id="kf-dia">${dia.join(' ')}</div>`;
  };
  input.addEventListener('input', () => { s.src = input.value; paint(); });
  B.append(h('div', {class: 'lcd'}, h('small', {text: 'コード進行を入れる（例が入っています）'}), input), h('div', {class: 'lcd grow'}, h('small', {text: 'キーの候補（合うコードが多い順）'}), out),
    h('div', {class: 'print', text: 'メジャーと平行調のマイナーは、同じ音でできている'}));
  F.append(makeFoot({id: 'kf-play', label: '鳴らす', size: 92, onPress: () => { if (!chords.length) { toast('先にコードを入れてください。'); return; } try { playChords(chords.slice(0, 16).map((c) => ({root: c.root, q: c.q})), 2); } catch (e) { toast(SOUND_HELP); } }}));
  paint();
};

/* ---------- 進行サイコロ ---------- */
VIEWS.dice = (B, F) => {
  const PROG = [
    ['王道進行', ['Ⅳ', 'Ⅴ', 'Ⅲm', 'Ⅵm'], [[5, ''], [7, ''], [4, 'm'], [9, 'm']]],
    ['カノン進行', ['Ⅰ', 'Ⅴ', 'Ⅵm', 'Ⅲm', 'Ⅳ', 'Ⅰ', 'Ⅳ', 'Ⅴ'], [[0, ''], [7, ''], [9, 'm'], [4, 'm'], [5, ''], [0, ''], [5, ''], [7, '']]],
    ['小室進行', ['Ⅵm', 'Ⅳ', 'Ⅴ', 'Ⅰ'], [[9, 'm'], [5, ''], [7, ''], [0, '']]],
    ['循環（イチロクニーゴー）', ['Ⅰ', 'Ⅵm', 'Ⅱm', 'Ⅴ'], [[0, ''], [9, 'm'], [2, 'm'], [7, '']]],
    ['ツーファイブワン', ['Ⅱm7', 'Ⅴ7', 'ⅠM7'], [[2, 'm7'], [7, '7'], [0, 'M7']]],
    ['ポップパンク進行', ['Ⅰ', 'Ⅴ', 'Ⅵm', 'Ⅳ'], [[0, ''], [7, ''], [9, 'm'], [5, '']]],
    ['丸サ進行', ['ⅣM7', 'Ⅲ7', 'Ⅵm7', 'Ⅰ7'], [[5, 'M7'], [4, '7'], [9, 'm7'], [0, '7']]],
    ['アンダルシア進行', ['Ⅵm', 'Ⅴ', 'Ⅳ', 'Ⅲ'], [[9, 'm'], [7, ''], [5, ''], [4, '']]]
  ];
  const SH = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], FL = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const s = store.get('dice', {key: 0, n: 0, rollKey: 0}) || {};
  s.key = clamp(Math.round(num(s.key)), 0, 11); s.n = clamp(Math.round(num(s.n)), 0, PROG.length - 1); s.rollKey = s.rollKey ? 1 : 0;
  const seg = segEl('dc-n', 60), lcd = lcdEl('dc-lcd');
  const names = () => ([1, 3, 5, 8, 10].includes(s.key) ? FL : SH);
  const chordNames = () => PROG[s.n][2].map(([d, q]) => names()[(s.key + d) % 12] + q);
  const paint = () => {
    setSeg(seg, String(s.n + 1), `${s.n + 1} 番`);
    lcd.innerHTML = `<span class="big" id="dc-name">${PROG[s.n][0]}</span><small id="dc-deg">${PROG[s.n][1].join(' → ')}</small><hr><div id="dc-chords">${chordNames().join('  ')}</div><small>キー ${names()[s.key]}</small>`;
    store.set('dice', s);
  };
  const key = makeKnob({id: 'dc-key', label: 'キー', size: 'x', options: NOTE12.map((n, i) => [i, n]), value: s.key, onInput: (v) => { s.key = Number(v); paint(); }});
  const both = makeToggle({id: 'dc-both', label: 'キーも振る', options: [[1, '入'], [0, '切']], value: s.rollKey, onInput: (v) => { s.rollKey = Number(v); store.set('dice', s); }});
  B.append(rowEl(winEl(seg, '出た目'), h('div', {class: 'print', text: `目は 1〜${PROG.length}`})), lcd, rowEl(key.el, both.el));
  F.append(makeFoot({id: 'dc-play', label: '鳴らす', size: 66, onPress: () => { try { playChords(PROG[s.n][2].map(([d, q]) => ({root: s.key + d, q})), 2); } catch (e) { toast(SOUND_HELP); } }}),
    makeFoot({id: 'dc-roll', label: '振る', size: 100, onPress: () => { let n = rnd(PROG.length); if (n === s.n) n = (n + 1 + rnd(PROG.length - 1)) % PROG.length; s.n = n; if (s.rollKey) { s.key = rnd(12); key.set(s.key); } paint(); }}));
  T.dice = () => ({n: s.n, key: s.key, chords: chordNames()});
  paint();
};

/* ---------- 移調楽器 ---------- */
VIEWS.transposing = (B, F) => {
  const INST = {bb: ['B♭管', 2, 'トランペット・クラリネット・テナーサックスなど'], eb: ['E♭管', 9, 'アルトサックス・バリトンサックスなど'], f: ['F管', 7, 'ホルンなど']};
  const s = store.get('transposing', {inst: 'bb', dir: 'w2c', pc: 0}) || {};
  if (!INST[s.inst]) s.inst = 'bb'; if (s.dir !== 'c2w') s.dir = 'w2c'; s.pc = clamp(Math.round(num(s.pc)), 0, 11);
  const lcd = lcdEl('tr-lcd');
  const concert = () => (s.dir === 'w2c' ? (s.pc - INST[s.inst][1] + 12) % 12 : s.pc);
  const paint = () => {
    const [name, shift, who] = INST[s.inst], other = s.dir === 'w2c' ? (s.pc - shift + 12) % 12 : (s.pc + shift) % 12;
    lcd.innerHTML = `<span class="big" id="tr-main">${s.dir === 'w2c' ? `楽譜の ${NOTE12[s.pc]} ＝ 実音 ${NOTE12[other]}` : `実音 ${NOTE12[s.pc]} ＝ 楽譜の ${NOTE12[other]}`}</span><small>${name}：${who}</small><hr><div id="tr-key">実音 ${NOTE12[concert()]} メジャーの曲 → ${name}の楽譜は ${NOTE12[(concert() + shift) % 12]} メジャー</div>`;
    store.set('transposing', s);
  };
  const knob = makeKnob({id: 'tr-pc', label: '音', size: 'x', options: NOTE12.map((n, i) => [i, n]), value: s.pc, onInput: (v) => { s.pc = Number(v); paint(); }});
  const inst = makeToggle({id: 'tr-inst', label: '楽器', options: [['bb', 'B♭管'], ['eb', 'E♭管'], ['f', 'F管']], value: s.inst, onInput: (v) => { s.inst = v; paint(); }});
  const dir = makeToggle({id: 'tr-dir', label: 'ツマミの音は', options: [['w2c', '楽譜'], ['c2w', '実音']], value: s.dir, onInput: (v) => { s.dir = v; paint(); }});
  B.append(lcd, rowEl(knob.el, h('div', {class: 'col'}, inst.el, dir.el)));
  F.append(makeFoot({id: 'tr-play', label: '実音を鳴らす', size: 92, onPress: () => { try { pluck(60 + concert()); } catch (e) { toast(SOUND_HELP); } }}));
  paint();
};

/* ---------- 音域チェック ---------- */
VIEWS.range = (B, F) => {
  const SH = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const vname = (m) => (m < 33 ? 'lowlow' : ['low', 'mid1', 'mid2', 'hi', 'hihi', 'hihihi'][Math.min(5, Math.floor((m - 33) / 12))]) + SH[m % 12];
  const s = Object.assign({m: 57, lo: null, hi: null}, store.get('range', {}) || {});
  s.m = clamp(Math.round(num(s.m, 57)), 33, 93);
  const tone = makeTone(), seg = segEl('vr-hz', 46), now = h('span', {class: 'wtext', id: 'vr-now'}), lcd = lcdEl('vr-lcd');
  const paint = () => {
    const f = hzOf(s.m); setSeg(seg, pad(f.toFixed(1), 6), `${f.toFixed(1)} ヘルツ`);
    now.textContent = `${vname(s.m)}（${SH[s.m % 12]}${Math.floor(s.m / 12) - 1}）`;
    const span = s.lo != null && s.hi != null && s.hi >= s.lo ? s.hi - s.lo : null;
    lcd.innerHTML = `<dl><dt>最低</dt><dd id="vr-lo">${s.lo == null ? '--' : vname(s.lo)}</dd><dt>最高</dt><dd id="vr-hi">${s.hi == null ? '--' : vname(s.hi)}</dd></dl><small id="vr-span">${span == null ? '音を動かして、出せる一番低い音と高い音で印をつける' : `広さ：${Math.floor(span / 12)} オクターブ${span % 12 ? 'と ' + (span % 12) + ' 半音' : ''}`}</small>`;
    tone.set(f); store.set('range', s);
  };
  const show = () => { goBtn.setLabel(tone.on ? 'OFF' : 'ON'); lamp(tone.on); };
  const knob = makeKnob({id: 'vr-note', label: '音の高さ', size: 'l', min: 33, max: 93, step: 1, value: s.m, travel: 300, showValue: false, pm: true, onInput: (v) => {
    s.m = v; paint();
    if (!tone.on) { try { if (AC && AC.state === 'running') pluckAt(s.m, AC.currentTime + 0.01); } catch (e) { /* 音なしで進む */ } }
  }});
  const goBtn = makeFoot({id: 'vr-go', label: 'ON', size: 100, onPress: () => { if (tone.on) tone.stop(); else { try { tone.start(hzOf(s.m), 'triangle', 0.2); } catch (e) { toast(SOUND_HELP); } } show(); }});
  B.append(h('div', {class: 'win colw'}, seg, now, h('span', {class: 'unit', text: 'Hz'})), lcd, rowEl(knob.el),
    rowEl(makeBtn({id: 'vr-setlo', label: 'ここが最低', onPress: () => { s.lo = s.m; if (s.hi != null && s.hi < s.lo) s.hi = null; paint(); }}), makeBtn({id: 'vr-clear', label: '印を消す', onPress: () => { s.lo = null; s.hi = null; paint(); }}), makeBtn({id: 'vr-sethi', label: 'ここが最高', onPress: () => { s.hi = s.m; if (s.lo != null && s.lo > s.hi) s.lo = null; paint(); }})));
  F.append(goBtn);
  T.vname = vname; T.range = () => ({on: tone.on, m: s.m, lo: s.lo, hi: s.hi});
  paint(); show();
  return () => tone.stop();
};

/* ---------- 周波数と音名 ---------- */
VIEWS.freq = (B, F) => {
  const s = Object.assign({pc: 9, oct: 4}, store.get('freq', {}) || {});
  s.pc = clamp(Math.round(num(s.pc, 9)), 0, 11); s.oct = clamp(Math.round(num(s.oct, 4)), 0, 8);
  let typed = null;
  const seg = h('button', {class: 'seg', id: 'fn-hz', type: 'button', style: '--h:50px', 'aria-label': '周波数を数字で入れる'}), lcd = lcdEl('fn-lcd');
  const midi = () => 12 * (s.oct + 1) + s.pc;
  const show = (f) => (f >= 1000 ? f.toFixed(1) : f.toFixed(2));
  const paint = () => {
    const f = typed == null ? hzOf(midi()) : typed;
    setSeg(seg, pad(show(f), 7));
    let head;
    if (typed == null) head = `<span class="big" id="fn-main">${noteOf(midi())} ＝ ${show(f)} Hz</span>`;
    else { const x = 69 + 12 * Math.log2(f / Drone.s.a4), n = Math.round(x), cent = Math.round((x - n) * 100); head = `<span class="big" id="fn-main">${show(f)} Hz ≒ ${noteOf(n)}</span><small id="fn-cent">${cent === 0 ? 'ぴったり' : `${noteOf(n)} より ${Math.abs(cent)} セント${cent > 0 ? '高い' : '低い'}`}</small>`; }
    lcd.innerHTML = `${head}<small>基準 A=${Drone.s.a4}（基準音のペダルと共通）</small><hr><div class="two" id="fn-oct">${[1, 2, 3, 4, 5, 6].map((o) => `<span>${NOTE12[s.pc]}${o} ${show(hzOf(12 * (o + 1) + s.pc))}</span>`).join('')}</div>`;
    store.set('freq', s);
  };
  const note = makeKnob({id: 'fn-pc', label: '音名', size: 'x', options: NOTE12.map((n, i) => [i, n]), value: s.pc, onInput: (v) => { s.pc = Number(v); typed = null; paint(); }});
  const oct = makeKnob({id: 'fn-oct-k', label: 'オクターブ', size: 'm', stepAngle: 26, options: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, String(n)]), value: s.oct, onInput: (v) => { s.oct = Number(v); typed = null; paint(); }});
  seg.addEventListener('click', async () => {
    const v = await askNumber({title: '周波数', value: Number(show(typed == null ? hzOf(midi()) : typed)), min: 16, max: 20000, unit: 'Hz'}); if (v == null) return;
    typed = v; const n = clamp(Math.round(69 + 12 * Math.log2(v / Drone.s.a4)), 12, 119); s.pc = n % 12; s.oct = Math.floor(n / 12) - 1; note.set(s.pc); oct.set(clamp(s.oct, 0, 8)); paint();
  });
  B.append(winEl(seg, 'Hz'), lcd, rowEl(note.el, oct.el));
  F.append(makeFoot({id: 'fn-play', label: '鳴らす', size: 92, onPress: () => {
    try { const ac = audio(), t = ac.currentTime, f = clamp(typed == null ? hzOf(midi()) : typed, 20, 16000), o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 1.3); } catch (e) { toast(SOUND_HELP); }
  }}));
  paint();
};

/* ---------- テスト音 ---------- */
VIEWS.testtone = (B, F) => {
  const s = Object.assign({kind: 'sine', hz: 1000, db: -24}, store.get('testtone', {}) || {});
  if (!['sine', 'pink', 'sweep'].includes(s.kind)) s.kind = 'sine';
  s.hz = clamp(num(s.hz, 1000), 20, 20000); s.db = clamp(Math.round(num(s.db, -24)), -40, -6);
  const fOf = (i) => 20 * Math.pow(1000, i / 120), iOf = (f) => clamp(Math.round(120 * Math.log(f / 20) / Math.log(1000)), 0, 120);
  const nice = (f) => (f >= 1000 ? Math.round(f / 10) * 10 : f >= 100 ? Math.round(f) : Math.round(f * 10) / 10);
  const label = (f) => (f >= 1000 ? `${(f / 1000).toFixed(f % 1000 === 0 ? 0 : 2)}kHz` : `${f}Hz`);
  const seg = segEl('ts-hz', 54), lcd = lcdEl('ts-lcd');
  let node = null, timer = 0, freq = null;
  const gain = () => Math.pow(10, s.db / 20);
  const stop = () => {
    clearTimeout(timer); if (!node) return; const n = node; node = null;
    n.g.gain.setTargetAtTime(0, AC.currentTime, 0.03); setTimeout(() => { try { n.src.stop(); n.src.disconnect(); n.g.disconnect(); } catch (e) { /* 止まっている */ } }, 250);
    keepAwake('tone', false); show();
  };
  const start = () => {
    const ac = audio(), g = ac.createGain(); g.gain.value = 0; g.connect(ac.destination);
    let src;
    if (s.kind === 'pink') {
      const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; }
      src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    } else {
      src = ac.createOscillator(); src.type = 'sine';
      if (s.kind === 'sweep') { src.frequency.setValueAtTime(20, ac.currentTime); src.frequency.exponentialRampToValueAtTime(20000, ac.currentTime + 10); timer = setTimeout(stop, 10300); }
      else src.frequency.value = s.hz;
    }
    src.connect(g); src.start(); g.gain.setTargetAtTime(gain(), ac.currentTime, 0.05);
    node = {src, g}; keepAwake('tone', true); show();
  };
  const show = () => { goBtn.setLabel(node ? 'OFF' : 'ON'); lamp(!!node); };
  const paint = () => {
    setSeg(seg, s.kind === 'sine' ? pad(nice(s.hz), 5) : '-----', s.kind === 'sine' ? `${nice(s.hz)} ヘルツ` : s.kind === 'pink' ? 'ピンクノイズ' : 'スイープ');
    lcd.innerHTML = `<span id="ts-kind">${s.kind === 'sine' ? `サイン波 ${label(nice(s.hz))}` : s.kind === 'pink' ? 'ピンクノイズ（低い音から高い音まで）' : 'スイープ（20Hz → 20kHz を 10 秒で）'}</span><small>音量 ${s.db} dB。小さい音から始めて、耳とスピーカーを守る</small>`;
    if (node && s.kind === 'sine') node.src.frequency.setTargetAtTime(s.hz, AC.currentTime, 0.02);
    if (node) node.g.gain.setTargetAtTime(gain(), AC.currentTime, 0.03);
    store.set('testtone', s);
  };
  const kind = makeKnob({id: 'ts-kind-k', label: '種類', size: 'm', stepAngle: 44, options: [['sine', 'サイン'], ['pink', 'ピンク'], ['sweep', 'スイープ']], value: s.kind, onInput: (v) => { const was = !!node; stop(); s.kind = v; paint(); if (was) { try { start(); } catch (e) { toast(SOUND_HELP); } } }});
  freq = makeKnob({id: 'ts-freq', label: '周波数', size: 'm', min: 0, max: 120, step: 1, value: iOf(s.hz), travel: 300, fmt: (i) => label(nice(fOf(i))),
    ask: () => askNumber({title: '周波数', value: nice(s.hz), min: 20, max: 20000, unit: 'Hz'}).then((v) => { if (v == null) return null; s.hz = v; paint(); freq.set(iOf(v)); return null; }),
    onInput: (i) => { s.hz = nice(fOf(i)); paint(); }});
  const level = makeKnob({id: 'ts-db', label: '音量', size: 's', min: -40, max: -6, step: 2, value: Math.round(s.db / 2) * 2, unit: 'dB', fmt: (v) => `${v}dB`, onInput: (v) => { s.db = v; paint(); }});
  const goBtn = makeFoot({id: 'ts-go', label: 'ON', size: 100, onPress: () => { if (node) stop(); else { try { start(); } catch (e) { toast(SOUND_HELP); } } }});
  B.append(winEl(seg, 'Hz'), lcd, rowEl(kind.el, freq.el, level.el),
    rowEl(...[100, 440, 1000, 10000].map((f) => makeBtn({id: 'ts-p' + f, label: label(f), aria: `${label(f)} にする`, onPress: () => { s.hz = f; if (s.kind !== 'sine') { const was = !!node; stop(); s.kind = 'sine'; kind.set('sine'); if (was) { try { start(); } catch (e) { toast(SOUND_HELP); } } } freq.set(iOf(f)); paint(); }}))));
  F.append(goBtn);
  T.testtone = () => ({on: !!node, hz: s.hz, kind: s.kind, db: s.db});
  paint(); show();
  return () => stop();
};

/* ---------- ラウドネス測定 ---------- */
/* ITU-R BS.1770 の手順：K 特性のフィルター → 400 ミリ秒の区切り（75% 重ね）→ −70 LUFS と相対 −10 の 2 段のゲート */
function loudnessOf(chans, sr) {
  const B1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], A1 = [-1.69065929318241, 0.73248077421585], A2 = [-1.99004745483398, 0.99007225036621];
  const hop = Math.round(sr * 0.1), nHop = Math.floor(chans[0].length / hop);
  if (nHop < 4) return null;
  const e = chans.map(() => new Float64Array(nHop));
  let peak = 0;
  chans.forEach((x, ch) => {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, v1 = 0, v2 = 0, acc = 0, k = 0, cnt = 0;
    for (let i = 0, n = nHop * hop; i < n; i++) {
      const xi = x[i], a = xi < 0 ? -xi : xi; if (a > peak) peak = a;
      const y = B1[0] * xi + B1[1] * x1 + B1[2] * x2 - A1[0] * y1 - A1[1] * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y;
      const v = y - 2 * u1 + u2 - A2[0] * v1 - A2[1] * v2; u2 = u1; u1 = y; v2 = v1; v1 = v;
      acc += v * v; if (++cnt === hop) { e[ch][k++] = acc; acc = 0; cnt = 0; }
    }
  });
  const L = (z) => -0.691 + 10 * Math.log10(z), blocks = [];
  for (let j = 0; j + 4 <= nHop; j++) { let z = 0; for (let ch = 0; ch < e.length; ch++) z += (e[ch][j] + e[ch][j + 1] + e[ch][j + 2] + e[ch][j + 3]) / (4 * hop); blocks.push(z); }
  const g1 = blocks.filter((z) => z > 0 && L(z) > -70), peakDb = 20 * Math.log10(peak || 1e-9);
  if (!g1.length) return {lufs: null, peak: peakDb};
  const rel = L(g1.reduce((a, b) => a + b, 0) / g1.length) - 10, g2 = g1.filter((z) => L(z) > rel);
  return {lufs: L(g2.reduce((a, b) => a + b, 0) / g2.length), peak: peakDb};
}
T.loudnessOf = loudnessOf;
VIEWS.lufs = (B, F) => {
  const s = Object.assign({target: -14}, store.get('lufs', {}) || {});
  s.target = clamp(Math.round(num(s.target, -14)), -24, -8);
  let res = null, busy = false, name = '', err = '', alive = true;
  const seg = segEl('lu-val', 56), lcd = lcdEl('lu-lcd');
  const file = h('input', {type: 'file', id: 'lu-file', accept: 'audio/*', hidden: true, 'aria-label': '音源のファイル'});
  const paint = () => {
    const ok = res && res.lufs != null;
    setSeg(seg, ok ? pad(res.lufs.toFixed(1), 6) : ' ---.-', ok ? `${res.lufs.toFixed(1)} LUFS` : 'まだ測っていません');
    lamp(busy);
    if (busy) lcd.innerHTML = `測っています…<small>${esc(name)}</small>`;
    else if (err) lcd.innerHTML = `${esc(err)}<small>${esc(name)}</small>`;
    else if (!res) lcd.innerHTML = '「音源を選ぶ」で、手元の曲の大きさを測ります<small>曲はこの端末の中だけで測り、どこにも送りません。</small>';
    else if (!ok) lcd.innerHTML = `ほぼ無音でした<small>${esc(name)}</small>`;
    else { const d = s.target - res.lufs; lcd.innerHTML = `<span id="lu-name">${esc(name)}</span><div class="two"><span>ピーク <span id="lu-peak">${res.peak.toFixed(1)}</span> dBFS</span><span>長さ ${fmtTime(res.dur)}</span></div><hr><span id="lu-diff">目標 ${s.target} まで：${Math.abs(d) < 0.05 ? 'ちょうど' : `${Math.abs(d).toFixed(1)} dB ${d > 0 ? '小さい' : '大きい'}`}</span><small>配信では、大きすぎる曲は自動で下げて再生されます。数字は出す先の案内で確かめてください。</small>`; }
    store.set('lufs', s);
  };
  const measure = async (f) => {
    busy = true; err = ''; res = null; name = f.name; paint();
    try {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) throw new Error('none');
      const raw = await f.arrayBuffer();
      const buf = await new Promise((ok, ng) => { const c = new OAC(2, 4800, 48000), p = c.decodeAudioData(raw, ok, ng); if (p && p.catch) p.catch(ng); });
      if (buf.duration > 900) throw new Error('long');
      await new Promise((r) => setTimeout(r, 30));
      const chans = []; for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) chans.push(buf.getChannelData(c));
      const r = loudnessOf(chans, buf.sampleRate);
      if (!r) throw new Error('short');
      res = Object.assign(r, {dur: buf.duration});
    } catch (e) { res = null; err = e && e.message === 'long' ? '15 分より長い音源は測れません。' : e && e.message === 'short' ? '短すぎて測れません（0.4 秒以上の音源で）。' : 'この音源は読めませんでした。mp3・m4a・wav を選んでください。'; }
    busy = false; if (alive) paint();
  };
  file.addEventListener('change', () => { const f = file.files && file.files[0]; if (f) measure(f); });
  const target = makeKnob({id: 'lu-target', label: '目標', size: 'm', min: -24, max: -8, step: 1, value: s.target, unit: 'LUFS', fmt: (v) => `${v} LUFS`, onInput: (v) => { s.target = v; paint(); }});
  B.append(winEl(seg, 'LUFS'), lcd, file, rowEl(target.el));
  F.append(makeFoot({id: 'lu-pick', label: '音源を選ぶ', size: 100, onPress: () => { if (!busy) file.click(); }}));
  T.lufs = () => ({res, busy, err});
  paint();
  return () => { alive = false; };
};

/* ---------- ボード電源 ---------- */
VIEWS.power = (B, F) => {
  const sample = () => ({cap: 500, items: [{t: 'チューナー（例）', n: 30}, {t: '歪み（例）', n: 10}, {t: 'ディレイ（例）', n: 80}]});
  let s = store.get('power', sample()); if (!s || !Array.isArray(s.items)) s = sample();
  s.cap = clamp(Math.round(num(s.cap, 500) / 100) * 100, 100, 3000);
  const segT = segEl('pw-total', 34), segR = segEl('pw-rest', 34, 'green'), unitR = h('span', {class: 'unit', id: 'pw-rest-unit', text: 'のこり'}), info = lcdEl('pw-info');
  const total = () => s.items.reduce((a, x) => a + x.n, 0);
  const summary = () => {
    const t = total(), rest = s.cap - t, pct = Math.round(t / s.cap * 100);
    setSeg(segT, pad(t, 4), `合計 ${t} ミリアンペア`); setSeg(segR, pad(rest, 5), rest < 0 ? `${-rest} ミリアンペア足りない` : `のこり ${rest} ミリアンペア`);
    segR.classList.toggle('green', rest >= 0); unitR.textContent = rest < 0 ? '不足' : 'のこり'; lamp(rest < 0);
    info.innerHTML = `<span id="pw-state">${rest < 0 ? `足りません。${-rest}mA 分、容量の大きいアダプターに` : pct > 80 ? `容量の ${pct}%。ぎりぎりなので、余裕を見たい` : `容量の ${pct}%。余裕があります`}</span><small>目安：アナログの歪みは 〜20mA、デジタルの空間系は 50〜300mA。正しい数字は本体か説明書で</small>`;
    store.set('power', s);
  };
  const list = paperList({id: 'pw', items: s.items, parse: (v) => clamp(Math.round(digits(v)), 0, 3000), fmt: (n) => `${n}mA`, nameAria: 'ペダルの名前', numAria: '消費電流（mA）', ph: 'ペダルの名前', onChange: summary});
  const cap = makeKnob({id: 'pw-cap', label: 'アダプター', size: 's', min: 100, max: 3000, step: 100, value: s.cap, unit: 'mA', fmt: (v) => `${v}mA`, onInput: (v) => { s.cap = v; summary(); }});
  B.append(h('div', {class: 'row', style: 'gap:14px'}, labWin('合計 mA', segT), labWin(unitR, segR)), list.el, info, rowEl(...list.tools(), cap.el));
  F.append(makeBtn({id: 'pw-reset', label: '例に戻す', onPress: () => { const d = sample(); s.cap = d.cap; cap.set(d.cap); list.reset(d.items); }}),
    makeFoot({id: 'pw-add', label: 'ペダルを足す', size: 96, onPress: () => list.add({t: '', n: 10}, true)}));
  list.render();
};

/* ---------- 弦テンション ---------- */
/* 張力(lb) ＝ 単位重さ(lb/in) ×（2 × スケール(in) × 周波数）² ÷ 386.4。単位重さは、プレーン弦 0.2215×径²、巻き弦（ニッケル）(0.196 − 0.33×径)×径² で近似（径はインチ） */
function stringLb(gauge, wound, midi, scaleIn) {
  const d = gauge / 1000, uw = wound ? (0.196 - 0.33 * d) * d * d : 0.2215 * d * d;
  return uw * Math.pow(2 * scaleIn * 440 * Math.pow(2, (midi - 69) / 12), 2) / 386.4;
}
T.stringLb = stringLb;
VIEWS.tension = (B, F) => {
  const SETS = {'09-42': [[9, 0], [11, 0], [16, 0], [24, 1], [32, 1], [42, 1]], '10-46': [[10, 0], [13, 0], [17, 0], [26, 1], [36, 1], [46, 1]], '11-49': [[11, 0], [14, 0], [18, 0], [28, 1], [38, 1], [49, 1]]};
  const TUNE = {std: ['レギュラー', [64, 59, 55, 50, 45, 40]], half: ['半音下げ', [63, 58, 54, 49, 44, 39]], whole: ['全音下げ', [62, 57, 53, 48, 43, 38]], dropd: ['ドロップD', [64, 59, 55, 50, 45, 38]]};
  const s = Object.assign({set: '10-46', tune: 'std', scale: 25.5}, store.get('tension', {}) || {});
  if (!SETS[s.set]) s.set = '10-46'; if (!TUNE[s.tune]) s.tune = 'std'; if (![25.5, 24.75].includes(Number(s.scale))) s.scale = 25.5;
  const seg = segEl('tn-total', 50), lcd = lcdEl('tn-lcd');
  let summary = '';
  const paint = () => {
    const rows = SETS[s.set].map(([g, w], i) => ({i, g, w, midi: TUNE[s.tune][1][i], kg: stringLb(g, w, TUNE[s.tune][1][i], Number(s.scale)) * 0.45359237}));
    const sum = rows.reduce((a, r) => a + r.kg, 0);
    setSeg(seg, pad(sum.toFixed(1), 5), `合計 ${sum.toFixed(1)} キログラム`);
    lcd.innerHTML = `<div class="two" id="tn-rows">${rows.map((r) => `<span>${r.i + 1}弦 ${noteOf(r.midi)} .${String(r.g).padStart(3, '0')} <b>${r.kg.toFixed(1)}</b></span>`).join('')}</div><small>単位は kg。エレキギター用ニッケル弦の目安（巻き弦は近似）</small>`;
    summary = `弦の張力（${s.set}・${TUNE[s.tune][0]}・${Number(s.scale) === 25.5 ? '648mm' : '628mm'}）\n${rows.map((r) => `${r.i + 1}弦 ${noteOf(r.midi)} .${String(r.g).padStart(3, '0')} ${r.kg.toFixed(1)}kg`).join('\n')}\n合計 ${sum.toFixed(1)}kg`;
    store.set('tension', s);
  };
  const set = makeKnob({id: 'tn-set', label: '弦のセット', size: 'm', stepAngle: 44, options: Object.keys(SETS).map((k) => [k, k]), value: s.set, onInput: (v) => { s.set = v; paint(); }});
  const tune = makeKnob({id: 'tn-tune', label: 'チューニング', size: 'm', stepAngle: 60, options: Object.entries(TUNE).map(([k, v]) => [k, v[0]]), value: s.tune, onInput: (v) => { s.tune = v; paint(); }});
  const scale = makeToggle({id: 'tn-scale', label: 'スケール', options: [[25.5, '648mm'], [24.75, '628mm']], value: s.scale, onInput: (v) => { s.scale = Number(v); paint(); }});
  B.append(winEl(seg, 'kg 合計'), lcd, rowEl(set.el, scale.el), rowEl(tune.el));
  F.append(makeFoot({id: 'tn-copy', label: 'コピー', size: 92, onPress: () => copyText(summary, 'コピーしました。')}));
  paint();
};

/* ---------- キャビ計算 ---------- */
VIEWS.cab = (B, F) => {
  const s = Object.assign({n: 2, ohm: 8, wire: 'par'}, store.get('cab', {}) || {});
  if (![1, 2, 3, 4].includes(Number(s.n))) s.n = 2; if (![2, 4, 8, 16].includes(Number(s.ohm))) s.ohm = 8; if (!['ser', 'par', 'sp'].includes(s.wire)) s.wire = 'par';
  const seg = segEl('cb-ohm', 60), lcd = lcdEl('cb-lcd');
  let summary = '';
  const paint = () => {
    const n = Number(s.n), r = Number(s.ohm), bad = s.wire === 'sp' && (n === 2 || n === 3);
    const z = n === 1 ? r : s.wire === 'ser' ? r * n : s.wire === 'par' ? r / n : r;
    const zs = Number.isInteger(z) ? String(z) : z.toFixed(1), how = n === 1 ? '1 本だけ' : {ser: '直列', par: '並列', sp: '直並列（2 本ずつ直列にして並列）'}[s.wire];
    setSeg(seg, bad ? '---' : pad(z.toFixed(1), 4), bad ? '計算できません' : `${zs} オーム`);
    lamp(!bad && z < 4);
    lcd.innerHTML = bad ? '直並列は、4 本のときのつなぎ方です<small>本数を 4 にするか、直列・並列を選んでください</small>'
      : `<span id="cb-main">${r}Ω × ${n} 本 ${how} → ${zs}Ω</span><small id="cb-tip">${z < 4 ? '4Ω より低いと、対応していないアンプが多い。アンプの表示を確かめる' : '真空管アンプは同じ数字の端子へ。トランジスタのアンプは、表示の最小値より下げない'}</small>`;
    summary = bad ? '' : `キャビのつなぎ方：${r}Ω × ${n}本 ${how} → 合成 ${zs}Ω`;
    store.set('cab', s);
  };
  const count = makeKnob({id: 'cb-n', label: '本数', size: 'm', stepAngle: 40, options: [1, 2, 3, 4].map((n) => [n, String(n)]), value: s.n, onInput: (v) => { s.n = Number(v); paint(); }});
  const ohm = makeKnob({id: 'cb-r', label: '1本のΩ', size: 'm', stepAngle: 40, options: [2, 4, 8, 16].map((n) => [n, String(n)]), value: s.ohm, onInput: (v) => { s.ohm = Number(v); paint(); }});
  const wire = makeToggle({id: 'cb-wire', label: 'つなぎ方', options: [['ser', '直列'], ['par', '並列'], ['sp', '直並列']], value: s.wire, onInput: (v) => { s.wire = v; paint(); }});
  B.append(winEl(seg, 'Ω'), lcd, rowEl(count.el, wire.el, ohm.el));
  F.append(makeFoot({id: 'cb-copy', label: 'コピー', size: 92, onPress: () => { if (!summary) { toast('先に、計算できるつなぎ方を選んでください。'); return; } copyText(summary, 'コピーしました。'); }}));
  paint();
};

window.__ongubako = {Metro, Clock, Drone, Timer, KN, T, go, goHome, idHere, parseTime, fmtTime, byId};
boardMarks(); boardState();
route();
})();
