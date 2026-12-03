-- Cập nhật mã giảm giá Counselor mặc định lên 65%, giữ nguyên mã đã phát hành.
alter table public.counselors
  alter column coupon_discount_pct set default 65;

update public.counselors
set coupon_discount_pct = 65,
    discount_rate = 0.65,
    updated_at = now()
where coupon_discount_pct = 40;

create or replace function public._gen_unique_coupon_code()
returns text language plpgsql security definer set search_path = public as $$
declare
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_cand  text;
  v_i     int;
  v_j     int;
begin
  for v_i in 1..40 loop
    v_cand := 'BV65-';
    for v_j in 1..6 loop
      v_cand := v_cand || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
    end loop;
    if not exists(select 1 from public.counselors where upper(coupon_code) = v_cand) then
      return v_cand;
    end if;
  end loop;
  return 'BV65-' || upper(substr(md5(clock_timestamp()::text || random()::text), 1, 6));
end $$;

create or replace function public.register_as_counselor(
  p_phone text,
  p_name text default '',
  p_email text default '',
  p_region text default 'Toàn quốc',
  p_customer_id text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_phone   text := public._norm_vn_phone(p_phone);
  v_email   text := lower(trim(coalesce(p_email, '')));
  v_name    text := left(trim(coalesce(p_name, '')), 80);
  v_region  text := left(coalesce(nullif(trim(p_region), ''), 'Toàn quốc'), 60);
  v_uid     uuid := auth.uid();
  v_csl     public.counselors%rowtype;
  v_cust_id text := nullif(trim(coalesce(p_customer_id, '')), '');
  v_code    text;
  v_coupon  text;
  v_exists  boolean := false;
begin
  if v_phone !~ '^0[0-9]{9,10}$' then
    return jsonb_build_object('ok', false, 'error', 'Vui lòng cung cấp số điện thoại hợp lệ (10–11 số) để đăng ký Counselor.');
  end if;

  if v_cust_id is null then
    select id into v_cust_id from public.customers where phone = v_phone limit 1;
  end if;
  if v_cust_id is null and v_uid is not null then
    select id into v_cust_id from public.customers where auth_user_id = v_uid limit 1;
  end if;

  select * into v_csl from public.counselors
  where public._norm_vn_phone(phone) = v_phone
     or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email)
  limit 1;

  if v_csl.code is not null then
    v_exists := true;
    if v_csl.coupon_code is null or trim(v_csl.coupon_code) = '' then
      v_coupon := public._gen_unique_coupon_code();
      update public.counselors
      set coupon_code = v_coupon,
          coupon_discount_pct = coalesce(nullif(coupon_discount_pct, 0), 65),
          customer_id = coalesce(customer_id, v_cust_id),
          auth_user_id = coalesce(auth_user_id, v_uid),
          updated_at = now()
      where code = v_csl.code
      returning * into v_csl;
    elsif v_csl.customer_id is null or v_csl.auth_user_id is null then
      update public.counselors
      set customer_id = coalesce(customer_id, v_cust_id),
          auth_user_id = coalesce(auth_user_id, v_uid),
          updated_at = now()
      where code = v_csl.code
      returning * into v_csl;
    end if;
  else
    if v_name = '' then
      select name into v_name from public.customers where phone = v_phone limit 1;
    end if;
    if v_name = '' or v_name is null then
      v_name := 'Counselor ' || right(v_phone, 4);
    end if;

    v_code := public._gen_unique_counselor_code();
    v_coupon := public._gen_unique_coupon_code();

    insert into public.counselors(
      code, name, phone, email, level, region,
      discount_rate, bonus_rate, coupon_code, coupon_discount_pct,
      customer_id, auth_user_id, active
    ) values (
      v_code, v_name, v_phone, v_email, 'Tập sự ⭐', v_region,
      0.65, 0.05, v_coupon, 65,
      v_cust_id, v_uid, true
    ) returning * into v_csl;
  end if;

  update public.customers
  set is_counselor = true,
      counselor_code = v_csl.code,
      coupon_code = v_csl.coupon_code,
      updated_at = now()
  where id = v_cust_id
     or phone = v_phone
     or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email);

  return jsonb_build_object(
    'ok', true,
    'alreadyExists', v_exists,
    'counselor', jsonb_build_object(
      'code', v_csl.code,
      'name', v_csl.name,
      'phone', v_csl.phone,
      'email', coalesce(v_csl.email, ''),
      'level', v_csl.level,
      'region', v_csl.region,
      'couponCode', v_csl.coupon_code,
      'couponDiscountPct', coalesce(v_csl.coupon_discount_pct, 65),
      'discountRate', coalesce(v_csl.discount_rate, 0.65),
      'bonusRate', coalesce(v_csl.bonus_rate, 0.05),
      'active', v_csl.active,
      'joinDate', to_char(v_csl.created_at at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')
    )
  );
end $$;

grant execute on function public.register_as_counselor(text, text, text, text, text) to anon, authenticated;

create or replace function public.admin_upsert_counselor(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_code    text := upper(regexp_replace(trim(coalesce(p->>'code', '')), '[^A-Za-z0-9]', '', 'g'));
  v_name    text := left(trim(coalesce(p->>'name', '')), 80);
  v_phone   text := public._norm_vn_phone(p->>'phone');
  v_email   text := lower(trim(coalesce(p->>'email', '')));
  v_region  text := left(coalesce(nullif(trim(p->>'region'), ''), 'Toàn quốc'), 60);
  v_level   text := left(coalesce(nullif(trim(p->>'level'), ''), 'Tập sự ⭐'), 40);
  v_coupon  text := upper(trim(coalesce(p->>'coupon_code', '')));
  v_pct     int  := greatest(1, least(90, coalesce(nullif(p->>'coupon_discount_pct', '')::int, 65)));
  v_active  boolean := coalesce((p->>'active')::boolean, true);
  v_regen   boolean := coalesce((p->>'regenerate_coupon')::boolean, false);
  v_cust_id text;
  v_row     public.counselors%rowtype;
begin
  if public.staff_role() not in ('admin', 'cskh') then
    raise exception 'Bạn không có quyền chỉnh sửa Counselor';
  end if;
  if v_name = '' then
    return jsonb_build_object('ok', false, 'error', 'Vui lòng nhập họ và tên Counselor.');
  end if;
  if v_phone !~ '^0[0-9]{9,10}$' then
    return jsonb_build_object('ok', false, 'error', 'Số điện thoại không hợp lệ.');
  end if;

  if v_code = '' then
    v_code := public._gen_unique_counselor_code();
  end if;
  if v_regen or v_coupon = '' then
    v_coupon := public._gen_unique_coupon_code();
  end if;

  if exists(select 1 from public.counselors where upper(coupon_code) = v_coupon and upper(code) <> v_code) then
    return jsonb_build_object('ok', false, 'error', 'Mã giảm giá "' || v_coupon || '" đã thuộc về một Counselor khác.');
  end if;
  if exists(select 1 from public.counselors where public._norm_vn_phone(phone) = v_phone and upper(code) <> v_code) then
    return jsonb_build_object('ok', false, 'error', 'Số điện thoại "' || v_phone || '" đã gắn với một mã Counselor khác.');
  end if;

  select id into v_cust_id from public.customers where phone = v_phone limit 1;

  insert into public.counselors(
    code, name, phone, email, level, region,
    discount_rate, bonus_rate, coupon_code, coupon_discount_pct,
    customer_id, active, granted_by_admin, updated_at
  ) values (
    v_code, v_name, v_phone, v_email, v_level, v_region,
    round((v_pct::numeric / 100.0), 2), 0.05, v_coupon, v_pct,
    v_cust_id, v_active, true, now()
  )
  on conflict (code) do update set
    name = excluded.name,
    phone = excluded.phone,
    email = excluded.email,
    level = excluded.level,
    region = excluded.region,
    discount_rate = excluded.discount_rate,
    coupon_code = excluded.coupon_code,
    coupon_discount_pct = excluded.coupon_discount_pct,
    customer_id = coalesce(public.counselors.customer_id, excluded.customer_id),
    active = excluded.active,
    granted_by_admin = true,
    updated_at = now()
  returning * into v_row;

  update public.customers
  set is_counselor = v_active,
      counselor_code = case when v_active then v_row.code else null end,
      coupon_code = case when v_active then v_row.coupon_code else null end,
      updated_at = now()
  where id = v_cust_id
     or phone = v_phone
     or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email);

  return jsonb_build_object(
    'ok', true,
    'counselor', jsonb_build_object(
      'code', v_row.code,
      'name', v_row.name,
      'phone', v_row.phone,
      'email', coalesce(v_row.email, ''),
      'level', v_row.level,
      'region', v_row.region,
      'coupon_code', v_row.coupon_code,
      'coupon_discount_pct', v_row.coupon_discount_pct,
      'active', v_row.active,
      'granted_by_admin', coalesce(v_row.granted_by_admin, true)
    )
  );
end $$;

grant execute on function public.admin_upsert_counselor(jsonb) to authenticated;
