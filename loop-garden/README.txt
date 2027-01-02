LOOP GARDEN v3.24
==================

Files
- index.html (loop_garden_v3_16.html in the source zip) : self-contained HTML music loop instrument
- COPYING.GPL-2.0 : existing licensed sample/soundfont license copy retained from v3.10 package

Changes in v3.24 (2027-01-02)
- ひとり楽団 rebuilt (88 bars): echoing cello opening, horn calls, a drop, then the full band.
- New samples: 潮のまわる夜 (slow-building melodic house) and 触れるまでは (a habanera with harp and violin).
- New phrases 215-218 and a fold 「菫」 (221-226), progressions 傾く and 宴. All original.
- Checked by rendering; NOT checked by listening.

Changes in v3.23 (2027-01-02)
- New pad fold 「重ねる」: two cello articulations (both reuse snd/celli.json) and a galloping cajon (snd/cajon.json).
- New melody fold 「ルーピング」 (211-214), written for this app. Progression ひとり旅 (Em C G D).
- One layered sample, 48 bars: ひとり楽団. Original music; only the one-person live-looping idea and instrument mix are borrowed.
- Checked by rendering; NOT checked by listening.

Changes in v3.22 (2027-01-01)
- New pad fold 「ラテン」: nylon-string guitar (two articulations of one recording), flamenco claps, a Brazilian funk beat;
  a small quirky percussion pad in リズム. Guitar: FreePats Spanish Classical Guitar, CC0
  (github.com/freepats/spanish-classical-guitar). Claps reuse snd/claps.json, the rest snd/sykit.json.
- New melody folds 「ラテン」 (201-205) and 「映画」 (206-209), written for this app. Progressions 南の坂 and ぜんまい.
- Five short samples: 夏の宵, 路地の笛, 火花の二重奏, 荒野のぜんまい, 朝の身じたく.
- Checked by offline rendering and by comparing every earlier pattern before and after; NOT checked by listening.

Changes in v3.21 (2027-01-01)
- New pad fold 「シンセ」: two 808-style basses, a pulsing synth bass, a hazy pad, the same pad pulsing with the beat, wobbling keys,
  and six synthesized percussion pads. All synthesized for this app and stored as snd/sy*.json.
- REAL entries take low (notes below it move up an octave), pulse (volume dips on each beat) and file (share another bank).
  REAL_DRUMS hit positions may be fractional, for rolls faster than a sixteenth.
- New melody fold 「シンセ」: eight phrases (191-198) written for this app. Progressions 月蝕 and 水底.
- Four short samples: 影の冠, 水底の灯, すき間の部屋, 霧の港.
- Checked by offline rendering and by comparing every earlier pattern before and after; NOT checked by listening.

Changes in v3.20 (2027-01-01)
- New pad fold 「エレキ」: electric bass, electric guitar (clean, short cut notes, distorted) and a muted-string scratch.
  Real recordings by Karoryfer Samples, all CC0 (github.com/sfzinstruments: karoryfer.black-and-green-guitars,
  karoryfer.emilyguitar, karoryfer.black-and-blue-basses). Trimmed, tuned after pitch detection, passed through a simple
  amplifier model (soft clipping and EQ; stronger clipping for the distorted one), level-matched, AAC mono.
- New melody fold 「エレキ」: nine phrases (181-189) written for this app; no existing song is transcribed.
- Two progressions in 「ノれる」: 夜行列車 and 真夜中. Three short samples: 夜汽車のカッティング, 真夜中の環状線, 砂漠の宿.
- Checked by offline rendering and by comparing every earlier pattern before and after; NOT checked by listening.

Changes in v3.19 (2026-12-31)
- New melody fold 「中東」: 16 four-bar phrases taken from the day and night music of the game マラケシュ (written for that game).
  With ヒジャーズ風 they sound note for note as in the game music; with any other progression they follow its chords.
  An instrument listed in DESERT_HOME plays them at the original height, others in their own register.
- New pad fold 「中東」: マクスーム and a quiet night darbuka, two frame-drum patterns, a riq-like tambourine, hand claps and a triangle.
  They reuse the recordings already in snd/. REAL_DRUMS hits take an optional 4th value: the bar (0-3) in which the hit plays.
- Two sample songs built only from these parts: 「マラケシュの昼」 (100 BPM) and 「マラケシュの夜」 (66 BPM).
- Checked by comparing every scheduled note with the original score and by offline rendering; NOT checked by listening.

