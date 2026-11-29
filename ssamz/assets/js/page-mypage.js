import { initPage, $, $$, esc, loginUrl, roleLabel, statusHTML, fmtDate, fmtDay, fmtDateTime, emptyHTML, fieldError, toast, avatarHTML, catLabel, ICON } from './layout.js';
import { requests, lectures, instructors, auth } from './store.js';
import { REQUEST_STATUS, SITE } from './constants.js';
import { lectureCard, requestRows, kvHTML } from './components.js';

const TABS = {
  client: [['requests', '섭외 요청'], ['lectures', '화상강의'], ['account', '내 정보']],
  instructor: [['profile', '강사 프로필'], ['lectures', '화상강의'], ['account', '내 정보']],
  admin: [['admin', '관리'], ['account', '내 정보']],
};

let user = null;

async function requestsView(panel) {
  const list = await requests.mine();
  if (!list.length) {
    panel.innerHTML = emptyHTML('아직 섭외 요청이 없습니다', '강사를 고르거나, 원하는 조건을 남겨 강사를 찾아 달라고 요청해 보세요.',
      '<a class="btn btn-primary" href="instructors.html">강사 찾기</a><a class="btn btn-outline" href="request.html?type=find">강사 찾아 달라고 요청</a>');
    return;
  }
  const label = (s) => REQUEST_STATUS.find((x) => x.id === s)?.label || s;
  panel.innerHTML = `<div class="req-list">${list.map((r) => `
    <details class="req-item">
      <summary>
        <span class="req-title">${esc(r.title)}</span>
        ${statusHTML('request', r.status)}
        <span class="req-meta">${r.type === 'find' ? '강사 찾아 달라는 요청' : `요청 강사 ${esc(r.instructorName)}`} · ${r.dateTbd ? '일정 협의' : esc(fmtDate(r.date))} · 접수 ${esc(fmtDay(r.createdAt))}</span>
      </summary>
      <div class="req-body">
        ${kvHTML(requestRows(r))}
        <p class="timeline">${(r.history || []).map((h) => `<span>${esc(label(h.status))} ${esc(fmtDateTime(h.at))}</span>`).join('')}</p>
      </div>
    </details>`).join('')}</div>
    <p class="hint" style="margin-top:16px">요청 내용을 바꾸거나 취소하시려면 담당 매니저 또는 고객센터(${SITE.phone})로 알려 주세요.</p>`;
}

async function lecturesView(panel) {
  const list = await lectures.mine();
  panel.innerHTML = list.length
    ? `<div class="lec-grid">${list.map((l) => lectureCard(l, { showOrg: user.role === 'instructor' })).join('')}</div>`
    : emptyHTML('잡힌 화상강의가 없습니다', '원격 화상으로 섭외가 확정되면 이곳에 줌 입장 링크가 올라옵니다.');
}

async function profileView(panel) {
  const t = await instructors.mine();
  if (!t) {
    panel.innerHTML = emptyHTML('아직 강사 프로필이 없습니다', '프로필을 등록하면 관리자 확인을 거쳐 강사 목록에 공개됩니다.', '<a class="btn btn-primary" href="apply.html">프로필 등록하기</a>');
    return;
  }
  const state = t.status === 'pending' ? statusHTML('instructor', 'pending', '승인 대기 중')
    : t.status === 'rejected' ? statusHTML('instructor', 'rejected', '반려')
      : t.visible ? statusHTML('instructor', 'approved', '공개 중') : statusHTML('instructor', 'hidden', '승인됨 · 지금은 비공개');
  panel.innerHTML = `<div class="panel">
    <div class="profile-head" style="padding-bottom:0">
      ${avatarHTML(t, 'lg')}
      <div>
        <p class="cat">${esc(catLabel(t.category))}</p>
        <h1 style="font-size:24px">${esc(t.name)}</h1>
        <p class="title">${esc(t.title)}</p>
        <p style="margin-top:10px">${state}</p>
        ${t.status === 'rejected' && t.rejectReason ? `<p class="muted" style="margin-top:4px">사유: ${esc(t.rejectReason)}</p>` : ''}
      </div>
    </div>
    <div class="form-actions" style="justify-content:flex-start">
      <a class="btn btn-primary" href="apply.html">프로필 고치기</a>
      <a class="btn btn-outline" href="instructor.html?id=${encodeURIComponent(t.id)}">내 강사 페이지 보기</a>
    </div>
  </div>`;
}

