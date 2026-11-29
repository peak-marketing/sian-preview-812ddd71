// 모든 화면이 함께 쓰는 머리글·바닥글·미리보기 띠와 작은 도구들
import { SITE, CATEGORIES, REQUEST_STATUS, INSTRUCTOR_STATUS, ROLES, MODES } from './constants.js';
import { auth, demo, isDemo } from './store.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function param(name) { return new URLSearchParams(window.location.search).get(name); }

// 주소창의 ?조건 을 바꾼다 (새로고침 없이). 빈 값은 지운다.
export function setParams(obj) {
  const sp = new URLSearchParams(window.location.search);
  Object.entries(obj).forEach(([k, v]) => {
    if (v === '' || v == null || v === false) sp.delete(k); else sp.set(k, v);
  });
  const qs = sp.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
}

export const catLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || '';
export const roleLabel = (id) => ROLES.find((r) => r.id === id)?.label || '';
export const modeLabels = (ids = []) => MODES.filter((m) => ids.includes(m.id)).map((m) => m.label);

export function statusHTML(kind, id, extraLabel) {
  const list = kind === 'request' ? REQUEST_STATUS : INSTRUCTOR_STATUS;
  const label = extraLabel || list.find((s) => s.id === id)?.label || id;
  return `<span class="status status-${esc(id)}">${esc(label)}</span>`;
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export function fmtDate(ymd) {
  if (!ymd) return '';
  const [y, m, d] = String(ymd).split('-').map(Number);
  if (!y || !m || !d) return String(ymd);
  const dt = new Date(y, m - 1, d);
  const thisYear = new Date().getFullYear();
  return `${y !== thisYear ? `${y}년 ` : ''}${m}월 ${d}일 (${WEEK[dt.getDay()]})`;
}
export function fmtDateTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
export function fmtDay(isoStr) { return fmtDateTime(isoStr).slice(0, 10); }

export function linesOf(text) {
  return String(text ?? '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

// 사진이 없으면 이름 첫 글자로 동그라미를 만든다
export function avatarHTML(t, size = 'md') {
  const name = t?.name || '';
  if (t?.photo) return `<span class="avatar avatar-${size}"><img src="${esc(t.photo)}" alt="${esc(name)} 사진" loading="lazy"></span>`;
  const tone = { ebs: 'a', job: 'b', celeb: 'c', self: 'd', legal: 'e' }[t?.category] || 'a';
  return `<span class="avatar avatar-${size} avatar-tone-${tone}" aria-hidden="true">${esc(name.slice(0, 1))}</span>`;
}

export function youtubeId(url) {
  const s = String(url || '');
  const m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  return m ? m[1] : '';
}

let toastTimer = null;
export function toast(msg, kind = 'ok') {
  let el = $('#toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.className = `toast toast-${kind} show`;
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

export function currentPath() {
  const file = window.location.pathname.split('/').pop() || 'index.html';
  return `${file}${window.location.search}${window.location.hash}`;
}
export function loginUrl(role) {
  return `login.html?next=${encodeURIComponent(currentPath())}${role ? `&role=${role}` : ''}`;
}
export function signupUrl(role) {
  return `signup.html?next=${encodeURIComponent(currentPath())}${role ? `&role=${role}` : ''}`;
}
// next 에는 같은 사이트 안의 화면 이름만 받는다 (다른 사이트로 넘기지 않게)
export function safeNext(fallback) {
  const n = param('next');
  if (n && /^[\w-]+\.html([?#].*)?$/.test(n)) return n;
  return fallback;
}

export function emptyHTML(title, desc = '', actions = '') {
  return `<div class="empty"><p class="empty-title">${esc(title)}</p>${desc ? `<p class="empty-desc">${esc(desc)}</p>` : ''}${actions ? `<div class="empty-actions">${actions}</div>` : ''}</div>`;
}

export function fieldError(form, msg) {
  let el = $('.form-error', form);
  if (!el) {
    el = document.createElement('p');
    el.className = 'form-error';
    el.setAttribute('role', 'alert');
    const actions = $('.form-actions', form);
    form.insertBefore(el, actions || null);
  }
  el.textContent = msg || '';
  el.hidden = !msg;
  if (msg) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

// 사진을 정사각형 가까이 줄여서 data URL 로 만든다 (미리보기 저장용, 운영에서는 파일 저장소에 올림)
export function resizeImage(file, max = 480) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) { reject(new Error('사진 파일(JPG, PNG)을 골라 주세요.')); return; }
    if (file.size > 10 * 1024 * 1024) { reject(new Error('사진은 10MB 이하로 골라 주세요.')); return; }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('사진을 읽지 못했습니다. 다른 파일을 골라 주세요.')); };
    img.src = url;
  });
}

// ── 창(모달) ────────────────────────────────────────
export function openModal({ title, body, foot = '', wide = false, onClose } = {}) {
  const dlg = document.createElement('dialog');
  dlg.className = `modal${wide ? ' modal-wide' : ''}`;
  dlg.innerHTML = `
    <form method="dialog" class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" value="close" aria-label="닫기">${ICON.close}</button></form>
    <div class="modal-body" tabindex="-1" autofocus>${body}</div>
    ${foot ? `<div class="modal-foot">${foot}</div>` : ''}`;
  document.body.appendChild(dlg);
  dlg.addEventListener('close', () => { dlg.remove(); if (onClose) onClose(); });
  dlg.showModal();
  return dlg;
}

export const ICON = {
  search: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
  video: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/></svg>',
  phone: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/></svg>',
  chat: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 3.5c-5.25 0-9.5 3.33-9.5 7.44 0 2.66 1.78 5 4.46 6.31l-.9 3.3c-.08.3.26.54.52.37l3.94-2.6c.48.05.97.08 1.48.08 5.25 0 9.5-3.33 9.5-7.46S17.25 3.5 12 3.5z"/></svg>',
};

// 카카오톡 상담 (무료: 대표님 카카오톡 채널 또는 오픈채팅 주소). 주소가 없으면 미리보기에서만 '연결 예정'으로 보인다
function kakaoAttrs() {
  return SITE.kakaoUrl
    ? ` href="${esc(SITE.kakaoUrl)}" target="_blank" rel="noopener"`
    : ' href="#kakao" data-kakao-pending';
}
export function kakaoLinkHTML() {
  if (!SITE.kakaoUrl && !isDemo) return '';
  return `<p class="phone-line"><a class="kakao-link"${kakaoAttrs()}>${ICON.chat} 카카오톡 상담</a></p>`;
}
function renderKakaoFab() {
  if ((!SITE.kakaoUrl && !isDemo) || $('.kakao-fab')) return;
  const a = document.createElement('div');
  a.innerHTML = `<a class="kakao-fab"${kakaoAttrs()} aria-label="카카오톡으로 상담하기">${ICON.chat}<span>카톡 상담</span></a>`;
  document.body.appendChild(a.firstElementChild);
}

// ── 머리글·바닥글 ───────────────────────────────────
const NAV = [
  { id: 'instructors', href: 'instructors.html', label: '강사 찾기' },
  { id: 'request', href: 'request.html', label: '섭외 요청' },
  { id: 'live', href: 'live.html', label: '원격화상강의' },
  { id: 'apply', href: 'apply.html', label: '강사 등록' },
  { id: 'guide', href: 'index.html#how', label: '이용안내' },
];

const LOGO = '<span class="logo-a">SSAMZ</span><span class="logo-b">PRO</span>';

function accountLinks(user) {
  if (!user) {
    return `<a class="btn btn-ghost btn-sm" href="${loginUrl()}">로그인</a><a class="btn btn-primary btn-sm" href="signup.html">회원가입</a>`;
  }
  return `${user.role === 'admin' ? '<a class="btn btn-outline btn-sm" href="admin.html">관리자 화면</a>' : ''}
    <a class="user-link" href="mypage.html">${esc(user.name)}<small>${esc(roleLabel(user.role))}</small></a>
    <button type="button" class="btn btn-ghost btn-sm" data-logout>로그아웃</button>`;
}

function renderHeader(user, active) {
  const el = $('#site-header');
  if (!el) return;
  el.className = 'site-header';
  el.innerHTML = `
    <div class="wrap header-in">
      <a class="logo" href="index.html" aria-label="${SITE.name} 처음 화면">${LOGO}</a>
      <nav class="gnb" id="gnb" aria-label="주 메뉴">
        ${NAV.map((n) => `<a href="${n.href}"${n.id === active ? ' aria-current="page"' : ''}>${n.label}</a>`).join('')}
        <div class="gnb-account">${accountLinks(user)}</div>
      </nav>
      <div class="header-account">${accountLinks(user)}</div>
      <button type="button" class="menu-btn" aria-label="메뉴 열기" aria-expanded="false" aria-controls="gnb">${ICON.menu}</button>
    </div>`;
  const btn = $('.menu-btn', el);
  btn.addEventListener('click', () => {
    const open = el.classList.toggle('menu-open');
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    btn.innerHTML = open ? ICON.close : ICON.menu;
  });
  $$('#gnb a', el).forEach((a) => a.addEventListener('click', () => el.classList.remove('menu-open')));
  $$('[data-logout]', el).forEach((b) => b.addEventListener('click', async () => {
    await auth.signOut();
    window.location.href = 'index.html';
  }));
}

function renderFooter() {
  const el = $('#site-footer');
  if (!el) return;
  el.className = 'site-footer';
  el.innerHTML = `
    <div class="wrap footer-in">
      <div class="footer-top">
        <a class="logo logo-sm" href="index.html">${LOGO}</a>
        <nav class="footer-links" aria-label="바닥 메뉴">
          <a href="instructors.html">강사 찾기</a><a href="request.html">섭외 요청</a><a href="apply.html">강사 등록</a>
          ${SITE.kakaoUrl || isDemo ? `<a${kakaoAttrs()}>카카오톡 상담</a>` : ''}
          <a href="terms.html">이용약관</a><a href="privacy.html"><b>개인정보처리방침</b></a>
        </nav>
      </div>
      <div class="footer-info">
        <p><b>고객센터 ${SITE.phone}</b><span>${esc(SITE.hours)}</span><span>이메일 ${esc(SITE.email)}</span></p>
        <p><span>상호 ${esc(SITE.company)}</span><span>대표 ${esc(SITE.ceo)}</span><span>사업자등록번호 ${esc(SITE.bizno)}</span></p>
        <p><span>주소 ${esc(SITE.address)}</span></p>
      </div>
      <p class="copy">© ${new Date().getFullYear()} ${SITE.name}. All rights reserved.</p>
    </div>`;
}

function renderDemoBar(user) {
  const el = $('#demo-bar');
  if (!el) return;
  el.className = 'demo-bar';
  const who = user ? `${roleLabel(user.role)} 계정(${esc(user.name)})으로 보는 중` : '로그인 전 화면';
  el.innerHTML = `
    <div class="wrap demo-in">
      <p><b>미리보기</b><span class="demo-long">예시 자료로 만든 1차 화면입니다. 입력한 내용은 이 브라우저에만 저장됩니다.</span> <span class="demo-who">${who}</span></p>
      <div class="demo-actions" role="group" aria-label="예시 계정으로 보기">
        ${demo.accounts.map((a) => `<button type="button" data-demo-login="${a.role}"${user?.role === a.role && user?.email === a.email ? ' aria-pressed="true"' : ''}>${a.label}로 보기</button>`).join('')}
        ${user ? '<button type="button" data-demo-logout>로그아웃</button>' : ''}
        <button type="button" data-demo-reset title="예시 자료를 처음 상태로 되돌립니다">처음 상태로</button>
      </div>
    </div>`;
  $$('[data-demo-login]', el).forEach((b) => b.addEventListener('click', async () => {
    const role = b.dataset.demoLogin;
    await demo.loginAs(role);
    if (role === 'admin') window.location.href = 'admin.html';
    else window.location.reload();
  }));
  $('[data-demo-logout]', el)?.addEventListener('click', async () => { await auth.signOut(); window.location.reload(); });
  $('[data-demo-reset]', el)?.addEventListener('click', async () => {
    if (!window.confirm('예시 자료를 처음 상태로 되돌릴까요? 미리보기에서 입력한 내용은 지워집니다.')) return;
    await demo.reset();
    window.location.href = 'index.html';
  });
}

// 미리보기의 예시 줌 주소·아직 없는 카톡 주소는 실제로 열지 않는다
function bindDemoLinks() {
  if (!isDemo) return;
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-kakao-pending]')) {
      e.preventDefault();
      toast('대표님 카카오톡 채널(또는 오픈채팅) 주소를 받으면 이 버튼으로 바로 상담창이 열립니다.', 'info');
      return;
    }
    const a = e.target.closest('a[href*="/demo-"]');
    if (!a) return;
    e.preventDefault();
    toast('미리보기의 예시 링크입니다. 운영 때는 관리자가 넣은 실제 줌 주소가 열립니다.', 'info');
  });
}

export async function initPage(active) {
  let user = null;
  try { user = await auth.current(); } catch { user = null; }
  if (isDemo) renderDemoBar(user);
  renderHeader(user, active);
  renderFooter();
  if (active !== 'admin') renderKakaoFab();
  bindDemoLinks();
  return user;
}
