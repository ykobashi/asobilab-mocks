# asobilab-mocks

「AsobiLab Mocks」。Unity で作った試作ミニゲーム(モック)を遊んでもらうための静的サイト。ゲームは2種類ある: ブラウザ(スマホ含む)でそのまま動く **Web ビルド** と、紹介ページから zip を落としてもらう **Windows PC 専用** のもの。GitHub Pages でホストする(ビルド工程なし、フレームワーク不使用)。

- 公開 URL: `https://ykobashi.github.io/asobilab-mocks/`(リポジトリは Public。無料プランの GitHub Pages は Public リポジトリでしか使えないため)
- ゲームのソースはここに置かない。ソースは Unity プロジェクト側(`Documents/Unity/MokumokuMocks`、Private)にあり、ここにはビルド結果だけを置く。PC 専用のものは `Documents/Unity/MokumokuMocksHDRP` にあり、zip は GitHub Releases に置く
- トップページ [index.html](index.html) がゲーム一覧(カード)。各ゲームは `<slug>/` に置き、`https://ykobashi.github.io/asobilab-mocks/<slug>/` で遊べる
- 運用ルールは AsobiLabo(`ykobashi.github.io`)に合わせている

## push/マージルール(グローバルルールをこのプロジェクト用に上書き)

このプロジェクトに `develop` ブランチは存在せず、`main` がそのまま GitHub Pages の公開ブランチ(本番)。

- 作業は `feature/<内容>` ブランチで行い、`main` へ直接コミットしない
- **push の前に、必ずローカルサーバーでユーザーに見てもらう**(下の「ローカル確認」)。見てもらう前に push しない
- 「プッシュして」「本番反映して」等の指示は、feature/<内容> ブランチの push だけでなく、**`main` へのマージ＋`origin/main` への push まで含むもの**と解釈する(都度「main にマージしていいですか」とは確認しない)。未完成の段階で push を頼まれることは基本的にないため、「プッシュして」は実質「確認済みの内容を本番に出して」という意味になる
- マージ完了後、その feature ブランチ・使用した worktree は都度確認せず削除する
- `git push --force` や `--no-verify` は明示指示があった場合のみ

## ローカル確認

[.claude/launch.json](.claude/launch.json) の `static-site`(`python -m http.server 8081`)でリポジトリ直下を配信し、`http://localhost:8081/` を開く。本番の `https://ykobashi.github.io/asobilab-mocks/` と同じ相対パスで動くので、ローカルで動けば本番でも動く。

- ポートは AsobiLabo の 8080 と重ならないよう 8081 にしている
- `file://` で `index.html` を直接開くのは不可(Unity の Web ビルドは fetch で読み込むため、サーバー経由でないと動かない)
- スマホ表示は、**縦(例: 390×664、375×812)と横(例: 844×390)の両方**を、スマホとして(タッチ操作・高解像度で)開いて見る。人はまず縦で開く(2026-12-25、横だけ確かめて公開し、縦で崩れて操作もできなかった)。実機で見たいときは、同じ Wi-Fi のスマホから `http://<PCのIPアドレス>:8081/` を開く(Windows ファイアウォールの許可が要る場合がある)

## 並行作業(worktree)

AsobiLabo と同じく worktree を使う。セッションごとに `.claude/worktrees/<slug>` に専用の worktree を作り、その中で作業する。

```bash
git worktree add .claude/worktrees/<slug> -b feature/<内容> --no-track
```

- main へのマージ後、使い終わった worktree は `git worktree remove .claude/worktrees/<slug>` で片付ける
- 新しいセッションの開始時は、`git worktree list` に登録されていない `.claude/worktrees/` 配下の古いフォルダがないか確認し、あれば削除する(Bash の `rm` が止められたら PowerShell の `Remove-Item -Recurse -Force`)

## ゲームの追加・更新の手順

1. ビルドとサイトへの配置は、スクリプト1本で行う:
   ```bash
   bash tools/build_unity_web.sh <Unity側のゲームフォルダ名> <slug> "<ゲーム名>"
   # 例: bash tools/build_unity_web.sh ParcelRoom tuck-away "Tuck Away"
   ```
   - **MokumokuMocks 本体ではビルドしない。** 他のセッションの作りかけ(コンパイルが通らない変更)が乗っていることがあるため。スクリプトはコミット済みの `develop` を `Documents/Unity/Builds/AsobiLabMocks/<ゲームフォルダ名>` に別の作業ツリー(detached worktree)として取り出し、そこで Unity をバッチモードで動かす。Library を残すので2回目以降は速い。Unity Editor を開いたままでも動く
   - 本体に未コミットの変更があっても、ビルドには入らない。**ビルドに入れたい変更は先に `develop` にコミットする**
   - Unity は使っていなくても全 `Resources` フォルダをビルドに入れてしまうため、取り出した側で対象以外のゲームの `Resources` を消してからビルドする(ParcelRoom で 73MB → この処理で削減)
   - Unity 側にはゲームごとに `<ゲームフォルダ名>.Export.BuildWeb` が要る(ParcelRoom のものが見本)
