// 모든 화면이 함께 쓰는 머리글·바닥글·빠른 메뉴·미리보기 띠와 작은 도구들
// 머리글·바닥글 구성은 지금 사이트와 같다 (이용안내 · 강사섭외 · 섭외문의 · 강사 등록신청 · 마이페이지 / 강사 검색 · 로그인 · 원격화상강의)
import { SITE, NAV, CATEGORIES, REQUEST_STATUS, INSTRUCTOR_STATUS, ROLES, MODES } from './constants.js';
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

export const catOf = (id) => CATEGORIES.find((c) => c.id === id);
export const catLabel = (id) => catOf(id)?.label || '';
export const roleLabel = (id) => ROLES.find((r) => r.id === id)?.label || '';
export const modeLabels = (ids = []) => MODES.filter((m) => ids.includes(m.id)).map((m) => m.short);
export const requestLabel = (id) => REQUEST_STATUS.find((s) => s.id === id)?.label || id;

// 수업 방식 배지 문구 (지금 사이트: '출강·원격 모두 가능')
export function modeBadge(ids = []) {
  const off = ids.includes('offline');
  const on = ids.includes('online');
  if (off && on) return '출강·원격 모두 가능';
  if (on) return '원격 가능';
  return '출강 가능';
}

export function statusHTML(kind, id, extraLabel) {
  const list = kind === 'request' ? REQUEST_STATUS : INSTRUCTOR_STATUS;
  const label = extraLabel || list.find((s) => s.id === id)?.label || id;
  return `<span class="status status-${esc(id)}">${esc(label)}</span>`;
}
// 섭외 진행 상태 상자 (지금 사이트 섭외문의 목록 모양)
export function stBadge(id) {
  return `<span class="st-badge st-${esc(id)}">${esc(requestLabel(id))}</span>`;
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
export function fmtShort(isoStr) { const s = fmtDay(isoStr); return s ? s.slice(2) : ''; } // 26.11.15

export function linesOf(text) {
  return String(text ?? '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

// 사진이 없으면 이름 첫 글자로 동그라미를 만든다
// 사진을 불러오는 동안·사진이 없을 때·원래 주소에서 사진이 지워졌을 때(불러오기 실패)는 이름 첫 글자가 보이고,
// 사진이 다 뜨면 글자를 지운다 (배경이 투명한 EBSi 사진 뒤로 글자가 비치지 않게)
// 사진 출처마다 구도가 달라서(EBSi 상반신 누끼·더공감 가로 사진·커리어넷 정사각) 출처 표시를 붙여 얼굴 쪽으로 맞춘다 (app.css .ph-*)
const photoKind = (url) => (/image\.ebsi\.co\.kr/.test(url) ? 'ebsi' : /tgg\.co\.kr/.test(url) ? 'tgg' : /career\.go\.kr/.test(url) ? 'cn' : 'own');
export function avatarHTML(t, size = 'md') {
  const name = t?.name || '';
  const tone = { ebs: 'a', job: 'b', celeb: 'c', self: 'd', legal: 'e' }[t?.category] || 'a';
  const kind = t?.photo ? photoKind(t.photo) : '';
  // EBSi 는 큰 사진(약 650px)도 있어서, 넓게 보여 줄 때만 브라우저가 큰 사진을 고른다 (sizes=auto, 못 알아듣는 브라우저는 120px 기준)
  const set = t?.photoLarge ? ` srcset="${esc(t.photo)} 360w, ${esc(t.photoLarge)} 650w" sizes="auto, 120px"` : '';
  const img = t?.photo ? `<img class="ph" src="${esc(t.photo)}"${set} alt="${esc(name)} 사진" loading="lazy" decoding="async" onload="window.ssamzPhoto&&window.ssamzPhoto(this)" onerror="this.remove()">` : '';
  return `<span class="avatar avatar-${size} avatar-tone-${tone}${kind ? ` ph-${kind}` : ''}"${img ? '' : ' aria-hidden="true"'}><span class="avatar-initial" aria-hidden="true">${esc(name.slice(0, 1))}</span>${img}</span>`;
}

// 사진이 뜨면: 이름 첫 글자를 지우고, 칸보다 훨씬 큰 사진이면 칸 크기에 맞춰 곱게 줄인 그림으로 바꿔 끼운다.
// 브라우저는 큰 사진(예: 더공감 1321px)을 작은 동그라미로 한 번에 줄이면서 머리카락·가장자리가 깨져 보이는데,
// 반씩 여러 번 나눠 줄이면 깨끗하다. 다른 사이트 사진도 화면에 그리는 것은 되고(읽어 가지는 않음), 실패하면 원래 사진을 그대로 둔다.
function sharpenPhoto(img) {
  const ini = img.previousElementSibling;
  if (ini && ini.classList.contains('avatar-initial')) ini.remove();
  try {
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const bw = img.clientWidth;
    const bh = img.clientHeight;
    const cs = getComputedStyle(img);
    if (!nw || !nh || !bw || !bh || cs.objectFit !== 'cover') return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const W = Math.round(bw * dpr);
    const H = Math.round(bh * dpr);
    const scale = Math.max(W / nw, H / nh);
    if (scale > 0.45) return; // 2배 남짓 줄이는 정도는 브라우저도 곱게 줄인다
    const pos = cs.objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
    let sw = W / scale;
    let sh = H / scale;
    let sx = (nw - sw) * (pos[0] ?? 0.5);
    let sy = (nh - sh) * (pos[1] ?? 0.5);
    let src = img;
    while (sw / 2 > W * 1.05) {
      const c = document.createElement('canvas');
      c.width = Math.round(sw / 2);
      c.height = Math.round(sh / 2);
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
      src = c; sx = 0; sy = 0; sw = c.width; sh = c.height;
    }
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const g = out.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, sx, sy, sw, sh, 0, 0, W, H);
    out.className = img.className;
    out.setAttribute('role', 'img');
    out.setAttribute('aria-label', img.alt);
    img.replaceWith(out);
  } catch { /* 그리기를 못 하는 브라우저는 원래 사진 그대로 */ }
}
if (typeof window !== 'undefined') window.ssamzPhoto = sharpenPhoto;

export function youtubeId(url) {
  const s = String(url || '');
  const m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  return m ? m[1] : '';
}

export const isMp4 = (url) => /^https?:\/\/\S+\.mp4(?:[?#]|$)/i.test(String(url || ''));
export const isPlayable = (url) => !!youtubeId(url) || isMp4(url);

// 영상 한 개를 바로 재생하는 칸: 유튜브는 유튜브 창, EBSi 소개영상 같은 mp4 는 브라우저 재생기
export function mediaHTML(url, { title = '', poster = '', autoplay = false } = {}) {
  const id = youtubeId(url);
  if (id) {
    return `<iframe src="https://www.youtube-nocookie.com/embed/${id}${autoplay ? '?autoplay=1' : ''}" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  }
  if (isMp4(url)) {
    return `<video src="${esc(url)}" controls playsinline preload="${autoplay ? 'auto' : 'none'}"${autoplay ? ' autoplay' : ''}${poster ? ` poster="${esc(poster)}"` : ''} title="${esc(title)}"></video>`;
  }
  return '';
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

// 지금 사이트의 '로그인이 필요합니다' 안내
export function needLoginHTML() {
  return `<div class="need-login"><h2>로그인이 필요합니다</h2><p>내 정보와 신청 내역을 안전하게 확인하려면 로그인해 주세요.</p><a class="btn btn-primary" href="${loginUrl()}">로그인 / 회원가입</a></div>`;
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

// 사진을 줄여서 data URL 로 만든다 (미리보기 저장용, 운영에서는 파일 저장소에 올림)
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

const svg = (d, size = 18, extra = '') => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
export const ICON = {
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 17),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 22),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>', 20),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 16),
  back: svg('<path d="M19 12H5M11 18l-6-6 6-6"/>', 16),
  left: svg('<path d="M15 18l-6-6 6-6"/>', 18),
  right: svg('<path d="M9 18l6-6-6-6"/>', 18),
  up: svg('<path d="M6 15l6-6 6 6"/>', 18),
  video: svg('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>', 16),
  phone: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', 15),
  lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 15),
  play: svg('<path d="m8 5 11 7-11 7z"/>', 22, ' fill="currentColor"'),
  playc: svg('<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>', 18),
  send: svg('<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>', 16),
  chatline: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.3A8 8 0 1 1 21 12z"/>', 16),
  heart: svg('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>', 16),
  award: svg('<circle cx="12" cy="8" r="6"/><path d="M8.2 13.4 7 22l5-3 5 3-1.2-8.6"/>', 16),
  pin: svg('<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>', 14),
  users: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>', 20),
  shield: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>', 20),
  handshake: svg('<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.9-3.9a2 2 0 0 0-2.8 0l-.9.9a1 1 0 0 1-3-3l2.8-2.8a5.8 5.8 0 0 1 7.1-.9l.5.3a4 4 0 0 0 2.5.4L22 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>', 20),
  clipboard: svg('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h6"/>', 20),
  calendar: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', 20),
  calcheck: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/>', 20),
  school: svg('<path d="M14 22v-4a2 2 0 1 0-4 0v4"/><path d="m18 10 4 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8l4-2"/><path d="M18 5v17M6 5v17"/><circle cx="12" cy="9" r="2"/><path d="m4 6 8-4 8 4"/>', 20),
  compass: svg('<circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>', 20),
  cap: svg('<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>', 20),
  book: svg('<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>', 20),
  file: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>', 18),
  chat: '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M12 3.5c-5.25 0-9.5 3.33-9.5 7.44 0 2.66 1.78 5 4.46 6.31l-.9 3.3c-.08.3.26.54.52.37l3.94-2.6c.48.05.97.08 1.48.08 5.25 0 9.5-3.33 9.5-7.46S17.25 3.5 12 3.5z"/></svg>',
  check: svg('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>', 15),
  sliders: svg('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>', 16),
  refresh: svg('<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/>', 15),
  pen: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>', 15),
  building: svg('<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>', 24),
  penTool: svg('<path d="m12 19 7-7 3 3-7 7z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18z"/><path d="m2 2 7.6 7.6"/><circle cx="11" cy="11" r="2"/>', 24),
  scroll: svg('<path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/>', 24),
  library: svg('<path d="m16 6 4 14M12 6v14M8 8v12M4 4v16"/>', 24),
  team: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>', 34),
  userCheck: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>', 20),
  pointer: svg('<path d="M14 4.1 12 6M5.1 8 2.9 7.1M6 12l-1.9 2M7.2 2.2 8 5.1"/><path d="M9.04 9.04 21 13.5l-5 2-2 5z"/>', 20),
  monitor: svg('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><path d="m10 8 4 2-4 2z"/>', 20),
  star: svg('<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>', 20),
  settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 20),
};

// 카카오톡 상담 (무료: 대표님 카카오톡 채널 또는 오픈채팅 주소). 주소가 없으면 미리보기에서만 '연결 예정'으로 보인다
function kakaoAttrs() {
  return SITE.kakaoUrl
    ? ` href="${esc(SITE.kakaoUrl)}" target="_blank" rel="noopener"`
    : ' href="#kakao" data-kakao-pending';
}
const kakaoOn = () => !!SITE.kakaoUrl || isDemo;
export function kakaoLinkHTML() {
  if (!kakaoOn()) return '';
  return `<p class="phone-line"><a class="kakao-link"${kakaoAttrs()}>${ICON.chat} 카카오톡 상담</a></p>`;
}

// ── 머리글·바닥글·빠른 메뉴 ─────────────────────────
const LOGO = 'SSAMZ <span class="logo-b">PRO</span>';

// 지금 보고 있는 시안 (sian-pick.js 가 <html data-sian> 에 붙여 둠). A: 지금 사이트형 · B: 레퍼런스형 · C: 프리미엄형
export const SIAN = document.documentElement.getAttribute('data-sian') || 'a';
const SIANS = [
  { id: 'a', label: 'A 지금 사이트형' },
  { id: 'b', label: 'B 레퍼런스형' },
  { id: 'c', label: 'C 프리미엄형' },
];

function accountHTML(user) {
  if (!user) return `<a class="login-pill" href="${loginUrl()}">로그인</a>`;
  const home = user.role === 'admin' ? 'admin.html' : 'mypage.html';
  return `<a class="user-pill" href="${home}">${esc(user.name)}<small>${esc(roleLabel(user.role))}</small></a><button type="button" class="tool-btn" data-logout>로그아웃</button>`;
}

function renderHeader(user, active) {
  const el = $('#site-header');
  if (!el) return;
  el.className = 'site-header';
  el.innerHTML = `
    <div class="wrap header-in">
      <a class="logo" href="index.html" aria-label="${SITE.name} 처음 화면">${LOGO}</a>
      <nav class="gnb" aria-label="주 메뉴">
        ${NAV.map((n) => `<div class="nav-item"${n.id === active ? ' aria-current="page"' : ''}>
          <a class="nav-link" href="${n.href}">${esc(n.label)}</a>
          ${n.children.length ? `<div class="nav-drop"><div class="nav-drop-in">${n.children.map((c) => `<a href="${c.href}">${esc(c.label)}</a>`).join('')}</div></div>` : ''}
        </div>`).join('')}
      </nav>
      <div class="header-tools">
        <a class="search-pill" href="instructors.html?focus=1">${ICON.search} 강사 검색</a>
        ${accountHTML(user)}
        <span class="tool-divider" aria-hidden="true"></span>
        <a class="live-link" href="live.html">원격화상강의</a>
      </div>
      <button type="button" class="menu-btn" aria-label="메뉴 열기" aria-expanded="false">${ICON.menu}</button>
      <div class="mobile-nav">
        ${NAV.map((n) => `<div class="grp"><a href="${n.href}">${esc(n.label)}</a>${n.children.length ? `<div class="subs">${n.children.map((c) => `<a href="${c.href}">${esc(c.label)}</a>`).join('')}</div>` : ''}</div>`).join('')}
        <div class="grp"><a href="live.html">원격화상강의</a></div>
        <div class="acct"><a class="search-pill" href="instructors.html?focus=1">${ICON.search} 강사 검색</a>${accountHTML(user)}</div>
      </div>
    </div>`;
  const btn = $('.menu-btn', el);
  btn.addEventListener('click', () => {
    const open = el.classList.toggle('menu-open');
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    btn.innerHTML = open ? ICON.close : ICON.menu;
  });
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
      <p class="foot-mark" aria-hidden="true">SSAMZ PRO<span>.</span></p>
      <div class="footer-top">
        <a class="logo" href="index.html">${LOGO}</a>
        <nav class="footer-links" aria-label="바닥 메뉴">
          <a href="welcome.html">이용안내</a><a href="programs.html">프로그램 소개</a><a href="instructors.html">강사찾기</a>
          <a href="apply.html">강사 등록신청</a><a href="recruit.html">섭외문의</a>
          ${kakaoOn() ? `<a${kakaoAttrs()}>카카오톡 상담</a>` : ''}
          <a href="terms.html">이용약관</a><a href="privacy.html"><b>개인정보처리방침</b></a>
        </nav>
      </div>
      <div class="footer-body">
        <div class="footer-cs">
          <p class="tel">고객센터 <b>${SITE.phone}</b></p>
          <p>${esc(SITE.hours)}</p>
          <p>이메일 ${esc(SITE.email)}</p>
        </div>
        <div class="footer-biz">
          <p>상호명 ${esc(SITE.company)} / 사업자등록번호 : ${esc(SITE.bizno)}</p>
          <p>대표자 : ${esc(SITE.ceo)} / 대표전화 ${SITE.phone}</p>
          <p>주소 : ${esc(SITE.address)}</p>
          <p class="copy">© ${new Date().getFullYear()} ${SITE.name}. All rights reserved.</p>
        </div>
      </div>
    </div>`;
}

// 지금 사이트의 오른쪽 빠른 메뉴 (넓은 화면) · 좁은 화면에서는 카카오톡 상담 버튼만
function renderQuick() {
  if ($('.quick-menu')) return;
  const box = document.createElement('div');
  box.innerHTML = `
    <aside class="quick-menu" aria-label="빠른 메뉴">
      <p class="ttl">SSAMZ PRO</p>
      <a href="welcome.html">회사소개</a>
      <a class="on" href="apply.html">강사 등록신청</a>
      <p class="lab">문의</p>
      <a href="request.html">섭외문의</a>
      <a href="contact.html">이용문의</a>
      <a href="live.html">원격화상강의</a>
      ${kakaoOn() ? `<a class="kakao"${kakaoAttrs()}>카톡 상담</a>` : ''}
      <p class="tel">${SITE.phone}</p>
      <button type="button" class="top" aria-label="맨 위로">${ICON.up}</button>
    </aside>
    ${kakaoOn() ? `<a class="kakao-fab"${kakaoAttrs()} aria-label="카카오톡으로 상담하기">${ICON.chat}<span>카톡 상담</span></a>` : ''}`;
  [...box.children].forEach((c) => document.body.appendChild(c));
  $('.quick-menu .top')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

function renderDemoBar(user) {
  const el = $('#demo-bar');
  if (!el) return;
  el.className = 'demo-bar';
  const who = user ? `${roleLabel(user.role)} 계정(${esc(user.name)})으로 보는 중` : '로그인 전 화면';
  el.innerHTML = `
    <div class="wrap demo-in">
      <p><b>미리보기</b><span class="demo-long">예시 자료로 만든 1차 화면입니다. 입력한 내용은 이 브라우저에만 저장됩니다.</span> <span class="demo-who">${who}</span></p>
      <div class="demo-sian" role="group" aria-label="시안 바꿔 보기"><span>시안</span>${SIANS.map((x) => `<button type="button" data-sian-pick="${x.id}" aria-pressed="${x.id === SIAN}">${x.label}</button>`).join('')}</div>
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
  // 시안 바꾸기: 지금 보던 화면 그대로 시안만 바꿔 다시 연다 (주소에 ?sian= 을 남겨 그대로 공유할 수 있게)
  $$('[data-sian-pick]', el).forEach((b) => b.addEventListener('click', () => {
    const url = new URL(window.location.href);
    url.searchParams.set('sian', b.dataset.sianPick);
    window.location.href = url.toString();
  }));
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
  if (active !== 'admin') renderQuick();
  bindDemoLinks();
  return user;
}
