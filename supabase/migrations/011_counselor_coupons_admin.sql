-- =====================================================================
-- 011_counselor_coupons_admin.sql
-- Hệ thống Mã giảm giá 40% riêng cho từng Counselor + Tự ghi nhận Counselor
-- + Liên kết 2 chiều giữa Phân hệ chính và Phân hệ Quản lý Counselor (Admin)
-- =====================================================================

-- 1. Mở rộng bảng counselors, customers, orders
alter table public.counselors
  add column if not exists coupon_code         text unique,
  add column if not exists coupon_discount_pct integer not null default 40,
  add column if not exists customer_id         text,
  add column if not exists auth_user_id        uuid references auth.users(id) on delete set null,
  add column if not exists updated_at          timestamptz not null default now();

alter table public.customers
  add column if not exists is_counselor   boolean not null default false,
  add column if not exists counselor_code text,
  add column if not exists coupon_code    text;

alter table public.orders
  add column if not exists coupon_code text;

-- Cấp mã giảm giá 40% riêng cho các Counselor chưa có coupon_code
update public.counselors
set coupon_code = 'BV40-' || upper(substr(md5(code || coalesce(phone, '') || 'bevibe40'), 1, 6)),
    coupon_discount_pct = coalesce(nullif(coupon_discount_pct, 0), 40)
where coupon_code is null or trim(coupon_code) = '';

-- Cho phép nhân viên admin / cskh toàn quyền quản lý bảng counselors
drop policy if exists staff_all_counselors on public.counselors;
create policy staff_all_counselors on public.counselors
  for all to authenticated
  using (public.staff_role() in ('admin', 'cskh'))
  with check (public.staff_role() in ('admin', 'cskh'));

-- Hàm nội bộ sinh mã giảm giá 40% riêng (BV40-XXXXXX, không trùng lặp)
create or replace function public._gen_unique_coupon_code()
returns text language plpgsql security definer set search_path = public as $$
declare
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_cand  text;
  v_i     int;
  v_j     int;
begin
  for v_i in 1..40 loop
    v_cand := 'BV40-';
    for v_j in 1..6 loop
      v_cand := v_cand || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
    end loop;
    if not exists(select 1 from public.counselors where upper(coupon_code) = v_cand) then
      return v_cand;
    end if;
  end loop;
  return 'BV40-' || upper(substr(md5(clock_timestamp()::text || random()::text), 1, 6));
end $$;

-- Hàm nội bộ sinh mã Counselor BVxxxxxx duy nhất
create or replace function public._gen_unique_counselor_code()
returns text language plpgsql security definer set search_path = public as $$
declare
  v_cand text;
  v_i    int;
begin
  for v_i in 1..40 loop
    v_cand := 'BV' || lpad((100000 + floor(random() * 900000)::int)::text, 6, '0');
    if not exists(select 1 from public.counselors where upper(code) = v_cand) then
      return v_cand;
    end if;
  end loop;
  return 'BV' || right(extract(epoch from clock_timestamp())::bigint::text, 6);
end $$;

-- 2. Khách hàng đăng ký trở thành Counselor -> nhận mã Counselor + mã giảm giá 40% riêng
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

  -- Nếu SĐT hoặc Email đã là Counselor -> trả về thông tin & mã giảm 40% hiện có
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
          coupon_discount_pct = coalesce(nullif(coupon_discount_pct, 0), 40),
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
      0.40, 0.05, v_coupon, 40,
      v_cust_id, v_uid, true
    ) returning * into v_csl;
  end if;

  -- Cập nhật đồng bộ vào bảng customers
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
      'couponDiscountPct', coalesce(v_csl.coupon_discount_pct, 40),
      'discountRate', coalesce(v_csl.discount_rate, 0.40),
      'bonusRate', coalesce(v_csl.bonus_rate, 0.05),
      'active', v_csl.active,
      'joinDate', to_char(v_csl.created_at at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')
    )
  );
end $$;

grant execute on function public.register_as_counselor(text, text, text, text, text) to anon, authenticated;

-- 3. Lấy hồ sơ Counselor & mã giảm 40% khi khách đăng nhập
create or replace function public.get_my_counselor_profile(
  p_phone text default '',
  p_email text default ''
) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_phone text := public._norm_vn_phone(p_phone);
  v_email text := lower(trim(coalesce(p_email, '')));
  v_uid   uuid := auth.uid();
  v_csl   public.counselors%rowtype;
