-- =====================================================================
-- beVIBE – Hệ thống quản lý đơn hàng trên Supabase
-- Chạy trong: Supabase Dashboard → SQL Editor (hoặc supabase db push)
-- Giữ nguyên bảng public.orders cũ, chỉ THÊM cột/bảng mới.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. Nhân viên & phân quyền (dùng Supabase Auth thay cho mật khẩu cứng)
-- ---------------------------------------------------------------------
create table if not exists public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null,
  phone      text,
  role       text not null check (role in ('admin','cskh','kho','shipper')),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.staff_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.staff where user_id = auth.uid() and active
$$;

-- ---------------------------------------------------------------------
-- 2. Mở rộng bảng orders hiện có
-- ---------------------------------------------------------------------
alter table public.orders
  add column if not exists code              text unique,          -- BV241121-0001
  add column if not exists source            text default 'website' check (source in ('website','fanpage','zalo','hotline','store','counselor')),
  add column if not exists customer_type     text default 'b2c',   -- b2c | wholesale | consultant
  add column if not exists counselor_code    text,
  add column if not exists province          text,
  add column if not exists ward              text,
  add column if not exists address_line      text,
  add column if not exists is_inner_city     boolean default false,
  add column if not exists subtotal          integer default 0,
  add column if not exists shipping_fee      integer default 0,
  add column if not exists discount          integer default 0,
  add column if not exists grab_fee          integer,
  add column if not exists pay_method        text default 'cod' check (pay_method in ('cod','bank')),
  add column if not exists wants_rush        boolean default false,
  add column if not exists order_status      text default 'cho_xac_nhan',
  add column if not exists delivery_method   text check (delivery_method in ('noi_bo','hang_van_chuyen','grab')),
  add column if not exists shipper_id        uuid references public.staff(user_id),
  add column if not exists carrier_name      text,
  add column if not exists tracking_code     text,
  add column if not exists tracking_url      text,
  add column if not exists grab_driver_phone text,
  add column if not exists attempt_count     integer default 0,
  add column if not exists expected_from     timestamptz,
  add column if not exists expected_to       timestamptz,
  add column if not exists packing_video_url text,
  add column if not exists delivery_photo_url text,
  add column if not exists confirmed_at      timestamptz,
  add column if not exists confirmed_by      text,          -- tu_dong_thanh_toan | <staff uuid>
  add column if not exists fail_reason       text,
  add column if not exists internal_note     text,
  add column if not exists request_id        text unique,   -- chống gửi trùng
  add column if not exists updated_at        timestamptz default now();

-- Danh sách trạng thái mới (lưu ở order_status, giữ cột status cũ để admin cũ không vỡ)
alter table public.orders drop constraint if exists orders_order_status_check;
alter table public.orders add constraint orders_order_status_check check (order_status in (
  'cho_xac_nhan',        -- Chờ shop duyệt (khách đã đặt = đã chốt mua)
  'khong_lien_lac',      -- Cần liên hệ khách (sai địa chỉ/SĐT, hết hàng...) – CSKH chuyển tay
  'da_xac_nhan',         -- Đã xác nhận
  'dang_dong_goi',       -- Đang đóng gói
  'cho_giao',            -- Chờ giao
  'shop_dang_giao',      -- Shop đang giao (nội thành)
  'da_gui_van_chuyen',   -- Đã gửi hãng vận chuyển
  'dang_giao_grab',      -- Đang giao gấp Grab
  'giao_thanh_cong',     -- Giao thành công
  'giao_that_bai',       -- Giao thất bại
  'dang_hoan',           -- Đang hoàn về
  'da_hoan',             -- Đã hoàn về kho
  'da_huy'               -- Đã hủy
));

-- Map dữ liệu cũ sang trạng thái mới
update public.orders set order_status = case status
  when 'Mới'          then 'cho_xac_nhan'
  when 'Đã xác nhận'  then 'da_xac_nhan'
  when 'Đang giao'    then 'shop_dang_giao'
  when 'Hoàn tất'     then 'giao_thanh_cong'
  when 'Đã hủy'       then 'da_huy'
  when 'Hoàn hàng'    then 'da_hoan'
  else 'cho_xac_nhan' end