2. 配置は `tools/place_build.py` が行う(手でコピーしない)。フォルダを丸ごと置き換え(古い `Build/` が残らない)、ページに `noindex`・タイトル・「← 一覧へ」リンク(画面上)と、ゲーム画面をウィンドウいっぱいに広げる CSS を入れ、読み込み画面の Unity ロゴを消す。ゲームの中に「一覧へ」ボタンがあるもの(`window.mocksList` を読む ParcelRoom など)には、リンクの代わりに一覧の場所だけを渡す(自動で見分ける)
3. 新しいゲームなら [index.html](index.html) にカードを足し、サムネイル(640×360 の jpg)を `thumbs/<slug>.jpg` に置く
4. ローカル確認 → ユーザーに見てもらう → 指示があれば本番反映

### PC 専用ゲーム(Windows、ダウンロード)

HDRP のゲームは Unity の Web ビルドに対応していないため、Windows 版の zip を配る(2026-12-25)。

1. ビルドと zip は Unity 側の `MokumokuMocksHDRP/Docs/Release.md` の手順で作る
2. zip は GitHub Releases に置く(1ファイル100MBを超えるので、リポジトリには入れない)。リンクは各ページの `.download`。差し替えるときは新しいタグ(`pc-v2` …)で出し、ページのリンクも直す
3. 紹介ページは `<slug>/index.html`(1280×720 の画像 `shot1.jpg`〜`shot4.jpg` と一緒に置く)。見た目は [pc-game.css](pc-game.css) を共有する
4. [pc-only.js](pc-only.js) が、Windows の PC 以外ではダウンロードのボタンを隠し、「PC で開いてください」に替える
5. CC BY の素材を使うゲームは、ページの「使った素材」にも表記を入れる
6. リリースの公開は、push と同じくユーザーに見てもらってから行う

### Unity の Web ビルドの設定

- **圧縮は Gzip + Decompression Fallback を有効にする**。GitHub Pages は `.gz` に `Content-Encoding` を付けないため、Fallback が無いと読み込みで止まる(ParcelRoom の `BuildWebPlayer` はこの設定を自分で入れる)
- 1ファイル100MBまで、リポジトリ全体は1GB程度が目安。ビルドの差し替えでも履歴は増えるので、モックの更新は必要なときだけにする

## 公開範囲

- リポジトリは公開なので、コミットの作者には GitHub の匿名用メール(`…@users.noreply.github.com`)を使う(このフォルダの `git config user.email` に設定済み)。個人のメールアドレスや PC のユーザー名をファイルにもコミットにも入れない
- 一覧から人に URL を渡して遊んでもらう用途で、検索には載せない。全ページに `<meta name="robots" content="noindex, nofollow">` を入れる(`robots.txt` はドメイン直下の AsobiLabo 側にしか効かないので使わない)
- AsobiLabo と違い、広告(AdSense)・アクセス解析(GA4)・OGP・更新履歴は入れていない
- `.nojekyll` は消さない(Jekyll の加工を止めるため)

## デザイン

トップページは AsobiLabo のトップページ(`ykobashi.github.io/index.html`)の CSS 変数設計・カード・見出しを流用し、色だけ変えている。ダークモード切り替えは AsobiLabo からコピーした [theme.js](theme.js)・[theme-toggle.css](theme-toggle.css)。ゲームのページ自体は Unity の Web テンプレートのまま。

## ゲーム一覧

| ディレクトリ | 名前 | Unity 側 |
|---|---|---|
| `tuck-away/` | Tuck Away | `MokumokuMocks/Assets/Games/ParcelRoom` |
| `puddle-cat/`(PC) | Puddle Cat | `MokumokuMocksHDRP/Assets/Games/LiquidCat` |
| `hand-signs/`(PC) | 印 -IN- | `MokumokuMocksHDRP/Assets/Games/Ninjutsu` |
| `bathtub-war/`(PC) | 湯船大戦 | `MokumokuMocksHDRP/Assets/Games/YubuneTaisen` |
| `way-home/`(PC) | 帰り道 | `MokumokuMocksHDRP/Assets/Games/KaeriMichi` |
