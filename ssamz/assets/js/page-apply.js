import { initPage, $, esc, roleLabel, loginUrl, signupUrl, fieldError, toast, statusHTML, ICON } from './layout.js';
import { instructors, auth } from './store.js';
import { instructorFormHTML, bindInstructorForm } from './instructor-form.js';

function introView(root) {
  root.innerHTML = `<div class="panel">
    <h2 style="font-size:22px; font-weight:800">SSAMZ PRO 강사로 등록하세요</h2>
    <p class="muted" style="margin-top:8px">학교·교육청·기업에서 강사를 찾을 때 SSAMZ PRO가 직접 연결해 드립니다.</p>
    <ul class="bullets" style="margin-top:16px">
      <li>강사 회원으로 가입한 뒤 프로필을 작성합니다.</li>
      <li>관리자가 내용을 확인하면 강사 목록에 공개됩니다.</li>
      <li>섭외 요청은 SSAMZ PRO 매니저가 받아 일정·강사료를 조율해 연락드립니다.</li>
      <li>연락처는 공개되지 않습니다.</li>
    </ul>
    <div class="form-actions" style="justify-content:flex-start">
      <a class="btn btn-primary btn-lg" href="${signupUrl('instructor')}">강사 회원가입</a>
      <a class="btn btn-outline btn-lg" href="${loginUrl()}">이미 가입했어요</a>
    </div>
  </div>`;
}

function statusBlock(t) {
  if (!t) return '<p class="note note-brand">아래 프로필을 작성해 저장하시면 관리자가 확인한 뒤 강사 목록에 공개합니다.</p>';
  let line;
  if (t.status === 'pending') line = `${statusHTML('instructor', 'pending', '승인 대기 중')} <span class="muted">관리자가 확인하면 강사 목록에 공개됩니다.</span>`;
  else if (t.status === 'rejected') line = `${statusHTML('instructor', 'rejected', '반려')} <span class="muted">${t.rejectReason ? `사유: ${esc(t.rejectReason)}. ` : ''}고쳐서 다시 저장하면 다시 확인합니다.</span>`;
  else if (t.visible) line = `${statusHTML('instructor', 'approved', '공개 중')} <a class="link" href="instructor.html?id=${encodeURIComponent(t.id)}">내 강사 페이지 보기 ${ICON.arrow}</a>`;
  else line = `${statusHTML('instructor', 'hidden', '승인됨 · 지금은 비공개')} <span class="muted">공개 여부는 관리자가 정합니다.</span>`;
  return `<div class="panel" style="padding:18px 22px; margin-bottom:16px"><p class="inline" style="gap:10px">${line}</p></div>`;
}

async function profileView(root, user) {
  const mine = await instructors.mine();
  root.innerHTML = `
    <div id="apply-status">${statusBlock(mine)}</div>
    <form class="panel" id="inst-form" novalidate>
      ${instructorFormHTML(mine || { name: user.name }, { contact: mine?.contact || { phone: user.phone }, email: user.email })}
      <div class="form-actions"><button class="btn btn-primary btn-lg" type="submit">${mine ? '프로필 저장' : '등록 신청하기'}</button></div>
    </form>`;
  const form = $('#inst-form');
  const read = bindInstructorForm(form, mine || {});
  let existing = !!mine;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { data, contact } = read();
    const btn = $('button[type="submit"]', form);
    btn.disabled = true;
    try {
      const saved = await instructors.saveMine(data, contact);
      fieldError(form, '');
      $('#apply-status').innerHTML = statusBlock(saved);
      btn.textContent = '프로필 저장';
      toast(existing ? '프로필을 저장했습니다.' : '등록 신청을 마쳤습니다. 관리자가 확인한 뒤 공개됩니다.');
      existing = true;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      fieldError(form, err.message);
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

async function main() {
  const user = await initPage('apply');
  const root = $('#apply-root');
  if (!user) { introView(root); return; }
  if (user.role !== 'instructor') {
    const isAdmin = user.role === 'admin';
    root.innerHTML = `<div class="panel" style="text-align:center">
      <h2 style="font-size:22px; font-weight:800">강사 등록은 강사 회원으로 할 수 있습니다</h2>
      <p class="muted" style="margin-top:8px">지금은 ${esc(roleLabel(user.role))} 계정으로 로그인되어 있습니다.${isAdmin ? '<br>관리자는 관리자 화면에서 강사를 직접 추가할 수 있습니다.' : ''}</p>
      <div class="empty-actions">${isAdmin
        ? '<a class="btn btn-primary" href="admin.html#instructors">관리자 화면에서 강사 추가</a>'
        : '<button type="button" class="btn btn-outline" id="switch">로그아웃하고 강사로 가입</button>'}</div>
    </div>`;
    $('#switch')?.addEventListener('click', async () => { await auth.signOut(); window.location.href = 'signup.html?role=instructor&next=apply.html'; });
    return;
  }
  await profileView(root, user);
}

main();
