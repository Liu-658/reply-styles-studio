-- ============================================================
-- 回话研究所 · Supabase 建表脚本
-- 用法：Supabase 控制台 → 左侧「SQL Editor」→ New query → 粘贴全部内容 → Run
-- 可以重复执行，不会报错，也不会清空已有数据。
-- ============================================================

-- 1) 收藏表：每条收藏 = 一句话术 + 一种风格 + 一个匿名设备号
create table if not exists public.saved_replies (
  id         uuid primary key default gen_random_uuid(),
  device_id  text not null,
  style      text not null check (style in ('gentle', 'empathy', 'sharp', 'divert')),
  content    text not null check (char_length(content) between 1 and 500),
  intent     text,
  created_at timestamptz not null default now()
);

-- 2) 索引：按"设备号 + 时间倒序"查收藏会更快
create index if not exists saved_replies_device_created_idx
  on public.saved_replies (device_id, created_at desc);

-- 3) 开启行级安全策略（RLS）：默认谁都不能直接读写，下面再逐条放行
alter table public.saved_replies enable row level security;

-- 4) 策略：只允许读写"自己设备号"的数据
--    前端（lib/storage.js）每次请求都会带上请求头 x-device-id，
--    数据库从请求头里取出这个设备号来比对。
drop policy if exists "device can read own replies" on public.saved_replies;
create policy "device can read own replies"
  on public.saved_replies
  for select
  to anon, authenticated
  using (
    device_id = coalesce(current_setting('request.headers', true)::json ->> 'x-device-id', '')
  );

drop policy if exists "device can insert own replies" on public.saved_replies;
create policy "device can insert own replies"
  on public.saved_replies
  for insert
  to anon, authenticated
  with check (
    device_id = coalesce(current_setting('request.headers', true)::json ->> 'x-device-id', '')
    and char_length(device_id) >= 8
  );

drop policy if exists "device can delete own replies" on public.saved_replies;
create policy "device can delete own replies"
  on public.saved_replies
  for delete
  to anon, authenticated
  using (
    device_id = coalesce(current_setting('request.headers', true)::json ->> 'x-device-id', '')
  );

-- 5) 权限：允许匿名（anon）和登录用户（authenticated）对这张表做 查 / 增 / 删
--    （没有开放 update，收藏内容创建后不需要修改）
grant select, insert, delete on public.saved_replies to anon, authenticated;

-- 6) 让接口立刻认识这张新表
notify pgrst, 'reload schema';