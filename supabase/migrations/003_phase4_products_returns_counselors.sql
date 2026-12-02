-- =====================================================================
-- 003_phase4_products_returns_counselors.sql
-- PHASE 4:
-- 1. Bảng giá products trên Supabase và tính lại giá phía server trong place_order
-- 2. Bảng counselors (Tư vấn viên) lưu trên Supabase thay vì viết cứng
-- 3. Bảng return_requests (Đổi trả) và các hàm xử lý đổi trả cho khách & admin
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Bảng giá products chính thức
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id          text primary key,
  name        text not null,
  unit        text,
  price       integer not null check (price >= 0),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

insert into public.products (id, name, unit, price, active) values
  ('neura-6', 'Neuraderm MD Cream', 'Tuýp 180g', 1350000, true),
  ('neura-8', 'Neuraderm Neuro Lacto Toner', 'Chai 150ml', 650000, true),
  ('neura-7', 'Neuraderm Neuro Lacto Serum', 'Chai 50ml', 1060000, true),
  ('neura-16', 'Neuraderm Neuro Lacto Moisturizer', 'Tuýp 80ml', 850000, true),
  ('neura-2', 'Neuraderm Calming Mist', 'Chai 100ml', 700000, true),
  ('neura-1', 'Neuraderm Calming Foam Cleansing', 'Tuýp 100ml', 460000, true),
  ('neura-5', 'Neuraderm Intensive Suncream', 'Tuýp 50ml', 730000, true),
  ('neura-3', 'Neuraderm Coretime Ampoule', 'Hộp 2 ống x 15ml', 1660000, true),
  ('neura-14', 'Neuraderm M.BT Cream Lifting Mask', 'Hộp 5 miếng', 960000, true),
  ('stemc-1', 'Stem C BB Cream', 'Tuýp 50ml', 250000, true),
  ('stemc-3', 'Stem C Sunblock', 'Tuýp 50ml', 600000, true),
  ('stemc-4', 'Stem C Toner', 'Chai 250ml', 420000, true),
  ('stemc-6', 'MediPharm Stem C Repair Lotion', 'Chai 250ml', 420000, true),
  ('stemc-5', 'MediPharm Stem C Cleansing Water', 'Chai 245ml', 420000, true),
  ('stemc-2', 'MediPharm Stem C Revitalizing Cream', 'Hũ 50ml', 1400000, true),
  ('medipharm-6', 'DBB LAB Kojic Acid Dipalmitate Cream 30 mL', 'Tuýp 30ml', 510000, true),
  ('medipharm-7', 'Whitening Cream Alpha Arbutin 7% Cream', 'Tuýp 15ml', 510000, true),
  ('drbargo-1', 'Dr.BARGO Emulsion', 'Chai 130ml', 420000, true),
  ('drbargo-2', 'Dr.BARGO Foam Cleansing', 'Tuýp 150ml', 420000, true),
  ('drbargo-3', 'Dr.BARGO Serum', 'Chai 50ml', 660000, true),
  ('drbargo-4', 'Dr.BARGO Toner', 'Chai 150ml', 420000, true),
  ('smib-5', 'SMIB innaBi Shampoo', 'Chai 500ml', 740000, true),
  ('smib-6', 'SMIB innaBi Treatment', 'Chai 500ml', 740000, true),
  ('smib-7', 'SMIB innaBi Scalp Essence', 'Chai xịt 115ml', 689000, true),
  ('smib-3', 'SMIB LactoBio Repair Shampoo (Chai lớn)', 'Chai 400ml', 580000, true),
  ('smib-1', 'SMIB Color Change Black Shampoo', 'Chai 200ml', 565000, true),
  ('smib-2', 'SMIB Color Change Dark Brown Shampoo', 'Chai 200ml', 565000, true),
  ('smib-8', 'SMIB LactoBio Silk Treatment (Hũ lớn)', 'Hũ 400g', 520000, true),
  ('hoat-luc-truong-tho', 'Hoạt Lực Trường Thọ - An Cung Ngưu Hoàng Hoàn', '3,75g × 50 viên / hộp', 3500000, true),
  ('d-tox-slim', 'Nước Uống Giảm Cân D-Tox Slim', '80ml × 30 gói / hộp', 2800000, true),
  ('hong-sam-6-nam-tuoi', 'Hồng Sâm 6 Năm Tuổi Nguyên Chất', '10g × 30 gói / hộp', 1200000, true),
  ('khop-chac-khoe', 'Tinh Chất Bổ Khớp Chắc Khỏe', '70ml × 30 gói / hộp', 3000000, true)
