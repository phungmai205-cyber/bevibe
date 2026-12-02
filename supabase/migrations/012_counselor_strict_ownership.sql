-- =====================================================================
-- 012_counselor_strict_ownership.sql
-- Siết chặt phân quyền Counselor & Mã giảm giá 40%:
-- 1. Chỉ Admin tạo / cấp quyền trong bảng public.counselors (cột granted_by_admin = true).
--    Mọi tài khoản tự đăng ký / dữ liệu mẫu cũ trước đây bị thu hồi quyền Counselor
--    (trở về khách lẻ bình thường) cho đến khi Admin nhập SĐT và lưu cấp quyền trong Admin.
-- 2. Khách đăng nhập đúng tài khoản (SĐT/Email/auth_user_id) khớp với bảng counselors
--    (active = true & granted_by_admin = true) mới hiện giao diện Counselor và mã riêng.
-- 3. Khi nhập mã giảm giá ở Checkout, CHỈ đúng chủ tài khoản Counselor sở hữu mã đó mới áp dụng được.
-- 4. Khi đặt đơn bằng mã của mình, hệ thống tự ghi nhận đơn, sản phẩm và doanh thu về Admin.
-- =====================================================================

-- 0. Thêm cột granted_by_admin và vô hiệu hóa toàn bộ bản ghi Counselor chưa do Admin cấp quyền
alter table public.counselors
  add column if not exists granted_by_admin boolean not null default false;

update public.counselors
set active = false,
    granted_by_admin = false,
    updated_at = now()
where coalesce(granted_by_admin, false) = false;

update public.customers c
set is_counselor = false,
    counselor_code = null,
    coupon_code = null,
    updated_at = now()
where coalesce(c.is_counselor, false) = true
  and not exists (
    select 1 from public.counselors cs
    where cs.active = true
      and coalesce(cs.granted_by_admin, false) = true
      and (
        (c.auth_user_id is not null and cs.auth_user_id = c.auth_user_id)
        or (coalesce(c.phone, '') <> '' and public._norm_vn_phone(cs.phone) = public._norm_vn_phone(c.phone))
        or (coalesce(c.email, '') <> '' and lower(trim(coalesce(cs.email, ''))) = lower(trim(c.email)))
      )
  );

-- 1. Khóa hàm tự đăng ký Counselor từ ngoài website (chỉ trả về nếu Admin đã cấp quyền)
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
  v_uid     uuid := auth.uid();
  v_cust_id text := nullif(trim(coalesce(p_customer_id, '')), '');
  v_csl     public.counselors%rowtype;
begin
  if v_phone !~ '^0[0-9]{9,10}$' and v_email = '' then
    return jsonb_build_object('ok', false, 'error', 'Vui lòng cung cấp số điện thoại hoặc email hợp lệ.');
  end if;

  select * into v_csl from public.counselors
  where (v_uid is not null and auth_user_id = v_uid)
     or (v_phone <> '' and public._norm_vn_phone(phone) = v_phone)
     or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email)
  order by coalesce(granted_by_admin, false) desc, active desc, created_at desc
  limit 1;

  if v_csl.code is null or not coalesce(v_csl.granted_by_admin, false) then
    return jsonb_build_object(
      'ok', false,
      'notAuthorized', true,
      'error', 'Tài khoản của bạn chưa được Admin cấp quyền Counselor. Vui lòng liên hệ beVIBE để được cấp quyền.'
    );
  end if;

  if not v_csl.active then
    return jsonb_build_object(
      'ok', false,
      'error', 'Tài khoản Counselor này đang tạm khóa. Vui lòng liên hệ Admin beVIBE.'
    );
  end if;

  if v_csl.customer_id is null or v_csl.auth_user_id is null then
    update public.counselors
    set customer_id = coalesce(customer_id, v_cust_id),
        auth_user_id = coalesce(auth_user_id, v_uid),
        updated_at = now()
    where code = v_csl.code
    returning * into v_csl;
  end if;

  update public.customers
  set is_counselor = true,
      counselor_code = v_csl.code,
      coupon_code = v_csl.coupon_code,
      updated_at = now()
  where (v_uid is not null and auth_user_id = v_uid)
     or (v_phone <> '' and phone = v_phone)
     or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email);

  return jsonb_build_object(
    'ok', true,
    'alreadyExists', true,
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
      'grantedByAdmin', coalesce(v_csl.granted_by_admin, false),
      'joinDate', to_char(v_csl.created_at at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')
    )
  );
end $$;

grant execute on function public.register_as_counselor(text, text, text, text, text) to anon, authenticated;

