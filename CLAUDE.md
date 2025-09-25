# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

パズルドラゴン風のウェブゲームです。6×5のグリッドでマッチ3パズルゲームを実装しています。

## ファイル構造

- `index.html` - メインのHTMLファイル、ゲームのUI構造
- `style.css` - CSSスタイルシート、ゲームの見た目とアニメーション
- `script.js` - メインのゲームロジック、PuzzleDragonGameクラス

## ゲーム機能

### 基本システム
- 6×5グリッドのパズルボード
- 6種類のドロップタイプ（火、水、木、光、闇、回復）
- マッチ3システム（3つ以上の同じドロップが縦横に並ぶと消去）
- スコアシステムと残り手数管理
- 重力システムとドロップ補充

### ゲームプレイ
- クリックでドロップを選択し、隣接するドロップとスワップ
- マッチするスワップのみ有効（無効な場合は元に戻る）
- 連鎖システム（マッチ後に新しいマッチが発生すると自動で継続）
- 手数制限（30手）でゲームオーバー

## コードアーキテクチャ

### PuzzleDragonGameクラス
- `constructor()` - ゲーム初期化
- `createBoard()` - ボード生成とマッチ回避
- `renderBoard()` - DOM更新
- `findMatches()` - マッチ検出（縦横両方向）
- `processMatches()` - マッチ処理と連鎖管理
- `applyGravity()` - 重力適用
- `fillEmptySpaces()` - 空白補充

### イベントハンドリング
- クリック操作によるドロップ選択とスワップ
- リセット・リスタートボタン機能

## 開発時の注意点

### CSS変更時
- ドロップタイプのクラス名: `.fire`, `.water`, `.wood`, `.light`, `.dark`, `.heart`
- アニメーションクラス: `.drop-match`, `.drop-fall`
- 状態クラス: `.selected`

### JavaScript変更時
- `dropTypes`配列とドロップタイプの整合性を保つ
- `dropSymbols`オブジェクトで各ドロップの絵文字を管理
- グリッドサイズ変更は`rows`と`cols`プロパティを調整

## 実行方法

ウェブブラウザで`index.html`を開くだけで実行可能です。ローカルサーバーは不要です。