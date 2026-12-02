import { supabase } from './supabase-client.js';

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

function formatDateOnly(dtStr) {
  if (!dtStr) return '';
  try {
    const d = new Date(dtStr);
    if (isNaN(d.getTime())) return dtStr;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  } catch (e) {
    return dtStr;
  }
}

const STATUS_LABELS = {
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

const STEP_DEFS = [
  { step: 1, key: 'dat_hang', title: 'Đặt hàng', match: ['cho_xac_nhan', 'khong_lien_lac'] },
  { step: 2, key: 'xac_nhan', title: 'Xác nhận', match: ['da_xac_nhan'] },
  { step: 3, key: 'dong_goi', title: 'Đóng gói', match: ['dang_dong_goi', 'cho_giao'] },
  { step: 4, key: 'dang_giao', title: 'Đang giao', match: ['shop_dang_giao', 'da_gui_van_chuyen', 'dang_giao_grab'] },
  { step: 5, key: 'da_nhan', title: 'Đã nhận', match: ['giao_thanh_cong'] }
];

function getActiveStepNum(status) {
  if (['cho_xac_nhan', 'khong_lien_lac'].includes(status)) return 1;
  if (['da_xac_nhan'].includes(status)) return 2;
  if (['dang_dong_goi', 'cho_giao'].includes(status)) return 3;
  if (['shop_dang_giao', 'da_gui_van_chuyen', 'dang_giao_grab'].includes(status)) return 4;
  if (['giao_thanh_cong'].includes(status)) return 5;
  return 1;
}

function findEventTime(timeline, statuses) {
  if (!Array.isArray(timeline)) return '';
  const ev = timeline.find((e) => statuses.includes(e.status));
  return ev ? formatDateTime(ev.at) : '';
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('trackForm');
  const inputCode = document.getElementById('trackCode');
  const inputPhone = document.getElementById('trackPhone');
  const btnSubmit = document.getElementById('trackSubmitBtn');
  const loadingEl = document.getElementById('trackLoading');
  const errorEl = document.getElementById('trackError');
  const resultEl = document.getElementById('trackResult');

  function normalizePhoneLocal(p) {
    let d = String(p || '').replace(/[^\d]/g, '');
    if (d.startsWith('84') && d.length >= 10) d = '0' + d.slice(2);
    return d;
  }

  // Read URL params ?code=...&phone=...
  const params = new URLSearchParams(window.location.search);
  const qCode = (params.get('code') || '').trim();
  const qPhone = (params.get('phone') || '').trim();

  if (qCode) inputCode.value = qCode;
  if (qPhone) {
    inputPhone.value = qPhone;
  } else {
    try {
      const cust = JSON.parse(localStorage.getItem('bevibe_current_customer_v1') || 'null');
      if (cust && cust.phone) inputPhone.value = cust.phone;
    } catch (e) {}
  }

  if (qCode && inputPhone.value.trim()) {
    doTrack(qCode, inputPhone.value.trim());
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = inputCode.value.trim().toUpperCase();
    const phone = inputPhone.value.trim();
    if (!code || !phone) {
      showError('Vui lòng nhập cả Mã đơn hàng và Số điện thoại đặt hàng.');
      return;
    }
    // Update URL query string without reloading
    const newUrl = `${window.location.pathname}?code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`;
    window.history.replaceState({}, '', newUrl);

    doTrack(code, phone);
  });

  function showError(msg) {
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.hidden = false;
    }
    if (resultEl) resultEl.hidden = true;
    if (loadingEl) loadingEl.hidden = true;
  }

  function hideError() {
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  async function doTrack(code, phone) {
    hideError();
    if (resultEl) resultEl.hidden = true;
    if (loadingEl) loadingEl.hidden = false;
    if (btnSubmit) btnSubmit.disabled = true;

    const cleanCode = String(code || '').trim().toUpperCase();
    const cleanPhone = normalizePhoneLocal(phone);

    try {
      let orderData = null;
      const { data, error } = await supabase.rpc('track_order', {
        p_code: cleanCode,
        p_phone: cleanPhone || phone
      });

      if (!error && data && data.code) {
        orderData = data;
      } else {
        // Fallback: tim trong bang orders (ho tro don cu co code = null dang DH-<id> hoac SDT chua chuan hoa)
        let q = supabase
          .from('orders')
          .select('id, code, order_status, total_amount, subtotal, shipping_fee, pay_method, pay_status, delivery_method, carrier_name, tracking_code, tracking_url, expected_from, expected_to, shipping_address, customer_name, phone, collaboration_need, note, created_at, order_items(*)')
          .limit(5);
        if (/^DH-\d+$/.test(cleanCode)) {
          q = q.eq('id', Number(cleanCode.slice(3)));
        } else {
          q = q.ilike('code', cleanCode);
        }
        const { data: rows } = await q;
        const matched = Array.isArray(rows)
          ? rows.find((r) => normalizePhoneLocal(r.phone) === cleanPhone)
          : null;
        if (matched) {
          orderData = {
            code: matched.code || `DH-${matched.id}`,
            status: matched.order_status || 'cho_xac_nhan',
            total: Number(matched.total_amount) || 0,
            pay_method: matched.pay_method || (String(matched.note || '').toLowerCase().includes('chuyển khoản') ? 'bank' : 'cod'),
            pay_status: matched.pay_status || 'Chưa thanh toán',
            delivery_method: matched.delivery_method,
            carrier: matched.carrier_name,
            tracking_code: matched.tracking_code,
            tracking_url: matched.tracking_url,
            expected_from: matched.expected_from,
            expected_to: matched.expected_to,
            phone: normalizePhoneLocal(matched.phone),
            collaboration_need: matched.collaboration_need,
            note: matched.note,
            shipping_address: matched.shipping_address,
            items: Array.isArray(matched.order_items)
              ? matched.order_items.map((it) => ({ name: it.name, qty: it.qty, price: it.unit_price }))
              : [],
            timeline: [{ status: matched.order_status || 'cho_xac_nhan', at: matched.created_at }]
          };
        }
      }

      // Fallback cuoi: kiem tra localStorage tren trinh duyet (neu don vua dat xong)
      if (!orderData) {
        try {
          const saved = JSON.parse(localStorage.getItem('bevibe_customer_orders_v1') || '[]');
          const localMatch = Array.isArray(saved)
            ? saved.find((o) => String(o?.code || '').toUpperCase() === cleanCode && (!cleanPhone || normalizePhoneLocal(o.phone) === cleanPhone))
            : null;
          if (localMatch) orderData = localMatch;
        } catch (e) {}
      }

      if (!orderData || !orderData.code) {
        showError('Không tìm thấy đơn hàng phù hợp. Vui lòng kiểm tra lại Mã đơn hàng (ví dụ: BV261121-0001) và Số điện thoại bạn đã dùng khi đặt hàng.');
        return;
      }

      renderOrderResult(orderData);
      subscribeTrackRealtime(orderData.code, cleanPhone || phone);
    } catch (err) {
      console.error('Track error:', err);
      showError(err.message || 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.');
    } finally {
      if (loadingEl) loadingEl.hidden = true;
      if (btnSubmit) btnSubmit.disabled = false;
    }
  }

  let trackChannel = null;
  function subscribeTrackRealtime(code, phone) {
    if (trackChannel) {
      try { supabase.removeChannel(trackChannel); } catch (e) {}
      trackChannel = null;
    }
    try {
      trackChannel = supabase
        .channel(`bevibe-track-${code}`)
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `code=eq.${code}`
        }, async () => {
          try {
            const { data } = await supabase.rpc('track_order', { p_code: code, p_phone: phone });
            if (data && data.code) renderOrderResult(data);
          } catch (e) {}
        })
        .subscribe();
    } catch (e) {}
  }

  function renderOrderResult(order) {
    hideError();
    if (!resultEl) return;

    const status = order.status || 'cho_xac_nhan';
    const isCancelled = status === 'da_huy';
    const isFailed = status === 'giao_that_bai';
    const isReturning = status === 'dang_hoan';
    const activeStep = getActiveStepNum(status);
    const timeline = order.timeline || [];

    // Stepper timestamps
    const stepTimes = {
      1: findEventTime(timeline, ['cho_xac_nhan', 'khong_lien_lac']),
      2: findEventTime(timeline, ['da_xac_nhan']),
      3: findEventTime(timeline, ['dang_dong_goi', 'cho_giao']),
      4: findEventTime(timeline, ['shop_dang_giao', 'da_gui_van_chuyen', 'dang_giao_grab']),
      5: findEventTime(timeline, ['giao_thanh_cong'])
    };

    const zaloCopyText = `Tôi muốn sửa/hủy đơn #${order.code}`;

    let html = `
      <div class="track-card">
        <!-- Top Order Header -->
        <div class="track-header">
          <div class="track-meta">
            <span class="track-code-label">MÃ ĐƠN HÀNG</span>
            <h2 class="track-code">${order.code}</h2>
          </div>
          <div class="track-status-pill status-${status}">
            ${STATUS_LABELS[status] || status}
          </div>
        </div>

        ${isCancelled ? `
          <div class="track-alert alert-cancelled">
            <strong>⚠️ Đơn hàng đã được hủy.</strong> Nếu bạn cần hỗ trợ thêm, vui lòng bấm nút Zalo bên dưới để liên hệ beVIBE.
          </div>
        ` : isFailed ? `
          <div class="track-alert alert-failed">
            <strong>⚠️ Giao hàng không thành công.</strong> Nhân viên CSKH của beVIBE sẽ liên hệ lại với bạn sớm nhất để hỗ trợ.
          </div>
        ` : isReturning ? `
          <div class="track-alert alert-failed">
            <strong>📦 Đơn hàng đang được chuyển hoàn về kho beVIBE.</strong>
          </div>
        ` : `
          <!-- 5-STEP TIMELINE STEPPER -->
          <div class="track-stepper-wrap">
            <div class="track-stepper">
              ${STEP_DEFS.map((s, idx) => {
                const isPassed = activeStep > s.step;
                const isCurrent = activeStep === s.step;
                const stateClass = isPassed ? 'is-completed' : (isCurrent ? 'is-active' : 'is-upcoming');
                const timeStr = stepTimes[s.step];
                return `
                  <div class="stepper-step ${stateClass}">
                    <div class="stepper-node">
                      <div class="stepper-circle">
                        ${isPassed ? '✓' : s.step}
                      </div>
                      ${idx < STEP_DEFS.length - 1 ? `<div class="stepper-line"></div>` : ''}
                    </div>
                    <div class="stepper-content">
                      <span class="stepper-title">${s.title}</span>
                      ${timeStr ? `<span class="stepper-time">${timeStr}</span>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `}

        ${status === 'giao_thanh_cong' ? `
          <div class="track-alert" style="background:#eff6ff; border:1px solid #bfdbfe; color:#1e40af; border-radius:8px; padding:12px 16px; margin:16px 0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <strong style="color:#1d4ed8;">✨ Đơn hàng đã giao thành công!</strong>
              <p style="margin:4px 0 0; font-size:0.88rem; color:#1e3a8a;">Nếu phát hiện lỗi, vỡ hoặc thiếu sản phẩm, vui lòng gửi yêu cầu trong vòng 24 giờ để beVIBE gửi bù miễn phí.</p>
            </div>
            <a href="/doi-tra.html?code=${encodeURIComponent(order.code)}&phone=${encodeURIComponent(order.phone || '')}" style="display:inline-flex; align-items:center; gap:6px; background:#2563eb; color:#fff; padding:8px 14px; border-radius:6px; font-weight:600; font-size:0.88rem; text-decoration:none; white-space:nowrap;">
              🔄 Yêu cầu đổi trả
            </a>
          </div>
        ` : ''}

        <!-- SHIPPING & CARRIER INFO -->
        <div class="track-info-grid">
          <div class="info-box">
            <h4 class="info-title">🚚 Thông tin giao hàng</h4>
            <div class="info-content">
              ${order.carrier ? `
                <div class="info-row">
                  <span class="label">Đơn vị vận chuyển:</span>
                  <strong>${order.carrier}</strong>
                </div>
              ` : ''}
              ${order.tracking_code ? `
                <div class="info-row">
                  <span class="label">Mã vận đơn:</span>
                  <strong>${order.tracking_code}</strong>
                  ${order.tracking_url ? `
                    <a href="${order.tracking_url}" target="_blank" rel="noopener noreferrer" class="btn-carrier-link">Tra cứu hãng ↗</a>
                  ` : ''}
                </div>
              ` : ''}
              ${order.shipper_name ? `
                <div class="info-row">
                  <span class="label">Shipper giao hàng:</span>
                  <strong>${order.shipper_name} ${order.shipper_phone ? `(${order.shipper_phone})` : ''}</strong>
                </div>
              ` : ''}
              ${(order.expected_from || order.expected_to) ? `
                <div class="info-row">
                  <span class="label">Dự kiến giao:</span>
                  <strong style="color:#166534;">${formatDateOnly(order.expected_from)} ${order.expected_to ? '— ' + formatDateOnly(order.expected_to) : ''}</strong>
                </div>
              ` : `
                <div class="info-row">
                  <span class="label">Dự kiến giao:</span>
                  <span>1 - 3 ngày làm việc (Nội thành: trong 24-48h)</span>
                </div>
              `}
              <div class="info-row">
                <span class="label">Xác nhận đơn:</span>
                <span style="color:#166534; font-size:0.88rem;">✓ beVIBE không gọi làm phiền, đơn sẽ được tự động đóng gói & gửi đi.</span>
              </div>
            </div>
          </div>

          <!-- PAYMENT INFO -->
          <div class="info-box">
            <h4 class="info-title">💳 Thanh toán</h4>
            <div class="info-content">
              <div class="info-row">
                <span class="label">Hình thức:</span>
                <strong>${order.pay_method === 'bank' ? 'Chuyển khoản ngân hàng (VietQR)' : 'Thanh toán khi nhận hàng (COD)'}</strong>
              </div>
              <div class="info-row">
                <span class="label">Trạng thái:</span>
                <span class="pay-badge ${order.pay_status === 'Đã thanh toán' ? 'paid' : 'unpaid'}">
                  ${order.pay_status || 'Chưa thanh toán'}
                </span>
              </div>
              <div class="info-row" style="margin-top:8px; padding-top:8px; border-top:1px dashed #e5e7eb;">
                <span class="label" style="font-size:1rem; font-weight:700;">Tổng thanh toán:</span>
                <strong style="font-size:1.25rem; color:#b45309;">${formatVnd(order.total)}</strong>
              </div>
            </div>
          </div>
        </div>

        <!-- ITEMS LIST -->
        <div class="track-items-section">
          <h4 class="info-title">📦 Sản phẩm trong đơn</h4>
          <div class="track-items-list">
            ${Array.isArray(order.items) && order.items.length ? order.items.map(it => `
              <div class="track-item-row">
                <div class="item-name">
                  <strong>${it.name || 'Sản phẩm beVIBE'}</strong>
                </div>
                <div class="item-qty">x${it.qty || 1}</div>
                <div class="item-price">${formatVnd((it.price || 0) * (it.qty || 1))}</div>
              </div>
            `).join('') : (() => {
              const note = String(order.note || '').trim();
              const idx = note.indexOf('Chi tiết:');
              const fallback = idx >= 0 ? note.slice(idx + 9).trim() : (order.collaboration_need || note);
              return `<p style="color:#374151; font-size:0.92rem; font-weight:500;">${fallback || 'Chi tiết sản phẩm đang được cập nhật.'}</p>`;
            })()}
          </div>
        </div>

        <!-- ACTIONS & SUPPORT -->
        <div class="track-actions">
          ${status === 'giao_thanh_cong' ? `
            <a href="/doi-tra.html?code=${encodeURIComponent(order.code)}&phone=${encodeURIComponent(order.phone || '')}" class="btn-track-return" style="display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:10px 18px; border-radius:8px; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-weight:700; text-decoration:none;">
              🔄 Yêu cầu Đổi / Trả hàng
            </a>
          ` : ''}
          <a href="https://zalo.me/0338282112" target="_blank" rel="noopener noreferrer" class="btn-track-zalo" id="btnCopyZalo">
            💬 Cần hỗ trợ → Nhắn Zalo
          </a>
          <a href="/" class="btn-track-home">
            ← Tiếp tục mua sắm
          </a>
        </div>
      </div>
    `;

    resultEl.innerHTML = html;
    resultEl.hidden = false;

    // Attach copy event to Zalo button
    const zaloBtn = resultEl.querySelector('#btnCopyZalo');
    if (zaloBtn) {
      zaloBtn.addEventListener('click', () => {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(zaloCopyText);
        }
      });
    }
  }
});
