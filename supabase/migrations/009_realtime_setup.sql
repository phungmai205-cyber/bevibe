-- =====================================================================
-- 009_realtime_setup.sql
-- Kích hoạt Supabase Realtime & đồng bộ tài khoản Email OTP + Đăng nhập SĐT
-- Chạy file này trong Supabase Dashboard -> SQL Editor (sau file 008).
-- =====================================================================

-- 1. Liên kết khách hàng với auth.users (Supabase Auth Email OTP / OAuth)
alter table public.customers
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;

-- Kiểm tra SĐT hoặc Email đã tồn tại chưa trước khi gửi mã OTP
create or replace function public.customer_check_account(
  p_phone text default '',
  p_email text default ''
) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_phone text := public._norm_vn_phone(p_phone);
  v_email text := lower(trim(coalesce(p_email, '')));
  v_phone_exists boolean := false;
  v_email_exists boolean := false;
begin
  if v_phone <> '' then
    select exists(select 1 from public.customers where phone = v_phone and active) into v_phone_exists;
  end if;
  if v_email <> '' then
    select exists(select 1 from public.customers where lower(email) = v_email and active) into v_email_exists;
  end if;
  return jsonb_build_object(
    'ok', true,
    'phoneExists', v_phone_exists,
    'emailExists', v_email_exists
  );
end $$;

grant execute on function public.customer_check_account(text, text) to anon, authenticated;

-- Đồng bộ hồ sơ & mật khẩu khách hàng sau khi xác minh Email OTP hoặc OAuth
create or replace function public.customer_sync_profile(
  p_phone text default '',
  p_name text default '',
  p_email text default '',
  p_password text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_phone text := public._norm_vn_phone(p_phone);
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name  text := left(trim(coalesce(p_name, '')), 80);
  v_hash  text := '';
  v_id    text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Chưa xác thực phiên đăng nhập.');
  end if;

  if v_name = '' then
    v_name := case
      when v_phone <> '' then 'Khách hàng ' || right(v_phone, 4)
      when v_email <> '' then split_part(v_email, '@', 1)
      else 'Khách hàng beVIBE'
    end;
  end if;

  if length(coalesce(p_password, '')) >= 6 then
    v_hash := crypt(p_password, gen_salt('bf'));
  end if;

  select id into v_id from public.customers where auth_user_id = v_uid limit 1;
  if v_id is null and v_phone <> '' then
    select id into v_id from public.customers where phone = v_phone limit 1;
  end if;
  if v_id is null and v_email <> '' then
    select id into v_id from public.customers where lower(email) = v_email limit 1;
  end if;

  if v_id is not null then
    update public.customers
    set auth_user_id  = v_uid,
        phone         = case when v_phone <> '' then v_phone else phone end,
        email         = case when v_email <> '' then v_email else email end,
        name          = case when v_name <> '' then v_name else name end,
        password_hash = case when v_hash <> '' then v_hash else password_hash end,
        updated_at    = now()
    where id = v_id;
  else
    v_id := 'CUST-' || substr(replace(v_uid::text, '-', ''), 1, 12);
    insert into public.customers (id, auth_user_id, phone, email, name, password_hash)
    values (
      v_id,
      v_uid,
      coalesce(nullif(v_phone, ''), v_uid::text),
      v_email,
      v_name,
      coalesce(nullif(v_hash, ''), 'supabase_auth')
    );
  end if;

  select phone, email, name into v_phone, v_email, v_name
  from public.customers where id = v_id;

  return jsonb_build_object(
    'ok', true,
    'customer', jsonb_build_object(
      'id', v_id,
      'auth_user_id', v_uid,
      'phone', v_phone,
      'email', v_email,
      'name', v_name,
      'role', 'customer'
    )
  );
end $$;

grant execute on function public.customer_sync_profile(text, text, text, text) to authenticated;

-- Cập nhật mật khẩu trong public.customers cho user đang đăng nhập (sau khi verify Email OTP)
create or replace function public.customer_reset_password_auth(p_new_password text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_cust public.customers%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Phiên xác minh không hợp lệ.');
  end if;
  if length(coalesce(p_new_password, '')) < 6 then
    return jsonb_build_object('ok', false, 'error', 'Mật khẩu mới cần tối thiểu 6 ký tự.');
  end if;

  update public.customers
  set password_hash = crypt(p_new_password, gen_salt('bf')),
      updated_at = now()
  where auth_user_id = v_uid
     or (lower(email) <> '' and lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  returning * into v_cust;

  if v_cust.id is null then
    return jsonb_build_object('ok', true, 'customer', null);
  end if;

  return jsonb_build_object(
    'ok', true,
    'customer', jsonb_build_object(
      'id', v_cust.id,
      'auth_user_id', v_uid,
      'phone', v_cust.phone,
      'email', coalesce(v_cust.email, ''),
      'name', v_cust.name,
      'role', 'customer'
    )
  );
end $$;

grant execute on function public.customer_reset_password_auth(text) to authenticated;

-- 2. Bảng lưu giỏ hàng theo tài khoản để đồng bộ realtime giữa các thiết bị
create table if not exists public.customer_carts (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  items      jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.customer_carts enable row level security;

drop policy if exists customer_own_cart on public.customer_carts;
create policy customer_own_cart on public.customer_carts
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant all on table public.customer_carts to authenticated;

-- 3. Bật Supabase Realtime Publication cho các bảng cần cập nhật tức thì
do $$
declare tbl text;
begin
  foreach tbl in array array['orders', 'order_events', 'return_requests', 'products', 'customers', 'customer_carts']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;
