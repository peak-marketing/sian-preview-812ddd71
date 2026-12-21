// SPACE331 시안 공통: 헤더 그림자, 휴대폰 메뉴, 등장 효과, '연결 전' 안내
(() => {
  const hd = document.querySelector('.hd');
  const onScroll = () => hd.classList.toggle('scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // 휴대폰 메뉴: 열기·닫기 (메뉴 누름 / 메뉴 밖 누름 / Esc 키로 닫힘)
  const burger = document.querySelector('.burger'), mnav = document.querySelector('.mnav');
  mnav.id = 'mnav'; burger.setAttribute('aria-controls', 'mnav'); burger.setAttribute('aria-expanded', 'false');
  const setOpen = open => { hd.classList.toggle('open', open); burger.setAttribute('aria-expanded', open ? 'true' : 'false'); };
  burger.addEventListener('click', () => setOpen(!hd.classList.contains('open')));
  mnav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('click', e => { if (hd.classList.contains('open') && !hd.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });

  // 등장 효과 (오래된 브라우저에서도 내용이 안 보이는 일이 없게)
  const rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
    rv.forEach((el, i) => { el.style.transitionDelay = (i % 3) * 0.1 + 's'; io.observe(el); });
  } else {
    rv.forEach(el => el.classList.add('in'));
  }

  // 시안 전용: 아직 연결 전인 메뉴·버튼을 누르면 잠깐 안내 (실제 홈페이지에는 넣지 않음)
  const toast = document.createElement('div');
  toast.className = 'toast'; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
  toast.textContent = '시안에서는 연결 전입니다.\n실제 홈페이지 제작 시 연결됩니다.';
  document.body.appendChild(toast);
  let tt;
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || a.hasAttribute('href')) return;
    toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2200);
  });
})();
