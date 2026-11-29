// 미리보기용 저장소: 그 사람 브라우저(localStorage)에만 저장한다. 메일은 보내지 않고 '메일 기록'에 남긴다.
// 운영용 store-supabase.js 는 이 파일과 같은 함수 이름·같은 반환 모양으로 만든다.
// 권한 검사(누가 무엇을 볼 수 있는지)도 운영 때 Supabase 보안 규칙(RLS)과 똑같이 맞춘다.
import { buildSeed } from './seed.js';
import { CONFIG } from './config.js';
import { CATEGORIES, PAGE_SIZE, REQUEST_MODES, REGIONS, FIELD_GROUPS } from './constants.js';

// 예시 자료 모양이 바뀌면 번호를 올린다 (예전 자료가 남은 브라우저도 새 예시로 시작)
const DATA_VERSION = 4;
const KEY = `ssamz_demo_v${DATA_VERSION}`;
// 지금 사이트에서 옮긴 강사 자료(읽기 전용 원본, 2,922명). 브라우저 저장 공간에는 고친 강사·지운 강사 번호만 남긴다.
// 자료 파일을 다시 만들면 BASE_VER 를 바꿔 브라우저가 새 파일을 받게 한다.
const BASE_VER = '20261129c';
const BASE_URL = new URL(`../data/instructors.json?v=${BASE_VER}`, import.meta.url).href;
const SKEY = 'ssamz_demo_session_v1';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/i;

let db = null;
let memSession = null;
let warned = false;
let baseList = null;
let basePromise = null;
let merged = false;

const ls = {
  get(k) { try { return window.localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { window.localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { window.localStorage.removeItem(k); } catch { /* 저장소를 못 쓰는 브라우저 */ } },
};

function load() {
  if (db) return db;
  const raw = ls.get(KEY);
  if (raw) {
    try { const d = JSON.parse(raw); if (d && d.v === DATA_VERSION) db = d; } catch { db = null; }
  }
  if (!db) {
    db = buildSeed();
    save();
    for (let v = 1; v < DATA_VERSION; v += 1) ls.del(`ssamz_demo_v${v}`); // 예전 모양의 예시 자료는 지운다
  }
  return db;
}

// 옮긴 강사는 고친 것(_dirty)만, 지운 것은 번호만 저장한다 (2,922명을 통째로 저장하지 않음)
function snapshot() {
  if (!merged) return db;
  const present = new Set(db.instructors.map((t) => t.id));
  return {
    ...db,
    instructors: db.instructors.filter((t) => !t._base || t._dirty),
    baseDeleted: (baseList || []).map((b) => b.id).filter((id) => !present.has(id)),
  };
}

function save() {
  if (!ls.set(KEY, JSON.stringify(snapshot())) && !warned) {
    warned = true;
    console.warn('브라우저 저장 공간에 저장하지 못했습니다. 창을 닫으면 입력한 내용이 사라집니다.');
  }
}

function fetchBase() {
  if (!basePromise) {
    basePromise = fetch(BASE_URL)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j) => { baseList = Array.isArray(j.items) ? j.items : []; return baseList; })
      .catch((e) => { console.warn('강사 자료(instructors.json)를 불러오지 못했습니다.', e); basePromise = null; return null; });
  }
  return basePromise;
}

// 브라우저에 저장된 예시 자료 + 옮긴 강사 자료를 합친다. 고친 강사는 저장된 사본이 이기고, 지운 강사는 빠진다.
// 강사 자료가 필요한 함수만 부른다 (로그인·약관 화면은 강사 자료를 받지 않는다).
async function ready() {
  load();
  if (merged) return db;
  const base = await fetchBase();
  if (merged || !base) return db;
  const saved = new Map(db.instructors.filter((t) => t._base).map((t) => [t.id, t]));
  const gone = new Set(db.baseDeleted || []);
  const all = [];
  base.forEach((b) => { if (!gone.has(b.id)) all.push(saved.get(b.id) || { ...b, _base: true }); });
  db.instructors.forEach((t) => { if (!t._base) all.push(t); });
  db.instructors = all;
  merged = true;
  return db;
}

const now = () => new Date().toISOString();
const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
const str = (v) => String(v ?? '').trim();
const arr = (v) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, '');
const catLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || '';

function nid(prefix) { load(); db.seq += 1; return `${prefix}${db.seq}`; }

function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function need(v, msg) { if (!str(v)) throw new Error(msg); }
function checkUrl(v, label) {
  const s = str(v);
  if (s && !URL_RE.test(s)) throw new Error(`${label}는 https:// 로 시작하는 주소로 넣어 주세요.`);
  return s;
}
function emailList(v) {
  const list = Array.isArray(v) ? v : String(v ?? '').split(/[,\s;]+/);
  return [...new Set(list.map((s) => str(s).toLowerCase()).filter((s) => EMAIL_RE.test(s)))];
}

// ── 로그인 상태 ─────────────────────────────────────
function sessionId() { return ls.get(SKEY) ?? memSession; }
function setSession(id) {
  memSession = id;
  if (id) ls.set(SKEY, id); else ls.del(SKEY);
}
function me() {
  load();
  const id = sessionId();
  return id ? db.users.find((u) => u.id === id) || null : null;
}
function publicUser(u) {
  if (!u) return null;
  const { pw, pwSeed, ...rest } = u;
  return clone(rest);
}
function requireUser(roles) {
  const u = me();
  if (!u) throw new Error('로그인이 필요합니다.');
  if (roles && !roles.includes(u.role)) throw new Error('이 기능을 쓸 권한이 없습니다.');
  return u;
}

