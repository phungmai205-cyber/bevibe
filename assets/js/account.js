/**
 * account.js — Tài khoản Khách hàng beVIBE (Slide-over Drawer Style)
 *
 * Quy trình 0đ + Bảo mật + Realtime (Supabase Auth Email OTP + DB Sync):
 * 1. Đăng nhập: Số điện thoại + Mật khẩu qua `customer_login` RPC / Supabase Auth.
 * 2. Đăng ký (3 bước - miễn phí 0đ qua Email OTP):
 *    - Bước 1: Nhập Số điện thoại + Email -> Gửi mã OTP thật về Email qua `supabase.auth.signInWithOtp({ email })`
 *    - Bước 2: Nhập mã OTP từ hộp thư Email -> Xác thực qua `supabase.auth.verifyOtp`
 *    - Bước 3: Nhập Họ tên & tạo Mật khẩu -> Lưu tài khoản & đăng nhập tự động.
 * 3. Quên mật khẩu (3 bước): Nhập Email đã đăng ký -> Xác minh OTP Email -> Đặt lại mật khẩu mới.
 * 4. Realtime: Đồng bộ giỏ hàng đa thiết bị (`customer_carts`) & trạng thái đơn hàng tức thì (`orders`).
 */

import { supabase } from './supabase-client.js';
import { FIREBASE_CONFIG } from './auth-config.js';
import {
  getCurrentCustomer,
  setCurrentCustomer,
  normalizePhone,
  isValidPhone,
  EMAIL_RE,
  authenticateCounselor,
  registerCustomerAsCounselor,
  syncMyCounselorFromSupabase,
  getAllCounselors,
  isGrantedActiveCounselor
} from './auth-modal.js';
import {
  getCurrentCounselor,
  setCounselorSession,
  clearCounselorSession
} from './counselor.js';

const STORAGE_CUSTOMERS = 'bevibe_registered_customers_v1';
const STORAGE_REMEMBERED_PHONE = 'bevibe_remembered_phone_v1';
const PENDING_FLOW_KEY = 'bevibe_pending_auth_flow_v1';

const USER_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <circle cx="12" cy="8" r="4"/>
  <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>
</svg>`;

const PHONE_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
</svg>`;

const LOCK_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
</svg>`;

const PROFILE_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
  <circle cx="12" cy="7" r="4"/>
</svg>`;

const MAIL_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
  <polyline points="22,6 12,13 2,6"/>
</svg>`;

const CODE_ICON = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="3" y="4" width="18" height="16" rx="2"/>
  <path d="M7 10h10M7 14h6"/>
</svg>`;

const BACK_ARROW_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <line x1="19" y1="12" x2="5" y2="12"/>
  <polyline points="12 19 5 12 12 5"/>
</svg>`;

const EYE_OPEN_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
  <circle cx="12" cy="12" r="3"/>
</svg>`;

const EYE_CLOSED_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
  <line x1="1" y1="1" x2="23" y2="23"/>
</svg>`;

function readJson(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {}
}

function formatDisplayPhone(phone) {
  const p = normalizePhone(phone);
  if (/^0\d{9}$/.test(p)) {
    return `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7)}`;
  }
  return p;
}

function mapSupabaseAuthError(err, context = 'otp') {
  const msg = String(err?.message || '').toLowerCase();
  const code = String(err?.code || '').toLowerCase();

  if (msg.includes('signups not allowed for otp') || msg.includes('user not found')) {
    return {
      notFound: true,
      message: 'Email này chưa được đăng ký tài khoản tại beVIBE.'
    };
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('for security purposes') || code === 'over_email_send_rate_limit') {
    return {
      rateLimited: true,
      message: 'Hệ thống đang giới hạn tần suất gửi email (hoặc bạn vừa bấm gửi quá nhanh). Vui lòng đợi một lát rồi thử lại.'
    };
  }
  if (msg.includes('email rate limit exceeded')) {
    return {
      rateLimited: true,
      message: 'Supabase đang chạm giới hạn gửi email miễn phí theo giờ. Vui lòng thử lại sau hoặc cấu hình Gmail SMTP miễn phí trong Supabase.'
    };
  }
  if (msg.includes('token has expired') || msg.includes('invalid') || code === 'otp_expired') {
    if (context === 'verify') {
      return { message: 'Mã xác minh không chính xác hoặc đã hết hạn. Vui lòng kiểm tra lại hộp thư Email.' };
    }
  }
  if (msg.includes('invalid login credentials')) {
    return { message: 'Số điện thoại hoặc mật khẩu chưa chính xác.' };
  }
  return { message: err?.message || 'Có lỗi xảy ra khi kết nối máy chủ. Vui lòng thử lại.' };
}

async function hashPassword(password) {
  const text = `bv_salt_2026:${String(password || '')}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return `fb_${(h >>> 0).toString(16)}`;
}

async function verifyLocalPassword(customer, password) {
  if (!customer) return false;
  if (customer.passwordHash) return customer.passwordHash === (await hashPassword(password));
  if (customer.password) return customer.password === password;
  return true;
}

function formatVnd(n) {
  return Number(n || 0).toLocaleString('vi-VN') + 'đ';
}

function formatDateTime(dtStr) {
  if (!dtStr) return '';
  try {
    const d = new Date(dtStr);
    if (isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())} - ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  } catch (e) {
    return '';
  }
}

const ORDER_STATUS_LABELS = {
  cho_xac_nhan: 'Chờ xác nhận',
  da_xac_nhan: 'Đã xác nhận',
  dang_dong_goi: 'Đang đóng gói',
  cho_giao: 'Chờ giao hàng',
  shop_dang_giao: 'Shop đang tự giao',
  da_gui_van_chuyen: 'Đang vận chuyển',
  dang_giao_grab: 'Đang giao Grab',
  giao_thanh_cong: 'Giao hàng thành công',
  khong_lien_lac: 'Chưa liên lạc được',
  giao_that_bai: 'Giao thất bại',
  da_huy: 'Đã hủy',
  dang_hoan: 'Đang hoàn hàng'
};

const STAGE_STEPS = [
  { step: 1, title: 'Đặt hàng', match: ['cho_xac_nhan', 'khong_lien_lac'] },
  { step: 2, title: 'Xác nhận', match: ['da_xac_nhan'] },
  { step: 3, title: 'Đóng gói', match: ['dang_dong_goi', 'cho_giao'] },
  { step: 4, title: 'Đang giao', match: ['shop_dang_giao', 'da_gui_van_chuyen', 'dang_giao_grab'] },
  { step: 5, title: 'Đã nhận', match: ['giao_thanh_cong'] }
];

function getOrderActiveStep(status) {
  if (['cho_xac_nhan', 'khong_lien_lac'].includes(status)) return 1;
  if (['da_xac_nhan'].includes(status)) return 2;
  if (['dang_dong_goi', 'cho_giao'].includes(status)) return 3;
  if (['shop_dang_giao', 'da_gui_van_chuyen', 'dang_giao_grab'].includes(status)) return 4;
  if (['giao_thanh_cong'].includes(status)) return 5;
  return 1;
}