Additions after v3.16 (2026-12-27, still shown as v3.16 so saved songs stay compatible)
- New fold "環境音": rain, wind, rustling leaves, sand, footsteps and a creaking door are synthesized for this app.
  The rolling waves (ocean drum, VCSL), crow and heavy door (Sonic Pi samples from freesound.org, via
  github.com/adafruit/Adafruit-Sound-Samples) and breaking glass (VSCO 2 CE) are real recordings, all CC0.
  Long sounds (rain, wind, leaves, sand, waves) restart every bar with an overlap so the joins are not heard.
- Rain now has three pads: 雨（さあさあ） (steady noise rain), しずく（ピチョン） (single drips in a room) and the earlier sparkling one, renamed きらめく雨.
- Hand claps (VCSL, CC0) and three male shout pads (アッ, オッ, ヘッ; the earlier combined オッ・ヘッ pad is hidden but still plays in saved songs)
- (was:) two male shout pads (short cuts of Human Voice Dataset vowels, MIT, raised in pitch).
- Two eight-bar progressions in "ノれる": 下り坂 (a long minor descent) and 石畳 (a minor round of fifths).
- Four melody shapes: 弾む8分 (driving bass), 刻む弦 (sixteenth string ostinato), 揺りかご (broken-chord lullaby),
  坂のアルペジオ (ringing arpeggio). Written for this app; no existing melody is copied.
- A second sample song, 「海峡の酒場」.
- More surroundings, all real CC0 recordings: anvil, metal hits, chain, sleigh bells, church bell, hand bells, wind chimes,
  bell tree, scraped gong, bowed cymbal, haunted hum, glass hum, dark wind, swoosh, boom, slapstick, ratchet, toy whistle,
  hand siren, bubbles (VCSL, VSCO 2 CE, Sonic Pi samples).
- 男声（歌）: a sung male voice playable at any pitch (Human Voice Dataset notes D2-A4, MIT; sustain loops added).
  遠い合唱: a short choir chord (Sonic Pi, CC0) played every four bars at a fixed pitch.
- The four vowel pads are now plain synthesized voices, labelled 合成の声. Hidden but still playing in saved songs:
  the synthesized hand clap, 彼方の呼声, the short 風音 and the long 声の breaths. The long 風音 moved to 環境音.
- 旋律 (which pitches) and リズム (when) are shown in two coloured boxes.
- 軍隊の小太鼓: a rope-tension snare (VCSL, CC0) playing a march with drags.
- Recorded instruments (VCSL / VSCO 2 CE, CC0): grand piano, upright piano, harpsichord, pipe organ (Ivy Audio, via VCSL),
  concert harp, strumstick, psaltery, tubular bells, recorder, ocarina, harmonica, trumpet, trombone, oboe, bassoon;
  darbuka, shaker, tambourine, triangle, cymbal, slit drum, flexatone, timpani. Several libraries label notes an octave
  low; each set was checked by pitch detection and shifted where needed.
- Hidden (still playing in saved songs) because a recording now covers them: 黒曜のピアノ, 機械のピアノ, 遠い地平, 深海の鼓動,
  黄昏の鐘, 遠き角笛 (山のホルン already covers it), the synthesized ダラブッカ and シェイカー.
- The classic kit pads (王道ビート, 疾走ビート, ハイハット, 民族太鼓, 三拍の影, 行進リズム, single kick/snare/rim, 儀式の鼓動) now
  play recorded drums (Sonic Pi samples, CC0; rim from VCSL) once loaded. Saved songs using them sound different.
- 調整 now comes before マイループ in the tab row; the mood picker is wider.
- Plain names: pads are named after the instrument (e.g. 王道ビート -> ドラム（8ビート）, 竹林の雨 -> 尺八); the subtitle says
  本物の録音, 音色集 (TimGM6mb) or 合成. Borrowed melodies are named after their instrument, movement shapes describe the movement,
  rhythm names say what they are (ハバネラ（タンゴ風）, レゲエ, サルサのベース). Similar choices sit next to each other.
- More synthesized sounds hidden (still playing in saved songs): 潮のうねり, 銅鑼, どおん！, 地響き, 雷撃, 戦の大太鼓, バラライカ風, 深いチェロ,
  揺れる光, 脈動する星, 霞む波紋, ぼおおおん, 深層の波, んっ, ん〜, 二胡の嘆き.
- 二胡風: the recorded solo violin, filtered toward an erhu's balance (upper harmonics cut, a small lift near 1.5 kHz), in the
  violin's own register (about A4-E5, inside the erhu clips' range), with vibrato around 5 Hz / 45 and slides of whole intervals. The curve and vibrato were measured from short erhu
  clips the owner supplied; none of that audio is included.
