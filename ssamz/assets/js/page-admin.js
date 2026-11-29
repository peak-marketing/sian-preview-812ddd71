// 관리자 화면: 요약 · 섭외 요청 · 강사 관리 · 엑셀 일괄 등록 · 원격화상강의 · 회원 · 메일 기록
import { initPage, $, $$, esc, loginUrl, statusHTML, fmtDate, fmtDay, fmtDateTime, emptyHTML, toast, openModal, avatarHTML, catLabel, roleLabel, ICON, fieldError } from './layout.js';
import { requests, instructors, lectures, members, mails, stats, isDemo } from './store.js';
import { CATEGORIES, REQUEST_STATUS, INSTRUCTOR_STATUS, ROLES, REQUEST_MODES, FIELDS } from './constants.js';
import { requestRows, kvHTML, pagerHTML, loadScript, todayStr } from './components.js';
import { instructorFormHTML, bindInstructorForm } from './instructor-form.js';

const TABS = [
  ['home', '요약'], ['requests', '섭외 요청'], ['instructors', '강사 관리'], ['import', '엑셀 일괄 등록'],
  ['lectures', '원격화상강의'], ['members', '회원'], ['mails', '메일 기록'],
];
const SOURCE = { self: '강사 직접', import: '엑셀', admin: '관리자' };
const modeLabel = (id) => REQUEST_MODES.find((m) => m.id === id)?.label || '-';
const statusLabel = (id) => REQUEST_STATUS.find((s) => s.id === id)?.label || id;
const filters = {
  requests: { status: '', q: '' },
  instructors: { cat: '', status: '', visible: '', q: '', page: 1 },
  members: { role: '', q: '' },
  lectures: { tab: 'upcoming' },
};

let main = null;
let current = 'home';

