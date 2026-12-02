-- =====================================================================
-- 002_get_customer_orders.sql
-- Tự động lấy danh sách tất cả đơn hàng cho Khách hàng khi đăng nhập
-- Bao gồm đầy đủ trạng thái, tiến trình 5 giai đoạn, sản phẩm, vận chuyển
-- =====================================================================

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
      'code', o.code,
      'status', o.order_status,
      'total', o.total_amount,
      'shipping_fee', o.shipping_fee,
      'subtotal', o.subtotal,
      'pay_method', o.pay_method,
      'pay_status', o.pay_status,
      'created_at', o.created_at,
      'phone', o.phone,
      'email', o.email,
      'customer_name', o.customer_name,
      'shipping_address', o.shipping_address,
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
  where (v_phone <> '' and o.phone = v_phone)
     or (v_email <> '' and lower(trim(coalesce(o.email, ''))) = v_email);

  return coalesce(v_res, '[]'::jsonb);
end;
$$;

grant execute on function public.get_customer_orders(text, text) to anon, authenticated;
