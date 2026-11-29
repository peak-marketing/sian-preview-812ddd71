import { initPage, $, $$, esc, param, setParams, ICON, emptyHTML, catLabel } from './layout.js';
import { instructors } from './store.js';
import { CATEGORIES, FIELD_GROUPS, FIELDS, LESSON_TYPES, MODES, AUDIENCES, GRADES, FILTER_CAT_ORDER, REGIONS, JOB_GROUPS, QUICK_TABS, ROW_CATS, SORTS, DEFAULT_SORT, PAGE_SIZE, SITE } from './constants.js';
import { icard, miniCard, roundPerson } from './components.js';

// 지금 사이트 강사찾기와 같은 구성: 분류 줄 · 추천 명사 · 검색칸 · 조건 단추 · 바로가기 다섯 칸 · 결과(더보기)
const state = {
  q: param('q') || '', jobq: param('jobq') || '', job: param('job') || '',
  type: param('type') || '', mode: param('mode') || '', cat: param('cat') || '', field: param('field') || '',
  aud: param('aud') || '', grade: param('grade') || '', region: param('region') || '',
  group: param('group') || '', popular: param('popular') === '1' || param('featured') === '1',
  sort: param('sort') || DEFAULT_SORT, limit: PAGE_SIZE,
};
const ok = (v, list) => (list.includes(v) ? v : '');
state.job = ok(state.job, JOB_GROUPS);
state.type = ok(state.type, LESSON_TYPES);
state.mode = ok(state.mode, MODES.map((m) => m.id));
state.cat = ok(state.cat, CATEGORIES.map((c) => c.id));
state.group = ok(state.group, CATEGORIES.map((c) => c.id));
state.field = ok(state.field, FIELDS);
state.aud = ok(state.aud, AUDIENCES);
state.grade = ok(state.grade, GRADES);
state.region = ok(state.region, REGIONS.slice(1));
if (!SORTS.some((s) => s.id === state.sort)) state.sort = DEFAULT_SORT;

const chips = (key, items) => items.map((it) => {
  const v = typeof it === 'string' ? it : it.id;
  const l = typeof it === 'string' ? it : it.label;
  return `<button type="button" class="chip" data-key="${key}" data-val="${esc(v)}" aria-pressed="${state[key] === v}">${esc(l)}</button>`;
}).join('');
const row = (label, html, extra = '') => `<div class="chip-row"${extra}><span>${label}</span><div class="chips">${html}</div></div>`;

function scrollToResults() {
  const el = $('#result-head');
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
}

