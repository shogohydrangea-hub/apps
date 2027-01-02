# 空の坂　旅人 05（からだ）

[見る](https://shogohydrangea-hub.github.io/apps/sorasaka/body5/) ／ [試作04](../motion4/) ／ [設定画](../art/body-ref/)

体の造形だけを、設定画の輪郭に合わせた検証用。動きなし。担当：ライラ。

## 素材（すべて CC0。公開の場所に置いてよいもの）

- 体・耳・骨・ウェイト：MakeHuman Community MPFB2
- 顔・手・足：VRoid 公式の CC0 サンプル HairSample_Female（[公式の説明](https://vroid.pixiv.help/hc/en-us/articles/4402614652569-Do-VRoid-Studio-s-sample-models-come-with-conditions-of-use)）。顔は目標の絵に合わせて変形し、目・眉・鼻・口は描き直した

## 作り方（`build/`）

- `fit2.py` 体を設定画の輪郭へ寄せる
- `sculpt.py` 肩・首・胸の布・お尻などの造形。途中で `limbs.py` を呼び、手足を付け替える
- `target.py` 顔の目標の線（ジェミニの12方向の絵から読み取った座標）
- `face.py` 顔・目・耳を作り、`face.png` に描き込む（`earx.py` 耳、`subdiv.py` 面を細かくする）
- `hair2.py` 仮の髪と書き出し（`joints.py` 関節の位置）／`accent.py` 設定画の細かい塗りだけを取り出す
- 作り直し：作業フォルダに HairSample_Female.vrm を置き、`MPFB=<mpfb2の場所>` を付けて fit2 → sculpt → face → hair2 の順。最後に `python3 accent.py accent.png`（numpy scipy pillow scikit-image）
- `body.bin` の中身の位置は `body.json` の `parts`。`joints` は関節の位置（m、足裏 y=0、前 +Z）

## 今の扱い

- 髪は頭の形と生え際の目安だけ。髪型は後で別に作る
- 首の中に元の頭が小さく残っている（本編に入れる時に消す）
- 輪郭を見るために細かくしてある（体 約5.7万、顔 約3.8万、髪 約2.7万三角形）。本編に入れる時は減らす