where order_status is null or order_status = 'cho_xac_nhan';

-- ---------------------------------------------------------------------
-- 3. Sản phẩm trong đơn, lịch sử trạng thái, hàng đợi tin Zalo
-- ---------------------------------------------------------------------
create table if not exists public.order_items (
  id          bigint generated always as identity primary key,
  order_id    bigint not null references public.orders(id) on delete cascade,
  product_id  text not null,
  name        text not null,
  unit_price  integer not null,
  qty         integer not null check (qty > 0),
  batch_no    text,          -- số lô (kho nhập khi đóng gói)
  expiry_date date           -- hạn sử dụng
);

create table if not exists public.order_events (
  id          bigint generated always as identity primary key,
  order_id    bigint not null references public.orders(id) on delete cascade,
  from_status text,
  to_status   text not null,
  actor_type  text not null check (actor_type in ('khach','he_thong','nhan_vien')),
  actor_id    uuid,
  note        text,
  created_at  timestamptz not null default now()
);

create table if not exists public.notifications (
  id             bigint generated always as identity primary key,
  order_id       bigint references public.orders(id) on delete cascade,
  channel        text not null default 'zns',
  template_key   text not null,
  phone          text not null,
  payload        jsonb not null default '{}',
  status         text not null default 'cho_gui' check (status in ('cho_gui','da_gui','that_bai','mock')),
  attempts       integer not null default 0,
  provider_msg_id text,
  error          text,
  created_at     timestamptz not null default now(),
  sent_at        timestamptz
);

create table if not exists public.delivery_zones (
  id            bigint generated always as identity primary key,
  province      text not null,
  ward          text,                -- null = cả tỉnh
  is_inner_city boolean not null,
  shipping_fee  integer not null
);

create table if not exists public.customer_flags (
  phone        text primary key,
  failed_count integer not null default 0,
  risk         boolean not null default false,   -- true → ẩn COD
  updated_at   timestamptz default now()
);

create table if not exists public.app_settings (
  key   text primary key,
  value jsonb not null
);

insert into public.app_settings(key, value) values
  ('ship_fee_inner', '20000'),
  ('ship_fee_other', '25000'),
  ('review_sla_hours', '2'),          -- CSKH duyệt đơn mới trong 2 giờ làm việc
  ('packing_sla_hours', '24'),
  ('inner_city_sla_hours', '48'),
  ('carriers', '[{"name":"Viettel Post","url":"https://viettelpost.com.vn/tra-cuu-hanh-trinh-don/?code={code}"},{"name":"GHTK","url":"https://i.ghtk.vn/{code}"}]'),
  ('zalo_oa_link', '"https://zalo.me/0338282112"')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------
-- 4. Bảo mật: CHẶN anon đọc/sửa trực tiếp, chỉ đi qua hàm RPC
-- ---------------------------------------------------------------------
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.order_events   enable row level security;
alter table public.notifications  enable row level security;
alter table public.staff          enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.customer_flags enable row level security;
alter table public.app_settings   enable row level security;

-- Xoá policy cũ cho phép anon (nếu có) – kiểm tra tên thật trong Dashboard
-- drop policy if exists "Enable read access for all users" on public.orders;

create policy staff_all_orders on public.orders
  for all to authenticated
  using (public.staff_role() in ('admin','cskh','kho')
         or (public.staff_role() = 'shipper' and shipper_id = auth.uid()))
  with check (public.staff_role() in ('admin','cskh','kho')
         or (public.staff_role() = 'shipper' and shipper_id = auth.uid()));

create policy staff_items on public.order_items for all to authenticated
  using (public.staff_role() is not null) with check (public.staff_role() in ('admin','cskh','kho'));
create policy staff_events on public.order_events for select to authenticated
  using (public.staff_role() is not null);
create policy staff_notifications on public.notifications for select to authenticated
  using (public.staff_role() in ('admin','cskh'));
