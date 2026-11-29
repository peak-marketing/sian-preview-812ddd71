// 미리보기용 예시 자료. 사람 이름·경력은 모두 지어낸 예시이며 실제 인물과 관계없다.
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
const PEOPLE = [
  ['ebs', '한서윤', '수능 국어 강사', '개념부터 기출까지, 국어 실력을 단단하게', ['수능·내신', '교과심화', '자기주도학습'], '수능 국어 1등급 공부법 특강\n문학·독서 개념 잡기\n고1 국어 첫 학기 준비', '현) 고등학교 국어 교사\nEBS 수능 국어 강의 출연\n수능 국어 교재 공동 집필', '수능 국어 개념 노트 (2024)', 'both', ['전국'], ['고등', '교사', '학부모'], 1],
  ['ebs', '오민재', '수능 수학 강사', '수학이 어려운 학생도 따라오는 개념 수업', ['수능·내신', '교과심화'], '수학 개념을 잡는 공부 습관\n고3 수학 마무리 전략', '현) 수학 전문 강사 12년\nEBS 수학 강의 출연', '', 'both', ['전국'], ['고등', '학부모'], 2],
  ['ebs', '배지후', '수능 영어 강사', '독해 속도를 올리는 구조 읽기', ['수능·내신', '문해력·수리력'], '영어 독해 구조 읽기\n수능 영어 듣기 대비', '현) 영어 전문 강사\nEBS 영어 강의 출연\n영어 독해 교재 집필', '구조로 읽는 영어 독해 (2023)', 'both', ['전국'], ['고등'], 3],
  ['ebs', '문태오', '입시·면접 강사', '학생부부터 면접까지, 대입 전략을 한 번에', ['입시·면접', '진로진학', '전공탐색'], '학생부종합전형 이해하기\n대입 면접 실전 연습\n학부모 대상 입시 설명회', '현) 입시 전략 연구소 대표\nEBS 입시 프로그램 출연\n고교 진로진학 상담 15년', '', 'both', ['전국'], ['고등', '학부모', '교사'], 4],
  ['ebs', '송하린', '통합사회·지리 강사', '지도 한 장으로 세상을 읽는 사회 수업', ['교과심화', '수능·내신'], '통합사회 핵심 개념 특강\n지리로 보는 세계 이슈', '현) 고등학교 사회 교사\nEBS 사회탐구 강의 출연', '', 'both', ['서울', '경기·인천'], ['중등', '고등'], 0],
  ['ebs', '남도윤', '생명과학 강사', '교과서 밖에서 만나는 생명과학 이야기', ['교과심화', '과학·미래기술'], '생명과학 개념 정리\n생명공학과 진로', '현) 과학 전문 강사\nEBS 과학탐구 강의 출연', '', 'on', ['전국'], ['고등'], 0],
  ['ebs', '유채원', '한국사 강사', '사람 이야기로 기억하는 한국사', ['역사', '교과심화'], '한국사 흐름 잡기 특강\n인물로 보는 근현대사', '현) 한국사 전문 강사\nEBS 한국사 강의 출연\n한국사 교양서 집필', '이야기 한국사 (2022)', 'both', ['전국'], ['중등', '고등', '대학·일반'], 0],
  ['ebs', '임건우', '물리학 강사', '실험으로 이해하는 물리 개념', ['교과심화', '과학·미래기술'], '실험으로 배우는 역학\n물리학과 공학 진로', '현) 고등학교 물리 교사\nEBS 물리 강의 출연', '', 'off', ['경기·인천'], ['고등'], 0],
  ['ebs', '진수아', '화학 강사', '일상 속 화학으로 시작하는 수업', ['교과심화'], '생활 속 화학 이야기\n화학 개념 한 번에 정리', '현) 과학 전문 강사\nEBS 화학 강의 출연', '', 'both', ['서울'], ['고등'], 0],
  ['ebs', '권예준', '국어 문법 강사', '문법이 쉬워지는 다섯 가지 원리', ['수능·내신', '문해력·수리력'], '국어 문법 기초 특강\n중3에서 고1 국어 연결', '현) 국어 전문 강사\nEBS 국어 문법 강의 출연', '', 'on', ['전국'], ['중등', '고등'], 0],
  ['ebs', '신다인', '영어 회화 강사', '말이 트이는 중학 영어 수업', ['교과심화', '자기주도학습'], '영어로 말하기 첫걸음\n중학 영어 공부법', '현) 영어 교육 콘텐츠 강사\nEBS 중학 영어 강의 출연', '', 'both', ['전국'], ['초등', '중등'], 0],
  ['ebs', '차현서', '중등 수학 강사', '중학 수학, 기초부터 차근차근', ['교과심화', '자기주도학습'], '중학 수학 기초 다지기\n수학 공부 계획 세우기', '현) 중등 수학 전문 강사\nEBS 중학 수학 강의 출연', '', 'both', ['서울', '경기·인천'], ['중등', '학부모'], 0],

  ['job', '정우진', '게임 기획자', '좋아하는 게임을 직업으로 만드는 법', ['직업탐색', '진로체험', 'AI·신기술'], '게임 기획자의 하루\n나만의 게임 아이디어 만들기 체험', '현) 게임 회사 기획 팀장\n모바일 게임 3종 기획', '', 'both', ['전국'], ['중등', '고등'], 1],
  ['job', '김나래', '간호사', '생명을 돌보는 직업, 간호사 이야기', ['직업탐색', '진로진학'], '간호사가 하는 일\n보건의료 계열 진로 찾기', '현) 대학병원 간호사 10년\n간호학과 진로 멘토', '', 'both', ['서울', '경기·인천'], ['중등', '고등'], 2],
  ['job', '이준혁', '소방관', '위급한 순간을 지키는 사람들', ['직업탐색', '진로체험'], '소방관의 하루와 안전 교육\n소방공무원이 되는 길', '현) 소방공무원 12년\n학교 안전 교육 강사', '', 'off', ['경기·인천'], ['초등', '중등', '고등'], 3],
  ['job', '박소연', 'UX 디자이너', '사람을 이해하는 디자인', ['직업탐색', '창업가정신'], 'UX 디자이너는 무엇을 만들까\n앱 화면 설계 체험', '현) IT 기업 프로덕트 디자이너\n디자인 진로 멘토링 100회 이상', '', 'on', ['전국'], ['중등', '고등', '대학·일반'], 4],
  ['job', '최민호', '데이터 분석가', '데이터로 문제를 푸는 직업', ['AI·신기술', '전공탐색'], '데이터 분석가의 일\n엑셀로 시작하는 데이터 읽기', '현) 데이터 분석 컨설턴트\n통계학 전공', '', 'on', ['전국'], ['고등', '대학·일반'], 0],
  ['job', '윤지아', '수의사', '동물을 치료하는 사람의 하루', ['직업탐색', '진로진학'], '수의사가 되는 길\n반려동물과 생명 존중', '현) 동물병원 원장\n수의학과 진로 멘토', '', 'off', ['서울'], ['초등', '중등', '고등'], 0],
  ['job', '장현우', '항공 정비사', '비행기를 지키는 기술자', ['직업탐색', '진로체험'], '항공 정비사의 일\n항공 계열 진로 탐색', '현) 항공사 정비 기술자\n항공정비 자격 보유', '', 'off', ['경기·인천'], ['중등', '고등'], 0],
  ['job', '서예린', '웹툰 작가', '이야기를 그림으로 만드는 일', ['직업탐색', '창업가정신'], '웹툰 작가의 작업 과정\n네 컷 만화 그리기 체험', '현) 연재 웹툰 작가\n만화 창작 수업 강사', '', 'both', ['전국'], ['초등', '중등', '고등'], 0],
  ['job', '황태민', '로봇 공학 연구원', '로봇은 어떻게 움직일까', ['AI·신기술', '과학·미래기술', '전공탐색'], '로봇 공학자의 연구\n간단한 로봇 코딩 체험', '현) 로봇 연구소 연구원\n기계공학 박사', '', 'both', ['충청·대전·세종'], ['중등', '고등'], 0],
  ['job', '조은비', '변호사', '법은 우리 생활을 어떻게 지킬까', ['직업탐색', '전공탐색'], '변호사가 하는 일\n청소년이 알아야 할 생활 법률', '현) 법률사무소 변호사\n청소년 법 교육 강사', '', 'both', ['서울'], ['중등', '고등', '학부모'], 0],
  ['job', '강도현', '셰프', '요리로 꿈을 차리는 법', ['직업탐색', '진로체험', '창업가정신'], '셰프의 하루\n조리 계열 진로와 창업', '현) 레스토랑 오너 셰프\n조리고 진로 특강 강사', '', 'off', ['서울', '경기·인천'], ['중등', '고등'], 0],
  ['job', '안유나', '영상 콘텐츠 제작자', '내 이야기를 영상으로 만드는 법', ['직업탐색', 'AI·신기술'], '영상 제작자의 일\n휴대폰으로 짧은 영상 만들기', '현) 영상 콘텐츠 제작자\n구독자 20만 채널 운영', '', 'on', ['전국'], ['중등', '고등'], 0],

  ['celeb', '고은정', '아동·청소년 심리 전문가', '아이 마음을 읽는 대화법', ['자녀교육·부모교육', '심리·정서'], '사춘기 자녀와 대화하는 법\n아이 마음을 읽는 부모 연수', '현) 아동·청소년 상담센터 소장\n심리학 박사\n부모 교육서 집필', '아이 마음 사용설명서 (2021)', 'both', ['전국'], ['학부모', '교사'], 1],
  ['celeb', '백승호', '교육학 박사·학습 코치', '공부 습관은 어떻게 만들어질까', ['자기주도학습', '자녀교육·부모교육'], '공부 습관 만드는 법\n성적보다 중요한 학습 태도', '현) 학습 코칭 연구소 대표\n교육학 박사', '', 'both', ['전국'], ['중등', '고등', '학부모'], 2],
  ['celeb', '노지현', '작가·인문학 강연가', '책 한 권으로 시작하는 생각 연습', ['역사·인문', '문해력·수리력'], '읽고 생각하는 힘 키우기\n인문학으로 나를 알아 가기', '현) 작가·인문학 강연가\n에세이 5권 출간', '생각의 첫 문장 (2023)', 'both', ['전국'], ['고등', '대학·일반', '학부모'], 3],
  ['celeb', '홍성민', '경제 칼럼니스트', '10대를 위한 돈 공부', ['경제·재테크'], '용돈으로 시작하는 경제 공부\n가족이 함께하는 돈 이야기', '현) 경제 칼럼니스트\n금융 교육 강사', '', 'both', ['전국'], ['중등', '고등', '학부모', '기업 임직원'], 4],
  ['celeb', '마서진', '과학 교육가', '질문으로 배우는 과학', ['과학·미래기술'], '과학자처럼 질문하기\n우주와 미래 기술 이야기', '현) 과학 교육 콘텐츠 기획자\n과학 대중 강연 300회 이상', '', 'both', ['전국'], ['초등', '중등', '고등'], 0],
  ['celeb', '염다은', '부모교육 전문가', '영유아 부모가 알아야 할 첫 대화', ['자녀교육·부모교육'], '영유아기 애착과 대화\n맞벌이 부모를 위한 양육', '현) 부모교육 연구소 대표\n교육청 영유아 부모연수 강사', '', 'both', ['전국'], ['학부모', '교사'], 0],
  ['celeb', '하준서', '동기부여 강연가', '포기하고 싶을 때 다시 시작하는 힘', ['동기부여'], '다시 시작하는 힘\n목표를 세우는 법', '현) 동기부여 강연가\n청소년 캠프 강연 다수', '', 'off', ['전국'], ['중등', '고등', '기업 임직원'], 0],
  ['celeb', '표지민', '미래 트렌드 연구가', '10년 뒤 직업 지도', ['미래사회·트렌드', 'AI·신기술'], 'AI 시대의 직업 변화\n미래 사회와 진로 설계', '현) 미래 트렌드 연구소 연구원\n트렌드 보고서 집필', '', 'both', ['전국'], ['고등', '학부모', '기업 임직원'], 0],
  ['celeb', '우성진', '전 국가대표 선수', '지는 법을 배운 사람이 이긴다', ['동기부여'], '실패에서 배우는 법\n운동선수의 자기관리', '전) 국가대표 선수\n현) 스포츠 해설가', '', 'off', ['전국'], ['중등', '고등', '기업 임직원'], 0],
  ['celeb', '탁민지', '소통 전문가', '가족이 통하는 말하기', ['소통'], '마음을 여는 대화법\n조직 소통 워크숍', '현) 소통 교육 연구소 대표\n기업 교육 강사', '', 'both', ['서울', '경기·인천'], ['학부모', '교사', '기업 임직원'], 0],
  ['celeb', '길현수', '뇌과학 연구자', '뇌를 알면 공부가 보인다', ['과학·미래기술', '자기주도학습'], '공부하는 뇌 이야기\n잠과 기억의 과학', '현) 뇌과학 연구자\n과학 교양서 집필', '', 'on', ['전국'], ['중등', '고등', '학부모'], 0],
  ['celeb', '석예은', '진로 코치·방송인', '나를 아는 진로 설계', ['진로진학', '동기부여'], '나를 아는 진로 설계\n진로 고민 공개 상담', '현) 진로 코치\n청소년 방송 진행', '', 'both', ['전국'], ['중등', '고등'], 0],

  ['self', '윤서진', '자기주도학습 코치', '스스로 계획하고 끝까지 해내는 공부법', ['자기주도학습', '진로진학'], '자기주도학습 첫걸음 특강\n공부 계획 세우기 워크숍', '현) 자기주도학습 코칭 센터 대표\n학습 코칭 12년', '', 'both', ['전국'], ['중등', '고등', '학부모'], 1],
  ['self', '정하람', '학습법 강사', '공부 습관을 바꾸는 플래너 수업', ['자기주도학습', '교과심화'], '플래너로 바꾸는 공부 습관\n시험 기간 공부법', '현) 학습법 교육 강사\n교과 연계 학습 코칭', '', 'both', ['서울', '경기·인천'], ['초등', '중등'], 2],
  ['self', '백지은', '메타인지 학습 전문가', '아는 것과 모르는 것을 구분하는 힘', ['자기주도학습', '심리·정서'], '메타인지로 공부하기\n오답 노트 제대로 쓰기', '현) 학습 심리 연구소 연구원\n교육학 석사', '', 'on', ['전국'], ['중등', '고등'], 0],
  ['self', '남궁현', '시간관리 강사', '하루 30분이 바꾸는 성적', ['자기주도학습', '동기부여'], '시간관리와 집중력\n스마트폰 사용 습관 바꾸기', '현) 청소년 시간관리 교육 강사', '', 'off', ['충청·대전·세종'], ['중등', '고등'], 0],

  ['legal', '서민경', '성희롱·성폭력 예방교육 강사', '함께 지키는 존중의 일터', ['소통', '사회환경'], '성희롱·성폭력 예방교육\n직장 내 괴롭힘 예방교육', '현) 법정의무교육 전문 강사\n노무 상담 경력 10년', '', 'both', ['전국'], ['교사', '기업 임직원'], 1],
  ['legal', '오정택', '산업안전보건 교육 강사', '안전은 습관입니다', ['건강', '사회환경'], '산업안전보건교육\n응급처치 기본 교육', '현) 안전보건 교육 기관 강사\n산업안전 자격 보유', '', 'off', ['경기·인천', '충청·대전·세종'], ['기업 임직원'], 2],
  ['legal', '김태린', '학교폭력 예방교육 강사', '친구를 지키는 용기', ['소통', '심리·정서'], '학교폭력 예방교육\n사이버 폭력 예방교육', '현) 청소년 상담사\n학교폭력 예방교육 강사', '', 'both', ['서울'], ['초등', '중등', '고등', '교사'], 0],
  ['legal', '이서담', '장애인 인식개선 교육 강사', '다름을 이해하는 시간', ['소통', '교육'], '장애인 인식개선 교육\n함께 사는 사회 이야기', '현) 장애인 인식개선 교육 강사\n사회복지사', '', 'both', ['전국'], ['초등', '중등', '고등', '기업 임직원'], 0],
];