async function hashPw(pw) {
  const data = new TextEncoder().encode(`ssamz-demo:${pw}`);
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0;
  for (const b of data) h = (h * 31 + b) >>> 0;
  return `x${h.toString(16)}`;
}
async function checkPw(u, pw) {
  if (u.pw) return u.pw === (await hashPw(pw));
  return u.pwSeed === pw;
}

// ── 메일 (미리보기: 기록만) ──────────────────────────
function siteUrl(path) {
  try { return new URL(path, window.location.href).href; } catch { return path; }
}
function sendMail(to, subject, body, kind) {
  const list = emailList(to);
  if (!list.length) return null;
  const m = { id: nid('m'), kind, to: list, subject, body, at: now() };
  db.mails.unshift(m);
  return m;
}
const adminEmail = () => CONFIG.notifyEmail;
const modeLabel = (id) => REQUEST_MODES.find((m) => m.id === id)?.label || '';

function requestMailBody(r) {
  return [
    '새 섭외 요청이 들어왔습니다.',
    '',
    `기관: ${r.org || '-'}`,
    `담당자: ${r.contactName} / ${r.contactPhone} / ${r.contactEmail || '-'}`,
    r.type === 'find' ? '요청: 강사를 찾아 달라는 요청' : `요청 강사: ${r.instructorName}`,
    r.type === 'find' ? `원하는 강사: ${r.findDetail}` : null,
    `강연 주제: ${r.title}`,
    `대상·인원: ${r.audience || '-'} / ${r.headcount ? `${r.headcount}명` : '-'}`,
    `희망 일정: ${r.dateTbd ? '일정 협의' : r.date} ${r.time || ''}`.trim(),
    `지역·장소: ${r.region || '-'} / ${r.place || '-'}`,
    `진행 방식: ${modeLabel(r.mode) || '-'}`,
    `강사료 예산: ${r.budget || '-'}`,
    r.message ? `\n요청 내용:\n${r.message}` : null,
    '',
    `관리자 화면에서 확인하기: ${siteUrl('admin.html#requests')}`,
  ].filter((l) => l !== null).join('\n');
}

function lectureMailBody(l, links) {
  return [
    '원격화상강의 입장 정보를 안내드립니다.',
    '',
    `강의: ${l.title}`,
    `강사: ${l.instructorName || '-'}`,
    `일시: ${l.date} ${l.time} (${l.minutes}분)`,
    links.zoomUrl ? `줌 링크: ${links.zoomUrl}` : '줌 링크: 준비 중 (정해지면 다시 안내드립니다)',
    links.passcode ? `암호: ${links.passcode}` : null,
    links.recordingUrl ? `녹화 다시보기: ${links.recordingUrl}` : null,
    '',
    `내 화상강의 보기: ${siteUrl('mypage.html#lectures')}`,
  ].filter((l2) => l2 !== null).join('\n');
}

// ── 계정 ────────────────────────────────────────────
export const auth = {
  async current() { return publicUser(me()); },

  async signUp({ role, email, password, name, phone, org, agreeTerms, agreePrivacy }) {
    load();
    if (!['client', 'instructor'].includes(role)) throw new Error('가입 구분을 골라 주세요.');
    const mail = str(email).toLowerCase();
    if (!EMAIL_RE.test(mail)) throw new Error('이메일 주소를 확인해 주세요.');
    if (String(password ?? '').length < 8) throw new Error('비밀번호는 8자 이상으로 정해 주세요.');
    need(name, '이름을 입력해 주세요.');
    need(phone, '연락처를 입력해 주세요.');
    if (role === 'client') need(org, '기관명(학교·회사 이름)을 입력해 주세요.');
    if (!agreeTerms || !agreePrivacy) throw new Error('필수 약관에 동의해 주세요.');
    if (db.users.some((u) => u.email === mail)) throw new Error('이미 가입된 이메일입니다. 로그인하거나 비밀번호 찾기를 이용해 주세요.');
    const u = {
      id: nid('u'), role, email: mail, name: str(name), phone: str(phone), org: role === 'client' ? str(org) : '',
      pw: await hashPw(password), pwSeed: null, createdAt: now(), agreedAt: now(),
    };
    db.users.push(u);
    setSession(u.id);
    save();
    return publicUser(u);
  },

  async signIn(email, password) {
    load();
    const mail = str(email).toLowerCase();
    const u = db.users.find((x) => x.email === mail);
    if (!u || !(await checkPw(u, password))) throw new Error('이메일 또는 비밀번호가 맞지 않습니다.');
    setSession(u.id);
    return publicUser(u);
  },

  async signOut() { setSession(null); },

  // 가입 여부는 알려 주지 않는다 (있으면 메일만 보냄)
  async requestPasswordReset(email) {
    load();
    const mail = str(email).toLowerCase();
    if (!EMAIL_RE.test(mail)) throw new Error('이메일 주소를 확인해 주세요.');
    if (db.users.some((x) => x.email === mail)) {
      sendMail(mail, '[SSAMZ PRO] 비밀번호 재설정 안내',
        `비밀번호를 다시 정하려면 아래 링크를 눌러 주세요.\n\n${siteUrl('reset.html?step=new')}\n\n요청하지 않으셨다면 이 메일은 무시하셔도 됩니다.`, '비밀번호 찾기');
      save();
    }
    return true;
  },

  // 운영에서는 메일 링크로 들어온 사람의 비밀번호를 바꾼다. 미리보기에서는 이메일로 찾아서 바꾼다.
  async completePasswordReset({ email, password }) {
    load();
    if (String(password ?? '').length < 8) throw new Error('비밀번호는 8자 이상으로 정해 주세요.');
    const u = db.users.find((x) => x.email === str(email).toLowerCase());
    if (!u) throw new Error('재설정 링크가 만료되었습니다. 비밀번호 찾기를 다시 해 주세요.');
    u.pw = await hashPw(password);
    u.pwSeed = null;
    save();
    return true;
  },

  async updateMe({ name, phone, org }) {
    const u = requireUser();
    need(name, '이름을 입력해 주세요.');
    need(phone, '연락처를 입력해 주세요.');
    if (u.role === 'client') need(org, '기관명을 입력해 주세요.');
    u.name = str(name);
    u.phone = str(phone);
    if (u.role === 'client') u.org = str(org);
    save();
    return publicUser(u);
  },

  async changePassword(oldPw, newPw) {
    const u = requireUser();
    if (!(await checkPw(u, oldPw))) throw new Error('지금 비밀번호가 맞지 않습니다.');
    if (String(newPw ?? '').length < 8) throw new Error('새 비밀번호는 8자 이상으로 정해 주세요.');
    u.pw = await hashPw(newPw);
    u.pwSeed = null;
    save();
    return true;
  },
};