function syncControls() {
  $$('.chip[data-key]').forEach((b) => b.setAttribute('aria-pressed', String(state[b.dataset.key] === b.dataset.val)));
  $$('.quick-tabs [data-tab]').forEach((b) => {
    const t = QUICK_TABS.find((x) => x.id === b.dataset.tab);
    const on = t.popular ? state.popular && !state.group : t.group ? state.group === t.group && !state.popular : !state.group && !state.popular;
    b.setAttribute('aria-pressed', String(on));
  });
  $$('.sort-group [data-sort]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === state.sort)));
  $('#sort-note').hidden = state.sort !== 'lecture';
  $('#grade-row').hidden = state.aud === '일반';
}

async function update() {
  setParams({
    q: state.q, jobq: state.jobq, job: state.job, type: state.type, mode: state.mode, cat: state.cat, field: state.field,
    aud: state.aud, grade: state.aud === '일반' ? '' : state.grade, region: state.region, group: state.group, popular: state.popular ? '1' : '', featured: '',
    sort: state.sort === DEFAULT_SORT ? '' : state.sort,
  });
  syncControls();
  const res = await instructors.list({
    q: state.q, jobq: state.jobq, job: state.job, type: state.type, mode: state.mode, cat: state.cat, field: state.field,
    audience: state.aud, grade: state.aud === '일반' ? '' : state.grade, region: state.region, group: state.group, popular: state.popular, sort: state.sort, page: 1, size: state.limit,
  });
  const label = state.popular ? '추천·인기 강사' : state.group || state.cat ? catLabel(state.group || state.cat) : '강사·멘토';
  $('#result-count').innerHTML = `총 <b>${res.total.toLocaleString()}</b>명의 ${esc(label)}${state.region ? `<small>${esc(state.region)} + 전국 출강 강사</small>` : ''}`;
  $('#results').innerHTML = res.items.length
    ? `<div class="icard-grid">${res.items.map((t) => icard(t)).join('')}</div>`
    : emptyHTML('조건에 맞는 강사가 없습니다', '조건을 줄이거나 바꿔 보세요. 원하는 강사를 1일 이내에 대신 찾아 드릴 수도 있습니다.',
      '<a class="btn btn-primary" href="request.html?type=find">1일 섭외 요청하기</a>');
  const left = res.total - res.items.length;
  $('#more').innerHTML = left > 0 ? `<button type="button" class="btn btn-outline" id="more-btn">더보기 (${left.toLocaleString()}명 남음)</button>` : '';
  $('#more-btn')?.addEventListener('click', () => { state.limit += PAGE_SIZE; update(); });
}

async function renderTop() {
  // 위쪽: 지금 사이트처럼 세 줄(EBS스타강사·직업전문가·명사)에 4명씩 + '분야별 검색'
  const cats = CATEGORIES.filter((c) => ROW_CATS.includes(c.id));
  const lists = await Promise.all(cats.map((c) => instructors.list({ cat: c.id, size: 8 })));
  $('#mentor-rows').innerHTML = cats.map((c, i) => (lists[i].items.length ? `
    <div class="mentor-row">
      <div class="sec-head"><h2>${esc(c.label)}</h2><a class="more" href="instructors.html?cat=${c.id}" data-cat-jump="${c.id}">분야별 검색</a></div>
      <div class="mini-grid">${lists[i].items.slice(0, 4).map((t) => miniCard(t)).join('')}</div>
    </div>` : '')).join('');
  // 추천 명사: 관리자가 추천으로 정한 명사, 없으면 지금 사이트처럼 명사 줄의 5~8번째
  const feat = await instructors.list({ cat: 'celeb', featured: true, size: 8 });
  const celebRow = lists[cats.findIndex((c) => c.id === 'celeb')]?.items || [];
  const people = feat.items.length ? feat.items : celebRow.slice(4, 8);
  $('#featured').innerHTML = people.length
    ? `<section class="featured-box"><h2>추천 명사</h2><div class="round-people">${people.map((t) => roundPerson(t)).join('')}</div></section>`
    : '';
  $$('[data-cat-jump]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    Object.assign(state, { cat: a.dataset.catJump, group: '', popular: false, limit: PAGE_SIZE });
    update().then(scrollToResults);
  }));
}

