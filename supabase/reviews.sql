-- Требует ранее настроенной функции private.is_portfolio_admin() из schema.sql.
create table if not exists public.reviews (id uuid primary key default gen_random_uuid(), name text not null, role text, text text not null, avatar text, created_at timestamptz not null default now());
alter table public.reviews enable row level security;
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
drop policy if exists reviews_read on public.reviews;
create policy reviews_read on public.reviews for select to anon, authenticated using (true);
drop policy if exists reviews_admin on public.reviews;
create policy reviews_admin on public.reviews for all to authenticated using ((select private.is_portfolio_admin())) with check ((select private.is_portfolio_admin()));