create policy staff_self on public.staff for select to authenticated
  using (user_id = auth.uid() or public.staff_role() = 'admin');
create policy zones_read on public.delivery_zones for select to anon, authenticated using (true);
create policy zones_admin on public.delivery_zones for all to authenticated
  using (public.staff_role() = 'admin') with check (public.staff_role() = 'admin');
create policy flags_staff on public.customer_flags for all to authenticated
  using (public.staff_role() in ('admin','cskh')) with check (public.staff_role() in ('admin','cskh'));
create policy settings_admin on public.app_settings for all to authenticated
  using (public.staff_role() = 'admin') with check (public.staff_role() = 'admin');

-- ---------------------------------------------------------------------
-- 5. Bảng chuyển trạng thái hợp lệ (ai được bấm)
-- ---------------------------------------------------------------------
create table if not exists public.status_transitions (
  from_status text not null,
  to_status   text not null,
  roles       text[] not null,
  primary key (from_status, to_status)
);
alter table public.status_transitions enable row level security;
create policy transitions_read on public.status_transitions for select to authenticated using (true);

insert into public.status_transitions values
  ('cho_xac_nhan','da_xac_nhan',      '{admin,cskh}'),
  ('cho_xac_nhan','da_huy',           '{admin,cskh}'),
  ('cho_xac_nhan','khong_lien_lac',   '{admin,cskh}'),
  ('khong_lien_lac','da_xac_nhan',    '{admin,cskh}'),
  ('khong_lien_lac','da_huy',         '{admin,cskh}'),
  ('da_xac_nhan','dang_dong_goi',     '{admin,kho}'),
  ('da_xac_nhan','da_huy',            '{admin,cskh}'),
  ('dang_dong_goi','cho_giao',        '{admin,kho}'),
  ('dang_dong_goi','da_huy',          '{admin,cskh}'),
  ('cho_giao','shop_dang_giao',       '{admin,kho,shipper}'),
  ('cho_giao','da_gui_van_chuyen',    '{admin,kho}'),
  ('cho_giao','dang_giao_grab',       '{admin,kho}'),
  ('cho_giao','da_huy',               '{admin,cskh}'),
  ('shop_dang_giao','giao_thanh_cong','{admin,kho,shipper}'),
  ('shop_dang_giao','giao_that_bai',  '{admin,kho,shipper,cskh}'),
  ('da_gui_van_chuyen','giao_thanh_cong','{admin,kho}'),
  ('da_gui_van_chuyen','dang_hoan',   '{admin,kho}'),
  ('dang_giao_grab','giao_thanh_cong','{admin,kho}'),
  ('dang_giao_grab','giao_that_bai',  '{admin,kho}'),
  ('giao_that_bai','cho_giao',        '{admin,cskh}'),
  ('giao_that_bai','dang_hoan',       '{admin,cskh}'),
  ('dang_hoan','da_hoan',             '{admin,kho}')
on conflict do nothing;

-- Tên mẫu tin Zalo gửi theo từng trạng thái đích
create or replace function public.template_for(p_status text) returns text
language sql immutable as $$
  select case p_status
    when 'da_xac_nhan'       then 'DA_XAC_NHAN'
    when 'dang_dong_goi'     then 'DANG_DONG_GOI'
    when 'shop_dang_giao'    then 'SHOP_DANG_GIAO'
    when 'da_gui_van_chuyen' then 'DA_GUI_VAN_CHUYEN'
    when 'dang_giao_grab'    then 'DANG_GIAO_GRAB'
    when 'giao_thanh_cong'   then 'GIAO_THANH_CONG'
    when 'giao_that_bai'     then 'GIAO_THAT_BAI'
    when 'da_huy'            then 'DA_HUY'
    when 'khong_lien_lac'    then 'KHONG_LIEN_LAC'
    else null end
$$;

