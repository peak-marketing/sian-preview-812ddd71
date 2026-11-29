import { initPage, $, esc, needLoginHTML, fieldError, toast, kakaoLinkHTML, ICON } from './layout.js';
import { requests } from './store.js';
import { SITE } from './constants.js';

// 이용안내 › 이용 문의: 로그인한 회원이 남기면 관리자 화면 섭외 요청 목록에 '이용 문의'로 들어간다 (대표님 메일 알림)
async function main() {
  const user = await initPage('guide');
  const root = $('#contact-root');
  if (!user) { root.innerHTML = needLoginHTML(); return; }
  root.innerHTML = `
    <div class="page-narrow">
      <form class="panel stack" id="contact-form" novalidate>
        <p class="muted">사이트 이용, 회원·강사 등록, 원격 수업 참여 방법 등 궁금한 점을 남겨 주세요. 강사 섭외는 <a class="link" href="request.html">강사 섭외 문의하기</a>로 남겨 주시면 더 빠릅니다.</p>
        <div class="field"><label for="c-title">문의 제목<span class="req">*</span></label><input class="input" id="c-title" name="title"></div>
        <div class="field"><label for="c-msg">문의 내용<span class="req">*</span></label><textarea class="input" id="c-msg" name="message" style="min-height:150px"></textarea></div>
        <div class="field"><label for="c-phone">연락받을 번호</label><input class="input" id="c-phone" name="phone" type="tel" value="${esc(user.phone)}"></div>
        <div class="form-actions" style="margin-top:4px"><button class="btn btn-primary btn-lg" type="submit">문의 남기기</button></div>
      </form>
      <p class="phone-line" style="margin-top:18px">${ICON.phone} 고객센터 ${SITE.phone} · ${esc(SITE.hours)}</p>
      ${kakaoLinkHTML()}
    </div>`;
  const form = $('#contact-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      // form.title 은 폼 자체의 속성이라 칸은 namedItem 으로 읽는다
      await requests.contact({ title: form.elements.namedItem('title').value, message: form.message.value, contactPhone: form.phone.value });
      root.innerHTML = `<div class="page-narrow"><div class="panel" style="text-align:center"><h2 style="font-size:21px; font-weight:800">문의가 접수되었습니다</h2><p class="muted" style="margin-top:8px">담당자가 확인한 뒤 연락드리겠습니다.</p><div class="empty-actions"><a class="btn btn-outline" href="index.html">처음 화면으로</a></div></div></div>`;
      toast('이용 문의를 남겼습니다.');
    } catch (err) { fieldError(form, err.message); }
  });
}

main();
