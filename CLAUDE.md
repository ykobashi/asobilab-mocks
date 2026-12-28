# asobilab-mocks

「AsobiLab Mocks」。Unity で作った試作ミニゲーム(モック)の **Web ビルドだけ** を置いて、ブラウザ(スマホ含む)で遊んでもらうための静的サイト。GitHub Pages でホストする(ビルド工程なし、フレームワーク不使用)。

- 公開 URL: `https://ykobashi.github.io/asobilab-mocks/`(リポジトリは Public。無料プランの GitHub Pages は Public リポジトリでしか使えないため)
- ゲームのソースはここに置かない。ソースは Unity プロジェクト側(`Documents/Unity/MokumokuMocks`、Private)にあり、ここにはビルド結果だけを置く
- トップページ [index.html](index.html) がゲーム一覧(カード)。各ゲームは `<slug>/` に置き、`https://ykobashi.github.io/asobilab-mocks/<slug>/` で遊べる
- ブランチの運用は、ゲーム本体(`MokumokuMocks`)と同じ(2026-12-28、ユーザー指示。それまでは作業ごとに `feature/<内容>` と worktree を作っていたが、未公開のブランチがたまって分かりにくくなった)

## push/マージルール(グローバルルールをこのプロジェクト用に上書き)

`main` は GitHub Pages の公開ブランチ(本番)で、push するとそのまま公開される。`main` は公開専用にする。

- **`develop` で直接作業し、`develop` にコミットする。** ブランチも worktree も切らない。大きめの変更でも作らず、作る提案もしない。切るのはユーザーが明示的に指示したときだけ
- `main` に直接コミットしない
- **本体フォルダ(`Documents/GitHub/asobilab-mocks`)は、いつも `develop` のままにする。** 複数のセッションが同じフォルダを使うので、ブランチを切り替えない。サイトの変更は1つずつ順番に行い、コミットは自分が変更したファイルだけをパス指定で行う。一区切りつくごとにコミットし、未コミットのまま溜めない
- **push の前に、必ずユーザーにブラウザで見てもらう**(下の「ローカル確認」)。見てもらう前に push しない
- **「プッシュして」「本番反映して」等の指示は、`develop` を `main` にマージして `origin/main` へ push するまでを指す**(都度「main にマージしていいですか」とは確認しない)。`develop` にあるものは全部公開されるので、先に `git log --oneline main..develop` を見て、ユーザーがまだ見ていない変更が混ざっていたら、push の前に伝える。`main` は `develop` より先に進まないので、ブランチを切り替えずに進められる:
  ```bash
  git fetch origin
  git fetch . develop:main   # main を develop まで進める(早送りできないときは止まる)
  git push origin main
  ```
- **まだ出さないゲームは、ファイルだけ置いて [games.js](games.js) に載せない。** 一覧には出ないが、公開後は URL を知っていれば開けるので、見られて困るものは置かない
- `git push --force` や `--no-verify` は明示指示があった場合のみ

## ローカル確認

**ユーザーに見てもらう URL は、いつも `http://localhost:8080/main/`**(2026-12-28、ユーザー指示)。本体フォルダ(`develop`)がそのまま出る。セッションごとに別のポートでサーバーを立てて、その URL を案内しない。

- 案内する前に `python C:/Users/yuuki/Documents/Unity/MokumokuMocks/Server/Preview/serve.py` を実行する。裏で起動してすぐ戻る。動いていれば何もしない。全セッション共用なので、作業が終わっても止めない。詳しくは `MokumokuMocks/CLAUDE.md` の「ブラウザでの確認は」
- `http://localhost:8080/` には確認できるものの一覧が出て、まだ公開していないコミットの件名が並ぶ。コミットの件名は、ユーザーが読んでわかる日本語で書く
- 本番の `https://ykobashi.github.io/asobilab-mocks/` と同じ相対パスで動くので、ローカルで動けば本番でも動く。[.claude/launch.json](.claude/launch.json) の `static-site` は、動いているこのサーバーにつなぐだけ
- 自分だけが使う自動確認は、別のポートを使ってよい。終わったら自分で止める
- `file://` で `index.html` を直接開くのは不可(Unity の Web ビルドは fetch で読み込むため、サーバー経由でないと動かない)
- スマホ表示は、**縦(例: 390×664、375×812)と横(例: 844×390)の両方**を、スマホとして(タッチ操作・高解像度で)開いて見る。人はまず縦で開く(2026-12-25、横だけ確かめて公開し、縦で崩れて操作もできなかった)
- 8080 はこの PC からしか開けない。実機のスマホで見たいと言われたときだけ、本体フォルダで `python -m http.server 8082` を動かし、同じ Wi-Fi のスマホから `http://<PCのIPアドレス>:8082/` を開いてもらう(Windows ファイアウォールの許可が要る場合がある)。終わったら止める

