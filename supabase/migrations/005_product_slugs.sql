-- =====================================================================
-- 005_product_slugs.sql
-- Thêm cột slug cho bảng public.products và cập nhật slug SEO tiếng Việt
-- =====================================================================

-- 1. Thêm cột slug nếu chưa tồn tại và tạo unique index
alter table if exists public.products 
  add column if not exists slug text unique;

create index if not exists idx_products_slug on public.products (slug);

-- 2. Cập nhật slug SEO tiếng Việt không dấu cho tất cả sản phẩm
update public.products set slug = 'sua-duong-phuc-hoi-dr-bargo' where id = 'drbargo-1';
update public.products set slug = 'sua-rua-mat-dr-bargo' where id = 'drbargo-2';
update public.products set slug = 'serum-phuc-hoi-dr-bargo' where id = 'drbargo-3';
update public.products set slug = 'toner-phuc-hoi-dr-bargo' where id = 'drbargo-4';

update public.products set slug = 'sua-rua-mat-neuraderm-calming-foam' where id = 'neura-1';
update public.products set slug = 'xit-khoang-lam-diu-neuraderm-calming-mist' where id = 'neura-2';
update public.products set slug = 'tinh-chat-tre-hoa-neuraderm-coretime-ampoule' where id = 'neura-3';
update public.products set slug = 'mat-na-lam-diu-neuraderm-deep-calming-mask' where id = 'neura-4';
update public.products set slug = 'kem-chong-nang-neuraderm-intensive-suncream' where id = 'neura-5';
update public.products set slug = 'kem-duong-phuc-hoi-neuraderm-md-cream' where id = 'neura-6';
update public.products set slug = 'serum-loi-khuan-neuraderm-neuro-lacto' where id = 'neura-7';
update public.products set slug = 'toner-loi-khuan-neuraderm-neuro-lacto' where id = 'neura-8';
update public.products set slug = 'mat-na-sinh-hoc-neuraderm-age-defence' where id = 'neura-11';
update public.products set slug = 'mat-na-nang-co-neuraderm-repair-lifting' where id = 'neura-12';
update public.products set slug = 'mat-na-duong-sang-neuraderm-hydro-brightening' where id = 'neura-13';
update public.products set slug = 'mat-na-kem-nang-co-neuraderm-mbt-cream' where id = 'neura-14';
update public.products set slug = 'mat-na-cap-am-neuraderm-mbt-hydration-fit' where id = 'neura-15';
update public.products set slug = 'kem-duong-am-neuraderm-neuro-lacto' where id = 'neura-16';
update public.products set slug = 'sap-duong-bao-ve-da-neuraderm-facial-balm' where id = 'neura-17';

update public.products set slug = 'kem-nen-stem-c-bb-cream' where id = 'stemc-1';
update public.products set slug = 'kem-duong-tai-tao-stem-c-revitalizing-cream' where id = 'stemc-2';
update public.products set slug = 'kem-chong-nang-stem-c-sunblock' where id = 'stemc-3';
update public.products set slug = 'nuoc-hoa-hong-stem-c-toner' where id = 'stemc-4';
update public.products set slug = 'nuoc-tay-trang-stem-c-cleansing-water' where id = 'stemc-5';
update public.products set slug = 'sua-duong-phuc-hoi-stem-c-repair-lotion' where id = 'stemc-6';
update public.products set slug = 'kem-tri-nam-dbb-lab-kojic-acid' where id = 'medipharm-6';
update public.products set slug = 'kem-duong-trang-alpha-arbutin-7-percent' where id = 'medipharm-7';

update public.products set slug = 'dau-goi-phu-bac-den-smib-color-change-black' where id = 'smib-1';
update public.products set slug = 'dau-goi-phu-bac-nau-smib-color-change-brown' where id = 'smib-2';
update public.products set slug = 'dau-goi-ngan-rung-toc-smib-lactobio-repair' where id = 'smib-3';
update public.products set slug = 'dau-goi-kich-thich-moc-toc-smib-innabi' where id = 'smib-5';
update public.products set slug = 'kem-u-xa-phuc-hoi-toc-smib-innabi-treatment' where id = 'smib-6';
update public.products set slug = 'tinh-chat-duong-da-dau-smib-innabi-scalp-essence' where id = 'smib-7';
update public.products set slug = 'kem-u-toc-smib-lactobio-silk-treatment' where id = 'smib-8';

