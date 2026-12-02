/**
 * auth-modal.js — Tài khoản Khách hàng & Counselor beVIBE (lưu trên trình duyệt này)
 *
 * Form Đăng nhập / Đăng ký nằm trong account.js (nút tài khoản trên header).
 * File này giữ phần dữ liệu và kiểm tra dùng chung:
 *  - Khách hàng: đăng ký bằng email (một email = một tài khoản), đăng nhập bằng email đã đăng ký.
 *  - Counselor: mã do hệ thống cấp (BVxxxxxx). Đăng nhập cần ĐÚNG mã + số điện thoại đã đăng ký.
 *    Mã không có trong danh sách sẽ bị từ chối (không tự tạo Counselor mới).
 *
 * Lưu ý: tài khoản đang lưu trên trình duyệt (localStorage), chưa có máy chủ xác thực.
 * Muốn đăng nhập trên nhiều máy và có mật khẩu thật: bật Firebase (auth-config.js, HUONG-DAN-TAI-KHOAN.md).
 */

import {
  REGISTERED_COUNSELORS,
  normalizeCounselorCode,
  getCurrentCounselor
} from './counselor.js';
import { supabase } from './supabase-client.js';

let supabaseCounselors = [];
let supabaseCounselorsLoaded = false;

export function isGrantedActiveCounselor(c) {
  return !!(c && c.code && c.active !== false && (c.grantedByAdmin === true || c.granted_by_admin === true));
}

export async function fetchCounselorsFromSupabase() {
  try {
    const { data, error } = await supabase.from('counselors').select('*');
    if (!error && Array.isArray(data)) {
      supabaseCounselors = data.map((c) => ({
        code: c.code,
        name: c.name,
        phone: c.phone,
        email: c.email || '',
        level: c.level || 'Tư vấn viên',
        region: c.region || 'Toàn quốc',
        couponCode: c.coupon_code || `BV40-${String(c.code || '').replace(/[^A-Za-z0-9]/g, '')}`,
        couponDiscountPct: Number(c.coupon_discount_pct) || 40,
        discountRate: Number(c.discount_rate) || 0.40,
        bonusRate: Number(c.bonus_rate) || 0.05,
        active: c.active !== false,
        grantedByAdmin: c.granted_by_admin === true,
        joinDate: c.created_at ? new Date(c.created_at).toLocaleDateString('vi-VN') : ''
      }));
      supabaseCounselorsLoaded = true;
    }
  } catch (e) {
    // offline fallback
  }
  return supabaseCounselors;
}

// Tự động tải danh sách tư vấn viên từ Supabase
fetchCounselorsFromSupabase().catch(() => {});

const STORAGE_CUSTOMERS = 'bevibe_registered_customers_v1';
const STORAGE_CURRENT_USER = 'bevibe_current_customer_v1';
const STORAGE_CUSTOM_COUNSELORS = 'bevibe_custom_counselors_v1';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function escapeHtml(str) {
  return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// 0912 345 678 / +84912345678 / 84912345678 → 0912345678
export function normalizePhone(p) {
  const d = String(p || '').replace(/[^\d+]/g, '');
  return /^\+?84\d{9,10}$/.test(d) ? `0${d.replace(/^\+?84/, '')}` : d.replace(/\+/g, '');
}

export function isValidPhone(p) {
  return /^0\d{9,10}$/.test(normalizePhone(p));
}

function readJson(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked */ }
}

const CSL_STRICT_MIGRATION_KEY = 'bevibe_csl_strict_v2';
function stripCounselorFieldsFromCustomer(cust) {
  if (!cust || typeof cust !== 'object') return cust;
  const copy = { ...cust };
  delete copy.is_counselor;
  delete copy.counselor_code;
  delete copy.coupon_code;
  delete copy.coupon_discount_pct;
  delete copy.counselor_granted_by_admin;
  return copy;
}

