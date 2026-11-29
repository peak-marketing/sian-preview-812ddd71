import { initPage, $, $$, esc, ICON, youtubeId, linesOf } from './layout.js';
import { instructors } from './store.js';

// 'SSAMZ PRO 이야기' 화면. 지금 사이트의 강사 단체 사진(실제 유명인 사진)은 쓰지 않고,
// 관리자가 강사 프로필에 넣은 유튜브 영상을 '강사 이름을 누르면 영상 재생' 방식으로 보여 준다.
const WHY = [
  [ICON.users, '검증된 강사 네트워크', 'EBS 스타강사, 현직 직업인, 대학 재학생 멘토, 교수·진로진학 전문가까지 폭넓은 강사진을 보유하고 있습니다.'],
  [ICON.search, '예산에 맞춘 정밀 매칭', '학교의 예산 범위와 수업 목표를 먼저 확인하고, 그 안에서 가장 적합한 강사를 제안합니다.'],
  [ICON.shield, '전담 매니저 제도', '요청부터 수업 종료까지 담당 매니저가 배정됩니다. 연락처 하나로 섭외 전 과정을 맡길 수 있습니다.'],
  [ICON.handshake, '계약·정산 대행', '강사 섭외 조건 협의, 출연 계약, 강사비 정산까지 SSAMZ PRO가 대행해 학교의 행정 부담을 줄입니다.'],
];
const STEPS = [
  [ICON.clipboard, '요청 접수', '원하는 강사 유형, 주제, 대상 학년, 예산, 희망 일정을 알려주세요. 전화로도 접수할 수 있습니다.'],
  [ICON.search, '전문 네트워크 리서치 및 1일 내 통보', '보유 강사 풀과 전국 전문가 네트워크를 전수 리서치하여 1일 이내(24시간 내) 섭외 가능 여부와 견적을 신속히 제안드립니다.'],
  [ICON.handshake, '섭외 및 계약', '강사와 수업 조건을 협의하고 출연 계약까지 마무리합니다. 계약서 사본을 학교에 전달합니다.'],
  [ICON.calcheck, '수업 진행·사후 관리', '일정 조율과 줌 화상강의 개설까지 지원하고, 수업 후 결과 보고와 강사비 정산을 마칩니다.'],
];

function frame(id, name) {
  return `<iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(name)} 영상" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
}

function fillPanel(panel, people) {
  const caption = panel.dataset.caption;
  const withVideo = people.map((t) => ({ t, id: youtubeId(linesOf(t.video)[0]) })).filter((x) => x.id);
  const chipsFor = (list, playable) => list.map((x, i) => (playable
    ? `<button type="button" data-vid="${x.id}" data-name="${esc(x.t.name)}" aria-pressed="${i === 0}">▶ ${esc(x.t.name)} · ${esc((x.t.fields || [])[0] || x.t.title)}</button>`
    : `<a class="badge badge-peach" style="height:30px; padding:0 12px; font-size:12.5px" href="instructor.html?id=${encodeURIComponent(x.t.id)}">${esc(x.t.name)} · ${esc((x.t.fields || [])[0] || x.t.title)}</a>`)).join('');
  if (withVideo.length) {
    panel.innerHTML = `<div class="stage has-video" id="${panel.dataset.rep}-stage">${frame(withVideo[0].id, withVideo[0].t.name)}</div>
      <div class="caption"><b>${esc(caption)}</b><small>(강사 클릭 시 소개영상이 재생됩니다)</small><div class="chips">${chipsFor(withVideo, true)}</div></div>`;
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-vid]');
      if (!b) return;
      $$('[data-vid]', panel).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('.stage', panel).innerHTML = frame(b.dataset.vid, b.dataset.name);
    });
  } else {
    const bg = panel.dataset.rep === 'ebs' ? 'classroom.jpg' : 'captain.jpg';
    panel.innerHTML = `<div class="stage" style="background:linear-gradient(rgba(24,22,28,.62), rgba(24,22,28,.62)), url('assets/img/${bg}') center 30% / cover"><span class="play">${ICON.play}</span>강사별 소개영상이 등록되면 여기에서 바로 재생됩니다.<br><small style="opacity:.8">관리자 화면 › 강사 관리에서 추천 강사에 유튜브 주소를 넣어 주세요.</small></div>
      <div class="caption"><b>${esc(caption)}</b><small>(강사 클릭 시 강사 소개로 이동합니다)</small><div class="chips">${chipsFor(people.map((t) => ({ t })), false)}</div></div>`;
  }
}

async function main() {
  await initPage('guide');
  $('#why-cards').innerHTML = WHY.map(([ic, h, p]) => `<div class="why-card"><span class="ic">${ic}</span><h3>${h}</h3><p>${p}</p></div>`).join('');
  $('#process-grid').innerHTML = STEPS.map(([ic, h, p], i) => `<div class="process-card"><div class="top"><small>STEP ${i + 1}</small>${ic}</div><h3>${h}</h3><p>${p}</p></div>`).join('');
  $('#cta-ic').innerHTML = ICON.award.replace('width="16" height="16"', 'width="30" height="30"');

  const [ebs, celeb, vids] = await Promise.all([
    instructors.list({ cat: 'ebs', size: 5 }),
    instructors.list({ cat: 'celeb', size: 5 }),
    instructors.featuredVideos(10),
  ]);
  const pick = (cat, fallback) => {
    const v = vids.filter((t) => t.category === cat);
    return v.length ? v : fallback;
  };
  fillPanel($('[data-rep="ebs"]'), pick('ebs', ebs.items));
  fillPanel($('[data-rep="celeb"]'), pick('celeb', celeb.items));
}

main();
