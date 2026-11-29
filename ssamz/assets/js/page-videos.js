import { initPage, $, $$, esc, ICON, emptyHTML, youtubeId, isPlayable, mediaHTML, catOf, openModal } from './layout.js';
import { videos } from './store.js';
import { JOB_GROUPS } from './constants.js';

// 강사 프로필의 영상(EBSi 소개영상·유튜브) + 공개로 정한 화상강의 녹화를 모은다 (지금 사이트 강사영상과 같은 칸 구성)
// 지금 사이트의 '영상 주소가 없는 카드'(지어낸 인터뷰·조회수)는 옮기지 않았다
const STEP = 24;
const state = { q: '', job: '', kind: '', limit: STEP };
const KIND = { intro: '강사 영상', replay: '수업 다시보기' };

function card(v, i) {
  const id = youtubeId(v.url);
  const cat = catOf(v.category);
  const thumb = id ? ` style="background-image:url('https://i.ytimg.com/vi/${id}/hqdefault.jpg')"` : '';
  const photo = !id && v.photo ? `<img class="who-photo" src="${esc(v.photo)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '';
  const inner = `<div class="thumb${i % 2 ? ' alt' : ''}"${thumb}>${photo}
      <div class="badges"><span class="badge badge-white">${KIND[v.kind]}</span>${v.origin === 'EBSi' ? '<span class="badge badge-blue">EBSi</span>' : cat ? `<span class="badge badge-${cat.tone === 'gray' ? 'dark' : cat.tone}">${esc(cat.badge)}</span>` : ''}</div>
      <span class="play">${ICON.play}</span></div>
    <h3>${esc(v.label)}</h3><p>${[v.jobGroup ? `직업군 ${esc(v.jobGroup)}` : '', esc(v.date)].filter(Boolean).join(' · ')}</p>`;
  return isPlayable(v.url)
    ? `<button type="button" class="vcard" data-play="${esc(v.url)}" data-title="${esc(v.label)}" data-who="${esc(v.instructorId || '')}">${inner}</button>`
    : `<a class="vcard" href="${esc(v.url)}" target="_blank" rel="noopener">${inner}</a>`;
}

async function draw() {
  $$('.pill-tabs [data-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === state.kind)));
  const list = await videos.list(state);
  $('#v-count').textContent = `총 ${list.length.toLocaleString()}건`;
  const shown = list.slice(0, state.limit);
  const left = list.length - shown.length;
  $('#v-grid').innerHTML = list.length
    ? `<div class="video-grid">${shown.map(card).join('')}</div>${left > 0 ? `<div class="more-wrap"><button type="button" class="btn btn-outline" id="v-more">영상 더보기 (${left.toLocaleString()}건 남음)</button></div>` : ''}`
    : emptyHTML('등록된 영상이 없습니다', '관리자가 강사 프로필에 영상 주소를 넣거나, 화상강의 녹화를 공개로 정하면 여기에 모입니다.');
  $('#v-more')?.addEventListener('click', () => { state.limit += STEP; draw(); });
}

async function main() {
  await initPage('mentors');
  $('#videos-root').innerHTML = `
    <div class="video-tools">
      <div class="search-box">${ICON.search}<label class="sr-only" for="vq">검색어</label><input class="input input-round" id="vq" type="search" placeholder="검색어를 입력해 주세요"></div>
      <label class="sr-only" for="vjob">직업군 분류</label><select class="input input-round" id="vjob"><option value="">직업군 분류 · 전체</option>${JOB_GROUPS.map((j) => `<option>${esc(j)}</option>`).join('')}</select>
    </div>
    <div class="board-tools" style="margin-top:22px">
      <div class="pill-tabs"><button type="button" data-kind="" aria-pressed="true">전체</button><button type="button" data-kind="replay" aria-pressed="false">수업 다시보기</button><button type="button" data-kind="intro" aria-pressed="false">강사 영상</button></div>
      <span class="muted" id="v-count"></span>
    </div>
    <div id="v-grid"></div>`;
  let t;
  $('#vq').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; state.limit = STEP; draw(); }, 250); });
  $('#vjob').addEventListener('change', (e) => { state.job = e.target.value; state.limit = STEP; draw(); });
  $('.pill-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-kind]'); if (b) { state.kind = b.dataset.kind; state.limit = STEP; draw(); } });
  $('#v-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-play]');
    if (!b) return;
    const who = b.dataset.who ? `<p style="margin-top:12px; text-align:right"><a class="btn btn-outline btn-sm" href="instructor.html?id=${encodeURIComponent(b.dataset.who)}">강사 상세 프로필 보기</a></p>` : '';
    openModal({ title: b.dataset.title, wide: true, body: `<div class="video-frame">${mediaHTML(b.dataset.play, { title: b.dataset.title, autoplay: true })}</div>${who}` });
  });
  await draw();
}

main();
