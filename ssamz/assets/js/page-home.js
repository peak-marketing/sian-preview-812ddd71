import { initPage, $, $$, esc, ICON } from './layout.js';
import { instructors } from './store.js';
import { CATEGORIES } from './constants.js';
import { hcard } from './components.js';

// 분류마다 가로로 넘기는 카드 줄 (지금 사이트 첫 화면과 같은 구성). 강사가 있는 분류만 보여 준다
async function main() {
  await initPage('home');
  const counts = await instructors.counts();
  $('#total-count').textContent = `${counts.all.toLocaleString()}명의`;

  const lists = await Promise.all(CATEGORIES.map((c) => instructors.list({ cat: c.id, size: 12 })));
  const shown = CATEGORIES.map((c, i) => ({ c, items: lists[i].items })).filter((x) => x.items.length);
  $('#cat-sections').innerHTML = shown.map(({ c, items }) => `
    <section class="cat-section">
      <div class="sec-head"><h2>${esc(c.label)}</h2><a class="more" href="instructors.html?cat=${c.id}">전체보기</a></div>
      <div class="carousel">
        <button type="button" class="carousel-btn prev" aria-label="${esc(c.label)} 이전">${ICON.left}</button>
        <div class="carousel-track">${items.map((t) => hcard(t)).join('')}</div>
        <button type="button" class="carousel-btn next" aria-label="${esc(c.label)} 다음">${ICON.right}</button>
      </div>
    </section>`).join('');

  $$('.carousel').forEach((box) => {
    const track = $('.carousel-track', box);
    const step = () => track.clientWidth * 0.75;
    $('.prev', box).addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    $('.next', box).addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  });
}

main();