(function migrateLegacyCounselorStorage() {
  try {
    if (typeof localStorage === 'undefined') return;
    if (localStorage.getItem(CSL_STRICT_MIGRATION_KEY) === '1') return;
    localStorage.removeItem(STORAGE_CUSTOM_COUNSELORS);
    localStorage.removeItem('bevibe_counselor_session_v1');

    const curLocal = readJson(STORAGE_CURRENT_USER, null);
    if (curLocal && typeof curLocal === 'object') {
      writeJson(STORAGE_CURRENT_USER, stripCounselorFieldsFromCustomer(curLocal));
    }
    try {
      const rawSess = sessionStorage.getItem(STORAGE_CURRENT_USER);
      if (rawSess) {
        const parsedSess = JSON.parse(rawSess);
        if (parsedSess && typeof parsedSess === 'object') {
          sessionStorage.setItem(STORAGE_CURRENT_USER, JSON.stringify(stripCounselorFieldsFromCustomer(parsedSess)));
        }
      }
    } catch (e) {}

    const list = readJson(STORAGE_CUSTOMERS, []);
    if (Array.isArray(list) && list.length) {
      writeJson(STORAGE_CUSTOMERS, list.map((c) => stripCounselorFieldsFromCustomer(c)));
    }
    localStorage.setItem(CSL_STRICT_MIGRATION_KEY, '1');
  } catch (e) {}
})();

/* ==========================================================================
   Khách hàng
   ========================================================================== */
export function getRegisteredCustomers() {
  const list = readJson(STORAGE_CUSTOMERS, []);
  return Array.isArray(list) ? list.filter((c) => c && (typeof c.phone === 'string' || typeof c.email === 'string')) : [];
}

export function findCustomer(identifier) {
  const raw = String(identifier || '').trim();
  const lower = raw.toLowerCase();
  const phone = normalizePhone(raw);
  return getRegisteredCustomers().find((c) =>
    (c.email && c.email.toLowerCase() === lower) ||
    (phone && c.phone && normalizePhone(c.phone) === phone)
  ) || null;
}

/**
 * Tạo tài khoản khách hàng mới. Email hoặc SĐT đã có tài khoản → báo lỗi.
 * @returns {{ customer?: object, error?: string }}
 */