## ゲームの追加・更新の手順

1. ビルドとサイトへの配置は、スクリプト1本で行う:
   ```bash
   bash tools/build_unity_web.sh <Unity側のゲームフォルダ名> <slug> "<ゲーム名>"
   # 例: bash tools/build_unity_web.sh ParcelRoom tuck-away "Tuck Away"
   ```
   - **MokumokuMocks 本体ではビルドしない。** 他のセッションの作りかけ(コンパイルが通らない変更)が乗っていることがあるため。スクリプトはコミット済みの `develop` を、全ゲーム共用の普通のクローン `Documents/Unity/Builds/AsobiLabMocks/_web` に取り出し、そこで Unity をバッチモードで動かす(MokumokuMocks では worktree を使わないので、`git worktree` 方式に戻さない)。クローンは1つなので、同時にビルドできるのは1本だけ(2本目は止まる)。Library を残すので2回目以降は速い。Unity Editor を開いたままでも動く
   - 本体に未コミットの変更があっても、ビルドには入らない。**ビルドに入れたい変更は先に `develop` にコミットする**
   - Unity は使っていなくても、全 `Resources` フォルダと全クラスの名前をビルドに入れてしまう。そのため、取り出した側で対象以外のゲームをフォルダごと消してからビルドする(サイズが減り、未公開のゲームの名前もデータに残らない)
   - Unity 側にはゲームごとに `<ゲームフォルダ名>.Export.BuildWeb` が要る(ParcelRoom のものが見本)
2. 配置は `tools/place_build.py` が行う(手でコピーしない)。フォルダを丸ごと置き換え(古い `Build/` が残らない)、ページに `noindex`・タイトル・「← 一覧へ」リンク(画面上)、アクセス解析の `visits.js` と、ゲーム画面をウィンドウいっぱいに広げる CSS を入れ、読み込み画面の Unity ロゴを消す。ゲームの中に「一覧へ」ボタンがあるもの(`window.mocksList` を読む ParcelRoom など)には、リンクの代わりに一覧の場所だけを渡す(自動で見分ける)
3. 新しいゲームなら [games.js](games.js) に1件足し(項目の意味はファイルの先頭に書いてある)、`art/` に画像と映像を置く。[index.html](index.html) は触らない
   - `<slug>.webp`: ポスター 660×880。題字を置く側(上か下)を空けた、ゲームの見せ場の1枚。題字は重ねて表示するので、絵には入れない
   - `<slug>-wide.webp`: 横長 1600×900。一番上の大きな表示と、5本未満のときのカードに使う
   - `<slug>-logo.webp`: ゲームの題字(背景は透明)。横長の絵の上で読みにくい色なら、明るい版 `<slug>-logo-light.webp` も作る
   - `<slug>.mp4`: 音なしで数秒の映像。1〜2MB 程度まで
   - `<slug>-card.jpg`: X に URL を貼ったときに出る画像 1200×630。[tools/cards.html](tools/cards.html) の `CARDS` に配置を1行足し、`python tools/make_cards.py <slug>` で画像とページのタグを作る(手で作らない。`CARDS` か `games.js` に足し忘れていると、何も書かずにエラーで止まる)。名前・説明・絵・題字を変えたときと、トップの画像(`python tools/make_cards.py` で全部)も同じ
4. ローカル確認 → ユーザーに見てもらう → 指示があれば本番反映

### 言語(日本語 / English)

言語の設定はサイト全体で1つだけ(`localStorage` の `mocks.lang`)。一覧で変えてもゲームの中で変えても、両方に効く(2026-12-27)。