-- ---------------------------------------------------------------------
-- 6. Hàm nội bộ: chuyển trạng thái + ghi lịch sử + xếp tin Zalo
-- ---------------------------------------------------------------------
create or replace function public._apply_transition(
  p_order_id bigint, p_to text, p_actor_type text, p_actor uuid, p_note text default null
) returns void language plpgsql security definer set search_path = public as $$
declare v_from text; v_phone text; v_code text; v_tpl text;
begin
  select order_status, phone, code into v_from, v_phone, v_code
    from orders where id = p_order_id for update;
  if v_from is null then raise exception 'Không tìm thấy đơn'; end if;

  update orders set order_status = p_to, updated_at = now(),
    -- giữ cột status cũ đồng bộ để admin.js hiện tại vẫn đọc được
    status = case
      when p_to in ('cho_xac_nhan','khong_lien_lac') then 'Mới'
      when p_to in ('da_xac_nhan','dang_dong_goi','cho_giao') then 'Đã xác nhận'
      when p_to in ('shop_dang_giao','da_gui_van_chuyen','dang_giao_grab','giao_that_bai') then 'Đang giao'
      when p_to = 'giao_thanh_cong' then 'Hoàn tất'
      when p_to = 'da_huy' then 'Đã hủy'
      when p_to in ('dang_hoan','da_hoan') then 'Hoàn hàng' end
  where id = p_order_id;

  insert into order_events(order_id, from_status, to_status, actor_type, actor_id, note)
  values (p_order_id, v_from, p_to, p_actor_type, p_actor, p_note);

  v_tpl := template_for(p_to);
  if v_tpl is not null then
    insert into notifications(order_id, template_key, phone, payload)
    values (p_order_id, v_tpl, v_phone, jsonb_build_object('code', v_code, 'note', p_note));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 7. RPC cho KHÁCH (anon): đặt đơn, tra cứu đơn
--    Khách bấm "Đặt hàng" = đã chốt mua. Không cần khách xác nhận lại.
-- ---------------------------------------------------------------------
-- Giá được truyền từ client ở giai đoạn đầu; Phase 2 nên chuyển sang
-- bảng products/prices trên Supabase để TÍNH LẠI GIÁ PHÍA SERVER.
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint; v_code text; v_inner boolean; v_fee int;
  v_sub int := 0; v_risk boolean; v_phone text;
begin
  v_phone := regexp_replace(coalesce(p->>'phone',''), '[^0-9]', '', 'g');
  if v_phone ~ '^84' then v_phone := '0' || substr(v_phone, 3); end if;
  if v_phone !~ '^0[0-9]{9,10}$' then raise exception 'Số điện thoại không hợp lệ'; end if;

  -- chống gửi trùng
  select id, code into v_id, v_code from orders where request_id = p->>'requestId';
  if v_id is not null then return jsonb_build_object('ok', true, 'code', v_code, 'duplicate', true); end if;

  -- chống spam: tối đa 3 đơn / 10 phút / SĐT
  if (select count(*) from orders where phone = v_phone and created_at > now() - interval '10 minutes') >= 3 then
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
    v_inner := false;
    select (value)::int into v_fee from app_settings where key = 'ship_fee_other';
  end if;

  select coalesce(sum((i->>'price')::int * (i->>'qty')::int), 0) into v_sub
    from jsonb_array_elements(p->'items') i;
  if v_sub <= 0 then raise exception 'Giỏ hàng trống'; end if;

  v_code  := 'BV' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD') || '-' ||
             lpad((select count(*) + 1 from orders where (created_at at time zone 'Asia/Ho_Chi_Minh')::date
                                       = (now() at time zone 'Asia/Ho_Chi_Minh')::date)::text, 4, '0');

  insert into orders(code, request_id, source, customer_type, counselor_code, order_type,
    customer_name, phone, email, province, ward, address_line, shipping_address, note,
    is_inner_city, subtotal, shipping_fee, total_amount, pay_method, wants_rush,
    order_status, status, pay_status)
  values (v_code, p->>'requestId', 'website', coalesce(p->>'customerType','b2c'), p->>'counselorCode',
    coalesce(p->>'type','Đơn mua hàng bán lẻ'),
    p->>'name', v_phone, p->>'email', p->>'province', p->>'ward', p->>'address',
    concat_ws(', ', p->>'address', p->>'ward', p->>'province'), p->>'note',
    v_inner, v_sub, v_fee, v_sub + v_fee, coalesce(p->>'pay','cod'), coalesce((p->>'rush')::boolean,false),
    'cho_xac_nhan', 'Mới', 'Chưa thanh toán')
  returning id into v_id;

  insert into order_items(order_id, product_id, name, unit_price, qty)
  select v_id, i->>'id', i->>'name', (i->>'price')::int, (i->>'qty')::int
    from jsonb_array_elements(p->'items') i;

  insert into order_events(order_id, to_status, actor_type) values (v_id, 'cho_xac_nhan', 'khach');

  insert into notifications(order_id, template_key, phone, payload) values (v_id,
    case when coalesce(p->>'pay','cod') = 'bank' then 'CHO_THANH_TOAN' else 'DA_NHAN_DON' end,
    v_phone, jsonb_build_object('code', v_code, 'name', p->>'name', 'total', v_sub + v_fee));

  return jsonb_build_object('ok', true, 'code', v_code, 'total', v_sub + v_fee, 'shippingFee', v_fee);
