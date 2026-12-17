// SPACE331 시안 공통: 헤더 그림자, 휴대폰 메뉴, 등장 효과
(() => {
  const hd = document.querySelector('.hd');
  const onScroll = () => hd.classList.toggle('scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  document.querySelector('.burger').addEventListener('click', () => hd.classList.toggle('open'));
  document.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', () => hd.classList.remove('open')));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll('.rv').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 0.1 + 's'; io.observe(el); });
})();