// ── 강사 ────────────────────────────────────────────
const isPublic = (t) => t.status === 'approved' && t.visible;
// 분야: 강사의 대표 분류 + 지금 사이트 규칙으로 함께 들어가는 분야(옮긴 강사의 cats). 한 강사가 여러 분야에 나온다
const inCat = (t, cat) => t.category === cat || (t.cats || []).includes(cat);
const lineList = (v) => String(v ?? '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const YT_RE = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))[\w-]{11}/;
const playable = (u) => YT_RE.test(u) || /\.mp4(?:[?#]|$)/i.test(u);

// 검색: 지금 사이트와 같은 방식. 띄어 쓴 말이 모두 들어 있어야 하고, '~을·를·에게' 같은 조사는 떼고도 찾아 본다
const PARTICLES = ['싶어요', '주세요', '하고', '에게', '에서', '으로', '을', '를', '이', '가', '은', '는', '의', '에', '도', '로'];
const fold = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}:]+/gu, ' ').trim();
function makeMatcher(q) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return (hay) => words.every((w) => {
    if (hay.includes(w)) return true;
    const p = PARTICLES.find((x) => w.endsWith(x) && w.length - x.length >= 2);
    return !!p && hay.includes(w.slice(0, -p.length));
  });
}
const hayCache = new WeakMap();
function hayOf(t) {
  let h = hayCache.get(t);
  if (h === undefined) {
    h = fold([t.name, t.title, t.position, t.headline, t.jobGroup, t.sub, t.detail, t.origin, ...(t.tags || []), ...(t.fields || []), t.topics]
      .filter(Boolean).join(' '));
    hayCache.set(t, h);
  }
  return h;
}

// 강연 분야: 지금 사이트처럼 분야·태그·강연 주제 글에서 찾는다 (몇 가지는 비슷한 말까지).
// 멘토링 분야: 강사가 고른 분야에서 찾는다 ('심리·정서'처럼 묶인 이름은 두 말이 다 있으면 맞음)
const LECTURE_FIELDS = FIELD_GROUPS[1].items;
const LECTURE_RE = {
  '4차산업': /4차|AI|인공지능|미래|디지털|기술|데이터|로봇|메타버스/i,
  동기부여: /동기|도전|성공|희망|자기계발/,
  이미지메이킹: /이미지|스타일|패션|브랜딩/,
  사회환경: /사회|환경|기후|생태|지속가능/,
  힐링: /힐링|치유|심리|정서|행복/,
  교육: /교육|학습|공부|입시|진로|진학|부모|양육/,
  비즈니스: /비즈니스|사업|창업|경영|마케팅/,
};
function fieldMatch(t, f) {
  const fields = t.fields || [];
  if (fields.includes(f)) return true;
  if (LECTURE_FIELDS.includes(f)) {
    const text = [t.detail, t.headline, t.title, ...fields, ...(t.tags || []), t.topics].filter(Boolean).join(' ');
    return text.includes(f) || !!LECTURE_RE[f]?.test(text);
  }
  const joined = fields.join(' ');
  return f.includes('·') && f.split('·').every((part) => joined.includes(part));
}

// 학년: 지금 사이트 규칙 그대로. 학교급 없이 4~6학년을 고르면 초등 대상 강사만,
// 강사가 학년을 정해 두었으면 그 학년(학교급을 골랐으면 그 학교급의 학년)이 있어야 맞음
const LEVEL_HEAD = { 초등: '초', 중등: '중', 고등: '고' };
function gradeMatch(t, grade, audience) {
  const g = String(grade)[0];
  const head = LEVEL_HEAD[audience] || '';
  if (!audience && Number(g) > 3 && !(t.audiences || []).includes('초등')) return false;
  if ((!audience || head) && (t.grades || []).length) {
    return t.grades.some((x) => x.endsWith(g) && (!head || x.startsWith(head)));
  }
  return true;
}

