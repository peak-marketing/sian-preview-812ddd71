// 운영 설정
// mode
//   'demo'     : 미리보기. 예시 자료로 돌아가고, 입력한 내용은 그 사람 브라우저에만 저장된다. 메일은 보내지 않고 기록만 남긴다.
//   'supabase' : 운영. 손님(갑) 명의 Supabase 프로젝트에 연결한다. (store-supabase.js 를 붙인 뒤 사용)
export const CONFIG = {
  mode: 'demo',
  supabaseUrl: '',
  supabaseAnonKey: '',
  // 섭외 요청·강사 등록 알림을 받을 관리자 메일 (미리보기에서는 기록에만 표시)
  notifyEmail: 'waah02@hanmail.net',
};