- 読み書きは [lang.js](lang.js)。選んでいない人には、ブラウザが日本語なら日本語、それ以外は英語を出す
- 一覧の文章は、日本語(`class="ja"`)と英語(`class="en"`)を両方書いておき、合う方だけを表示する
- ゲームを足すときは、[games.js](games.js) の `en` に英語の名前と説明を書く。題字が日本語なら英語の題字 `art/<slug>-logo-en.webp` も作る([tools/make_english_logos.py](tools/make_english_logos.py))。日英で同じ題字なら `logo.same: true`
- ゲームの中がまだ日本語だけなら `only: 'ja'` を付ける(英語の一覧に「Japanese only」と出る)
- ゲームの中の切り替えボタンは、タイトル画面があればそこだけに、無ければ一時停止の画面に置く。仕組みは MokumokuMocks の `Assets/Common/Shell/`

### PC 専用ゲーム

マウスとキーボードが要るゲームも、ダウンロードではなくブラウザで遊べる形で置く(2026-12-25、ユーザー指示)。

- [tools/place_build.py](tools/place_build.py) の `PC_ONLY` に `<slug>` を足し、[games.js](games.js) では `phone` を付けない(付けたものが「スマホ対応」、付けないものが「PC専用」と表示される)
- マウスが使えない機器では、ゲームを読み込む前に、一覧が「このゲームではマウスとキーボードを使用します」と確認を出す(このまま遊ぶ / 戻る)。URL を直接開いた人も一覧に移して同じ確認を出す。「このまま遊ぶ」は `?play` 付きでゲームを開く
- 判定は [device.js](device.js)。機種名ではなく、マウスとカーソル固定が使えるかで見る(マウスをつないだタブレットはそのまま遊べる)。キーボードの有無はブラウザからは分からないので、判定で締め出さず、確認を出すだけにする
- HDRP のゲーム(`MokumokuMocksHDRP`)は Web ビルドに対応していないため、`MokumokuMocks`(URP)へ移してからビルドする

### Unity の Web ビルドの設定

- **圧縮は Gzip + Decompression Fallback を有効にする**。GitHub Pages は `.gz` に `Content-Encoding` を付けないため、Fallback が無いと読み込みで止まる(ParcelRoom の `BuildWebPlayer` はこの設定を自分で入れる)
- 1ファイル100MBまで、リポジトリ全体は1GB程度が目安。ビルドの差し替えでも履歴は増えるので、モックの更新は必要なときだけにする

## 公開範囲

- リポジトリは公開なので、コミットの作者には GitHub の匿名用メール(`…@users.noreply.github.com`)を使う(このフォルダの `git config user.email` に設定済み)。個人のメールアドレスや PC のユーザー名をファイルにもコミットにも入れない
- 一覧から人に URL を渡して遊んでもらう用途で、検索には載せない。全ページに `<meta name="robots" content="noindex, nofollow">` を入れる(`robots.txt` はドメイン直下の AsobiLabo 側にしか効かないので使わない)
- アクセス解析(GA4)は入れている(下の「アクセス解析」)。AsobiLabo と違い、広告(AdSense)・更新履歴は入れていない
- X のカード用に、OGP と `twitter:card` のタグを全ページに入れている(2026-12-27、ユーザー指示)。X は JavaScript を実行しないので、HTML に直接書く。`noindex` は検索向けなのでそのまま
- 動画・配信での利用ルールは [guidelines/index.html](guidelines/index.html)(一覧の一番下からリンク)。日本語と英語を1ページに書いてあるので、直すときは両方と日付を直す
- `.nojekyll` は消さない(Jekyll の加工を止めるため)

## アクセス解析(GA4)

Google アナリティクス 4 で、一覧とゲームのアクセス数を数える(2026-12-27、ユーザー指示)。プロパティは AsobiLabo と分けた、このサイト専用のもの。

