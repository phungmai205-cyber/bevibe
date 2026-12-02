/**
 * beVIBE — Product Slug Definitions & Mapping
 * Chuẩn hóa đường dẫn sản phẩm tiếng Việt không dấu (SEO-friendly)
 */

export const PRODUCT_SLUGS = {
  // Dr. BARGO
  'drbargo-1': 'sua-duong-phuc-hoi-dr-bargo',
  'drbargo-2': 'sua-rua-mat-dr-bargo',
  'drbargo-3': 'serum-phuc-hoi-dr-bargo',
  'drbargo-4': 'toner-phuc-hoi-dr-bargo',

  // NEURADERM
  'neura-1': 'sua-rua-mat-neuraderm-calming-foam',
  'neura-2': 'xit-khoang-lam-diu-neuraderm-calming-mist',
  'neura-3': 'tinh-chat-tre-hoa-neuraderm-coretime-ampoule',
  'neura-4': 'mat-na-lam-diu-neuraderm-deep-calming-mask',
  'neura-5': 'kem-chong-nang-neuraderm-intensive-suncream',
  'neura-7': 'serum-loi-khuan-neuraderm-neuro-lacto',
  'neura-8': 'toner-loi-khuan-neuraderm-neuro-lacto',
  'neura-14': 'mat-na-kem-nang-co-neuraderm-mbt-cream',
  'neura-15': 'mat-na-cap-am-neuraderm-mbt-hydration-fit',
  'neura-16': 'kem-duong-am-neuraderm-neuro-lacto',
  'neura-17': 'sap-duong-bao-ve-da-neuraderm-facial-balm',

  // MediPharm / Stem C / DBB LAB
  'stemc-1': 'kem-nen-stem-c-bb-cream',
  'stemc-2': 'kem-duong-tai-tao-stem-c-revitalizing-cream',
  'stemc-3': 'kem-chong-nang-stem-c-sunblock',
  'stemc-4': 'nuoc-hoa-hong-stem-c-toner',
  'stemc-5': 'nuoc-tay-trang-stem-c-cleansing-water',
  'stemc-6': 'sua-duong-phuc-hoi-stem-c-repair-lotion',
  'medipharm-6': 'kem-tri-nam-dbb-lab-kojic-acid',
  'medipharm-7': 'kem-duong-trang-alpha-arbutin-7-percent',

  // SMIB
  'smib-1': 'dau-goi-phu-bac-den-smib-color-change-black',
  'smib-2': 'dau-goi-phu-bac-nau-smib-color-change-brown',
  'smib-3': 'dau-goi-ngan-rung-toc-smib-lactobio-repair',
  'smib-5': 'dau-goi-kich-thich-moc-toc-smib-innabi',
  'smib-6': 'kem-u-xa-phuc-hoi-toc-smib-innabi-treatment',
  'smib-7': 'tinh-chat-duong-da-dau-smib-innabi-scalp-essence',
  'smib-8': 'kem-u-toc-smib-lactobio-silk-treatment',

  // VN Healing Farm (TPCN)
  'hoat-luc-truong-tho': 'hoat-luc-truong-tho-cung-than-hoan',
  'd-tox-slim': 'nuoc-uong-giam-can-d-tox-slim',
  'hong-sam-6-nam-tuoi': 'tinh-chat-hong-sam-6-nam-tuoi-han-quoc',
  'khop-chac-khoe': 'vien-uong-bo-khop-chac-khoe-strong-joint'
};

export const SLUG_TO_ID = Object.fromEntries(
  Object.entries(PRODUCT_SLUGS).map(([id, slug]) => [slug, id])
);

export function getProductSlug(id) {
  return PRODUCT_SLUGS[id] || id;
}

export function getProductId(slugOrId) {
  return SLUG_TO_ID[slugOrId] || slugOrId;
}
