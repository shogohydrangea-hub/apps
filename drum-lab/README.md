# DRUM LAB (試作)
- 練習曲の伴奏はLOOP GARDENの既存音源を使う、このアプリ用のオリジナルの演奏データ。
- 音源は同じリポジトリの loop-garden/snd/ を参照。素材由来は loop-garden/README.txt と既存のライセンス参照。素材を複製しない。ライド音はシンバル素材の代用。
- 曲を増やすには songs/ に JSON を追加し、songs/index.json に file と title を追記。
- version: 1、title、bpm、bars、sections (name/start/end は0始まりの小節)、backing (beat, inst [ebass,eguitar,sykeys], note MIDI番号, length 拍, vel 0〜1)、charts (easy/normal/hard; beat, part, limb [RH/LH/RF/LF], vel)。
- beat は曲頭からの拍数。4/4拍子。part は hat/openhat/pedal/crash/snare/high/kick/mid/floor/ride。各配列は beat 昇順。各打点は一つの手足で演奏可能か確認してください。
- 端末の音源再生は Web Audio の単一のクロックでスケジュールする。画面表示も同じクロック。Bluetooth 等の実出力遅延は端末依存。
- 実物のドラムを叩いたかの認識・採点はしない。画面タップは簡易音出し。右利き用キット。初期案の複数パターン・曲の追加は今後。
- Chromium の操作試験済み。実機 iPhone・実際の演奏での習得効果・聴感は未確認。
