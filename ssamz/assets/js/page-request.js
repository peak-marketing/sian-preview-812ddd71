import { initPage, $, $$, esc, param, avatarHTML, catLabel, roleLabel, loginUrl, signupUrl, fieldError, toast } from './layout.js';
import { instructors, requests, auth, isDemo } from './store.js';
import { AUDIENCES, REGIONS, REQUEST_MODES, SITE } from './constants.js';
import { todayStr } from './components.js';

function gate(root, title, desc, actions) {
  root.innerHTML = `<div class="panel" style="text-align:center">
    <h2 style="font-size:22px; font-weight:800">${esc(title)}</h2>
    <p class="muted" style="margin-top:8px">${desc}</p>
    <div class="empty-actions">${actions}</div>
    <p class="muted" style="margin-top:20px; font-size:14px">전화로 바로 문의하셔도 됩니다. 고객센터 <b>${SITE.phone}</b></p>
  </div>`;
}

function successView(root, r) {
  root.innerHTML = `<div class="panel" style="text-align:center">
    <h2 style="font-size:22px; font-weight:800">섭외 요청이 접수되었습니다</h2>
    <p class="muted" style="margin-top:8px">‘${esc(r.title)}’ 요청을 담당 매니저에게 전달했습니다.<br>확인 후 입력하신 연락처로 연락드리며, 진행 상태는 마이페이지에서 볼 수 있습니다.</p>
    <div class="empty-actions">
      <a class="btn btn-primary" href="mypage.html#requests">마이페이지에서 보기</a>
      <a class="btn btn-outline" href="instructors.html">강사 더 보기</a>
    </div>
    ${isDemo ? '<p class="note" style="margin-top:24px; text-align:left">미리보기: 대표님께 가는 알림 메일은 관리자 화면의 ‘메일 기록’에서 볼 수 있습니다. 운영 때는 실제 메일로 갑니다.</p>' : ''}
  </div>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function main() {
  const user = await initPage('request');
  const root = $('#request-root');
  const instructorId = param('instructor');

  if (!user) {
    gate(root, '로그인이 필요합니다',
      '내 정보와 신청 내역을 안전하게 확인하려면 로그인해 주세요.<br>학교·기관·기업 담당자는 고객사 회원으로 1분이면 가입할 수 있습니다.',
      `<a class="btn btn-primary" href="${loginUrl()}">로그인 / 회원가입</a><a class="btn btn-outline" href="${signupUrl('client')}">고객사 회원가입</a>`);
    return;
  }
  if (user.role !== 'client') {
    const isAdmin = user.role === 'admin';
    gate(root, '섭외 요청은 고객사 계정으로 할 수 있습니다',
      `지금은 ${esc(roleLabel(user.role))} 계정으로 로그인되어 있습니다.${isAdmin ? '<br>들어온 섭외 요청은 관리자 화면에서 확인합니다.' : ''}`,
      isAdmin
        ? '<a class="btn btn-primary" href="admin.html#requests">관리자 화면에서 요청 보기</a>'
        : '<button type="button" class="btn btn-outline" id="switch-account">로그아웃하고 고객사로 로그인</button>');
    $('#switch-account')?.addEventListener('click', async () => { await auth.signOut(); window.location.href = loginUrl(); });
    return;
  }

  let picked = instructorId ? await instructors.get(instructorId) : null;
  if (picked && !(picked.status === 'approved' && picked.visible)) picked = null;
  // 강사를 골라서 들어오면 '정한 강사에게 요청', 아니면 바로 쓸 수 있게 '강사를 찾아 주세요'
  let type = picked && param('type') !== 'find' ? 'instructor' : 'find';
  const mode0 = param('mode') === 'online' ? 'online' : 'offline';
  const lostNote = instructorId && !picked ? '<p class="note note-brand" style="margin-bottom:16px">고르신 강사를 찾을 수 없어 ‘강사를 찾아 주세요’로 바꿨습니다.</p>' : '';

  root.innerHTML = `
    ${lostNote}
    <form class="panel" id="req-form" novalidate>
      <div class="form-section">
        <h2>요청 방식</h2>
        <div class="seg" role="radiogroup" aria-label="요청 방식">
          <label><input type="radio" name="type" value="instructor"${type === 'instructor' ? ' checked' : ''}><span>정한 강사에게 요청</span></label>
          <label><input type="radio" name="type" value="find"${type === 'find' ? ' checked' : ''}><span>강사를 찾아 주세요 · 교육 문의</span></label>
        </div>
        <div data-type="instructor" style="margin-top:16px">
          ${picked
            ? `<div class="picked">${avatarHTML(picked, 'sm')}<div class="info"><b>${esc(picked.name)}</b><span>${esc(catLabel(picked.category))} · ${esc(picked.title)}</span></div><a class="link nowrap" href="instructors.html">다른 강사 고르기</a></div>`
            : '<p class="note">아직 강사를 고르지 않았습니다. <a class="link" href="instructors.html">강사 찾기</a>에서 강사를 고른 뒤 ‘섭외 요청하기’를 누르시거나, ‘강사를 찾아 주세요’를 골라 조건을 적어 주세요.</p>'}
        </div>
        <div class="field" data-type="find" style="margin-top:16px">
          <label for="findDetail">원하시는 강사 조건 · 교육 문의 내용<span class="req">*</span></label>
          <textarea class="input" id="findDetail" name="findDetail" placeholder="예: 고등학생 대상 진로 특강, 게임·IT 분야 현직자, 강사료 50만원 안팎&#10;교육 프로그램 상담이 필요하시면 상황을 적어 주세요."></textarea>
        </div>
      </div>

      <div class="form-section">
        <h2>강연 정보</h2>
        <div class="form-grid">
          <div class="field span-2"><label for="title">강연 주제·행사명<span class="req">*</span></label><input class="input" id="title" name="title" placeholder="예: 2학년 진로 특강, 학부모 연수" value="${param('ask') === '1' && picked ? esc(`${picked.name} 강사 수업 문의`) : ''}"></div>
          <div class="field"><label for="audience">대상</label><select class="input" id="audience" name="audience"><option value="">고르기</option>${AUDIENCES.map((a) => `<option>${esc(a)}</option>`).join('')}<option>기타</option></select></div>
          <div class="field"><label for="headcount">예상 인원</label><input class="input" id="headcount" name="headcount" inputmode="numeric" placeholder="예: 120"></div>
          <div class="field"><label for="date">희망 날짜<span class="req">*</span></label><input class="input" type="date" id="date" name="date" min="${todayStr()}">
            <label class="check" style="margin-top:4px"><input type="checkbox" id="dateTbd" name="dateTbd"> 일정은 협의할게요</label></div>
          <div class="field"><label for="time">시간</label><input class="input" id="time" name="time" placeholder="예: 오후 2시, 90분"></div>
          <div class="field"><label for="region">지역</label><select class="input" id="region" name="region"><option value="">고르기</option>${REGIONS.slice(1).map((r) => `<option>${esc(r)}</option>`).join('')}<option>온라인</option></select></div>
          <div class="field"><label for="place">장소</label><input class="input" id="place" name="place" placeholder="예: 본교 강당, 온라인"></div>
          <div class="field span-2"><span class="label" id="mode-label">진행 방식</span>
            <div class="seg" role="radiogroup" aria-labelledby="mode-label">${REQUEST_MODES.map((m) => `<label><input type="radio" name="mode" value="${m.id}"${m.id === mode0 ? ' checked' : ''}><span>${esc(m.label)}</span></label>`).join('')}</div></div>
          <div class="field"><label for="budget">강사료 예산</label><input class="input" id="budget" name="budget" placeholder="예: 50만원, 협의"></div>
          <div class="field span-2"><label for="message">요청 내용</label><textarea class="input" id="message" name="message" placeholder="강연 목적, 원하는 내용, 참고할 점을 자유롭게 적어 주세요."></textarea></div>
        </div>
      </div>

      <div class="form-section">
        <h2>담당자 정보</h2>
        <div class="form-grid">
          <div class="field"><label for="org">기관명</label><input class="input" id="org" name="org" value="${esc(user.org)}"></div>
          <div class="field"><label for="contactName">담당자 이름<span class="req">*</span></label><input class="input" id="contactName" name="contactName" autocomplete="name" value="${esc(user.name)}"></div>
          <div class="field"><label for="contactPhone">연락처<span class="req">*</span></label><input class="input" id="contactPhone" name="contactPhone" type="tel" autocomplete="tel" value="${esc(user.phone)}"></div>
          <div class="field"><label for="contactEmail">이메일</label><input class="input" id="contactEmail" name="contactEmail" type="email" autocomplete="email" value="${esc(user.email)}"></div>
        </div>
        <p class="hint" style="margin-top:12px">입력하신 내용은 섭외 진행을 위해 SSAMZ PRO 담당자만 확인합니다.</p>
      </div>

      <div class="form-actions">
        <a class="btn btn-outline" href="${picked ? `instructor.html?id=${encodeURIComponent(picked.id)}` : 'instructors.html'}">취소</a>
        <button class="btn btn-primary btn-lg" type="submit">섭외 요청 보내기</button>
      </div>
    </form>`;

  const form = $('#req-form');
  const showType = () => {
    type = $('input[name="type"]:checked', form).value;
    $$('[data-type]', form).forEach((el) => { el.hidden = el.dataset.type !== type; });
  };
  $$('input[name="type"]', form).forEach((r) => r.addEventListener('change', showType));
  showType();
  $('#dateTbd').addEventListener('change', (e) => {
    $('#date').disabled = e.target.checked;
    if (e.target.checked) $('#date').value = '';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    data.type = type;
    data.instructorId = picked?.id || null;
    data.dateTbd = $('#dateTbd').checked;
    const btn = $('button[type="submit"]', form);
    btn.disabled = true;
    try {
      const r = await requests.create(data);
      successView(root, r);
    } catch (err) {
      fieldError(form, err.message);
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

main();
