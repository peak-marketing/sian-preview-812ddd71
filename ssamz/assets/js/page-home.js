import { initPage, $, $$, esc, ICON } from './layout.js';
import { instructors } from './store.js';
import { CATEGORIES, ROW_CATS } from './constants.js';
import { hcard } from './components.js';

// 분류마다 가로로 넘기는 카드 줄 (지금 사이트 첫 화면과 같은 세 줄: EBS스타강사·직업전문가·명사, 12명씩)
async function main() {
  await initPage('home');
  const counts = await instructors.counts();
  $('#total-count').textContent = `${counts.all.toLocaleString()}명의`;

  const cats = CATEGORIES.filter((c) => ROW_CATS.includes(c.id));
  const lists = await Promise.all(cats.map((c) => instructors.list({ cat: c.id, size: 12 })));
  const shown = cats.map((c, i) => ({ c, items: lists[i].items })).filter((x) => x.items.length);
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
