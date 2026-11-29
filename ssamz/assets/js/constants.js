// 사이트 전체에서 쓰는 고정 값. 메뉴·분류·문구를 바꿀 때는 여기만 고치면 된다.
// 이름과 구성은 지금 사이트(careeup-plus-org.vercel.app)를 그대로 따른다 (11/29 대호: "완전히 동일하게").

export const SITE = {
  name: 'SSAMZ PRO',
  phone: '1555-1157',
  email: 'waah02@hanmail.net',
  hours: '상담시간 24시간(부재시 카톡상담)',
  company: '주식회사 클래스올케어',
  ceo: '김수범',
  bizno: '620-88-03186',
  address: '서울특별시 강남구 선릉로92길 28, 4층 4142호(삼성동)',
  // 카카오톡 상담 주소 (대표님 카카오톡 채널 채팅 주소 또는 오픈채팅 주소, 무료).
  // 비어 있으면 미리보기에서는 '연결 예정' 안내만 띄우고, 운영 사이트에서는 버튼을 숨긴다.
  kakaoUrl: '',
};

// 머리글 메뉴 (지금 사이트와 같은 이름·순서)
export const NAV = [
  { id: 'guide', label: '이용안내', href: 'welcome.html', children: [
    { label: 'SSAMZ PRO 이야기', href: 'welcome.html' },
    { label: '프로그램 소개', href: 'programs.html' },
    { label: '운영 안내', href: 'about.html' },
    { label: '공지사항', href: 'notices.html' },
    { label: '자주 찾는 질문', href: 'faq.html' },
    { label: '이용 문의', href: 'contact.html' },
  ] },
  { id: 'mentors', label: '강사섭외', href: 'instructors.html', children: [
    { label: '강사찾기', href: 'instructors.html' },
    { label: '강사맵', href: 'mentor-map.html' },
    { label: '강사영상', href: 'videos.html' },
    { label: '강사 등록신청', href: 'apply.html' },
  ] },
  { id: 'recruit', label: '섭외문의', href: 'recruit.html', children: [
    { label: '섭외 신청목록', href: 'recruit.html' },
    { label: '강사 섭외 문의하기', href: 'request.html' },
  ] },
  { id: 'apply', label: '강사 등록신청', href: 'apply.html', children: [] },
  { id: 'mypage', label: '마이페이지', href: 'mypage.html', children: [
    { label: '내 정보 · 관심 강사 · 신청 내역', href: 'mypage.html' },
  ] },
];

// 강사 분류 = 지금 사이트 필터의 '분야' 5가지 (id는 데이터에 저장되는 값이라 바꾸지 않는다)
export const CATEGORIES = [
  { id: 'ebs', label: 'EBS스타강사', badge: 'EBS강사', tone: 'blue', desc: '수능·내신·입시를 이끄는 EBS 출연 강사' },
  { id: 'job', label: '직업전문가', badge: '강사', tone: 'gray', desc: '현장에서 일하는 직업인의 진로·직업 특강' },
  { id: 'celeb', label: '명사', badge: '명사', tone: 'peach', desc: '학부모 연수와 기업 특강을 맡는 명사' },
  { id: 'self', label: '자기주도기반', badge: '자기주도', tone: 'green', desc: '스스로 공부하는 힘을 길러 주는 학습 코칭 강사' },
  { id: 'legal', label: '법정의무교육', badge: '법정의무', tone: 'navy', desc: '학교·기관의 법정 의무교육을 맡는 전문 강사' },
];

// 강사찾기 아래쪽 바로가기 (지금 사이트와 같은 다섯 칸). group 은 대표 분류만 본다 (위 '분야' 단추는 여러 분야 소속까지)
export const QUICK_TABS = [
  { id: 'ebs', label: 'EBS강사', group: 'ebs' },
  { id: 'celeb', label: '명사 (스타강사·교수)', group: 'celeb' },
  { id: 'job', label: '전문 강사·멘토', group: 'job' },
  { id: 'popular', label: '추천·인기', popular: true },
  { id: 'all', label: '전체 목록' },
];

// 첫 화면·강사찾기 위쪽에 줄로 보여 주는 분류 (지금 사이트와 같은 세 줄)
export const ROW_CATS = ['ebs', 'job', 'celeb'];

// 강사맵 위쪽 고정 묶음 (지금 사이트와 같은 이름). 관리자가 추천 강사를 정하면 '추천강사'는 그 강사로 바뀐다
export const MAP_PICKS = [
  { title: '추천강사', names: ['한수성', '김동헌', '남궁민', '이다은'] },
  { title: '직업전문가', names: ['조한겸', '이가영', '김관훈', '김현유'] },
  { title: '명사', names: ['이호선', '최태성', '오은영', '미미미누'] },
  { title: 'EBS강사', names: ['윤혜정', '윤윤구', '정승익', '정유빈'] },
];

