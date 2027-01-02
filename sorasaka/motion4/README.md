# 空の坂　風織りの旅人・動作試作

[試作04](https://shogohydrangea-hub.github.io/apps/sorasaka/motion4/) ／ [試作03](../motion3/) ／ [原画](../art/lineup-01.png)

本編とは独立した検証用。停止中のスライダーで時点を指定。ダブルタップで拡大。姿勢と関節の確認用に練習着と仮の三つ編みを使用。背中は -Z、上は +Y。ride.js 内の solve が骨の姿勢を決め、膝は足首と股関節から逆算。変形は頂点シェーダでデュアルクォータニオンを適用。各指の関節を個別に曲げる。原画ボタンで右端の人物と立ち姿を同じ高さで比較。実際の滑走コース・衝突判定とは未接続。

素体、ターゲット、骨格、ウェイトの出典は [MakeHuman Community MPFB2](https://github.com/makehumancommunity/mpfb2/tree/master/src/mpfb/data) 同梱の CC0 素材。ライセンスは https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md を参照。build.py は引数で指定したディレクトリの base.obj、asian-female-young.target.gz、rig.game_engine.json、weights.game_engine.json を読み、NumPy と SciPy で rider.bin と rig.js を再構築する。Web配信には Python は不要。
