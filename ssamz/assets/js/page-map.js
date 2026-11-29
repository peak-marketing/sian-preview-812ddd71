import { initPage, $, $$, esc, param, setParams, emptyHTML, ICON } from './layout.js';
import { instructors } from './store.js';
import { REGIONS, MAP_PICKS, PAGE_SIZE } from './constants.js';
import { icard } from './components.js';

// 지역을 고르면 그 지역 강사 + 전국 출강 강사를 보여 준다. 지역 숫자도 지금 사이트처럼 '그 지역 + 전국 출강'.
// 지금 사이트의 '합계(중복 포함) 29,322명'은 같은 강사를 지역마다 다시 센 숫자라, 아래에 '강사 수(중복 없음)'를 둔다
const TILES = { 경기: [1, 1], 서울: [2, 1], 강원: [3, 1], 충청: [1, 2], 경북: [3, 2], 대구: [3, 3], 울산: [4, 3], 전라: [1, 4], 경남: [2, 4], 부산: [3, 4], 제주: [1, 5] };
let region = REGIONS.includes(param('region')) && param('region') !== '전국' ? param('region') : '서울';
let stats = null;
let limit = PAGE_SIZE;

// 위쪽 고정 묶음 4개 (지금 사이트와 같은 이름·강사). 지역과 관계없이 같다
async function drawPicks() {
  const feat = await instructors.list({ featured: true, size: 4 });
  const groups = await Promise.all(MAP_PICKS.map((g, i) => (i === 0 && feat.items.length ? feat.items : instructors.byNames(g.names))));
  $('#map-picks').innerHTML = MAP_PICKS.map((g, i) => (groups[i].length
    ? `<div class="mentor-row" style="margin-top:36px"><div class="sec-head"><h2>${esc(g.title)}</h2></div><div class="icard-grid">${groups[i].map((t) => icard(t)).join('')}</div></div>`
    : '')).join('');
}

// 아래: 고른 지역 + 전국 출강 강사 (지금 사이트처럼 12명씩 더보기)
async function drawList() {
  setParams({ region });
  $$('.tile').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.region === region)));
  $$('.region-list li').forEach((li) => li.setAttribute('aria-selected', String(li.dataset.region === region)));
  $('#picked').textContent = `${region} 선택`;
  const res = await instructors.list({ region, sort: 'recent', size: limit });
  const left = res.total - res.items.length;
  $('#region-results').innerHTML = res.items.length
    ? `<div class="mentor-row" style="margin-top:44px"><div class="sec-head"><h2>${esc(region)}에 출강 가능한 강사 <b class="count-em">${res.total.toLocaleString()}</b>명</h2><a class="more" href="instructors.html?region=${encodeURIComponent(region)}">조건 검색으로 보기</a></div>
        <div class="icard-grid">${res.items.map((t) => icard(t)).join('')}</div>
        ${left > 0 ? `<div class="more-wrap"><button type="button" class="btn btn-outline" id="map-more">강사 더보기 (${left.toLocaleString()}명)</button></div>` : ''}</div>`
    : `<div style="margin-top:32px">${emptyHTML(`${region}에서 출강할 수 있는 강사가 아직 없습니다`, '다른 지역을 고르거나, 섭외 문의를 남겨 주시면 찾아 드립니다.', '<a class="btn btn-primary" href="request.html?type=find">1일 섭외 요청하기</a>')}</div>`;
  $('#map-more')?.addEventListener('click', () => { limit += PAGE_SIZE; drawList(); });
}

async function main() {
  await initPage('mentors');
  stats = await instructors.regionCounts();
  $('#map-root').innerHTML = `
    <div class="map-layout">
      <section class="map-panel">
        <div class="head"><div><h2>대한민국</h2><p>지역명을 눌러 출강 가능한 강사를 확인하세요.</p></div><span class="badge badge-pink" id="picked"></span></div>
        <div class="tilemap" role="group" aria-label="지역 고르기">
          ${Object.entries(TILES).map(([r, [c, rw]]) => `<button type="button" class="tile" data-region="${r}" style="grid-column:${c}; grid-row:${rw}" aria-pressed="false">${r}<small>${stats.counts[r] || 0}명</small></button>`).join('')}
        </div>
        <p class="map-note">선택한 지역은 아래 강사 목록에 함께 반영됩니다. (전국 출강 강사는 모든 지역에 함께 나옵니다)</p>
      </section>
      <section class="region-panel">
        <h2>전국 멘토 현황</h2>
        <ul class="region-list" style="margin-top:12px">
          ${REGIONS.slice(1).map((r) => `<li data-region="${r}" tabindex="0" aria-selected="false"><span>${r}</span><b>${(stats.counts[r] || 0).toLocaleString()}명</b></li>`).join('')}
        </ul>
        <p class="region-total"><span>${ICON.pin} 전국 출강 가능</span><span>${stats.nationwide.toLocaleString()}명</span></p>
        <p class="region-total" style="border-top:0; padding-top:4px"><span>강사 수 (중복 없음)</span><span>${stats.total.toLocaleString()}명</span></p>
      </section>
    </div>
    <div id="map-picks"></div>
    <div id="region-results"></div>`;
  $('#map-root').addEventListener('click', (e) => {
    const el = e.target.closest('[data-region]');
    if (!el) return;
    region = el.dataset.region;
    limit = PAGE_SIZE;
    drawList();
  });
  $('#map-root').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('li[data-region]')) { region = e.target.dataset.region; limit = PAGE_SIZE; drawList(); }
  });
  await Promise.all([drawPicks(), drawList()]);
}

main();