const KO = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });
const rankOf = (t) => (Number.isFinite(t.rank) ? t.rank : -1); // 새로 등록한 강사(-1)가 옮긴 강사보다 앞
function sortList(list, sort, q = '') {
  const byName = (a, b) => a.name.localeCompare(b.name, 'ko');
  const recent = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || rankOf(a) - rankOf(b);
  if (sort === 'name') return list.sort((a, b) => byName(a, b) || recent(a, b));
  if (sort === 'recent') return list.sort(recent);
  // 인기순: 지금 사이트 인기순과 같은 순서 (옮긴 강사의 pop 값, 화면에 숫자로는 안 나온다)
  if (sort === 'popular') return list.sort((a, b) => (b.pop || 0) - (a.pop || 0) || recent(a, b));
  // 강연 주제순: 강연 주제(검색어와 맞는 주제 먼저)의 가나다순, 주제가 없는 강사는 뒤로 (지금 사이트와 같음)
  if (sort === 'lecture') {
    const m = str(q) ? makeMatcher(q) : null;
    const first = new Map(list.map((t) => {
      const lines = lineList(t.topics);
      return [t, (m && lines.find((x) => m(fold(x)))) || lines[0] || ''];
    }));
    return list.sort((a, b) => {
      const x = first.get(a);
      const y = first.get(b);
      if (!!x !== !!y) return x ? -1 : 1;
      return KO.compare(x, y) || byName(a, b) || String(a.id).localeCompare(String(b.id));
    });
  }
  // 추천순(첫 화면·위쪽 줄): 관리자 추천 → 지금 사이트 줄 순서(pick) → 목록 순서
  return list.sort((a, b) => (Number(b.featured) - Number(a.featured))
    || ((a.order ?? 9999) - (b.order ?? 9999))
    || ((a.pick ?? Infinity) - (b.pick ?? Infinity))
    || recent(a, b));
}

function paginate(list, page, size) {
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(1, Number(page) || 1), pages);
  return { items: clone(list.slice((p - 1) * size, p * size)), total, page: p, pages, size };
}

function validateInstructor(d) {
  need(d.name, '이름을 입력해 주세요.');
  if (!CATEGORIES.some((c) => c.id === d.category)) throw new Error('강사 분류를 골라 주세요.');
  need(d.title, '소속·직책을 입력해 주세요.');
  lineList(d.video).forEach((u) => checkUrl(u, '영상 주소'));
  if (d.photo && String(d.photo).length > 600000) throw new Error('사진 용량이 너무 큽니다. 다른 사진을 골라 주세요.');
}

function pickEditable(d) {
  return {
    category: d.category, name: str(d.name), title: str(d.title), headline: str(d.headline),
    fields: arr(d.fields), topics: str(d.topics), career: str(d.career), books: str(d.books),
    modes: arr(d.modes), regions: arr(d.regions), audiences: arr(d.audiences), types: arr(d.types),
    jobGroup: str(d.jobGroup), education: str(d.education), experience: str(d.experience), availability: str(d.availability),
    photo: d.photo || '', video: lineList(d.video).join('\n'),
  };
}

function instructorMailBody(t, head) {
  return [head, '', `이름: ${t.name}`, `분류: ${catLabel(t.category)}`, `소속·직책: ${t.title}`,
    t.headline ? `한 줄 소개: ${t.headline}` : null, '', `관리자 화면에서 확인하기: ${siteUrl('admin.html#instructors')}`]
    .filter((l) => l !== null).join('\n');
}

