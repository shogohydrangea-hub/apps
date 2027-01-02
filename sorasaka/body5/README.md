# 空の坂　旅人 05（からだ）

[見る](https://shogohydrangea-hub.github.io/apps/sorasaka/body5/) ／ [試作04](../motion4/) ／ [設定画](../art/body-ref/)

主人公のベース（体と顔）。v8 の顔と体で決定（2027-01-02）。動きなし。担当：ライラ。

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
- 作り直し：作業フォルダに HairSample_Female.vrm を置き、`MPFB=<mpfb2の場所>` を付けて fit2 → sculpt → face → one → pack → hair の順。最後に `python3 accent.py accent.png`（numpy scipy pillow scikit-image matplotlib pymeshlab fast-simplification）
- `body.bin` の中身の位置は `body.json` の `parts`。`joints` は関節の位置（m、足裏 y=0、前 +Z）

## 今の扱い

- 髪は頭の形と生え際の目安だけ。髪型は後で別に作る
- 輪郭を見るために細かくしてある（体 約4.8万、顔 約6.4万三角形と髪）。本編に入れる時は減らす
