-- =====================================================================
-- 006_deactivate_removed_products.sql
-- Ngừng bán các sản phẩm không còn phân phối:
-- 1. neura-6: Neuraderm MD Cream
-- 2. neura-11: Neuraderm Age Defence Bio Mask Pack
-- 3. neura-12: Neuraderm Repair Lifting Cream Mask Pack
-- 4. neura-13: Neuraderm Hydro Brightening Mask Pack
-- =====================================================================

update public.products
set active = false, updated_at = now()
where id in ('neura-6', 'neura-11', 'neura-12', 'neura-13');
