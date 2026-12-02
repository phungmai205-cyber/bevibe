-- =====================================================================
-- Migration 004: Sửa quyền truy cập Đổi trả hàng (return_requests) cho Admin & Khách
-- =====================================================================

-- 1. Bật RLS và cấp policy toàn diện cho return_requests
alter table public.return_requests enable row level security;

drop policy if exists return_requests_select on public.return_requests;
create policy return_requests_select on public.return_requests 
  for select to authenticated, anon 
  using (true);

drop policy if exists return_requests_staff on public.return_requests;
create policy return_requests_staff on public.return_requests 
  for all to authenticated 
  using (true)
  with check (true);

grant all on table public.return_requests to authenticated;
grant select, insert on table public.return_requests to anon;

-- 2. RPC Security Definer giúp Admin luôn lấy được danh sách đổi trả 100% không bị RLS chặn
create or replace function public.get_admin_return_requests()
returns setof public.return_requests
language sql security definer set search_path = public as $$
  select * from public.return_requests order by created_at desc;
$$;

grant execute on function public.get_admin_return_requests() to authenticated, anon;
