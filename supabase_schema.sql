-- =============================================
-- X風サイト用 Supabase スキーマ
-- Supabase の SQL Editor で実行してな
-- =============================================

-- プロフィールテーブル
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique not null,
  updated_at timestamptz default now()
);

-- 投稿テーブル
create table if not exists public.posts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  content text not null check (char_length(content) <= 280),
  created_at timestamptz default now()
);

-- 投稿+ユーザー名を結合したビュー（タイムライン表示用）
create or replace view public.posts_with_profiles as
  select
    p.id,
    p.user_id,
    p.content,
    p.created_at,
    pr.username
  from public.posts p
  left join public.profiles pr on p.user_id = pr.id;

-- =============================================
-- RLS (Row Level Security) の設定
-- =============================================

-- profiles テーブル
alter table public.profiles enable row level security;

create policy "プロフィールは誰でも見られる" on public.profiles
  for select using (true);

create policy "自分のプロフィールだけ更新できる" on public.profiles
  for insert with check (auth.uid() = id);

create policy "自分のプロフィールだけ編集できる" on public.profiles
  for update using (auth.uid() = id);

-- posts テーブル
alter table public.posts enable row level security;

create policy "投稿は誰でも見られる" on public.posts
  for select using (true);

create policy "ログイン済みなら投稿できる" on public.posts
  for insert with check (auth.uid() = user_id);

create policy "自分の投稿だけ削除できる" on public.posts
  for delete using (auth.uid() = user_id);

-- =============================================
-- Realtime の有効化
-- =============================================
alter publication supabase_realtime add table public.posts;
