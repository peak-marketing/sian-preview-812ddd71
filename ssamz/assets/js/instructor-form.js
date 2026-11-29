// 강사 프로필 입력 칸. 강사 본인 등록(apply.html)과 관리자 수정(admin.html)이 같이 쓴다.
// 손님 기획 메모(11/27): "강사등록신청 양식에 강사 소개 양식의 내용이 모두 적용되도록" → 입력 칸 = 강사 소개 화면에 나오는 칸
import { CATEGORIES, FIELD_GROUPS, LESSON_TYPES, EXPERIENCES, MODES, REGIONS, AUDIENCES, INSTRUCTOR_STATUS, JOB_GROUPS } from './constants.js';
import { esc, avatarHTML, resizeImage, toast, $ } from './layout.js';

const has = (list, v) => (list || []).includes(v);

function toggles(name, values, picked, type = 'checkbox') {
  return values.map((v) => {
    const value = typeof v === 'string' ? v : v.id;
    const label = typeof v === 'string' ? v : v.label;
    const on = type === 'radio' ? picked === value : has(picked, value);
    return `<label class="toggle"><input type="${type}" name="${name}" value="${esc(value)}"${on ? ' checked' : ''}><span>${esc(label)}</span></label>`;
  }).join('');
}

export function instructorFormHTML(t = {}, { admin = false, contact = {}, email = '' } = {}) {
  const status = t.status || (admin ? 'approved' : 'pending');
  return `
  <div class="form-section">
    <h3>기본 정보</h3>
    <div class="photo-field">
      <span data-photo-preview>${avatarHTML(t, 'lg')}</span>
      <div class="stack" style="gap:8px; align-items:flex-start">
        <label class="btn btn-outline btn-sm" for="f-photo">사진 고르기</label>
        <input id="f-photo" class="sr-only" type="file" accept="image/*">
        <button type="button" class="text-btn" data-photo-remove${t.photo ? '' : ' hidden'}>사진 빼기</button>
        <p class="hint">${admin ? '강사 본인이 직접 주었거나 사용을 허락한 사진만 올려 주세요.' : '얼굴이 잘 보이는 본인 사진을 올려 주세요.'}</p>
      </div>
    </div>
    <div class="form-grid" style="margin-top:22px">
      <div class="field"><label for="f-name">이름(활동명)<span class="req">*</span></label><input class="input" id="f-name" name="name" autocomplete="name" value="${esc(t.name)}"></div>
      <div class="field"><label for="f-edu">학력</label><input class="input" id="f-edu" name="education" placeholder="예: 교육학 석사" value="${esc(t.education)}"></div>
      <div class="field"><label for="f-job">직업군</label><select class="input" id="f-job" name="jobGroup"><option value="">고르기</option>${JOB_GROUPS.map((j) => `<option${j === t.jobGroup ? ' selected' : ''}>${esc(j)}</option>`).join('')}</select></div>
      <div class="field span-2"><span class="label" id="f-cat-label">분야(강사 유형)<span class="req">*</span></span>
        <div class="toggles" role="radiogroup" aria-labelledby="f-cat-label">${toggles('category', CATEGORIES, t.category || '', 'radio')}</div></div>
      <div class="field span-2"><label for="f-title">소속·직책<span class="req">*</span></label><input class="input" id="f-title" name="title" placeholder="예: 고등학교 국어 교사, 게임 회사 기획 팀장" value="${esc(t.title)}"></div>
      <div class="field span-2"><label for="f-headline">한 줄 소개</label><input class="input" id="f-headline" name="headline" maxlength="60" placeholder="예: 개념부터 기출까지, 국어 실력을 단단하게" value="${esc(t.headline)}"></div>
    </div>
  </div>

  <div class="form-section">
    <h3>강의 정보</h3>
    <div class="stack" style="gap:20px">
      <div class="field"><span class="label">분야 <span class="muted">(여러 개 고를 수 있습니다)</span></span>
        ${FIELD_GROUPS.map((g) => `<p class="hint" style="margin-top:6px">${esc(g.label)}</p><div class="toggles">${toggles('fields', g.items, t.fields)}</div>`).join('')}</div>
      <div class="field"><label for="f-topics">강의 주제 · 대표 수업</label><textarea class="input" id="f-topics" name="topics" placeholder="한 줄에 하나씩 적어 주세요.&#10;예: 수능 국어 1등급 공부법 특강">${esc(t.topics)}</textarea></div>
      <div class="field"><span class="label">수업 유형</span><div class="toggles">${toggles('types', LESSON_TYPES, t.types)}</div></div>
      <div class="field"><span class="label">수업 방식</span><div class="check-group">${MODES.map((m) => `<label class="check"><input type="checkbox" name="modes" value="${m.id}"${has(t.modes, m.id) ? ' checked' : ''}> ${esc(m.label)}</label>`).join('')}</div></div>
      <div class="field"><span class="label">대상</span><div class="toggles">${toggles('audiences', AUDIENCES, t.audiences)}</div></div>
      <div class="field"><span class="label">출강 가능 지역</span><div class="toggles">${toggles('regions', REGIONS, t.regions)}</div></div>
      <div class="form-grid">
        <div class="field"><label for="f-exp">학교 강의 경력</label><select class="input" id="f-exp" name="experience"><option value="">고르기</option>${EXPERIENCES.map((x) => `<option${x === t.experience ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div class="field"><label for="f-avail">수업 가능 요일·시간</label><input class="input" id="f-avail" name="availability" placeholder="예: 평일 오후, 토요일 오전" value="${esc(t.availability)}"></div>
      </div>
    </div>
  </div>

  <div class="form-section">
    <h3>경력·영상</h3>
    <div class="stack" style="gap:20px">
      <div class="field"><label for="f-career">주요 경력</label><textarea class="input" id="f-career" name="career" placeholder="한 줄에 하나씩 적어 주세요.&#10;예: 현) 고등학교 국어 교사">${esc(t.career)}</textarea></div>
      <div class="field"><label for="f-books">저서·교재</label><textarea class="input" id="f-books" name="books" style="min-height:84px" placeholder="한 줄에 하나씩 (없으면 비워 두세요)">${esc(t.books)}</textarea></div>
      <div class="field"><label for="f-video">인터뷰·수업 영상 주소</label><textarea class="input" id="f-video" name="video" style="min-height:84px" placeholder="한 줄에 하나씩 (유튜브 주소는 강사 소개 화면에서 바로 재생됩니다)">${esc(t.video)}</textarea></div>
    </div>
  </div>

  <div class="form-section">
    <h3>연락처·강사비 <span class="muted" style="font-weight:500; font-size:14px">공개되지 않습니다</span></h3>
    <div class="form-grid">
      <div class="field"><label for="f-phone">휴대폰</label><input class="input" id="f-phone" name="c_phone" type="tel" autocomplete="tel" value="${esc(contact.phone)}"></div>
      <div class="field"><label for="f-email">이메일</label><input class="input" id="f-email" name="c_email" type="email" autocomplete="email" value="${esc(contact.email || email)}"></div>
      <div class="field span-2"><label for="f-fee">희망 강사비</label><input class="input" id="f-fee" name="c_fee" placeholder="예: 회당 50만원 (협의 가능)" value="${esc(contact.fee)}"></div>
      ${admin ? `<div class="field span-2"><label for="f-memo">관리 메모 <span class="muted">(관리자만 봅니다)</span></label><textarea class="input" id="f-memo" name="c_memo" style="min-height:80px">${esc(contact.memo)}</textarea></div>` : ''}
    </div>
  </div>

  ${admin ? `
  <div class="form-section">
    <h3>공개 설정</h3>
    <div class="form-grid">
      <div class="field"><label for="f-status">승인 상태</label><select class="input" id="f-status" name="status">${INSTRUCTOR_STATUS.map((s) => `<option value="${s.id}"${s.id === status ? ' selected' : ''}>${s.label}</option>`).join('')}</select></div>
      <div class="field"><label for="f-order">추천 순서</label><input class="input" id="f-order" name="order" type="number" min="1" step="1" placeholder="비우면 순서 없음" value="${esc(t.order ?? '')}"><p class="hint">숫자가 작을수록 '추천순'에서 앞에 나옵니다.</p></div>
      <div class="field span-2"><div class="check-group">
        <label class="check"><input type="checkbox" name="visible"${t.visible === false ? '' : ' checked'}> 강사 목록에 공개</label>
        <label class="check"><input type="checkbox" name="featured"${t.featured ? ' checked' : ''}> 추천 강사 (첫 화면·추천순 앞쪽, 영상이 있으면 첫 화면 '대표 강사 영상'에 나옴)</label>
      </div></div>
      <div class="field span-2" data-reject${status === 'rejected' ? '' : ' hidden'}><label for="f-reject">반려 사유 <span class="muted">(강사 본인에게 보입니다)</span></label><input class="input" id="f-reject" name="rejectReason" value="${esc(t.rejectReason)}"></div>
    </div>
  </div>` : `
  <div class="form-section">
    <div class="agree-box">
      <label class="check"><input type="checkbox" name="agree"${t.agreedAt ? ' checked' : ''}> <span>입력한 프로필(이름·사진·소속·경력·강의 주제·영상)을 SSAMZ PRO 강사 소개에 공개하는 데 동의합니다. <b>(필수)</b></span></label>
      <p class="hint" style="margin:6px 0 0 26px">연락처와 희망 강사비는 공개되지 않고 섭외 연락에만 씁니다. 공개를 멈추고 싶으시면 고객센터로 알려 주세요.</p>
    </div>
  </div>`}`;
}

// 사진 고르기·반려 사유 칸 같은 움직임을 붙이고, 입력값을 읽는 함수를 돌려준다
export function bindInstructorForm(form, t = {}) {
  let photo = t.photo || '';
  const preview = $('[data-photo-preview]', form);
  const removeBtn = $('[data-photo-remove]', form);
  const draw = () => {
    preview.innerHTML = avatarHTML({ ...t, name: $('#f-name', form).value || t.name || '', photo }, 'lg');
    removeBtn.hidden = !photo;
  };
  $('#f-photo', form).addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { photo = await resizeImage(file, 480); draw(); } catch (err) { toast(err.message, 'error'); }
    e.target.value = '';
  });
  removeBtn.addEventListener('click', () => { photo = ''; draw(); });
  $('#f-name', form).addEventListener('input', () => { if (!photo) draw(); });
  const statusSel = $('#f-status', form);
  if (statusSel) statusSel.addEventListener('change', () => { $('[data-reject]', form).hidden = statusSel.value !== 'rejected'; });

  return function read() {
    const fd = new FormData(form);
    const data = {
      name: fd.get('name'), category: fd.get('category') || '', title: fd.get('title'), headline: fd.get('headline'),
      education: fd.get('education'), jobGroup: fd.get('jobGroup'), fields: fd.getAll('fields'), topics: fd.get('topics'), types: fd.getAll('types'),
      modes: fd.getAll('modes'), regions: fd.getAll('regions'), audiences: fd.getAll('audiences'),
      experience: fd.get('experience'), availability: fd.get('availability'),
      career: fd.get('career'), books: fd.get('books'), video: fd.get('video'), photo, agree: fd.get('agree') === 'on',
      status: fd.get('status'), visible: fd.get('visible') === 'on', featured: fd.get('featured') === 'on',
      order: fd.get('order') ?? '', rejectReason: fd.get('rejectReason') ?? '',
    };
    const contact = { phone: fd.get('c_phone'), email: fd.get('c_email'), fee: fd.get('c_fee'), memo: fd.get('c_memo') ?? '' };
    return { data, contact };
  };
}
