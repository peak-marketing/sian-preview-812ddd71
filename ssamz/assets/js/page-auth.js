// 로그인 · 회원가입 · 비밀번호 찾기 (body 의 data-page 로 구분)
import { initPage, $, $$, esc, param, safeNext, fieldError, toast } from './layout.js';
import { auth, demo, isDemo } from './store.js';

const homeFor = (u) => (u.role === 'admin' ? 'admin.html' : u.role === 'instructor' ? 'apply.html' : 'mypage.html');

function busy(form, on) {
  const btn = $('button[type="submit"]', form);
  if (btn) btn.disabled = on;
}

async function loginPage(root) {
  root.innerHTML = `
    <h1>로그인</h1>
    <p class="lead">SSAMZ PRO 계정으로 로그인하세요.</p>
    <form class="panel stack" id="login-form" novalidate>
      <div class="field"><label for="email">이메일</label><input class="input" id="email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="password">비밀번호</label><input class="input" id="password" name="password" type="password" autocomplete="current-password" required></div>
      <div class="form-actions" style="margin-top:4px"><button class="btn btn-primary btn-lg btn-block" type="submit">로그인</button></div>
    </form>
    <p class="auth-links"><a href="signup.html${window.location.search}">회원가입</a><a href="reset.html">비밀번호 찾기</a></p>
    ${isDemo ? `<p class="note" style="margin-top:24px">미리보기 예시 계정 (비밀번호 ${demo.password})<br>${demo.accounts.map((a) => `${a.label}: ${a.email}`).join('<br>')}</p>` : ''}`;
  const form = $('#login-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    busy(form, true);
    try {
      const u = await auth.signIn(form.email.value, form.password.value);
      window.location.href = safeNext(homeFor(u));
    } catch (err) {
      fieldError(form, err.message);
    } finally {
      busy(form, false);
    }
  });
}

async function signupPage(root) {
  let role = param('role') === 'instructor' ? 'instructor' : 'client';
  root.innerHTML = `
    <h1>회원가입</h1>
    <p class="lead">강사를 찾는 학교·기관·기업은 고객사로, 강의하실 분은 강사로 가입해 주세요.</p>
    <form class="panel stack" id="signup-form" novalidate>
      <div class="field"><span class="label" id="role-label">가입 구분</span>
        <div class="seg" role="radiogroup" aria-labelledby="role-label" style="display:flex">
          <label style="flex:1"><input type="radio" name="role" value="client"${role === 'client' ? ' checked' : ''}><span style="display:block; text-align:center">고객사 (학교·기관·기업)</span></label>
          <label style="flex:1"><input type="radio" name="role" value="instructor"${role === 'instructor' ? ' checked' : ''}><span style="display:block; text-align:center">강사</span></label>
        </div></div>
      <div class="field" data-client><label for="org">기관명<span class="req">*</span></label><input class="input" id="org" name="org" placeholder="예: 한빛고등학교 진로상담부" autocomplete="organization"></div>
      <div class="field"><label for="name">이름<span class="req">*</span></label><input class="input" id="name" name="name" autocomplete="name"><p class="hint" data-client>섭외를 맡으시는 담당자 이름을 적어 주세요.</p></div>
      <div class="field"><label for="phone">연락처<span class="req">*</span></label><input class="input" id="phone" name="phone" type="tel" autocomplete="tel" placeholder="010-0000-0000"></div>
      <div class="field"><label for="email">이메일<span class="req">*</span></label><input class="input" id="email" name="email" type="email" autocomplete="email"><p class="hint">로그인 아이디로 쓰고, 알림 메일을 받습니다.</p></div>
      <div class="field"><label for="password">비밀번호<span class="req">*</span></label><input class="input" id="password" name="password" type="password" autocomplete="new-password" placeholder="8자 이상"></div>
      <div class="field"><label for="password2">비밀번호 확인<span class="req">*</span></label><input class="input" id="password2" name="password2" type="password" autocomplete="new-password"></div>
      <div>
        <div class="agree-box"><label class="check"><input type="checkbox" name="agreeTerms"> <span><a class="link" href="terms.html" target="_blank" rel="noopener">이용약관</a>에 동의합니다. <b>(필수)</b></span></label></div>
        <div class="agree-box"><label class="check"><input type="checkbox" name="agreePrivacy"> <span>개인정보 수집·이용에 동의합니다. <b>(필수)</b></span></label>
          <details><summary>내용 보기</summary>
            <p style="margin-top:6px">수집 항목: 이메일, 비밀번호, 이름, 연락처, 기관명(고객사)<br>이용 목적: 회원 관리, 섭외 요청 접수와 연락, 원격화상강의 안내<br>보유 기간: 회원 탈퇴 때까지 (법령에 따라 보관할 기록은 그 기간까지)<br>동의를 거부할 수 있으나, 거부하면 회원가입을 할 수 없습니다. 자세한 내용은 <a class="link" href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>을 확인해 주세요.</p>
          </details></div>
      </div>
      <div class="form-actions" style="margin-top:4px"><button class="btn btn-primary btn-lg btn-block" type="submit">가입하기</button></div>
    </form>
    <p class="auth-links"><span>이미 가입하셨나요?</span><a href="login.html${window.location.search}"><b>로그인</b></a></p>`;
  const form = $('#signup-form');
  const showRole = () => {
    role = $('input[name="role"]:checked', form).value;
    $$('[data-client]', form).forEach((el) => { el.hidden = role !== 'client'; });
  };
  $$('input[name="role"]', form).forEach((r) => r.addEventListener('change', showRole));
  showRole();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.password.value !== form.password2.value) { fieldError(form, '비밀번호 확인이 맞지 않습니다.'); return; }
    busy(form, true);
    try {
      const u = await auth.signUp({
        // form.name 은 폼 자체의 이름이라 칸은 namedItem 으로 읽는다
        role, email: form.email.value, password: form.password.value, name: form.elements.namedItem('name').value, phone: form.phone.value,
        org: form.org.value, agreeTerms: form.agreeTerms.checked, agreePrivacy: form.agreePrivacy.checked,
      });
      toast('가입했습니다.');
      window.location.href = safeNext(homeFor(u));
    } catch (err) {
      fieldError(form, err.message);
    } finally {
      busy(form, false);
    }
  });
}

