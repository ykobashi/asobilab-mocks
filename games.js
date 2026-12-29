// The games on the list, in the order they are recommended. The owner decides that order: propose it and wait for the OK before changing it (see CLAUDE.md).
//   date   the day it was introduced on X, for the order by date; not yet introduced: a day after all others, until the real one is known
//   en     name and line in English; art/<slug>-logo-en.webp is the English lettering (logo.same: the lettering is the same in both)
//   only   'ja' while the game itself has no English yet
//   words  whatever someone might type to find it: readings, themes
//   phone  can be played with a finger; without it the game needs a mouse and a keyboard (then add it to PC_ONLY in tools/place_build.py too; so does a game that has a second build for phones)
//   tint   the colour of its light and its button; on: the lettering on that button, white if left out
//   logo   where the lettering sits on the poster and how wide it is, in percent; light: a second, light lettering for the large picture
// Pictures, all in art/: <slug>.webp (poster, 660x880), <slug>-wide.webp (1600x900), <slug>-logo.webp (transparent), <slug>.mp4 (a few silent seconds).
const GAMES = [
  { slug: 'way-home', name: '帰り道', line: '白線から落ちたら死ぬ。命がけの下校', en: { name: 'The Way Home', line: 'The walk home from school. Step off the line and you die' }, words: 'かえりみち 白線 はくせん 影 溶岩 マグマ 学校 下校 パルクール アクション 一人称', date: '2026-12-26', phone: true, tint: '#d9541a', logo: { at: 'top', width: 80 } },
  { slug: 'hand-signs', name: '印 -IN-', line: '印を結んで術を放つ、忍術の一騎打ち', en: { name: 'Hand Signs', line: 'Weave hand signs, unleash ninjutsu, win the duel' }, words: 'いん 忍者 にんじゃ 忍術 バトル アクション 一人称', date: '2026-12-29', phone: true, tint: '#d4281c', logo: { at: 'bottom', width: 46 } },
  { slug: 'window-ninja', name: '車窓の忍者', line: '車の窓の外を、想像の忍者が駆けぬける', en: { name: 'Window Ninja', line: 'The ninja you imagined running outside the car window' }, words: 'しゃそうのにんじゃ 忍者 にんじゃ 車 くるま 窓 まど ドライブ 刀 かたな 巨人 ラン アクション 横スクロール', date: '2026-12-29', phone: true, tint: '#b52a2a', logo: { at: 'bottom', width: 84 } },
  { slug: 'rain-or-shine', name: '雨天決行', line: '雨の帰り道、傘と傘の大真面目な果たし合い', en: { name: 'Rain or Shine', line: 'Umbrellas drawn: a dead-serious duel on the way home' }, words: 'うてんけっこう 雨 あめ 傘 かさ チャンバラ 剣 けん 学校 下校 小学生 アクション 三人称', date: '2026-12-28', phone: true, tint: '#e3a41c', on: '#1a1408', logo: { at: 'bottom', width: 50 } },
  { slug: 'bathtub-war', name: '湯船大戦', line: 'お風呂のおもちゃと、本気の海戦', en: { name: 'Bathtub War', line: 'Bath toys in a dead-serious naval battle' }, words: 'ゆぶねたいせん 風呂 ふろ お風呂 アヒル あひる 戦艦 船 海戦 シューティング 一人称', date: '2026-12-27', tint: '#1d8a80', logo: { at: 'top', width: 84 } },
  { slug: 'tuck-away', name: 'Tuck Away', line: '引っ越しの荷物を、好きな場所にしまう', en: { name: 'Tuck Away', line: 'Unpack after the move and put everything where you like' }, only: 'ja', words: 'タックアウェイ 片付け かたづけ 部屋 猫 ねこ のんびり', date: '2026-12-25', phone: true, tint: '#d8744f', logo: { at: 'top', width: 84, light: true, same: true } },
];