function adminView(panel) {
  panel.innerHTML = `<div class="panel">
    <h2 style="font-size:19px; font-weight:800">관리자 계정입니다</h2>
    <p class="muted" style="margin-top:6px">섭외 요청, 강사 승인, 화상강의 링크 입력은 관리자 화면에서 합니다.</p>
    <div class="form-actions" style="justify-content:flex-start"><a class="btn btn-primary" href="admin.html">관리자 화면 열기 ${ICON.arrow}</a></div>
  </div>`;
}

function accountView(panel) {
  panel.innerHTML = `
    <form class="panel stack" id="me-form" novalidate style="max-width:620px">
      <h2 style="font-size:18px; font-weight:700">기본 정보</h2>
      <div class="field"><span class="label">이메일 (로그인 아이디)</span><p>${esc(user.email)}</p></div>
      ${user.role === 'client' ? `<div class="field"><label for="m-org">기관명</label><input class="input" id="m-org" name="org" value="${esc(user.org)}"></div>` : ''}
      <div class="field"><label for="m-name">이름</label><input class="input" id="m-name" name="person" value="${esc(user.name)}"></div>
      <div class="field"><label for="m-phone">연락처</label><input class="input" id="m-phone" name="phone" type="tel" value="${esc(user.phone)}"></div>
      <div class="form-actions" style="margin-top:4px"><button class="btn btn-primary" type="submit">저장</button></div>
    </form>
    <form class="panel stack" id="pw-form" novalidate style="max-width:620px; margin-top:16px">
      <h2 style="font-size:18px; font-weight:700">비밀번호 바꾸기</h2>
      <div class="field"><label for="p-old">지금 비밀번호</label><input class="input" id="p-old" name="old" type="password" autocomplete="current-password"></div>
      <div class="field"><label for="p-new">새 비밀번호</label><input class="input" id="p-new" name="next" type="password" autocomplete="new-password" placeholder="8자 이상"></div>
      <div class="field"><label for="p-new2">새 비밀번호 확인</label><input class="input" id="p-new2" name="next2" type="password" autocomplete="new-password"></div>
      <div class="form-actions" style="margin-top:4px"><button class="btn btn-outline" type="submit">비밀번호 바꾸기</button></div>
    </form>
    <p class="hint" style="margin-top:16px">회원 탈퇴는 고객센터(${SITE.phone}, ${esc(SITE.email)})로 요청해 주세요.</p>`;
  const me = $('#me-form');
  me.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      user = await auth.updateMe({ name: me.person.value, phone: me.phone.value, org: me.org?.value });
      fieldError(me, '');
      toast('저장했습니다.');
    } catch (err) { fieldError(me, err.message); }
  });
  const pw = $('#pw-form');
  pw.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (pw.next.value !== pw.next2.value) { fieldError(pw, '새 비밀번호 확인이 맞지 않습니다.'); return; }
    try {
      await auth.changePassword(pw.old.value, pw.next.value);
      pw.reset();
      fieldError(pw, '');
      toast('비밀번호를 바꿨습니다.');
    } catch (err) { fieldError(pw, err.message); }
  });
}

const VIEWS = { requests: requestsView, lectures: lecturesView, profile: profileView, admin: adminView, account: accountView };

async function show(tab) {
  const tabs = TABS[user.role];
  const id = tabs.some(([k]) => k === tab) ? tab : tabs[0][0];
  $$('#my-tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
  const panel = $('#my-panel');
  panel.innerHTML = '<p class="loading">불러오는 중입니다…</p>';
  await VIEWS[id](panel);
}

async function main() {
  user = await initPage('mypage');
  if (!user) { window.location.replace(loginUrl()); return; }
  const root = $('#my-root');
  root.innerHTML = `
    <div class="my-head">
      <div><h1>마이페이지</h1><p>${esc(user.name)}님 · ${esc(roleLabel(user.role))}${user.org ? ` · ${esc(user.org)}` : ''}</p></div>
      ${user.role === 'client' ? '<a class="btn btn-primary" href="request.html">새 섭외 요청</a>' : ''}
    </div>
    <div class="tabs" id="my-tabs" role="tablist">${TABS[user.role].map(([k, label]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="false">${label}</button>`).join('')}</div>
    <div id="my-panel" role="tabpanel"></div>`;
  $('#my-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    window.history.replaceState(null, '', `#${b.dataset.tab}`);
    show(b.dataset.tab);
  });
  await show(window.location.hash.slice(1));
}

main();
