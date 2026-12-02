-- =====================================================================
-- 007_mark_sold_out_products.sql
-- Cập nhật trạng thái TẠM HẾT HÀNG cho 6 sản phẩm:
-- 1. neura-2: Neuraderm Calming Mist
-- 2. neura-16: Neuraderm Neuro Lacto Moisturizer
-- 3. neura-17: Neuraderm Protective Facial Balm
-- 4. stemc-5: MediPharm Stem C Cleansing Water
-- 5. stemc-6: MediPharm Stem C Repair Lotion
-- 6. stemc-2: MediPharm Stem C Revitalizing Cream
-- =====================================================================

alter table public.products
  add column if not exists stock_status text default 'in_stock';

comment on column public.products.stock_status is 'Trạng thái kho: in_stock (đang bán), out_of_stock (tạm hết hàng), discontinued (ngừng kinh doanh)';

update public.products
set stock_status = 'out_of_stock', updated_at = now()
where id in ('neura-2', 'neura-16', 'neura-17', 'stemc-5', 'stemc-6', 'stemc-2');
