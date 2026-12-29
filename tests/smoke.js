/* ブラウザで開くだけの煙テスト。全部のペダルを開き、ツマミとスイッチを全部さわって、エラーが出ないことを確かめる。
   保存した内容（localStorage）は、終わったら元に戻す */
(async () => {
  'use strict';
  const PRE = 'ongubako2:', frame = document.getElementById('app'), log = document.getElementById('log'), result = document.getElementById('result');
  const kept = Object.keys(localStorage).filter((k) => k.startsWith(PRE)).map((k) => [k, localStorage.getItem(k)]);
  const wipe = () => Object.keys(localStorage).filter((k) => k.startsWith(PRE)).forEach((k) => localStorage.removeItem(k));
  let restored = false;
  const restore = () => { if (restored) return; restored = true; frame.src = 'about:blank'; wipe(); kept.forEach(([k, v]) => localStorage.setItem(k, v)); };
  addEventListener('pagehide', restore);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let ok = 0, ng = 0, errors = [];
  const say = (name, bad) => { const li = document.createElement('li'); li.textContent = bad ? `NG ${name}：${bad}` : `OK ${name}`; if (bad) { li.className = 'ng'; ng++; } else ok++; log.append(li); };
  const test = async (name, fn) => { errors = []; try { await fn(); await wait(0); if (errors.length) throw new Error(errors.join(' ／ ')); say(name); } catch (e) { say(name, (e && e.message) || String(e)); } };
  const must = (cond, msg) => { if (!cond) throw new Error(msg); };
  const near = (a, b, d, msg) => must(Math.abs(a - b) <= d, `${msg}（${a} ≠ ${b}）`);
  const open = (path) => new Promise((done, fail) => {
    frame.onload = () => {
      const w = frame.contentWindow;
      w.addEventListener('error', (e) => errors.push(e.message || '読みこみ失敗'), true);
      w.addEventListener('unhandledrejection', (e) => errors.push('Promise: ' + ((e.reason && e.reason.message) || e.reason)));
      w.document.addEventListener('securitypolicyviolation', (e) => errors.push(`CSP: ${e.violatedDirective} ${e.blockedURI}`));
      const ce = w.console.error; w.console.error = (...a) => { errors.push('console: ' + a.join(' ')); ce.apply(w.console, a); };
      done(w);
    };
    setTimeout(() => fail(new Error('開けません: ' + path)), 15000);
    frame.src = path;
  });
  try {
    wipe();
    const w = await open('../index.html');
    const O = w.__ongubako, d = w.document, $ = (s) => d.querySelector(s), $$ = (s) => [...d.querySelectorAll(s)];
    await test('起動する', () => must(O && $$('.pb').length === Object.keys(O.byId).length, 'ボードに全部のペダルが並んでいません'));
    await test('時間の読み書き', () => { must(O.parseTime('4:30') === 270 && O.parseTime('4：30') === 270 && O.parseTime('4') === 240, 'parseTime'); must(O.fmtTime(270) === '4:30', 'fmtTime'); });
    await test('弦の張力（.010 の 1 弦、648mm ＝ 約 16.2 ポンド）', () => near(O.T.stringLb(10, false, 64, 25.5), 16.2, 0.2, '張力'));
    await test('ラウドネス（両側に 997Hz・0dBFS ＝ 0 LUFS）', () => {
      const x = new Float32Array(48000 * 3).map((_, i) => Math.sin(2 * Math.PI * 997 * i / 48000)), r = O.T.loudnessOf([x, x], 48000);
      near(r.lufs, 0, 0.1, 'LUFS'); near(r.peak, 0, 0.1, 'ピーク');
    });
    for (const a of Object.values(O.byId)) {
      await test(a.name, async () => {
        O.go(a.id); await wait(30);
        must(!$('#stage').hidden && $('#pname').textContent === a.name, '開いていません');
        must($('#pbody').childElementCount > 0 && $('#pfoot').childElementCount > 0, '中身が空です');
        must(d.documentElement.scrollWidth <= frame.clientWidth, '横にはみ出しています');
        for (const k of $$('#pedal .knob')) for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'End', 'Home']) k.dispatchEvent(new w.KeyboardEvent('keydown', {key, bubbles: true}));
        for (const b of $$('#pedal .t-sw')) { b.click(); b.click(); }
        /* 押すと行が増えたり消えたりするので、id で 1 つずつ取り直す。ファイルを選ぶボタンは飛ばす */
        for (const id of $$('#pfoot button[id],#pbody .mbtn[id],#pbody .chipb[id]').map((b) => b.id)) {
          if (['lp-pick', 'lu-pick'].includes(id)) continue;
          const b = d.getElementById(id); if (!b || b.disabled) continue;
          b.dispatchEvent(new w.PointerEvent('pointerdown', {bubbles: true, cancelable: true})); b.dispatchEvent(new w.PointerEvent('pointerup', {bubbles: true})); b.click();
          await wait(15);
          if (!$('#sheet').hidden) { const c = $('#card [data-close],#num-no'); if (c) c.click(); else $('#sheet').click(); await wait(5); }
        }
        must(!/NaN|undefined|Infinity/.test($('#pedal').textContent), '表示がこわれています');
        await wait(20); if (!$('#sheet').hidden) $('#sheet').click();
        $('#man').click(); must($$('#card li').length === a.how.length, '説明書が出ません'); $('#card [data-close]').click();
      });
    }
    await test('ボードに戻って、全部止まる', async () => { O.Metro.stop(); O.Drone.stop(); O.Timer.pause(); O.goHome(); await wait(900); must($('#stage').hidden, '戻っていません'); must($('#alloff').hidden, 'まだ動いています'); });
  } catch (e) { say('テストの途中で止まりました', (e && e.message) || String(e)); }
  restore();
  result.textContent = ng ? `NG ${ng} 件／OK ${ok} 件` : `全部 OK（${ok} 件）`;
  if (ng) result.className = 'ng';
  document.title = result.textContent;
})();
