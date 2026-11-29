import { initPage, $, $$, esc, ICON, SIAN, avatarHTML, mediaHTML, openModal, linesOf, isPlayable, stBadge, fmtDate } from './layout.js';
import { instructors, requests } from './store.js';
import { CATEGORIES, ROW_CATS } from './constants.js';
import { hcard } from './components.js';

// 첫 화면. 시안마다 구성이 다르다 (다른 화면은 같은 구성에 색·모양만 다름)
// A 지금 사이트형: 지금 사이트 첫 화면 그대로 (index.html 에 들어 있는 구성)
// B 레퍼런스형: 대표님이 기획 메모에 적은 더공감(tgg.co.kr) 첫 화면 방식 — 공지·검색칸·배너 둘·강사 줄·섭외진행·분야별 명사·분야 칸·문의
// C 프리미엄형: 피크마케팅 홈페이지 방식 — 어두운 큰 사진 첫 화면·숫자 띠·강사 분야·흑백 강사진·진행 단계·소개영상·문의

const href = (t) => `instructor.html?id=${encodeURIComponent(t.id)}`;
const roleOf = (t) => t.position || t.title;

function carouselHTML(title, moreHref, items, moreLabel = '전체보기') {
  return `<section class="cat-section">
    <div class="sec-head"><h2>${esc(title)}</h2><a class="more" href="${moreHref}">${moreLabel}</a></div>
    <div class="carousel">
      <button type="button" class="carousel-btn prev" aria-label="${esc(title)} 이전">${ICON.left}</button>
      <div class="carousel-track">${items.map((t) => hcard(t)).join('')}</div>
      <button type="button" class="carousel-btn next" aria-label="${esc(title)} 다음">${ICON.right}</button>
    </div>
  </section>`;
}

function bindCarousels(root = document) {
  $$('.carousel', root).forEach((box) => {
    const track = $('.carousel-track', box);
    const step = () => track.clientWidth * 0.75;
    $('.prev', box).addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    $('.next', box).addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  });
}

const askHTML = (title = '문의하기') => `<section class="ask-section">
  <h2>${esc(title)}</h2>
  <div class="ask-grid">
    <a class="ask-banner" href="request.html?type=find" style="background-image:url('assets/img/classroom.jpg')">
      <div><span class="label">교육문의</span><strong>새로운 교육이 필요하신가요?</strong></div>
      <span class="btn btn-line-white">문의하기</span>
    </a>
    <a class="ask-banner" href="request.html" style="background-image:url('assets/img/captain.jpg'); background-position:center 30%">
      <div><span class="label">섭외신청</span><strong>원하시는 강사님 일정이 궁금하다면?</strong></div>
      <span class="btn btn-line-white">바로 신청하기</span>
    </a>
  </div>
</section>`;

// ── A 지금 사이트형 ──────────────────────────────
async function renderA() {
  const counts = await instructors.counts();
  $('#total-count').textContent = `${counts.all.toLocaleString()}명의`;
  const cats = CATEGORIES.filter((c) => ROW_CATS.includes(c.id));
  const lists = await Promise.all(cats.map((c) => instructors.list({ cat: c.id, size: 12 })));
  const shown = cats.map((c, i) => ({ c, items: lists[i].items })).filter((x) => x.items.length);
  $('#cat-sections').innerHTML = shown.map(({ c, items }) => carouselHTML(c.label, `instructors.html?cat=${c.id}`, items)).join('');
  bindCarousels();
}

// ── B 레퍼런스형 (더공감 참고) ─────────────────────
const B_TABS = [['', '전체 강사'], ['celeb', '명사'], ['ebs', 'EBS스타강사'], ['job', '직업전문가'], ['self', '자기주도기반'], ['legal', '법정의무교육']];
const B_FIELDS = ['동기부여', '4차산업', '소통', '힐링', '교육', '경제'];
const B_TILES = ['동기부여', '경제', '건강', '4차산업', '교육', '힐링'];

