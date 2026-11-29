import { initPage, $, $$, esc, param, setParams, emptyHTML, ICON } from './layout.js';
import { instructors } from './store.js';
import { CATEGORIES, REGIONS } from './constants.js';
import { icard } from './components.js';

// 지역을 고르면 그 지역 강사 + 전국 출강 강사를 보여 준다.
// 지금 사이트는 '전국' 강사를 지역마다 다시 더해 숫자가 모두 겹쳤다(합계 29,322명) → 지역 숫자와 '전국 출강 가능'을 따로 센다
const TILES = { 경기: [1, 1], 서울: [2, 1], 강원: [3, 1], 충청: [1, 2], 경북: [3, 2], 대구: [3, 3], 울산: [4, 3], 전라: [1, 4], 경남: [2, 4], 부산: [3, 4], 제주: [1, 5] };
let region = REGIONS.includes(param('region')) && param('region') !== '전국' ? param('region') : '서울';
let stats = null;

async function drawList() {
  setParams({ region });
  $$('.tile').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.region === region)));
  $$('.region-list li').forEach((li) => li.setAttribute('aria-selected', String(li.dataset.region === region)));
  $('#picked').textContent = `${region} 선택`;
  const feat = await instructors.list({ region, featured: true, size: 4 });
  const byCat = await Promise.all(CATEGORIES.map((c) => instructors.list({ region, cat: c.id, size: 4 })));
  const blocks = [
    feat.items.length ? `<div class="mentor-row" style="margin-top:40px"><div class="sec-head"><h2>추천강사</h2></div><div class="icard-grid">${feat.items.map((t) => icard(t)).join('')}</div></div>` : '',
    ...CATEGORIES.map((c, i) => (byCat[i].items.length ? `<div class="mentor-row" style="margin-top:34px"><div class="sec-head"><h2>${esc(c.label)}</h2><a class="more" href="instructors.html?region=${encodeURIComponent(region)}&cat=${c.id}">전체 보기</a></div><div class="icard-grid">${byCat[i].items.map((t) => icard(t)).join('')}</div></div>` : '')),
  ].join('');
  $('#region-results').innerHTML = blocks || `<div style="margin-top:32px">${emptyHTML(`${region}에서 출강할 수 있는 강사가 아직 없습니다`, '다른 지역을 고르거나, 섭외 문의를 남겨 주시면 찾아 드립니다.', '<a class="btn btn-primary" href="request.html?type=find">1일 섭외 요청하기</a>')}</div>`;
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
    <div id="region-results"></div>`;
  $('#map-root').addEventListener('click', (e) => {
    const el = e.target.closest('[data-region]');
    if (!el) return;
    region = el.dataset.region;
    drawList();
  });
  $('#map-root').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('li[data-region]')) { region = e.target.dataset.region; drawList(); }
  });
  await drawList();
}

main();