// 분야·지역·대상 이름을 지금 목록(constants.js)에 맞춘다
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
    instructors.push(makeInstructor(id, r, i, i === 0 ? { user: 'u3' } : {}));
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
    { id: 'r3', userId: 'u4', type: 'instructor', instructorId: byName('정우진').id, instructorName: '정우진', findDetail: '', title: '게임 기획자 직업 특강', audience: '중등', headcount: '120', date: ymd(-6), dateTbd: false, time: '오전 10시', region: '경기', place: '시청각실', mode: 'offline', budget: '협의', message: '진로 체험 주간 특강입니다.', ...contact(U.u4), status: 'done', adminMemo: '강의 완료, 학교 만족도 좋음', createdAt: iso(-20, 9), updatedAt: iso(-6, 18), history: [{ at: iso(-20, 9), status: 'received' }, { at: iso(-18, 11), status: 'progress' }, { at: iso(-6, 18), status: 'done' }] },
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

  const lec = (id, title, who, clientId, day, time, minutes, extra = {}) => {
    const t = byName(who);
    return { id, title, instructorId: t.id, instructorName: t.name, clientUserId: clientId, clientOrg: U[clientId].org, date: ymd(day), time, minutes, recordingPublic: !!extra.recordingPublic, createdAt: iso(day - 7, 10), updatedAt: iso(day - 7, 10) };
  };
  const lectures = [
    lec('l1', '수능 국어 1등급 공부법', '한서윤', 'u2', 4, '15:00', 50),
    lec('l2', 'AI 시대의 직업 변화', '표지민', 'u4', 9, '10:00', 50),
    lec('l3', '사춘기 자녀와 대화하는 법', '고은정', 'u5', 15, '19:00', 60),
    lec('l4', 'UX 디자이너는 무엇을 만들까', '박소연', 'u2', -10, '14:00', 50, { recordingPublic: true }),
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

  return { v: 3, seq: 500, users, instructors, contacts, requests, lectures, lectureLinks, mails, favorites: { u2: [instructors[0].id, instructors[12].id] } };
}