export const instructors = {
  // 지역: 그 지역을 고른 강사 + '전국' 강사 (전국 강사를 지역마다 중복해서 세지 않음)
  // cat: 분야(여러 분야 소속 포함) · group: 대표 분류만 (바로가기 'EBS강사·명사·전문 강사') · popular: 추천·인기
  async list({ cat, group, q, field, mode, type, audience, grade, region, job, jobq, featured, popular, sort = 'recommended', page = 1, size = PAGE_SIZE } = {}) {
    await ready();
    let list = db.instructors.filter(isPublic);
    if (cat) list = list.filter((t) => inCat(t, cat));
    if (group) list = list.filter((t) => t.category === group);
    if (featured) list = list.filter((t) => t.featured);
    if (popular) list = list.filter((t) => t.featured || t.popular);
    if (job) list = list.filter((t) => t.jobGroup === job);
    if (str(jobq)) list = list.filter((t) => norm([t.title, t.jobGroup].join(' ')).includes(norm(jobq)));
    if (field) list = list.filter((t) => fieldMatch(t, field));
    if (mode) list = list.filter((t) => (t.modes || []).includes(mode));
    if (type) list = list.filter((t) => (t.types || []).includes(type));
    if (audience) list = list.filter((t) => (t.audiences || []).includes(audience));
    if (grade) list = list.filter((t) => gradeMatch(t, grade, audience));
    if (region) list = list.filter((t) => (t.regions || []).some((r) => r === region || r === '전국'));
    if (str(q)) { const m = makeMatcher(q); list = list.filter((t) => m(hayOf(t))); }
    return paginate(sortList(list, sort, q), page, size);
  },

  async counts() {
    await ready();
    const c = { all: 0 };
    CATEGORIES.forEach((x) => { c[x.id] = 0; });
    db.instructors.filter(isPublic).forEach((t) => { c.all += 1; CATEGORIES.forEach((x) => { if (inCat(t, x.id)) c[x.id] += 1; }); });
    return c;
  },

  // '대표 강사 영상': 공개 강사 중 바로 재생되는 영상(유튜브·mp4)이 있는 강사를 추천순으로
  async featuredVideos(limit = 8, cat = '') {
    await ready();
    const list = db.instructors.filter((t) => isPublic(t) && (!cat || inCat(t, cat)) && lineList(t.video).some(playable));
    return clone(sortList(list, 'recommended').slice(0, limit));
  },

  // 강사맵: 지역마다 '그 지역 + 전국 출강' 강사 수 (지금 사이트와 같은 숫자).
  // 지금 사이트는 이 숫자를 모두 더한 29,322명을 '합계'로 보여 줬는데, 실제 강사 수는 total(중복 없음)이다
  async regionCounts() {
    await ready();
    const pub = db.instructors.filter(isPublic);
    const nationwide = pub.filter((t) => (t.regions || []).includes('전국')).length;
    const counts = {};
    REGIONS.slice(1).forEach((r) => {
      counts[r] = pub.filter((t) => (t.regions || []).includes(r) && !(t.regions || []).includes('전국')).length + nationwide;
    });
    return { counts, nationwide, total: pub.length };
  },

  // 이름으로 공개 강사 찾기 (강사맵 고정 묶음). 같은 이름이면 목록 앞쪽 강사
  async byNames(names = []) {
    await ready();
    const pub = sortList(db.instructors.filter(isPublic), 'recent');
    return clone(names.map((n) => pub.find((t) => t.name === n)).filter(Boolean));
  },

  // 공개된 강사, 또는 본인·관리자만 볼 수 있다. 연락처는 들어 있지 않다.
  async get(id) {
    await ready();
    const t = db.instructors.find((x) => x.id === id);
    if (!t) return null;
    const u = me();
    if (isPublic(t) || (u && (u.role === 'admin' || t.userId === u.id))) return clone(t);
    return null;
  },

  async mine() {
    await ready();
    const u = requireUser(['instructor']);
    const t = db.instructors.find((x) => x.userId === u.id);
    return t ? { ...clone(t), contact: clone(db.contacts[t.id] || {}) } : null;
  },

  async saveMine(data, contact = {}) {
    await ready();
    const u = requireUser(['instructor']);
    validateInstructor(data);
    if (!data.agree) throw new Error('강사 소개 공개 동의에 체크해 주세요.');
    let t = db.instructors.find((x) => x.userId === u.id);
    const fields = pickEditable(data);
    if (!t) {
      t = {
        id: nid('t'), userId: u.id, ...fields, status: 'pending', visible: true, featured: false, order: null,
        source: 'self', rejectReason: '', createdAt: now(), updatedAt: now(), agreedAt: now(),
      };
      db.instructors.push(t);
      sendMail(adminEmail(), `[SSAMZ PRO] 새 강사 등록 신청: ${t.name} (${catLabel(t.category)})`,
        instructorMailBody(t, '새 강사 등록 신청이 들어왔습니다. 확인 후 승인해 주세요.'), '강사 등록');
    } else {
      Object.assign(t, fields, { updatedAt: now(), _dirty: true });
      hayCache.delete(t);
      if (t.status === 'rejected') { t.status = 'pending'; t.rejectReason = ''; }
      sendMail(adminEmail(), `[SSAMZ PRO] 강사 프로필 수정: ${t.name}`,
        instructorMailBody(t, '강사가 프로필을 고쳤습니다. 필요하면 관리자 화면에서 확인해 주세요.'), '강사 수정');
    }
    db.contacts[t.id] = { ...(db.contacts[t.id] || {}), phone: str(contact.phone), email: str(contact.email) || u.email, fee: str(contact.fee) };
    save();
    return clone(t);
  },

  async adminList({ cat, status, visible, q, sort = 'recent', page = 1, size = 50 } = {}) {
    await ready();
    requireUser(['admin']);
    let list = db.instructors.slice();
    if (cat) list = list.filter((t) => inCat(t, cat));
    if (status) list = list.filter((t) => t.status === status);
    if (visible === 'yes') list = list.filter((t) => t.visible);
    if (visible === 'no') list = list.filter((t) => !t.visible);
    if (str(q)) { const m = makeMatcher(q); list = list.filter((t) => m(hayOf(t))); }
    return paginate(sortList(list, sort, q), page, size);
  },

  async adminGet(id) {
    await ready();
    requireUser(['admin']);
    const t = db.instructors.find((x) => x.id === id);
    return t ? { ...clone(t), contact: clone(db.contacts[id] || {}) } : null;
  },

  async adminSave(id, data, contact = {}) {
    await ready();
    requireUser(['admin']);
    validateInstructor(data);
    const status = ['pending', 'approved', 'rejected'].includes(data.status) ? data.status : 'approved';
    const order = str(data.order) === '' ? null : Number(data.order);
    const adminFields = {
      status, visible: !!data.visible, featured: !!data.featured,
      order: Number.isFinite(order) ? order : null,
      rejectReason: status === 'rejected' ? str(data.rejectReason) : '',
    };
    let t = id ? db.instructors.find((x) => x.id === id) : null;
    if (!t) {
      t = { id: nid('t'), userId: null, ...pickEditable(data), ...adminFields, source: 'admin', createdAt: now(), updatedAt: now() };
      db.instructors.push(t);
    } else {
      Object.assign(t, pickEditable(data), adminFields, { updatedAt: now(), _dirty: true });
      hayCache.delete(t);
    }
    db.contacts[t.id] = { phone: str(contact.phone), email: str(contact.email), fee: str(contact.fee), memo: str(contact.memo) };
    save();
    return clone(t);
  },

  async adminBulk(ids, patch) {
    await ready();
    requireUser(['admin']);
    const allowed = {};
    ['status', 'visible', 'featured', 'category'].forEach((k) => { if (k in patch) allowed[k] = patch[k]; });
    let n = 0;
    db.instructors.forEach((t) => {
      if (!ids.includes(t.id)) return;
      Object.assign(t, allowed, { updatedAt: now(), _dirty: true });
      if (allowed.status && allowed.status !== 'rejected') t.rejectReason = '';
      n += 1;
    });
    save();
    return n;
  },

  async adminDelete(ids) {
    await ready();
    requireUser(['admin']);
    const set = new Set(ids);
    const before = db.instructors.length;
    db.instructors = db.instructors.filter((t) => !set.has(t.id));
    ids.forEach((id) => { delete db.contacts[id]; });
    save();
    return before - db.instructors.length;
  },

  // 엑셀 일괄 등록. rows 는 화면에서 칸 이름을 맞춰 넘긴다. 같은 이름·직책은 건너뛴다.
  async bulkImport(rows, { defaultCategory = 'job', visible = false } = {}) {
    await ready();
    requireUser(['admin']);
    let inserted = 0;
    let skipped = 0;
    const errors = [];
    const seen = new Set(db.instructors.map((t) => `${norm(t.name)}|${norm(t.title)}`));
    rows.forEach((r) => {
      const name = str(r.name);
      const where = r._row ? `${r._row}행` : '';
      if (!name) { skipped += 1; errors.push(`${where}: 이름이 비어 있어 건너뜀`); return; }
      const key = `${norm(name)}|${norm(r.title)}`;
      if (seen.has(key)) { skipped += 1; errors.push(`${where}: ${name} - 같은 이름·직책이 이미 있어 건너뜀`); return; }
      seen.add(key);
      const id = nid('t');
      const videos = lineList(r.video).filter((u) => URL_RE.test(u));
      db.instructors.push({
        id, userId: null, category: CATEGORIES.some((c) => c.id === r.category) ? r.category : defaultCategory,
        name, title: str(r.title), headline: str(r.headline), fields: arr(r.fields), topics: str(r.topics),
        career: str(r.career), books: str(r.books), modes: arr(r.modes).length ? arr(r.modes) : ['offline'],
        regions: arr(r.regions), audiences: arr(r.audiences), types: arr(r.types), jobGroup: str(r.jobGroup),
        education: str(r.education), experience: str(r.experience), availability: str(r.availability),
        photo: '', video: videos.join('\n'),
        status: 'approved', visible: !!visible, featured: false, order: null, source: 'import', rejectReason: '',
        createdAt: now(), updatedAt: now(),
      });
      db.contacts[id] = { phone: str(r.phone), email: str(r.email), fee: str(r.fee), memo: '엑셀 일괄 등록' };
      inserted += 1;
    });
    save();
    return { inserted, skipped, errors };
  },
};

