import { initPage, $, esc, param, ICON, emptyHTML, avatarHTML, catOf, catLabel, modeLabels, modeBadge, linesOf, youtubeId, isPlayable, mediaHTML, openModal, kakaoLinkHTML, toast, loginUrl } from './layout.js';
import { instructors, favorites } from './store.js';
import { SITE } from './constants.js';

// 지금 사이트 강사 상세와 같은 구성: 자주색 머리 카드 · 오른쪽 신청 상자 · 소개영상 · 강사 소개 · 상세 프로필 · 대표 수업 · 영상·자료 칸
const list = (items) => (items.length ? `<ul class="dot-list">${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="empty-line">등록된 정보가 없습니다.</p>');
const dsec = (title, body) => `<div class="dsec"><h3>${esc(title)}</h3>${body}</div>`;

// 첫 번째로 바로 재생되는 영상(유튜브·EBSi mp4)을 소개영상 칸에 둔다
function videoCard(t) {
  const first = linesOf(t.video).find(isPlayable);
  if (!first) return '';
  // EBSi 는 공식 소개영상, 더공감에서 옮긴 영상은 출연·강연 영상이라 '강사 영상'
  const label = t.origin === 'EBSi' ? 'EBSi 공식 강사 소개영상' : t.source === 'copy' ? '강사 영상' : '강사 소개영상';
  return `<section class="dcard"><div class="dcard-head"><h2>${ICON.playc} ${label}</h2><span class="badge badge-pink">공식 미디어</span></div>
    <div class="video-frame">${mediaHTML(first, { title: `${t.name} 소개영상`, poster: t.photo })}</div></section>`;
}

// 나머지 영상: 유튜브는 작은 그림을 눌러 재생, 그 밖의 주소는 링크
function moreVideos(t) {
  const all = linesOf(t.video);
  const first = all.find(isPlayable);
  const urls = all.filter((u) => u !== first);
  if (!urls.length) return '<div class="placeholder">등록된 수업 영상이 준비 중입니다.</div>';
  const yt = urls.filter((u) => youtubeId(u));
  const other = urls.filter((u) => !youtubeId(u));
  return `${yt.length ? `<div class="mini-videos">${yt.map((u, i) => `<button type="button" data-play="${esc(u)}" aria-label="${esc(t.name)} 영상 ${i + 2} 재생" style="background-image:url('https://i.ytimg.com/vi/${youtubeId(u)}/mqdefault.jpg')"><span>${ICON.play}</span></button>`).join('')}</div>` : ''}
    ${other.length ? `<ul class="dot-list">${other.map((u) => `<li><a class="link" href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a></li>`).join('')}</ul>` : ''}`;
}

async function main() {
  const user = await initPage('mentors');
  const root = $('#detail-root');
  const id = param('id');
  const t = id ? await instructors.get(id) : null;

  if (!t) {
    root.innerHTML = `<div class="section">${emptyHTML('강사 정보를 찾을 수 없습니다', '비공개로 바뀌었거나 주소가 잘못되었습니다.', '<a class="btn btn-primary" href="instructors.html">강사 목록 보기</a>')}</div>`;
    return;
  }

  const cat = catOf(t.category) || { badge: '', tone: 'gray' };
  document.title = `${t.name} · ${t.title} — ${SITE.name} 멘토`;
  const desc = [t.title, t.headline].filter(Boolean).join(' - ');
  document.querySelector('meta[name="description"]')?.setAttribute('content', desc);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', `${t.name} · ${t.title} — ${SITE.name}`);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', desc);

  const isPublic = t.status === 'approved' && t.visible;
  const reqHref = `request.html?instructor=${encodeURIComponent(t.id)}`;
  const favIds = user ? await favorites.ids() : [];
  const favOn = favIds.includes(t.id);
  const topics = linesOf(t.topics);
  const career = linesOf(t.career);
  const books = linesOf(t.books);
  const education = linesOf(t.education);
  const lessonWays = (t.lessonTypes || []).length ? t.lessonTypes : t.types || [];
  const ways = [modeBadge(t.modes), lessonWays.join(', ')].filter(Boolean).join(' · ');
  const tags = (t.tags || []).length ? t.tags : [...new Set([...(t.fields || []), t.name])];
  const jobPath = [...new Set([t.jobGroup, t.sub, t.detail].filter(Boolean))].join(' > ');

  root.innerHTML = `
    <a class="back-link" href="instructors.html">${ICON.back} 강사·멘토 목록으로 돌아가기</a>
    <div class="detail">
      <div class="detail-main">
        ${!isPublic ? `<p class="note note-brand">지금은 강사 목록에 공개되지 않은 프로필입니다 (${t.status === 'pending' ? '승인 대기' : t.status === 'rejected' ? '반려' : '비공개'}). 강사 본인과 관리자에게만 보입니다.</p>` : ''}
        <p class="print-only print-head">SSAMZ PRO 강사 카드 · 섭외 문의 ${SITE.phone}</p>
        <section class="dhead">
          ${avatarHTML(t, 'lg')}
          <div>
            <div class="badges"><span class="badge badge-dark">${modeBadge(t.modes)}</span><span class="badge badge-${cat.tone === 'gray' ? 'line' : cat.tone}">${esc(cat.badge)}</span>${t.origin === 'EBSi' ? '<span class="badge badge-blue">EBSi 공식 강사</span>' : ''}</div>
            <h1>${esc(t.name)}</h1>
            <p class="title">${esc(t.title)}</p>
            ${t.headline ? `<p class="headline">${esc(t.headline)}</p>` : ''}
            <p class="meta"><span>${ICON.pin} 출강 지역 ${esc((t.regions || []).join(', ') || '협의')}</span>${t.experience ? `<span>학교경력 ${esc(t.experience)}</span>` : ''}</p>
          </div>
        </section>
        ${videoCard(t)}
        <section class="dcard">
          <div class="dcard-head"><h2>강사 소개</h2><button type="button" class="btn btn-outline btn-sm no-print" id="print-card">강사카드 출력 / PDF 저장</button></div>
          ${dsec('학력', list(education))}
          ${dsec('주요 경력', list(career))}
          ${dsec('강의 주제', topics.length || !(t.keywords || []).length ? list(topics)
            : `${t.headline ? `<p class="topic-lead">${esc(t.headline)}</p>` : ''}<div class="tags-muted">${t.keywords.map((x) => `<span>#${esc(x)}</span>`).join('')}</div>`)}
          ${dsec('저서·교재', list(books))}
        </section>
        <section class="dcard">
          <div class="dcard-head" style="border-bottom:0; padding-bottom:0"><h2>강사 상세 프로필</h2></div>
          <dl class="ptable">
            <dt>이름 / 활동명</dt><dd>${esc(t.name)}${t.headline ? ` / ${esc(t.headline)}` : ''}</dd>
            <dt>소속 / 직책</dt><dd>${esc(t.position || t.title)}</dd>
            ${t.detail ? `<dt>전문 분야</dt><dd>${esc(t.detail)}</dd>` : ''}
            <dt>직업 분류</dt><dd>${esc(jobPath || '-')}</dd>
            <dt>강사 유형</dt><dd>${esc(t.mentorType || catLabel(t.category))}</dd>
            <dt>학교강의 경력</dt><dd>${t.experience ? `학교 출강 및 강의 경력 ${esc(t.experience)}` : '-'}</dd>
            <dt>멘토링 가능 분야</dt><dd>${(t.fields || []).length ? `<div class="chips-outline">${t.fields.map((f) => `<span>${esc(f)}</span>`).join('')}</div>` : '-'}</dd>
            <dt>수업 가능 방식</dt><dd>${esc(ways || '-')}</dd>
            <dt>출강 가능 지역</dt><dd>${esc((t.regions || []).join(', ') || '-')}</dd>
            <dt>대상 학년</dt><dd>${esc((t.audiences || []).join(', ') || '-')}</dd>
            ${t.availability ? `<dt>수업 가능 시간</dt><dd>${esc(t.availability)}</dd>` : ''}
            <dt>태그</dt><dd><div class="tags-muted">${tags.map((x) => `<span>#${esc(x)}</span>`).join('')}</div></dd>
          </dl>
        </section>
        <section class="dcard">
          <h2 style="margin-bottom:14px">대표 수업 및 추천 커리큘럼</h2>
          ${topics.length ? topics.slice(0, 3).map((x) => `<div class="curri"><div><b>${esc(x)}</b><small>${esc((t.fields || [])[0] || catLabel(t.category))} · ${esc(modeLabels(t.modes).join('·') || '출강')} · 상시 협의 조율 가능</small></div>${ICON.calendar}</div>`).join('') : '<div class="placeholder">대표 수업이 준비 중입니다.</div>'}
        </section>
        <div class="small-cards">
          <section class="dcard"><h2>${ICON.playc} 강사 인터뷰</h2>${linesOf(t.video).length ? '<div class="placeholder">위쪽 영상에서 볼 수 있습니다.</div>' : '<div class="placeholder">등록된 인터뷰 영상이 준비 중입니다.</div>'}</section>
          <section class="dcard"><h2>${ICON.playc} 수업 녹화자료</h2>${moreVideos(t)}</section>
          <section class="dcard"><h2>${ICON.file} 강의 교안 및 참고자료</h2><div class="placeholder">학교 배포용 자료는 섭외가 확정되면 안내해 드립니다.</div></section>
          <section class="dcard"><h2>${ICON.chatline} 수업 문의</h2><div class="placeholder">궁금한 점은 '수업 문의하기'로 남겨 주세요.</div></section>
        </div>
        ${user?.role === 'admin' ? `<div class="admin-strip"><span>관리자에게만 보이는 줄입니다.${t.source === 'copy' ? ` 지금 사이트에서 옮긴 자료 (원래 출처: ${esc(t.origin || '-')})` : ''}</span><span class="inline">${t.profileUrl ? `<a class="link" href="${esc(t.profileUrl)}" target="_blank" rel="noopener noreferrer">원문 보기</a>` : ''}<a class="link" href="admin.html#instructors/${encodeURIComponent(t.id)}">이 강사 정보 고치기 ${ICON.arrow}</a></span></div>` : ''}
        ${user && t.userId === user.id ? `<div class="admin-strip"><span>내 강사 프로필입니다.</span><a class="link" href="apply.html">프로필 고치기 ${ICON.arrow}</a></div>` : ''}
      </div>
      <aside class="detail-aside">
        <div class="aside-card">
          <a class="btn btn-primary btn-block btn-lg" href="${reqHref}">${ICON.send} 수업 신청하기</a>
          <a class="btn btn-outline btn-block btn-lg" href="${reqHref}&ask=1">${ICON.chatline} 수업 문의하기</a>
          <div class="fav-line"><button type="button" id="fav-btn" aria-pressed="${favOn}">${ICON.heart} ${favOn ? '관심 강사로 등록됨' : '관심 강사 등록'}</button></div>
          <div class="event-box">
            <h3>${ICON.award} 입시설명회 · 박람회 등 대규모 행사 가능</h3>
            <p>본 강사 외에도 원하시는 조건의 강사 섭외 및 대규모 행사 기획이 가능합니다. 1일 이내 결과를 통보해 드립니다.</p>
            <a class="btn btn-pink btn-block" href="request.html?type=find">1일 섭외 &amp; 행사 요청하기</a>
            <p class="phone-line">${ICON.phone} 전화 문의: ${SITE.phone}</p>
            ${kakaoLinkHTML()}
          </div>
        </div>
      </aside>
    </div>
    <div class="mobile-cta">
      <a class="btn btn-outline" href="tel:${SITE.phone.replace(/[^0-9]/g, '')}">전화 문의</a>
      <a class="btn btn-primary" href="${reqHref}">수업 신청하기</a>
    </div>`;
  document.body.classList.add('has-mobile-cta');
  $('#print-card').addEventListener('click', () => window.print());
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-play]');
    if (!b) return;
    openModal({ title: `${t.name} 영상`, wide: true, body: `<div class="video-frame">${mediaHTML(b.dataset.play, { title: `${t.name} 영상`, autoplay: true })}</div>` });
  });
  $('#fav-btn').addEventListener('click', async (e) => {
    if (!user) { window.location.href = loginUrl(); return; }
    const on = await favorites.toggle(t.id);
    e.currentTarget.setAttribute('aria-pressed', String(on));
    e.currentTarget.innerHTML = `${ICON.heart} ${on ? '관심 강사로 등록됨' : '관심 강사 등록'}`;
    toast(on ? '관심 강사로 등록했습니다. 마이페이지에서 볼 수 있습니다.' : '관심 강사에서 뺐습니다.');
  });
}

main();