// 분야 낱말(또는 같은 뜻의 말)이 그 강사의 분야·태그·전문 분야에 실제로 들어 있으면 앞으로
// (강연 분야 검색은 강연 주제 글까지 비슷한 말로 잡아서, 사진 고를 때는 더 좁게 본다)
const WORDS = { '4차산업': /4차|AI|GPT|인공지능|미래|디지털|데이터|로봇|메타버스|과학/i, 힐링: /힐링|치유|심리|정서|행복/, 교육: /교육|학습|공부|입시|진로|진학|부모|양육/ };
const hasWord = (t, f) => {
  const text = [...(t.fields || []), ...(t.tags || []), t.detail || ''].join(' ');
  return text.includes(f) || !!WORDS[f]?.test(text);
};
const wordFirst = (items, f) => [...items.filter((t) => hasWord(t, f)), ...items.filter((t) => !hasWord(t, f))];

async function renderB() {
  const root = $('#home-alt');
  root.innerHTML = `<div class="b-home wrap">
    <p class="b-notice"><span class="b-tag">공지</span><span>원하는 강사가 목록에 없어도 전국 전문가 네트워크로 <b>1일 이내</b>에 섭외 가능 여부를 알려 드립니다.</span></p>
    <form class="b-search" id="b-search" role="search">
      <div class="b-tabs" role="tablist" aria-label="찾을 강사 분류">${B_TABS.map(([id, label], i) => `<button type="button" role="tab" data-cat="${id}" aria-selected="${i === 0}">${label}</button>`).join('')}</div>
      <div class="b-search-row"><label class="sr-only" for="b-q">강사명·강연 주제 검색</label><input class="input" id="b-q" type="search" placeholder="강사명, 강연 주제, 키워드를 입력해 주세요 (예: 이호선, 자녀교육, 진로)"><button class="btn btn-primary" type="submit">${ICON.search} 검색</button></div>
    </form>
    <div class="b-banners">
      <a class="b-banner b-banner-dark" href="instructors.html?focus=1" style="background-image:url('assets/img/classroom.jpg')">
        <small>나에게 꼭 필요한</small><strong>맞춤 강사 찾기</strong><span class="btn btn-line-white btn-sm">강사 검색</span>
      </a>
      <a class="b-banner" href="live.html" style="background-image:url('assets/img/captain.jpg')">
        <small>교실과 직업 현장을 줌으로</small><strong>원격화상강의</strong><span class="btn btn-line-white btn-sm">자세히 보기</span>
      </a>
    </div>
    <div id="b-rows"><p class="loading">강사 목록을 불러오는 중입니다…</p></div>
    <section class="b-progress" aria-label="섭외진행"><div class="sec-head"><h2>섭외진행</h2><a class="more" href="recruit.html">섭외 신청목록 보기</a></div><div id="b-progress-rows"></div></section>
    <section class="b-field"><div class="sec-head"><h2>분야별 명사 추천</h2><div class="b-field-tabs" role="tablist" aria-label="강연 분야">${B_FIELDS.map((f, i) => `<button type="button" role="tab" data-field="${f}" aria-selected="${i === 0}">${f}</button>`).join('')}</div></div><div id="b-field-box"></div></section>
    <section class="b-tiles-sec"><div class="sec-head"><h2>분야별 강사</h2><a class="more" href="instructors.html">전체보기</a></div><div class="b-tiles" id="b-tiles"></div></section>
    ${askHTML('문의')}
  </div>`;

  // 검색칸: 분류 탭 + 검색어 → 강사찾기
  let cat = '';
  $$('.b-tabs [data-cat]', root).forEach((b) => b.addEventListener('click', () => {
    cat = b.dataset.cat;
    $$('.b-tabs [data-cat]', root).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  }));
  $('#b-search').addEventListener('submit', (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    const q = $('#b-q').value.trim();
    if (q) p.set('q', q);
    if (cat) p.set('cat', cat);
    window.location.href = `instructors.html${p.toString() ? `?${p}` : ''}`;
  });

  // 강사 줄 (더공감 '추천 강사·신규 강사' 줄과 같은 모양)
  const [celeb, ebs, job] = await Promise.all(['celeb', 'ebs', 'job'].map((c) => instructors.list({ cat: c, size: 12 })));
  $('#b-rows').innerHTML = [
    carouselHTML('추천 명사', 'instructors.html?cat=celeb', celeb.items),
    carouselHTML('EBS 스타강사', 'instructors.html?cat=ebs', ebs.items),
    carouselHTML('직업전문가', 'instructors.html?cat=job', job.items),
  ].join('');
  bindCarousels($('#b-rows'));

  // 섭외진행 (섭외 신청목록 앞 4건, 기관·연락처는 원래 숨김)
  const reqs = (await requests.publicList()).slice(0, 4);
  $('#b-progress-rows').innerHTML = reqs.length
    ? `<ul class="b-progress-list">${reqs.map((r) => `<li><span class="t">${esc(r.title)}</span><span>${r.date ? esc(fmtDate(r.date)) : '일정 협의'}</span><span>${esc(r.region || '지역 협의')}</span><span>${esc(r.budget || '강사료 협의')}</span>${stBadge(r.status)}</li>`).join('')}</ul>`
    : '<p class="muted">아직 섭외 문의가 없습니다.</p>';

  // 분야별 명사 추천: 큰 사진 한 명 + 세 명
  async function drawField(field) {
    const res = await instructors.list({ cat: 'celeb', field, sort: 'popular', size: 60 });
    const [first, ...others] = wordFirst(res.items, field);
    const rest = others.slice(0, 3);
    $('#b-field-box').innerHTML = first ? `<div class="b-field-box">
      <a class="b-feature" href="${href(first)}">${avatarHTML(first, 'lg')}<div class="cap"><span class="b-field-name">${esc(field)}</span><strong>${esc(first.name)}</strong><small>${esc(roleOf(first))}</small><span class="btn btn-primary btn-sm">자세히 보기</span></div></a>
      <div class="b-portraits">${rest.map((t) => `<a class="b-portrait" href="${href(t)}">${avatarHTML(t, 'lg')}<p><b>${esc(t.name)}</b><small>${esc(roleOf(t))}</small></p></a>`).join('')}</div>
      <a class="b-field-more" href="instructors.html?cat=celeb&field=${encodeURIComponent(field)}">${esc(field)} 명사 ${res.total.toLocaleString()}명 모두 보기 ${ICON.arrow}</a>
    </div>` : '<p class="muted">이 분야의 명사가 아직 없습니다.</p>';
  }
  $$('.b-field-tabs [data-field]', root).forEach((b) => b.addEventListener('click', () => {
    $$('.b-field-tabs [data-field]', root).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    drawField(b.dataset.field);
  }));
  await drawField(B_FIELDS[0]);

  // 분야별 강사 칸: 그 분야에서 많이 찾는 명사 사진(칸마다 다른 사람) + 그 분야 전체 강사 수
  const [faces, totals] = await Promise.all([
    Promise.all(B_TILES.map((f) => instructors.list({ cat: 'celeb', field: f, sort: 'popular', size: 60 }))),
    Promise.all(B_TILES.map((f) => instructors.list({ field: f, size: 1 }))),
  ]);
  const used = new Set();
  const picks = B_TILES.map((f, i) => {
    const t = wordFirst(faces[i].items, f).find((x) => !used.has(x.id));
    if (t) used.add(t.id);
    return t;
  });
  $('#b-tiles').innerHTML = B_TILES.map((f, i) => {
    const t = picks[i];
    return `<a class="b-tile" href="instructors.html?field=${encodeURIComponent(f)}">${t ? avatarHTML(t, 'lg') : ''}<span class="lab"><b>${esc(f)}</b><small>${totals[i].total.toLocaleString()}명</small></span></a>`;
  }).join('');
}

