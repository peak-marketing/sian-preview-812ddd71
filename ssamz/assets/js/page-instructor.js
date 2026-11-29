import { initPage, $, esc, param, ICON, emptyHTML, avatarHTML, catLabel, modeLabels, linesOf, youtubeId, kakaoLinkHTML } from './layout.js';
import { instructors } from './store.js';
import { SITE } from './constants.js';

const section = (title, body) => `<section class="detail-section"><h2>${esc(title)}</h2>${body}</section>`;
const bullets = (list) => `<ul class="bullets">${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

function videosHTML(t) {
  const urls = linesOf(t.video);
  if (!urls.length) return '';
  const embeds = urls.map((u) => ({ u, id: youtubeId(u) }));
  const shown = embeds.filter((v) => v.id).slice(0, 3); // 유튜브는 3개까지 화면에서 재생, 나머지는 링크
  const players = shown.map((v) => `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}" title="${esc(t.name)} 영상" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`);
  const links = embeds.filter((v) => !shown.includes(v)).map((v) => `<li><a class="link" href="${esc(v.u)}" target="_blank" rel="noopener">${esc(v.u)}</a></li>`);
  return section('인터뷰·수업 영상', `${players.length ? `<div class="stack">${players.join('')}</div>` : ''}${links.length ? `<ul class="bullets" style="margin-top:12px">${links.join('')}</ul>` : ''}
    <ul class="bullets print-only">${urls.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>`);
}

async function main() {
  const user = await initPage('instructors');
  const root = $('#detail-root');
  const id = param('id');
  const t = id ? await instructors.get(id) : null;

  if (!t) {
    root.innerHTML = `<div class="section">${emptyHTML('강사 정보를 찾을 수 없습니다', '비공개로 바뀌었거나 주소가 잘못되었습니다.', '<a class="btn btn-primary" href="instructors.html">강사 목록 보기</a>')}</div>`;
    return;
  }

  document.title = `${t.name} · ${catLabel(t.category)} | ${SITE.name}`;
  const desc = [t.title, t.headline].filter(Boolean).join(' - ');
  document.querySelector('meta[name="description"]')?.setAttribute('content', desc);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', `${t.name} · ${catLabel(t.category)} | ${SITE.name}`);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', desc);

  const facts = [
    ['분야', (t.fields || []).join(' · ')],
    ['수업 유형', (t.types || []).join(' · ')],
    ['수업 방식', modeLabels(t.modes).join(' · ')],
    ['출강 지역', (t.regions || []).join(', ')],
    ['대상', (t.audiences || []).join(' · ')],
    ['학교 강의 경력', t.experience],
    ['수업 가능 시간', t.availability],
    ['학력', t.education],
  ].filter(([, v]) => v);
  const topics = linesOf(t.topics);
  const career = linesOf(t.career);
  const books = linesOf(t.books);
  const isPublic = t.status === 'approved' && t.visible;
  const reqHref = `request.html?instructor=${encodeURIComponent(t.id)}`;
  const hiddenNote = !isPublic
    ? `<p class="note note-brand" style="margin-bottom:20px">지금은 강사 목록에 공개되지 않은 프로필입니다 (${t.status === 'pending' ? '승인 대기' : t.status === 'rejected' ? '반려' : '비공개'}). 강사 본인과 관리자에게만 보입니다.</p>`
    : '';

  root.innerHTML = `
    <div class="detail-top">
      <a class="back-link" href="instructors.html?cat=${esc(t.category)}">${ICON.back} ${esc(catLabel(t.category))} 목록</a>
      <button type="button" class="btn btn-ghost btn-sm print-btn" id="print-card">강사 카드 인쇄 · PDF 저장</button>
    </div>
    <div class="detail">
      <article class="detail-main">
        <p class="print-only print-head">SSAMZ PRO 강사 카드 · 섭외 문의 ${SITE.phone}</p>
        ${hiddenNote}
        <div class="profile-head">
          ${avatarHTML(t, 'lg')}
          <div>
            <p class="cat">${esc(catLabel(t.category))}</p>
            <h1>${esc(t.name)}</h1>
            <p class="title">${esc(t.title)}</p>
            ${t.headline ? `<p class="headline">${esc(t.headline)}</p>` : ''}
          </div>
        </div>
        ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
        ${topics.length ? section('강의 주제 · 대표 수업', bullets(topics)) : ''}
        ${career.length ? section('주요 경력', bullets(career)) : ''}
        ${books.length ? section('저서·교재', bullets(books)) : ''}
        ${videosHTML(t)}
        ${user?.role === 'admin' ? `<div class="admin-strip"><span>관리자에게만 보이는 줄입니다.</span><a class="link" href="admin.html#instructors/${encodeURIComponent(t.id)}">이 강사 정보 고치기 ${ICON.arrow}</a></div>` : ''}
        ${user && t.userId === user.id ? `<div class="admin-strip"><span>내 강사 프로필입니다.</span><a class="link" href="apply.html">프로필 고치기 ${ICON.arrow}</a></div>` : ''}
      </article>
      <aside class="detail-aside">
        <div class="aside-box">
          <h2>이 강사 섭외 요청</h2>
          <p>강연 주제와 희망 일정을 남겨 주시면 담당 매니저가 강사 일정과 강사료를 확인해 연락드립니다.</p>
          <a class="btn btn-primary btn-lg btn-block" href="${reqHref}">섭외 요청하기</a>
        </div>
        <div class="aside-box">
          <h2>다른 강사나 큰 행사도 찾아 드립니다</h2>
          <p>원하는 조건의 강사 추천, 입시설명회·박람회 같은 큰 행사 섭외도 맡겨 주세요.</p>
          <a class="btn btn-outline btn-block" href="request.html?type=find">강사 찾아 달라고 요청하기</a>
          <p class="phone-line">${ICON.phone} 전화 문의 ${SITE.phone}</p>
          ${kakaoLinkHTML('text')}
        </div>
      </aside>
    </div>
    <div class="mobile-cta">
      <a class="btn btn-outline" href="tel:${SITE.phone.replace(/[^0-9]/g, '')}">전화 문의</a>
      <a class="btn btn-primary" href="${reqHref}">섭외 요청하기</a>
    </div>`;
  document.body.classList.add('has-mobile-cta');
  $('#print-card').addEventListener('click', () => window.print());
}

main();
