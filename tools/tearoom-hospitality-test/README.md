# モルトのおもてなし — 独立TEST

確認済みのローカルTESTを、そのまま再生できる自己完結したスナップショットです。器・飲み物と会話の整合性、入室から約30秒の提供、天候に合う会話、スキップ、コーヒー動作最大2回と奥の部屋への移動、修正版GIF候補を含みます。

## 起動

Node.js 20以上で、このフォルダ内から実行します。起動と基本テストに追加パッケージは不要です。

```sh
node serve.cjs
```

- 制作者画面: http://127.0.0.1:18939/
- 訪問者: http://127.0.0.1:18939/visitor?lang=ja （英語は `lang=en`）
- GIF比較: http://127.0.0.1:18939/gif-review

同じWi-Fiのスマホで確認する場合は、`TEAMERRY_TEST_HOST` をPCのWi-Fiアドレスに設定して起動します。ポートは `TEAMERRY_TEST_PORT` で変更できます。書き込みAPIやディレクトリ一覧はありません。

## 検証

```sh
node --test tests/engine.test.js
node verify-snapshot.cjs
```

ブラウザ検証には別途Playwrightが必要です（検証時1.62.1）。`playwright` を通常のNode解決パスへ導入するか、`PLAYWRIGHT_MODULE_PATH` に既存モジュールの場所を指定してください。対象サーバーを変える場合は `FOREST_TEST_BASE_URL` を指定できます。

```sh
node tests/browser.cjs
node tests/backroom.cjs
node tests/pacing.cjs
```

`pacing` は早送りせず入室からの時間を測定します。検証結果と素材の対応・条件構造は [DOCUMENT/README.md](DOCUMENT/README.md) にあります。

## ファイルと公開範囲

- `app/`: 状況・履歴に基づく演出エンジンと制作者画面。
- `runtime/`: 既存のアニメーション、器、給仕、会話表示を再利用したTEST専用コピー。
- `review/`: ユーザー提供GIFの修正前後比較、透過素材、分解フレーム。
- `DOCUMENT/`: 仕様、検証結果、画面、元ソースの保全記録。

この追加は `tools/tearoom-hospitality-test/` 内だけです。ルートや `docs/` の公開ページを差し替えません。GitHub Pagesでの正式公開も行いません。天候・積雪は独立TESTの指定値で、森本編とのライブ接続は未実施です。新しいセリフ・素材候補は正式実装前の確認用です。

`DOCUMENT/package-manifest.json` は稼働中ローカルTESTからコピーしたアプリ・素材・比較画面のSHA256です。移植のため変えたのはlocalhostを既定とするサーバー起動設定、検証コードのPC依存パス、起動説明だけです。
