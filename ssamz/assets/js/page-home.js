import { initPage, $, esc, ICON, emptyHTML } from './layout.js';
import { instructors, lectures } from './store.js';
import { CATEGORIES } from './constants.js';
import { instCard, lectureCard } from './components.js';

async function main() {
  await initPage('home');

  const counts = await instructors.counts();
  $('#hero-cats').innerHTML = CATEGORIES.map((c) => `
    <a href="instructors.html?cat=${c.id}">
      <div><strong>${esc(c.label)}</strong><span>${esc(c.desc)}</span></div>
      <em>${counts[c.id] || 0}명 ${ICON.arrow}</em>
    </a>`).join('');

  const blocks = await Promise.all(CATEGORIES.map((c) => instructors.list({ cat: c.id, size: 4 })));
  $('#cat-blocks').innerHTML = CATEGORIES.map((c, i) => `
    <div class="cat-block">
      <div class="section-head">
        <div><h2>${esc(c.label)}</h2><p>${esc(c.desc)}</p></div>
        <a class="link nowrap" href="instructors.html?cat=${c.id}">전체 보기 ${ICON.arrow}</a>
      </div>
      ${blocks[i].items.length ? `<div class="inst-grid">${blocks[i].items.map((t) => instCard(t)).join('')}</div>` : emptyHTML('곧 강사를 소개해 드립니다')}
    </div>`).join('');

  const lecs = (await lectures.list({ tab: 'upcoming' })).slice(0, 2);
  $('#home-lectures').innerHTML = lecs.length
    ? lecs.map((l) => lectureCard(l)).join('')
    : emptyHTML('예정된 화상강의가 없습니다', '원격 강의를 요청하시면 일정에 맞춰 준비해 드립니다.');
}

main();