begin
  select * into v_csl from public.counselors
  where (v_uid is not null and auth_user_id = v_uid)
     or (v_phone <> '' and public._norm_vn_phone(phone) = v_phone)
     or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email)
  order by active desc, created_at desc
  limit 1;

  if v_csl.code is null then
    return jsonb_build_object('ok', true, 'counselor', null);
  end if;

  return jsonb_build_object(
    'ok', true,
    'counselor', jsonb_build_object(
      'code', v_csl.code,
      'name', v_csl.name,
      'phone', v_csl.phone,
      'email', coalesce(v_csl.email, ''),
      'level', v_csl.level,
      'region', v_csl.region,
      'couponCode', v_csl.coupon_code,
      'couponDiscountPct', coalesce(v_csl.coupon_discount_pct, 40),
      'discountRate', coalesce(v_csl.discount_rate, 0.40),
      'bonusRate', coalesce(v_csl.bonus_rate, 0.05),
      'active', v_csl.active,
      'joinDate', to_char(v_csl.created_at at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')
    )
  );
end $$;

grant execute on function public.get_my_counselor_profile(text, text) to anon, authenticated;

-- 4. Kiểm tra mã giảm giá 40% Counselor ở màn hình Checkout
create or replace function public.validate_counselor_coupon(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_clean text := upper(trim(coalesce(p_code, '')));
  v_csl   public.counselors%rowtype;
begin
  if v_clean = '' then
    return jsonb_build_object('ok', false, 'error', 'Vui lòng nhập mã giảm giá.');
  end if;

  select * into v_csl from public.counselors
  where upper(trim(coalesce(coupon_code, ''))) = v_clean
  limit 1;

  if v_csl.code is null then
    return jsonb_build_object('ok', false, 'notFound', true, 'error', 'Mã giảm giá không hợp lệ hoặc đã hết hạn.');
  end if;

  if not v_csl.active then
    return jsonb_build_object('ok', false, 'error', 'Mã giảm giá Counselor này hiện đang tạm khóa.');
  end if;

  return jsonb_build_object(
    'ok', true,
    'coupon', jsonb_build_object(
      'code', v_csl.coupon_code,
      'discountPct', coalesce(v_csl.coupon_discount_pct, 40),
      'counselorCode', v_csl.code,
      'counselorName', v_csl.name,
      'counselorPhone', v_csl.phone,
      'counselorEmail', coalesce(v_csl.email, ''),
      'level', coalesce(v_csl.level, 'Tập sự ⭐'),
      'region', coalesce(v_csl.region, 'Toàn quốc')
    )
  );
end $$;

grant execute on function public.validate_counselor_coupon(text) to anon, authenticated;

-- 5. Nâng cấp place_order: tự động kiểm tra mã giảm giá 40% Counselor, tính lại tiền giảm và ghi nhận người mua là Counselor
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint; v_code text; v_inner boolean; v_fee int;
  v_sub int := 0; v_discount int := 0; v_total int := 0;
  v_risk boolean; v_phone text; v_email text;
  v_csl_code text; v_coupon text; v_csl public.counselors%rowtype;
  v_cust_type text; v_order_type text;
begin
  v_phone := public._norm_vn_phone(p->>'phone');
  v_email := lower(trim(coalesce(p->>'email', '')));
  if v_phone !~ '^0[0-9]{9,10}$' then raise exception 'Số điện thoại không hợp lệ'; end if;

  select id, code into v_id, v_code from orders where request_id = p->>'requestId';
  if v_id is not null then return jsonb_build_object('ok', true, 'code', v_code, 'duplicate', true); end if;

  if (select count(*) from orders where phone = v_phone and created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'Bạn đặt quá nhiều đơn, vui lòng thử lại sau ít phút';
  end if;

  select coalesce(risk,false) into v_risk from customer_flags where phone = v_phone;
  if coalesce(v_risk,false) and coalesce(p->>'pay','cod') = 'cod' then
    raise exception 'Đơn này cần thanh toán trước (chuyển khoản)';
  end if;

  select is_inner_city, shipping_fee into v_inner, v_fee from delivery_zones
   where province = p->>'province' and (ward is null or ward = p->>'ward')
   order by ward nulls last limit 1;
  if v_fee is null then
    v_inner := (p->>'province' in ('Hà Nội', 'TP. Hồ Chí Minh', 'Hồ Chí Minh'));
    v_fee := case when v_inner then 20000 else 25000 end;
  end if;

  select coalesce(sum(
    coalesce(prod.price, (i->>'price')::int) * (i->>'qty')::int
  ), 0) into v_sub
  from jsonb_array_elements(p->'items') i
  left join public.products prod on prod.id = i->>'id' and prod.active;

  if v_sub <= 0 then raise exception 'Giỏ hàng trống hoặc sản phẩm không hợp lệ'; end if;

  if v_sub >= 500000 then
    v_fee := 0;
  end if;

  v_coupon := upper(trim(coalesce(p->>'couponCode', '')));
  v_csl_code := nullif(trim(coalesce(p->>'counselorCode', '')), '');
  v_cust_type := coalesce(p->>'customerType', 'b2c');
  v_order_type := coalesce(p->>'type', 'Đơn mua hàng bán lẻ');

  -- Kiểm tra mã giảm giá Counselor từ server
  if v_coupon <> '' then
    select * into v_csl from public.counselors
    where upper(trim(coalesce(coupon_code, ''))) = v_coupon and active
    limit 1;
    if v_csl.code is not null then
      v_csl_code := v_csl.code;
      v_coupon := v_csl.coupon_code;
      v_cust_type := 'consultant';
      v_order_type := 'Đơn hàng Counselor (' || v_csl.code || ')';
      v_discount := round(v_sub * coalesce(v_csl.coupon_discount_pct, 40) / 100.0);
    end if;
  end if;

  if v_csl.code is null then
    v_discount := greatest(0, least(v_sub, coalesce(nullif(p->>'discount', '')::int, 0)));
    if v_csl_code is null then
      select code into v_csl_code from public.counselors where public._norm_vn_phone(phone) = v_phone and active limit 1;
    end if;
    if v_csl_code is not null and v_csl_code <> '' then
      v_cust_type := 'consultant';
    end if;
  end if;

  v_total := greatest(0, v_sub - v_discount + v_fee);

  v_code := 'BV' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD') || '-' ||
            lpad((select count(*) + 1 from orders where (created_at at time zone 'Asia/Ho_Chi_Minh')::date
                                      = (now() at time zone 'Asia/Ho_Chi_Minh')::date)::text, 4, '0');

  insert into orders(code, request_id, source, customer_type, counselor_code, coupon_code, order_type,
    customer_name, phone, email, province, ward, address_line, shipping_address, note,
    is_inner_city, subtotal, shipping_fee, discount, total_amount, pay_method, wants_rush,
    order_status, status, pay_status)
  values (v_code, p->>'requestId', 'website', v_cust_type, v_csl_code, nullif(v_coupon, ''), v_order_type,
    p->>'name', v_phone, v_email, p->>'province', p->>'ward', p->>'address',
    concat_ws(', ', p->>'address', p->>'ward', p->>'province'), p->>'note',
    v_inner, v_sub, v_fee, v_discount, v_total, coalesce(p->>'pay','cod'), coalesce((p->>'rush')::boolean,false),
    'cho_xac_nhan', 'Mới', 'Chưa thanh toán')
  returning id into v_id;

  insert into order_items(order_id, product_id, name, unit_price, qty)
  select v_id, i->>'id', coalesce(prod.name, i->>'name'), coalesce(prod.price, (i->>'price')::int), (i->>'qty')::int
  from jsonb_array_elements(p->'items') i
  left join public.products prod on prod.id = i->>'id' and prod.active;

  insert into order_events(order_id, to_status, actor_type, note)
  values (
    v_id,
    'cho_xac_nhan',
    'khach',
    case when v_csl.code is not null then 'Khách đặt đơn với mã Counselor ' || v_csl.coupon_code || ' (-' || coalesce(v_csl.coupon_discount_pct, 40) || '%)'
         else 'Khách đặt đơn trên website' end
  );

  insert into notifications(order_id, template_key, phone, payload) values (v_id,
    case when coalesce(p->>'pay','cod') = 'bank' then 'CHO_THANH_TOAN' else 'DA_NHAN_DON' end,
    v_phone, jsonb_build_object('code', v_code, 'name', p->>'name', 'total', v_total));

  -- Tự động ghi nhận người mua là Counselor nếu đơn có gắn mã giảm giá Counselor
  if v_csl.code is not null then
    update public.customers
    set is_counselor = true,
        counselor_code = coalesce(nullif(counselor_code, ''), v_csl.code),
        coupon_code = coalesce(nullif(coupon_code, ''), v_csl.coupon_code),
        updated_at = now()
    where phone = v_phone
       or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email);
  end if;

  return jsonb_build_object(
    'ok', true,
    'code', v_code,
    'total', v_total,
    'shippingFee', v_fee,
    'discount', v_discount,
    'counselorCode', v_csl_code,
    'couponCode', nullif(v_coupon, '')
  );
end $$;

grant execute on function public.place_order(jsonb) to anon, authenticated;

-- Cập nhật get_customer_orders để trả thêm counselor_code & coupon_code
create or replace function public.get_customer_orders(p_phone text default '', p_email text default '')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_phone text := '';
  v_email text := '';
  v_res jsonb;
begin
  if p_phone is not null and p_phone <> '' then
    v_phone := public._norm_vn_phone(p_phone);
  end if;
  if p_email is not null and p_email <> '' then
    v_email := lower(trim(p_email));
  end if;
  if (v_phone = '' or v_phone is null) and (v_email = '' or v_email is null) then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', o.id,
      'code', coalesce(o.code, 'DH-' || o.id::text),
      'status', coalesce(nullif(o.order_status, ''), 'cho_xac_nhan'),
      'total', coalesce(o.total_amount, 0),
      'shipping_fee', coalesce(o.shipping_fee, 0),
      'discount', coalesce(o.discount, 0),
      'subtotal', case when coalesce(o.subtotal, 0) > 0 then o.subtotal else coalesce(o.total_amount, 0) end,
      'pay_method', coalesce(nullif(o.pay_method, ''), case when lower(coalesce(o.note, '')) like '%chuyển khoản%' then 'bank' else 'cod' end),
      'pay_status', coalesce(nullif(o.pay_status, ''), 'Chưa thanh toán'),
      'counselor_code', o.counselor_code,
      'coupon_code', o.coupon_code,
      'created_at', o.created_at,
      'phone', o.phone,
      'email', o.email,
      'customer_name', o.customer_name,
      'shipping_address', o.shipping_address,
      'collaboration_need', o.collaboration_need,
      'note', o.note,
      'carrier', o.carrier_name,
      'tracking_code', o.tracking_code,
      'tracking_url', o.tracking_url,
      'shipper_name', s.full_name,
      'shipper_phone', s.phone,
      'expected_from', o.expected_from,
      'expected_to', o.expected_to,
      'items', (
        select coalesce(jsonb_agg(jsonb_build_object('id', product_id, 'name', name, 'qty', qty, 'price', unit_price)), '[]'::jsonb)
        from order_items where order_id = o.id
      ),
      'timeline', (
        select coalesce(jsonb_agg(jsonb_build_object('status', to_status, 'at', created_at, 'note', note) order by created_at), '[]'::jsonb)
        from order_events where order_id = o.id
      )
    ) order by o.created_at desc
  ), '[]'::jsonb)
  into v_res
  from orders o left join staff s on s.user_id = o.shipper_id
  where (
      o.code is not null
      or coalesce(o.total_amount, 0) > 0
      or lower(coalesce(o.order_type, '')) like '%đơn%'
    )
    and (
      (v_phone <> '' and public._norm_vn_phone(o.phone) = v_phone)
      or (v_email <> '' and lower(trim(coalesce(o.email, ''))) = v_email)
    );

  return coalesce(v_res, '[]'::jsonb);
