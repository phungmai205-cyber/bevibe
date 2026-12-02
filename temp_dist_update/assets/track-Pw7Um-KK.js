import{s as V}from"./supabase-client-D1s0TOWb.js";function E(t){return Number(t||0).toLocaleString("vi-VN")+"đ"}function D(t){if(!t)return"";try{const e=new Date(t);if(isNaN(e.getTime()))return"";const i=s=>String(s).padStart(2,"0");return`${i(e.getHours())}:${i(e.getMinutes())} - ${i(e.getDate())}/${i(e.getMonth()+1)}/${e.getFullYear()}`}catch{return""}}function w(t){if(!t)return"";try{const e=new Date(t);if(isNaN(e.getTime()))return t;const i=s=>String(s).padStart(2,"0");return`${i(e.getDate())}/${i(e.getMonth()+1)}/${e.getFullYear()}`}catch{return t}}const M={cho_xac_nhan:"Chờ xác nhận",da_xac_nhan:"Đã xác nhận",dang_dong_goi:"Đang đóng gói",cho_giao:"Chờ giao hàng",shop_dang_giao:"Shop đang tự giao",da_gui_van_chuyen:"Đang vận chuyển",dang_giao_grab:"Đang giao Grab",giao_thanh_cong:"Giao hàng thành công",khong_lien_lac:"Chưa liên lạc được",giao_that_bai:"Giao thất bại",da_huy:"Đã hủy",dang_hoan:"Đang hoàn hàng"},T=[{step:1,key:"dat_hang",title:"Đặt hàng",match:["cho_xac_nhan","khong_lien_lac"]},{step:2,key:"xac_nhan",title:"Xác nhận",match:["da_xac_nhan"]},{step:3,key:"dong_goi",title:"Đóng gói",match:["dang_dong_goi","cho_giao"]},{step:4,key:"dang_giao",title:"Đang giao",match:["shop_dang_giao","da_gui_van_chuyen","dang_giao_grab"]},{step:5,key:"da_nhan",title:"Đã nhận",match:["giao_thanh_cong"]}];function U(t){return["cho_xac_nhan","khong_lien_lac"].includes(t)?1:["da_xac_nhan"].includes(t)?2:["dang_dong_goi","cho_giao"].includes(t)?3:["shop_dang_giao","da_gui_van_chuyen","dang_giao_grab"].includes(t)?4:["giao_thanh_cong"].includes(t)?5:1}function p(t,e){if(!Array.isArray(t))return"";const i=t.find(s=>e.includes(s.status));return i?D(i.at):""}document.addEventListener("DOMContentLoaded",()=>{const t=document.getElementById("trackForm"),e=document.getElementById("trackCode"),i=document.getElementById("trackPhone"),s=document.getElementById("trackSubmitBtn"),l=document.getElementById("trackLoading"),d=document.getElementById("trackError"),r=document.getElementById("trackResult"),v=new URLSearchParams(window.location.search),u=(v.get("code")||"").trim(),_=(v.get("phone")||"").trim();u&&(e.value=u),_&&(i.value=_),u&&_&&b(u,_),t.addEventListener("submit",n=>{n.preventDefault();const a=e.value.trim().toUpperCase(),o=i.value.trim();if(!a||!o){m("Vui lòng nhập cả Mã đơn hàng và Số điện thoại đặt hàng.");return}const h=`${window.location.pathname}?code=${encodeURIComponent(a)}&phone=${encodeURIComponent(o)}`;window.history.replaceState({},"",h),b(a,o)});function m(n){d&&(d.textContent=n,d.hidden=!1),r&&(r.hidden=!0),l&&(l.hidden=!0)}function f(){d&&(d.textContent="",d.hidden=!0)}async function b(n,a){f(),r&&(r.hidden=!0),l&&(l.hidden=!1),s&&(s.disabled=!0);try{const{data:o,error:h}=await V.rpc("track_order",{p_code:n,p_phone:a});if(h)throw new Error(h.message||"Lỗi tra cứu đơn hàng");if(!o||!o.code){m("Không tìm thấy đơn hàng phù hợp. Vui lòng kiểm tra lại Mã đơn hàng (ví dụ: BV261121-0001) và Số điện thoại bạn đã dùng khi đặt hàng.");return}C(o)}catch(o){console.error("Track error:",o),m(o.message||"Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.")}finally{l&&(l.hidden=!0),s&&(s.disabled=!1)}}function C(n){if(f(),!r)return;const a=n.status||"cho_xac_nhan",o=a==="da_huy",h=a==="giao_that_bai",I=a==="dang_hoan",y=U(a),g=n.timeline||[],S={1:p(g,["cho_xac_nhan","khong_lien_lac"]),2:p(g,["da_xac_nhan"]),3:p(g,["dang_dong_goi","cho_giao"]),4:p(g,["shop_dang_giao","da_gui_van_chuyen","dang_giao_grab"]),5:p(g,["giao_thanh_cong"])},N=`Tôi muốn sửa/hủy đơn #${n.code}`;let B=`
      <div class="track-card">
        <!-- Top Order Header -->
        <div class="track-header">
          <div class="track-meta">
            <span class="track-code-label">MÃ ĐƠN HÀNG</span>
            <h2 class="track-code">${n.code}</h2>
          </div>
          <div class="track-status-pill status-${a}">
            ${M[a]||a}
          </div>
        </div>

        ${o?`
          <div class="track-alert alert-cancelled">
            <strong>⚠️ Đơn hàng đã được hủy.</strong> Nếu bạn cần hỗ trợ thêm, vui lòng bấm nút Zalo bên dưới để liên hệ beVIBE.
          </div>
        `:h?`
          <div class="track-alert alert-failed">
            <strong>⚠️ Giao hàng không thành công.</strong> Nhân viên CSKH của beVIBE sẽ liên hệ lại với bạn sớm nhất để hỗ trợ.
          </div>
        `:I?`
          <div class="track-alert alert-failed">
            <strong>📦 Đơn hàng đang được chuyển hoàn về kho beVIBE.</strong>
          </div>
        `:`
          <!-- 5-STEP TIMELINE STEPPER -->
          <div class="track-stepper-wrap">
            <div class="track-stepper">
              ${T.map((c,R)=>{const $=y>c.step,P=y===c.step,L=$?"is-completed":P?"is-active":"is-upcoming",x=S[c.step];return`
                  <div class="stepper-step ${L}">
                    <div class="stepper-node">
                      <div class="stepper-circle">
                        ${$?"✓":c.step}
                      </div>
                      ${R<T.length-1?'<div class="stepper-line"></div>':""}
                    </div>
                    <div class="stepper-content">
                      <span class="stepper-title">${c.title}</span>
                      ${x?`<span class="stepper-time">${x}</span>`:""}
                    </div>
                  </div>
                `}).join("")}
            </div>
          </div>
        `}

        ${a==="giao_thanh_cong"?`
          <div class="track-alert" style="background:#eff6ff; border:1px solid #bfdbfe; color:#1e40af; border-radius:8px; padding:12px 16px; margin:16px 0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <strong style="color:#1d4ed8;">✨ Đơn hàng đã giao thành công!</strong>
              <p style="margin:4px 0 0; font-size:0.88rem; color:#1e3a8a;">Nếu phát hiện lỗi, vỡ hoặc thiếu sản phẩm, vui lòng gửi yêu cầu trong vòng 24 giờ để beVIBE gửi bù miễn phí.</p>
            </div>
            <a href="/doi-tra.html?code=${encodeURIComponent(n.code)}&phone=${encodeURIComponent(n.phone||"")}" style="display:inline-flex; align-items:center; gap:6px; background:#2563eb; color:#fff; padding:8px 14px; border-radius:6px; font-weight:600; font-size:0.88rem; text-decoration:none; white-space:nowrap;">
              🔄 Yêu cầu đổi trả
            </a>
          </div>
        `:""}

        <!-- SHIPPING & CARRIER INFO -->
        <div class="track-info-grid">
          <div class="info-box">
            <h4 class="info-title">🚚 Thông tin giao hàng</h4>
            <div class="info-content">
              ${n.carrier?`
                <div class="info-row">
                  <span class="label">Đơn vị vận chuyển:</span>
                  <strong>${n.carrier}</strong>
                </div>
              `:""}
              ${n.tracking_code?`
                <div class="info-row">
                  <span class="label">Mã vận đơn:</span>
                  <strong>${n.tracking_code}</strong>
                  ${n.tracking_url?`
                    <a href="${n.tracking_url}" target="_blank" rel="noopener noreferrer" class="btn-carrier-link">Tra cứu hãng ↗</a>
                  `:""}
                </div>
              `:""}
              ${n.shipper_name?`
                <div class="info-row">
                  <span class="label">Shipper giao hàng:</span>
                  <strong>${n.shipper_name} ${n.shipper_phone?`(${n.shipper_phone})`:""}</strong>
                </div>
              `:""}
              ${n.expected_from||n.expected_to?`
                <div class="info-row">
                  <span class="label">Dự kiến giao:</span>
                  <strong style="color:#166534;">${w(n.expected_from)} ${n.expected_to?"— "+w(n.expected_to):""}</strong>
                </div>
              `:`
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
                <strong>${n.pay_method==="bank"?"Chuyển khoản ngân hàng (VietQR)":"Thanh toán khi nhận hàng (COD)"}</strong>
              </div>
              <div class="info-row">
                <span class="label">Trạng thái:</span>
                <span class="pay-badge ${n.pay_status==="Đã thanh toán"?"paid":"unpaid"}">
                  ${n.pay_status||"Chưa thanh toán"}
                </span>
              </div>
              <div class="info-row" style="margin-top:8px; padding-top:8px; border-top:1px dashed #e5e7eb;">
                <span class="label" style="font-size:1rem; font-weight:700;">Tổng thanh toán:</span>
                <strong style="font-size:1.25rem; color:#b45309;">${E(n.total)}</strong>
              </div>
            </div>
          </div>
        </div>

        <!-- ITEMS LIST -->
        <div class="track-items-section">
          <h4 class="info-title">📦 Sản phẩm trong đơn</h4>
          <div class="track-items-list">
            ${Array.isArray(n.items)&&n.items.length?n.items.map(c=>`
              <div class="track-item-row">
                <div class="item-name">
                  <strong>${c.name||"Sản phẩm beVIBE"}</strong>
                </div>
                <div class="item-qty">x${c.qty||1}</div>
                <div class="item-price">${E((c.price||0)*(c.qty||1))}</div>
              </div>
            `).join(""):'<p style="color:#6b7280; font-size:0.9rem;">Chi tiết sản phẩm đang được cập nhật.</p>'}
          </div>
        </div>

        <!-- ACTIONS & SUPPORT -->
        <div class="track-actions">
          ${a==="giao_thanh_cong"?`
            <a href="/doi-tra.html?code=${encodeURIComponent(n.code)}&phone=${encodeURIComponent(n.phone||"")}" class="btn-track-return" style="display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:10px 18px; border-radius:8px; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-weight:700; text-decoration:none;">
              🔄 Yêu cầu Đổi / Trả hàng
            </a>
          `:""}
          <a href="https://zalo.me/0338282112" target="_blank" rel="noopener noreferrer" class="btn-track-zalo" id="btnCopyZalo">
            💬 Cần hỗ trợ → Nhắn Zalo
          </a>
          <a href="/" class="btn-track-home">
            ← Tiếp tục mua sắm
          </a>
        </div>
      </div>
    `;r.innerHTML=B,r.hidden=!1;const k=r.querySelector("#btnCopyZalo");k&&k.addEventListener("click",()=>{navigator.clipboard&&navigator.clipboard.writeText(N)})}});
