// 약관·개인정보처리방침처럼 글만 있는 화면
import { initPage, $$ } from './layout.js';
import { isDemo } from './store.js';

initPage('').then(() => {
  if (!isDemo) $$('[data-demo-only]').forEach((el) => el.remove());
});
