// 여러 화면에서 같은 모양으로 쓰는 조각들 (지금 사이트의 카드 모양을 따름)
import { esc, avatarHTML, catOf, fmtDate, ICON, modeBadge, linesOf } from './layout.js';
import { REQUEST_MODES } from './constants.js';

export function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const href = (t) => `instructor.html?id=${encodeURIComponent(t.id)}`;
const regionText = (t) => ((t.regions || []).includes('전국') ? '전국' : (t.regions || []).slice(0, 2).join('·') || '협의');

// 줄 카드에 쓰는 직책 (지금 사이트: 직책이 따로 있으면 직책, 없으면 소속·직업)
const roleOf = (t) => t.position || t.title;

// 첫 화면 가로 넘김 카드: 이름·소속, 분야, 사진은 오른쪽 아래
export function hcard(t) {
  return `<a class="hcard" href="${href(t)}">
    <div class="top"><span class="name">${esc(t.name)}</span><span class="title">${esc(roleOf(t))}</span></div>
    <p class="tags">${esc((t.fields || []).slice(0, 3).join(' · '))}</p>
    ${avatarHTML(t, 'md')}
  </a>`;
}

// 강사찾기 위쪽 분류 줄의 작은 카드
export function miniCard(t) {
  return `<a class="mini-card" href="${href(t)}">${avatarHTML(t, 'sm')}<div><p class="name">${esc(t.name)}</p><p class="title">${esc(roleOf(t))}</p></div></a>`;
}

export function roundPerson(t) {
  return `<a class="round-person" href="${href(t)}">${avatarHTML(t, 'md')}<span>${esc(t.name)}</span></a>`;
}

// 강사찾기 목록 카드: 배지(수업 방식·분류·영상·NEW), 사진·이름·소속·직업군, 한 줄 소개, 경력, 태그, 수업 유형·지역
export function icard(t) {
  const cat = catOf(t.category) || { badge: '', tone: 'gray' };
  const isNew = Date.now() - new Date(t.createdAt).getTime() < 21 * 86400000;
  const hasVideo = linesOf(t.video).length > 0;
  const tags = ((t.tags || []).length ? t.tags : t.fields || []).slice(0, 3); // 지금 사이트처럼 태그 앞 3개
  return `<a class="icard" href="${href(t)}">
    <div class="badges"><span class="badge badge-dark">${modeBadge(t.modes)}</span><span class="badge badge-${cat.tone}">${esc(cat.badge)}</span>${hasVideo ? `<span class="badge badge-pink">${ICON.video} 영상</span>` : ''}</div>
    ${isNew ? '<span class="badge badge-sun new">NEW</span>' : ''}
    <div class="who">${avatarHTML(t, 'md')}<div><p class="name">${esc(t.name)}</p><p class="title">${esc(t.title)}</p>${t.jobGroup ? `<p class="job">${esc(t.jobGroup)}</p>` : ''}</div></div>
    ${t.headline ? `<p class="headline">${esc(t.headline)}</p>` : ''}
    ${t.experience ? `<p class="meta"><span class="exp">학교경력 ${esc(t.experience)}</span></p>` : ''}
    ${tags.length ? `<div class="hashtags">${tags.map((x) => `<span>#${esc(x)}</span>`).join('')}</div>` : ''}
    <div class="foot"><span>${esc((t.types || []).join(' · ') || '강의형')}</span><span>${ICON.pin} ${esc(regionText(t))}</span></div>
  </a>`;
}

