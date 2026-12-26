// The games on the list, in the order they are recommended. The owner decides that order: propose it and wait for the OK before changing it (see CLAUDE.md).
//   date   when it was put here, for the order by date
//   words  whatever someone might type to find it: readings, themes
//   phone  can be played with a finger; without it the game needs a mouse and a keyboard (then add it to PC_ONLY in tools/place_build.py too)
//   tint   the colour of its light and its button; on: the lettering on that button, white if left out
//   logo   where the lettering sits on the poster and how wide it is, in percent; light: a second, light lettering for the large picture
// Pictures, all in art/: <slug>.webp (poster, 660x880), <slug>-wide.webp (1600x900), <slug>-logo.webp (transparent), <slug>.mp4 (a few silent seconds).
const GAMES = [
  { slug: 'hand-signs', name: '印 -IN-', line: '印を結んで術を放つ、忍術の一騎打ち', words: 'いん 忍者 にんじゃ 忍術 バトル アクション 一人称', date: '2026-12-26', tint: '#d4281c', logo: { at: 'bottom', width: 46 } },
  { slug: 'way-home', name: '帰り道', line: '白線から落ちたら死ぬ。命がけの下校', words: 'かえりみち 白線 はくせん 影 溶岩 マグマ 学校 下校 パルクール アクション 一人称', date: '2026-12-26', tint: '#d9541a', logo: { at: 'top', width: 80 } },
  { slug: 'bathtub-war', name: '湯船大戦', line: 'お風呂のおもちゃと、本気の海戦', words: 'ゆぶねたいせん 風呂 ふろ お風呂 アヒル あひる 戦艦 船 海戦 シューティング 一人称', date: '2026-12-26', tint: '#1d8a80', logo: { at: 'top', width: 84 } },
  { slug: 'tuck-away', name: 'Tuck Away', line: '引っ越しの荷物を、好きな場所にしまう', words: 'タックアウェイ 片付け かたづけ 部屋 猫 ねこ のんびり', date: '2026-12-25', phone: true, tint: '#d8744f', logo: { at: 'top', width: 84, light: true } },
];
