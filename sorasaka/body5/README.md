# 空の坂　旅人 05（からだ）

[見る](https://shogohydrangea-hub.github.io/apps/sorasaka/body5/) ／ [うごき](../motion6/) ／ [試作04](../motion4/) ／ [設定画](../art/body-ref/)

主人公のベース（体と顔）。v8 の顔と体で決定（2027-01-02）、v9 で頭のてっぺんを丸くし、骨と下着の切り替えを追加。担当：ライラ。

## 素材（すべて CC0。公開の場所に置いてよいもの）

- 体・耳・骨・ウェイト：MakeHuman Community MPFB2
- 顔・手・足：VRoid 公式の CC0 サンプル HairSample_Female（[公式の説明](https://vroid.pixiv.help/hc/en-us/articles/4402614652569-Do-VRoid-Studio-s-sample-models-come-with-conditions-of-use)）。顔は目標の絵に合わせて変形し、目・眉・鼻・口は描き直した

## 作り方（`build/`）

- `fit2.py` 体を設定画の輪郭へ寄せる
- `sculpt.py` 肩・首・胸の布・お尻などの造形。途中で `limbs.py` を呼び、手足を付け替える
- `target.py` 顔の目標の線（ジェミニの12方向の絵から読み取った座標）
- `face.py` 顔・目・耳の部品を作り、正面から描いた絵を出す（`earx.py` 耳、`subdiv.py` 面を細かくする）
- `one.py` 顔・耳・首・頭を一枚の皮膚につなぐ。`sil.py` は正面・斜め・横顔の輪郭を目標の線へ寄せる
- `pack.py` 目の開口、首と体の合わせ、絵の貼り込み（`face.png`）
- `hair.py` 仮の髪と書き出し（`joints.py` 関節の位置）／`accent.py` 設定画の細かい塗りだけを取り出す
- 作り直し：作業フォルダに HairSample_Female.vrm を置き、`MPFB=<mpfb2の場所>` を付けて fit2 → sculpt → face → one → pack → hair の順。続けて、書き出した body.bin/json を base.bin/json に写し、`corr.py`（腕を上げた時などの肩・脇の形を15方向ぶん、ひじを曲げた形を4段階ぶん作って足す。描画時に `rider.js` が腕の向きで混ぜる）。最後に `python3 accent.py accent.png`（numpy scipy pillow scikit-image matplotlib pymeshlab fast-simplification）
- `body.bin` の中身の位置は `body.json` の `parts`。`joints` は関節の位置（m、足裏 y=0、前 +Z）

## 髪と服（`wear.js`、作り方は `build/wear/`）

- 「風織りの旅人」の三つ編みと服。`art/lineup-01.png` の右端の絵を立体にしたもの。外の素材は使わず、すべて計算で作っている
- `hair.py` 髪の束・前髪・三つ編み・リボン／`clothes.py` ブラウス・胴衣・ふくらみ袖・ショートパンツ・ベルト・ポーチ・籠手・ブーツ・マントの襟／`pack.py` 書き出し（`travel.bin/json`。`corr.py` の後に実行）
- 胴衣やショートパンツは体の面を写して浮かせているので、体と同じ骨と、肩・ひじの補正でそのまま動く。服の下の肌は描かない（`cov`）
- 腰の帯は専用の骨（`waist`）で骨盤についていく。かがむと後ろが背中から離れ、すき間にフリル・下着・肌の順で見える。下着は独立した布（`briefs`）で、体の凹みに沿わせず、腰の線をまっすぐ渡す
- 三つ編み・リボン・マントはその場で揺れを計算する。三つ編みはマントの外側に乗る。`createOutfit(rider)` が返す `update(秒)` を `look` の後に毎回呼ぶ。`wind` が風、`wear(true/false)` が服、`hair(true/false)` が三つ編み
- 耳の前の横毛は専用の骨で揺れる。後れ毛は頭に付けたまま
- 印・編み上げ・刺繍の絵は `wear.js` の `art` で描いている

## 使い方（`rider.js`）

- `createRider()` が体・顔・仮の髪をまとめて返す。`bone(名前, 回転, 位置)` で動かし、描く前に `look(カメラ)` を呼ぶ
- `wear(名前, {rise})` 下着の色・柄・帯。一覧は `WEAR` に足す。`rise` は帯を上げる量（1＝1/1165m）で、見せる時は 62 くらい
- 下着は絵で描いている（形は変わらない）。標準のブラは前だけのカップで、背中・脇・あばらには出ない。`full:1` で帯型（見せる用）。下は腰パンとホットパンツの内側、お尻は脚との境目まで。位置は `fsBody` の `top`（腰）`leg`（脚）`cup`（カップ）`tt` `tb`（帯型の上下）

## 今の扱い

- 輪郭を見るために細かくしてある（体 約8.4万、顔 約6.4万、髪 約2.7万三角形）。服は約14万。
- 本編用の軽い版が `lite/`（体 約1.1万、顔 約2.1万、髪 約2.2万、服 約4.1万。独立した下着の布は含めない）。`python3 build/lite.py <このフォルダ> <出す先>` で作る。`createRider({dir:'lite/'})` で読む
