-- =====================================================================
-- 010_fix_orders_sync.sql
-- 1. Cấp mã BVYYMMDD-xxxx cho các đơn hàng thật chưa có `code` trong `public.orders`
-- 2. Chuẩn hóa get_customer_orders: khớp SĐT chuẩn hóa, trả thêm id/note/discount
-- 3. Nâng cấp place_order: hỗ trợ `discount` & chống spam hợp lý
-- =====================================================================

-- 1. Backfill `code` và `subtotal` cho đơn thật đã đặt nhưng trước đây insert trực tiếp với code = null
update public.orders
set
  code = 'BV' || to_char(created_at at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD') || '-' || lpad(id::text, 4, '0'),
  subtotal = case when coalesce(subtotal, 0) > 0 then subtotal else coalesce(total_amount, 0) end,
  order_status = coalesce(nullif(order_status, ''), 'cho_xac_nhan'),
  status = coalesce(nullif(status, ''), 'Mới'),
  pay_method = coalesce(nullif(pay_method, ''), case when lower(coalesce(note, '')) like '%chuyển khoản%' then 'bank' else 'cod' end),
  pay_status = coalesce(nullif(pay_status, ''), 'Chưa thanh toán')
where code is null
  and (
    coalesce(total_amount, 0) > 0
    or lower(coalesce(order_type, '')) like '%đơn%'
  );

-- 2. Cập nhật get_customer_orders: lọc đúng đơn thật, chuẩn hóa SĐT cả 2 phía
create or replace function public.get_customer_orders(p_phone text default '', p_email text default '')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_phone text := '';
  v_email text := '';
  v_res jsonb;
begin
  if p_phone is not null and p_phone <> '' then
    v_phone := regexp_replace(p_phone, '[^0-9]', '', 'g');
    if v_phone ~ '^84' then v_phone := '0' || substr(v_phone, 3); end if;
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
      (v_phone <> '' and regexp_replace(regexp_replace(coalesce(o.phone, ''), '[^0-9]', '', 'g'), '^84', '0') = v_phone)
      or (v_email <> '' and lower(trim(coalesce(o.email, ''))) = v_email)
    );

  return coalesce(v_res, '[]'::jsonb);
end;
$$;

grant execute on function public.get_customer_orders(text, text) to anon, authenticated;

-- 3. Nâng cấp place_order hỗ trợ `discount` và chuẩn hóa tính tổng
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint; v_code text; v_inner boolean; v_fee int;
  v_sub int := 0; v_discount int := 0; v_total int := 0;
  v_risk boolean; v_phone text; v_csl_code text;
begin
  v_phone := regexp_replace(coalesce(p->>'phone',''), '[^0-9]', '', 'g');
  if v_phone ~ '^84' then v_phone := '0' || substr(v_phone, 3); end if;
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

  -- Miễn phí ship với đơn từ 500.000đ trở lên (đồng bộ hiển thị trên giao diện Checkout)
  if v_sub >= 500000 then
    v_fee := 0;
  end if;

  v_discount := greatest(0, least(v_sub, coalesce(nullif(p->>'discount', '')::int, 0)));
  v_total := greatest(0, v_sub - v_discount + v_fee);

  v_csl_code := p->>'counselorCode';
  if v_csl_code is null or v_csl_code = '' then
    select code into v_csl_code from public.counselors where phone = v_phone and active limit 1;
  end if;

  v_code := 'BV' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD') || '-' ||
            lpad((select count(*) + 1 from orders where (created_at at time zone 'Asia/Ho_Chi_Minh')::date
                                      = (now() at time zone 'Asia/Ho_Chi_Minh')::date)::text, 4, '0');

  insert into orders(code, request_id, source, customer_type, counselor_code, order_type,
    customer_name, phone, email, province, ward, address_line, shipping_address, note,
    is_inner_city, subtotal, shipping_fee, discount, total_amount, pay_method, wants_rush,
    order_status, status, pay_status)
  values (v_code, p->>'requestId', 'website',
    case when v_csl_code is not null and v_csl_code <> '' then 'consultant' else coalesce(p->>'customerType','b2c') end,
    v_csl_code,
    coalesce(p->>'type','Đơn mua hàng bán lẻ'),
    p->>'name', v_phone, p->>'email', p->>'province', p->>'ward', p->>'address',
    concat_ws(', ', p->>'address', p->>'ward', p->>'province'), p->>'note',
    v_inner, v_sub, v_fee, v_discount, v_total, coalesce(p->>'pay','cod'), coalesce((p->>'rush')::boolean,false),
    'cho_xac_nhan', 'Mới', 'Chưa thanh toán')
  returning id into v_id;

  insert into order_items(order_id, product_id, name, unit_price, qty)
  select v_id, i->>'id', coalesce(prod.name, i->>'name'), coalesce(prod.price, (i->>'price')::int), (i->>'qty')::int
  from jsonb_array_elements(p->'items') i
  left join public.products prod on prod.id = i->>'id' and prod.active;

  insert into order_events(order_id, to_status, actor_type, note) values (v_id, 'cho_xac_nhan', 'khach', 'Khách đặt đơn trên website');

  insert into notifications(order_id, template_key, phone, payload) values (v_id,
    case when coalesce(p->>'pay','cod') = 'bank' then 'CHO_THANH_TOAN' else 'DA_NHAN_DON' end,
    v_phone, jsonb_build_object('code', v_code, 'name', p->>'name', 'total', v_total));

  return jsonb_build_object('ok', true, 'code', v_code, 'total', v_total, 'shippingFee', v_fee);
end $$;

grant execute on function public.place_order(jsonb) to anon, authenticated;
