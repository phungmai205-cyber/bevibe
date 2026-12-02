import { supabase } from './supabase-client.js';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('returnForm');
  const codeIn = document.getElementById('returnCode');
  const phoneIn = document.getElementById('returnPhone');
  const reasonIn = document.getElementById('returnReason');
  const photoIn = document.getElementById('photoInput');
  const previewDiv = document.getElementById('previewPhotos');
  const bankWrap = document.getElementById('bankInfoWrap');
  const bankNameIn = document.getElementById('bankName');
  const bankAccountIn = document.getElementById('bankAccount');
  const bankOwnerIn = document.getElementById('bankOwner');
  const policyText = document.getElementById('policyNoteText');
  const alertErr = document.getElementById('returnAlertErr');
  const btnSubmit = document.getElementById('btnSubmitReturn');
  const successBox = document.getElementById('returnSuccess');
  const successCode = document.getElementById('successOrderCode');

  // 1. Pre-fill from URL params
  const params = new URLSearchParams(window.location.search);
  const codeParam = params.get('code') || params.get('order') || '';
  const phoneParam = params.get('phone') || '';
  const typeParam = params.get('type') || params.get('t') || '';

  if (codeParam && codeIn) codeIn.value = codeParam.trim().toUpperCase();
  if (phoneParam && phoneIn) phoneIn.value = phoneParam.trim();

  // 2. Radio card styling and policy text
  const typeRadios = document.querySelectorAll('input[name="requestType"]');
  const typeCards = document.querySelectorAll('.type-card');

  const POLICY_NOTES = {
    loi_san_pham: 'Chính sách: beVIBE gửi bù hàng mới trong vòng 5 ngày và chịu 100% chi phí vận chuyển. Yêu cầu trong vòng 24 giờ sau khi nhận hàng.',
    doi_y: 'Chính sách: Đổi sang sản phẩm khác trong vòng 5 ngày. Hàng chưa qua sử dụng, còn nguyên tem mác bao bì. Mỗi sản phẩm đổi 1 lần, khách trả phí ship 2 chiều.',
    kich_ung: 'Chính sách: Hoàn tiền trong vòng 5 ngày làm việc qua chuyển khoản ngân hàng. Vui lòng cung cấp thông tin tài khoản bên dưới và ảnh tình trạng da.'
  };

  function updateTypeView(val) {
    typeCards.forEach(c => {
      const radio = c.querySelector('input[type="radio"]');
      c.classList.toggle('is-selected', radio && radio.value === val);
    });

    if (policyText) policyText.textContent = POLICY_NOTES[val] || '';

    if (bankWrap) {
      if (val === 'kich_ung') {
        bankWrap.style.display = 'block';
        bankNameIn.setAttribute('required', 'true');
        bankAccountIn.setAttribute('required', 'true');
        bankOwnerIn.setAttribute('required', 'true');
      } else {
        bankWrap.style.display = 'none';
        bankNameIn.removeAttribute('required');
        bankAccountIn.removeAttribute('required');
        bankOwnerIn.removeAttribute('required');
      }
    }
  }

  typeRadios.forEach(r => {
    r.addEventListener('change', () => {
      updateTypeView(r.value);
    });
  });

  if (typeParam && POLICY_NOTES[typeParam]) {
    const targetRadio = document.querySelector(`input[name="requestType"][value="${typeParam}"]`);
    if (targetRadio) {
      targetRadio.checked = true;
      updateTypeView(typeParam);
    }
  }

  // 3. Photo preview
  const photosList = [];
  if (photoIn) {
    photoIn.addEventListener('change', () => {
      previewDiv.innerHTML = '';
      photosList.length = 0;
      const files = Array.from(photoIn.files || []).slice(0, 5); // tối đa 5 ảnh
      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          photosList.push(e.target.result);
          const img = document.createElement('img');
          img.src = e.target.result;
          previewDiv.appendChild(img);
        };
        reader.readAsDataURL(file);
      });
    });
  }

  // 4. Form Submit
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertErr.style.display = 'none';
      alertErr.textContent = '';

      const code = (codeIn.value || '').trim().toUpperCase();
      const phone = (phoneIn.value || '').trim();
      const reason = (reasonIn.value || '').trim();
      const selectedType = document.querySelector('input[name="requestType"]:checked')?.value || 'loi_san_pham';

      if (!code || !phone || !reason) {
        alertErr.textContent = 'Vui lòng điền đầy đủ các thông tin bắt buộc (*).';
        alertErr.style.display = 'block';
        return;
      }

      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<span>Đang gửi yêu cầu đổi trả…</span>';

      const payload = {
        code,
        phone,
        requestType: selectedType,
        reason,
        photos: photosList,
        bankName: bankNameIn ? bankNameIn.value.trim() : '',
        bankAccount: bankAccountIn ? bankAccountIn.value.trim() : '',
        bankOwner: bankOwnerIn ? bankOwnerIn.value.trim().toUpperCase() : ''
      };

      try {
        const { data: res, error: rpcErr } = await supabase.rpc('create_return_request', { p: payload });

        if (rpcErr) {
          throw new Error(rpcErr.message || 'Không thể tạo yêu cầu đổi trả.');
        }

        if (!res || !res.ok) {
          throw new Error((res && res.error) || 'Gửi yêu cầu không thành công.');
        }

        // Thành công
        form.style.display = 'none';
        if (successCode) successCode.textContent = `#${code}`;
        if (successBox) successBox.style.display = 'block';
        window.scrollTo({ top: 0, behavior: 'smooth' });

      } catch (err) {
        alertErr.textContent = 'Lỗi gửi yêu cầu: ' + (err.message || 'Vui lòng kiểm tra lại mã đơn và số điện thoại.');
        alertErr.style.display = 'block';
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<span>Gửi yêu cầu đổi trả →</span>';
      }
    });
  }
});