// ── 섭외 요청 ───────────────────────────────────────
export const requests = {
  // 이용 문의 (이용안내 > 이용 문의): 로그인한 회원 누구나. 관리자 섭외 요청 목록에 '이용 문의'로 들어간다
  async contact({ title, message, contactPhone }) {
    const u = requireUser();
    need(title, '문의 제목을 입력해 주세요.');
    need(message, '문의 내용을 입력해 주세요.');
    const r = {
      id: nid('r'), userId: u.id, type: 'contact', instructorId: null, instructorName: '', findDetail: '',
      title: str(title), audience: '', headcount: '', date: '', dateTbd: true, time: '', region: '', place: '', mode: 'either',
      budget: '', message: str(message), org: u.org || '', contactName: u.name, contactPhone: str(contactPhone) || u.phone, contactEmail: u.email,
      status: 'received', adminMemo: '', createdAt: now(), updatedAt: now(), history: [{ at: now(), status: 'received' }],
    };
    db.requests.unshift(r);
    sendMail(adminEmail(), `[SSAMZ PRO] 이용 문의: ${r.title} (${r.org || r.contactName})`,
      `이용 문의가 들어왔습니다.\n\n보낸 사람: ${r.contactName} / ${r.contactPhone} / ${r.contactEmail}\n제목: ${r.title}\n\n${r.message}\n\n관리자 화면에서 확인하기: ${siteUrl('admin.html#requests')}`, '이용 문의');
    save();
    return clone(r);
  },

  // 섭외문의 신청목록: 누구나 보는 목록이라 개인정보(기관·담당자·연락처)는 빼고 준다
  async publicList({ status, q } = {}) {
    load();
    const u = me();
    let list = db.requests.filter((r) => r.type !== 'contact');
    if (status) list = list.filter((r) => r.status === status);
    if (str(q)) list = list.filter((r) => norm([r.title, r.region, r.instructorName, r.audience].join(' ')).includes(norm(q)));
    list = list.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return list.map((r) => ({
      id: r.id, title: r.title, kind: r.type === 'find' ? (r.audience ? `${r.audience} 대상` : '강사 추천 요청') : `${r.instructorName} 강사`,
      date: r.dateTbd ? '' : r.date, region: r.region, place: r.place, budget: r.budget, createdAt: r.createdAt, status: r.status,
      mine: !!u && (u.role === 'admin' || r.userId === u.id),
    }));
  },

  async create(data) {
    await ready();
    const u = requireUser(['client']);
    const type = data.type === 'find' ? 'find' : 'instructor';
    let inst = null;
    if (type === 'instructor') {
      inst = db.instructors.find((t) => t.id === data.instructorId && isPublic(t));
      if (!inst) throw new Error('요청할 강사를 다시 골라 주세요.');
    } else {
      need(data.findDetail, '원하시는 강사 조건을 적어 주세요.');
    }
    need(data.title, '강연 주제를 입력해 주세요.');
    if (!data.dateTbd && !str(data.date)) throw new Error('희망 날짜를 고르거나 "일정 협의"에 체크해 주세요.');
    need(data.contactName, '담당자 이름을 입력해 주세요.');
    need(data.contactPhone, '담당자 연락처를 입력해 주세요.');
    const r = {
      id: nid('r'), userId: u.id, type, instructorId: inst?.id || null, instructorName: inst?.name || '',
      findDetail: type === 'find' ? str(data.findDetail) : '', title: str(data.title), audience: str(data.audience),
      headcount: str(data.headcount), date: data.dateTbd ? '' : str(data.date), dateTbd: !!data.dateTbd,
      time: str(data.time), region: str(data.region), place: str(data.place),
      mode: REQUEST_MODES.some((m) => m.id === data.mode) ? data.mode : 'either',
      budget: str(data.budget), message: str(data.message), org: str(data.org),
      contactName: str(data.contactName), contactPhone: str(data.contactPhone), contactEmail: str(data.contactEmail) || u.email,
      status: 'received', adminMemo: '', createdAt: now(), updatedAt: now(), history: [{ at: now(), status: 'received' }],
    };
    db.requests.unshift(r);
    sendMail(adminEmail(), `[SSAMZ PRO] 새 섭외 요청: ${r.title} (${r.org || r.contactName})`, requestMailBody(r), '섭외 요청');
    save();
    return clone(r);
  },

  async mine() {
    const u = requireUser(['client']);
    return clone(db.requests.filter((r) => r.userId === u.id));
  },

  async adminList({ status, q } = {}) {
    requireUser(['admin']);
    let list = db.requests.slice();
    if (status) list = list.filter((r) => r.status === status);
    if (str(q)) {
      const terms = str(q).split(/\s+/).map(norm);
      list = list.filter((r) => {
        const hay = norm([r.title, r.org, r.contactName, r.instructorName, r.findDetail].join(' '));
        return terms.every((t) => hay.includes(t));
      });
    }
    list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return clone(list);
  },

  async adminUpdate(id, { status, adminMemo }) {
    requireUser(['admin']);
    const r = db.requests.find((x) => x.id === id);
    if (!r) throw new Error('요청을 찾을 수 없습니다.');
    if (status && status !== r.status) { r.status = status; r.history.push({ at: now(), status }); }
    if (adminMemo !== undefined) r.adminMemo = str(adminMemo);
    r.updatedAt = now();
    save();
    return clone(r);
  },
};

