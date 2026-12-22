-- Run once in Supabase SQL Editor to enable the short-video feed.
create table if not exists public.portfolio_reels (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  video_path text not null unique,
  poster_path text,
  poster_url text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.portfolio_reels enable row level security;
revoke all on public.portfolio_reels from public, anon, authenticated;
grant select on public.portfolio_reels to anon, authenticated;
grant insert, update, delete on public.portfolio_reels to authenticated;

drop policy if exists "Public can read portfolio reels" on public.portfolio_reels;
create policy "Public can read portfolio reels"
on public.portfolio_reels for select to anon, authenticated using (true);

drop policy if exists "Admins can manage portfolio reels" on public.portfolio_reels;
create policy "Admins can manage portfolio reels"
on public.portfolio_reels for all to authenticated
using ((select private.is_portfolio_admin()))
with check ((select private.is_portfolio_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-videos', 'portfolio-videos', true, 524288000, array['video/mp4', 'video/webm', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = true,
  file_size_limit = 524288000,
  allowed_mime_types = array['video/mp4', 'video/webm', 'image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public can read portfolio video files" on storage.objects;
create policy "Public can read portfolio video files"
on storage.objects for select to anon, authenticated
using (bucket_id = 'portfolio-videos');

drop policy if exists "Admins can upload portfolio video files" on storage.objects;
create policy "Admins can upload portfolio video files"
on storage.objects for insert to authenticated
with check (bucket_id = 'portfolio-videos' and (select private.is_portfolio_admin()));

drop policy if exists "Admins can update portfolio video files" on storage.objects;
create policy "Admins can update portfolio video files"
on storage.objects for update to authenticated
using (bucket_id = 'portfolio-videos' and (select private.is_portfolio_admin()))
with check (bucket_id = 'portfolio-videos' and (select private.is_portfolio_admin()));

drop policy if exists "Admins can delete portfolio video files" on storage.objects;
create policy "Admins can delete portfolio video files"
on storage.objects for delete to authenticated
using (bucket_id = 'portfolio-videos' and (select private.is_portfolio_admin()));