- Recorded one-shots and surroundings follow 高さ (and the fine pitch pad) by changing playback speed.
- Percussive surroundings (anvil, metal, sleigh bells, hand bells, chimes, bell tree, slapstick, ratchet) moved to リズム.
- 譜面: a four-bar piano-roll of what the focused sound plays (melody bars in mint, onsets in pink, a moving line while playing);
  melody buttons show a small contour and rhythm buttons a sixteen-step dot pattern.
- Checked by automated Chromium playback and offline rendering; NOT checked by listening or on a physical iPhone.

- 二胡 (BISA recording): new loop points per note, placed where pitch, vibrato direction and loudness match, with a
  crossfade and the slow fade inside the loop evened out, so long notes no longer jump each time the loop restarts.

Changes from v3.15
- Registered loops can be put in a row and played through as a song. A loop remembers the progression and key it was made with.
- WAV export writes the whole song when nothing else is selected.
- Added violin and cello sections (VSCO 2 CE, CC0), three melodies, one progression, and a complete sample song.
- Instruments inside one loop share a reverb, which is lighter on phones.

Changes from v3.14
- At speeds other than 1x a melody keeps the phrase that belongs to the sounding bar; only the place inside it moves at
  the new speed (half speed: ab/gh, double speed: abcdabcd/efghefgh). Saved songs and loops made earlier keep the old
  order until their speed is changed. Melodies with notes longer than a bar run straight through as before.

Changes from v3.13
- Every instrument's own melody now has a name and can be played by any pitched instrument.
- Pads that shared one timbre were merged; hidden pads still play in saved songs.
- Chords, sounds, melodies and rhythms open and close independently; several can stay open.
- Adjusted instruments are marked, and their reset button appears only then.

Changes from v3.12
- Added 18 pitched instruments and 5 percussion sets made from real recordings, in snd/*.json (fetched on first use).
  Sources: Versilian Community Sample Library (github.com/sgossner/VCSL) and VSCO 2 Community Edition
  (github.com/sgossner/VSCO-2-CE), both CC0 1.0. Edits: trimmed, tuned, level-matched, sustain loops crossfaded, AAC mono.
- Added eight melody shapes; the shape and rhythm buttons are folded into tabs.
- Four synthesized look-alikes (sax, clarinet, vibraphone, muted trumpet) are hidden but still play in saved songs.
- Checked by automated Chromium playback; NOT checked by listening or on a physical iPhone.

Changes from v3.11
- Added seven progressions that differ in motion (descending bass, bright-to-shade, two-bar chords, eight-bar cycle, two-chord vamp, mid-bar change), a global key selector, and folded categories.
- Four near-duplicate progressions are no longer listed but still play in songs saved with them.
- Sound pads are grouped by tabs so that one group fits an iPhone-sized screen.
- Checked by automated Chromium playback; NOT checked by listening or on a physical iPhone.

Changes from v3.10
- Added standard-inspired melodic sequence (up/down) and suspension/resolution choices.
- Added Latin-derived rhythmic choices: a 2-3 guajeo/montuno-style pattern, short sixteenth-note cutting, 3-2 rumba clave, and tumbao-style anticipated bass accents.
- Added five Web Audio synthesized timbre approximations:
  balalaika-like pluck, clarinet-like reed, vibraphone-like bars,
  muted-trumpet-like brass, and tenor-saxophone-like reed.
- Adjusted brief attack and release envelopes and stopped forcing a playhead reset for tempo changes to reduce transient chirps.
- Reduced vertical height of pads on narrow mobile screens.

Quality/usage notes
- New timbres are SYNTHESIZED APPROXIMATIONS, not authentic sampled acoustic recordings. New synthesis code is generated as part of this derivative source.
- Not every four-bar chord progression permits a strict prepared suspension resolving downward; a consonant fallback is used instead.
- Montuno/guajeo is an Afro-Cuban rhythmic-harmonic approach with numerous established variants, not one universal unchanging rhythm. The named pattern here is an accessible 2-bar clave-aligned approximation rather than a transcription from a named record.
- Clicking the download WAV button may perform expensive offline rendering, particularly on a phone.
- New sounds and patterns were tested by programmatic Chromium browser playback and offline 9.6-second audio generation for the two brass/reed additions; comprehensive listening tests on iPhone Safari have NOT been performed.
- The unwanted brief electronic chirp during parameter changes has not been demonstrated completely eliminated in all devices and combinations.

Existing bundled audio and/or source licensing details are retained in the application and COPYING.GPL-2.0.