function renderFinder() {
  $('#finder').innerHTML = `
    <section class="filter-panel" id="filter-panel" aria-label="강사 검색 조건">
      <form class="filter-inputs" id="search-form" role="search">
        <div class="search-box">${ICON.search}<label class="sr-only" for="q">강사명, 강연 제목·주제, 키워드</label><input class="input input-round" id="q" type="search" placeholder="강사명, 강연 제목·주제, 키워드" value="${esc(state.q)}"></div>
        <label class="sr-only" for="jobq">직업명</label><input class="input input-round" id="jobq" placeholder="직업명 (예: 교수, 작가, 의사)" value="${esc(state.jobq)}">
        <label class="sr-only" for="job">직업분류</label><select class="input input-round" id="job"><option value="">직업분류 · 전체</option>${JOB_GROUPS.map((j) => `<option${j === state.job ? ' selected' : ''}>${esc(j)}</option>`).join('')}</select>
        <button class="btn btn-primary" type="submit">${ICON.search} 검색</button>
      </form>
      <div class="chip-box">
        ${row('수업 유형', chips('type', LESSON_TYPES))}
        ${row('수업 방식', chips('mode', MODES))}
        ${row('분야', chips('cat', FILTER_CAT_ORDER.map((id) => CATEGORIES.find((c) => c.id === id))))}
        ${row('강연 분야', chips('field', FIELD_GROUPS[1].items))}
        ${row('멘토링 분야', chips('field', FIELD_GROUPS[0].items), ' data-more hidden')}
        ${row('학교급·대상', chips('aud', AUDIENCES))}
        ${row('학년', chips('grade', GRADES), ' id="grade-row"')}
        <div class="chip-row"><span>지역</span><div class="inline" style="justify-content:space-between">
          <label class="sr-only" for="region">지역</label><select class="input" id="region"><option value="">전체 지역</option>${REGIONS.slice(1).map((r) => `<option${r === state.region ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>
          <button type="button" class="btn btn-primary btn-sm" data-apply>${ICON.search} 조건으로 검색</button></div></div>
      </div>
      <div class="quick-tabs">${QUICK_TABS.map((t) => `<button type="button" data-tab="${t.id}" aria-pressed="false">${esc(t.label)}</button>`).join('')}</div>
      <div class="filter-foot">
        <button type="button" class="more-toggle" id="more-toggle" aria-expanded="false">${ICON.sliders} 더 자세한 조건 펼치기</button>
        <div class="actions"><button type="button" class="btn btn-outline btn-sm" id="reset">${ICON.refresh} 초기화</button><button type="button" class="btn btn-primary btn-sm" data-apply>${ICON.search} 필터 적용 검색</button></div>
      </div>
    </section>
    <div class="notice-pink">
      <p>${ICON.users} <b>플랫폼에 없는 강사</b>라도 전국 전문 네트워크 리서치를 통해 <b>1일 이내에 섭외 가능 여부</b>를 통보해 드립니다. (입시설명회 · 진로박람회 등 대규모 행사도 가능)</p>
      <div class="right"><a class="btn btn-primary btn-sm" href="request.html?type=find">1일 섭외 요청하기</a><span class="phone">${ICON.phone} ${SITE.phone}</span></div>
    </div>
    <div class="result-head" id="result-head">
      <p class="count" id="result-count" aria-live="polite"></p>
      <div class="sort-group">${SORTS.map((s) => `<button type="button" data-sort="${s.id}" aria-pressed="false">${s.label}</button>`).join('')}</div>
    </div>
    <p class="sort-note muted" id="sort-note" hidden>강연 주제의 가나다순입니다. 검색어와 맞는 주제를 먼저 보고, 주제를 등록하지 않은 강사는 뒤에 둡니다.</p>
    <div id="results"></div>
    <div class="more-wrap" id="more"></div>`;

  $('#search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    Object.assign(state, { q: $('#q').value.trim(), jobq: $('#jobq').value.trim(), job: $('#job').value, limit: PAGE_SIZE });
    update().then(scrollToResults);
  });
  $('#finder').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip[data-key]');
    if (chip) {
      const k = chip.dataset.key;
      state[k] = state[k] === chip.dataset.val ? '' : chip.dataset.val;
      state.limit = PAGE_SIZE;
      update();
      return;
    }
    const tab = e.target.closest('.quick-tabs [data-tab]');
    if (tab) {
      const t = QUICK_TABS.find((x) => x.id === tab.dataset.tab);
      Object.assign(state, { group: t.group || '', popular: !!t.popular, limit: PAGE_SIZE });
      update();
      return;
    }
    const s = e.target.closest('[data-sort]');
    if (s) { state.sort = s.dataset.sort; update(); return; }
    if (e.target.closest('[data-apply]')) {
      Object.assign(state, { q: $('#q').value.trim(), jobq: $('#jobq').value.trim(), job: $('#job').value, region: $('#region').value, limit: PAGE_SIZE });
      update().then(scrollToResults);
    }
  });
  $('#region').addEventListener('change', (e) => { state.region = e.target.value; state.limit = PAGE_SIZE; update(); });
  $('#job').addEventListener('change', (e) => { state.job = e.target.value; state.limit = PAGE_SIZE; update(); });
  $('#more-toggle').addEventListener('click', (e) => {
    const open = e.currentTarget.getAttribute('aria-expanded') !== 'true';
    e.currentTarget.setAttribute('aria-expanded', String(open));
    e.currentTarget.innerHTML = `${ICON.sliders} ${open ? '자세한 조건 접기' : '더 자세한 조건 펼치기'}`;
    $$('[data-more]').forEach((r) => { r.hidden = !open; });
  });
  $('#reset').addEventListener('click', () => {
    Object.assign(state, { q: '', jobq: '', job: '', type: '', mode: '', cat: '', field: '', aud: '', grade: '', region: '', group: '', popular: false, sort: DEFAULT_SORT, limit: PAGE_SIZE });
    ['#q', '#jobq', '#job', '#region'].forEach((s) => { $(s).value = ''; });
    update();
  });
  // 멘토링 분야로 들어온 주소면 접힌 줄을 펼쳐 둔다
  if (state.field && FIELD_GROUPS[0].items.includes(state.field)) $('#more-toggle').click();
}

async function main() {
  await initPage('mentors');
  renderFinder();
  await Promise.all([renderTop(), update()]);
  if (param('focus') === '1') {
    $('#q').focus();
    window.scrollTo({ top: $('#filter-panel').getBoundingClientRect().top + window.scrollY - 90 });
  } else if (state.cat || state.group || state.popular || state.q || state.field || state.region || state.type || state.mode || state.aud || state.grade || state.job) {
    scrollToResults();
  }
}

main();