- 計測に関わるものは全部 [visits.js](visits.js) にある。**測定ID(`G-…`)を書くのもこのファイルの `ID` の1か所だけ**。空の間は何も送らない。GA4 の画面が案内する `GTM-…` のタグは使わない。本番(`ykobashi.github.io`)以外のホストからも送らない
- ファイル名に `analytics` などを入れない(広告ブロックに止められやすい)。`visits.js` や Google のスクリプトが読めなくても、一覧もゲームも普段どおり動くようにしておく(呼ぶ側は `window.visit?.()`)
- ゲームのページには `<script src="../visits.js" data-game="<slug>"></script>` の1行だけが入る。`place_build.py` が付けるので手で書かない。読み込みの成否は `visits.js` が Unity のローダーを外から見て調べる
- 広告向けの機能(Google シグナル、広告のパーソナライズ、広告用の Cookie)はコードで無効にしている。GA4 の管理画面でも有効にしない
- 一覧の一番下に、集計していることの説明と Google のページへのリンクを出している。消さない
- 確認: `http://localhost:8080/main/?visits=log` を開くと、そのタブでは、送る内容が console に `[visits]` 付きで出る(ローカルでは `not sent`)。ゲームへ移っても続く。本番で開くと実際に送る(届いたかは GA4 の「リアルタイム」で見る)

| イベント | いつ | 付ける値 |
|---|---|---|
| `page_view` | ページの表示(GA4 標準。自動で1回送られるので、コードから送ると二重になる) | なし(どのゲームかは URL で分かる) |
| `game_load_start` | ゲームの読み込み開始 | `game` |
| `game_ready` | 遊べる状態になった | `game`、`load_seconds`(かかった秒数) |
| `game_load_error` | 読み込み失敗 | `game`、`load_seconds`、`reason` |
| `pc_notice_show` | PC 専用ゲームの確認を表示 | `game` |
| `pc_notice_play` | 「このまま遊ぶ」 | `game` |
| `pc_notice_back` | 「戻る」(Esc や枠の外を押したときも) | `game` |
| `steam_click` | 「Steam で販売中」のカードを押した | `game`(`who-is-the-thief` / `taskbar-fishing`) |

`game` は slug。GA4 のレポートで `game`・`reason`・`load_seconds` を使うには、管理画面の「カスタム定義」に登録する(`game` と `reason` はイベント スコープのディメンション、`load_seconds` は指標)。登録する前の分はさかのぼって出ない。

## デザイン

一覧は [index.html](index.html) 1ファイル(CSS も JS もこの中)。暗い基調だけで、明るい色への切り替えは無い(2026-12-26、ユーザー指示。AsobiLabo のデザインは引き継がない)。

- ゲームが5本未満なら、1本ずつ大きなカードで並べる。5本以上になると、一番上に大きな1本、その下に検索・しぼり込み・並び順の切り替えとポスターの一覧が自動で出る
- **おすすめ順はユーザーが決める**(2026-12-26、ユーザー指示)。ゲームを足すときや並びを変えるときは、まず全体の並び順の案を理由つきで出し、OK をもらってから `games.js` に書く。OK の前にコミットや公開をしない
- おすすめ順(最初の並び)は `games.js` に書いた順、新着順は `date` の新しい順。一番上の大きな1本は、その機器で遊べるもののうちおすすめ順の先頭
- ゲームの下に「Steam で販売中」の欄がある(2026-12-28)。中身は [index.html](index.html) に直接書いてあり、`games.js` には入れない(検索・しぼり込み・件数の対象外。検索中は隠れる)。文章は日本語と英語を両方書く。右上のリンクは、狭い画面では「Steam」だけになる。画像は Steam ストアのヘッダー画像を `art/steam-<名前>.webp` に置いたもの。価格と割引は変わるので書かない
- ゲームのページ自体は Unity の Web テンプレートのまま

アイコンは全ページ共通で、ルートの `favicon.ico`・`icon-192.png`・`apple-touch-icon.png`(AsobiLab Works のフラスコ)。元データと書き出しは `MokumokuMocks/Art/Site/`。ゲームのページには `place_build.py` が付ける。ページに指定が無いと、同じドメイン直下の AsobiLabo のアイコンが出てしまう。

## ゲーム一覧

| ディレクトリ | 名前 | Unity 側 |
|---|---|---|
| `tuck-away/` | Tuck Away | `MokumokuMocks/Assets/Games/ParcelRoom` |
| `hand-signs/`(PC 専用) | 印 -IN- | `MokumokuMocks/Assets/Games/Ninjutsu` |
| `way-home/`(PC 専用) | 帰り道 | `MokumokuMocks/Assets/Games/KaeriMichi` |
| `bathtub-war/`(PC 専用) | 湯船大戦 | `MokumokuMocks/Assets/Games/YubuneTaisen` |
