// 여러 화면에서 같은 모양으로 쓰는 조각들
import { esc, avatarHTML, catLabel, fmtDate, ICON } from './layout.js';
import { REQUEST_MODES } from './constants.js';

export function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function instCard(t, { showCat = false } = {}) {
  const tags = (t.fields || []).slice(0, 3).join(' · ');
  return `<a class="inst-card" href="instructor.html?id=${encodeURIComponent(t.id)}">
    ${avatarHTML(t)}
    <div class="info">
      ${showCat ? `<p class="cat">${esc(catLabel(t.category))}</p>` : ''}
      <p class="name">${esc(t.name)}</p>
      <p class="title">${esc(t.title)}</p>
      ${tags ? `<p class="tags">${esc(tags)}</p>` : ''}
    </div>
  </a>`;
}

// 화상강의 카드: 줌 링크는 참여 기관·담당 강사·관리자에게만 보인다
export function lectureCard(l, { showOrg = false } = {}) {
  const past = l.date < todayStr();
  const who = l.instructorId
    ? `<a href="instructor.html?id=${encodeURIComponent(l.instructorId)}">${esc(l.instructorName)}</a>`
    : esc(l.instructorName || '강사 미정');
  let foot;
  if (!past) {
    if (l.access && l.zoomUrl) {
      foot = `<span class="passcode">${l.passcode ? `회의 암호 <b>${esc(l.passcode)}</b>` : '암호 없음'}</span>
        <a class="btn btn-primary btn-sm" href="${esc(l.zoomUrl)}" target="_blank" rel="noopener">${ICON.video} 줌 입장하기</a>`;
    } else if (l.access) {
      foot = '<span class="status status-wait">입장 링크 준비 중</span><span class="lock-note">링크가 등록되면 메일로 안내해 드립니다</span>';
    } else {
      foot = `<span class="status ${l.hasZoom ? 'status-ready' : 'status-wait'}">${l.hasZoom ? '입장 링크 준비됨' : '입장 링크 준비 중'}</span>
        <span class="lock-note">${ICON.lock} 참여 기관과 강사에게만 입장 링크가 보입니다</span>`;
    }
  } else if (l.recordingUrl) {
    foot = `<span class="status status-ready">녹화본 있음</span>
      <a class="btn btn-outline btn-sm" href="${esc(l.recordingUrl)}" target="_blank" rel="noopener">${ICON.play} 녹화 보기</a>`;
  } else if (l.hasRecording) {
    foot = `<span class="status status-ready">녹화본 있음</span><span class="lock-note">${ICON.lock} 참여 기관만 다시 볼 수 있습니다</span>`;
  } else {
    foot = '<span class="status status-wait">강의 종료</span>';
  }
  return `<article class="lec-card">
    <p class="lec-when">${esc(fmtDate(l.date))} ${esc(l.time)} · ${esc(l.minutes)}분</p>
    <h3 class="lec-title">${esc(l.title)}</h3>
    <p class="lec-who">강사 ${who}${showOrg && l.clientOrg ? ` · ${esc(l.clientOrg)}` : ''}</p>
    <div class="lec-foot">${foot}</div>
  </article>`;
}

// 섭외 요청 내용 (마이페이지·관리자 화면이 같이 씀)
export function requestRows(r) {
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

// 쪽 이동. href 함수를 주면 링크로, 안 주면 data-page 버튼으로 만든다
export function pagerHTML(page, pages, href) {
  if (pages <= 1) return '';
  const item = (p, label, aria) => (href
    ? `<a href="${href(p)}" data-page="${p}"${aria ? ` aria-label="${aria}"` : ''}>${label}</a>`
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
