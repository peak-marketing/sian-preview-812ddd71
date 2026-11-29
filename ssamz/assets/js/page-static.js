// 글 위주 화면(프로그램 소개·운영 안내·공지사항·자주 찾는 질문·약관)에 공통으로 붙는 움직임
import { initPage, $, $$, ICON } from './layout.js';
import { isDemo } from './store.js';

const GRID6 = [
  [ICON.school, '학교 출강', '전문 멘토가 교실을 직접 찾아가 아이들과 가까이 만납니다.', 'instructors.html?mode=offline'],
  [ICON.video, '원격 출강', '멘토의 근무지와 교실을 실시간으로 연결해 현장을 생생하게 전합니다.', 'live.html'],
  [ICON.compass, '탐방형', '작은 그룹으로 현장을 직접 만나고 경험하는 테마학습을 지원합니다.', 'instructors.html?type=%ED%83%90%EB%B0%A9%ED%98%95'],
  [ICON.award, '진로체험', '전문 직업인의 실제 이야기로 아이의 관심을 구체적인 꿈으로 연결합니다.', 'instructors.html?cat=job'],
  [ICON.cap, '진학 멘토링', 'EBS 스타강사, 주요 대학 재학생과 전문가가 진학의 방향을 함께 찾습니다.', 'instructors.html?cat=ebs'],
  [ICON.book, '자기주도학습 기반 조성', '외부 전문가 특강과 교과 통합형 프로그램으로 스스로 배우는 힘을 키웁니다.', 'instructors.html?cat=self'],
];
const TYPES = [
  [ICON.school, '학교 출강', '멘토가 교실을 직접 찾아가는 출강 수업'],
  [ICON.video, '원격 출강', '멘토 근무지에서 교실과 실시간으로 연결되는 생동감 있는 현장 멘토링'],
  [ICON.compass, '탐방형', '현장체험 중심의 소규모 테마학습활동 지원'],
  [ICON.award, '진로체험', '전문 직업인을 초청한 진로체험'],
  [ICON.cap, '진학 멘토링', 'EBS 스타강사는 물론 주요 대학 재학생·전문가의 진학 코칭 프로그램'],
  [ICON.book, '자기주도학습 기반 조성', '교과심화학습 관련 외부 전문가 초청 특강, 핵심역량 강화를 위한 교과 통합형 프로그램·특강 운영'],
];

initPage(document.body.dataset.active || '').then(() => {
  if (!isDemo) $$('[data-demo-only]').forEach((el) => el.remove());
  // data-ic="이름" 자리에 같은 이름의 그림을 앞에 넣는다
  $$('[data-ic]').forEach((el) => { if (ICON[el.dataset.ic]) el.insertAdjacentHTML('afterbegin', ICON[el.dataset.ic]); });
  const g = $('#grid6');
  if (g) g.innerHTML = GRID6.map(([ic, h, p, href], i) => `<a href="${href}"><div class="top"><b>0${i + 1}</b>${ic}</div><h3>${h}</h3><p>${p}</p><div class="go">${ICON.arrow}</div></a>`).join('');
  const tc = $('#type-cards');
  if (tc) tc.innerHTML = TYPES.map(([ic, h, p]) => `<div>${ic}<h3>${h}</h3><p>${p}</p></div>`).join('');
  // 운영 안내: 전체 / 학교 출강 / 원격 출강 보기
  const segs = $$('[data-seg]');
  segs.forEach((b) => b.addEventListener('click', () => {
    segs.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-part]').forEach((p) => { p.hidden = b.dataset.seg !== 'all' && p.dataset.part !== b.dataset.seg; });
  }));
});