export function registerCustomer({ name, email, phone }) {
  const mail = String(email || '').trim().toLowerCase();
  const cleanPhone = phone ? normalizePhone(phone) : '';
  if (!cleanPhone && !EMAIL_RE.test(mail)) return { error: 'Vui lòng nhập số điện thoại hoặc email hợp lệ.' };
  if (cleanPhone && !isValidPhone(cleanPhone)) return { error: 'Số điện thoại chưa đúng định dạng.' };
  if (mail && !EMAIL_RE.test(mail)) return { error: 'Vui lòng nhập địa chỉ email hợp lệ.' };
  if ((cleanPhone && findCustomer(cleanPhone)) || (mail && findCustomer(mail))) {
    return { error: 'Số điện thoại hoặc email này đã có tài khoản. Vui lòng chọn "Đăng nhập".' };
  }
  const customer = {
    id: `CUST-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: String(name || '').trim().slice(0, 80) || (mail ? mail.split('@')[0] : `Khách hàng ${cleanPhone.slice(-4)}`),
    email: mail,
    phone: cleanPhone,
    role: 'customer',
    createdAt: new Date().toISOString()
  };
  writeJson(STORAGE_CUSTOMERS, [...getRegisteredCustomers(), customer]);
  return { customer };
}

export function getCurrentCustomer() {
  let c = readJson(STORAGE_CURRENT_USER, null);
  if (!c) {
    try {
      const s = JSON.parse(sessionStorage.getItem(STORAGE_CURRENT_USER) || 'null');
      if (s && typeof s === 'object') c = s;
    } catch (e) { /* ignore */ }
  }
  return c && typeof c === 'object' && (c.id || c.phone || c.email) ? c : null;
}

export function setCurrentCustomer(customer, remember = true) {
  if (customer) {
    if (remember) {
      writeJson(STORAGE_CURRENT_USER, customer);
      try { sessionStorage.removeItem(STORAGE_CURRENT_USER); } catch (e) { /* ignore */ }
    } else {
      try {
        localStorage.removeItem(STORAGE_CURRENT_USER);
        sessionStorage.setItem(STORAGE_CURRENT_USER, JSON.stringify(customer));
      } catch (e) { /* ignore */ }
    }
  } else {
    try { localStorage.removeItem(STORAGE_CURRENT_USER); } catch (e) { /* ignore */ }
    try { sessionStorage.removeItem(STORAGE_CURRENT_USER); } catch (e) { /* ignore */ }
  }
  updateHeaderAuthUI();
}

/* ==========================================================================
   Counselor
   ========================================================================== */
export function getAllCounselors() {
  const custom = readJson(STORAGE_CUSTOM_COUNSELORS, []);
  const map = new Map();
  const ensureCoupon = (c) => ({
    ...c,
    couponCode: c.couponCode || c.coupon_code || `BV40-${String(c.code || '').replace(/[^A-Za-z0-9]/g, '')}`,
    couponDiscountPct: Number(c.couponDiscountPct || c.coupon_discount_pct) || 40,
    active: c.active !== false,
    grantedByAdmin: c.grantedByAdmin === true || c.granted_by_admin === true
  });
  // 1. Mặc định offline
  REGISTERED_COUNSELORS.forEach((c) => {
    if (c && c.code && (c.grantedByAdmin === true || c.granted_by_admin === true)) {
      map.set(normalizeCounselorCode(c.code), ensureCoupon(c));
    }
  });
  // 2. Cập nhật từ Supabase (bảng counselors)
  supabaseCounselors.forEach((c) => {
    if (c && c.code && (c.grantedByAdmin === true || c.granted_by_admin === true)) {
      const k = normalizeCounselorCode(c.code);
      map.set(k, ensureCoupon({ ...(map.get(k) || {}), ...c }));
    }
  });
  // 3. Custom lưu cục bộ (chỉ các Counselor đã được Admin cấp quyền & đồng bộ)
  (Array.isArray(custom) ? custom : []).forEach((c) => {
    if (c && c.code && (c.grantedByAdmin === true || c.granted_by_admin === true)) {
      const k = normalizeCounselorCode(c.code);
      map.set(k, ensureCoupon({ ...(map.get(k) || {}), ...c }));
    }
  });
  return Array.from(map.values()).filter((c) => isGrantedActiveCounselor(c));
}

export function generateNextCouponCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const existing = new Set(getAllCounselors().map((c) => String(c.couponCode || '').toUpperCase()));
  for (let attempt = 0; attempt < 50; attempt++) {
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const cand = `BV40-${suffix}`;
    if (!existing.has(cand)) return cand;
  }
  return `BV40-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

export function upsertLocalCounselor(counselor) {
  if (!counselor || !counselor.code) return counselor;
  const list = readJson(STORAGE_CUSTOM_COUNSELORS, []);
  const arr = Array.isArray(list) ? list : [];
  const norm = normalizeCounselorCode(counselor.code);
  const idx = arr.findIndex((x) => normalizeCounselorCode(x.code) === norm);
  const granted = counselor.grantedByAdmin === true || counselor.granted_by_admin === true;
  const full = {
    ...counselor,
    couponCode: counselor.couponCode || counselor.coupon_code || `BV40-${norm}`,
    couponDiscountPct: Number(counselor.couponDiscountPct || counselor.coupon_discount_pct) || 40,
    grantedByAdmin: granted
  };
  if (idx >= 0) arr[idx] = { ...arr[idx], ...full };
  else arr.push(full);
  writeJson(STORAGE_CUSTOM_COUNSELORS, arr);
  return full;
}

export async function registerCustomerAsCounselor({ name, email, phone, region = 'Toàn quốc', customerId = '' }) {
  const cleanPhone = normalizePhone(phone);
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim().slice(0, 80);
  if (!isValidPhone(cleanPhone) && !EMAIL_RE.test(cleanEmail)) {
    return { error: 'Vui lòng cung cấp số điện thoại hoặc email hợp lệ.' };
  }

  let csl = null;
  let alreadyExists = false;

  try {
    const { data, error } = await supabase.rpc('register_as_counselor', {
      p_phone: cleanPhone,
      p_name: cleanName,
      p_email: cleanEmail,
      p_region: region || 'Toàn quốc',
      p_customer_id: customerId || ''
    });
    if (!error && data && data.ok && data.counselor) {
      csl = data.counselor;
      alreadyExists = !!data.alreadyExists;
    } else if (!error && data && data.error) {
      return { error: data.error };
    }
  } catch (e) {}

  if (!csl) {
    // Chỉ khớp nếu Admin đã tạo & cấp quyền sẵn Counselor trong danh sách Supabase
    await fetchCounselorsFromSupabase();
    const existing = supabaseCounselors.find((c) =>
      isGrantedActiveCounselor(c) && (
        (cleanPhone && normalizePhone(c.phone) === cleanPhone)
        || (cleanEmail && String(c.email || '').toLowerCase() === cleanEmail)
      )
    );
    if (!existing) {
      return { error: 'Tài khoản của bạn chưa được Admin cấp quyền Counselor. Vui lòng liên hệ beVIBE để được kích hoạt.' };
    }
    csl = existing;
    alreadyExists = true;
  }

  if (!isGrantedActiveCounselor(csl)) {
    return { error: 'Tài khoản của bạn chưa được Admin cấp quyền Counselor.' };
  }

  const savedCsl = upsertLocalCounselor({ ...csl, grantedByAdmin: true });

  // Đồng bộ vào phiên khách hàng hiện tại nếu khớp tài khoản
  const curCust = getCurrentCustomer();
  if (curCust && ((cleanPhone && normalizePhone(curCust.phone) === cleanPhone) || (cleanEmail && String(curCust.email || '').toLowerCase() === cleanEmail))) {
    setCurrentCustomer({
      ...curCust,
      is_counselor: true,
      counselor_granted_by_admin: true,
      counselor_code: savedCsl.code,
      coupon_code: savedCsl.couponCode,
      coupon_discount_pct: savedCsl.couponDiscountPct
    });
  }

  return { counselor: savedCsl, alreadyExists };
}

export async function syncMyCounselorFromSupabase(customer) {
  if (!customer) return null;
  const cleanPhone = normalizePhone(customer.phone || '');
  const cleanEmail = String(customer.email || '').trim().toLowerCase();
  if (!cleanPhone && !cleanEmail) return null;
  let csl = null;
  let rpcResponded = false;

  try {
    const { data, error } = await supabase.rpc('get_my_counselor_profile', {
      p_phone: cleanPhone,
      p_email: cleanEmail
    });
    if (!error && data && data.ok) {
      rpcResponded = true;
      csl = data.counselor || null;
    }
  } catch (e) {}

  if (!rpcResponded) {
    await fetchCounselorsFromSupabase();
    csl = supabaseCounselors.find((c) =>
      isGrantedActiveCounselor(c) && (
        (cleanPhone && normalizePhone(c.phone) === cleanPhone)
        || (cleanEmail && String(c.email || '').toLowerCase() === cleanEmail)
      )
    ) || null;
  }

  if (isGrantedActiveCounselor(csl)) {
    const saved = upsertLocalCounselor({ ...csl, grantedByAdmin: true });
    const updatedCust = {
      ...customer,
      is_counselor: true,
      counselor_granted_by_admin: true,
      counselor_code: saved.code,
      coupon_code: saved.couponCode,
      coupon_discount_pct: saved.couponDiscountPct
    };
    setCurrentCustomer(updatedCust);
    return saved;
  }

  // Tài khoản không có trong danh sách Counselor do Admin cấp quyền (hoặc đã bị khóa/xóa) -> gỡ bỏ mã Counselor khỏi phiên khách hàng
  if (customer.is_counselor || customer.counselor_code || customer.coupon_code || customer.counselor_granted_by_admin) {
    setCurrentCustomer(stripCounselorFieldsFromCustomer(customer));
  }
  try {
    const list = readJson(STORAGE_CUSTOM_COUNSELORS, []);
    if (Array.isArray(list) && list.length) {
      const next = list.filter((x) => {
        const xp = normalizePhone(x.phone || '');
        const xe = String(x.email || '').trim().toLowerCase();
        return !((cleanPhone && xp === cleanPhone) || (cleanEmail && xe === cleanEmail));
      });
      writeJson(STORAGE_CUSTOM_COUNSELORS, next);
    }
  } catch (e) {}
  return null;
}

function isCouponOwnerMatch(cslObj, buyerPhone, buyerEmail) {
  if (!cslObj) return false;
  const p = normalizePhone(buyerPhone || '');
  const e = String(buyerEmail || '').trim().toLowerCase();
  if (!p && !e) return false;
  const op = normalizePhone(cslObj.counselorPhone || cslObj.phone || '');
  const oe = String(cslObj.counselorEmail || cslObj.email || '').trim().toLowerCase();
  return !!((p && op && p === op) || (e && oe && e === oe));
}

export async function verifyCounselorCoupon(rawCode, buyerIdentity = {}) {
  const clean = String(rawCode || '').trim().toUpperCase();
  if (!clean) return { ok: false, error: 'Vui lòng nhập mã giảm giá.' };

  const curCust = getCurrentCustomer();
  const curCsl = getCurrentCounselor();
  const buyerPhone = normalizePhone(buyerIdentity.phone || (curCust && curCust.phone) || (curCsl && curCsl.phone) || '');
  const buyerEmail = String(buyerIdentity.email || (curCust && curCust.email) || (curCsl && curCsl.email) || '').trim().toLowerCase();

  if (!buyerPhone && !buyerEmail) {
    return {
      ok: false,
      requireLogin: true,
      error: 'Vui lòng đăng nhập đúng tài khoản Counselor đã được Admin cấp mã để sử dụng mã giảm giá này.'
    };
  }

  try {
    const { data, error } = await supabase.rpc('validate_counselor_coupon', {
      p_code: clean,
      p_phone: buyerPhone,
      p_email: buyerEmail
    });
    if (!error && data) {
      if (data.ok && data.coupon) {
        if (!isCouponOwnerMatch(data.coupon, buyerPhone, buyerEmail)) {
          return {
            ok: false,
            unauthorizedOwner: true,
            error: 'Mã giảm giá Counselor này không thuộc về tài khoản của bạn. Mỗi Counselor chỉ sử dụng mã riêng do Admin cấp.'
          };
        }
        return { ok: true, coupon: data.coupon };
      }
      if (!data.notFound && data.error) {
        return { ok: false, error: data.error };
      }
    }
  } catch (e) {}

  // Fallback query bảng counselors trực tiếp trên Supabase + kiểm tra chính chủ
  try {
    const { data: row } = await supabase
      .from('counselors')
      .select('*')
      .ilike('coupon_code', clean)
      .maybeSingle();
    if (row && row.code) {
      if (row.active === false || row.granted_by_admin !== true) {
        return { ok: false, error: 'Mã giảm giá Counselor này hiện đang tạm khóa hoặc chưa được Admin cấp quyền.' };
      }
      if (!isCouponOwnerMatch(row, buyerPhone, buyerEmail)) {
        return {
          ok: false,
          unauthorizedOwner: true,
          error: 'Mã giảm giá Counselor này không thuộc về tài khoản của bạn. Mỗi Counselor chỉ sử dụng mã riêng do Admin cấp.'
        };
      }
      return {
        ok: true,
        coupon: {
          code: row.coupon_code || clean,
          discountPct: Number(row.coupon_discount_pct) || 40,
          counselorCode: row.code,
          counselorName: row.name,
          counselorPhone: row.phone,
          counselorEmail: row.email || '',
          level: row.level || 'Tập sự ⭐'
        }
      };
    }
  } catch (e) {}

  // Chỉ kiểm tra trong danh sách đã tải từ Supabase hoặc phiên Counselor hợp lệ của chính chủ
  const localMatch = [...supabaseCounselors, ...readJson(STORAGE_CUSTOM_COUNSELORS, [])]
    .find((c) => c && String(c.couponCode || c.coupon_code || '').toUpperCase() === clean);
  if (localMatch) {
    if (!isGrantedActiveCounselor(localMatch)) {
      return { ok: false, error: 'Mã giảm giá Counselor này hiện đang tạm khóa hoặc chưa được Admin cấp quyền.' };
    }
    if (!isCouponOwnerMatch(localMatch, buyerPhone, buyerEmail)) {
      return {
        ok: false,
        unauthorizedOwner: true,
        error: 'Mã giảm giá Counselor này không thuộc về tài khoản của bạn. Mỗi Counselor chỉ sử dụng mã riêng do Admin cấp.'
      };
    }
    return {
      ok: true,
      coupon: {
        code: localMatch.couponCode || localMatch.coupon_code,
        discountPct: Number(localMatch.couponDiscountPct || localMatch.coupon_discount_pct) || 40,
        counselorCode: localMatch.code,
        counselorName: localMatch.name,
        counselorPhone: localMatch.phone,
        counselorEmail: localMatch.email || '',
        level: localMatch.level || 'Tập sự ⭐'
      }
    };
  }

  return { ok: false, notFound: true, error: 'Mã giảm giá không hợp lệ hoặc chưa được Admin kích hoạt cho tài khoản này.' };
}

export function recordLocalCounselorUpgrade(couponInfo, buyerInfo = {}) {
  if (!couponInfo || !couponInfo.counselorCode) return null;
  const buyerPhone = normalizePhone(buyerInfo.phone || '');
  const buyerEmail = String(buyerInfo.email || '').trim().toLowerCase();
  if (!isCouponOwnerMatch(couponInfo, buyerPhone, buyerEmail)) {
    return null;
  }
  const existing = getAllCounselors().find((c) => normalizeCounselorCode(c.code) === normalizeCounselorCode(couponInfo.counselorCode));
  const cslObj = upsertLocalCounselor({
    code: couponInfo.counselorCode,
    name: existing?.name || couponInfo.counselorName || buyerInfo.name || 'Counselor beVIBE',
    phone: existing?.phone || couponInfo.counselorPhone || buyerPhone,
    email: existing?.email || couponInfo.counselorEmail || buyerEmail,
    level: existing?.level || couponInfo.level || 'Tập sự ⭐',
    region: existing?.region || 'Toàn quốc',
    couponCode: couponInfo.code,
    couponDiscountPct: Number(couponInfo.discountPct) || 40,
    discountRate: (Number(couponInfo.discountPct) || 40) / 100,
    bonusRate: 0.05,
    active: true,
    grantedByAdmin: true,
    joinDate: existing?.joinDate || new Date().toLocaleDateString('vi-VN')
  });

  const curCust = getCurrentCustomer();
  if (curCust && isCouponOwnerMatch(cslObj, curCust.phone, curCust.email)) {
    setCurrentCustomer({
      ...curCust,
      is_counselor: true,
      counselor_granted_by_admin: true,
      counselor_code: cslObj.code,
      coupon_code: cslObj.couponCode,
      coupon_discount_pct: cslObj.couponDiscountPct
    });
  }

  try {
    localStorage.setItem('bevibe_counselor_session_v1', JSON.stringify(cslObj));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bevibe:auth-change'));
      if (typeof window.__updateHeaderAuthUI === 'function') window.__updateHeaderAuthUI();
    }
  } catch (e) {}

  return cslObj;
}

export function findCounselor(code) {
  const norm = normalizeCounselorCode(code);
  return norm ? getAllCounselors().find((c) => normalizeCounselorCode(c.code) === norm) || null : null;
}

/**
 * Đăng nhập Counselor: mã phải có trong danh sách và số điện thoại phải khớp với số đã đăng ký.
 * @returns {{ counselor?: object, error?: string }}
 */
export function authenticateCounselor(code, phone) {
  const norm = normalizeCounselorCode(code);
  if (!/^BV\d{4,8}$/.test(norm)) return { error: 'Mã Counselor không hợp lệ (dạng BV kèm số, ví dụ BV0001).' };
  if (!isValidPhone(phone)) return { error: 'Vui lòng nhập số điện thoại đã đăng ký Counselor.' };
  const found = findCounselor(norm);
  // Same message for "unknown code" and "wrong phone": don't reveal which codes exist
  if (!found || found.active === false || normalizePhone(found.phone) !== normalizePhone(phone)) {
    return { error: 'Mã Counselor hoặc số điện thoại chưa đúng (hoặc chưa được Admin kích hoạt). Liên hệ Hotline 033 828 2112.' };
  }
  return { counselor: found };
}

/**
 * Quên mã Counselor: phải khớp CẢ số điện thoại và email đã đăng ký (chỉ số điện thoại thì người khác
 * cũng đoán được, vì đăng nhập dùng mã + số điện thoại).
 * @returns {{ counselor?: object, error?: string, notFound?: boolean }}
 */
export function recoverCounselorCode(phone, email) {
  const p = phone ? normalizePhone(phone) : '';
  const mail = String(email || '').trim().toLowerCase();
  if (!p && !mail) return { error: 'Vui lòng nhập số điện thoại hoặc email đã đăng ký Counselor.' };
  const all = getAllCounselors();
  const found = all.find((c) => (p && normalizePhone(c.phone) === p) || (mail && String(c.email || '').toLowerCase() === mail));
  return found ? { counselor: found } : { notFound: true };
}

export function saveCounselor(counselor) {
  writeJson(STORAGE_CUSTOM_COUNSELORS, [...readJson(STORAGE_CUSTOM_COUNSELORS, []), counselor]);
}

// Mã mới khó đoán và không trùng giữa các máy: BV + 6 chữ số ngẫu nhiên
export function generateNextCounselorCode() {
  for (let i = 0; i < 50; i++) {
    const n = new Uint32Array(1);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(n) : (n[0] = Math.floor(Math.random() * 1e9));
    const code = `BV${String(100000 + (n[0] % 900000))}`;
    if (!findCounselor(code)) return code;
  }
  return `BV${String(Date.now()).slice(-6)}`;
}

/**
 * Đăng ký Counselor mới. Email hoặc số điện thoại đã đăng ký → báo lỗi.
 * @returns {{ counselor?: object, error?: string }}
 */
export function registerCounselor({ name, email, phone }) {
  const mail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim().slice(0, 80);
  if (!EMAIL_RE.test(mail)) return { error: 'Vui lòng nhập địa chỉ email hợp lệ.' };
  if (!cleanName) return { error: 'Vui lòng nhập họ và tên Counselor.' };
  if (!isValidPhone(phone)) return { error: 'Vui lòng nhập số điện thoại hợp lệ (ví dụ 0912 345 678).' };
  const cleanPhone = normalizePhone(phone);
  const dup = getAllCounselors().find((c) => (c.email && c.email.toLowerCase() === mail) || normalizePhone(c.phone) === cleanPhone);
  if (dup) return { error: 'Email hoặc số điện thoại này đã đăng ký Counselor. Vui lòng đăng nhập bằng mã đã được cấp.' };
  const now = new Date();
  const counselor = {
    code: generateNextCounselorCode(),
    name: cleanName,
    phone: cleanPhone,
    email: mail,
    level: 'Tập sự ⭐',
    region: 'Toàn quốc',
    joinDate: now.toLocaleDateString('vi-VN'),
    discountRate: 0.55,
    bonusRate: 0.05,
    targetReward: 20000000,
    targetRewardName: 'Phần thưởng tiền mặt / Hiện vật cuối năm',
    status: 'active',
    activatedAt: now.toISOString(),
    createdAt: now.toISOString()
  };
  writeJson(STORAGE_CUSTOM_COUNSELORS, [...readJson(STORAGE_CUSTOM_COUNSELORS, []), counselor]);
  return { counselor };
}

/* ==========================================================================
   UI: cụm đăng nhập trên header / mobile drawer
   ========================================================================== */
export function updateHeaderAuthUI() {
  const container = document.getElementById('headerAuthGroup');
  if (container) {
    container.innerHTML = '';
    container.style.display = 'none';
  }

  const counselor = getCurrentCounselor();
  const customer = getCurrentCustomer();

  const mobLoginBtn = document.getElementById('counselorMobileLoginBtn');
  const mobGroup = mobLoginBtn ? mobLoginBtn.parentElement : null;
  if (mobGroup && (counselor || customer)) {
    mobGroup.innerHTML = counselor
      ? `<div class="auth-logged-pill is-csl" style="width: 100%; justify-content: space-between;">
          <span>💎 <strong>${escapeHtml(counselor.code)}</strong> · ${escapeHtml(counselor.name)}</span>
          <button type="button" class="auth-logout-link" id="btnMobLogout">Đăng xuất</button>
        </div>`
      : `<div class="auth-logged-pill is-cust" style="width: 100%; justify-content: space-between;">
          <span>👤 <strong>${escapeHtml(customer.name)}</strong></span>
          <button type="button" class="auth-logout-link" id="btnMobLogout">Đăng xuất</button>
        </div>`;
    document.getElementById('btnMobLogout')?.addEventListener('click', () => {
      // Same sign-out as the account menu (also clears the customer's cart on this device)
      if (typeof window.__bevibeSignOut === 'function') window.__bevibeSignOut();
    });
  }
}

if (typeof window !== 'undefined') {
  window.__updateHeaderAuthUI = updateHeaderAuthUI;
  window.addEventListener('bevibe:auth-change', updateHeaderAuthUI);
}

/* ==========================================================================
   Mở form Đăng nhập / Đăng ký (form nằm trong account.js)
   ========================================================================== */
export function openRegisterModal() {
  if (typeof window.__bevibeOpenAccountModal === 'function') window.__bevibeOpenAccountModal('register');
}

export function openLoginModal(prefillCode = '') {
  if (typeof window.__bevibeOpenAccountModal === 'function') {
    window.__bevibeOpenAccountModal('login', prefillCode ? { role: 'counselor', code: prefillCode } : {});
  }
}

export function closeAuthModal() {
  const el = document.getElementById('authMasterModal');
  if (el) el.remove();
}

/* ==========================================================================
   Đăng ký Counselor thành công: hiện mã để khách ghi lại
   ========================================================================== */
export function showCounselorSuccessModal(counselor, onLogin) {
  closeAuthModal();
  const modal = document.createElement('div');
  modal.id = 'authMasterModal';
  modal.className = 'auth-modal-overlay';
  modal.innerHTML = `
    <div class="auth-modal-card auth-card-notice" style="max-width: 480px;">
      <button type="button" class="auth-modal-close" id="closeAuthModalBtn" aria-label="Đóng">&times;</button>
      <div class="auth-card-head" style="margin-bottom: 16px;">
        <h2 style="color: #0f2347; font-size: 1.35rem; margin-bottom: 6px;">Đăng ký Counselor thành công!</h2>
        <p style="color: #475569; font-size: 0.92rem;">Vui lòng ghi lại mã Counselor bên dưới.</p>
      </div>

      <div class="auth-notice-box" style="border: 2px solid #f59e0b; background: #fffbeb;">
        <div class="auth-notice-row"><span class="auth-notice-lbl">Họ và tên:</span><strong>${escapeHtml(counselor.name)}</strong></div>
        <div class="auth-notice-row"><span class="auth-notice-lbl">Email:</span><strong>${escapeHtml(counselor.email)}</strong></div>
        <div class="auth-notice-row"><span class="auth-notice-lbl">Số điện thoại:</span><strong>${escapeHtml(counselor.phone)}</strong></div>
        <div class="auth-notice-row">
          <span class="auth-notice-lbl">Mã Counselor:</span>
          <span class="auth-notice-code" style="font-size: 1.12rem; background: #fef08a; color: #854d0e; font-weight: 800; padding: 4px 10px; border-radius: 6px;">${escapeHtml(counselor.code)}</span>
        </div>
        <div style="font-size: 0.85rem; color: #78350f; margin-top: 8px; text-align: center; border-top: 1px dashed #fed7aa; padding-top: 8px;">
          Lần sau đăng nhập bằng <strong>mã Counselor</strong> + <strong>số điện thoại đã đăng ký</strong>.
        </div>
      </div>

      <div class="auth-notice-guide" style="background: #f0fdf4; border-color: #bbf7d0;">
        <p style="margin: 0; font-size: 0.88rem; color: #166534; line-height: 1.5;">
          Đơn sỉ của Counselor được beVIBE xác nhận trước khi giao. Nhân viên sẽ liên hệ qua số điện thoại bạn đã đăng ký.
        </p>
      </div>

      <div class="auth-notice-actions">
        <button type="button" class="auth-submit-btn" id="btnDirectLoginCsl" style="background: #16a34a; font-weight: 700; padding: 13px;">
          <span>Vào Phân hệ Counselor</span>
        </button>
        <button type="button" class="auth-btn-close-notice" id="btnNoticeDismiss"><span>Về trang chủ</span></button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  modal.querySelector('#closeAuthModalBtn').addEventListener('click', closeAuthModal);
  modal.querySelector('#btnNoticeDismiss').addEventListener('click', closeAuthModal);
  modal.querySelector('#btnDirectLoginCsl').addEventListener('click', () => {
    closeAuthModal();
    if (onLogin) onLogin(counselor);
  });
  modal.addEventListener('click', (e) => { if (e.target === modal) closeAuthModal(); });
}

/* ==========================================================================
   Link cũ #/xac-nhan-counselor?code=BVxxxx: mở form đăng nhập Counselor với mã điền sẵn.
   Không hiện mật khẩu, không đưa nội dung trên link vào trang.
   ========================================================================== */
export function handleCounselorActivationRoute() {
  const hash = window.location.hash;
  if (!hash.startsWith('#/xac-nhan-counselor')) return false;
  const params = new URLSearchParams(hash.split('?')[1] || '');
  const norm = normalizeCounselorCode(params.get('code'));
  const code = /^BV\d{4,8}$/.test(norm) ? norm : '';
  window.location.hash = '#/';
  setTimeout(() => openLoginModal(code), 200);
  return true;
}
