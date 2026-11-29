// 시안 고르기 (미리보기 전용, 손님이 시안 3가지를 비교해 보는 용도)
// - 주소 끝에 ?sian=a · b · c 를 붙이거나, 위쪽 미리보기 띠의 '시안' 단추로 바꾼다. 고른 시안은 이 브라우저에 기억한다.
// - A: 지금 사이트 구성 그대로 · B: 레퍼런스형(대표님이 기획 메모에 적은 더공감 참고) · C: 프리미엄형(피크마케팅 홈페이지 참고)
// - 화면이 그려지기 전에 <html data-sian="…"> 를 붙여야 깜빡이지 않아서, 모듈이 아닌 일반 스크립트로 <head> 에서 읽는다.
// - 운영 때는 고른 시안 하나만 남기고 이 파일과 assets/sian.css 를 빼면 된다.
(function () {
  var ok = { a: 1, b: 1, c: 1 };
  var s = 'a';
  try {
    var q = new URLSearchParams(window.location.search).get('sian');
    if (q && ok[q]) {
      s = q;
      window.localStorage.setItem('ssamz_sian', q);
    } else {
      var saved = window.localStorage.getItem('ssamz_sian');
      if (saved && ok[saved]) s = saved;
    }
  } catch (e) { /* 저장 공간을 못 쓰는 브라우저는 기본 시안(A) */ }
  document.documentElement.setAttribute('data-sian', s);
  if (s === 'c') {
    // 시안 C 의 영문 큰 제목 글꼴 (피크마케팅 홈페이지와 같은 Archivo)
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Archivo:wght@700;800;900&display=swap';
    document.head.appendChild(link);
  }
})();