end $$;

grant execute on function public.get_customer_orders(text, text) to anon, authenticated;

-- 6. RPC dành cho Admin: lấy danh sách Counselor kèm thông tin tài khoản customers & chỉnh sửa / tạo mới
create or replace function public.admin_list_counselors()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if public.staff_role() not in ('admin', 'cskh') then
    raise exception 'Bạn không có quyền truy cập';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'code', c.code,
        'name', c.name,
        'phone', c.phone,
        'email', coalesce(c.email, cu.email, ''),
        'level', coalesce(c.level, 'Tư vấn viên'),
        'region', coalesce(c.region, 'Toàn quốc'),
        'coupon_code', coalesce(c.coupon_code, ''),
        'coupon_discount_pct', coalesce(c.coupon_discount_pct, 40),
        'discount_rate', coalesce(c.discount_rate, 0.40),
        'bonus_rate', coalesce(c.bonus_rate, 0.05),
        'active', c.active,
        'created_at', c.created_at,
        'updated_at', c.updated_at,
        'customer_id', coalesce(c.customer_id, cu.id),
        'customer_name', cu.name,
        'customer_active', cu.active,
        'has_account', (cu.id is not null or c.auth_user_id is not null)
      ) order by c.created_at desc
    )
    from public.counselors c
    left join lateral (
      select id, name, email, active
      from public.customers cu
      where (c.customer_id is not null and cu.id = c.customer_id)
         or public._norm_vn_phone(cu.phone) = public._norm_vn_phone(c.phone)
         or (coalesce(c.email, '') <> '' and lower(trim(cu.email)) = lower(trim(c.email)))
      order by cu.updated_at desc
      limit 1
    ) cu on true
  ), '[]'::jsonb);
end $$;

grant execute on function public.admin_list_counselors() to authenticated;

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
  v_pct     int  := greatest(1, least(90, coalesce(nullif(p->>'coupon_discount_pct', '')::int, 40)));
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
    customer_id, active, updated_at
  ) values (
    v_code, v_name, v_phone, v_email, v_level, v_region,
    round((v_pct::numeric / 100.0), 2), 0.05, v_coupon, v_pct,
    v_cust_id, v_active, now()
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
    updated_at = now()
  returning * into v_row;

  update public.customers
  set is_counselor = v_active,
      counselor_code = v_row.code,
      coupon_code = v_row.coupon_code,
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
      'active', v_row.active
    )
  );
end $$;

grant execute on function public.admin_upsert_counselor(jsonb) to authenticated;

-- 7. Bật Realtime cho bảng counselors
do $$
begin
  begin
    alter publication supabase_realtime add table public.counselors;
  exception when duplicate_object then null;
  end;
end $$;
