import { initPage, $, $$, esc, ICON, emptyHTML, stBadge, fmtDate, fmtShort, openModal, fmtDateTime, requestLabel } from './layout.js';
import { requests, isDemo } from './store.js';
import { REQUEST_STATUS } from './constants.js';
import { requestRows, kvHTML } from './components.js';

// 지금 사이트 섭외문의 목록과 같은 표. 누구나 보는 목록이라 기관·담당자·연락처는 보이지 않고, 내 문의(관리자는 전체)만 눌러서 자세히 본다
const state = { status: '', q: '' };
let user = null;

async function draw() {
  $$('.pill-tabs [data-st]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.st === state.status)));
  const list = await requests.publicList(state);
  $('#board').innerHTML = list.length ? `<div class="board"><table>
      <thead><tr><th>강연 분야 · 섭외 문의명</th><th>강연 예정일</th><th>강연 지역 / 장소</th><th>강사료 예산</th><th>등록일</th><th>진행 상태</th></tr></thead>
      <tbody>${list.map((r) => `<tr${r.mine ? ` class="mine" data-id="${esc(r.id)}" tabindex="0"` : ''}>
        <td><span class="kind">${esc(r.kind)}</span><span class="ttl">${esc(r.title)}</span></td>
        <td>${r.date ? esc(fmtDate(r.date)) : '일정 협의'}</td>
        <td>${esc(r.region || '전국')} / ${esc(r.place || '협의')}</td>
        <td>${esc(r.budget || '별도 협의')}</td>
        <td>${esc(fmtShort(r.createdAt))}</td>
        <td>${stBadge(r.status)}</td>
      </tr>`).join('')}</tbody></table></div>`
    : emptyHTML('조건에 맞는 섭외 문의가 없습니다', '', '<a class="btn btn-primary" href="request.html">강사 섭외 문의하기</a>');
}

async function openDetail(id) {
  const mine = user?.role === 'admin' ? await requests.adminList() : await requests.mine();
  const r = mine.find((x) => x.id === id);
  if (!r) return;
  const dlg = openModal({
    title: r.title,
    wide: true,
    body: `<p>${stBadge(r.status)} <span class="muted" style="margin-left:8px">등록 ${esc(fmtDateTime(r.createdAt))}</span></p>${kvHTML(requestRows(r))}
      <p class="timeline">${(r.history || []).map((h) => `<span>${esc(requestLabel(h.status))} ${esc(fmtDateTime(h.at))}</span>`).join('')}</p>`,
    foot: `${user?.role === 'admin' ? '<a class="btn btn-outline left" href="admin.html#requests">관리자 화면에서 처리</a>' : ''}<button type="button" class="btn btn-primary" data-close>닫기</button>`,
  });
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
}

async function main() {
  user = await initPage('recruit');
  $('#recruit-root').innerHTML = `
    <p class="board-note">${isDemo ? '‘미리보기’ 목록입니다. ' : ''}누구나 보는 목록이라 기관명과 연락처는 보이지 않습니다. 내가 남긴 문의는 눌러서 자세히 볼 수 있습니다.</p>
    <div class="board-tools">
      <div class="pill-tabs"><button type="button" data-st="" aria-pressed="true">전체</button>${REQUEST_STATUS.map((s) => `<button type="button" data-st="${s.id}" aria-pressed="false">${esc(s.label)}</button>`).join('')}</div>
      <div class="right">
        <div class="search-box">${ICON.search}<label class="sr-only" for="bq">분야, 강연명, 지역 검색</label><input class="input" id="bq" type="search" placeholder="분야, 강연명, 지역 검색"></div>
        <a class="btn btn-primary btn-sm" href="request.html">${ICON.pen} 강사 섭외 문의하기</a>
      </div>
    </div>
    <div id="board"></div>`;
  $('.pill-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    state.status = b.dataset.st;
    draw();
  });
  let t;
  $('#bq').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; draw(); }, 250); });
  $('#board').addEventListener('click', (e) => { const tr = e.target.closest('tr.mine'); if (tr) openDetail(tr.dataset.id); });
  $('#board').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('tr.mine')) openDetail(e.target.dataset.id); });
  await draw();
}

main();
