# 空の坂　旅人 05（からだ）

[見る](https://shogohydrangea-hub.github.io/apps/sorasaka/body5/) ／ [試作04](../motion4/) ／ [設定画](../art/body-ref/)

体の造形だけを、設定画の輪郭に合わせた検証用。動きなし。担当：ライラ。

- 元の形・骨・ウェイトは MakeHuman Community MPFB2 の CC0 素材（体型・胸・鼻・顎のモーフも同じ）。他の人のモデルは取り込んでいない
- `build/fit2.py`：素体を骨ごとに置き、設定画の輪郭へ滑らかに寄せる（凹凸は残す）。奥行きは `side-noarm.webp`（side.png からしょうごが腕を消したもの）。顔は目・鼻・口・顎を部位ごとに合わせる
- `build/sculpt.py`：胸、脚の付け根、膝、くるぶし、アキレス腱、肘、鎖骨などを足す／`build/hair2.py`：仮の髪と書き出し
- 作り直し：作業フォルダで `MPFB=<mpfb2の場所>` を付けて、fit2.py → sculpt.py → hair2.py の順に実行（numpy scipy pillow scikit-image）
- `body.bin` の中身の位置は `body.json` の `parts`。`joints` は関節の位置（m、足裏 y=0、前 +Z）
- 色付き表示は、front.png と back.png の塗りを陰影として重ねている。形だけを見る時は「粘土で見る」
- 手の形は素体のまま、髪は仮。輪郭を見るために細かくしてある（体 約5.2万、髪 約2.7万三角形）。本編に入れる時は減らす