-- 2. Đồng bộ hồ sơ Counselor khi đăng nhập: chỉ trả về nếu Admin đã cấp quyền (granted_by_admin = true & active = true)
create or replace function public.get_my_counselor_profile(
  p_phone text default '',
  p_email text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_phone text := public._norm_vn_phone(p_phone);
  v_email text := lower(trim(coalesce(p_email, '')));
  v_uid   uuid := auth.uid();
  v_csl   public.counselors%rowtype;
begin
  if v_uid is not null then
    select
      coalesce(nullif(v_phone, ''), public._norm_vn_phone(phone)),
      coalesce(nullif(v_email, ''), lower(trim(coalesce(email, ''))))
    into v_phone, v_email
    from public.customers
    where auth_user_id = v_uid
    limit 1;
  end if;

  if v_uid is null and v_phone = '' and v_email = '' then
    return jsonb_build_object('ok', true, 'counselor', null);
  end if;

  select * into v_csl from public.counselors
  where active = true
    and coalesce(granted_by_admin, false) = true
    and (
      (v_uid is not null and auth_user_id = v_uid)
      or (v_phone <> '' and public._norm_vn_phone(phone) = v_phone)
      or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email)
    )
  order by created_at desc
  limit 1;

  if v_csl.code is null then
    update public.customers
    set is_counselor = false,
        counselor_code = null,
        coupon_code = null,
        updated_at = now()
    where (v_uid is not null and auth_user_id = v_uid)
       or (v_phone <> '' and phone = v_phone)
       or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email);

    return jsonb_build_object('ok', true, 'counselor', null);
  end if;

  -- Liên kết tự động auth_user_id và đồng bộ customers nếu lần đầu Counselor đăng nhập
  if v_uid is not null and v_csl.auth_user_id is null then
    update public.counselors
    set auth_user_id = v_uid,
        updated_at = now()
    where code = v_csl.code;
  end if;

  update public.customers
  set is_counselor = true,
      counselor_code = v_csl.code,
      coupon_code = v_csl.coupon_code,
      updated_at = now()
  where (v_uid is not null and auth_user_id = v_uid)
     or (v_phone <> '' and phone = v_phone)
     or (v_email <> '' and lower(trim(coalesce(email, ''))) = v_email);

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
      'grantedByAdmin', coalesce(v_csl.granted_by_admin, false),
      'joinDate', to_char(v_csl.created_at at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')
    )
  );
end $$;

grant execute on function public.get_my_counselor_profile(text, text) to anon, authenticated;

-- 3. Kiểm tra mã giảm giá 40% ở Checkout: CHỈ chấp nhận khi đúng tài khoản Counselor đã được Admin cấp quyền
create or replace function public.validate_counselor_coupon(
  p_code text,
  p_phone text default '',
  p_email text default ''
) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_clean       text := upper(trim(coalesce(p_code, '')));
  v_uid         uuid := auth.uid();
  v_buyer_phone text := public._norm_vn_phone(p_phone);
  v_buyer_email text := lower(trim(coalesce(p_email, '')));
  v_csl         public.counselors%rowtype;
  v_owner_phone text;
  v_owner_email text;
  v_matches     boolean := false;
begin
  if v_clean = '' then
    return jsonb_build_object('ok', false, 'error', 'Vui lòng nhập mã giảm giá.');
  end if;

  if v_uid is not null then
    select
      coalesce(nullif(v_buyer_phone, ''), public._norm_vn_phone(phone)),
      coalesce(nullif(v_buyer_email, ''), lower(trim(coalesce(email, ''))))
    into v_buyer_phone, v_buyer_email
    from public.customers
    where auth_user_id = v_uid
    limit 1;
  end if;

  select * into v_csl from public.counselors
  where upper(trim(coalesce(coupon_code, ''))) = v_clean
  limit 1;

  if v_csl.code is null then
    return jsonb_build_object('ok', false, 'notFound', true, 'error', 'Mã giảm giá không hợp lệ hoặc đã hết hạn.');
  end if;

  if not v_csl.active or not coalesce(v_csl.granted_by_admin, false) then
    return jsonb_build_object('ok', false, 'error', 'Mã giảm giá Counselor này hiện đang tạm khóa hoặc chưa được Admin cấp quyền.');
  end if;

  if v_uid is null and v_buyer_phone = '' and v_buyer_email = '' then
    return jsonb_build_object(
      'ok', false,
      'requireLogin', true,
      'error', 'Vui lòng đăng nhập đúng tài khoản Counselor đã được Admin cấp mã này để áp dụng.'
    );
  end if;

  v_owner_phone := public._norm_vn_phone(v_csl.phone);
  v_owner_email := lower(trim(coalesce(v_csl.email, '')));
  v_matches := (v_uid is not null and v_csl.auth_user_id = v_uid)
    or (v_buyer_phone <> '' and v_owner_phone <> '' and v_buyer_phone = v_owner_phone)
    or (v_buyer_email <> '' and v_owner_email <> '' and v_buyer_email = v_owner_email);

  if not v_matches then
    return jsonb_build_object(
      'ok', false,
      'unauthorizedOwner', true,
      'error', 'Mã giảm giá này không thuộc về tài khoản của bạn. Mỗi Counselor chỉ sử dụng mã riêng do Admin cấp.'
    );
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

grant execute on function public.validate_counselor_coupon(text, text, text) to anon, authenticated;

