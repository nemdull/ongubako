# 音具箱

https://nemdull.github.io/ongubako/

ミュージシャンのための小さな道具箱。スマホで開くとエフェクターボードが出てきて、ペダル 1 台が道具 1 つ。

- 登録なし・無料・広告なし
- サーバーなし。入力した内容と音源は、その端末の中だけで扱う
- 外部との通信は無し。一度開けば、電波がなくても使える

## 中身

| もの | 役目 |
| --- | --- |
| `index.html` `app.css` `app.js` | ボードと、34 台のペダル |
| `fonts.css` `fonts/` | 書体。`tools/fonts.mjs` で切り分ける。SIL Open Font License 1.1（`fonts/OFL-*.txt`） |
| `sw.js` `manifest.webmanifest` | 電波なしで開く・ホーム画面に置くための設定。`sw.js` は build が作る |
| `<道具の名前>/index.html` `sitemap.xml` | 道具ごとのページ。`node tools/build.mjs` で作る（手で直さない） |
| `tools/pages.mjs` | 道具ごとの題・説明・紹介文 |
| `og.png` `og/` `icon-*.png` | 共有したときの絵と、ホーム画面の絵。`tools/og.mjs` と `tools/svg2png.py` で作る |

## 直したら

1. `node tools/build.mjs`
2. `node tests/check.mjs`
3. `python3 -m http.server` で開いて、`/tests/smoke.html` が「全部 OK」になるのを見る