// 분야: 멘토링 가능 분야 + 지금 사이트 필터의 강연 분야 (한 강사가 둘 다 고를 수 있음)
export const FIELD_GROUPS = [
  { label: '멘토링 분야', items: ['수능·내신', '교과심화', '자기주도학습', '진학멘토링', '진로진학', '전공탐색', '직업탐색', '진로체험', '창업가정신', '문해력·수리력', 'AI·신기술', '과학·미래기술', '역사', '심리·정서', '자녀교육·부모교육'] },
  { label: '강연 분야', items: ['동기부여', '4차산업', '인문학', '경영', '경제', '소통', '이미지메이킹', '건강', '교육', '창의', '영업', '힐링', '정치', '취업', '종교', '비즈니스', '사회환경'] },
];
export const FIELDS = FIELD_GROUPS.flatMap((g) => g.items);

export const LESSON_TYPES = ['체험형', '강의형', '탐방형'];

export const MODES = [
  { id: 'offline', label: '오프라인 (학교·기관출강)', short: '출강' },
  { id: 'online', label: '온라인 (원격화상)', short: '원격' },
];

export const AUDIENCES = ['초등', '중등', '고등', '일반', '교사', '학부모', '기업 임직원'];

// 강사찾기 '학년' 줄 (지금 사이트와 같음). 학교급을 '일반'으로 고르면 숨긴다
export const GRADES = ['1학년', '2학년', '3학년', '4학년', '5학년', '6학년'];

// 강사찾기 '분야' 단추 순서 (지금 사이트와 같음)
export const FILTER_CAT_ORDER = ['job', 'ebs', 'self', 'legal', 'celeb'];

export const REGIONS = ['전국', '서울', '경기', '강원', '충청', '전라', '경북', '경남', '대구', '부산', '울산', '제주'];

export const EXPERIENCES = ['1년 미만', '1~3년', '3~5년', '5~10년', '10년 이상'];

// 직업군 (지금 사이트 강사영상의 '직업군 분류'와 같은 목록)
export const JOB_GROUPS = [
  '건설·채굴 연구개발직 및 공학기술직', '건설·채굴직', '경영·행정·사무직', '경찰·소방·교도직', '경호·경비직', '관리직(임원·부서장)',
  '교육직', '군인', '금속·재료 설치·정비·생산직', '금융·보험직', '기계 설치·정비·생산직', '기업멘토', '농림어업직', '대학생멘토',
  '돌봄 서비스직(간병·육아)', '미용·예식 서비스직', '법률직', '보건·의료직', '사회복지·종교직', '섬유·의복 생산직', '스포츠·레크리에이션직',
  '식품 가공·생산직', '여행·숙박·오락 서비스직', '영업·판매·운전·운송직', '영업·판매직', '예술·디자인·방송직', '운전·운송직', '음식 서비스직', '인문·사회과학 연구직',
  '인쇄·목재·공예 및 기타 설치·정비·생산직', '자연·생명과학 연구직', '전기·전자 설치·정비·생산직', '정보통신 설치·정비직',
  '정보통신 연구개발직 및 공학기술직', '제조 단순직', '제조 연구개발직 및 공학기술직', '청소 및 기타 개인서비스직', '화학·환경 설치·정비·생산직',
];

export const REQUEST_MODES = [
  { id: 'offline', label: '대면 출강' },
  { id: 'online', label: '원격 화상' },
  { id: 'either', label: '둘 다 가능' },
];

// 섭외 진행 상태 (지금 사이트 섭외문의 목록과 같은 이름)
export const REQUEST_STATUS = [
  { id: 'received', label: '문의등록' },
  { id: 'progress', label: '스케줄 체크' },
  { id: 'done', label: '문의완료' },
];

export const INSTRUCTOR_STATUS = [
  { id: 'pending', label: '승인 대기' },
  { id: 'approved', label: '승인' },
  { id: 'rejected', label: '반려' },
];

export const ROLES = [
  { id: 'client', label: '고객사' },
  { id: 'instructor', label: '강사' },
  { id: 'admin', label: '관리자' },
];

// 강사찾기 정렬 (지금 사이트: 인기순·평점순·최신순·강연 주제순, 기본 최신순).
// 평점은 지금 사이트가 지어낸 숫자라 '평점순'은 빼고 '이름순'을 둔다.
export const SORTS = [
  { id: 'popular', label: '인기순' },
  { id: 'recent', label: '최신순' },
  { id: 'lecture', label: '강연 주제순' },
  { id: 'name', label: '이름순' },
];
export const DEFAULT_SORT = 'recent';

export const PAGE_SIZE = 12;
