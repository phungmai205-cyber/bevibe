-- =====================================================================
-- 008_customer_accounts.sql
-- Hệ thống tài khoản Khách hàng beVIBE (Đăng nhập / Đăng ký bằng SĐT + Mật khẩu)
-- Chạy trong Supabase Dashboard -> SQL Editor để đồng bộ tài khoản đa thiết bị.
-- =====================================================================

create extension if not exists pgcrypto;

create table if not exists public.customers (
  id            text primary key,
  phone         text not null unique,
  email         text default '',
  name          text not null,
  password_hash text not null,
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.customers enable row level security;

-- Chặn anon đọc/sửa trực tiếp bảng customers; mọi thao tác đi qua hàm RPC security definer
create policy staff_read_customers on public.customers
  for select to authenticated
  using (public.staff_role() in ('admin', 'cskh'));

-- Hàm nội bộ chuẩn hóa SĐT Việt Nam: +84 / 84 -> 0...
create or replace function public._norm_vn_phone(p_phone text)
returns text language sql immutable as $$
  select case
    when regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g') ~ '^84'
      then '0' || substr(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 3)
    else regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')
  end
$$;

-- 1. Kiểm tra SĐT đã có tài khoản chưa
create or replace function public.customer_check_phone(p_phone text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_phone text := public._norm_vn_phone(p_phone);
begin
  if v_phone !~ '^0[0-9]{9,10}$' then
    return jsonb_build_object('ok', false, 'error', 'Số điện thoại không hợp lệ');
  end if;
  return jsonb_build_object(
    'ok', true,
    'exists', exists(select 1 from public.customers where phone = v_phone and active)
  );
end $$;

-- 2. Đăng ký tài khoản mới bằng SĐT + Mật khẩu
create or replace function public.customer_register(
  p_phone text,
  p_name text,
  p_password text,
  p_email text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_phone text := public._norm_vn_phone(p_phone);
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name  text := left(trim(coalesce(p_name, '')), 80);
  v_id    text;
begin
  if v_phone !~ '^0[0-9]{9,10}$' then
    return jsonb_build_object('ok', false, 'error', 'Số điện thoại chưa đúng định dạng (10-11 số, bắt đầu bằng 0).');
  end if;
  if length(coalesce(p_password, '')) < 6 then
    return jsonb_build_object('ok', false, 'error', 'Mật khẩu cần tối thiểu 6 ký tự.');
  end if;
  if v_name = '' then
    v_name := 'Khách hàng ' || right(v_phone, 4);
  end if;
  if exists(select 1 from public.customers where phone = v_phone) then
    return jsonb_build_object('ok', false, 'error', 'Số điện thoại này đã được đăng ký. Vui lòng đăng nhập.');
  end if;

  v_id := 'CUST-' || to_char(now(), 'YYMMDDHH24MISS') || '-' || substr(md5(random()::text), 1, 5);
  insert into public.customers (id, phone, email, name, password_hash)
  values (v_id, v_phone, v_email, v_name, crypt(p_password, gen_salt('bf')));

  return jsonb_build_object(
    'ok', true,
    'customer', jsonb_build_object('id', v_id, 'phone', v_phone, 'email', v_email, 'name', v_name, 'role', 'customer')
  );
end $$;

-- 3. Đăng nhập bằng SĐT (hoặc email) + Mật khẩu
create or replace function public.customer_login(p_identifier text, p_password text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_id_raw text := trim(coalesce(p_identifier, ''));
  v_phone  text := public._norm_vn_phone(v_id_raw);
  v_email  text := lower(v_id_raw);
  v_cust   public.customers%rowtype;
begin
  if v_id_raw = '' or coalesce(p_password, '') = '' then
    return jsonb_build_object('ok', false, 'error', 'Vui lòng nhập đầy đủ số điện thoại và mật khẩu.');
  end if;

  if v_id_raw like '%@%' then
    select * into v_cust from public.customers where lower(email) = v_email and active limit 1;
  else
    select * into v_cust from public.customers where phone = v_phone and active limit 1;
  end if;

  if v_cust.id is null then
    return jsonb_build_object('ok', false, 'notFound', true, 'error', 'Số điện thoại này chưa có tài khoản.');
  end if;

  if v_cust.password_hash <> crypt(p_password, v_cust.password_hash) then
    return jsonb_build_object('ok', false, 'wrongPassword', true, 'error', 'Mật khẩu chưa chính xác.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'customer', jsonb_build_object(
      'id', v_cust.id,
      'phone', v_cust.phone,
      'email', coalesce(v_cust.email, ''),
      'name', v_cust.name,
      'role', 'customer'
    )
  );
end $$;

-- 4. Đặt lại mật khẩu mới sau khi xác minh
create or replace function public.customer_reset_password(p_phone text, p_new_password text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_phone text := public._norm_vn_phone(p_phone);
  v_cust  public.customers%rowtype;
begin
  if v_phone !~ '^0[0-9]{9,10}$' then
    return jsonb_build_object('ok', false, 'error', 'Số điện thoại không hợp lệ.');
  end if;
  if length(coalesce(p_new_password, '')) < 6 then
    return jsonb_build_object('ok', false, 'error', 'Mật khẩu mới cần tối thiểu 6 ký tự.');
  end if;

  update public.customers
  set password_hash = crypt(p_new_password, gen_salt('bf')),
      updated_at = now()
  where phone = v_phone and active
  returning * into v_cust;

  if v_cust.id is null then
    return jsonb_build_object('ok', false, 'notFound', true, 'error', 'Không tìm thấy tài khoản với số điện thoại này.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'customer', jsonb_build_object(
      'id', v_cust.id,
      'phone', v_cust.phone,
      'email', coalesce(v_cust.email, ''),
      'name', v_cust.name,
      'role', 'customer'
    )
  );
end $$;

grant execute on function public.customer_check_phone(text) to anon, authenticated;
grant execute on function public.customer_register(text, text, text, text) to anon, authenticated;
grant execute on function public.customer_login(text, text) to anon, authenticated;
grant execute on function public.customer_reset_password(text, text) to anon, authenticated;
