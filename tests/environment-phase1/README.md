# 共通環境Phase 1・モバイル背景比較 TEST

このディレクトリはTEST専用。正式サイトのファイルやPages設定を変更しない。

## 起動

リポジトリにある `docs` を読み取り専用で参照する。Node.jsを使用する。

```powershell
powershell -ExecutionPolicy Bypass -File tests/environment-phase1/launch.ps1 -NoBrowser
```

通常は127.0.0.1:18943のみで待ち受ける。スマートフォンからは、自宅PCとスマートフォンのTailscaleを接続し、次でTailscale IPv4だけに待ち受ける。

```powershell
powershell -ExecutionPolicy Bypass -File tests/environment-phase1/launch.ps1 -Tailscale -NoBrowser
```

ブラウザーで `http://<自宅PCのTailscale IPv4>:18943/?environmentAdmin=1` を開く。既に18943番で既存TESTが動いている場合は、その画面を使用する。必要なら `TEAMERRY_ENV_PORT` で別ポートを指定できる。参照元の変更は `TEAMERRY_TEST_SOURCE` で指定可能。原本は書き換えない。

インターネットへの一般公開、Funnel、ファイアウォールの無効化は行わない。GitHubへのpushはソース保存だけであり、TESTのWeb公開操作ではない。

## 公開環境との分離

- 確認時の正式Pages公開元は `main` の `/docs`。
- 今回は `test/mobile-background-20261214` ブランチの `tests/environment-phase1/` のみへ追加。
- `main`、`docs`、既存ルートファイル、`.github` は変更しない。
- 新しいワークフローやPages設定は作成しない。
- 管理者モードのURLフラグは認証ではない。アクセス範囲はローカル／Tailscale側で制限する。

比較結果・動画仕様・未確認事項は `DOCUMENT/REPORT-mobile-video-experiment.md`、実測33条件は `DOCUMENT/comparison-final-33.json` に記録。スマートフォン実機での測定は未確認。

サーバーログ、PID、作業中バックアップ、ブラウザーの個人設定はこのスナップショットへ含めない。
