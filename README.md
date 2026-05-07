# X風サイト

シンプルなX(旧Twitter)風の投稿サイトです。

## セットアップ手順

### 1. Supabase の設定

1. [Supabase](https://supabase.com) でプロジェクトを作成
2. `supabase_schema.sql` の内容を **SQL Editor** で実行
3. Authentication → Providers → Email の設定を確認

### 2. 環境変数の設定

`.env.example` をコピーして `.env` を作成し、Supabase の値を設定する。

```bash
cp .env.example .env
```

Supabase の Project Settings → API から取得：
- `VITE_SUPABASE_URL`: Project URL
- `VITE_SUPABASE_ANON_KEY`: anon/public key

### 3. ローカル起動

```bash
npm install
npm run dev
```

## GitHub Pages へのデプロイ

### GitHub Secrets の設定

GitHub リポジトリの **Settings → Secrets and variables → Actions** で以下を追加：

| Secret 名 | 値 |
|-----------|-----|
| `VITE_SUPABASE_URL` | Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key |

### GitHub Pages の有効化

リポジトリの **Settings → Pages** で：
- Source: **GitHub Actions** を選択

`main` ブランチに push すると自動デプロイされます。

## 機能

- メール/パスワードによるログイン・新規登録
- 280文字以内でつぶやき投稿
- リアルタイムタイムライン更新