// ── 원격화상강의 ────────────────────────────────────
function lectureAccess(l, u) {
  if (!u) return false;
  if (u.role === 'admin') return true;
  if (u.role === 'client') return l.clientUserId === u.id;
  if (u.role === 'instructor') {
    const t = db.instructors.find((x) => x.id === l.instructorId);
    return !!t && t.userId === u.id;
  }
  return false;
}

// 줌 링크·암호는 참여 기관·담당 강사·관리자에게만. 녹화는 '공개'로 정한 것만 모두에게.
function lectureView(l, u) {
  const links = db.lectureLinks[l.id] || {};
  const access = lectureAccess(l, u);
  const t = l.instructorId ? db.instructors.find((x) => x.id === l.instructorId) : null;
  return {
    ...clone(l), access, hasZoom: !!links.zoomUrl, hasRecording: !!links.recordingUrl,
    instructorPublic: !!t && isPublic(t), // 공개된 강사일 때만 강사 소개로 잇는다
    zoomUrl: access ? links.zoomUrl || '' : '',
    passcode: access ? links.passcode || '' : '',
    recordingUrl: access || l.recordingPublic ? links.recordingUrl || '' : '',
  };
}

const byWhen = (a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);

export const lectures = {
  async list({ tab = 'upcoming' } = {}) {
    await ready();
    const u = me();
    const today = todayStr();
    const list = tab === 'recorded'
      ? db.lectures.filter((l) => (db.lectureLinks[l.id] || {}).recordingUrl).sort((a, b) => byWhen(b, a))
      : db.lectures.filter((l) => l.date >= today).sort(byWhen);
    return list.map((l) => lectureView(l, u));
  },

  async mine() {
    await ready();
    const u = requireUser(['client', 'instructor']);
    return db.lectures.filter((l) => lectureAccess(l, u)).sort((a, b) => byWhen(b, a)).map((l) => lectureView(l, u));
  },

  async adminList() {
    await ready();
    const u = requireUser(['admin']);
    return db.lectures.slice().sort((a, b) => byWhen(b, a))
      .map((l) => ({ ...lectureView(l, u), notifyEmails: clone((db.lectureLinks[l.id] || {}).notifyEmails || []) }));
  },

  // 고객사 담당자·강사 메일을 안내 받을 주소로 먼저 채워 준다
  async suggestEmails({ clientUserId, instructorId }) {
    await ready();
    requireUser(['admin']);
    const list = [];
    const c = db.users.find((x) => x.id === clientUserId);
    if (c) list.push(c.email);
    const t = db.instructors.find((x) => x.id === instructorId);
    if (t) {
      const tu = t.userId ? db.users.find((x) => x.id === t.userId) : null;
      const em = tu?.email || db.contacts[t.id]?.email;
      if (em) list.push(em);
    }
    return emailList(list);
  },

  async adminSave(id, data, { notify = false } = {}) {
    await ready();
    const u = requireUser(['admin']);
    need(data.title, '강의 제목을 입력해 주세요.');
    need(data.date, '날짜를 골라 주세요.');
    need(data.time, '시작 시간을 입력해 주세요.');
    const links = {
      zoomUrl: checkUrl(data.zoomUrl, '줌 링크'),
      passcode: str(data.passcode),
      recordingUrl: checkUrl(data.recordingUrl, '녹화 링크'),
      notifyEmails: emailList(data.notifyEmails),
    };
    const inst = data.instructorId ? db.instructors.find((t) => t.id === data.instructorId) : null;
    const client = data.clientUserId ? db.users.find((x) => x.id === data.clientUserId && x.role === 'client') : null;
    const base = {
      title: str(data.title), instructorId: inst?.id || null, instructorName: inst?.name || str(data.instructorName),
      clientUserId: client?.id || null, clientOrg: client?.org || str(data.clientOrg),
      date: str(data.date), time: str(data.time), minutes: Number(data.minutes) || 50, recordingPublic: !!data.recordingPublic,
    };
    let l = id ? db.lectures.find((x) => x.id === id) : null;
    if (!l) {
      l = { id: nid('l'), ...base, createdAt: now(), updatedAt: now() };
      db.lectures.push(l);
    } else {
      Object.assign(l, base, { updatedAt: now() });
    }
    db.lectureLinks[l.id] = links;
    let sent = 0;
    if (notify && links.notifyEmails.length) {
      sendMail(links.notifyEmails, `[SSAMZ PRO] 원격화상강의 안내: ${l.title} (${l.date} ${l.time})`, lectureMailBody(l, links), '화상강의 안내');
      sent = links.notifyEmails.length;
    }
    save();
    return { lecture: lectureView(l, u), sent };
  },

  async adminDelete(id) {
    requireUser(['admin']);
    db.lectures = db.lectures.filter((l) => l.id !== id);
    delete db.lectureLinks[id];
    save();
    return true;
  },
};