// 원격화상강의 카드: 줌 링크는 참여 기관·담당 강사·관리자에게만 보인다
export function lectureCard(l, { admin = false } = {}) {
  const past = l.date < todayStr();
  const who = l.instructorId && l.instructorPublic !== false
    ? `<a href="instructor.html?id=${encodeURIComponent(l.instructorId)}">${esc(l.instructorName)}</a>`
    : esc(l.instructorName || '강사 미정');
  const manage = admin ? `<a class="btn btn-outline btn-sm" href="admin.html#lectures/${encodeURIComponent(l.id)}">강의 관리</a>` : '';
  let badge;
  let foot;
  if (!past) {
    badge = l.hasZoom ? '<span class="badge badge-green">줌 링크 준비</span>' : '<span class="badge badge-peach">줌 링크 대기</span>';
    if (l.access && l.zoomUrl) {
      foot = `<span class="passcode">${l.passcode ? `회의 암호 <b>${esc(l.passcode)}</b>` : '암호 없음'}</span>
        <span class="btns"><a class="btn btn-primary btn-sm" href="${esc(l.zoomUrl)}" target="_blank" rel="noopener">${ICON.video} 줌 입장하기</a>${manage}</span>`;
    } else if (admin) {
      foot = `<span class="lock-note">줌 링크를 넣으면 참여 기관·강사에게 보입니다</span><span class="btns"><a class="btn btn-primary btn-sm" href="admin.html#lectures/${encodeURIComponent(l.id)}">${ICON.video} 줌 링크 연동하기</a>${manage}</span>`;
    } else if (l.access) {
      foot = '<span class="lock-note">링크가 등록되면 메일로 안내해 드립니다</span>';
    } else {
      foot = `<span class="lock-note">${ICON.lock} 참여 기관과 강사에게만 입장 링크가 보입니다</span>`;
    }
  } else {
    badge = l.hasRecording ? '<span class="badge badge-green">녹화본 있음</span>' : '<span class="badge badge-gray">강의 종료</span>';
    if (l.recordingUrl) foot = `<span class="lock-note">줌 녹화</span><span class="btns"><a class="btn btn-outline btn-sm" href="${esc(l.recordingUrl)}" target="_blank" rel="noopener">${ICON.playc} 녹화 보기</a>${manage}</span>`;
    else if (l.hasRecording) foot = `<span class="lock-note">${ICON.lock} 참여 기관만 다시 볼 수 있습니다</span>${manage}`;
    else foot = `<span class="lock-note">녹화본이 올라오면 여기서 다시 볼 수 있습니다</span>${manage}`;
  }
  return `<article class="lec-card">
    <div class="who">${avatarHTML({ name: l.instructorName || '?', category: l.category }, 'md')}
      <div><p class="when">${esc(fmtDate(l.date))} ${esc(l.time)} · ${esc(l.minutes)}분</p><h3>${esc(l.title)}</h3><p class="by">${who} 강사${l.showOrg && l.clientOrg ? ` · ${esc(l.clientOrg)}` : ''}</p></div>
    </div>
    <div>${badge}</div>
    <div class="foot">${foot}</div>
  </article>`;
}

// 섭외 요청 내용 (마이페이지·관리자 화면이 같이 씀)
export function requestRows(r) {
  if (r.type === 'contact') {
    return [['구분', '이용 문의'], ['문의 내용', r.message || '-'], ['보낸 사람', [r.contactName, r.contactPhone, r.contactEmail].filter(Boolean).join(' · ')]];
  }
  const mode = REQUEST_MODES.find((m) => m.id === r.mode)?.label || '-';
  return [
    ['요청 방식', r.type === 'find' ? '강사를 찾아 달라는 요청' : `정한 강사 · ${r.instructorName}`],
    r.type === 'find' ? ['원하는 강사', r.findDetail] : null,
    ['대상·인원', [r.audience, r.headcount && `${r.headcount}명`].filter(Boolean).join(' · ') || '-'],
    ['희망 일정', `${r.dateTbd ? '일정 협의' : fmtDate(r.date)}${r.time ? ` · ${r.time}` : ''}`],
    ['지역·장소', [r.region, r.place].filter(Boolean).join(' · ') || '-'],
    ['진행 방식', mode],
    ['강사료 예산', r.budget || '-'],
    ['요청 내용', r.message || '-'],
    ['기관', r.org || '-'],
    ['담당자', [r.contactName, r.contactPhone, r.contactEmail].filter(Boolean).join(' · ')],
  ].filter(Boolean);
}

export function kvHTML(rows) {
  return `<dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

// 쪽 이동 (관리자 화면). href 함수를 주면 링크로, 안 주면 data-page 버튼으로 만든다
export function pagerHTML(page, pages, hrefFn) {
  if (pages <= 1) return '';
  const item = (p, label, aria) => (hrefFn
    ? `<a href="${hrefFn(p)}" data-page="${p}"${aria ? ` aria-label="${aria}"` : ''}>${label}</a>`
    : `<a href="#" role="button" data-page="${p}"${aria ? ` aria-label="${aria}"` : ''}>${label}</a>`);
  const out = [];
  out.push(page > 1 ? item(page - 1, '이전', '이전 쪽') : '<span class="disabled">이전</span>');
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);
  if (start > 1) { out.push(item(1, '1')); if (start > 2) out.push('<span>…</span>'); }
  for (let p = start; p <= end; p += 1) out.push(p === page ? `<span aria-current="page">${p}</span>` : item(p, String(p)));
  if (end < pages) { if (end < pages - 1) out.push('<span>…</span>'); out.push(item(pages, String(pages))); }
  out.push(page < pages ? item(page + 1, '다음', '다음 쪽') : '<span class="disabled">다음</span>');
  return `<nav class="pager" aria-label="쪽 이동">${out.join('')}</nav>`;
}

export function loadScript(src) {
  return new Promise((resolve, reject) => {
    if ([...document.scripts].some((s) => s.src.endsWith(src))) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`${src} 를 불러오지 못했습니다.`));
    document.head.appendChild(s);
  });
}
