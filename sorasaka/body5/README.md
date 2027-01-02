# 空の坂　旅人 05（からだ）

[見る](https://shogohydrangea-hub.github.io/apps/sorasaka/body5/) ／ [試作04](../motion4/) ／ [設定画](../art/body-ref/)

体の造形だけを、設定画の輪郭に合わせた検証用。動きなし。担当：ライラ。

## 素材（どちらも CC0。公開の場所に置いてよいもの）

- 体・骨・ウェイト：MakeHuman Community MPFB2
- 顔・目・耳：VRoid 公式の CC0 サンプル HairSample_Female（[公式の説明](https://vroid.pixiv.help/hc/en-us/articles/4402614652569-Do-VRoid-Studio-s-sample-models-come-with-conditions-of-use)）。形を設定画に合わせて変え、瞳・唇・眉は塗り直した

## 作り方（`build/`）

- `fit2.py` 体を設定画の輪郭へ寄せる／`sculpt.py` 肩（`shoulder`）とお尻・太もも上部（`seat`）、胸の布（`bust`）を丸い面から作り直し、付け根、膝、足首、土踏まずなど／`face.py` 顔を設定画の横顔・目・耳・顎の位置へ変形し `face.png` を作る／`accent.py` 設定画の細かい塗りだけを取り出す／`hair2.py` 仮の髪と書き出し
- 作り直し：作業フォルダに HairSample_Female.vrm を置き、`MPFB=<mpfb2の場所>` を付けて fit2 → sculpt → face → hair2 の順。最後に `python3 accent.py accent.png`（numpy scipy pillow scikit-image）
- `body.bin` の中身の位置は `body.json` の `parts`。`joints` は関節の位置（m、足裏 y=0、前 +Z）

## 今の扱い

- 髪は頭の形と生え際の目安だけ。髪型は後で別に作る
- 手は素体のまま。首の中に元の頭が小さく残っている（本編に入れる時に消す）
- 輪郭を見るために細かくしてある（体 約5.3万、顔 約0.3万、髪 約2.7万三角形）。本編に入れる時は減らす