end $$;

create or replace function public.track_order(p_code text, p_phone text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code', o.code, 'status', o.order_status, 'total', o.total_amount, 'pay_method', o.pay_method,
    'pay_status', o.pay_status, 'delivery_method', o.delivery_method,
    'carrier', o.carrier_name, 'tracking_code', o.tracking_code, 'tracking_url', o.tracking_url,
    'shipper_name', s.full_name, 'shipper_phone', s.phone,
    'expected_from', o.expected_from, 'expected_to', o.expected_to,
    'items', (select jsonb_agg(jsonb_build_object('name', name, 'qty', qty, 'price', unit_price)) from order_items where order_id = o.id),
    'timeline', (select jsonb_agg(jsonb_build_object('status', to_status, 'at', created_at) order by created_at) from order_events where order_id = o.id)
  )
  from orders o left join staff s on s.user_id = o.shipper_id
  where o.code = p_code
    and o.phone = regexp_replace(regexp_replace(p_phone, '[^0-9]', '', 'g'), '^84', '0')
$$;

-- ---------------------------------------------------------------------
-- 8. RPC cho NHÂN VIÊN: chuyển trạng thái có kiểm tra quyền & dữ liệu
-- ---------------------------------------------------------------------
create or replace function public.staff_transition(p_order_id bigint, p_to text, p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_role text := staff_role(); v_o orders%rowtype;
begin
  if v_role is null then raise exception 'Bạn không có quyền'; end if;
  select * into v_o from orders where id = p_order_id for update;

  if not exists (select 1 from status_transitions
                  where from_status = v_o.order_status and to_status = p_to and v_role = any(roles)) then
    raise exception 'Không thể chuyển từ "%" sang "%" với quyền %', v_o.order_status, p_to, v_role;
  end if;
  if v_role = 'shipper' and v_o.shipper_id is distinct from auth.uid() then
    raise exception 'Đơn này không được giao cho bạn';
  end if;

  -- Kiểm tra dữ liệu bắt buộc theo từng bước
  if p_to = 'da_huy' and coalesce(p_data->>'reason','') = '' then raise exception 'Cần chọn lý do hủy'; end if;
  if p_to = 'giao_that_bai' and coalesce(p_data->>'reason','') = '' then raise exception 'Cần chọn lý do giao thất bại'; end if;
  if p_to = 'cho_giao' and v_o.delivery_method is null and p_data->>'delivery_method' is null then
    raise exception 'Cần chọn hình thức giao (nội bộ / hãng vận chuyển / Grab)';
  end if;
  if p_to = 'da_gui_van_chuyen' and coalesce(p_data->>'tracking_code','') = '' then raise exception 'Cần nhập mã vận đơn'; end if;
  if p_to = 'dang_giao_grab' and coalesce(p_data->>'grab_driver_phone','') = '' then raise exception 'Cần nhập SĐT tài xế Grab'; end if;
  if p_to = 'giao_thanh_cong' and v_o.delivery_method = 'noi_bo'
     and coalesce(p_data->>'delivery_photo_url', v_o.delivery_photo_url, '') = '' then
    raise exception 'Cần chụp ảnh xác nhận giao hàng';
  end if;

  update orders set
    delivery_method    = coalesce(p_data->>'delivery_method', delivery_method),
    shipper_id         = coalesce((p_data->>'shipper_id')::uuid, shipper_id),
    carrier_name       = coalesce(p_data->>'carrier_name', carrier_name),
    tracking_code      = coalesce(p_data->>'tracking_code', tracking_code),
    tracking_url       = coalesce(p_data->>'tracking_url', tracking_url),
    grab_driver_phone  = coalesce(p_data->>'grab_driver_phone', grab_driver_phone),
    grab_fee           = coalesce((p_data->>'grab_fee')::int, grab_fee),
    packing_video_url  = coalesce(p_data->>'packing_video_url', packing_video_url),
    delivery_photo_url = coalesce(p_data->>'delivery_photo_url', delivery_photo_url),
    fail_reason        = coalesce(p_data->>'reason', fail_reason),
    confirmed_at       = case when p_to = 'da_xac_nhan' then now() else confirmed_at end,
    confirmed_by       = case when p_to = 'da_xac_nhan' then auth.uid()::text else confirmed_by end,
    attempt_count      = attempt_count + case when p_to = 'giao_that_bai' then 1 else 0 end,
    pay_status         = case when p_to = 'giao_thanh_cong' and pay_method = 'cod' then 'Đã thanh toán'
                              when p_to = 'da_huy' and pay_status = 'Đã thanh toán' then 'Chờ hoàn tiền'
                              else pay_status end,
    expected_from = case when p_to = 'da_xac_nhan' then now() else expected_from end,
    expected_to   = case when p_to = 'da_xac_nhan' then
                      now() + case when is_inner_city then interval '2 days' else interval '5 days' end
                    else expected_to end
  where id = p_order_id;

  perform _apply_transition(p_order_id, p_to, 'nhan_vien', auth.uid(), p_data->>'reason');

  -- Giao thất bại lần 3 → tự hoàn; khách bị gắn cờ sau 2 đơn thất bại
  if p_to = 'giao_that_bai' and v_o.attempt_count + 1 >= 3 then
    perform _apply_transition(p_order_id, 'dang_hoan', 'he_thong', null, 'Giao thất bại 3 lần');
    insert into customer_flags(phone, failed_count) values (v_o.phone, 1)
      on conflict (phone) do update set failed_count = customer_flags.failed_count + 1,
        risk = customer_flags.failed_count + 1 >= 2, updated_at = now();
  end if;

  return jsonb_build_object('ok', true);
end $$;

-- Đơn chuyển khoản: CSKH bấm "Đã nhận tiền" → tự xác nhận
create or replace function public.mark_paid(p_order_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
  if staff_role() not in ('admin','cskh') then raise exception 'Bạn không có quyền'; end if;
  update orders set pay_status = 'Đã thanh toán' where id = p_order_id returning order_status into v_status;
  if v_status = 'cho_xac_nhan' then
    update orders set confirmed_at = now(), confirmed_by = 'tu_dong_thanh_toan' where id = p_order_id;
    perform _apply_transition(p_order_id, 'da_xac_nhan', 'he_thong', null, 'Đã nhận tiền chuyển khoản');
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- 9. Quyền gọi hàm
-- ---------------------------------------------------------------------
revoke all on function public._apply_transition(bigint,text,text,uuid,text) from public, anon, authenticated;
grant execute on function public.place_order(jsonb)               to anon, authenticated;
grant execute on function public.track_order(text,text)           to anon, authenticated;
grant execute on function public.staff_transition(bigint,text,jsonb) to authenticated;
grant execute on function public.mark_paid(bigint)                to authenticated;
