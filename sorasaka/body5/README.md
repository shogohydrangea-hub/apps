# 空の坂　旅人 05（からだ）

[見る](https://shogohydrangea-hub.github.io/apps/sorasaka/body5/) ／ [試作04](../motion4/) ／ [設定画](../art/body-ref/)

体の造形だけを、設定画の輪郭に合わせた検証用。動きなし。担当：ライラ。

- 元の形・骨・ウェイトは MakeHuman Community MPFB2 の CC0 素材。体の幅は front / back、奥行きは `build/side-noarm.webp`（side.png からしょうごが腕を消したもの）に合わせた
- 作り直し：`MPFB=<mpfb2の場所> python3 build/fit.py` のあと `python3 build/hair.py`（同じ作業フォルダで実行。numpy scipy pillow が必要）
- `body.bin` は位置・骨番号・ウェイト・三角形・髪、`body.json` は数と関節の位置（m、足裏 y=0、前 +Z）
- 手と顔の形は素体のまま。顔の絵は front.png を前から映しているだけ。髪は仮
- 輪郭を見るために細かくしてある（体 約5.1万、髪 約2.2万三角形）。本編に入れる時は減らす