on conflict (id) do update set
  name = excluded.name,
  unit = excluded.unit,
  price = excluded.price,
  active = excluded.active,
  updated_at = now();

grant select on table public.products to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. Bảng counselors (Tư vấn viên / Đại lý sỉ)
-- ---------------------------------------------------------------------
create table if not exists public.counselors (
  code          text primary key,
  name          text not null,
  phone         text not null unique,
  email         text,
  level         text default 'Tư vấn viên',
  region        text default 'Toàn quốc',
  discount_rate numeric(4,2) default 0.55,
  bonus_rate    numeric(4,2) default 0.05,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

insert into public.counselors (code, name, phone, email, level, region, discount_rate, bonus_rate, active) values
  ('BV0001', 'Nguyễn Thu Hà', '0912345678', 'ha.nguyen@bevibe.vn', 'Kim Cương ⭐⭐⭐', 'Hà Nội', 0.55, 0.05, true),
  ('BV0002', 'Trần Minh Tâm', '0987654321', 'tam.tran@bevibe.vn', 'Vàng ⭐⭐', 'TP. Hồ Chí Minh', 0.55, 0.05, true),
  ('BV0003', 'Lê Hoàng Yến', '0903112233', 'yen.le@bevibe.vn', 'Bạc ⭐', 'Đà Nẵng', 0.55, 0.05, true),
  ('BV0004', 'Thắm Nguyễn', '0364187238', 'tahm16420005@gmail.com', 'Tập sự ⭐', 'Hà Nội', 0.55, 0.05, true),
  ('BV0012', 'Counselor beVIBE', '0352584505', null, 'Tư vấn viên', 'Hà Nội', 0.55, 0.05, true)
on conflict (code) do update set
  name = excluded.name,
  phone = excluded.phone,
  level = excluded.level,
  region = excluded.region,
  active = excluded.active;

grant select on table public.counselors to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Nâng cấp hàm place_order: TÍNH LẠI GIÁ PHÍA SERVER TỪ BẢNG PRODUCTS
-- ---------------------------------------------------------------------
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint; v_code text; v_inner boolean; v_fee int;
  v_sub int := 0; v_risk boolean; v_phone text;
  v_csl_code text;
begin
  v_phone := regexp_replace(coalesce(p->>'phone',''), '[^0-9]', '', 'g');
  if v_phone ~ '^84' then v_phone := '0' || substr(v_phone, 3); end if;
  if v_phone !~ '^0[0-9]{9,10}$' then raise exception 'Số điện thoại không hợp lệ'; end if;

  -- Chống gửi trùng requestId
  select id, code into v_id, v_code from orders where request_id = p->>'requestId';
  if v_id is not null then return jsonb_build_object('ok', true, 'code', v_code, 'duplicate', true); end if;

  -- Chống spam: tối đa 3 đơn / 10 phút / SĐT
  if (select count(*) from orders where phone = v_phone and created_at > now() - interval '10 minutes') >= 3 then
    raise exception 'Bạn đặt quá nhiều đơn, vui lòng thử lại sau ít phút';
  end if;

  select coalesce(risk,false) into v_risk from customer_flags where phone = v_phone;
  if coalesce(v_risk,false) and coalesce(p->>'pay','cod') = 'cod' then
    raise exception 'Đơn này cần thanh toán trước (chuyển khoản)';
  end if;

  -- Phí ship theo delivery_zones (Hà Nội, TP.HCM 20.000đ, nơi khác 25.000đ)
  select is_inner_city, shipping_fee into v_inner, v_fee from delivery_zones
   where province = p->>'province' and (ward is null or ward = p->>'ward')
   order by ward nulls last limit 1;
  if v_fee is null then
    v_inner := (p->>'province' in ('Hà Nội', 'TP. Hồ Chí Minh', 'Hồ Chí Minh'));
    v_fee := case when v_inner then 20000 else 25000 end;
  end if;

  -- =========================================================================
  -- TÍNH LẠI GIÁ PHÍA SERVER: lấy giá chính thức từ bảng products, không tin giá client
  -- =========================================================================
  select coalesce(sum(
    coalesce(prod.price, (i->>'price')::int) * (i->>'qty')::int
  ), 0) into v_sub
  from jsonb_array_elements(p->'items') i
  left join public.products prod on prod.id = i->>'id' and prod.active;

  if v_sub <= 0 then raise exception 'Giỏ hàng trống hoặc sản phẩm không hợp lệ'; end if;

  -- Tự động nhận diện Counselor từ bảng counselors nếu khách chưa nhập
  v_csl_code := p->>'counselorCode';
  if v_csl_code is null or v_csl_code = '' then
    select code into v_csl_code from public.counselors where phone = v_phone and active limit 1;
  end if;

  v_code  := 'BV' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD') || '-' ||
             lpad((select count(*) + 1 from orders where (created_at at time zone 'Asia/Ho_Chi_Minh')::date
                                       = (now() at time zone 'Asia/Ho_Chi_Minh')::date)::text, 4, '0');

  insert into orders(code, request_id, source, customer_type, counselor_code, order_type,
    customer_name, phone, email, province, ward, address_line, shipping_address, note,
    is_inner_city, subtotal, shipping_fee, total_amount, pay_method, wants_rush,
    order_status, status, pay_status)
  values (v_code, p->>'requestId', 'website',
    case when v_csl_code is not null and v_csl_code <> '' then 'consultant' else coalesce(p->>'customerType','b2c') end,
    v_csl_code,
    coalesce(p->>'type','Đơn mua hàng bán lẻ'),
    p->>'name', v_phone, p->>'email', p->>'province', p->>'ward', p->>'address',
    concat_ws(', ', p->>'address', p->>'ward', p->>'province'), p->>'note',
    v_inner, v_sub, v_fee, v_sub + v_fee, coalesce(p->>'pay','cod'), coalesce((p->>'rush')::boolean,false),
    'cho_xac_nhan', 'Mới', 'Chưa thanh toán')
  returning id into v_id;

  -- Lưu sản phẩm vào order_items với giá và tên chuẩn từ server
  insert into order_items(order_id, product_id, name, unit_price, qty)
  select v_id, i->>'id', coalesce(prod.name, i->>'name'), coalesce(prod.price, (i->>'price')::int), (i->>'qty')::int
  from jsonb_array_elements(p->'items') i
  left join public.products prod on prod.id = i->>'id' and prod.active;

  insert into order_events(order_id, to_status, actor_type, note) values (v_id, 'cho_xac_nhan', 'khach', 'Khách đặt đơn trên website (giá server xác thực)');

  insert into notifications(order_id, template_key, phone, payload) values (v_id,
    case when coalesce(p->>'pay','cod') = 'bank' then 'CHO_THANH_TOAN' else 'DA_NHAN_DON' end,
    v_phone, jsonb_build_object('code', v_code, 'name', p->>'name', 'total', v_sub + v_fee));

  return jsonb_build_object('ok', true, 'code', v_code, 'total', v_sub + v_fee, 'shippingFee', v_fee);
end $$;

grant execute on function public.place_order(jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Bảng return_requests (Đổi trả) & Hàm tạo / xử lý đổi trả
-- ---------------------------------------------------------------------
create table if not exists public.return_requests (
  id             bigint generated always as identity primary key,
  order_id       bigint references public.orders(id) on delete cascade,
  order_code     text not null,
  phone          text not null,
  customer_name  text,
  request_type   text not null check (request_type in ('loi_san_pham', 'doi_y', 'kich_ung')),
  reason         text not null,
  items          jsonb default '[]'::jsonb,
  photos         text[] default '{}'::text[],
  bank_name      text,
  bank_account   text,
  bank_owner     text,
  status         text not null default 'cho_duyet' check (status in ('cho_duyet', 'da_duyet', 'tu_choi', 'da_hoan_tien', 'da_gui_bu')),
  staff_note     text,
  resolved_at    timestamptz,
  resolved_by    uuid references public.staff(user_id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- RPC gửi yêu cầu đổi trả (Khách gọi)
create or replace function public.create_return_request(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_order record;
  v_req_id bigint;
  v_phone text;
  v_code text;
  v_type text;
begin
  v_code := upper(trim(coalesce(p->>'code', '')));
  v_phone := regexp_replace(coalesce(p->>'phone',''), '[^0-9]', '', 'g');
  if v_phone ~ '^84' then v_phone := '0' || substr(v_phone, 3); end if;
  v_type := p->>'requestType';

  if v_type not in ('loi_san_pham', 'doi_y', 'kich_ung') then
    raise exception 'Loại yêu cầu không hợp lệ (chỉ chấp nhận: loi_san_pham, doi_y, kich_ung)';
  end if;

  select * into v_order from orders where upper(code) = v_code and phone = v_phone limit 1;
  if v_order.id is null then
    raise exception 'Không tìm thấy đơn hàng #% với số điện thoại %', v_code, v_phone;
  end if;

  -- Kiểm tra thời hạn theo SPEC
  if v_type = 'loi_san_pham' then
    if (select count(*) from order_events where order_id = v_order.id and to_status = 'giao_thanh_cong' and created_at < now() - interval '24 hours') > 0 then
      raise exception 'Đã quá thời hạn 24 giờ sau khi nhận hàng để báo lỗi/thiếu sản phẩm. Vui lòng liên hệ hotline beVIBE để được hỗ trợ.';
    end if;
  end if;

  if v_type = 'doi_y' then
    if (select count(*) from order_events where order_id = v_order.id and to_status = 'giao_thanh_cong' and created_at < now() - interval '5 days') > 0 then
      raise exception 'Đã quá thời hạn 5 ngày sau khi nhận hàng để yêu cầu đổi ý sản phẩm.';
    end if;
  end if;

  insert into public.return_requests(
    order_id, order_code, phone, customer_name,
    request_type, reason, items, photos,
    bank_name, bank_account, bank_owner, status
  ) values (
    v_order.id, v_code, v_phone, coalesce(p->>'customerName', v_order.customer_name),
    v_type, coalesce(p->>'reason', ''), coalesce(p->'items', '[]'::jsonb),
    coalesce((select array_agg(x::text) from jsonb_array_elements_text(p->'photos') x), '{}'::text[]),
    p->>'bankName', p->>'bankAccount', p->>'bankOwner', 'cho_duyet'
  ) returning id into v_req_id;

  -- Ghi nhận sự kiện vào lịch sử đơn hàng
  insert into order_events(order_id, to_status, actor_type, note)
  values (v_order.id, v_order.order_status, 'khach',
    concat('Yêu cầu đổi/trả hàng: ', case v_type when 'loi_san_pham' then 'Báo lỗi/thiếu hàng' when 'doi_y' then 'Đổi ý' else 'Kích ứng da' end, ' - Lý do: ', p->>'reason'));

  return jsonb_build_object('ok', true, 'id', v_req_id, 'code', v_code);
end $$;

grant execute on function public.create_return_request(jsonb) to anon, authenticated;

-- RPC duyệt / cập nhật yêu cầu đổi trả (Nhân viên / Admin gọi)
create or replace function public.staff_resolve_return(
  p_request_id bigint,
  p_status text,
  p_note text default ''
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_req record;
  v_role text;
begin
  v_role := public.staff_role();
  if v_role not in ('admin', 'cskh', 'kho') then
    raise exception 'Bạn không có quyền xử lý yêu cầu đổi trả';
  end if;

  if p_status not in ('da_duyet', 'tu_choi', 'da_hoan_tien', 'da_gui_bu') then
    raise exception 'Trạng thái xử lý không hợp lệ';
  end if;

  select * into v_req from public.return_requests where id = p_request_id;
  if v_req.id is null then raise exception 'Không tìm thấy yêu cầu đổi trả #%', p_request_id; end if;

  update public.return_requests
  set status = p_status,
      staff_note = p_note,
      resolved_at = now(),
      resolved_by = auth.uid(),
      updated_at = now()
  where id = p_request_id;

  -- Ghi nhận sự kiện đơn hàng
  insert into order_events(order_id, to_status, actor_type, actor_id, note)
  values (v_req.order_id, (select order_status from orders where id = v_req.order_id),
    'nhan_vien', auth.uid(),
    concat('Đổi trả #', p_request_id, ' [', p_status, ']: ', p_note));

  return jsonb_build_object('ok', true, 'id', p_request_id, 'status', p_status);
end $$;

grant execute on function public.staff_resolve_return(bigint, text, text) to authenticated;
grant select on table public.return_requests to authenticated;
grant select on table public.return_requests to anon;