// ── 관심 강사 ───────────────────────────────────────
export const favorites = {
  async ids() {
    load();
    const u = me();
    return u ? clone((db.favorites || {})[u.id] || []) : [];
  },
  async toggle(instructorId) {
    const u = requireUser();
    db.favorites = db.favorites || {};
    const list = db.favorites[u.id] || [];
    const on = !list.includes(instructorId);
    db.favorites[u.id] = on ? [...list, instructorId] : list.filter((x) => x !== instructorId);
    save();
    return on;
  },
  async list() {
    await ready();
    const u = requireUser();
    const ids = (db.favorites || {})[u.id] || [];
    return clone(ids.map((id) => db.instructors.find((t) => t.id === id)).filter((t) => t && isPublic(t)));
  },
};

// ── 강사영상: 강사 소개영상(EBSi mp4·유튜브) + 공개로 정한 화상강의 녹화 ─────
// 지금 사이트 강사영상의 '영상 주소 없는 카드'(가짜 인터뷰·조회수)는 옮기지 않았다. 실제 영상만 모은다.
export const videos = {
  async list({ q, job, kind } = {}) {
    await ready();
    const out = [];
    db.instructors.filter(isPublic).forEach((t) => {
      const urls = lineList(t.video).filter((u) => /^https?:\/\//i.test(u));
      urls.forEach((url, i) => out.push({
        id: `${t.id}-v${i}`, kind: 'intro', url, instructorId: t.id, name: t.name, title: t.title, category: t.category,
        jobGroup: t.jobGroup || '', photo: t.photo || '', origin: t.origin || '',
        label: `${t.name}(${t.title}) ${t.origin === 'EBSi' ? 'EBSi 강사 소개영상' : '강사 영상'}${urls.length > 1 ? ` ${i + 1}` : ''}`,
        date: t.source === 'copy' ? '' : String(t.updatedAt || '').slice(0, 10), rank: rankOf(t),
      }));
    });
    db.lectures.filter((l) => l.recordingPublic && (db.lectureLinks[l.id] || {}).recordingUrl).forEach((l) => {
      const t = db.instructors.find((x) => x.id === l.instructorId);
      out.push({
        id: `${l.id}-rec`, kind: 'replay', url: db.lectureLinks[l.id].recordingUrl, instructorId: t && isPublic(t) ? l.instructorId : null, name: l.instructorName,
        title: t?.title || '', category: t?.category || '', jobGroup: t?.jobGroup || '', photo: t?.photo || '', origin: '',
        label: `${l.title} 수업 다시보기`, date: l.date, rank: -1,
      });
    });
    let list = out;
    if (kind) list = list.filter((v) => v.kind === kind);
    if (job) list = list.filter((v) => v.jobGroup === job);
    if (str(q)) { const m = makeMatcher(q); list = list.filter((v) => m(fold([v.label, v.name, v.title].join(' ')))); }
    return list.sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.rank - b.rank);
  },
};

// ── 회원·메일·요약 (관리자) ──────────────────────────
export const members = {
  async adminList({ role, q } = {}) {
    requireUser(['admin']);
    let list = db.users.slice();
    if (role) list = list.filter((u) => u.role === role);
    if (str(q)) {
      const terms = str(q).split(/\s+/).map(norm);
      list = list.filter((u) => terms.every((t) => norm([u.name, u.email, u.org, u.phone].join(' ')).includes(t)));
    }
    list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return list.map(publicUser);
  },
};

export const mails = {
  async adminList() {
    requireUser(['admin']);
    return clone(db.mails);
  },
};

export const stats = {
  async admin() {
    await ready();
    requireUser(['admin']);
    const today = todayStr();
    return {
      received: db.requests.filter((r) => r.status === 'received').length,
      progress: db.requests.filter((r) => r.status === 'progress').length,
      pending: db.instructors.filter((t) => t.status === 'pending').length,
      upcoming: db.lectures.filter((l) => l.date >= today).length,
      publicCount: db.instructors.filter(isPublic).length,
      totalCount: db.instructors.length,
      clients: db.users.filter((u) => u.role === 'client').length,
    };
  },
};

// ── 미리보기 전용 ───────────────────────────────────
export const demo = {
  accounts: [
    { role: 'client', label: '고객사', email: 'school@demo.ssamz' },
    { role: 'instructor', label: '강사', email: 'teacher@demo.ssamz' },
    { role: 'admin', label: '관리자', email: 'admin@demo.ssamz' },
  ],
  password: 'demo1234',
  async loginAs(role) {
    load();
    const u = db.users.find((x) => x.demo && x.role === role);
    if (!u) throw new Error('예시 계정을 찾을 수 없습니다. "처음 상태로"를 눌러 주세요.');
    setSession(u.id);
    return publicUser(u);
  },
  async reset() {
    ls.del(KEY);
    setSession(null);
    db = null;
    merged = false;
    load();
  },
};
