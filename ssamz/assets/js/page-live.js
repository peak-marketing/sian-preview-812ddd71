import { initPage, $, $$, emptyHTML, ICON } from './layout.js';
import { lectures } from './store.js';
import { lectureCard } from './components.js';

let user = null;

async function render(tab) {
  $$('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  const list = await lectures.list({ tab });
  const adminNote = user?.role === 'admin'
    ? `<p class="note note-brand" style="margin-bottom:16px">관리자: 화상강의 등록과 줌·녹화 링크 입력은 <a class="link" href="admin.html#lectures">관리자 화면 ${ICON.arrow}</a>에서 합니다.</p>`
    : '';
  const loginNote = !user && tab === 'upcoming'
    ? '<p class="note" style="margin-bottom:16px">참여 기관 담당자와 강사는 로그인하면 이 화면에서 바로 줌에 들어갈 수 있습니다.</p>'
    : '';
  $('#lec-list').innerHTML = adminNote + loginNote + (list.length
    ? `<div class="lec-grid">${list.map((l) => lectureCard(l)).join('')}</div>`
    : emptyHTML(tab === 'upcoming' ? '예정된 화상강의가 없습니다' : '아직 올라온 녹화본이 없습니다',
      tab === 'upcoming' ? '원격 강의를 요청하시면 일정에 맞춰 준비해 드립니다.' : ''));
}

async function main() {
  user = await initPage('live');
  const start = window.location.hash === '#recorded' ? 'recorded' : 'upcoming';
  $$('.tabs [data-tab]').forEach((b) => b.addEventListener('click', () => {
    const tab = b.dataset.tab;
    window.history.replaceState(null, '', tab === 'recorded' ? '#recorded' : window.location.pathname + window.location.search);
    render(tab);
  }));
  await render(start);
}

main();