function debounce(fn, ms = 250) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}
function options(list, selected, allLabel) {
  return `${allLabel ? `<option value="">${allLabel}</option>` : ''}${list.map((x) => `<option value="${x.id}"${x.id === selected ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}`;
}
function title(h, p, right = '') {
  return `<div class="admin-title"><div><h1>${esc(h)}</h1>${p ? `<p>${p}</p>` : ''}</div>${right}</div>`;
}

async function refreshNav() {
  const s = await stats.admin();
  const count = { requests: s.received, instructors: s.pending };
  $('#admin-nav').innerHTML = `<p class="admin-nav-title">관리자 메뉴</p>${TABS.map(([id, label]) => `<button type="button" data-tab="${id}"${id === current ? ' aria-current="page"' : ''}>${label}${count[id] ? `<span class="count">${count[id]}</span>` : ''}</button>`).join('')}`;
}

async function route() {
  const [tab, arg] = window.location.hash.slice(1).split('/');
  current = TABS.some(([id]) => id === tab) ? tab : 'home';
  await refreshNav();
  await VIEWS[current](arg ? decodeURIComponent(arg) : '');
}
const rerender = () => route();

// ── 표 ──────────────────────────────────────────────
function requestTable(list) {
  return `<div class="table-wrap"><table class="table">
    <thead><tr><th>접수일</th><th>기관 · 담당자</th><th>강연 주제</th><th>요청 강사</th><th>희망 일정</th><th>방식</th><th>상태</th></tr></thead>
    <tbody>${list.map((r) => `<tr class="clickable" data-req="${esc(r.id)}" tabindex="0">
      <td class="nowrap muted">${esc(fmtDay(r.createdAt))}</td>
      <td><b>${esc(r.org || '-')}</b><br><span class="muted">${esc(r.contactName)}</span></td>
      <td>${esc(r.title)}</td>
      <td class="nowrap">${r.type === 'find' ? '<span class="muted">찾아 주세요</span>' : r.type === 'contact' ? '<span class="muted">이용 문의</span>' : esc(r.instructorName)}</td>
      <td class="nowrap">${r.dateTbd ? '협의' : esc(fmtDate(r.date))}</td>
      <td class="nowrap">${esc(modeLabel(r.mode))}</td>
      <td>${statusHTML('request', r.status)}</td>
    </tr>`).join('')}</tbody></table></div>`;
}

function instructorTable(list, { select = true } = {}) {
  return `<div class="table-wrap"><table class="table">
    <thead><tr>${select ? '<th><label class="check"><input type="checkbox" id="check-all" aria-label="이 쪽 모두 고르기"></label></th>' : ''}<th>강사</th><th>분류</th><th>상태</th><th>공개</th><th>추천</th><th>출처</th><th>등록일</th></tr></thead>
    <tbody>${list.map((t) => `<tr class="clickable" data-inst="${esc(t.id)}" tabindex="0">
      ${select ? `<td><label class="check row-check"><input type="checkbox" value="${esc(t.id)}" aria-label="${esc(t.name)} 고르기"></label></td>` : ''}
      <td><div class="cell-person">${avatarHTML(t, 'sm')}<div><b>${esc(t.name)}</b><span>${esc(t.title)}</span></div></div></td>
      <td class="nowrap">${esc(catLabel(t.category))}</td>
      <td>${statusHTML('instructor', t.status)}</td>
      <td class="nowrap">${!t.visible ? '<span class="status status-hidden">비공개</span>'
        : t.status === 'approved' ? '<span class="status status-approved">공개</span>' : '<span class="status status-wait">승인 뒤 공개</span>'}</td>
      <td class="nowrap">${t.featured ? `추천${t.order ? ` ${esc(t.order)}` : ''}` : '<span class="muted">-</span>'}</td>
      <td class="nowrap muted">${esc(SOURCE[t.source] || '-')}</td>
      <td class="nowrap muted">${esc(fmtDay(t.createdAt))}</td>
    </tr>`).join('')}</tbody></table></div>`;
}

// ── 요약 ────────────────────────────────────────────
async function homeView() {
  const s = await stats.admin();
  const recent = (await requests.adminList()).slice(0, 5);
  const pending = (await instructors.adminList({ status: 'pending', size: 5 })).items;
  main.innerHTML = `
    ${title('요약', '새로 들어온 요청과 확인할 일을 모아 봅니다.')}
    ${isDemo ? '<p class="note note-brand" style="margin-bottom:20px">미리보기: 여기서 바꾼 내용은 이 브라우저에만 저장됩니다. 위쪽 띠의 ‘처음 상태로’를 누르면 예시 자료로 돌아갑니다.</p>' : ''}
    <div class="stat-grid">
      <button type="button" class="stat" data-go="requests" data-status="received"><b>${s.received}</b><span>새 문의 (문의등록)</span></button>
      <button type="button" class="stat" data-go="requests" data-status="progress"><b>${s.progress}</b><span>스케줄 체크 중</span></button>
      <button type="button" class="stat" data-go="instructors" data-status="pending"><b>${s.pending}</b><span>승인 대기 강사</span></button>
      <button type="button" class="stat" data-go="lectures"><b>${s.upcoming}</b><span>다가오는 화상강의</span></button>
    </div>
    <h2 class="admin-sub">최근 섭외 요청</h2>
    ${recent.length ? requestTable(recent) : emptyHTML('아직 들어온 섭외 요청이 없습니다')}
    <h2 class="admin-sub">승인 대기 강사</h2>
    ${pending.length ? instructorTable(pending, { select: false }) : emptyHTML('승인을 기다리는 강사가 없습니다')}
    <p class="hint" style="margin-top:20px">공개 강사 ${s.publicCount}명 · 전체 강사 ${s.totalCount}명 · 고객사 회원 ${s.clients}곳</p>`;
  $$('[data-go]', main).forEach((b) => b.addEventListener('click', () => {
    const go = b.dataset.go;
    if (go === 'requests') filters.requests.status = b.dataset.status || '';
    if (go === 'instructors') Object.assign(filters.instructors, { status: b.dataset.status || '', page: 1 });
    if (go === 'lectures') filters.lectures.tab = 'upcoming';
    window.location.hash = go;
  }));
}

// ── 섭외 요청 ───────────────────────────────────────
async function requestsView() {
  const f = filters.requests;
  main.innerHTML = `
    ${title('섭외 요청', '새 요청이 들어오면 대표님 메일로도 알림이 갑니다. 줄을 누르면 내용과 진행 상태를 볼 수 있습니다.')}
    <div class="toolbar">
      <div class="search-box">${ICON.search}<input class="input input-sm" id="rq-q" type="search" placeholder="기관, 담당자, 주제, 강사 이름" value="${esc(f.q)}" aria-label="섭외 요청 검색"></div>
      <select class="input input-sm" id="rq-status" aria-label="진행 상태">${options(REQUEST_STATUS, f.status, '상태 전체')}</select>
    </div>
    <div id="rq-list"></div>`;
  const draw = async () => {
    const list = await requests.adminList(f);
    $('#rq-list').innerHTML = list.length ? requestTable(list) : emptyHTML('조건에 맞는 요청이 없습니다');
  };
  $('#rq-q').addEventListener('input', debounce((e) => { f.q = e.target.value; draw(); }));
  $('#rq-status').addEventListener('change', (e) => { f.status = e.target.value; draw(); });
  await draw();
}

async function openRequest(id) {
  const r = (await requests.adminList()).find((x) => x.id === id);
  if (!r) { toast('요청을 찾을 수 없습니다.', 'error'); return; }
  const dlg = openModal({
    title: r.title,
    wide: true,
    body: `
      <p>${statusHTML('request', r.status)} <span class="muted" style="margin-left:8px">접수 ${esc(fmtDateTime(r.createdAt))}</span></p>
      ${kvHTML(requestRows(r))}
      ${r.instructorId ? `<p style="margin-top:12px"><a class="link" href="instructor.html?id=${encodeURIComponent(r.instructorId)}" target="_blank" rel="noopener">요청 강사 페이지 보기 ${ICON.arrow}</a></p>` : ''}
      <form id="req-admin" class="form-grid" style="margin-top:22px; padding-top:20px; border-top:1px solid var(--line)" novalidate>
        <div class="field"><label for="ra-status">진행 상태</label><select class="input" id="ra-status">${options(REQUEST_STATUS, r.status)}</select></div>
        <div class="field span-2"><label for="ra-memo">관리 메모 <span class="muted">(고객사에는 보이지 않습니다)</span></label><textarea class="input" id="ra-memo" style="min-height:90px">${esc(r.adminMemo)}</textarea></div>
      </form>
      <p class="timeline">${(r.history || []).map((h) => `<span>${esc(statusLabel(h.status))} ${esc(fmtDateTime(h.at))}</span>`).join('')}</p>`,
    foot: '<button type="button" class="btn btn-outline" data-close>닫기</button><button type="button" class="btn btn-primary" data-save>저장</button>',
  });
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
  $('[data-save]', dlg).addEventListener('click', async () => {
    try {
      await requests.adminUpdate(r.id, { status: $('#ra-status', dlg).value, adminMemo: $('#ra-memo', dlg).value });
      toast('저장했습니다.');
      dlg.close();
      rerender();
    } catch (err) { toast(err.message, 'error'); }
  });
}

// ── 강사 관리 ───────────────────────────────────────
async function instructorsView(arg) {
  const f = filters.instructors;
  const picked = new Set();
  main.innerHTML = `
    ${title('강사 관리', '승인·공개 여부, 분류, 추천 순서를 정하고 강사 프로필을 고칠 수 있습니다.', '<button type="button" class="btn btn-primary btn-sm" id="inst-new">강사 직접 추가</button>')}
    <div class="toolbar">
      <div class="search-box">${ICON.search}<input class="input input-sm" id="in-q" type="search" placeholder="이름, 소속, 분야" value="${esc(f.q)}" aria-label="강사 검색"></div>
      <select class="input input-sm" id="in-cat" aria-label="분류">${options(CATEGORIES, f.cat, '분류 전체')}</select>
      <select class="input input-sm" id="in-status" aria-label="승인 상태">${options(INSTRUCTOR_STATUS, f.status, '상태 전체')}</select>
      <select class="input input-sm" id="in-visible" aria-label="공개 여부">${options([{ id: 'yes', label: '공개' }, { id: 'no', label: '비공개' }], f.visible, '공개 전체')}</select>
    </div>
    <div class="bulkbar" id="bulkbar" hidden>
      <b id="bulk-n"></b>
      <button type="button" class="btn btn-outline btn-sm" data-bulk="approve">승인</button>
      <button type="button" class="btn btn-outline btn-sm" data-bulk="show">공개</button>
      <button type="button" class="btn btn-outline btn-sm" data-bulk="hide">비공개</button>
      <select class="input input-sm" id="bulk-cat" aria-label="분류 바꾸기" style="width:auto">${options(CATEGORIES, '', '분류 바꾸기')}</select>
      <button type="button" class="btn btn-danger btn-sm" data-bulk="delete">삭제</button>
    </div>
    <p class="result-meta" id="in-meta"></p>
    <div id="in-list"></div>
    <div id="in-pager"></div>`;

  const syncBulk = () => {
    $('#bulkbar').hidden = picked.size === 0;
    $('#bulk-n').textContent = `${picked.size}명 고름`;
  };
  const draw = async () => {
    const res = await instructors.adminList({ ...f });
    f.page = res.page;
    $('#in-meta').innerHTML = `<span>조건에 맞는 강사 <b>${res.total}</b>명</span>`;
    $('#in-list').innerHTML = res.items.length ? instructorTable(res.items) : emptyHTML('조건에 맞는 강사가 없습니다');
    $('#in-pager').innerHTML = pagerHTML(res.page, res.pages);
    $$('#in-list .row-check input').forEach((c) => { c.checked = picked.has(c.value); });
    syncBulk();
  };
  $('#in-q').addEventListener('input', debounce((e) => { f.q = e.target.value; f.page = 1; draw(); }));
  $('#in-cat').addEventListener('change', (e) => { f.cat = e.target.value; f.page = 1; draw(); });
  $('#in-status').addEventListener('change', (e) => { f.status = e.target.value; f.page = 1; draw(); });
  $('#in-visible').addEventListener('change', (e) => { f.visible = e.target.value; f.page = 1; draw(); });
  $('#in-pager').addEventListener('click', (e) => {
    const a = e.target.closest('[data-page]');
    if (!a) return;
    e.preventDefault();
    f.page = Number(a.dataset.page);
    draw();
  });
  $('#in-list').addEventListener('change', (e) => {
    if (e.target.id === 'check-all') {
      $$('#in-list .row-check input').forEach((c) => { c.checked = e.target.checked; if (c.checked) picked.add(c.value); else picked.delete(c.value); });
    } else if (e.target.closest('.row-check')) {
      if (e.target.checked) picked.add(e.target.value); else picked.delete(e.target.value);
    }
    syncBulk();
  });
  const bulk = async (patch, msg) => {
    const n = await instructors.adminBulk([...picked], patch);
    picked.clear();
    toast(`${n}명 ${msg}`);
    rerender();
  };
  $$('[data-bulk]', main).forEach((b) => b.addEventListener('click', async () => {
    const act = b.dataset.bulk;
    if (act === 'approve') await bulk({ status: 'approved' }, '승인했습니다.');
    if (act === 'show') await bulk({ visible: true }, '공개했습니다.');
    if (act === 'hide') await bulk({ visible: false }, '비공개로 바꿨습니다.');
    if (act === 'delete') {
      if (!window.confirm(`고른 강사 ${picked.size}명을 지울까요? 되돌릴 수 없습니다.`)) return;
      const n = await instructors.adminDelete([...picked]);
      picked.clear();
      toast(`${n}명을 지웠습니다.`);
      rerender();
    }
  }));
  $('#bulk-cat').addEventListener('change', async (e) => {
    if (!e.target.value) return;
    await bulk({ category: e.target.value }, `분류를 ${catLabel(e.target.value)}(으)로 바꿨습니다.`);
  });
  $('#inst-new').addEventListener('click', () => openInstructor(null));
  await draw();
  if (arg) openInstructor(arg === 'new' ? null : arg);
}

async function openInstructor(id) {
  const t = id ? await instructors.adminGet(id) : null;
  if (id && !t) { toast('강사를 찾을 수 없습니다.', 'error'); return; }
  const isPublic = t && t.status === 'approved' && t.visible;
  const dlg = openModal({
    title: t ? `${t.name} 강사 정보` : '강사 직접 추가',
    wide: true,
    body: `<form id="inst-admin-form" novalidate>
      ${t ? `<p class="hint" style="margin-bottom:20px">등록 ${esc(fmtDateTime(t.createdAt))} · ${esc(SOURCE[t.source] || '')} 등록${t.userId ? ' · 강사 회원 계정과 연결됨' : ''}</p>` : '<p class="note" style="margin-bottom:20px">관리자가 직접 넣는 강사입니다. 본인 동의를 받은 정보와 사진만 넣어 주세요.</p>'}
      ${instructorFormHTML(t || { visible: true, status: 'approved' }, { admin: true, contact: t?.contact || {} })}
    </form>`,
    foot: `${t ? '<button type="button" class="btn btn-danger left" data-del>삭제</button>' : ''}
      ${isPublic ? `<a class="btn btn-ghost" href="instructor.html?id=${encodeURIComponent(t.id)}" target="_blank" rel="noopener">강사 페이지 보기</a>` : ''}
      <button type="button" class="btn btn-outline" data-close>닫기</button><button type="button" class="btn btn-primary" data-save>저장</button>`,
    onClose: () => { if (window.location.hash.startsWith('#instructors/')) window.history.replaceState(null, '', '#instructors'); },
  });
  const form = $('#inst-admin-form', dlg);
  const read = bindInstructorForm(form, t || {});
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
  $('[data-save]', dlg).addEventListener('click', async () => {
    const { data, contact } = read();
    try {
      await instructors.adminSave(t?.id || null, data, contact);
      toast(t ? '저장했습니다.' : '강사를 추가했습니다.');
      dlg.close();
      rerender();
    } catch (err) { fieldError(form, err.message); }
  });
  $('[data-del]', dlg)?.addEventListener('click', async () => {
    if (!window.confirm(`${t.name} 강사를 지울까요? 되돌릴 수 없습니다.`)) return;
    await instructors.adminDelete([t.id]);
    toast('지웠습니다.');
    dlg.close();
    rerender();
  });
}

// ── 엑셀 일괄 등록 ──────────────────────────────────
const TEMPLATE = [
  ['이름', '분류', '소속·직책', '한 줄 소개', '분야', '강의 주제', '주요 경력', '저서·교재', '수업 유형', '수업 방식', '출강 지역', '대상', '학력', '학교 강의 경력', '수업 가능 요일·시간', '영상 주소', '연락처', '이메일', '희망 강사비'],
  ['홍길동', 'EBS', '수능 국어 강사', '개념부터 기출까지', '수능·내신, 교과심화', '수능 국어 공부법 특강', '현) 고등학교 국어 교사', '', '강의형, 질의응답형', '출강, 원격', '전국', '고등, 학부모', '국어교육 학사', '5~10년', '평일 오후', 'https://youtu.be/영상주소', '010-0000-0000', 'example@example.com', '회당 50만원'],
  ['김예시', '법정의무교육', '학교폭력 예방교육 강사', '', '소통, 심리·정서', '학교폭력 예방교육', '현) 청소년 상담사', '', '강의형', '출강', '서울, 경기·인천', '초등, 중등', '', '3~5년', '', '', '', '', ''],
];
const HEADERS = {
  name: ['이름', '성명', '강사명', '활동명', '이름활동명', 'name'],
  category: ['분류', '강사분류', '강사유형', '유형', '구분', '멘토유형', 'category'],
  title: ['소속직책', '소속', '직책', '직업', '직함', '소속기관', 'title'],
  headline: ['한줄소개', '소개', 'headline'],
  fields: ['분야', '전문분야', '멘토링가능분야', '강의분야', '강연분야', 'fields'],
  topics: ['강의주제', '주제', '대표수업', '대표수업목록', 'topics'],
  career: ['주요경력', '경력', '약력', '주요약력', 'career'],
  books: ['저서교재', '저서', '교재', '주요저서교재', 'books'],
  types: ['수업유형', 'types'],
  modes: ['수업방식', '수업가능방식', '방식', 'modes'],
  regions: ['출강지역', '출강가능지역', '지역', 'regions'],
  audiences: ['대상', '대상학년', '대상학교급', '학교급', 'audiences'],
  education: ['학력', '최종학력', 'education'],
  experience: ['학교강의경력', '강의경력', 'experience'],
  availability: ['수업가능요일시간', '수업가능시간', '가능요일', '가능시간', 'availability'],
  video: ['영상주소', '영상', '유튜브', '영상링크', '인터뷰수업영상', '인터뷰수업영상참고자료링크', 'video'],
  phone: ['연락처', '휴대폰', '전화', '전화번호', '핸드폰', 'phone'],
  email: ['이메일', '메일', 'email', 'e-mail'],
  jobGroup: ['직업군', '직업분류', '직업군분류', 'jobGroup'],
  fee: ['희망강사비', '강사비', '강사료', 'fee'],
};
const LABEL = {
  name: '이름', category: '분류', title: '소속·직책', headline: '한 줄 소개', fields: '분야', topics: '강의 주제', career: '주요 경력',
  books: '저서·교재', types: '수업 유형', modes: '수업 방식', regions: '출강 지역', audiences: '대상', education: '학력',
  experience: '학교 강의 경력', availability: '수업 가능 요일·시간', video: '영상 주소', phone: '연락처', email: '이메일', fee: '희망 강사비', jobGroup: '직업군',
};
const LIST_KEYS = ['fields', 'regions', 'audiences', 'types'];
const DEMO_LIMIT = 300;

const normHeader = (h) => String(h ?? '').replace(/[\s()·/_\-.]/g, '').toLowerCase();
function headerKey(h) {
  const n = normHeader(h);
  if (!n) return null;
  return Object.keys(HEADERS).find((k) => HEADERS[k].some((a) => normHeader(a) === n)) || null;
}
function normCat(v) {
  const s = String(v ?? '').replace(/\s/g, '').toLowerCase();
  if (!s) return '';
  if (s.includes('ebs') || s.includes('스타강사')) return 'ebs';
  if (s.includes('자기주도')) return 'self';
  if (s.includes('법정') || s.includes('의무교육')) return 'legal';
  if (s.includes('명사')) return 'celeb';
  if (s.includes('직업') || s.includes('전문가') || s.includes('멘토')) return 'job';
  return '';
}
function normModes(v) {
  const s = String(v ?? '');
  const out = [];
  if (/출강|대면|방문|모두|둘\s*다/.test(s)) out.push('offline');
  if (/원격|온라인|화상|비대면|모두|둘\s*다/.test(s)) out.push('online');
  return out;
}
const splitList = (v) => String(v ?? '').split(/[,\n;|]+/).map((x) => x.trim()).filter(Boolean);

function parseSheet(aoa) {
  const headerIdx = aoa.findIndex((row) => row.some((c) => headerKey(c) === 'name'));
  if (headerIdx < 0) throw new Error('첫 줄에서 ‘이름’ 칸을 찾지 못했습니다. 양식의 칸 이름을 확인해 주세요.');
  const header = aoa[headerIdx];
  const keys = header.map(headerKey);
  const unknown = header.filter((h, i) => String(h).trim() && !keys[i]);
  const rows = [];
  for (let i = headerIdx + 1; i < aoa.length; i += 1) {
    const raw = aoa[i];
    if (!raw || raw.every((c) => !String(c ?? '').trim())) continue;
    const r = { _row: i + 1 };
    keys.forEach((k, j) => {
      if (!k) return;
      const val = String(raw[j] ?? '').trim();
      if (!val) return;
      r[k] = r[k] && !LIST_KEYS.includes(k) ? `${r[k]} ${val}` : val;
    });
    r.category = normCat(r.category);
    r.modes = normModes(r.modes);
    LIST_KEYS.forEach((k) => { r[k] = splitList(r[k]); });
    // 지금 사이트처럼 '분야' 칸에 강사 분류(EBS스타강사·명사·자기주도기반…)를 적은 경우 분류로 옮긴다
    const catLike = r.fields.filter((f) => !FIELDS.includes(f) && normCat(f));
    if (catLike.length) {
      if (!r.category) r.category = normCat(catLike[0]);
      r.fields = r.fields.filter((f) => !catLike.includes(f));
    }
    rows.push(r);
  }
  return { rows, found: [...new Set(keys.filter(Boolean))], unknown };
}

async function ensureXlsx() {
  if (!window.XLSX) await loadScript('assets/vendor/xlsx.full.min.js');
  return window.XLSX;
}

async function importView() {
  main.innerHTML = `
    ${title('엑셀 일괄 등록', '기존 강사 자료를 엑셀 파일로 한 번에 올립니다.')}
    <div class="import-steps">
      <div class="panel">
        <h2>1. 양식 확인</h2>
        <p class="muted">첫 줄의 칸 이름만 맞으면 칸 순서는 달라도 됩니다. 없는 칸은 비워 두셔도 됩니다.</p>
        <div class="table-wrap" style="margin-top:14px"><table class="table">
          <thead><tr><th>칸 이름</th><th>적는 법</th></tr></thead>
          <tbody>
            <tr><td class="nowrap"><b>이름</b> (필수)</td><td>강사 이름 또는 활동명</td></tr>
            <tr><td class="nowrap">분류</td><td>EBS · 직업 · 명사 · 자기주도 · 법정의무교육 중 하나 (비어 있으면 아래에서 정한 분류로 들어갑니다)</td></tr>
            <tr><td class="nowrap">소속·직책</td><td>예: 수능 국어 강사, 게임 회사 기획 팀장</td></tr>
            <tr><td class="nowrap">분야 · 수업 유형 · 출강 지역 · 대상</td><td>여러 개는 쉼표(,)로 나눕니다</td></tr>
            <tr><td class="nowrap">강의 주제 · 주요 경력 · 저서·교재 · 영상 주소</td><td>한 칸 안에서 줄을 바꿔 여러 줄로 적을 수 있습니다</td></tr>
            <tr><td class="nowrap">수업 방식</td><td>출강, 원격 (둘 다면 둘 다 적기)</td></tr>
            <tr><td class="nowrap">학력 · 학교 강의 경력 · 수업 가능 요일·시간</td><td>그대로 적습니다 (예: 5~10년, 평일 오후)</td></tr>
            <tr><td class="nowrap">연락처 · 이메일 · 희망 강사비</td><td>공개되지 않고 관리자만 봅니다</td></tr>
          </tbody></table></div>
        <p class="note" style="margin-top:14px">사진 칸은 받지 않습니다. 다른 사이트에서 가져온 사진을 쓰지 않기 위해서이며, 사진은 강사가 직접 올리거나 관리자가 허락받은 사진을 한 명씩 넣습니다.</p>
        <div class="form-actions" style="justify-content:flex-start"><button type="button" class="btn btn-outline" id="dl-template">양식 내려받기 (.xlsx)</button></div>
      </div>
      <div class="panel">
        <h2>2. 파일 올리기</h2>
        <div class="drop" id="drop">
          <label class="btn btn-primary" for="xls">파일 고르기</label>
          <input id="xls" class="sr-only" type="file" accept=".xlsx,.xls,.csv">
          <p>엑셀(.xlsx, .xls) 또는 CSV 파일을 고르거나 여기로 끌어다 놓으세요.</p>
        </div>
        ${isDemo ? `<p class="hint" style="margin-top:10px">미리보기에서는 브라우저 저장 공간 때문에 한 번에 ${DEMO_LIMIT}명까지만 올립니다. 운영 사이트에서는 수만 명도 나눠서 올라갑니다.</p>` : ''}
        <div id="import-preview"></div>
      </div>
    </div>`;

  $('#dl-template').addEventListener('click', async () => {
    try {
      const X = await ensureXlsx();
      const ws = X.utils.aoa_to_sheet(TEMPLATE);
      ws['!cols'] = TEMPLATE[0].map((h) => ({ wch: Math.max(12, h.length * 3) }));
      const wb = X.utils.book_new();
      X.utils.book_append_sheet(wb, ws, '강사');
      X.writeFile(wb, 'SSAMZPRO_강사일괄등록_양식.xlsx');
    } catch (err) { toast(err.message, 'error'); }
  });

  const handle = async (file) => {
    if (!file) return;
    const box = $('#import-preview');
    box.innerHTML = '<p class="loading">파일을 읽는 중입니다…</p>';
    try {
      const X = await ensureXlsx();
      const wb = X.read(await file.arrayBuffer(), { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const aoa = X.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
      const parsed = parseSheet(aoa);
      showPreview(box, file.name, parsed);
    } catch (err) {
      box.innerHTML = `<p class="form-error">${esc(err.message || '파일을 읽지 못했습니다.')}</p>`;
    }
  };
  $('#xls').addEventListener('change', (e) => { handle(e.target.files?.[0]); e.target.value = ''; });
  const drop = $('#drop');
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => handle(e.dataTransfer?.files?.[0]));
}

function showPreview(box, fileName, { rows, found, unknown }) {
  const valid = rows.filter((r) => r.name);
  const noCat = valid.filter((r) => !r.category).length;
  const limit = isDemo ? Math.min(valid.length, DEMO_LIMIT) : valid.length;
  box.innerHTML = `
    <div style="margin-top:20px">
      <p><b>${esc(fileName)}</b> · ${rows.length}행 읽음 · 이름 있는 행 ${valid.length}개${noCat ? ` · 분류를 못 읽은 행 ${noCat}개` : ''}</p>
      <p class="hint" style="margin-top:4px">읽은 칸: ${found.map((k) => esc(LABEL[k])).join(', ')}${unknown.length ? ` · 쓰지 않는 칸: ${unknown.map(esc).join(', ')}` : ''}</p>
      <div class="form-grid" style="margin-top:18px">
        <div class="field"><label for="imp-cat">분류가 비어 있는 행은</label><select class="input" id="imp-cat">${options(CATEGORIES, 'job')}</select></div>
        <div class="field"><span class="label">공개 여부</span>
          <div class="check-group"><label class="check"><input type="radio" name="imp-vis" value="no" checked> 비공개로 올리기 (권장)</label><label class="check"><input type="radio" name="imp-vis" value="yes"> 바로 공개</label></div>
          <p class="hint">본인 동의를 받지 않은 자료는 비공개로 올려 관리자 섭외용으로만 쓰고, 확인한 강사만 공개해 주세요.</p></div>
      </div>
      <div class="table-wrap" style="margin-top:16px"><table class="table">
        <thead><tr><th>행</th><th>이름</th><th>분류</th><th>소속·직책</th><th>분야</th><th>연락처</th></tr></thead>
        <tbody>${rows.slice(0, 20).map((r) => `<tr>
          <td class="muted">${r._row}</td><td>${r.name ? esc(r.name) : '<span class="status status-rejected">이름 없음</span>'}</td>
          <td class="nowrap">${r.category ? esc(catLabel(r.category)) : '<span class="muted">비어 있음</span>'}</td>
          <td>${esc(r.title || '')}</td><td>${esc((r.fields || []).join(', '))}</td><td class="nowrap">${r.phone || r.email ? '있음' : '<span class="muted">-</span>'}</td>
        </tr>`).join('')}</tbody></table></div>
      ${rows.length > 20 ? '<p class="hint" style="margin-top:6px">처음 20행만 보여 드립니다.</p>' : ''}
      <div class="form-actions">
        <button type="button" class="btn btn-outline" id="imp-cancel">다시 고르기</button>
        <button type="button" class="btn btn-primary" id="imp-go"${limit ? '' : ' disabled'}>${limit}명 등록하기</button>
      </div>
    </div>`;
  $('#imp-cancel').addEventListener('click', () => { box.innerHTML = ''; });
  $('#imp-go').addEventListener('click', async () => {
    const btn = $('#imp-go');
    btn.disabled = true;
    try {
      const res = await instructors.bulkImport(valid.slice(0, limit).concat(rows.filter((r) => !r.name)), {
        defaultCategory: $('#imp-cat').value,
        visible: $('input[name="imp-vis"]:checked').value === 'yes',
      });
      box.innerHTML = `<div style="margin-top:20px">
        <h3 style="font-size:17px; font-weight:700">등록을 마쳤습니다</h3>
        <p style="margin-top:6px"><b>${res.inserted}명</b> 등록 · ${res.skipped}행 건너뜀</p>
        ${res.errors.length ? `<div class="result-list">${res.errors.map((e) => `<div>${esc(e)}</div>`).join('')}</div>` : ''}
        <div class="form-actions" style="justify-content:flex-start"><a class="btn btn-primary" href="#instructors">강사 관리에서 보기</a></div>
      </div>`;
      Object.assign(filters.instructors, { cat: '', status: '', visible: '', q: '', page: 1 });
      refreshNav();
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
    }
  });
}

// ── 원격화상강의 ────────────────────────────────────
async function lecturesView(arg) {
  const f = filters.lectures;
  main.innerHTML = `
    ${title('원격화상강의', '강의를 등록하고 줌 링크·녹화 링크를 넣으면 참여 기관과 강사 화면에 보이고, 안내 메일을 보낼 수 있습니다.', '<button type="button" class="btn btn-primary btn-sm" id="lec-new">화상강의 등록</button>')}
    <div class="tabs" role="tablist">
      <button type="button" role="tab" data-ltab="upcoming" aria-selected="${f.tab === 'upcoming'}">예정</button>
      <button type="button" role="tab" data-ltab="past" aria-selected="${f.tab === 'past'}">지난 강의</button>
    </div>
    <div id="lec-list"></div>`;
  const draw = async () => {
    $$('[data-ltab]', main).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.ltab === f.tab)));
    const all = await lectures.adminList();
    const today = todayStr();
    const list = f.tab === 'upcoming'
      ? all.filter((l) => l.date >= today).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
      : all.filter((l) => l.date < today);
    $('#lec-list').innerHTML = list.length ? `<div class="table-wrap"><table class="table">
      <thead><tr><th>일시</th><th>강의</th><th>강사</th><th>고객사</th><th>줌 링크</th><th>녹화</th></tr></thead>
      <tbody>${list.map((l) => `<tr class="clickable" data-lec="${esc(l.id)}" tabindex="0">
        <td class="nowrap">${esc(fmtDate(l.date))} ${esc(l.time)}<br><span class="muted">${esc(l.minutes)}분</span></td>
        <td><b>${esc(l.title)}</b></td>
        <td class="nowrap">${esc(l.instructorName || '-')}</td>
        <td>${esc(l.clientOrg || '-')}</td>
        <td>${l.zoomUrl ? '<span class="status status-ready">등록됨</span>' : '<span class="status status-wait">아직</span>'}</td>
        <td class="nowrap">${l.recordingUrl ? `<span class="status status-ready">있음${l.recordingPublic ? ' · 공개' : ''}</span>` : '<span class="muted">-</span>'}</td>
      </tr>`).join('')}</tbody></table></div>` : emptyHTML(f.tab === 'upcoming' ? '예정된 화상강의가 없습니다' : '지난 화상강의가 없습니다', '', '<button type="button" class="btn btn-primary" data-lec-new>화상강의 등록</button>');
  };
  $$('[data-ltab]', main).forEach((b) => b.addEventListener('click', () => { f.tab = b.dataset.ltab; draw(); }));
  $('#lec-new').addEventListener('click', () => openLecture(null));
  await draw();
  if (arg) openLecture(arg === 'new' ? null : arg);
}

async function openLecture(id) {
  const all = await lectures.adminList();
  const l = id ? all.find((x) => x.id === id) : null;
  if (id && !l) { toast('화상강의를 찾을 수 없습니다.', 'error'); return; }
  const clients = await members.adminList({ role: 'client' });
  const dlg = openModal({
    title: l ? '화상강의 고치기' : '화상강의 등록',
    wide: true,
    body: `<form id="lec-form" class="form-grid" novalidate>
      <div class="field span-2"><label for="lf-title">강의 제목<span class="req">*</span></label><input class="input" id="lf-title" name="title" value="${esc(l?.title)}"></div>
      <div class="field"><label for="lf-inst">강사</label>
        <input class="input" id="lf-inst" list="lf-inst-list" placeholder="이름을 넣고 목록에서 고르세요" value="${esc(l?.instructorName)}" autocomplete="off">
        <datalist id="lf-inst-list"></datalist><input type="hidden" name="instructorId" value="${esc(l?.instructorId || '')}">
        <p class="hint" id="lf-inst-hint">${l?.instructorId ? '강사 페이지와 연결되어 있습니다.' : ''}</p></div>
      <div class="field"><label for="lf-client">고객사</label>
        <select class="input" id="lf-client" name="clientUserId"><option value="">회원 목록에서 고르기</option>${clients.map((c) => `<option value="${esc(c.id)}"${c.id === l?.clientUserId ? ' selected' : ''}>${esc(c.org || c.name)} · ${esc(c.name)}</option>`).join('')}</select>
        <input class="input" name="clientOrg" placeholder="회원이 아닌 기관이면 기관명 입력" value="${l && !l.clientUserId ? esc(l.clientOrg) : ''}" style="margin-top:6px"></div>
      <div class="field"><label for="lf-date">날짜<span class="req">*</span></label><input class="input" type="date" id="lf-date" name="date" value="${esc(l?.date)}"></div>
      <div class="field"><label for="lf-time">시작 시간<span class="req">*</span></label>
        <div class="inline"><input class="input" type="time" id="lf-time" name="time" value="${esc(l?.time || '10:00')}"><input class="input" type="number" name="minutes" min="10" step="5" value="${esc(l?.minutes || 50)}" aria-label="강의 시간(분)" style="flex:0 0 96px"><span class="muted">분</span></div></div>
      <div class="field span-2"><label for="lf-zoom">줌 링크</label><input class="input" id="lf-zoom" name="zoomUrl" type="url" inputmode="url" placeholder="https://zoom.us/j/..." value="${esc(l?.zoomUrl)}"><p class="hint">줌에서 회의를 예약한 뒤 초대 링크를 붙여 넣어 주세요. 참여 기관과 담당 강사에게만 보입니다.</p></div>
      <div class="field"><label for="lf-pass">회의 암호</label><input class="input" id="lf-pass" name="passcode" value="${esc(l?.passcode)}"></div>
      <div class="field"><label for="lf-rec">녹화 링크</label><input class="input" id="lf-rec" name="recordingUrl" type="url" inputmode="url" placeholder="강의 뒤 녹화 공유 링크" value="${esc(l?.recordingUrl)}"></div>
      <div class="field span-2"><label class="check"><input type="checkbox" name="recordingPublic"${l?.recordingPublic ? ' checked' : ''}> 녹화본을 누구나 볼 수 있게 공개 (끄면 참여 기관·강사만 봅니다)</label></div>
      <div class="field span-2"><label for="lf-emails">안내 메일 받을 주소</label>
        <div class="inline"><input class="input" id="lf-emails" name="notifyEmails" placeholder="쉼표로 여러 개" value="${esc((l?.notifyEmails || []).join(', '))}"><button type="button" class="btn btn-outline btn-sm" id="lf-fill">고객사·강사 메일 채우기</button></div></div>
      <div class="field span-2"><label class="check"><input type="checkbox" name="notify"${l ? '' : ' checked'}> 저장하면서 안내 메일 보내기</label></div>
    </form>`,
    foot: `${l ? '<button type="button" class="btn btn-danger left" data-del>삭제</button>' : ''}<button type="button" class="btn btn-outline" data-close>닫기</button><button type="button" class="btn btn-primary" data-save>저장</button>`,
    onClose: () => { if (window.location.hash.startsWith('#lectures/')) window.history.replaceState(null, '', '#lectures'); },
  });
  const form = $('#lec-form', dlg);
  const instInput = $('#lf-inst', dlg);
  const instHidden = $('input[name="instructorId"]', dlg);
  const hint = $('#lf-inst-hint', dlg);
  let opts = l?.instructorId ? [{ id: l.instructorId, label: l.instructorName }] : [];
  const search = debounce(async (v) => {
    const res = await instructors.adminList({ q: v, size: 20, sort: 'name' });
    opts = res.items.map((t) => ({ id: t.id, label: `${t.name} · ${t.title}` }));
    $('#lf-inst-list', dlg).innerHTML = opts.map((o) => `<option value="${esc(o.label)}"></option>`).join('');
  }, 200);
  instInput.addEventListener('input', () => {
    const v = instInput.value.trim();
    const hit = opts.find((o) => o.label === v);
    instHidden.value = hit ? hit.id : '';
    hint.textContent = hit ? '강사 페이지와 연결되어 있습니다.' : (v ? '목록에서 고르면 강사 페이지와 연결됩니다. 목록에 없으면 이름만 저장됩니다.' : '');
    if (!hit && v) search(v);
  });
  $('#lf-fill', dlg).addEventListener('click', async () => {
    const list = await lectures.suggestEmails({ clientUserId: form.clientUserId.value, instructorId: instHidden.value });
    const now = form.notifyEmails.value.split(/[,\s;]+/).filter(Boolean);
    form.notifyEmails.value = [...new Set([...now, ...list])].join(', ');
    if (!list.length) toast('고객사나 강사를 먼저 골라 주세요. 연결된 메일이 없을 수도 있습니다.', 'info');
  });
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
  $('[data-save]', dlg).addEventListener('click', async () => {
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    data.recordingPublic = fd.get('recordingPublic') === 'on';
    data.instructorName = instInput.value.split(' · ')[0].trim();
    try {
      const { sent } = await lectures.adminSave(l?.id || null, data, { notify: fd.get('notify') === 'on' });
      toast(`저장했습니다.${sent ? ` 안내 메일 ${sent}곳${isDemo ? '(미리보기라 기록만)' : ''}` : ''}`);
      dlg.close();
      rerender();
    } catch (err) { fieldError(form, err.message); }
  });
  $('[data-del]', dlg)?.addEventListener('click', async () => {
    if (!window.confirm('이 화상강의를 지울까요?')) return;
    await lectures.adminDelete(l.id);
    toast('지웠습니다.');
    dlg.close();
    rerender();
  });
}

// ── 회원 ────────────────────────────────────────────
async function membersView() {
  const f = filters.members;
  main.innerHTML = `
    ${title('회원', '가입한 고객사·강사·관리자 계정입니다. 비밀번호는 관리자도 볼 수 없습니다.')}
    <div class="toolbar">
      <div class="search-box">${ICON.search}<input class="input input-sm" id="mb-q" type="search" placeholder="이름, 이메일, 기관, 연락처" value="${esc(f.q)}" aria-label="회원 검색"></div>
      <select class="input input-sm" id="mb-role" aria-label="회원 구분">${options(ROLES, f.role, '구분 전체')}</select>
    </div>
    <div id="mb-list"></div>`;
  const draw = async () => {
    const list = await members.adminList(f);
    $('#mb-list').innerHTML = list.length ? `<div class="table-wrap"><table class="table">
      <thead><tr><th>가입일</th><th>구분</th><th>이름</th><th>이메일</th><th>연락처</th><th>기관</th></tr></thead>
      <tbody>${list.map((u) => `<tr>
        <td class="nowrap muted">${esc(fmtDay(u.createdAt))}</td><td class="nowrap">${esc(roleLabel(u.role))}</td>
        <td class="nowrap"><b>${esc(u.name)}</b></td><td>${esc(u.email)}</td><td class="nowrap">${esc(u.phone)}</td><td>${esc(u.org || '-')}</td>
      </tr>`).join('')}</tbody></table></div>` : emptyHTML('조건에 맞는 회원이 없습니다');
  };
  $('#mb-q').addEventListener('input', debounce((e) => { f.q = e.target.value; draw(); }));
  $('#mb-role').addEventListener('change', (e) => { f.role = e.target.value; draw(); });
  await draw();
}

// ── 메일 기록 ───────────────────────────────────────
async function mailsView() {
  const list = await mails.adminList();
  main.innerHTML = `
    ${title('메일 기록', isDemo ? '미리보기에서는 메일을 실제로 보내지 않고 여기에 기록만 남깁니다. 운영 때는 실제로 보내고 같은 기록이 남습니다.' : '사이트가 보낸 알림 메일 기록입니다.')}
    ${list.length ? `<div class="table-wrap"><table class="table">
      <thead><tr><th>보낸 때</th><th>종류</th><th>받는 사람</th><th>제목</th></tr></thead>
      <tbody>${list.map((m) => `<tr class="clickable" data-mail="${esc(m.id)}" tabindex="0">
        <td class="nowrap muted">${esc(fmtDateTime(m.at))}</td><td class="nowrap">${esc(m.kind)}</td>
        <td>${esc(m.to.join(', '))}</td><td>${esc(m.subject)}</td>
      </tr>`).join('')}</tbody></table></div>` : emptyHTML('보낸 메일이 없습니다')}`;
}

async function openMail(id) {
  const m = (await mails.adminList()).find((x) => x.id === id);
  if (!m) return;
  const dlg = openModal({
    title: m.subject,
    body: `<dl class="kv" style="padding-top:0"><dt>받는 사람</dt><dd>${esc(m.to.join(', '))}</dd><dt>보낸 때</dt><dd>${esc(fmtDateTime(m.at))}</dd><dt>종류</dt><dd>${esc(m.kind)}</dd></dl><div class="mail-body">${esc(m.body)}</div>`,
    foot: '<button type="button" class="btn btn-outline" data-close>닫기</button>',
  });
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
}

const VIEWS = { home: homeView, requests: requestsView, instructors: instructorsView, import: importView, lectures: lecturesView, members: membersView, mails: mailsView };

async function init() {
  const user = await initPage('admin');
  const root = $('#admin-root');
  if (!user) { window.location.replace(loginUrl()); return; }
  if (user.role !== 'admin') {
    root.innerHTML = `<div class="section">${emptyHTML('관리자만 볼 수 있는 화면입니다', '관리자 계정으로 로그인해 주세요.', '<a class="btn btn-primary" href="index.html">처음 화면으로</a>')}</div>`;
    return;
  }
  root.innerHTML = '<div class="admin-layout"><nav class="admin-nav" id="admin-nav" aria-label="관리자 메뉴"></nav><section id="admin-main" aria-live="polite"></section></div>';
  main = $('#admin-main');
  $('#admin-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    if (window.location.hash === `#${b.dataset.tab}`) rerender(); else window.location.hash = b.dataset.tab;
  });
  main.addEventListener('click', (e) => {
    if (e.target.closest('[data-lec-new]')) { openLecture(null); return; }
    if (e.target.closest('.row-check, a, input, select, textarea, label')) return;
    const req = e.target.closest('[data-req]');
    if (req) { openRequest(req.dataset.req); return; }
    const inst = e.target.closest('[data-inst]');
    if (inst) { openInstructor(inst.dataset.inst); return; }
    const lec = e.target.closest('[data-lec]');
    if (lec) { openLecture(lec.dataset.lec); return; }
    const mail = e.target.closest('[data-mail]');
    if (mail) openMail(mail.dataset.mail);
  });
  main.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('tr.clickable')) e.target.click();
  });
  window.addEventListener('hashchange', route);
  await route();
}

init();