update public.products set slug = 'hoat-luc-truong-tho-cung-than-hoan' where id = 'hoat-luc-truong-tho';
update public.products set slug = 'nuoc-uong-giam-can-d-tox-slim' where id = 'd-tox-slim';
update public.products set slug = 'tinh-chat-hong-sam-6-nam-tuoi-han-quoc' where id = 'hong-sam-6-nam-tuoi';
update public.products set slug = 'vien-uong-bo-khop-chac-khoe-strong-joint' where id = 'khop-chac-khoe';

-- 3. Đảm bảo nếu bảng products chưa có dòng thì chèn mới đầy đủ
insert into public.products (id, name, unit, price, active, slug) values
  ('drbargo-1', 'Dr.BARGO Emulsion', 'Chai 130ml', 420000, true, 'sua-duong-phuc-hoi-dr-bargo'),
  ('drbargo-2', 'Dr.BARGO Foam Cleansing', 'Tuýp 150ml', 420000, true, 'sua-rua-mat-dr-bargo'),
  ('drbargo-3', 'Dr.BARGO Serum', 'Chai 50ml', 660000, true, 'serum-phuc-hoi-dr-bargo'),
  ('drbargo-4', 'Dr.BARGO Toner', 'Chai 150ml', 420000, true, 'toner-phuc-hoi-dr-bargo'),
  ('neura-1', 'Neuraderm Calming Foam Cleansing', 'Tuýp 100ml', 460000, true, 'sua-rua-mat-neuraderm-calming-foam'),
  ('neura-2', 'Neuraderm Calming Mist', 'Chai 100ml', 700000, true, 'xit-khoang-lam-diu-neuraderm-calming-mist'),
  ('neura-3', 'Neuraderm Coretime Ampoule', 'Hộp 2 ống x 15ml', 1660000, true, 'tinh-chat-tre-hoa-neuraderm-coretime-ampoule'),
  ('neura-4', 'Neuraderm Deep Calming Mask', 'Hộp 5 miếng', 650000, true, 'mat-na-lam-diu-neuraderm-deep-calming-mask'),
  ('neura-5', 'Neuraderm Intensive Suncream', 'Tuýp 50ml', 730000, true, 'kem-chong-nang-neuraderm-intensive-suncream'),
  ('neura-6', 'Neuraderm MD Cream', 'Tuýp 180g', 1350000, true, 'kem-duong-phuc-hoi-neuraderm-md-cream'),
  ('neura-7', 'Neuraderm Neuro Lacto Serum', 'Chai 50ml', 1060000, true, 'serum-loi-khuan-neuraderm-neuro-lacto'),
  ('neura-8', 'Neuraderm Neuro Lacto Toner', 'Chai 150ml', 650000, true, 'toner-loi-khuan-neuraderm-neuro-lacto'),
  ('neura-11', 'Neuraderm Age Defence Bio Mask Pack', 'Hộp 5 miếng', 750000, true, 'mat-na-sinh-hoc-neuraderm-age-defence'),
  ('neura-12', 'Neuraderm Repair Lifting Cream Mask Pack', 'Hộp 5 miếng', 800000, true, 'mat-na-nang-co-neuraderm-repair-lifting'),
  ('neura-13', 'Neuraderm Hydro Brightening Mask Pack', 'Hộp 5 miếng', 750000, true, 'mat-na-duong-sang-neuraderm-hydro-brightening'),
  ('neura-14', 'Neuraderm M.BT Cream Lifting Mask', 'Hộp 5 miếng', 960000, true, 'mat-na-kem-nang-co-neuraderm-mbt-cream'),
  ('neura-15', 'Neuraderm M.BT Hydration Fit Mask', 'Hộp 5 miếng', 850000, true, 'mat-na-cap-am-neuraderm-mbt-hydration-fit'),
  ('neura-16', 'Neuraderm Neuro Lacto Moisturizer', 'Tuýp 80ml', 850000, true, 'kem-duong-am-neuraderm-neuro-lacto'),
  ('neura-17', 'Neuraderm Protective Facial Balm', 'Hũ 50g', 920000, true, 'sap-duong-bao-ve-da-neuraderm-facial-balm'),
  ('stemc-1', 'Stem C BB Cream', 'Tuýp 50ml', 250000, true, 'kem-nen-stem-c-bb-cream'),
  ('stemc-2', 'MediPharm Stem C Revitalizing Cream', 'Hũ 50ml', 1400000, true, 'kem-duong-tai-tao-stem-c-revitalizing-cream'),
  ('stemc-3', 'Stem C Sunblock', 'Tuýp 50ml', 600000, true, 'kem-chong-nang-stem-c-sunblock'),
  ('stemc-4', 'Stem C Toner', 'Chai 250ml', 420000, true, 'nuoc-hoa-hong-stem-c-toner'),
  ('stemc-5', 'MediPharm Stem C Cleansing Water', 'Chai 245ml', 420000, true, 'nuoc-tay-trang-stem-c-cleansing-water'),
  ('stemc-6', 'MediPharm Stem C Repair Lotion', 'Chai 250ml', 420000, true, 'sua-duong-phuc-hoi-stem-c-repair-lotion'),
  ('medipharm-6', 'DBB LAB Kojic Acid Dipalmitate Cream 30 mL', 'Tuýp 30ml', 510000, true, 'kem-tri-nam-dbb-lab-kojic-acid'),
  ('medipharm-7', 'Whitening Cream Alpha Arbutin 7% Cream', 'Tuýp 15ml', 510000, true, 'kem-duong-trang-alpha-arbutin-7-percent'),
  ('smib-1', 'SMIB Color Change Black Shampoo', 'Chai 200ml', 565000, true, 'dau-goi-phu-bac-den-smib-color-change-black'),
  ('smib-2', 'SMIB Color Change Dark Brown Shampoo', 'Chai 200ml', 565000, true, 'dau-goi-phu-bac-nau-smib-color-change-brown'),
  ('smib-3', 'SMIB LactoBio Repair Shampoo (Chai lớn)', 'Chai 400ml', 580000, true, 'dau-goi-ngan-rung-toc-smib-lactobio-repair'),
  ('smib-5', 'SMIB innaBi Shampoo', 'Chai 500ml', 740000, true, 'dau-goi-kich-thich-moc-toc-smib-innabi'),
  ('smib-6', 'SMIB innaBi Treatment', 'Chai 500ml', 740000, true, 'kem-u-xa-phuc-hoi-toc-smib-innabi-treatment'),
  ('smib-7', 'SMIB innaBi Scalp Essence', 'Chai xịt 115ml', 689000, true, 'tinh-chat-duong-da-dau-smib-innabi-scalp-essence'),
  ('smib-8', 'SMIB LactoBio Silk Treatment (Hũ lớn)', 'Hũ 400g', 520000, true, 'kem-u-toc-smib-lactobio-silk-treatment'),
  ('hoat-luc-truong-tho', 'Hoạt Lực Trường Thọ Cung Thần Hoàn', '3,75g × 50 viên / hộp', 3500000, true, 'hoat-luc-truong-tho-cung-than-hoan'),
  ('d-tox-slim', 'Nước Uống Giảm Cân D-Tox Slim', '80ml × 30 gói / hộp', 2800000, true, 'nuoc-uong-giam-can-d-tox-slim'),
  ('hong-sam-6-nam-tuoi', 'Hồng Sâm 6 Năm Tuổi Nguyên Chất', '10g × 30 gói / hộp', 1200000, true, 'tinh-chat-hong-sam-6-nam-tuoi-han-quoc'),
  ('khop-chac-khoe', 'Tinh Chất Bổ Khớp Chắc Khỏe', '70ml × 30 gói / hộp', 3000000, true, 'vien-uong-bo-khop-chac-khoe-strong-joint')
on conflict (id) do update set
  slug = excluded.slug,
  updated_at = now();
