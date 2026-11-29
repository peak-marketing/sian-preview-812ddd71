import { initPage, $, $$, esc, ICON, emptyHTML, youtubeId, linesOf, catLabel } from './layout.js';
import { instructors, lectures } from './store.js';
import { CATEGORIES } from './constants.js';
import { instCard, lectureCard } from './components.js';

// 대표 강사 영상: 관리자가 '추천 강사'로 정하고 유튜브 주소를 넣은 강사 (이름을 누르면 영상이 바뀜)
function renderRepVideos(list) {
  const items = list.map((t) => ({ t, id: youtubeId(linesOf(t.video)[0]) })).filter((x) => x.id);
  const box = $('#rep-videos');
  if (!items.length) { box.hidden = true; return; }
  const frame = (id, name) => `<iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(name)} 영상" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  box.innerHTML = `
    <div class="video-frame" id="rep-frame">${frame(items[0].id, items[0].t.name)}</div>
    <p class="rep-title">SSAMZ PRO 대표 강사 <span class="muted">이름을 누르면 영상이 바뀝니다</span></p>
    <div class="toggles" role="group" aria-label="대표 강사 영상 고르기">
      ${items.map((x, i) => `<button type="button" class="rep-btn" data-vid="${x.id}" data-name="${esc(x.t.name)}" aria-pressed="${i === 0}">${esc(x.t.name)} · ${esc((x.t.fields || [])[0] || catLabel(x.t.category))}</button>`).join('')}
    </div>`;
  box.hidden = false;
  $('#why-in').classList.add('has-video');
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vid]');
    if (!b) return;
    $$('[data-vid]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#rep-frame').innerHTML = frame(b.dataset.vid, b.dataset.name);
  });
}

async function main() {
  await initPage('home');

  const counts = await instructors.counts();
  $('#hero-cats').innerHTML = CATEGORIES.map((c) => `
    <a href="instructors.html?cat=${c.id}">
      <div><strong>${esc(c.label)}</strong><span>${esc(c.desc)}</span></div>
      <em>${counts[c.id] || 0}명 ${ICON.arrow}</em>
    </a>`).join('');

  // 강사가 있는 분류만 보여 준다 (새 분류는 강사가 등록되면 저절로 나타남)
  const blocks = await Promise.all(CATEGORIES.map((c) => instructors.list({ cat: c.id, size: 4 })));
  const shown = CATEGORIES.map((c, i) => ({ c, items: blocks[i].items })).filter((x) => x.items.length);
  $('#cat-blocks').innerHTML = shown.length ? shown.map(({ c, items }) => `
    <div class="cat-block">
      <div class="section-head">
        <div><h2>${esc(c.label)}</h2><p>${esc(c.desc)}</p></div>
        <a class="link nowrap" href="instructors.html?cat=${c.id}">전체 보기 ${ICON.arrow}</a>
      </div>
      <div class="inst-grid">${items.map((t) => instCard(t)).join('')}</div>
    </div>`).join('') : emptyHTML('곧 강사를 소개해 드립니다');

  renderRepVideos(await instructors.featuredVideos(8));

  const lecs = (await lectures.list({ tab: 'upcoming' })).slice(0, 2);
  $('#home-lectures').innerHTML = lecs.length
    ? lecs.map((l) => lectureCard(l)).join('')
    : emptyHTML('예정된 화상강의가 없습니다', '원격 강의를 요청하시면 일정에 맞춰 준비해 드립니다.');
}

main();
