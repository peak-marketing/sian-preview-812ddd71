import { initPage, $, $$, emptyHTML, ICON } from './layout.js';
import { lectures, isDemo } from './store.js';
import { lectureCard } from './components.js';

// 지금 사이트와 같은 세 칸: 실시간 화상강의 · 화상강의 개설 · 녹화 다시보기
// 지금 사이트는 겉모양만 있었던 것을, 관리자가 넣은 실제 줌·녹화 링크가 참여자에게 보이도록 만들었다
let user = null;

function openTab() {
  if (user?.role === 'admin') {
    return `<div class="panel" style="max-width:760px">
      <h2 style="font-size:19px; font-weight:800">화상강의 개설</h2>
      <p class="muted" style="margin-top:8px">강의를 등록하고 줌 링크를 넣으면, 참여 기관과 담당 강사의 이 화면·마이페이지에 '줌 입장하기'가 나타나고 안내 메일이 갑니다.</p>
      <ul class="dot-list" style="margin-top:12px"><li>줌에서 회의를 예약하고 초대 링크·암호를 복사해 둡니다.</li><li>관리자 화면 › 원격화상강의 › 화상강의 등록에서 강사·고객사·일시와 링크를 넣습니다.</li><li>강의가 끝나면 녹화 공유 링크를 넣으면 '녹화 다시보기'에 올라갑니다.</li></ul>
      <div class="form-actions" style="justify-content:flex-start"><a class="btn btn-primary" href="admin.html#lectures/new">${ICON.video} 화상강의 등록하기</a></div>
    </div>`;
  }
  return `<div class="panel" style="max-width:760px">
    <h2 style="font-size:19px; font-weight:800">원격 화상강의를 열고 싶으신가요?</h2>
    <p class="muted" style="margin-top:8px">섭외 문의 때 진행 방식을 ‘원격 화상’으로 고르시면, 일정이 정해진 뒤 담당 매니저가 줌 회의를 열고 링크를 기관 담당자와 강사에게 메일로 보내 드립니다.</p>
    <div class="form-actions" style="justify-content:flex-start"><a class="btn btn-primary" href="request.html?mode=online">원격 강의 섭외 문의하기</a><a class="btn btn-outline" href="about.html">원격 출강 참여방법</a></div>
  </div>`;
}

async function render(tab) {
  $$('.band-tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  const box = $('#lec-list');
  if (tab === 'open') { box.innerHTML = openTab(); return; }
  const list = await lectures.list({ tab });
  const admin = user?.role === 'admin';
  const note = !user && tab === 'upcoming' ? '<p class="note" style="margin-bottom:16px">참여 기관 담당자와 강사는 로그인하면 이 화면에서 바로 줌에 들어갈 수 있습니다.</p>' : '';
  box.innerHTML = note + (list.length
    ? `<div class="lec-grid">${list.map((l) => lectureCard(l, { admin })).join('')}</div>`
    : emptyHTML(tab === 'upcoming' ? '예정된 화상강의가 없습니다' : '아직 올라온 녹화본이 없습니다',
      tab === 'upcoming' ? '원격 강의를 요청하시면 일정에 맞춰 준비해 드립니다.' : '', '<a class="btn btn-primary" href="request.html?mode=online">원격 강의 섭외 문의하기</a>'));
  if (isDemo && admin && tab === 'upcoming') box.insertAdjacentHTML('afterbegin', '<p class="note note-brand" style="margin-bottom:16px">관리자로 보는 중: ‘줌 링크 연동하기’·‘강의 관리’를 누르면 관리자 화면에서 링크를 넣을 수 있습니다.</p>');
}

async function main() {
  user = await initPage('live');
  const start = window.location.hash === '#recorded' ? 'recorded' : window.location.hash === '#open' ? 'open' : 'upcoming';
  $$('.band-tabs [data-tab]').forEach((b) => b.addEventListener('click', () => {
    const tab = b.dataset.tab;
    window.history.replaceState(null, '', tab === 'upcoming' ? window.location.pathname + window.location.search : `#${tab}`);
    render(tab);
  }));
  await render(start);
}

main();
