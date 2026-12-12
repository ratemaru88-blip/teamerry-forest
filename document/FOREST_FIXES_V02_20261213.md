# 品質改善v02の正式公開（2026-12-13）

対象キット: forest_fixes_handover_20261212_v02.zip。旧版は不使用。
基準コミット: 701096d9ca6681feaae94be4fb4e412f2d454fd6。
公開設定main:/docsを維持し、公開用13ファイルとNative出典・記録のみを変更。

## 反映内容

- LINEバナー: 日本語/英語のLINEストアURLへ新規タブで遷移。既存リンク機構を利用。
- 英語表示名: Maroudo Tea Room / Yunokaori Onsen / Forest Omikuji / The Memory Grotto。
- ティールームPC: 1200px上限を解除し、16:9全体を画面内に収める。Mobile既存の450px上限と横移動は保持。
- 温泉入口動画: contain表示で上下クロップを防止。
- 森メイン: 光る雫と関連のささやき・専用エフェクト・タイマー・素材リクエストを停止。
- ミント: 廃止された雫の案内文を新しい日英のセリフに変更。会話順序を維持。
- キャッシュ参照: 20261213-fixes-v02。

キットで雫用CSSを削除した際に失われていた共有タップ波紋のposition/left/top等を保持した。追加機能・追加最適化は行っていない。

## Native正本・書き出し設定

元正本: Downloads/まろうどティールーム (23).tbalance。
元SHA-256は既存docs/tearoom-v1/release.jsonと照合済み。元ファイルは変更せずバックアップ。
更新版: document/Native/TeaRoom_LINE_Link_20261213.tbalance。
対象レイヤーlyr_5332fc742ec840b2のlink/clickActionのみを設定（保存日時メタデータも更新）。
この正本更新版の設定をbell-collection.jsonへ出力し、2項目の一致を検証。配置・他レイヤー・素材・Coreは不変。
release.jsonは更新版の名前・パス・SHA-256と従来版情報を記録。以降の書き出しには更新版を使う。

## 対象外・保持

星風テラス、投稿設定、PNG原本、既存素材は変更・削除していない。
ぼくの宝物のリンクは現状維持。英語看板4枚の画像はキットに含まれないため変更していない（aria/altは修正済み）。
元の作業リポジトリの未コミット変更はstageせず、隔離した公開用リポジトリで処理。

## 検証

公開前: Chromiumブラウザ65項目PASS。PC/Mobile×日英、LINEリンク、PC contain/resize、英語名称、温泉入口、雫通信停止、ポータル・ミント・共有波紋維持、JSエラー/404なし。
追加: ミント文言のURL/localStorage言語優先順位と前後の会話順序4条件PASS。
JS構文・差分空白検証、星風テラス/投稿設定/PNG/ミュージカルのblob ID不変を確認。
実機Safariは未検証。LINEストア自体への遷移は検証中に遮断し、生成URLを確認。

## 復元

復元ブランチ: codex/forest-fixes-pre-publication-20261213（基準コミット701096d）。
公開コミットのみrevertすると、他の公開済み変更を保ったまま戻せる。
作業前ファイルと全未コミットファイルのハッシュ記録はforest-fixes-review-20261213に保存。
公開後のSHA・Actions・URL・git status・ブラウザ結果は同フォルダーのPUBLICATION_RESULT.mdへ記録。
