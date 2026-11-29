// 사이트 전체에서 쓰는 고정 값. 문구·분류를 바꿀 때는 여기만 고치면 된다.

export const SITE = {
  name: 'SSAMZ PRO',
  phone: '1555-1157',
  email: 'waah02@hanmail.net',
  hours: '상담시간 24시간 (부재 시 카카오톡 상담)',
  company: '주식회사 클래스올케어',
  ceo: '김수범',
  bizno: '620-88-03186',
  address: '서울특별시 강남구 선릉로92길 28, 4층 4142호(삼성동)',
  // 카카오톡 상담 주소 (대표님 카카오톡 채널 채팅 주소 또는 오픈채팅 주소, 무료).
  // 비어 있으면 미리보기에서는 '연결 예정' 안내만 띄우고, 운영 사이트에서는 버튼을 숨긴다.
  kakaoUrl: '',
};

// 강사 분류 5가지 (id는 데이터에 저장되는 값이라 바꾸지 않는다)
// 11/27 손님 기획 메모: 자기주도기반·법정의무교육 강사는 대표님이 직접 섭외해 등록
export const CATEGORIES = [
  { id: 'ebs', label: 'EBS 스타강사', desc: '수능·내신·입시를 이끄는 EBS 출연 강사' },
  { id: 'job', label: '직업 전문가', desc: '현장에서 일하는 직업인의 진로·직업 특강' },
  { id: 'celeb', label: '명사', desc: '학부모 연수와 기업 특강을 맡는 명사' },
  { id: 'self', label: '자기주도 기반', desc: '스스로 공부하는 힘을 길러 주는 학습 코칭 강사' },
  { id: 'legal', label: '법정의무교육', desc: '학교·기관의 법정 의무교육을 맡는 전문 강사' },
];

// 분야: 교과·진로 + 강연 주제 (강연 주제는 지금 사이트 필터 항목을 그대로 살림)
export const FIELD_GROUPS = [
  { label: '교과·진로', items: ['수능·내신', '교과심화', '자기주도학습', '입시·면접', '진로진학', '전공탐색', '직업탐색', '진로체험', '창업가정신', '문해력·수리력'] },
  { label: '강연 주제', items: ['동기부여', '4차산업·AI', '과학·미래기술', '인문학', '역사', '경영', '경제', '소통', '이미지메이킹', '건강', '교육', '창의', '심리·정서', '힐링', '자녀교육·부모교육', '취업', '영업', '비즈니스', '정치', '종교', '사회환경'] },
];
export const FIELDS = FIELD_GROUPS.flatMap((g) => g.items);

export const LESSON_TYPES = ['강의형', '체험형', '탐방형', '질의응답형', '교과연계형'];

export const EXPERIENCES = ['1년 미만', '1~3년', '3~5년', '5~10년', '10년 이상'];

export const MODES = [
  { id: 'offline', label: '출강' },
  { id: 'online', label: '원격 화상' },
];

export const REGIONS = ['전국', '서울', '경기·인천', '강원', '충청·대전·세종', '전라·광주', '경상·대구·부산·울산', '제주'];

export const AUDIENCES = ['초등', '중등', '고등', '대학·일반', '교사', '학부모', '기업 임직원'];

export const REQUEST_MODES = [
  { id: 'offline', label: '대면 출강' },
  { id: 'online', label: '원격 화상' },
  { id: 'either', label: '둘 다 가능' },
];

export const REQUEST_STATUS = [
  { id: 'received', label: '접수' },
  { id: 'progress', label: '진행 중' },
  { id: 'done', label: '완료' },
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

export const SORTS = [
  { id: 'recommended', label: '추천순' },
  { id: 'name', label: '이름순' },
  { id: 'recent', label: '최근 등록순' },
];

export const PAGE_SIZE = 24;