-- 4. Nâng cấp place_order: khóa chặt mã Counselor theo đúng chủ tài khoản, không nâng cấp nhầm khách thường
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint; v_code text; v_inner boolean; v_fee int;
  v_sub int := 0; v_discount int := 0; v_total int := 0;
  v_risk boolean; v_phone text; v_email text;
  v_acct_phone text; v_acct_email text; v_uid uuid := auth.uid();
  v_csl_code text; v_coupon text; v_csl public.counselors%rowtype;
  v_owner_phone text; v_owner_email text; v_is_owner boolean := false;
  v_cust_type text; v_order_type text;
begin
  v_phone := public._norm_vn_phone(p->>'phone');
  v_email := lower(trim(coalesce(p->>'email', '')));
  v_acct_phone := coalesce(nullif(public._norm_vn_phone(p->>'accountPhone'), ''), v_phone);
  v_acct_email := coalesce(nullif(lower(trim(coalesce(p->>'accountEmail', ''))), ''), v_email);

  if v_uid is not null then
    select
      coalesce(nullif(public._norm_vn_phone(phone), ''), v_acct_phone),
      coalesce(nullif(lower(trim(coalesce(email, ''))), ''), v_acct_email)
    into v_acct_phone, v_acct_email
    from public.customers
    where auth_user_id = v_uid
    limit 1;
  end if;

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
  v_csl_code := null;
  v_cust_type := coalesce(p->>'customerType', 'b2c');
  if v_cust_type = 'consultant' then
    v_cust_type := 'b2c';
  end if;
  v_order_type := coalesce(p->>'type', 'Đơn mua hàng bán lẻ');

  -- Nếu khách nhập mã giảm giá Counselor -> bắt buộc khớp đúng tài khoản chủ mã
  if v_coupon <> '' then
    select * into v_csl from public.counselors
    where upper(trim(coalesce(coupon_code, ''))) = v_coupon
    limit 1;

    if v_csl.code is not null then
      if not v_csl.active or not coalesce(v_csl.granted_by_admin, false) then
        raise exception 'Mã giảm giá Counselor này hiện đang tạm khóa hoặc chưa được Admin cấp quyền.';
      end if;

      v_owner_phone := public._norm_vn_phone(v_csl.phone);
      v_owner_email := lower(trim(coalesce(v_csl.email, '')));
      v_is_owner := (v_uid is not null and v_csl.auth_user_id = v_uid)
        or (v_acct_phone <> '' and v_owner_phone <> '' and v_acct_phone = v_owner_phone)
        or (v_acct_email <> '' and v_owner_email <> '' and v_acct_email = v_owner_email);

      if not v_is_owner then
        raise exception 'Mã giảm giá Counselor này không thuộc về tài khoản của bạn.';
      end if;

      v_csl_code := v_csl.code;
      v_coupon := v_csl.coupon_code;
      v_cust_type := 'consultant';
      v_order_type := 'Đơn hàng Counselor (' || v_csl.code || ')';
      v_discount := round(v_sub * coalesce(v_csl.coupon_discount_pct, 40) / 100.0);
    end if;
  end if;

  -- Nếu không dùng mã Coupon Counselor, chỉ nhận diện Counselor nếu chính tài khoản đó có trong public.counselors
  if v_csl.code is null then
    v_discount := greatest(0, least(v_sub, coalesce(nullif(p->>'discount', '')::int, 0)));
    select code into v_csl_code from public.counselors
    where active = true
      and coalesce(granted_by_admin, false) = true
      and (
        (v_uid is not null and auth_user_id = v_uid)
        or (v_acct_phone <> '' and public._norm_vn_phone(phone) = v_acct_phone)
        or (v_acct_email <> '' and lower(trim(coalesce(email, ''))) = v_acct_email)
      )
    limit 1;
    if v_csl_code is not null and v_csl_code <> '' then
      v_cust_type := 'consultant';
    end if;
    v_coupon := '';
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
    case when v_csl.code is not null then 'Counselor ' || v_csl.code || ' đặt đơn với mã ' || v_csl.coupon_code || ' (-' || coalesce(v_csl.coupon_discount_pct, 40) || '%)'
         else 'Khách đặt đơn trên website' end
  );

  insert into notifications(order_id, template_key, phone, payload) values (v_id,
    case when coalesce(p->>'pay','cod') = 'bank' then 'CHO_THANH_TOAN' else 'DA_NHAN_DON' end,
    v_phone, jsonb_build_object('code', v_code, 'name', p->>'name', 'total', v_total));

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

-- 5. Cập nhật admin_list_counselors & admin_upsert_counselor: đánh dấu granted_by_admin = true khi Admin cấp quyền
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
        'granted_by_admin', coalesce(c.granted_by_admin, false),
        'created_at', c.created_at,
        'updated_at', c.updated_at,
        'customer_id', coalesce(c.customer_id, cu.id),
        'customer_name', cu.name,
        'customer_active', cu.active,
        'has_account', (cu.id is not null or c.auth_user_id is not null)
      ) order by coalesce(c.granted_by_admin, false) desc, c.created_at desc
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