// ── C 프리미엄형 (피크마케팅 참고) ──────────────────
const C_STEPS = [
  ['01 · Request', '요청 접수', '원하는 강사 유형, 주제, 대상 학년, 예산, 희망 일정을 알려 주세요. 전화로도 접수할 수 있습니다.'],
  ['02 · Research', '1일 이내 통보', '보유 강사 풀과 전국 전문가 네트워크를 리서치해 1일 이내에 섭외 가능 여부와 견적을 알려 드립니다.'],
  ['03 · Contract', '섭외 및 계약', '강사와 수업 조건을 협의하고 출연 계약까지 마무리합니다. 계약서 사본을 학교에 전달합니다.'],
  ['04 · Class', '수업 진행·사후 관리', '일정 조율과 줌 화상강의 개설까지 지원하고, 수업 뒤 결과 보고와 강사비 정산을 마칩니다.'],
];

async function renderC() {
  const root = $('#home-alt');
  root.innerHTML = `<div class="c-home">
    <section class="c-hero" style="background-image:url('assets/img/classroom.jpg')">
      <div class="wrap c-hero-in">
        <p class="c-eyebrow">EBS STAR · MENTOR · EXPERT MATCHING</p>
        <p class="c-display">Meet the PRO<span>.</span></p>
        <h1>교육현장에 필요한 강사,<br>책임지고 섭외합니다.</h1>
        <p class="c-lead">EBS 스타강사, 명사, 섭외하기 힘든 직업 현장의 전문가까지. 매칭부터 계약, 일정 조율, 사후 관리까지 전담 매니저가 함께합니다.</p>
        <div class="c-actions"><a class="btn btn-primary btn-lg" href="instructors.html">강사 찾기 ${ICON.arrow}</a><a class="btn btn-line-white btn-lg" href="request.html?type=find">섭외 문의</a></div>
      </div>
    </section>
    <section class="c-stats"><div class="wrap c-stats-in" id="c-stats"></div></section>
    <section class="c-sec">
      <div class="wrap">
        <p class="c-kicker">INSTRUCTORS</p>
        <div class="c-head"><h2>찾기 힘든 강사를,<br><em>한 곳에서 섭외합니다.</em></h2><p>학교 · 교육청 · 기업 교육에 필요한 강사를 분야별로 모았습니다. 원하는 조건으로 바로 찾고, 없는 강사는 대신 찾아 드립니다.</p></div>
        <div class="c-cats" id="c-cats"></div>
        <p class="c-sub-cats">자기주도 학습 코칭은 <a href="instructors.html?cat=self">자기주도기반</a>, 학교·기관 의무교육은 <a href="instructors.html?cat=legal">법정의무교육</a>에서 따로 찾을 수 있습니다.</p>
      </div>
    </section>
    <section class="c-sec c-dark">
      <div class="wrap">
        <p class="c-kicker">PEOPLE</p>
        <div class="c-head"><h2>현장의 강사진이<br>직접 찾아갑니다.</h2><p>방송과 강연, 직업 현장에서 활동하는 강사들이 학교와 기관의 교실로 찾아갑니다. 원격화상으로도 만날 수 있습니다.</p></div>
        <div class="c-people" id="c-people"></div>
        <p class="c-more"><a class="btn btn-line-white" href="instructors.html">강사 전체 보기 ${ICON.arrow}</a></p>
      </div>
    </section>
    <section class="c-sec c-gray">
      <div class="wrap">
        <p class="c-kicker">PROCESS</p>
        <div class="c-head"><h2>요청부터 수업까지,<br><em>한 팀이 끝까지.</em></h2><p>요청을 받은 날부터 수업이 끝날 때까지 담당 매니저 한 명이 이어서 맡습니다.</p></div>
        <div class="c-steps">${C_STEPS.map(([k, h, p]) => `<div class="c-step"><small>${k}</small><h3>${h}</h3><p>${p}</p></div>`).join('')}</div>
      </div>
    </section>
    <section class="c-sec">
      <div class="wrap">
        <p class="c-kicker">VIDEO</p>
        <div class="c-head"><h2>강사 소개영상</h2><p>강사를 고르기 전에 소개영상으로 먼저 만나 보세요.</p></div>
        <div class="c-videos" id="c-videos"></div>
        <p class="c-more"><a class="btn btn-outline" href="videos.html">강사영상 모두 보기 ${ICON.arrow}</a></p>
      </div>
    </section>
    <section class="c-sec c-dark c-ask">
      <div class="wrap c-ask-in">
        <a class="c-ask-card" href="request.html?type=find"><small>교육문의</small><strong>새로운 교육이 필요하신가요?</strong><span class="btn btn-primary">문의하기 ${ICON.arrow}</span></a>
        <a class="c-ask-card" href="request.html"><small>섭외신청</small><strong>원하시는 강사님 일정이 궁금하다면?</strong><span class="btn btn-primary">바로 신청하기 ${ICON.arrow}</span></a>
      </div>
    </section>
  </div>`;

  const [all, gEbs, gCeleb, gJob] = await Promise.all([
    instructors.counts(),
    instructors.list({ group: 'ebs', size: 3 }),
    instructors.list({ group: 'celeb', size: 3 }),
    instructors.list({ group: 'job', size: 3 }),
  ]);
  $('#c-stats').innerHTML = [
    [all.all.toLocaleString(), '명', '강사 · 멘토'],
    [gEbs.total.toLocaleString(), '명', 'EBS 스타강사'],
    [gCeleb.total.toLocaleString(), '명', '명사 · 교수'],
    ['1', '일', '안에 섭외 가능 여부 통보'],
  ].map(([n, u, l]) => `<div class="c-stat"><b>${n}<span>${u}</span></b><p>${l}</p></div>`).join('');

  const catCard = (id, kicker, res) => {
    const c = CATEGORIES.find((x) => x.id === id);
    return `<a class="c-cat" href="instructors.html?group=${id}">
      <small>${kicker}</small><h3>${esc(c.label)}</h3><p>${esc(c.desc)}</p>
      <div class="c-faces">${res.items.map((t) => avatarHTML(t, 'md')).join('')}</div>
      <div class="c-cat-foot"><b>${res.total.toLocaleString()}명</b><span>강사 보기 ${ICON.arrow}</span></div>
    </a>`;
  };
  $('#c-cats').innerHTML = [catCard('ebs', '01 · EBS STAR', gEbs), catCard('celeb', '02 · SPEAKER', gCeleb), catCard('job', '03 · EXPERT', gJob)].join('');

  const [celeb, ebs] = await Promise.all([instructors.list({ cat: 'celeb', size: 8 }), instructors.list({ cat: 'ebs', size: 4 })]);
  $('#c-people').innerHTML = [...celeb.items, ...ebs.items].map((t) => `<a class="c-person" href="${href(t)}">${avatarHTML(t, 'lg')}<p><b>${esc(t.name)}</b><small>${esc(roleOf(t))}</small></p></a>`).join('');

  const vids = await instructors.featuredVideos(3, 'ebs');
  $('#c-videos').innerHTML = vids.map((t) => {
    const url = linesOf(t.video).find(isPlayable);
    return `<button type="button" class="c-video" data-play="${esc(url)}" data-title="${esc(t.name)} 소개영상">${avatarHTML(t, 'lg')}<span class="play">${ICON.play}</span><p><b>${esc(t.name)}</b><small>${esc(roleOf(t))}</small></p></button>`;
  }).join('');
  $('#c-videos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-play]');
    if (!b) return;
    openModal({ title: b.dataset.title, wide: true, body: `<div class="video-frame">${mediaHTML(b.dataset.play, { title: b.dataset.title, autoplay: true })}</div>` });
  });
}

async function main() {
  await initPage('home');
  if (SIAN === 'b' || SIAN === 'c') {
    document.querySelector('.home-top')?.remove(); // A 구성은 쓰지 않으니 지운다 (가려져 있던 '불러오는 중' 글도 함께)
    return SIAN === 'b' ? renderB() : renderC();
  }
  return renderA();
}

main();
