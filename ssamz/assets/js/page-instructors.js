import { initPage, $, esc, param, setParams, ICON, emptyHTML, catLabel } from './layout.js';
import { instructors } from './store.js';
import { CATEGORIES, FIELDS, SORTS } from './constants.js';
import { instCard, pagerHTML } from './components.js';

const state = {
  cat: param('cat') || '',
  q: param('q') || '',
  field: param('field') || '',
  online: param('online') === '1',
  sort: param('sort') || 'recommended',
  page: Number(param('page')) || 1,
};
if (!CATEGORIES.some((c) => c.id === state.cat)) state.cat = '';
if (!FIELDS.includes(state.field)) state.field = '';
if (!SORTS.some((s) => s.id === state.sort)) state.sort = 'recommended';

function query(over = {}) {
  const s = { ...state, ...over };
  const sp = new URLSearchParams();
  if (s.cat) sp.set('cat', s.cat);
  if (s.q) sp.set('q', s.q);
  if (s.field) sp.set('field', s.field);
  if (s.online) sp.set('online', '1');
  if (s.sort !== 'recommended') sp.set('sort', s.sort);
  if (s.page > 1) sp.set('page', s.page);
  const qs = sp.toString();
  return `instructors.html${qs ? `?${qs}` : ''}`;
}

async function update(scroll = false) {
  setParams({ cat: state.cat, q: state.q, field: state.field, online: state.online ? '1' : '', sort: state.sort === 'recommended' ? '' : state.sort, page: state.page > 1 ? state.page : '' });
  const [counts, res] = await Promise.all([
    instructors.counts(),
    instructors.list({ cat: state.cat, q: state.q, field: state.field, mode: state.online ? 'online' : '', sort: state.sort, page: state.page }),
  ]);
  state.page = res.page;

  const tabs = [{ id: '', label: '전체', n: counts.all }, ...CATEGORIES.map((c) => ({ id: c.id, label: c.label, n: counts[c.id] || 0 }))];
  $('#cat-tabs').innerHTML = tabs.map((t) => `<a href="${query({ cat: t.id, page: 1 })}" data-cat="${t.id}"${t.id === state.cat ? ' aria-current="page"' : ''}>${esc(t.label)}<small>${t.n}</small></a>`).join('');

  const filtered = state.q || state.field || state.online;
  $('#result-count').innerHTML = `${esc(state.cat ? catLabel(state.cat) : '전체 강사')} <b>${res.total}</b>명${filtered ? ' <button type="button" class="text-btn" id="clear-filters">조건 지우기</button>' : ''}`;

  $('#results').innerHTML = res.items.length
    ? `<div class="inst-grid">${res.items.map((t) => instCard(t, { showCat: !state.cat })).join('')}</div>`
    : emptyHTML('조건에 맞는 강사가 없습니다', '검색어를 줄이거나 분야를 바꿔 보세요. 원하는 강사를 대신 찾아 드릴 수도 있습니다.',
      '<a class="btn btn-primary" href="request.html?type=find">강사 찾아 달라고 요청하기</a>');
  $('#pager').innerHTML = pagerHTML(res.page, res.pages, (p) => query({ page: p }));

  $('#clear-filters')?.addEventListener('click', () => {
    Object.assign(state, { q: '', field: '', online: false, page: 1 });
    $('#q').value = '';
    $('#field').value = '';
    $('#online').checked = false;
    update();
  });
  if (scroll) window.scrollTo({ top: $('#finder').getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' });
}

async function main() {
  await initPage('instructors');
  $('#finder').innerHTML = `
    <nav class="cat-tabs" id="cat-tabs" aria-label="강사 분류"></nav>
    <form class="filters" id="filters" role="search">
      <div class="search-box">${ICON.search}<label class="sr-only" for="q">검색어</label><input class="input" id="q" name="q" type="search" placeholder="이름, 과목, 강의 주제로 찾기" value="${esc(state.q)}"></div>
      <label class="sr-only" for="field">분야</label>
      <select class="input" id="field" name="field"><option value="">분야 전체</option>${FIELDS.map((f) => `<option${f === state.field ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select>
      <label class="sr-only" for="sort">정렬</label>
      <select class="input" id="sort" name="sort">${SORTS.map((s) => `<option value="${s.id}"${s.id === state.sort ? ' selected' : ''}>${s.label}</option>`).join('')}</select>
      <label class="check"><input type="checkbox" id="online"${state.online ? ' checked' : ''}> 원격 화상 가능</label>
      <button class="btn btn-primary" type="submit">검색</button>
    </form>
    <p class="result-meta" id="result-count" aria-live="polite"></p>
    <div id="results"></div>
    <div id="pager"></div>
    <div class="find-cta">
      <div><b>찾는 강사가 없으신가요?</b><p>원하는 조건을 남겨 주시면 SSAMZ PRO가 맞는 강사를 찾아 연락드립니다.</p></div>
      <a class="btn btn-outline" href="request.html?type=find">강사 찾아 달라고 요청하기</a>
    </div>`;

  $('#filters').addEventListener('submit', (e) => {
    e.preventDefault();
    state.q = $('#q').value.trim();
    state.page = 1;
    update();
  });
  $('#field').addEventListener('change', (e) => { state.field = e.target.value; state.page = 1; update(); });
  $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; state.page = 1; update(); });
  $('#online').addEventListener('change', (e) => { state.online = e.target.checked; state.page = 1; update(); });
  $('#cat-tabs').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-cat]');
    if (!a) return;
    e.preventDefault();
    state.cat = a.dataset.cat;
    state.page = 1;
    update();
  });
  $('#pager').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-page]');
    if (!a) return;
    e.preventDefault();
    state.page = Number(a.dataset.page);
    update(true);
  });
  await update();
}

main();