function newPasswordForm(root, email = '') {
  root.innerHTML = `
    <h1>새 비밀번호 정하기</h1>
    <p class="lead">앞으로 쓰실 비밀번호를 정해 주세요.</p>
    <form class="panel stack" id="newpw-form" novalidate>
      ${isDemo ? `<div class="field"><label for="email">이메일</label><input class="input" id="email" name="email" type="email" value="${esc(email)}"><p class="hint">미리보기에서는 메일 링크 대신 이메일로 찾습니다.</p></div>` : ''}
      <div class="field"><label for="password">새 비밀번호</label><input class="input" id="password" name="password" type="password" autocomplete="new-password" placeholder="8자 이상"></div>
      <div class="field"><label for="password2">새 비밀번호 확인</label><input class="input" id="password2" name="password2" type="password" autocomplete="new-password"></div>
      <div class="form-actions" style="margin-top:4px"><button class="btn btn-primary btn-lg btn-block" type="submit">비밀번호 바꾸기</button></div>
    </form>`;
  const form = $('#newpw-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.password.value !== form.password2.value) { fieldError(form, '비밀번호 확인이 맞지 않습니다.'); return; }
    busy(form, true);
    try {
      await auth.completePasswordReset({ email: form.email?.value, password: form.password.value });
      root.innerHTML = `<h1>비밀번호를 바꿨습니다</h1><p class="lead">새 비밀번호로 로그인해 주세요.</p><a class="btn btn-primary btn-lg btn-block" href="login.html">로그인</a>`;
    } catch (err) {
      fieldError(form, err.message);
    } finally {
      busy(form, false);
    }
  });
}

async function resetPage(root) {
  if (param('step') === 'new') { newPasswordForm(root); return; }
  root.innerHTML = `
    <h1>비밀번호 찾기</h1>
    <p class="lead">가입하신 이메일로 비밀번호를 다시 정하는 링크를 보내 드립니다.</p>
    <form class="panel stack" id="reset-form" novalidate>
      <div class="field"><label for="email">이메일</label><input class="input" id="email" name="email" type="email" autocomplete="email"></div>
      <div class="form-actions" style="margin-top:4px"><button class="btn btn-primary btn-lg btn-block" type="submit">재설정 링크 받기</button></div>
    </form>
    <p class="auth-links"><a href="login.html">로그인으로 돌아가기</a></p>`;
  const form = $('#reset-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    busy(form, true);
    try {
      const email = form.email.value;
      await auth.requestPasswordReset(email);
      root.innerHTML = `
        <h1>메일을 보냈습니다</h1>
        <p class="lead">가입된 이메일이라면 비밀번호 재설정 링크가 도착합니다. 메일이 보이지 않으면 스팸함도 확인해 주세요.</p>
        ${isDemo ? '<p class="note" style="margin-bottom:16px">미리보기에서는 메일을 실제로 보내지 않습니다. 아래 버튼으로 메일 속 링크를 누른 다음 화면을 볼 수 있습니다.</p><button type="button" class="btn btn-primary btn-block" id="demo-next">메일 속 링크 누른 화면 보기</button>' : '<a class="btn btn-outline btn-block" href="login.html">로그인으로 돌아가기</a>'}`;
      $('#demo-next')?.addEventListener('click', () => newPasswordForm(root, email));
    } catch (err) {
      fieldError(form, err.message);
    } finally {
      busy(form, false);
    }
  });
}

async function main() {
  const user = await initPage('');
  const root = $('#auth-root');
  const page = document.body.dataset.page;
  if (user && page !== 'reset') {
    root.innerHTML = `<h1>이미 로그인되어 있습니다</h1><p class="lead">${esc(user.name)}님으로 로그인된 상태입니다.</p>
      <div class="stack"><a class="btn btn-primary btn-lg btn-block" href="${safeNext(homeFor(user))}">계속하기</a>
      <button type="button" class="btn btn-outline btn-block" id="logout">다른 계정으로 로그인</button></div>`;
    $('#logout').addEventListener('click', async () => { await auth.signOut(); window.location.reload(); });
    return;
  }
  if (page === 'login') await loginPage(root);
  else if (page === 'signup') await signupPage(root);
  else await resetPage(root);
}

main();
