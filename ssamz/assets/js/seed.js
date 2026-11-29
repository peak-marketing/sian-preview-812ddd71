// 미리보기용 예시 자료 (계정·섭외 문의·화상강의·승인 대기 강사). 사람 이름·경력은 모두 지어낸 예시이며 실제 인물과 관계없다.
// 공개 강사 목록은 지금 사이트에서 옮긴 자료(assets/data/instructors.json)를 쓴다. 여기 강사는 목록에 공개되지 않는다.
// 날짜는 미리보기를 연 날을 기준으로 앞뒤로 잡아서, 언제 열어도 '다가오는 강의'가 보이게 한다.

const DAY = 86400000;

function ymd(offsetDays) {
  const d = new Date(Date.now() + offsetDays * DAY);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function iso(offsetDays, hour = 10) {
  const d = new Date(Date.now() + offsetDays * DAY);
  d.setHours(hour, (Math.abs(offsetDays) * 7) % 60, 0, 0);
  return d.toISOString();
}

const MODE = { both: ['offline', 'online'], off: ['offline'], on: ['online'] };

// [분류, 이름, 소속·직책, 한 줄 소개, 분야, 강의 주제, 경력, 저서, 방식, 지역, 대상, 추천 순서(0=추천 아님)]
// 강사 예시 계정(teacher@demo.ssamz)의 프로필. '승인 대기'라 목록에는 안 나오고 본인·관리자만 본다.
const PEOPLE = [
  ['ebs', '한서윤', '수능 국어 강사', '개념부터 기출까지, 국어 실력을 단단하게', ['수능·내신', '교과심화', '자기주도학습'], '수능 국어 1등급 공부법 특강\n문학·독서 개념 잡기\n고1 국어 첫 학기 준비', '현) 고등학교 국어 교사\nEBS 수능 국어 강의 출연\n수능 국어 교재 공동 집필', '수능 국어 개념 노트 (2024)', 'both', ['전국'], ['고등', '교사', '학부모'], 0],
];

const FIX = { '역사·인문': '인문학', '경제·재테크': '경제', '미래사회·트렌드': '사회환경', '입시·면접': '진학멘토링', '4차산업·AI': 'AI·신기술' };
const REGION_FIX = { '경기·인천': '경기', '충청·대전·세종': '충청', '전라·광주': '전라', '경상·대구·부산·울산': '경남' };
const AUD_FIX = { '대학·일반': '일반' };
const TYPES = { ebs: ['강의형'], job: ['강의형', '체험형'], celeb: ['강의형'], self: ['강의형', '체험형'], legal: ['강의형'] };
const TOUR = ['윤지아', '장현우', '강도현', '황태민']; // 현장 탐방형도 되는 직업인
const JOB = {
  정우진: '정보통신 연구개발직 및 공학기술직', 김나래: '보건·의료직', 이준혁: '경찰·소방·교도직', 박소연: '예술·디자인·방송직',
  최민호: '정보통신 연구개발직 및 공학기술직', 윤지아: '보건·의료직', 장현우: '기계 설치·정비·생산직', 서예린: '예술·디자인·방송직',
  황태민: '제조 연구개발직 및 공학기술직', 조은비: '법률직', 강도현: '음식 서비스직', 안유나: '예술·디자인·방송직',
  고은정: '사회복지·종교직', 홍성민: '인문·사회과학 연구직', 마서진: '자연·생명과학 연구직', 표지민: '인문·사회과학 연구직',
  우성진: '스포츠·레크리에이션직', 길현수: '자연·생명과학 연구직', 석예은: '예술·디자인·방송직', 민하은: '보건·의료직',
  권태호: '예술·디자인·방송직', 조하늘: '자연·생명과학 연구직', 서민경: '사회복지·종교직', 오정택: '경영·행정·사무직',
};
const EXP = ['1년 미만', '1~3년', '3~5년', '5~10년', '10년 이상'];
const EDU = { 한서윤: '국어교육 학사', 문태오: '교육학 석사', 고은정: '심리학 박사', 백승호: '교육학 박사', 황태민: '기계공학 박사', 백지은: '교육학 석사' };

// 승인 대기(강사가 직접 등록) 2명, 엑셀로 올렸지만 아직 비공개 2명
const EXTRA = [
  { row: ['job', '이도경', '진로 교육 강사', '꿈이 없는 학생을 위한 진로 수업', ['진로진학', '진로체험'], '진로 찾기 워크숍\n나의 강점 찾기', '현) 진로 교육 강사\n진로상담 자격 보유', '', 'both', ['경기·인천'], ['중등', '고등'], 0], status: 'pending', visible: true, source: 'self', user: 'u7' },
  { row: ['celeb', '민하은', '미술 치료사', '그림으로 마음을 돌보는 시간', ['심리·정서'], '미술로 하는 마음 돌봄', '현) 미술 치료 센터 치료사', '', 'off', ['서울'], ['초등', '학부모'], 0], status: 'pending', visible: true, source: 'self', user: 'u8' },
  { row: ['job', '권태호', '영상 편집자', '', ['직업탐색'], '', '', '', 'both', ['전국'], ['고등'], 0], status: 'approved', visible: false, source: 'import' },
  { row: ['job', '조하늘', '천문 해설사', '', ['과학·미래기술'], '', '', '', 'off', ['강원'], ['초등', '중등'], 0], status: 'approved', visible: false, source: 'import' },
];

function makeInstructor(id, r, i, extra = {}) {
  const [category, name, title, headline, rawFields, topics, career, books, mode, rawRegions, rawAudiences, featured] = r;
  const fields = rawFields.map((f) => FIX[f] || f);
  const regions = rawRegions.map((x) => REGION_FIX[x] || x);
  const audiences = rawAudiences.map((x) => AUD_FIX[x] || x);
  return {
    id, userId: extra.user || null, category, name, title, headline, fields, topics, career, books,
    modes: MODE[mode], regions, audiences, photo: '', video: '',
    types: TOUR.includes(name) ? ['강의형', '체험형', '탐방형'] : (TYPES[category] || ['강의형']),
    jobGroup: JOB[name] || '교육직', education: EDU[name] || '',
    experience: topics ? EXP[(i * 3 + 2) % EXP.length] : '',
    availability: ['평일 오후, 토요일 오전', '평일 전일', ''][i % 3],
    status: extra.status || 'approved', visible: extra.visible ?? true,
    featured: featured > 0, order: featured > 0 ? featured : null,
    source: extra.source || 'admin', rejectReason: '',
    createdAt: iso(-(60 - i), 9), updatedAt: iso(-(60 - i), 9),
  };
}

export function buildSeed() {
  const instructors = [];
  const contacts = {};
  PEOPLE.forEach((r, i) => {
    const id = `t${101 + i}`;
    instructors.push(makeInstructor(id, r, i, i === 0 ? { user: 'u3', status: 'pending', source: 'self' } : {}));
    contacts[id] = { phone: `010-0000-${String(1001 + i)}`, email: `instructor${101 + i}@example.com`, fee: i % 4 === 0 ? '회당 50만원 안팎 (협의)' : '', memo: '' };
  });
  EXTRA.forEach((x, j) => {
    const id = `t${201 + j}`;
    instructors.push(makeInstructor(id, x.row, 50 + j, x));
    contacts[id] = { phone: `010-0000-${String(2001 + j)}`, email: `instructor${201 + j}@example.com`, memo: x.source === 'import' ? '엑셀 일괄 등록 자료' : '' };
  });

  const users = [
    { id: 'u1', role: 'admin', email: 'admin@demo.ssamz', name: '관리자', phone: '1555-1157', org: 'SSAMZ PRO', demo: true },
    { id: 'u2', role: 'client', email: 'school@demo.ssamz', name: '박선영', phone: '010-1234-5678', org: '한빛고등학교 진로상담부', demo: true },
    { id: 'u3', role: 'instructor', email: 'teacher@demo.ssamz', name: '한서윤', phone: '010-0000-1001', org: '', demo: true },
    { id: 'u4', role: 'client', email: 'nuri@demo.ssamz', name: '정해원', phone: '010-2345-6789', org: '누리중학교 교무부' },
    { id: 'u5', role: 'client', email: 'edu@demo.ssamz', name: '오민지', phone: '010-3456-7890', org: '새봄교육지원청 유아교육팀' },
    { id: 'u7', role: 'instructor', email: 'dokyung@demo.ssamz', name: '이도경', phone: '010-0000-2001', org: '' },
    { id: 'u8', role: 'instructor', email: 'haeun@demo.ssamz', name: '민하은', phone: '010-0000-2002', org: '' },
  ].map((u, i) => ({ ...u, pwSeed: 'demo1234', pw: null, createdAt: iso(-(40 - i), 11), agreedAt: iso(-(40 - i), 11) }));

  const byName = (n) => instructors.find((t) => t.name === n);
  const contact = (u) => ({ org: u.org, contactName: u.name, contactPhone: u.phone, contactEmail: u.email });
  const U = Object.fromEntries(users.map((u) => [u.id, u]));

  const requests = [
    { id: 'r1', userId: 'u2', type: 'instructor', instructorId: byName('한서윤').id, instructorName: '한서윤', findDetail: '', title: '수능 국어 공부법 특강', audience: '고등', headcount: '200', date: ymd(11), dateTbd: false, time: '오후 2시, 90분', region: '서울', place: '본교 강당', mode: 'offline', budget: '협의', message: '1·2학년 대상으로 겨울방학 전에 국어 공부법 특강을 하고 싶습니다. 질의응답 시간도 넣어 주세요.', ...contact(U.u2), status: 'progress', adminMemo: '강사 일정 가능 확인, 강사료 회신 대기', createdAt: iso(-3, 10), updatedAt: iso(-2, 15), history: [{ at: iso(-3, 10), status: 'received' }, { at: iso(-2, 15), status: 'progress' }] },
    { id: 'r2', userId: 'u2', type: 'find', instructorId: null, instructorName: '', findDetail: '고등학생 자녀를 둔 학부모에게 진로·입시 흐름을 쉽게 설명해 줄 강사를 찾습니다.', title: '학부모 대상 자녀 진로 연수', audience: '학부모', headcount: '80', date: '', dateTbd: true, time: '저녁 7시', region: '서울', place: '온라인', mode: 'online', budget: '50만원 이내', message: '', ...contact(U.u2), status: 'received', adminMemo: '', createdAt: iso(-1, 16), updatedAt: iso(-1, 16), history: [{ at: iso(-1, 16), status: 'received' }] },
    { id: 'r3', userId: 'u4', type: 'find', instructorId: null, instructorName: '', findDetail: '게임 회사에서 일하는 현직 기획자를 찾습니다.', title: '게임 기획자 직업 특강', audience: '중등', headcount: '120', date: ymd(-6), dateTbd: false, time: '오전 10시', region: '경기', place: '시청각실', mode: 'offline', budget: '협의', message: '진로 체험 주간 특강입니다.', ...contact(U.u4), status: 'done', adminMemo: '강의 완료', createdAt: iso(-20, 9), updatedAt: iso(-6, 18), history: [{ at: iso(-20, 9), status: 'received' }, { at: iso(-18, 11), status: 'progress' }, { at: iso(-6, 18), status: 'done' }] },
    { id: 'r4', userId: 'u5', type: 'find', instructorId: null, instructorName: '', findDetail: '영유아 부모 대상 애착·대화법 연수가 가능한 명사급 강사', title: '영유아 부모 연수 강사', audience: '학부모', headcount: '150', date: '', dateTbd: true, time: '', region: '충청', place: '교육지원청 대강당', mode: 'either', budget: '협의', message: '', ...contact(U.u5), status: 'received', adminMemo: '', createdAt: iso(0, 9), updatedAt: iso(0, 9), history: [{ at: iso(0, 9), status: 'received' }] },
  ];
  // 섭외문의 목록이 비어 보이지 않게 예시 몇 건 더 (지금 사이트의 예시 제목)
  [['AI와 미래 직업 특강', '서울', 'progress', 'u4', 12], ['학습 동기와 자기주도학습', '경기', 'received', 'u5', 9], ['자녀와 소통하는 부모교육', '부산', 'done', 'u4', 25],
    ['기후환경과 지속가능한 미래', '서울', 'progress', 'u5', 7], ['디지털 시대의 진로 탐색', '경기', 'done', 'u4', 30], ['청소년 인문학 강연', '전국', 'received', 'u5', 2]]
    .forEach(([title, region, status, uid, ago], k) => {
      const hist = [{ at: iso(-ago, 10), status: 'received' }];
      if (status !== 'received') hist.push({ at: iso(-ago + 1, 15), status: 'progress' });
      if (status === 'done') hist.push({ at: iso(-ago + 5, 17), status: 'done' });
      requests.push({ id: `r${11 + k}`, userId: uid, type: 'find', instructorId: null, instructorName: '', findDetail: `${title} 강사를 찾습니다.`, title, audience: '', headcount: '', date: '', dateTbd: true, time: '', region, place: '', mode: 'either', budget: '', message: '', ...contact(U[uid]), status, adminMemo: '', createdAt: iso(-ago, 10), updatedAt: iso(-ago, 10), history: hist });
    });

  // 강사 예시 계정 강의(l1)만 강사 프로필과 잇는다. 나머지는 강사 이름만 적은 예시 (실제 강사와 관계없음)
  const lec = (id, title, who, clientId, day, time, minutes, extra = {}) => {
    const t = byName(who);
    return { id, title, instructorId: t ? t.id : null, instructorName: t ? t.name : `${who} (예시)`, clientUserId: clientId, clientOrg: U[clientId].org, date: ymd(day), time, minutes, recordingPublic: !!extra.recordingPublic, createdAt: iso(day - 7, 10), updatedAt: iso(day - 7, 10) };
  };
  const lectures = [
    lec('l1', '수능 국어 1등급 공부법', '한서윤', 'u2', 4, '15:00', 50),
    lec('l2', 'AI 시대의 직업 변화', '표지민', 'u4', 9, '10:00', 50),
    lec('l3', '사춘기 자녀와 대화하는 법', '고은정', 'u5', 15, '19:00', 60),
    lec('l4', 'UX 디자이너는 무엇을 만들까', '박소연', 'u2', -10, '14:00', 50),
    lec('l5', '용돈으로 시작하는 경제 공부', '홍성민', 'u4', -4, '11:00', 50),
  ];
  const lectureLinks = {
    l1: { zoomUrl: 'https://zoom.us/j/demo-0001', passcode: '2580', recordingUrl: '', notifyEmails: ['school@demo.ssamz', 'teacher@demo.ssamz'] },
    l2: { zoomUrl: '', passcode: '', recordingUrl: '', notifyEmails: ['nuri@demo.ssamz'] },
    l3: { zoomUrl: 'https://zoom.us/j/demo-0003', passcode: '7712', recordingUrl: '', notifyEmails: ['edu@demo.ssamz'] },
    l4: { zoomUrl: 'https://zoom.us/j/demo-0004', passcode: '', recordingUrl: 'https://zoom.us/rec/share/demo-0004', notifyEmails: ['school@demo.ssamz'] },
    l5: { zoomUrl: 'https://zoom.us/j/demo-0005', passcode: '', recordingUrl: 'https://zoom.us/rec/share/demo-0005', notifyEmails: ['nuri@demo.ssamz'] },
  };

  const mails = [
    { id: 'm1', kind: '섭외 요청', to: ['waah02@hanmail.net'], subject: '[SSAMZ PRO] 새 섭외 요청: 학부모 대상 자녀 진로 연수 (한빛고등학교 진로상담부)', body: '새 섭외 요청이 들어왔습니다.\n\n기관: 한빛고등학교 진로상담부\n담당자: 박선영 / 010-1234-5678 / school@demo.ssamz\n요청: 강사를 찾아 달라는 요청\n강연 주제: 학부모 대상 자녀 진로 연수\n\n관리자 화면에서 확인해 주세요.', at: iso(-1, 16) },
    { id: 'm2', kind: '화상강의 안내', to: ['school@demo.ssamz', 'teacher@demo.ssamz'], subject: `[SSAMZ PRO] 원격화상강의 안내: 수능 국어 1등급 공부법 (${ymd(4)} 15:00)`, body: '원격화상강의 입장 정보를 안내드립니다.\n\n강의: 수능 국어 1등급 공부법\n강사: 한서윤\n일시: ' + ymd(4) + ' 15:00 (50분)\n줌 링크: https://zoom.us/j/demo-0001\n암호: 2580', at: iso(-2, 11) },
    { id: 'm3', kind: '강사 등록', to: ['waah02@hanmail.net'], subject: '[SSAMZ PRO] 새 강사 등록 신청: 이도경 (직업 전문가)', body: '새 강사 등록 신청이 들어왔습니다. 관리자 화면에서 확인 후 승인해 주세요.\n\n이름: 이도경\n분류: 직업 전문가\n소속·직책: 진로 교육 강사', at: iso(-5, 13) },
  ];

  return { v: 4, seq: 500, users, instructors, contacts, requests, lectures, lectureLinks, mails, favorites: { u2: ['T0031', '735'] } };
}
