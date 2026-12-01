# tsumetsume

和菓子の詰め合わせシミュレーターです。利用者向けUIと、商品・在庫・管理機能を持つ既存システムを、APIで接続するモノレポ構成にしています。

## 構成

```text
frontend/  Next.js 16。利用者向けの詰め合わせUI（http://localhost:3000）
backend/   Next.js 15 API・管理画面・Prisma（http://localhost:3001）
postgres/  PostgreSQL 17（localhost:5432、Docker Composeサービス）
```

frontend は `/backend-api/*` を backend の `/api/*` へリライトします。ブラウザからは同一オリジンとして扱われるため、通常の開発ではCORS設定は不要です。商品画像だけは `NEXT_PUBLIC_BACKEND_ORIGIN` を使って backend から取得します。

## 起動方法

Docker と Docker Compose を用意して、リポジトリ直下で実行します。

```bash
cp .env.example .env
# .env 内の NEXTAUTH_SECRET を十分に長いランダム値へ変更する
docker compose up --build
```

初回起動時は、backend が Prisma Client の生成、PostgreSQLスキーマの反映、開発用シードを実行します。

- 利用者向けUI: http://localhost:3000
- backend / 管理画面: http://localhost:3001/admin
- PostgreSQL: localhost:5432

停止は `docker compose down`、DBも含めて初期化する場合は `docker compose down -v` を使用します。後者はローカル開発DBを削除するため注意してください。

## 個別起動

frontend は `frontend/` で `npm ci && npm run dev`、backend は `backend/` で既存の `compose.local.yml` または `pnpm dev -p 3001` を使えます。backend 単体の環境変数テンプレートは [`backend/env.example`](backend/env.example) を参照してください。

## API連携

frontend は起動時に、最初の有効店舗（または `NEXT_PUBLIC_DEFAULT_STORE_ID`）を選び、以下を取得します。

- `GET /backend-api/stores`
- `GET /backend-api/sweets?storeId={storeId}`
- `GET /backend-api/box-types`

APIが未起動またはデータ未設定の場合、frontend は従来のサンプル商品・箱を表示して操作を継続できます。商品APIの `width` / `height` / `allergies` はfrontend側で `widthCm` / `depthCm` / `allergens` に変換します。

管理、在庫確認、レイアウト保存・復元の追加連携は、`backend/app/api/` の既存API契約を維持して段階的に実装してください。

## セキュリティ

- `.env`、`.env.local`、アップロード画像、生成物はコミットしません。
- `NEXT_PUBLIC_` 付きの値はブラウザに公開されます。秘密情報を設定しないでください。
- `backend/docker/letsencrypt/` には既存の証明書関連ファイルがあります。実運用の秘密鍵が含まれる場合は、鍵をローテーションした上で履歴を含む除去計画を別途レビューしてください。
