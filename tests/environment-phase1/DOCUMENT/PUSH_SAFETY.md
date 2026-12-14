# TEST専用pushの安全確認

確認日: 2026-12-14

- 正式Pages公開元を認証付きGitHub APIで読取確認: branch=main, path=/docs, build_type=legacy。
- 最新の正式Pagesビルド: built, commit=132210dd98f229d9a956fca5eee8f2bb700d5181。
- そのmainを基点に test/mobile-background-20261214 を分岐。
- 変更は tests/environment-phase1/ 内の追加のみ。docs、main既存ファイル、.githubに変更なし。
- リポジトリにカスタムActionsワークフローなし。確認された公開処理はGitHub管理のpages-build-deploymentのみ。
- mainへのpush・merge・Pages設定変更は行わない。TEST専用ブランチだけを新規pushする。
- 実行中TESTのソース、ポート、接続設定は変更しない。
- スマートフォン確認先: http://100.121.234.96:18943/?environmentAdmin=1 （Tailscale内）。
- pushはソース保存であり、GitHub PagesへのTEST一般公開ではない。

確認テスト: 独立したTESTサーバーを一時的に127.0.0.1:18944で起動し、管理画面、森の読取専用参照、最終動画4本のHTTP 200、Rangeの206、POST拒否405、管理パネルが訪問者シーンへ混入しないことを確認。