function findTimelineTime(timeline, statuses) {
  if (!Array.isArray(timeline)) return '';
  const ev = timeline.find((e) => statuses.includes(e.status));
  if (!ev || !ev.at) return '';
  const d = new Date(ev.at);
  if (isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

/* ==========================================================================
   Account Data & Free Email OTP Operations (Supabase Auth + DB Sync)
   ========================================================================== */
function upsertLocalCustomer(cust, passwordHash = '') {
  const list = readJson(STORAGE_CUSTOMERS, []);
  const normPhone = normalizePhone(cust.phone);
  const mail = String(cust.email || '').trim().toLowerCase();
  const idx = list.findIndex((c) =>
    (normPhone && c.phone && normalizePhone(c.phone) === normPhone) ||
    (mail && c.email && c.email.toLowerCase() === mail) ||
    (cust.auth_user_id && c.auth_user_id === cust.auth_user_id)
  );
  const record = {
    id: cust.id || `CUST-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...(cust.auth_user_id ? { auth_user_id: cust.auth_user_id } : {}),
    name: cust.name || (normPhone ? `Khách hàng ${normPhone.slice(-4)}` : 'Khách hàng beVIBE'),
    phone: normPhone,
    email: mail,
    role: 'customer',
    ...(passwordHash ? { passwordHash } : {}),
    createdAt: cust.createdAt || new Date().toISOString()
  };
  if (idx >= 0) {
    const prev = list[idx];
    list[idx] = { ...prev, ...record, passwordHash: passwordHash || prev.passwordHash };
    if (!passwordHash && prev.password) delete list[idx].password;
  } else {
    list.push(record);
  }
  writeJson(STORAGE_CUSTOMERS, list);
  const { password, passwordHash: _ph, ...safeCust } = list[idx >= 0 ? idx : list.length - 1];
  return safeCust;
}

function findLocalCustomer(identifier) {
  const raw = String(identifier || '').trim();
  const lower = raw.toLowerCase();
  const phone = normalizePhone(raw);
  const list = readJson(STORAGE_CUSTOMERS, []);
  return list.find((c) =>
    (lower && c.email && c.email.toLowerCase() === lower) ||
    (phone && c.phone && normalizePhone(c.phone) === phone)
  ) || null;
}

function customerFromSupabaseUser(sbUser) {
  if (!sbUser) return null;
  const meta = sbUser.user_metadata || {};
  const rawPhone = meta.phone || sbUser.phone || '';
  const cleanPhone = normalizePhone(rawPhone);
  const email = String(sbUser.email || meta.contact_email || '').trim().toLowerCase();
  const name = String(meta.full_name || meta.name || (email ? email.split('@')[0] : '') || (cleanPhone ? `Khách hàng ${cleanPhone.slice(-4)}` : 'Khách hàng beVIBE')).trim();
  return {
    id: `CUST-${String(sbUser.id || '').slice(0, 12)}`,
    auth_user_id: sbUser.id,
    phone: cleanPhone,
    email,
    name,
    role: 'customer'
  };
}

async function checkAccountExistsOnDb(phone, email) {
  const cleanPhone = normalizePhone(phone);
  const cleanEmail = String(email || '').trim().toLowerCase();
  try {
    const { data, error } = await supabase.rpc('customer_check_account', {
      p_phone: cleanPhone,
      p_email: cleanEmail
    });
    if (!error && data && data.ok) {
      return { phoneExists: !!data.phoneExists, emailExists: !!data.emailExists };
    }
  } catch (e) {}
  return { phoneExists: false, emailExists: false };
}

async function sendRealEmailOtp(email, { shouldCreateUser = true, phone = '' } = {}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const mode = shouldCreateUser ? 'register' : 'forgot';
  const cleanPhone = phone ? normalizePhone(phone) : '';
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin)
    ? window.location.origin
    : 'https://bevibe.vn';
  const redirectTo = `${origin}/?auth_flow=${mode}`;
  try {
    writeJson(PENDING_FLOW_KEY, { mode, phone: cleanPhone, email: cleanEmail, at: Date.now() });
    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser,
        emailRedirectTo: redirectTo,
        ...(cleanPhone ? { data: { phone: cleanPhone } } : {})
      }
    });
    if (error) {
      return { ok: false, ...mapSupabaseAuthError(error, 'send') };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, ...mapSupabaseAuthError(err, 'send') };
  }
}

async function verifyRealEmailOtp(email, token, otpMode = 'register') {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanToken = String(token || '').replace(/\D/g, '');
  const typesToTry = otpMode === 'forgot'
    ? ['email', 'recovery', 'magiclink', 'signup']
    : ['email', 'signup', 'magiclink'];

  let lastError = null;
  for (const verifyType of typesToTry) {
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: verifyType
      });
      if (!error && data?.user) {
        return { ok: true, user: data.user, session: data.session };
      }
      lastError = error;
    } catch (err) {
      lastError = err;
    }
  }
  if (lastError) {
    console.warn('Supabase verifyOtp failed:', lastError?.code, lastError?.message);
  }
  return { ok: false, ...mapSupabaseAuthError(lastError, 'verify') };
}

async function completeVerifiedRegistration({ phone, name, email, password }) {
  const cleanPhone = normalizePhone(phone);
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim().slice(0, 80) || `Khách hàng ${cleanPhone.slice(-4)}`;

  const { data: updData, error: updErr } = await supabase.auth.updateUser({
    password,
    data: { full_name: cleanName, phone: cleanPhone, contact_email: cleanEmail }
  });
  if (updErr) {
    return { error: updErr.message || 'Không thể lưu mật khẩu tài khoản.' };
  }

  let syncedCustomer = null;
  try {
    const { data: syncRes } = await supabase.rpc('customer_sync_profile', {
      p_phone: cleanPhone,
      p_name: cleanName,
      p_email: cleanEmail,
      p_password: password
    });
    if (syncRes && syncRes.ok && syncRes.customer) {
      syncedCustomer = syncRes.customer;
    }
  } catch (e) {}

  if (!syncedCustomer) {
    try {
      const { data: regRes } = await supabase.rpc('customer_register', {
        p_phone: cleanPhone,
        p_name: cleanName,
        p_password: password,
        p_email: cleanEmail
      });
      if (regRes && regRes.ok && regRes.customer) syncedCustomer = regRes.customer;
    } catch (e) {}
  }

  const pwHash = await hashPassword(password);
  const safe = upsertLocalCustomer(
    syncedCustomer || {
      auth_user_id: updData?.user?.id,
      phone: cleanPhone,
      name: cleanName,
      email: cleanEmail
    },
    pwHash
  );
  return { customer: safe };
}

async function loginCustomerAccount({ identifier, password }) {
  const raw = String(identifier || '').trim();
  const isMail = raw.includes('@');
  const cleanPhone = isMail ? '' : normalizePhone(raw);
  const idArg = isMail ? raw.toLowerCase() : cleanPhone;

  // 1. If user typed Email, try Supabase Auth signInWithPassword directly
  if (isMail) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: idArg, password });
      if (!error && data?.user) {
        const baseCust = customerFromSupabaseUser(data.user);
        try {
          await supabase.rpc('customer_sync_profile', {
            p_phone: baseCust.phone,
            p_name: baseCust.name,
            p_email: baseCust.email,
            p_password: password
          });
        } catch (e) {}
        const pwHash = await hashPassword(password);
        const safe = upsertLocalCustomer(baseCust, pwHash);
        return { customer: safe };
      }
      if (error && !String(error.message || '').toLowerCase().includes('invalid login credentials')) {
        return { error: mapSupabaseAuthError(error, 'login').message };
      }
    } catch (e) {}
  }

  // 2. Verify Phone (or Email) + Password against public.customers RPC
  let rpcNotFound = false;
  try {
    const { data, error } = await supabase.rpc('customer_login', {
      p_identifier: idArg,
      p_password: password
    });
    if (!error && data) {
      if (data.ok && data.customer) {
        let authUid = data.customer.auth_user_id || '';
        // Silently open Supabase Auth session via stored email so Realtime cart sync works cross-device
        if (data.customer.email) {
          try {
            const { data: authRes } = await supabase.auth.signInWithPassword({
              email: data.customer.email,
              password
            });
            if (authRes?.user?.id) authUid = authRes.user.id;
          } catch (e) {}
        }
        const pwHash = await hashPassword(password);
        const safe = upsertLocalCustomer({ ...data.customer, ...(authUid ? { auth_user_id: authUid } : {}) }, pwHash);
        return { customer: safe };
      }
      if (data.wrongPassword) {
        return { error: data.error || 'Mật khẩu chưa chính xác. Vui lòng thử lại hoặc bấm "Quên mật khẩu?".' };
      }
      if (data.notFound) rpcNotFound = true;
    }
  } catch (e) {}

  // 3. Fallback local cache check
  const local = findLocalCustomer(idArg);
  if (local) {
    const ok = await verifyLocalPassword(local, password);
    if (!ok) {
      return { error: 'Mật khẩu chưa chính xác. Vui lòng thử lại hoặc bấm "Quên mật khẩu?".' };
    }
    const pwHash = await hashPassword(password);
    const safe = upsertLocalCustomer(local, pwHash);
    return { customer: safe };
  }

  return {
    notFound: true,
    error: rpcNotFound
      ? 'Số điện thoại này chưa có tài khoản tại beVIBE.'
      : 'Số điện thoại chưa được đăng ký hoặc mật khẩu chưa đúng.'
  };
}

async function resetVerifiedPassword({ email, newPassword }) {
  const { error: updErr } = await supabase.auth.updateUser({ password: newPassword });
  if (updErr) {
    return { error: updErr.message || 'Không thể cập nhật mật khẩu mới.' };
  }

  let cust = null;
  try {
    const { data } = await supabase.rpc('customer_reset_password_auth', {
      p_new_password: newPassword
    });
    if (data && data.ok && data.customer) cust = data.customer;
  } catch (e) {}

  if (!cust) {
    const { data: { user: sbUser } } = await supabase.auth.getUser();
    cust = customerFromSupabaseUser(sbUser) || findLocalCustomer(email) || { email };
  }
  const pwHash = await hashPassword(newPassword);
  const safe = upsertLocalCustomer(cust, pwHash);
  return { customer: safe };
}

export function initAccount(ctx) {
  const { shop, showToast, escapeHtml } = ctx;

  let backend = null;
  let backendPromise = null;
  let user = null;
  let ordersChannel = null;
  let cartChannel = null;
  let syncedCartUid = null;

  let currentView = 'login';
  let formError = '';
  let formSuccess = '';
  let showNotFoundCta = false;
  let showAlreadyExistsCta = false;
  let isSubmitting = false;

  const flow = {
    phone: '',
    email: '',
    otpDraft: '',
    otpMode: 'register',
    resendCountdown: 0,
    counselorCode: ''
  };
  let countdownTimer = null;

  function stopCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function startResendCooldown(seconds = 60) {
    stopCountdown();
    flow.resendCountdown = seconds;
    countdownTimer = setInterval(() => {
      if (flow.resendCountdown > 0) {
        flow.resendCountdown -= 1;
        const resendEl = body.querySelector('#ccOtpResendWrap');
        if (resendEl) {
          resendEl.innerHTML = flow.resendCountdown > 0
            ? `<span>Gửi lại mã sau <strong>${flow.resendCountdown}s</strong></span>`
            : `<button type="button" class="cc-link-gold" id="ccResendOtpBtn">Gửi lại mã xác minh</button>`;
          resendEl.querySelector('#ccResendOtpBtn')?.addEventListener('click', handleResendOtp);
        }
      } else {
        stopCountdown();
      }
    }, 1000);
  }

  async function handleResendOtp() {
    if (isSubmitting) return;
    resetAlerts();
    isSubmitting = true;
    render();
    const res = await sendRealEmailOtp(flow.email, {
      shouldCreateUser: flow.otpMode !== 'forgot',
      phone: flow.phone
    });
    isSubmitting = false;
    if (!res.ok) {
      formError = res.message;
      render();
      return;
    }
    startResendCooldown(60);
    formSuccess = `Đã gửi lại mã xác minh mới tới email ${flow.email}.`;
    render();
  }

  function stopOrdersRealtime() {
    if (ordersChannel) {
      try { supabase.removeChannel(ordersChannel); } catch (e) {}
      ordersChannel = null;
    }
  }

  function stopCartRealtime() {
    if (cartChannel) {
      try { supabase.removeChannel(cartChannel); } catch (e) {}
      cartChannel = null;
    }
    syncedCartUid = null;
  }

  async function startCartRealtime(authUid) {
    if (!authUid || syncedCartUid === authUid) return;
    stopCartRealtime();
    syncedCartUid = authUid;

    try {
      const { data } = await supabase
        .from('customer_carts')
        .select('items')
        .eq('user_id', authUid)
        .maybeSingle();
      if (data && Array.isArray(data.items) && typeof shop.applyRemoteCart === 'function') {
        shop.applyRemoteCart(data.items);
      }
    } catch (e) {}

    if (typeof shop.onCartChange === 'function') {
      shop.onCartChange((items) => {
        if (!syncedCartUid) return;
        supabase
          .from('customer_carts')
          .upsert({ user_id: syncedCartUid, items, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
          .then(() => {})
          .catch(() => {});
      });
    }

    try {
      cartChannel = supabase
        .channel(`bevibe-cart-${authUid}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'customer_carts',
          filter: `user_id=eq.${authUid}`
        }, (payload) => {
          const remoteItems = payload?.new?.items;
          if (Array.isArray(remoteItems) && typeof shop.applyRemoteCart === 'function') {
            shop.applyRemoteCart(remoteItems);
          }
        })
        .subscribe();
    } catch (e) {}
  }

  function loadBackend() {
    if (backend) return Promise.resolve(backend);
    if (!backendPromise) {
      backendPromise = (window.__bevibeAuthBackend
        ? Promise.resolve(window.__bevibeAuthBackend)
        : FIREBASE_CONFIG
          ? import('./account-firebase.js').then((m) => m.createFirebaseBackend(FIREBASE_CONFIG))
          : import('./account-supabase.js').then((m) => m.createSupabaseBackend())
      ).then((b) => { backend = b; return b; });
    }
    return backendPromise;
  }

  /* ---------------- Header button + menu ---------------- */
  const cartBtn = document.querySelector('.header-cart');
  let btn = document.getElementById('accountBtn');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'header-account';
    btn.id = 'accountBtn';
    btn.setAttribute('aria-haspopup', 'dialog');
    if (cartBtn) cartBtn.insertAdjacentElement('beforebegin', btn);
  }

  const mobBtn = document.getElementById('mobileAccountBtn');
  if (mobBtn) {
    mobBtn.addEventListener('click', () => {
      const closeMob = document.getElementById('mobileMenuClose');
      if (closeMob) closeMob.click();
      const customer = getCurrentCustomer();
      const counselor = getCurrentCounselor();
      const validCsl = isGrantedActiveCounselor(counselor) ? counselor : null;
      if (customer || validCsl || user) {
        toggleMenu();
      } else {
        openModal('login');
      }
    });
  }

  const menu = document.createElement('div');
  menu.className = 'acct-menu';
  menu.id = 'accountMenu';
  menu.hidden = true;
  document.body.appendChild(menu);

  function renderButton() {
    const customer = getCurrentCustomer();
    const rawCounselor = getCurrentCounselor();
    const counselor = isGrantedActiveCounselor(rawCounselor) ? rawCounselor : null;

    if (customer) {
      const initial = (customer.name || customer.phone || customer.email || '?').trim().charAt(0).toUpperCase();
      btn.innerHTML = `<span class="header-account-initial" style="background:#1F1F1F;color:#FCF9F2;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;font-size:0.8rem;font-weight:700;">${escapeHtml(initial)}</span>`;
      btn.classList.add('is-signed-in');
      btn.setAttribute('aria-label', customer.name || customer.phone);
      btn.setAttribute('title', `Tài khoản: ${customer.name || customer.phone}`);
      btn.setAttribute('aria-haspopup', 'menu');
    } else if (counselor) {
      btn.innerHTML = `<span style="font-size: 1.15rem; line-height: 1;">💎</span>`;
      btn.classList.add('is-signed-in');
      btn.setAttribute('aria-label', `Counselor: ${counselor.code} - ${counselor.name}`);
      btn.setAttribute('title', `Counselor: ${counselor.code} - ${counselor.name}`);
      btn.setAttribute('aria-haspopup', 'menu');
    } else if (user) {
      const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase();
      btn.innerHTML = user.photo
        ? `<img class="header-account-photo" src="${escapeHtml(user.photo)}" alt="" referrerpolicy="no-referrer">`
        : `<span class="header-account-initial" style="background:#1F1F1F;color:#FCF9F2;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;font-size:0.8rem;font-weight:700;">${escapeHtml(initial)}</span>`;
      btn.classList.add('is-signed-in');
      btn.setAttribute('aria-label', `${user.name || user.email}`);
      btn.setAttribute('aria-haspopup', 'menu');
    } else {
      btn.innerHTML = USER_ICON;
      btn.classList.remove('is-signed-in');
      btn.setAttribute('aria-label', 'Đăng nhập / Đăng ký tài khoản');
      btn.setAttribute('title', 'Đăng nhập / Đăng ký tài khoản beVIBE');
      btn.setAttribute('aria-haspopup', 'dialog');
    }
  }

  function resolveCustomerCounselor(customer, counselor) {
    if (!customer) {
      if (isGrantedActiveCounselor(counselor)) {
        return {
          ...counselor,
          couponCode: counselor.couponCode || counselor.coupon_code || '',
          couponDiscountPct: Number(counselor.couponDiscountPct || counselor.coupon_discount_pct) || 40
        };
      }
      return null;
    }

    const cleanPhone = normalizePhone(customer.phone || '');
    const cleanEmail = String(customer.email || '').trim().toLowerCase();
    const isOwner = (c) => isGrantedActiveCounselor(c) && (
      (cleanPhone && normalizePhone(c.phone || '') === cleanPhone)
      || (cleanEmail && String(c.email || '').trim().toLowerCase() === cleanEmail)
    );

    if (counselor && isOwner(counselor)) {
      return {
        ...counselor,
        couponCode: counselor.couponCode || counselor.coupon_code || '',
        couponDiscountPct: Number(counselor.couponDiscountPct || counselor.coupon_discount_pct) || 40
      };
    }

    const matched = getAllCounselors().find((c) => isOwner(c));
    if (matched) return matched;

    if (customer.is_counselor === true && customer.counselor_granted_by_admin === true && customer.counselor_code && customer.coupon_code) {
      return {
        code: customer.counselor_code,
        name: customer.name || '',
        phone: cleanPhone,
        email: cleanEmail,
        level: 'Tập sự ⭐',
        couponCode: customer.coupon_code,
        couponDiscountPct: Number(customer.coupon_discount_pct) || 40,
        active: true,
        grantedByAdmin: true
      };
    }
    return null;
  }

  function renderMenu() {
    const customer = getCurrentCustomer();
    const rawCounselor = getCurrentCounselor();
    const counselor = isGrantedActiveCounselor(rawCounselor) ? rawCounselor : null;

    if (customer) {
      const myCsl = resolveCustomerCounselor(customer, counselor);
      const coupon = myCsl && myCsl.active !== false && myCsl.couponCode ? myCsl.couponCode : '';
      const pct = (myCsl && myCsl.couponDiscountPct) || 40;
      menu.innerHTML = `
        <div class="acct-menu-head">
          <strong style="color: #0f2347; font-size: 0.95rem;">👤 ${escapeHtml(customer.name)}</strong>
          <small style="color: #64748b;">${escapeHtml(customer.phone ? formatDisplayPhone(customer.phone) : (customer.email || ''))}</small>
          ${myCsl && myCsl.code ? `<span style="display:inline-block;margin-top:4px;background:#fef3c7;color:#92400e;border:1px solid #fde68a;border-radius:4px;padding:2px 7px;font-size:0.74rem;font-weight:700;">💎 Counselor ${escapeHtml(myCsl.code)}</span>` : ''}
        </div>
        ${coupon ? `
          <button type="button" class="acct-menu-item" data-acct="copy-counselor-coupon" data-coupon="${escapeHtml(coupon)}" data-pct="${pct}" style="background:#fffbeb;border:1px dashed #f59e0b;border-radius:6px;margin:4px 8px;padding:8px 10px;width:calc(100% - 16px);text-align:left;color:#92400e;">
            <span style="display:block;font-size:0.76rem;">🎟️ Mã giảm ${pct}% của bạn (Bấm để sao chép)</span>
            <strong style="font-size:0.95rem;letter-spacing:0.6px;color:#b45309;">${escapeHtml(coupon)}</strong>
          </button>
          <button type="button" class="acct-menu-item" data-acct="counselor" style="font-weight: 600; color: #92400e;">
            <span>📊 Phân hệ Counselor (Dashboard)</span>
          </button>
        ` : ''}
        <button type="button" class="acct-menu-item" data-acct="orders" style="font-weight: 700; color: #3d6312;">
          <span>📦 Đơn hàng của tôi</span>
        </button>
        <button type="button" class="acct-menu-item" data-acct="cart">
          <span>🛍️ Giỏ hàng của tôi</span> <strong>(${shop.cartCount()})</strong>
        </button>
        <button type="button" class="acct-menu-item" data-acct="signout" style="color: #dc2626; font-weight: 600;">
          <span>🚪 Đăng xuất</span>
        </button>`;
      menu.hidden = false;
      return;
    }

    if (counselor) {
      const coupon = counselor.couponCode || counselor.coupon_code || `BV40-${String(counselor.code || '').replace(/[^A-Za-z0-9]/g, '')}`;
      const pct = Number(counselor.couponDiscountPct || counselor.coupon_discount_pct) || 40;
      menu.innerHTML = `
        <div class="acct-menu-head">
          <strong style="color: #d97706; display: flex; align-items: center; gap: 4px;">💎 Counselor ${escapeHtml(counselor.code)}</strong>
          <small>${escapeHtml(counselor.name)} · ${escapeHtml(counselor.level)}</small>
        </div>
        ${coupon ? `
          <button type="button" class="acct-menu-item" data-acct="copy-counselor-coupon" data-coupon="${escapeHtml(coupon)}" data-pct="${pct}" style="background:#fffbeb;border:1px dashed #f59e0b;border-radius:6px;margin:4px 8px;padding:8px 10px;width:calc(100% - 16px);text-align:left;color:#92400e;">
            <span style="display:block;font-size:0.76rem;">🎟️ Mã giảm ${pct}% của bạn (Copy)</span>
            <strong style="font-size:0.95rem;letter-spacing:0.6px;color:#b45309;">${escapeHtml(coupon)}</strong>
          </button>
        ` : ''}
        <button type="button" class="acct-menu-item" data-acct="counselor">Phân hệ Counselor (Dashboard)</button>
        <button type="button" class="acct-menu-item" data-acct="cart">Giỏ hàng của tôi <span>(${shop.cartCount()})</span></button>
        <button type="button" class="acct-menu-item" data-acct="signout" style="color: #dc2626; font-weight: 600;">Đăng xuất</button>`;
      menu.hidden = false;
      return;
    }

    if (user) {
      menu.innerHTML = `
        <div class="acct-menu-head">
          <strong style="color: #0f2347;">${escapeHtml(user.name || 'Tài khoản')}</strong>
          <small style="color: #64748b;">${escapeHtml(user.email || '')}</small>
        </div>
        <button type="button" class="acct-menu-item" data-acct="cart">Giỏ hàng của tôi <span>(${shop.cartCount()})</span></button>
        <button type="button" class="acct-menu-item" data-acct="signout" style="color: #dc2626; font-weight: 600;">Đăng xuất</button>`;
      menu.hidden = false;
      return;
    }

    menu.hidden = true;
  }

  function positionMenu() {
    const r = btn.getBoundingClientRect();
    menu.style.top = `${r.bottom + 10}px`;
    menu.style.right = `${Math.max(12, window.innerWidth - r.right - 8)}px`;
  }

  function toggleMenu(open) {
    const show = open != null ? open : menu.hidden;
    if (show) { renderMenu(); positionMenu(); }
    menu.hidden = !show;
    btn.setAttribute('aria-expanded', String(show));
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const customer = getCurrentCustomer();
    const counselor = getCurrentCounselor();
    const validCsl = isGrantedActiveCounselor(counselor) ? counselor : null;
    if (customer || validCsl || user) {
      toggleMenu();
    } else {
      openModal('login');
    }
  });

  menu.addEventListener('click', async (e) => {
    const item = e.target.closest('[data-acct]');
    if (!item) return;
    toggleMenu(false);
    const action = item.getAttribute('data-acct');
    if (action === 'copy-counselor-coupon') {
      const code = item.getAttribute('data-coupon') || '';
      const pct = item.getAttribute('data-pct') || '40';
      if (code && navigator.clipboard) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      showToast(`Đã sao chép mã giảm ${pct}%: ${code} ✓`);
      return;
    }
    if (action === 'counselor-register') {
      openModal('counselor-register');
      return;
    }
    if (action === 'counselor') {
      window.location.hash = '/counselor';
      return;
    }
    if (action === 'orders') {
      openModal('orders');
      return;
    }
    if (action === 'cart') {
      shop.openCart();
      return;
    }
    if (action === 'signout') signOutAll();
  });

  async function signOutAll() {
    stopCartRealtime();
    stopOrdersRealtime();
    clearCounselorSession();
    if (getCurrentCustomer()) shop.switchAccount(null);
    setCurrentCustomer(null);
    user = null;
    try { await supabase.auth.signOut(); } catch (e) {}
    if (backend) { try { await backend.signOut(); } catch (err) {} }
    renderButton();
    showToast('Bạn đã đăng xuất tài khoản ✓');
    if (window.location.hash === '#/counselor') window.location.hash = '#';
  }
  if (typeof window !== 'undefined') window.__bevibeSignOut = signOutAll;

  function useCustomer(c, remember = true) {
    const existingCsl = getCurrentCounselor();
    if (existingCsl) {
      const cp = normalizePhone(c.phone || '');
      const ce = String(c.email || '').trim().toLowerCase();
      const op = normalizePhone(existingCsl.phone || '');
      const oe = String(existingCsl.email || '').trim().toLowerCase();
      if (!((cp && op && cp === op) || (ce && oe && ce === oe))) {
        clearCounselorSession();
      }
    }
    setCurrentCustomer(c, remember);
    shop.switchAccount(`cust-${c.id}`);
    shop.setCustomerDefaults({ name: c.name, email: c.email || '', phone: c.phone || '' });
    if (c.auth_user_id) {
      startCartRealtime(c.auth_user_id);
    }
    syncMyCounselorFromSupabase(c).then((csl) => {
      if (csl) {
        setCounselorSession(csl);
      } else if (getCurrentCounselor()) {
        clearCounselorSession();
      }
      renderButton();
      if (!menu.hidden) renderMenu();
    }).catch(() => {});
  }

  document.addEventListener('click', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) toggleMenu(false);
  });
  window.addEventListener('resize', () => { if (!menu.hidden) positionMenu(); });

  /* ---------------- Slide-over Auth Drawer ---------------- */
  let modal = document.getElementById('accountModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'acct-overlay';
    modal.id = 'accountModal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
      <div class="acct-backdrop" data-acct-close></div>
      <div class="acct-dialog">
        <button type="button" class="acct-x" data-acct-close aria-label="Đóng">&times;</button>
        <div class="acct-body" id="acctBody"></div>
      </div>`;
    document.body.appendChild(modal);
  }
  const body = modal.querySelector('#acctBody');

  function renderAlertHtml() {
    if (formError) {
      return `
        <div class="cm-auth-alert-err" role="alert">
          <div>${escapeHtml(formError)}</div>
          ${showNotFoundCta ? `<button type="button" class="cc-inline-action" data-goto-register>Tạo tài khoản ngay với số này →</button>` : ''}
          ${showAlreadyExistsCta ? `<button type="button" class="cc-inline-action" data-goto-login>Đăng nhập ngay →</button>` : ''}
        </div>`;
    }
    if (formSuccess) {
      return `<div class="cm-auth-alert-ok" role="status">${escapeHtml(formSuccess)}</div>`;
    }
    return '';
  }

  function render() {
    const dialog = modal.querySelector('.acct-dialog');
    if (dialog) dialog.classList.toggle('is-orders-view', currentView === 'orders');

    let contentHtml = '';
    const rememberedPhone = (() => {
      try { return localStorage.getItem(STORAGE_REMEMBERED_PHONE) || ''; } catch (e) { return ''; }
    })();
    const prefillPhone = flow.phone || rememberedPhone;

    if (currentView === 'register') {
      // ================= BƯỚC 1 ĐĂNG KÝ (SĐT + EMAIL NHẬN OTP 0Đ) =================
      contentHtml = `
        <div class="cc-topbar">
          <button type="button" class="cc-back-btn" data-view="login" aria-label="Quay lại">
            ${BACK_ARROW_ICON}
          </button>
          <span class="cc-top-title">Đăng ký</span>
        </div>

        <h2 class="cc-heading is-tight">Xin hãy nhập số điện thoại và email. beVIBE sẽ gửi mã xác minh vào email của bạn.</h2>

        ${renderAlertHtml()}

        <form id="ccRegisterPhoneForm" class="cc-form" novalidate>
          <div class="cc-field">
            <span class="cc-field-icon">${PHONE_ICON}</span>
            <input type="tel" name="phone" class="cc-input" placeholder="Nhập số điện thoại" inputmode="tel" autocomplete="tel" value="${escapeHtml(flow.phone)}" required autofocus>
          </div>

          <div class="cc-field">
            <span class="cc-field-icon">${MAIL_ICON}</span>
            <input type="email" name="email" class="cc-input" placeholder="Nhập email nhận mã xác minh" autocomplete="email" value="${escapeHtml(flow.email)}" required>
          </div>

          <button type="submit" class="cc-btn-dark" style="margin-top: 8px;" ${isSubmitting ? 'disabled' : ''}>
            ${isSubmitting ? 'Đang gửi mã về Email...' : 'GỬI MÃ XÁC MINH'}
          </button>
        </form>
      `;
    } else if (currentView === 'register-otp' || currentView === 'forgot-otp') {
      // ================= BƯỚC 2: NHẬP MÃ OTP 6 SỐ GỬI VỀ EMAIL =================
      const isForgot = currentView === 'forgot-otp';
      const backTarget = isForgot ? 'forgot' : 'register';
      const titleText = isForgot ? 'Xác minh khôi phục mật khẩu' : 'Xác minh Email';
      const resendHtml = flow.resendCountdown > 0
        ? `<span>Gửi lại mã sau <strong>${flow.resendCountdown}s</strong></span>`
        : `<button type="button" class="cc-link-gold" id="ccResendOtpBtn">Gửi lại mã xác minh</button>`;

      contentHtml = `
        <div class="cc-topbar">
          <button type="button" class="cc-back-btn" data-view="${backTarget}" aria-label="Quay lại">
            ${BACK_ARROW_ICON}
          </button>
          <span class="cc-top-title">${titleText}</span>
        </div>

        <h2 class="cc-heading">Nhập mã xác minh</h2>
        <p class="cc-subtext" style="margin-bottom: 24px;">
          beVIBE đã gửi mã xác minh đến email <strong>${escapeHtml(flow.email)}</strong>. Vui lòng nhập mã số mới nhất trong hộp thư (kiểm tra cả mục Spam/Quảng cáo).
        </p>

        ${renderAlertHtml()}

        <form id="ccOtpForm" class="cc-form" novalidate>
          <input type="text" name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" class="cc-otp-single" placeholder="Nhập mã xác minh (6–8 chữ số)" value="${escapeHtml(flow.otpDraft || '')}" required autofocus>

          <button type="submit" class="cc-btn-dark" style="margin-top: 6px;" ${isSubmitting ? 'disabled' : ''}>
            ${isSubmitting ? 'Đang xác minh...' : 'XÁC NHẬN'}
          </button>

          <div class="cc-otp-resend-row">
            <span>Không thấy email?</span>
            <div id="ccOtpResendWrap">${resendHtml}</div>
          </div>
        </form>
      `;
    } else if (currentView === 'register-setup') {
      // ================= BƯỚC 3 ĐĂNG KÝ: HOÀN TẤT HỒ SƠ & MẬT KHẨU =================
      contentHtml = `
        <div class="cc-topbar">
          <button type="button" class="cc-back-btn" data-view="register" aria-label="Quay lại">
            ${BACK_ARROW_ICON}
          </button>
          <span class="cc-top-title">Hoàn tất tài khoản</span>
        </div>

        <h2 class="cc-heading">Tạo mật khẩu &amp; hồ sơ.</h2>
        <p class="cc-subtext" style="margin-bottom: 26px;">
          SĐT: <strong>${escapeHtml(formatDisplayPhone(flow.phone))}</strong> · Email đã xác minh: <strong>${escapeHtml(flow.email)}</strong>
        </p>

        ${renderAlertHtml()}

        <form id="ccRegisterSetupForm" class="cc-form" novalidate>
          <div class="cc-field">
            <span class="cc-field-icon">${PROFILE_ICON}</span>
            <input type="text" name="name" class="cc-input" placeholder="Họ và tên của bạn" autocomplete="name" required autofocus>
          </div>

          <div class="cc-field">
            <span class="cc-field-icon">${LOCK_ICON}</span>
            <input type="password" name="password" class="cc-input" placeholder="Tạo mật khẩu (tối thiểu 6 ký tự)" minlength="6" autocomplete="new-password" required>
            <button type="button" class="cc-pw-toggle" data-toggle-pw aria-label="Hiện/ẩn mật khẩu">${EYE_OPEN_ICON}</button>
          </div>

          <div class="cc-field" style="margin-bottom: 18px;">
            <span class="cc-field-icon">${LOCK_ICON}</span>
            <input type="password" name="confirmPassword" class="cc-input" placeholder="Nhập lại mật khẩu" minlength="6" autocomplete="new-password" required>
            <button type="button" class="cc-pw-toggle" data-toggle-pw aria-label="Hiện/ẩn mật khẩu">${EYE_OPEN_ICON}</button>
          </div>

          <label class="cc-remember" style="margin-bottom: 20px; align-items:flex-start;">
            <input type="checkbox" name="asCounselor" style="margin-top:2px;">
            <span style="line-height:1.4;">Đăng ký đồng thời trở thành <strong>Counselor beVIBE</strong> <small style="display:block;color:#b45309;font-weight:600;">Nhận ngay mã giảm giá 40% độc quyền cho đơn hàng</small></span>
          </label>

          <button type="submit" class="cc-btn-dark" ${isSubmitting ? 'disabled' : ''}>
            ${isSubmitting ? 'Đang hoàn tất...' : 'HOÀN TẤT ĐĂNG KÝ'}
          </button>
        </form>
      `;
    } else if (currentView === 'forgot') {
      // ================= QUÊN MẬT KHẨU BƯỚC 1 (NHẬP EMAIL NHẬN OTP 0Đ) =================
      contentHtml = `
        <div class="cc-topbar">
          <button type="button" class="cc-back-btn" data-view="login" aria-label="Quay lại">
            ${BACK_ARROW_ICON}
          </button>
          <span class="cc-top-title">Quên mật khẩu</span>
        </div>

        <h2 class="cc-heading">Khôi phục mật khẩu.</h2>
        <p class="cc-subtext">Xin hãy nhập email bạn đã dùng khi đăng ký. beVIBE sẽ gửi mã xác minh 6 số vào email để bạn đặt lại mật khẩu mới.</p>

        ${renderAlertHtml()}

        <form id="ccForgotForm" class="cc-form" novalidate>
          <div class="cc-field">
            <span class="cc-field-icon">${MAIL_ICON}</span>
            <input type="email" name="email" class="cc-input" placeholder="Nhập email đã đăng ký" autocomplete="email" value="${escapeHtml(flow.email)}" required autofocus>
          </div>

          <button type="submit" class="cc-btn-dark" style="margin-top: 8px;" ${isSubmitting ? 'disabled' : ''}>
            ${isSubmitting ? 'Đang gửi mã về Email...' : 'GỬI MÃ XÁC MINH'}
          </button>
        </form>
      `;
    } else if (currentView === 'forgot-reset') {
      // ================= QUÊN MẬT KHẨU BƯỚC 3: ĐẶT MẬT KHẨU MỚI =================
      contentHtml = `
        <div class="cc-topbar">
          <button type="button" class="cc-back-btn" data-view="login" aria-label="Quay lại">
            ${BACK_ARROW_ICON}
          </button>
          <span class="cc-top-title">Đặt lại mật khẩu</span>
        </div>

        <h2 class="cc-heading">Tạo mật khẩu mới.</h2>
        <p class="cc-subtext" style="margin-bottom: 28px;">
          Đặt mật khẩu mới cho tài khoản <strong>${escapeHtml(flow.email)}</strong>.
        </p>

        ${renderAlertHtml()}

        <form id="ccForgotResetForm" class="cc-form" novalidate>
          <div class="cc-field">
            <span class="cc-field-icon">${LOCK_ICON}</span>
            <input type="password" name="password" class="cc-input" placeholder="Mật khẩu mới (tối thiểu 6 ký tự)" minlength="6" autocomplete="new-password" required autofocus>
            <button type="button" class="cc-pw-toggle" data-toggle-pw aria-label="Hiện/ẩn mật khẩu">${EYE_OPEN_ICON}</button>
          </div>

          <div class="cc-field" style="margin-bottom: 26px;">
            <span class="cc-field-icon">${LOCK_ICON}</span>
            <input type="password" name="confirmPassword" class="cc-input" placeholder="Xác nhận mật khẩu mới" minlength="6" autocomplete="new-password" required>
            <button type="button" class="cc-pw-toggle" data-toggle-pw aria-label="Hiện/ẩn mật khẩu">${EYE_OPEN_ICON}</button>
          </div>

          <button type="submit" class="cc-btn-dark" ${isSubmitting ? 'disabled' : ''}>
            ${isSubmitting ? 'Đang cập nhật...' : 'CẬP NHẬT MẬT KHẨU'}
          </button>
        </form>
      `;
    } else if (currentView === 'counselor') {
      const curCust = getCurrentCustomer();
      const myCsl = curCust ? resolveCustomerCounselor(curCust, getCurrentCounselor()) : getCurrentCounselor();
      contentHtml = `
        <div class="cc-topbar">
          <button type="button" class="cc-back-btn" data-view="login" aria-label="Quay lại">
            ${BACK_ARROW_ICON}
          </button>
          <span class="cc-top-title">Counselor beVIBE</span>
        </div>

        <h2 class="cc-heading">Đăng nhập Tư vấn viên.</h2>
        <p class="cc-subtext">Nhập mã Counselor (BVxxxxxx) và số điện thoại đã đăng ký để truy cập phân hệ đại lý.</p>

        ${renderAlertHtml()}

        <form id="ccCounselorForm" class="cc-form" novalidate>
          <div class="cc-field">
            <span class="cc-field-icon">${CODE_ICON}</span>
            <input type="text" name="code" class="cc-input" placeholder="Mã Counselor (vd: BV0001)" value="${escapeHtml(flow.counselorCode || (myCsl?.code || ''))}" required autofocus>
          </div>

          <div class="cc-field" style="margin-bottom: 26px;">
            <span class="cc-field-icon">${PHONE_ICON}</span>
            <input type="tel" name="phone" class="cc-input" placeholder="Số điện thoại đã đăng ký" inputmode="tel" value="${escapeHtml(curCust?.phone || '')}" required>
          </div>

          <button type="submit" class="cc-btn-dark">ĐĂNG NHẬP COUNSELOR</button>
        </form>

        <p class="cc-subtext" style="margin-top: 22px; text-align: center;">
          Mã Counselor &amp; mã giảm giá được Admin beVIBE cấp theo SĐT/Email tài khoản của bạn.
        </p>
      `;
    } else if (currentView === 'counselor-register') {
      const curCust = getCurrentCustomer();
      contentHtml = `
        <div class="cc-topbar">
          <button type="button" class="cc-back-btn" data-view="${curCust ? 'orders' : 'counselor'}" aria-label="Quay lại">
            ${BACK_ARROW_ICON}
          </button>
          <span class="cc-top-title">Đăng ký Counselor</span>
        </div>

        <h2 class="cc-heading">Trở thành Counselor beVIBE.</h2>
        <p class="cc-subtext" style="margin-bottom: 22px;">
          Sau khi đăng ký, tài khoản của bạn sẽ được cấp <strong>1 mã giảm giá 40% riêng biệt</strong> để áp dụng khi đặt hàng và đồng bộ lên hệ thống quản trị beVIBE.
        </p>

        ${renderAlertHtml()}

        <form id="ccCounselorRegisterForm" class="cc-form" novalidate>
          <div class="cc-field">
            <span class="cc-field-icon">${PROFILE_ICON}</span>
            <input type="text" name="name" class="cc-input" placeholder="Họ và tên *" value="${escapeHtml(curCust?.name || '')}" required autofocus>
          </div>

          <div class="cc-field">
            <span class="cc-field-icon">${PHONE_ICON}</span>
            <input type="tel" name="phone" class="cc-input" placeholder="Số điện thoại *" inputmode="tel" value="${escapeHtml(curCust?.phone || prefillPhone)}" required>
          </div>

          <div class="cc-field">
            <span class="cc-field-icon">${MAIL_ICON}</span>
            <input type="email" name="email" class="cc-input" placeholder="Email liên hệ" value="${escapeHtml(curCust?.email || flow.email)}" autocomplete="email">
          </div>

          <div class="cc-field" style="margin-bottom: 24px;">
            <span class="cc-field-icon">${CODE_ICON}</span>
            <input type="text" name="region" class="cc-input" placeholder="Khu vực / Tỉnh thành (vd: Hà Nội)" value="${escapeHtml(flow.counselorRegion || 'Toàn quốc')}">
          </div>

          <button type="submit" class="cc-btn-dark" ${isSubmitting ? 'disabled' : ''}>
            ${isSubmitting ? 'Đang tạo mã Counselor...' : 'ĐĂNG KÝ & NHẬN MÃ GIẢM 40%'}
          </button>
        </form>
      `;
    } else if (currentView === 'counselor-card') {
      const csl = flow.registeredCounselor || resolveCustomerCounselor(getCurrentCustomer(), getCurrentCounselor()) || {};
      const coupon = csl.couponCode || '';
      const pct = Number(csl.couponDiscountPct) || 40;
      contentHtml = `
        <div class="cc-topbar">
          <span class="cc-top-title">Thẻ Counselor &amp; Mã giảm ${pct}%</span>
        </div>

        <h2 class="cc-heading">Chúc mừng ${escapeHtml(csl.name || 'bạn')}!</h2>
        <p class="cc-subtext" style="margin-bottom: 18px;">
          Bạn đã trở thành Counselor chính thức của beVIBE. Hãy dùng mã giảm giá riêng bên dưới ở giỏ hàng để được giảm <strong>${pct}%</strong> và tự động ghi nhận doanh số Counselor.
        </p>

        <div style="background:#fffbeb;border:2px solid #f59e0b;border-radius:10px;padding:18px;margin-bottom:20px;text-align:center;">
          <div style="font-size:0.82rem;color:#78350f;font-weight:600;margin-bottom:4px;">MÃ COUNSELOR CỦA BẠN</div>
          <div style="font-size:1.1rem;font-weight:800;color:#0f2347;letter-spacing:0.8px;margin-bottom:14px;">${escapeHtml(csl.code || '')}</div>
          <div style="font-size:0.82rem;color:#92400e;font-weight:700;margin-bottom:6px;">🎟️ MÃ GIẢM GIÁ ${pct}% ĐỘC QUYỀN</div>
          <div style="background:#fef08a;color:#854d0e;font-size:1.35rem;font-weight:800;letter-spacing:1.2px;padding:10px 14px;border-radius:8px;border:1px dashed #d97706;margin-bottom:12px;">
            ${escapeHtml(coupon)}
          </div>
          <button type="button" class="cc-btn-outline" id="btnCopyCoupon40" data-coupon="${escapeHtml(coupon)}" style="border-color:#d97706;color:#92400e;font-weight:700;">
            📋 Sao chép mã giảm giá ${pct}%
          </button>
        </div>

        <div style="display:grid;gap:10px;">
          <button type="button" class="cc-btn-dark" id="btnGoShopCoupon40">🛒 ÁP MÃ &amp; ĐẶT ĐƠN NGAY</button>
          <button type="button" class="cc-btn-outline" id="btnGoCounselorPortal">📊 Mở Phân hệ Counselor</button>
        </div>
      `;
    } else if (currentView === 'orders') {
      contentHtml = `
        <div class="acct-orders-header" style="padding-right: 36px;">
          <div>
            <h2 class="acct-orders-title">📦 Đơn hàng của tôi</h2>
            <p class="acct-orders-subtitle">Cập nhật trạng thái đơn hàng theo thời gian thực tại beVIBE</p>
          </div>
          <button type="button" class="acct-orders-refresh" id="btnRefreshOrders">
            <span>🔄 Làm mới</span>
          </button>
        </div>

        <div id="acctOrdersList">
          <div style="text-align:center; padding:30px; color:#6b7280;">
            <div style="width:28px; height:28px; border:2.5px solid #e5e7eb; border-top-color:#3d6312; border-radius:50%; animation:spin 0.8s linear infinite; margin:0 auto 10px;"></div>
            Đang tải dữ liệu đơn hàng…
          </div>
        </div>
      `;
    } else {
      // ================= VIEW MẶC ĐỊNH: ĐĂNG NHẬP (GIỐNG ẢNH 1) =================
      contentHtml = `
        <div class="cc-topbar">
          <span class="cc-top-title">Đăng nhập</span>
        </div>

        <h2 class="cc-heading">beVIBE chào bạn trở lại.</h2>
        <p class="cc-subtext">
          Bạn chưa có tài khoản? <button type="button" class="cc-link-gold" data-view="register">Tạo tài khoản</button>
        </p>

        ${renderAlertHtml()}

        <form id="ccLoginForm" class="cc-form" autocomplete="on" novalidate>
          <div class="cc-field">
            <span class="cc-field-icon">${PHONE_ICON}</span>
            <input type="text" name="identifier" class="cc-input" placeholder="Nhập số điện thoại" inputmode="tel" autocomplete="username" value="${escapeHtml(prefillPhone)}" required autofocus>
          </div>

          <div class="cc-field" style="margin-bottom: 18px;">
            <span class="cc-field-icon">${LOCK_ICON}</span>
            <input type="password" name="password" class="cc-input" placeholder="Nhập mật khẩu" autocomplete="current-password" required>
            <button type="button" class="cc-pw-toggle" data-toggle-pw aria-label="Hiện/ẩn mật khẩu">
              ${EYE_OPEN_ICON}
            </button>
          </div>

          <div class="cc-forgot-row">
            <button type="button" class="cc-forgot-link" data-view="forgot">Quên mật khẩu?</button>
          </div>

          <label class="cc-remember">
            <input type="checkbox" name="remember" checked>
            <span>Ghi nhớ mật khẩu cho lần sau</span>
          </label>

          <button type="submit" class="cc-btn-dark" ${isSubmitting ? 'disabled' : ''}>
            ${isSubmitting ? 'Đang đăng nhập...' : 'ĐĂNG NHẬP'}
          </button>
        </form>
      `;
    }

    body.innerHTML = contentHtml;
    bindModalEvents();
    if (currentView === 'orders') {
      loadAndRenderOrders(modal, true);
    }
  }

  function isRealCustomerOrder(o) {
    if (!o) return false;
    const t = String(o.order_type || '').toLowerCase();
    if (t.includes('đăng nhập') || t.includes('đăng ký')) return false;
    return !!(o.code || Number(o.total ?? o.total_amount ?? 0) > 0 || t.includes('đơn'));
  }

  function extractOrderSummaryText(o) {
    const note = String(o?.note || '').trim();
    const detailIdx = note.indexOf('Chi tiết:');
    if (detailIdx >= 0) {
      return note.slice(detailIdx + 9).trim();
    }
    const collab = String(o?.collaboration_need || '').trim();
    if (collab) return collab;
    return note || 'Sản phẩm trong đơn hàng';
  }

  function orderDedupKey(o) {
    if (o?.code) return String(o.code).trim();
    if (o?.id) return `sb-${o.id}`;
    const dt = String(o?.created_at || o?.createdAt || '').slice(0, 19);
    const amt = Number(o?.total ?? o?.total_amount ?? 0);
    return `row-${dt}-${amt}`;
  }

  function renderOrderCardHtml(order) {
    const status = order.status || order.order_status || 'cho_xac_nhan';
    const isCancelled = status === 'da_huy';
    const activeStep = getOrderActiveStep(status);
    const timeline = order.timeline || [];

    const stepTimes = {
      1: findTimelineTime(timeline, ['cho_xac_nhan', 'khong_lien_lac']) || (order.created_at || order.createdAt ? (() => { const d = new Date(order.created_at || order.createdAt); const pad = (n) => String(n).padStart(2, '0'); return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; })() : ''),
      2: findTimelineTime(timeline, ['da_xac_nhan']),
      3: findTimelineTime(timeline, ['dang_dong_goi', 'cho_giao']),
      4: findTimelineTime(timeline, ['shop_dang_giao', 'da_gui_van_chuyen', 'dang_giao_grab']),
      5: findTimelineTime(timeline, ['giao_thanh_cong'])
    };

    const progressPct = activeStep >= 5 ? 100 : (activeStep - 1) * 25;
    const phone = order.phone || '';
    const displayCode = order.code || (order.id ? `DH-${order.id}` : 'MỚI');
    const trackUrl = `/tra-cuu-don.html?code=${encodeURIComponent(displayCode)}&phone=${encodeURIComponent(phone)}`;
    const zaloUrl = 'https://zalo.me/0338282112';
    const items = Array.isArray(order.items) ? order.items : [];
    const totalAmt = Number(order.total ?? order.total_amount ?? 0);
    const subAmt = Number(order.subtotal) || totalAmt;
    const shipFee = Number(order.shipping_fee) || 0;
    const discountAmt = Number(order.discount) || 0;
    const shipLabel = shipFee > 0 ? formatVnd(shipFee) : (subAmt >= 500000 ? 'Miễn phí' : 'Báo khi xác nhận');
    const fallbackSummary = extractOrderSummaryText(order);

    return `
      <div class="acct-order-card">
        <div class="acct-order-top">
          <div class="acct-order-meta">
            <span class="acct-order-code">#${escapeHtml(displayCode)}</span>
            <span class="acct-order-date">📅 ${formatDateTime(order.created_at || order.createdAt)}</span>
          </div>
          <span class="acct-order-badge badge-${status}">
            ${ORDER_STATUS_LABELS[status] || status}
          </span>
        </div>

        ${(order.customer_name || order.shipping_address) ? `
          <div style="font-size:0.82rem; color:#4b5563; margin-bottom:8px; line-height:1.45;">
            ${order.customer_name ? `<span>👤 <strong>${escapeHtml(order.customer_name)}</strong>${phone ? ` · ${escapeHtml(phone)}` : ''}</span>` : ''}
            ${order.shipping_address ? `<div style="margin-top:2px;">📍 ${escapeHtml(order.shipping_address)}</div>` : ''}
          </div>
        ` : ''}

        ${isCancelled ? `
          <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:6px; padding:10px 14px; color:#b91c1c; font-size:0.88rem; margin:10px 0;">
            ⚠️ Đơn hàng đã được hủy. Bấm nút Zalo bên dưới nếu bạn cần hỗ trợ thêm.
          </div>
        ` : `
          <div class="acct-stepper-wrap">
            <div class="acct-stepper">
              <div class="acct-step-line">
                <div class="acct-step-line-fill" style="width: ${progressPct}%;"></div>
              </div>
              ${STAGE_STEPS.map((s) => {
                const isPassed = activeStep > s.step;
                const isCurrent = activeStep === s.step;
                const cls = isPassed ? 'is-completed' : (isCurrent ? 'is-active' : '');
                const time = stepTimes[s.step];
                return `
                  <div class="acct-step-item ${cls}">
                    <div class="acct-step-node">${isPassed ? '✓' : s.step}</div>
                    <span class="acct-step-name">${s.title}</span>
                    ${time ? `<span class="acct-step-time">${time}</span>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `}

        <div class="acct-order-details">
          ${items.length ? items.map((it) => `
            <div class="acct-order-item-line">
              <span><strong>${escapeHtml(it.name || 'Sản phẩm')}</strong> <small style="color:#6b7280;">× ${it.qty || 1}</small></span>
              <span>${formatVnd((it.price || it.unit_price || 0) * (it.qty || 1))}</span>
            </div>
          `).join('') : `
            <div class="acct-order-item-line">
              <span><strong>${escapeHtml(fallbackSummary)}</strong></span>
              <span>${formatVnd(totalAmt)}</span>
            </div>
          `}
          ${discountAmt > 0 ? `
            <div style="display:flex; justify-content:space-between; font-size:0.83rem; color:#15803d; padding-top:4px; border-top:1px dashed #f3f4f6;">
              <span>Giảm giá:</span>
              <strong>-${formatVnd(discountAmt)}</strong>
            </div>
          ` : ''}
          <div style="display:flex; justify-content:space-between; font-size:0.83rem; color:#6b7280; padding-top:4px; border-top:1px dashed #f3f4f6;">
              <span>Phí vận chuyển:</span>
              <strong style="color:#3d6312;">${shipLabel}</strong>
            </div>
          ${order.carrier ? `
            <div style="font-size:0.82rem; color:#4b5563; padding-top:6px; border-top:1px dashed #f3f4f6;">
              🚚 Vận chuyển: <strong>${escapeHtml(order.carrier)}</strong> ${order.tracking_code ? `(Mã: ${escapeHtml(order.tracking_code)})` : ''}
            </div>
          ` : ''}
          ${order.shipper_name ? `
            <div style="font-size:0.82rem; color:#4b5563; padding-top:6px; border-top:1px dashed #f3f4f6;">
              🛵 Shipper: <strong>${escapeHtml(order.shipper_name)}</strong> ${order.shipper_phone ? `(${escapeHtml(order.shipper_phone)})` : ''}
            </div>
          ` : ''}
        </div>

        <div class="acct-order-bottom">
          <div class="acct-order-total">
            <span>Tổng thanh toán: <strong>${formatVnd(totalAmt)}</strong></span>
            <small style="color:#6b7280; margin-left:6px;">(${order.pay_method === 'bank' ? 'Chuyển khoản' : 'COD'})</small>
          </div>
          <div class="acct-order-btns">
            ${status === 'giao_thanh_cong' ? `
              <a href="/doi-tra.html?code=${encodeURIComponent(displayCode)}&phone=${encodeURIComponent(phone)}" class="btn-acct-return" style="display:inline-flex;align-items:center;gap:4px;padding:6px 12px;background:#fef3c7;color:#92400e;border:1px solid #fde68a;border-radius:6px;font-size:0.8rem;font-weight:600;text-decoration:none;">
                🔄 Đổi / Trả hàng
              </a>
            ` : ''}
            <a href="${trackUrl}" target="_blank" class="btn-acct-track">
              🔍 Chi tiết hành trình ↗
            </a>
            <a href="${zaloUrl}" target="_blank" rel="noopener noreferrer" class="btn-acct-zalo" data-copy-zalo="${escapeHtml(displayCode)}">
              💬 Nhắn Zalo
            </a>
          </div>
        </div>
      </div>
    `;
  }

  async function loadAndRenderOrders(container, subscribeRealtime = false) {
    const listEl = container.querySelector('#acctOrdersList');
    if (!listEl) return;

    const customer = getCurrentCustomer() || user || {};
    const email = (customer.email || '').trim().toLowerCase();
    const phone = normalizePhone(customer.phone || '');

    const savedOrders = readJson('bevibe_customer_orders_v1', []);
    const ordersMap = new Map();

    if (phone || email) {
      try {
        const { data: dbOrders, error: rpcErr } = await supabase.rpc('get_customer_orders', {
          p_phone: phone,
          p_email: email
        });
        if (!rpcErr && Array.isArray(dbOrders)) {
          dbOrders.filter(isRealCustomerOrder).forEach((o) => {
            ordersMap.set(orderDedupKey(o), o);
          });
        }
      } catch (e) {
        console.warn('RPC get_customer_orders notice:', e);
      }

      // Truy van bo sung bang orders de bo sung thong tin san pham (collaboration_need/note) va don cu co code = null
      try {
        const orFilters = [];
        if (phone) {
          orFilters.push(`phone.eq.${phone}`);
          if (phone.startsWith('0')) {
            orFilters.push(`phone.eq.84${phone.slice(1)}`);
            orFilters.push(`phone.eq.+84${phone.slice(1)}`);
          }
        }
        if (email) {
          orFilters.push(`email.ilike.${email}`);
        }
        if (orFilters.length) {
          const { data: rawRows } = await supabase
            .from('orders')
            .select('id, code, order_type, order_status, status, customer_name, phone, email, shipping_address, collaboration_need, note, subtotal, shipping_fee, discount, total_amount, pay_method, pay_status, carrier_name, tracking_code, tracking_url, created_at, order_items(*)')
            .or(orFilters.join(','))
            .order('created_at', { ascending: false })
            .limit(40);
          if (Array.isArray(rawRows)) {
            rawRows.filter(isRealCustomerOrder).forEach((r) => {
              const normalized = {
                id: r.id,
                code: r.code || `DH-${r.id}`,
                status: r.order_status || 'cho_xac_nhan',
                total: Number(r.total_amount) || 0,
                shipping_fee: Number(r.shipping_fee) || 0,
                subtotal: Number(r.subtotal) || Number(r.total_amount) || 0,
                discount: Number(r.discount) || 0,
                pay_method: r.pay_method || (String(r.note || '').toLowerCase().includes('chuyển khoản') ? 'bank' : 'cod'),
                pay_status: r.pay_status || 'Chưa thanh toán',
                created_at: r.created_at,
                phone: normalizePhone(r.phone || '') || r.phone || '',
                email: r.email || '',
                customer_name: r.customer_name || '',
                shipping_address: r.shipping_address || '',
                collaboration_need: r.collaboration_need || '',
                note: r.note || '',
                carrier: r.carrier_name || '',
                tracking_code: r.tracking_code || '',
                tracking_url: r.tracking_url || '',
                items: Array.isArray(r.order_items)
                  ? r.order_items.map((it) => ({ id: it.product_id, name: it.name, qty: it.qty, price: it.unit_price }))
                  : []
              };
              const k = r.code ? String(r.code).trim() : `row-${String(r.created_at || '').slice(0, 19)}-${normalized.total}`;
              const altKey = r.id ? `sb-${r.id}` : '';
              const existing = ordersMap.get(k) || (altKey ? ordersMap.get(altKey) : null) || null;
              if (existing) {
                if (altKey && altKey !== k) ordersMap.delete(altKey);
                ordersMap.set(k, {
                  ...normalized,
                  ...existing,
                  code: existing.code || normalized.code,
                  collaboration_need: existing.collaboration_need || normalized.collaboration_need,
                  note: existing.note || normalized.note,
                  items: (Array.isArray(existing.items) && existing.items.length) ? existing.items : normalized.items
                });
              } else {
                ordersMap.set(k, normalized);
              }
            });
          }
        }
      } catch (e) {
        console.warn('Direct orders lookup notice:', e);
      }
    }

    const hasIdentity = !!(phone || email);
    const relevantSaved = (Array.isArray(savedOrders) ? savedOrders : []).filter((so) => {
      if (!so || !so.code) return false;
      if (!hasIdentity) return true; // Khach chua dang nhap van xem duoc don da dat tren trinh duyet nay
      const soPhone = normalizePhone(so.phone || '');
      const soEmail = String(so.email || '').trim().toLowerCase();
      if (phone && soPhone && soPhone === phone) return true;
      if (email && soEmail && soEmail === email) return true;
      return false;
    });

    await Promise.all(
      relevantSaved.map(async (so) => {
        const key = orderDedupKey(so);
        if (!ordersMap.has(key)) {
          try {
            const { data: trk } = await supabase.rpc('track_order', {
              p_code: so.code,
              p_phone: normalizePhone(so.phone || phone)
            });
            if (trk && trk.code) ordersMap.set(trk.code, { ...so, ...trk });
            else ordersMap.set(key, so);
          } catch (e) {
            ordersMap.set(key, so);
          }
        } else {
          // Bo sung items neu server thieu items nhung local co chi tiet san pham
          const ex = ordersMap.get(key);
          if ((!ex.items || !ex.items.length) && Array.isArray(so.items) && so.items.length) {
            ordersMap.set(key, { ...ex, items: so.items });
          }
        }
      })
    );

    const orders = Array.from(ordersMap.values()).sort((a, b) => {
      const da = new Date(a.created_at || a.createdAt || 0);
      const db = new Date(b.created_at || b.createdAt || 0);
      return db - da;
    });

    if (!orders.length) {
      listEl.innerHTML = `
        <div class="acct-empty-orders">
          <div class="acct-empty-icon">🛍️</div>
          <p style="font-size:1rem; font-weight:600; color:#374151; margin-bottom:6px;">Bạn chưa có đơn hàng nào</p>
          <p style="font-size:0.88rem; color:#6b7280; margin-bottom:18px;">Hãy dạo một vòng cửa hàng để chọn sản phẩm ưng ý nhé!</p>
          <button type="button" class="btn-primary" id="btnExploreShopFromOrders" style="background:#1F1F1F; color:#fff; border:none; padding:11px 24px; border-radius:4px; font-weight:700; cursor:pointer;">
            Khám phá sản phẩm →
          </button>
        </div>`;
      listEl.querySelector('#btnExploreShopFromOrders')?.addEventListener('click', () => {
        closeModal();
        window.location.hash = '#/san-pham';
      });
    } else {
      const guestBanner = !hasIdentity
        ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 14px;margin-bottom:12px;font-size:0.84rem;color:#475569;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <span>Đang hiển thị đơn hàng bạn vừa đặt trên trình duyệt này. Đăng nhập để đồng bộ lịch sử trên mọi thiết bị.</span>
            <button type="button" class="cc-link-gold" id="btnLoginFromOrders" style="font-weight:700;">Đăng nhập ngay</button>
          </div>`
        : '';
      listEl.innerHTML = guestBanner + orders.map((o) => renderOrderCardHtml(o)).join('');

      listEl.querySelector('#btnLoginFromOrders')?.addEventListener('click', () => {
        currentView = 'login';
        resetAlerts();
        render();
      });

      listEl.querySelectorAll('[data-copy-zalo]').forEach((btnZalo) => {
        btnZalo.addEventListener('click', () => {
          const code = btnZalo.getAttribute('data-copy-zalo');
          if (navigator.clipboard) {
            navigator.clipboard.writeText(`Tôi muốn hỗ trợ đơn #${code}`).catch(() => {});
          }
          showToast(`Đã sao chép "Tôi muốn hỗ trợ đơn #${code}" ✓`);
        });
      });
    }

    const btnRef = container.querySelector('#btnRefreshOrders');
    if (btnRef) {
      btnRef.onclick = (e) => {
        e.preventDefault();
        loadAndRenderOrders(container, false);
        showToast('Đã làm mới thông tin đơn hàng ✓');
      };
    }

    if (subscribeRealtime && (phone || email)) {
      stopOrdersRealtime();
      try {
        ordersChannel = supabase
          .channel(`bevibe-orders-${phone || email}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
            if (!modal.hidden && currentView === 'orders') {
              loadAndRenderOrders(container, false);
            }
          })
          .subscribe();
      } catch (e) {}
    }
  }

  function resetAlerts() {
    formError = '';
    formSuccess = '';
    showNotFoundCta = false;
    showAlreadyExistsCta = false;
  }

  function bindModalEvents() {
    body.querySelectorAll('[data-view]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const nextView = el.getAttribute('data-view');
        if (nextView === 'login' || nextView === 'register' || nextView === 'forgot') {
          stopCountdown();
        }
        currentView = nextView;
        resetAlerts();
        render();
        const firstInput = body.querySelector('input:not([disabled])');
        if (firstInput) firstInput.focus();
      });
    });

    body.querySelector('[data-goto-register]')?.addEventListener('click', () => {
      resetAlerts();
      currentView = 'register';
      render();
    });

    body.querySelector('[data-goto-login]')?.addEventListener('click', () => {
      resetAlerts();
      currentView = 'login';
      render();
    });

    body.querySelectorAll('[data-toggle-pw]').forEach((btnToggle) => {
      btnToggle.addEventListener('click', (e) => {
        e.preventDefault();
        const field = btnToggle.closest('.cc-field');
        const input = field ? field.querySelector('input') : null;
        if (!input) return;
        if (input.type === 'password') {
          input.type = 'text';
          btnToggle.innerHTML = EYE_CLOSED_ICON;
        } else {
          input.type = 'password';
          btnToggle.innerHTML = EYE_OPEN_ICON;
        }
      });
    });

    // ================= SUBMIT: ĐĂNG NHẬP =================
    const formLogin = body.querySelector('#ccLoginForm');
    if (formLogin) {
      formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        resetAlerts();

        const rawId = String(formLogin.querySelector('[name="identifier"]')?.value || '').trim();
        const password = String(formLogin.querySelector('[name="password"]')?.value || '');
        const remember = !!formLogin.querySelector('[name="remember"]')?.checked;

        if (!rawId) {
          formError = 'Vui lòng nhập số điện thoại của bạn.';
          render();
          return;
        }
        if (!isValidPhone(rawId)) {
          formError = 'Số điện thoại chưa đúng định dạng (10–11 số, bắt đầu bằng 0).';
          render();
          return;
        }
        if (!password) {
          formError = 'Vui lòng nhập mật khẩu.';
          render();
          return;
        }

        if (!rawId.includes('@')) flow.phone = normalizePhone(rawId);

        isSubmitting = true;
        render();
        const res = await loginCustomerAccount({ identifier: rawId, password });
        isSubmitting = false;

        if (res.error || !res.customer) {
          formError = res.error || 'Không thể đăng nhập. Vui lòng kiểm tra lại thông tin.';
          showNotFoundCta = !!res.notFound;
          render();
          return;
        }

        try {
          if (remember && res.customer.phone) {
            localStorage.setItem(STORAGE_REMEMBERED_PHONE, res.customer.phone);
          } else {
            localStorage.removeItem(STORAGE_REMEMBERED_PHONE);
          }
        } catch (err) {}

        useCustomer(res.customer, remember);
        closeModal();
        renderButton();
        showToast(`Đăng nhập thành công! Xin chào ${res.customer.name} ✓`);
      });
    }

    // ================= SUBMIT: ĐĂNG KÝ BƯỚC 1 (GỬI MÃ OTP 0Đ QUA EMAIL) =================
    const formRegPhone = body.querySelector('#ccRegisterPhoneForm');
    if (formRegPhone) {
      formRegPhone.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        resetAlerts();

        const rawPhone = String(formRegPhone.querySelector('[name="phone"]')?.value || '').trim();
        const rawEmail = String(formRegPhone.querySelector('[name="email"]')?.value || '').trim().toLowerCase();

        flow.phone = rawPhone;
        flow.email = rawEmail;

        if (!isValidPhone(rawPhone)) {
          formError = 'Vui lòng nhập số điện thoại Việt Nam hợp lệ (10–11 số, ví dụ 0912345678).';
          render();
          return;
        }
        if (!EMAIL_RE.test(rawEmail)) {
          formError = 'Vui lòng nhập địa chỉ email hợp lệ để nhận mã xác minh.';
          render();
          return;
        }

        const cleanPhone = normalizePhone(rawPhone);
        flow.phone = cleanPhone;
        flow.email = rawEmail;

        isSubmitting = true;
        render();

        const check = await checkAccountExistsOnDb(cleanPhone, rawEmail);
        if (check.phoneExists || check.emailExists) {
          isSubmitting = false;
          formError = check.phoneExists
            ? 'Số điện thoại này đã được đăng ký tài khoản.'
            : 'Email này đã được đăng ký tài khoản.';
          showAlreadyExistsCta = true;
          render();
          return;
        }

        const otpRes = await sendRealEmailOtp(rawEmail, { shouldCreateUser: true, phone: cleanPhone });
        isSubmitting = false;

        if (!otpRes.ok) {
          formError = otpRes.message;
          render();
          return;
        }

        flow.otpMode = 'register';
        startResendCooldown(60);
        currentView = 'register-otp';
        render();
      });
    }

    // ================= OTP INPUT UX & SUBMIT (BƯỚC 2 - HỖ TRỢ 6 ĐẾN 10 CHỮ SỐ) =================
    const otpInput = body.querySelector('#ccOtpForm input[name="otp"]');
    if (otpInput) {
      otpInput.addEventListener('input', () => {
        const clean = String(otpInput.value || '').replace(/\D/g, '').slice(0, 10);
        if (otpInput.value !== clean) otpInput.value = clean;
        flow.otpDraft = clean;
      });
      body.querySelector('#ccResendOtpBtn')?.addEventListener('click', handleResendOtp);
    }

    const formOtp = body.querySelector('#ccOtpForm');
    if (formOtp) {
      formOtp.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        resetAlerts();

        const entered = String(otpInput?.value || '').replace(/\D/g, '');
        flow.otpDraft = entered;
        if (entered.length < 6) {
          formError = 'Vui lòng nhập đầy đủ mã xác minh từ hộp thư Email (ít nhất 6 chữ số).';
          render();
          return;
        }

        isSubmitting = true;
        render();
        const verifyRes = await verifyRealEmailOtp(flow.email, entered, flow.otpMode);
        isSubmitting = false;

        if (!verifyRes.ok) {
          formError = `${verifyRes.message} (Lưu ý: nếu bạn bấm gửi lại nhiều lần, chỉ mã ở email mới nhất mới có hiệu lực.)`;
          render();
          return;
        }

        flow.otpDraft = '';
        stopCountdown();
        currentView = flow.otpMode === 'forgot' ? 'forgot-reset' : 'register-setup';
        render();
      });
    }

    // ================= SUBMIT: ĐĂNG KÝ BƯỚC 3 (HOÀN TẤT HỒ SƠ) =================
    const formRegSetup = body.querySelector('#ccRegisterSetupForm');
    if (formRegSetup) {
      formRegSetup.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        resetAlerts();

        const name = String(formRegSetup.querySelector('[name="name"]')?.value || '').trim();
        const password = String(formRegSetup.querySelector('[name="password"]')?.value || '');
        const confirmPassword = String(formRegSetup.querySelector('[name="confirmPassword"]')?.value || '');

        if (!name) {
          formError = 'Vui lòng nhập họ và tên của bạn.';
          render();
          return;
        }
        if (password.length < 6) {
          formError = 'Mật khẩu phải có tối thiểu 6 ký tự.';
          render();
          return;
        }
        if (password !== confirmPassword) {
          formError = 'Xác nhận mật khẩu chưa khớp.';
          render();
          return;
        }

        isSubmitting = true;
        render();
        const res = await completeVerifiedRegistration({
          phone: flow.phone,
          name,
          email: flow.email,
          password
        });
        isSubmitting = false;

        if (res.error || !res.customer) {
          formError = res.error || 'Không thể hoàn tất tài khoản. Vui lòng thử lại.';
          render();
          return;
        }

        const asCounselor = !!formRegSetup.querySelector('[name="asCounselor"]')?.checked;
        try { localStorage.setItem(STORAGE_REMEMBERED_PHONE, res.customer.phone); } catch (err) {}
        useCustomer(res.customer, true);

        if (asCounselor) {
          isSubmitting = true;
          render();
          const cslRes = await registerCustomerAsCounselor({
            name: res.customer.name,
            phone: res.customer.phone,
            email: res.customer.email || flow.email,
            customerId: res.customer.id || ''
          });
          isSubmitting = false;
          if (cslRes && cslRes.counselor) {
            setCounselorSession(cslRes.counselor);
            flow.registeredCounselor = cslRes.counselor;
            currentView = 'counselor-card';
            renderButton();
            render();
            showToast(`Đã tạo tài khoản & cấp mã Counselor ${cslRes.counselor.couponCode} (-${cslRes.counselor.couponDiscountPct}%) ✓`);
            return;
          }
        }

        closeModal();
        renderButton();
        showToast(`Tạo tài khoản thành công! Chào mừng ${res.customer.name} ✓`);
      });
    }

    // ================= SUBMIT: QUÊN MẬT KHẨU BƯỚC 1 =================
    const formForgot = body.querySelector('#ccForgotForm');
    if (formForgot) {
      formForgot.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        resetAlerts();

        const rawEmail = String(formForgot.querySelector('[name="email"]')?.value || '').trim().toLowerCase();
        flow.email = rawEmail;

        if (!EMAIL_RE.test(rawEmail)) {
          formError = 'Vui lòng nhập địa chỉ email hợp lệ đã đăng ký.';
          render();
          return;
        }

        isSubmitting = true;
        render();
        const otpRes = await sendRealEmailOtp(rawEmail, { shouldCreateUser: false });
        isSubmitting = false;

        if (!otpRes.ok) {
          formError = otpRes.message;
          showNotFoundCta = !!otpRes.notFound;
          render();
          return;
        }

        flow.otpMode = 'forgot';
        startResendCooldown(60);
        currentView = 'forgot-otp';
        render();
      });
    }

    // ================= SUBMIT: QUÊN MẬT KHẨU BƯỚC 3 (ĐẶT MẬT KHẨU MỚI) =================
    const formForgotReset = body.querySelector('#ccForgotResetForm');
    if (formForgotReset) {
      formForgotReset.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        resetAlerts();

        const password = String(formForgotReset.querySelector('[name="password"]')?.value || '');
        const confirmPassword = String(formForgotReset.querySelector('[name="confirmPassword"]')?.value || '');

        if (password.length < 6) {
          formError = 'Mật khẩu mới phải có tối thiểu 6 ký tự.';
          render();
          return;
        }
        if (password !== confirmPassword) {
          formError = 'Xác nhận mật khẩu chưa khớp.';
          render();
          return;
        }

        isSubmitting = true;
        render();
        const res = await resetVerifiedPassword({ email: flow.email, newPassword: password });
        isSubmitting = false;

        if (res.error || !res.customer) {
          formError = res.error || 'Không thể đặt lại mật khẩu.';
          render();
          return;
        }

        useCustomer(res.customer, true);
        closeModal();
        renderButton();
        showToast('Đặt lại mật khẩu và đăng nhập thành công ✓');
      });
    }

    // ================= SUBMIT: COUNSELOR LOGIN =================
    const formCsl = body.querySelector('#ccCounselorForm');
    if (formCsl) {
      formCsl.addEventListener('submit', (e) => {
        e.preventDefault();
        resetAlerts();
        const code = String(formCsl.querySelector('[name="code"]')?.value || '').trim();
        const phone = String(formCsl.querySelector('[name="phone"]')?.value || '').trim();
        const res = authenticateCounselor(code, phone);
        if (res.error || !res.counselor) {
          formError = res.error || 'Không thể đăng nhập Counselor.';
          flow.counselorCode = code;
          render();
          return;
        }
        setCounselorSession(res.counselor);
        closeModal();
        renderButton();
        showToast(`Xin chào Counselor ${res.counselor.code} ✓`);
        if (window.location.hash !== '#/counselor') {
          window.location.hash = '#/counselor';
        }
      });
    }

    // ================= SUBMIT: ĐĂNG KÝ COUNSELOR NHẬN MÃ GIẢM 40% =================
    const formCslReg = body.querySelector('#ccCounselorRegisterForm');
    if (formCslReg) {
      formCslReg.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        resetAlerts();

        const name = String(formCslReg.querySelector('[name="name"]')?.value || '').trim();
        const phone = String(formCslReg.querySelector('[name="phone"]')?.value || '').trim();
        const email = String(formCslReg.querySelector('[name="email"]')?.value || '').trim().toLowerCase();
        const region = String(formCslReg.querySelector('[name="region"]')?.value || 'Toàn quốc').trim();

        if (!name) {
          formError = 'Vui lòng nhập họ và tên.';
          render();
          return;
        }
        if (!isValidPhone(phone)) {
          formError = 'Vui lòng nhập số điện thoại Việt Nam hợp lệ (10–11 số).';
          render();
          return;
        }
        if (email && !EMAIL_RE.test(email)) {
          formError = 'Email chưa đúng định dạng.';
          render();
          return;
        }

        isSubmitting = true;
        render();
        const curCust = getCurrentCustomer();
        const regRes = await registerCustomerAsCounselor({
          name,
          phone,
          email,
          region,
          customerId: curCust?.id || ''
        });
        isSubmitting = false;

        if (regRes.error || !regRes.counselor) {
          formError = regRes.error || 'Không thể đăng ký Counselor lúc này. Vui lòng thử lại.';
          render();
          return;
        }

        setCounselorSession(regRes.counselor);
        flow.registeredCounselor = regRes.counselor;
        currentView = 'counselor-card';
        renderButton();
        render();
        showToast(`Đã cấp mã giảm ${regRes.counselor.couponDiscountPct}%: ${regRes.counselor.couponCode} ✓`);
      });
    }

    body.querySelector('#btnCopyCoupon40')?.addEventListener('click', (e) => {
      const code = e.currentTarget.getAttribute('data-coupon') || '';
      if (code && navigator.clipboard) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      showToast(`Đã sao chép mã giảm giá ${code} ✓`);
    });
    body.querySelector('#btnGoShopCoupon40')?.addEventListener('click', () => {
      closeModal();
      if (shop.cartCount() > 0) shop.openCheckout();
      else window.location.hash = '#/san-pham';
    });
    body.querySelector('#btnGoCounselorPortal')?.addEventListener('click', () => {
      closeModal();
      window.location.hash = '#/counselor';
    });
  }

  function openModal(view = 'login', opts = {}) {
    stopCountdown();
    stopOrdersRealtime();
    resetAlerts();
    isSubmitting = false;
    if (opts && opts.role === 'counselor') {
      currentView = 'counselor';
      flow.counselorCode = opts.code || '';
    } else {
      currentView = view || 'login';
    }
    render();
    modal.hidden = false;
    document.body.classList.add('acct-open');
    void modal.offsetWidth;
    modal.classList.add('is-open');
    const firstInput = body.querySelector('input:not([disabled])');
    if (firstInput) setTimeout(() => firstInput.focus(), 60);
  }

  function closeModal() {
    stopCountdown();
    stopOrdersRealtime();
    modal.classList.remove('is-open');
    document.body.classList.remove('acct-open');
    setTimeout(() => {
      if (!modal.classList.contains('is-open')) {
        modal.hidden = true;
        const dialog = modal.querySelector('.acct-dialog');
        if (dialog) dialog.classList.remove('is-orders-view');
      }
    }, 280);
  }

  modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-acct-close]')) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!modal.hidden) closeModal();
      else if (!menu.hidden) toggleMenu(false);
    }
  });

  if (typeof window !== 'undefined') {
    window.__bevibeOpenAccountModal = openModal;
    window.__bevibeOpenOrders = () => openModal('orders');
    window.addEventListener('bevibe:auth-change', () => {
      renderButton();
      if (!menu.hidden) renderMenu();
    });
    window.addEventListener('bevibe:order-placed', () => {
      if (!modal.hidden && currentView === 'orders') {
        loadAndRenderOrders(modal, false);
      }
    });
  }

  const urlAuthFlow = (() => {
    try {
      const p = new URLSearchParams(window.location.search || '');
      const f = p.get('auth_flow');
      if (f === 'register' || f === 'forgot') return f;
      const hash = window.location.hash || '';
      if (hash.includes('type=recovery')) return 'forgot';
    } catch (e) {}
    return '';
  })();

  function clearAuthCallbackUrl() {
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete('auth_flow');
      u.searchParams.delete('code');
      const cleanHash = (u.hash && (u.hash.includes('access_token=') || u.hash.includes('error='))) ? '' : u.hash;
      window.history.replaceState(null, '', `${u.pathname}${u.search}${cleanHash}`);
    } catch (e) {}
  }

  function resumeFromEmailCallback(sbUser, forcedFlow = '') {
    const pending = readJson(PENDING_FLOW_KEY, null);
    const meta = sbUser?.user_metadata || {};
    const targetMode = forcedFlow || urlAuthFlow || (pending && (Date.now() - Number(pending.at || 0) < 30 * 60 * 1000) ? pending.mode : '');
    if (!targetMode) return false;

    flow.email = String(sbUser?.email || pending?.email || '').trim().toLowerCase();
    flow.phone = normalizePhone(meta.phone || pending?.phone || '');
    try { localStorage.removeItem(PENDING_FLOW_KEY); } catch (e) {}
    clearAuthCallbackUrl();

    if (targetMode === 'forgot') {
      openModal('forgot-reset');
      return true;
    }
    if (targetMode === 'register' && !meta.full_name) {
      openModal('register-setup');
      return true;
    }
    return false;
  }

  supabase.auth.onAuthStateChange(async (event, session) => {
    if ((event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY') && session?.user) {
      const forced = event === 'PASSWORD_RECOVERY' ? 'forgot' : '';
      if (currentView === 'register-otp' || currentView === 'forgot-otp' || urlAuthFlow || forced) {
        if (resumeFromEmailCallback(session.user, forced)) return;
      }
      if (currentView !== 'register-setup' && currentView !== 'forgot-reset') {
        const cust = customerFromSupabaseUser(session.user);
        if (cust) {
          const cur = getCurrentCustomer();
          if (!cur || cur.auth_user_id !== cust.auth_user_id) {
            const safe = upsertLocalCustomer(cust);
            useCustomer(safe, true);
            renderButton();
          }
          startCartRealtime(session.user.id);
        }
      }
    } else if (event === 'SIGNED_OUT') {
      stopCartRealtime();
    }
  });

  if (urlAuthFlow) {
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.user) {
        resumeFromEmailCallback(data.session.user, urlAuthFlow);
      }
    }).catch(() => {});
  }

  renderButton();

  loadBackend()
    .then((b) => {
      if (b && typeof b.onAuthChange === 'function') {
        b.onAuthChange((u) => {
          if (u) {
            user = u;
            renderButton();
          }
        });
      }
    })
    .catch(() => {});

  const localCust = getCurrentCustomer();
  if (localCust && localCust.id) {
    shop.switchAccount(`cust-${localCust.id}`);
    shop.setCustomerDefaults({ name: localCust.name, email: localCust.email || '', phone: localCust.phone || '' });
    if (localCust.auth_user_id) {
      startCartRealtime(localCust.auth_user_id);
    }
    syncMyCounselorFromSupabase(localCust).then((csl) => {
      if (csl) {
        setCounselorSession(csl);
      } else if (getCurrentCounselor()) {
        clearCounselorSession();
      }
      renderButton();
      if (!menu.hidden) renderMenu();
    }).catch(() => {});
  }

  return {
    refresh() {
      renderButton();
      if (!menu.hidden) renderMenu();
      if (!modal.hidden) render();
    },
    open: openModal,
    getUser: () => user || getCurrentCustomer()
  };
}
