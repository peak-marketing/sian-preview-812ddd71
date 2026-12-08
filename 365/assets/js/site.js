(function () {
  'use strict';
  var C = window.CONTENT;
  if (!C) { return; }
  var ADMIN_KEY = '365_admin_overrides';
  var ADMIN_ON = false;
  function deepMerge(t, src) {
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) { deepMerge(t[k], v); }
      else { t[k] = v; }
    });
    return t;
  }
  var SERVER = !!window.SERVER_MODE;
  try {
    var adminOv = SERVER ? (window.CONTENT_OVERRIDES || {}) : (new URLSearchParams(location.search).has('noadmin') ? null : JSON.parse(localStorage.getItem(ADMIN_KEY) || 'null'));
    if (adminOv && typeof adminOv === 'object') { deepMerge(C, adminOv); ADMIN_ON = !SERVER; }
  } catch (err) {   }
  var S = C.site;
  var CL = C.clinics;
  var ORDER = C.order;
  var PAGE = document.body.getAttribute('data-page') || 'home';
  var QS = new URLSearchParams(location.search);
  var DEBUG = QS.has('debug');
  var ROOT = document.documentElement;
  if (QS.has('clean')) { ROOT.classList.add('clean'); }
  var CLEAN = ROOT.classList.contains('clean');
  var REDUCED = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || QS.has('noanim');
  if (QS.has('vh')) { ROOT.classList.add('shot'); ROOT.style.setProperty('--screen-h', (parseInt(QS.get('vh'), 10) || 844) + 'px'); }
  if (!REDUCED && 'IntersectionObserver' in window) { ROOT.classList.add('js-anim'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var TAGS = [['[자료 대기]', 'wait'], ['[예시]', 'ex'], ['[확인 필요]', 'check'], ['[제안]', 'prop']];
  var TAG_LABEL = { wait: '자료 대기', ex: '예시', check: '확인 필요', prop: '제안' };
  function parse(s) {
    s = String(s == null ? '' : s);
    for (var i = 0; i < TAGS.length; i++) {
      if (s.indexOf(TAGS[i][0]) === 0) { return { tag: TAGS[i][1], text: s.slice(TAGS[i][0].length).trim() }; }
    }
    return { tag: null, text: s };
  }
  function chip(tag) { return tag && !CLEAN ? '<span class="chip chip--' + tag + '">' + TAG_LABEL[tag] + '</span>' : ''; }
  function inl(s) {
    var p = parse(s);
    if (p.tag === 'wait') { return '<span class="tbd-inline">' + esc(p.text) + '</span>' + chip('wait'); }
    return esc(p.text) + chip(p.tag);
  }
  function block(s, tagName, cls) {
    var p = parse(s);
    if (p.tag === 'wait') { return '<div class="tbd' + (cls ? ' ' + cls : '') + '">' + esc(p.text) + '</div>'; }
    tagName = tagName || 'p';
    return '<' + tagName + (cls ? ' class="' + cls + '"' : '') + '>' + esc(p.text) + chip(p.tag) + '</' + tagName + '>';
  }
  function media(img, label, ar, cls) {
    var style = ar ? ' style="--ar:' + ar + '"' : '';
    var c = cls ? ' ' + cls : '';
    var alt = parse(label).text;
    if (img) { return '<div class="media' + c + '"' + style + '><img src="' + esc(img) + '" alt="' + esc(alt) + '" loading="lazy"></div>'; }
    return '<div class="ph' + c + '"' + style + ' role="img" aria-label="' + esc(alt) + '">' + esc(alt) + '</div>';
  }
  function digits(p) { return String(p).replace(/[^0-9]/g, ''); }
  function homeHref(hash) { return (PAGE === 'home' ? '' : 'home.html') + hash; }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(dt) { dt = dt || new Date(); return dt.getFullYear() + '-' + two(dt.getMonth() + 1) + '-' + two(dt.getDate()); }
  function anim(i) { return ' data-anim' + (i ? ' style="--d:' + (Math.min(i, 6) * 0.12).toFixed(2) + 's"' : ''); }
  var ICON = {
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="9 15.5 11 17.5 15 13.5"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    up: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    right: '<polyline points="9 18 15 12 9 6"/>',
    down: '<polyline points="6 9 12 15 18 9"/>',
    left: '<polyline points="15 18 9 12 15 6"/>',
    pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'
  };
  function icon(n) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICON[n] + '</svg>';
  }
  function kakaoIcon(cls) { return S.kakaoIcon ? '<img class="k-ico' + (cls ? ' ' + cls : '') + '" src="' + esc(S.kakaoIcon) + '" alt="" aria-hidden="true">' : icon('chat'); }
  function bookingAttrs(loc) {
    return 'href="' + esc(S.bookingUrl || '#') + '" data-link="booking" data-track="reserve" data-loc="' + loc + '"' +
      (S.bookingUrl ? ' target="_blank" rel="noopener" referrerpolicy="no-referrer-when-downgrade"' : '');
  }
  function telAttrs(loc) { return 'href="tel:' + digits(S.phone) + '" data-track="call" data-loc="' + loc + '"'; }
  function kakaoAttrs(loc) { return 'href="' + esc(S.kakaoUrl) + '" target="_blank" rel="noopener" data-track="kakao" data-loc="' + loc + '"'; }
  function blogAttrs(url, loc) { return 'href="' + esc(url || S.blogUrl) + '" target="_blank" rel="noopener" data-track="blog" data-loc="' + loc + '"'; }
  function kakaoButton(loc, cls) {
    return S.kakaoUrl
      ? '<a class="btn btn--kakao btn--lg' + (cls ? ' ' + cls : '') + '" ' + kakaoAttrs(loc) + '>' + kakaoIcon() + '카카오톡 상담</a>'
      : '';
  }
  function head(en, title, accent, extra, cls, tag) {
    var h = tag || 'h2';
    return '<div class="head' + (cls ? ' ' + cls : '') + '"' + anim(0) + '>' +
      (en ? '<span class="en">' + esc(en) + '</span>' : '') +
      (accent ? '<' + h + ' class="title title--kick"><small>' + title + '</small>' + accent + '</' + h + '>' : '<' + h + ' class="title">' + title + '</' + h + '>') + (extra || '') + '</div>';
  }
  function note(x) { return x && !CLEAN ? '<p class="proto-note">' + inl(x) + '</p>' : ''; }
  function hoursTable() {
    return '<table class="hours"><caption class="sr-only">진료시간</caption><tbody>' +
      S.hours.map(function (h) { return '<tr><th scope="row">' + esc(h[0]) + '</th><td>' + esc(h[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  function locationSection(where) {
    var pre = where === 'home' ? 'location' : where + '-location';
    return '<section class="section loc-sec" id="location"><div class="container loc2">' +
      '<div class="loc-info">' + head('', esc(S.name), '오시는 길', note(S.infoStatus)) +
      '<div class="loc-row"' + anim(1) + '><h3>진료시간</h3><div class="loc-val">' +
      '<dl class="hours2">' + S.hours.map(function (h) { return '<div><dt>' + esc(h[0]) + '</dt><dd>' + esc(h[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<p class="loc-sm">접수 마감 · ' + esc(S.reception) + '</p>' + (S.closed ? '<p class="loc-sm loc-off">휴진 · ' + inl(S.closed) + '</p>' : '') + '</div></div>' +
      '<div class="loc-row"' + anim(2) + '><h3>오시는 길</h3><div class="loc-val"><p class="addr">' + esc(S.address) + (S.addressNote ? '<small>' + esc(S.addressNote) + '</small>' : '') + '</p>' +
      (function () {
        var last = '';
        return S.directions.map(function (d) {
          if (d.label) { last = d.label; return '<p class="loc-sm"><b>' + esc(d.label) + '</b>' + inl(d.text) + '</p>'; }
          return '<p class="loc-sm loc-sm--cont"><b class="loc-ghost" aria-hidden="true">' + esc(last) + '</b>' + inl(d.text) + '</p>';
        }).join('');
      })() + '</div></div>' +
      '<div class="loc-row loc-row--tel"' + anim(3) + '><h3>전화문의</h3><div class="loc-val"><a class="loc-tel" ' + telAttrs(pre) + '>' + esc(S.phone) + '</a></div></div>' +
      '</div>' +
      '<div class="loc-map"' + anim(1) + '>' +
      '<a class="map-img" data-map-img href="' + esc(S.mapUrl) + '" target="_blank" rel="noopener" data-track="map" data-loc="' + pre + '-map" aria-label="' + esc(S.name) + ' 위치를 네이버 지도에서 보기 (새 창)" hidden><img alt="' + esc(S.name) + ' 위치 지도 (네이버 지도)" decoding="async"></a>' +
      '<a class="map-fallback" data-map-fallback href="' + esc(S.mapUrl) + '" target="_blank" rel="noopener" data-track="map" data-loc="' + pre + '-map">' +
      icon('pin') + '<span class="mf-t">네이버 지도에서 위치 보기</span><span class="mf-a">' + esc(S.address) + '</span>' +
      '<span class="mf-go">지도 열기' + icon('right') + '</span></a>' +
      note(S.mapNote) + '</div>' +
      '</div></section>';
  }
  function infoList() {
    return '<ul class="info-list"><li><b>접수 마감</b><span>' + esc(S.reception) + '</span></li>' +
      (S.closed ? '<li><b>휴진</b><span>' + inl(S.closed) + '</span></li>' : '') + '</ul>';
  }
  var toastTimer = null;
  function toast(msg) {
    var el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }
  function otherHref() {
    var file = location.pathname.split('/').pop() || 'home.html';
    var map = (C.variant && C.variant.map) || {};
    return C.variant.otherBase + (map[file] || file);
  }
  function logoHtml(light, swap) {
    var src = light && S.logoLight ? S.logoLight : S.logo;
    if (!src) { return '<a class="logo logo-text" href="home.html">' + esc(S.name) + '</a>'; }
    var second = swap && S.logoLight && S.logo ? '<img class="logo-img logo-img--on-light" src="' + esc(S.logo) + '" alt="" aria-hidden="true">' : '';
    return '<a class="logo' + (second ? ' logo--swap' : '') + '" href="home.html"><img class="logo-img logo-img--on-dark" src="' + esc(src) + '" alt="' + esc(S.name) + '">' + second + '</a>';
  }
  function clinicSubs(c) {
    if (c.tabs.length < 2) { return ''; }
    return '<ul class="sub">' + c.tabs.map(function (t) { return '<li><a href="' + c.file + '#' + t.id + '">' + esc(t.name) + '</a></li>'; }).join('') + '</ul>';
  }
  function renderHeader() {
    var sub = '<ul class="sub"><li><a href="' + homeHref('#doctor') + '">원장 소개</a></li><li><a href="' + homeHref('#clinics') + '">진료과목</a></li>' +
      '<li><a href="' + homeHref('#tour') + '">둘러보기</a></li>' +
      '<li><a href="' + homeHref('#location') + '">진료시간 · 오시는 길</a></li></ul>';
    var nav = '<li class="has-sub"><a class="nav-link" href="' + homeHref('#doctor') + '">한의원 소개</a>' + sub + '</li>' +
      ORDER.map(function (k) {
        var c = CL[k];
        return '<li' + (c.tabs.length > 1 ? ' class="has-sub"' : '') + '><a class="nav-link" href="' + c.file + '"' +
          (PAGE === k ? ' aria-current="page"' : '') + '>' + esc(c.menu) + '</a>' + clinicSubs(c) + '</li>';
      }).join('');
    var snav = '<nav class="snav" aria-label="메뉴 바로가기"><ul>' +
      '<li><a href="' + homeHref('#doctor') + '"' + (PAGE === 'home' ? ' aria-current="page"' : '') + '>한의원 소개</a></li>' +
      ORDER.map(function (k) { var c = CL[k]; return '<li><a href="' + c.file + '"' + (PAGE === k ? ' aria-current="page"' : '') + '>' + esc(c.menu) + '</a></li>'; }).join('') +
      '</ul></nav>';
    var html = '<a class="skip-link" href="#main">본문 바로가기</a>' +
      (CLEAN ? '' : '<div class="proto-bar">' + (C.variant ? '<b>' + esc(C.variant.label) + '</b> · <a href="' + esc(otherHref()) + '">' + esc(C.variant.otherLabel) + ' →</a> · ' : '') +
      '구성 확인용 틀 · 점선 상자 = 자료 대기 · <a href="?clean">표시 숨기고 보기</a>' +
        (ADMIN_ON ? ' · <b>관리자 화면에서 바꾼 내용</b> 보는 중 (<a href="?noadmin">원래 내용</a>)' : '') + '</div>') +
      '<header class="site-header"><div class="container">' +
      '<button class="menu-btn" type="button" aria-expanded="false" aria-controls="mnav">' + icon('menu') + '<span>메뉴</span></button>' +
      logoHtml(true, true) +
      '<nav class="gnb" aria-label="주 메뉴"><ul>' + nav + '</ul></nav>' +
      '<a class="head-tel" ' + telAttrs('header') + ' aria-label="전화 ' + esc(S.phone) + '">' + icon('phone') + '</a>' +
      '</div></header>' + snav;
    var slot = document.getElementById('site-header');
    if (slot) { slot.outerHTML = html; }
  }
  function renderMobileNav() {
    var clinicLinks = [];
    ORDER.forEach(function (k) {
      var c = CL[k];
      c.tabs.forEach(function (t) { clinicLinks.push('<a href="' + c.file + (c.tabs.length > 1 ? '#' + t.id : '') + '">' + esc(t.name) + icon('right') + '</a>'); });
    });
    var html = '<div class="mnav" id="mnav" hidden role="dialog" aria-modal="true" aria-label="전체 메뉴">' +
      '<div class="mnav-dim" data-mnav-close></div><div class="mnav-panel">' +
      '<div class="mnav-top">' + logoHtml(true) + '<button class="mnav-close" type="button">' + icon('x') + '<span>닫기</span></button></div>' +
      '<div class="mnav-group"><h2>한의원 소개</h2><a href="' + homeHref('#doctor') + '">원장 소개' + icon('right') + '</a>' +
      '<a href="' + homeHref('#clinics') + '">진료과목' + icon('right') + '</a>' +
      '<a href="' + homeHref('#tour') + '">둘러보기' + icon('right') + '</a><a href="' + homeHref('#location') + '">진료시간 · 오시는 길' + icon('right') + '</a></div>' +
      '<div class="mnav-group"><h2>진료과목</h2>' + clinicLinks.join('') + '</div>' +
      '</div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    var menu = document.getElementById('mnav');
    var openBtn = document.querySelector('.menu-btn');
    var closeBtn = menu.querySelector('.mnav-close');
    var shutTimer = null;
    function open() {
      clearTimeout(shutTimer);
      menu.hidden = false; document.body.classList.add('lock'); openBtn.setAttribute('aria-expanded', 'true');
      void menu.offsetWidth; menu.classList.add('is-open');
      closeBtn.focus();
    }
    function close(back) {
      menu.classList.remove('is-open'); document.body.classList.remove('lock'); openBtn.setAttribute('aria-expanded', 'false');
      if (back) { openBtn.focus(); }
      clearTimeout(shutTimer);
      shutTimer = setTimeout(function () { if (!menu.classList.contains('is-open')) { menu.hidden = true; } }, REDUCED ? 0 : 320);
    }
    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', function () { close(true); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a') || e.target.closest('[data-mnav-close]')) { close(false); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { close(true); } });
    if (QS.has('menu')) { open(); }
  }
  function renderQuickMenus() {
    var hasKakao = !!S.kakaoUrl;
    var bar = '<nav class="bbar" aria-label="빠른 메뉴">' +
      '<a class="b-tel" ' + telAttrs('bottom') + '>' + icon('phone') + '<span class="bl">전화</span><span class="bs">상담 · 예약</span></a>' +
      '<a class="b-book is-main" ' + bookingAttrs('bottom') + '>' + icon('cal') + '<span class="bl">네이버 예약</span></a>' +
      (hasKakao
        ? '<a class="b-kakao" ' + kakaoAttrs('bottom') + '>' + kakaoIcon() + '<span class="bl">카카오톡</span><span class="bs">상담 · 예약</span></a>'
        : '<a href="' + homeHref('#location') + '" data-track="map" data-loc="bottom">' + icon('pin') + '<span class="bl">오시는 길</span></a>') +
      '</nav>';
    var float = '<nav class="qbar" aria-label="빠른 메뉴">' +
      '<a class="q q--book" ' + bookingAttrs('pc-float') + '>' + icon('cal') + '<span>네이버 예약</span></a>' +
      '<a class="q q--tel" ' + telAttrs('pc-float') + '>' + icon('phone') + '<span>전화 상담</span></a>' +
      (hasKakao ? '<a class="q q--kakao" ' + kakaoAttrs('pc-float') + '>' + kakaoIcon() + '<span>카카오톡</span></a>' : '') +
      '<button class="q q--top" type="button" data-top>' + icon('up') + '<span>TOP</span></button>' +
      '</nav>';
    var toTop = '<button class="to-top" type="button" data-top aria-label="맨 위로">' + icon('up') + '</button>';
    document.body.insertAdjacentHTML('beforeend', bar + float + toTop);
    Array.prototype.forEach.call(document.querySelectorAll('[data-top]'), function (b) { b.addEventListener('click', function () { window.scrollTo(0, 0); }); });
    var mTop = document.querySelector('.to-top');
    window.addEventListener('scroll', function () { mTop.classList.toggle('is-show', window.pageYOffset > 600); }, { passive: true });
  }
  function renderFooter() {
    var html = '<footer class="site-footer"><div class="container">' +
      '<div class="f-top">' + (S.logoLight ? '<p class="f-logo"><img src="' + esc(S.logoLight) + '" alt="' + esc(S.name) + '"></p>' : '<p class="f-name">' + esc(S.name) + '</p>') +
      '<ul class="f-links"><li><a href="nonpay.html">비급여 진료비 안내</a></li><li><a class="is-strong" href="privacy.html">개인정보처리방침</a></li>' +
      '<li><a ' + blogAttrs('', 'footer') + '>네이버 블로그</a></li></ul></div>' +
      '<div class="f-info"><span>' + esc(S.name) + '</span><span>대표자 ' + esc(S.ceo) + '</span>' +
      '<span>주소 ' + (S.bizAddress ? esc(S.bizAddress) : esc(S.address) + (S.addressNote ? ' (' + esc(S.addressNote) + ')' : '')) + '</span><span>전화 ' + esc(S.phone) + '</span>' +
      '<span>사업자등록번호 ' + (S.bizNo ? esc(S.bizNo) : '<span class="tbd-inline">자료 대기</span>') + '</span></div>' +
      '<p class="f-copy">© ' + esc(S.name) + '. All rights reserved.</p></div></footer>';
    var slot = document.getElementById('site-footer');
    if (slot) { slot.outerHTML = html; }
  }
  function renderHome(main) {
    var H = C.home;
    var day = ymd();
    var banners = H.banners.filter(function (b) { return b && !(b.start && day < b.start) && !(b.end && day > b.end); });
    if (!banners.length) { banners = H.banners.slice(0, 1); }
    var slides = banners.map(function (b, i) {
      var n = i + 1;
      var btn = !b.btn ? ''
        : b.link === 'booking'
          ? '<a class="btn btn--primary btn--lg" ' + bookingAttrs('banner-' + n) + '>' + icon('cal') + esc(b.btn) + '</a>'
          : '<a class="btn btn--gold btn--lg" href="' + esc(b.link) + '" data-track="banner" data-loc="banner-' + n + '">' + esc(b.btn) + icon('right') + '</a>';
      return '<div class="hero-slide' + (i ? '' : ' is-on') + (b.textSide === 'right' ? ' hero-slide--right' : '') + '" data-slide role="group" aria-roledescription="배너" aria-label="' + n + ' / ' + banners.length + '"' + (i ? ' hidden' : '') + '>' +
        (b.imgMobile
          ? '<div class="media hero-img"><picture><source media="(max-width: 767px)" srcset="' + esc(b.imgMobile) + '"><img src="' + esc(b.img) + '" alt="' + esc(parse(b.imgLabel).text) + '"></picture></div>'
          : media(b.img, b.imgLabel, null, 'hero-img')) +
        '<div class="hero-over"><div class="container"><div class="hero-text">' +
        '<h2 class="hero-title"><span class="t1">' + inl(b.title) + '</span><span class="t2">' + inl(b.title2) + '</span></h2>' +
        (b.sub ? '<p class="hero-sub">' + inl(b.sub) + '</p>' : '') + btn + '</div></div></div></div>';
    }).join('');
    var ctrl = banners.length > 1
      ? '<div class="hero-ctrl" aria-hidden="true"><span class="hero-count"><b data-cur>01</b><span class="hero-prog"><i data-prog></i></span>' + two(banners.length) + '</span></div>'
      : '';
    var hero = '<section class="hero" aria-label="메인 배너" data-hero><h1 class="sr-only">' + esc(S.name) + '</h1>' + slides + ctrl +
      '<span class="hero-scroll" aria-hidden="true">SCROLL</span></section>';
    var D = H.doctor;
    var doctor = '<section class="doctor-band on-dark" id="doctor">' +
      '<div class="container doctor">' +
      '<div class="doctor-photo reveal"' + anim(0) + '>' + media(D.img, D.imgLabel, '4/5') + '</div>' +
      '<div class="doctor-body">' +
      '<h2 class="title title--big"' + anim(1) + '><span class="t1">' + inl(D.title) + '</span><span class="t2">' + inl(D.title2) + '</span></h2>' +
      '<p class="doctor-name"' + anim(2) + '><span>' + esc(D.role) + '</span> ' + esc(D.name) + '</p>' +
      (D.greeting ? '<div' + anim(3) + '>' + block(D.greeting, 'p', 'lead') + '</div>' : '') +
      '<h3 class="career-title"' + anim(3) + '>' + esc(D.careerTitle) + '</h3>' +
      '<ul class="career"' + anim(4) + '>' + D.career.map(function (c) { return '<li>' + inl(c) + '</li>'; }).join('') + '</ul>' +
      '</div></div></section>';
    var tiles = [];
    ORDER.forEach(function (key) {
      var c = CL[key];
      c.tabs.forEach(function (t) {
        var k = tiles.length + 1;
        tiles.push('<a class="ctile" href="' + c.file + (c.tabs.length > 1 ? '#' + t.id : '') + '" data-track="clinic" data-loc="home-' + t.id + '"' + anim(k) + '>' +
          media(t.cardImg, t.cardImgLabel, null, 'ctile-img') +
          '<span class="ctile-txt"><span class="ctile-no">' + two(k) + '</span><span class="ctile-name">' + esc(t.name) + '</span>' +
          '<span class="ctile-more">자세히 보기' + icon('right') + '</span></span></a>');
      });
    });
    var clinics = '<section class="ctiles-sec" id="clinics" aria-labelledby="clinics-title"><h2 class="sr-only" id="clinics-title">진료과목</h2>' +
      '<div class="ctiles ctiles--' + tiles.length + '">' + tiles.join('') + '</div></section>';
    var P = H.points;
    var E = H.equipment;
    var equipShown = (E && E.items ? E.items : []).filter(function (it) { return !!it.img; });
    var ptTabs = P.items.map(function (p, i) {
      var id = 'pt' + (i + 1);
      return '<button class="cs-tab' + (i ? '' : ' is-on') + '" type="button" role="tab" id="cs-tab-' + id + '" aria-controls="cs-card-' + id + '"' +
        ' aria-selected="' + (i ? 'false' : 'true') + '" tabindex="' + (i ? '-1' : '0') + '">' +
        '<span class="cs-no">' + two(i + 1) + '</span><span class="cs-name">' + esc(p.tab || p.title) + '</span><span class="cs-short">' + esc(p.short || p.tab || p.title) + '</span></button>';
    }).join('');
    var ptCards = P.items.map(function (p, i) {
      var id = 'pt' + (i + 1);
      return '<article class="cs-card' + (i ? '' : ' is-on') + '" role="tabpanel" id="cs-card-' + id + '" aria-labelledby="cs-tab-' + id + '"' + (i ? ' hidden' : '') + '>' +
        media(p.img, p.imgLabel, null, 'cs-img') +
        '<div class="cs-txt"><span class="cs-no">POINT ' + two(i + 1) + '</span><h3>' + inl(p.title) + '</h3><p class="cs-desc">' + inl(p.desc) + '</p>' +
        (p.link && E.show ? '<a class="btn btn--gold btn--lg" href="' + esc(p.link.href) + '">' + esc(p.link.label) + icon('down') + '</a>' : '') + '</div></article>';
    }).join('');
    var points = '<section class="cstory feat-sec" id="points" data-cstory><div class="cs-pin"><div class="cs-stage"><div class="container cs-grid">' +
      head('', esc(P.title), esc(P.accent), note(P.note)) +
      '<div class="cs-tabs" role="tablist" aria-label="진료의 특징"' + anim(1) + '>' + ptTabs + '</div>' +
      '<div class="cs-deck" data-cs-deck>' + ptCards + '</div>' +
      '<div class="cs-prog" aria-hidden="true"><span data-cs-label>POINT</span><span class="cs-bar"><i data-cs-bar></i></span>' +
      '<span class="cs-count" data-cs-count>01 / ' + two(P.items.length) + '</span></div>' +
      '</div></div></div>' +
      (E.show && equipShown.length
        ? '<div class="container equip-wrap" id="equipment"><div class="equip-head"' + anim(0) + '><h3 class="equip-title">' + esc(E.title) + '</h3>' + note(E.note) + '</div>' +
          '<div class="equip equip--n' + Math.min(equipShown.length, 5) + '">' + equipShown.map(function (it, i) {
            return '<figure class="equip-item"' + anim(i) + '>' + media(it.img, it.imgLabel, '4/3') + '<figcaption>' + inl(it.name) + '</figcaption></figure>';
          }).join('') + '</div></div>'
        : '') +
      '</section>';
    var tour = '<section class="tour on-dark" id="tour" data-tour><div class="tour-pin"><div class="tour-sticky">' +
      '<div class="container tour-top">' + head('', esc(S.name), '둘러보기') + '</div>' +
      '<div class="tour-strip" data-strip>' + H.gallery.map(function (g, i) {
        return '<figure class="tour-item' + (i === 0 ? ' is-active' : '') + '">' + media(g.img, g.label, '4/3') +
          '<figcaption><span>' + two(i + 1) + '</span>' + esc(g.label) + '</figcaption></figure>';
      }).join('') + '</div>' +
      '<div class="container tour-foot"><div class="tour-bar" aria-hidden="true"><i data-tour-bar></i></div></div>' +
      '</div></div></section>';
    var loc = locationSection('home');
    main.innerHTML = hero + doctor + clinics + points + tour + loc;
  }
  function renderPart(t, key, multi, idx) {
    var out = [];
    var hasCheck = !!(t.checklist && t.checklist.length);
    out.push('<section class="section intro"><div class="container narrow">' +
      (multi ? '<span class="en"' + anim(0) + '>' + esc(t.name) + '</span>' +
        '<h2 class="title title--center"' + anim(1) + '>' + inl(t.question) + '</h2>' : '') +
      (t.intro ? '<div' + anim(multi ? 2 : 0) + '>' + block(t.intro, 'p', multi ? 'lead' : 'lead intro-statement') + '</div>' : '') +
      (t.cardImg && !hasCheck ? '<div class="intro-img reveal"' + anim(3) + '>' + media(t.cardImg, t.cardImgLabel, '16/9') + '</div>' : '') +
      '</div></section>');
    if (hasCheck) {
      out.push('<section class="check-band on-dark"><div class="container check-grid">' +
        (t.cardImg ? '<div class="check-photo reveal"' + anim(0) + '>' + media(t.cardImg, t.cardImgLabel, null, 'check-img') + '</div>' : '') +
        '<div class="check-body"><h2 class="title"' + anim(1) + '>' + esc(t.checklistTitle || '이런 불편이 있으신가요?') + '</h2>' + note(t.checklistNote2) +
        '<ul class="check-list">' + t.checklist.map(function (c, i) { return '<li' + anim(i + 1) + '><span class="ck">' + icon('check') + '</span><span>' + inl(c) + '</span></li>'; }).join('') + '</ul>' +
        (t.checklistNote ? '<p class="check-note"' + anim(3) + '>' + esc(t.checklistNote) + '</p>' : '') +
        '</div></div></section>');
    }
    if (t.strengths && t.strengths.length) {
      var ns = t.strengths.length;
      out.push('<section class="section str-sec"><div class="container">' + head('', '강점과 차별점', '', '', 'head--center') +
        '<div class="str-cards str-cards--' + (ns === 3 ? 3 : 4) + '">' + t.strengths.map(function (x, i) {
          return '<div class="str-card"' + anim(i) + '><span class="str-no">' + two(i + 1) + '</span><h3>' + inl(x.title) + '</h3>' + (x.body ? '<p>' + inl(x.body) + '</p>' : '') + '</div>';
        }).join('') + '</div></div></section>');
    }
    if (t.methods && t.methods.length) {
      out.push('<section class="section section--gray"><div class="container">' +
        head('', esc(t.methodsTitle || '진료 방법'), '', note(t.methodsNote)) +
        (t.methodsLead ? '<div' + anim(1) + '>' + block(t.methodsLead, 'p', 'lead methods-lead') + '</div>' : '') +
        '<div class="methods">' + t.methods.map(function (m, i) {
          var name = '<h3 class="method-name">' + inl(m.name) + '</h3>';
          return '<div class="method"' + anim(i) + '>' +
            (m.img ? '<div class="method-photo">' + media(m.img, m.imgLabel || m.name, '3/2', 'method-img') + '<span class="method-no">' + two(i + 1) + '</span>' + name + '</div>' : '') +
            '<div class="method-body">' + (m.img ? '' : name) + (m.desc ? block(m.desc) : '') + (m.more ? '<p class="method-more">' + inl(m.more) + '</p>' : '') + '</div></div>';
        }).join('') + '</div>' +
        (t.methodsFoot ? '<p class="methods-foot"' + anim(2) + '>' + inl(t.methodsFoot) + '</p>' : '') + '</div></section>');
    }
    if (t.note) {
      out.push('<section class="note-band on-dark"><div class="container">' +
        '<div class="note-hero"' + anim(0) + '>' + media(t.noteImg || t.cardImg, t.noteImgLabel || t.cardImgLabel, '', 'note-hero-img') +
        '<div class="note-hero-tx"><h2 class="title">' + esc(t.note.title) + '</h2>' +
        t.note.items.map(function (x) { return '<p>' + inl(x) + '</p>'; }).join('') + '</div></div></div></section>');
    }
    if (t.steps && t.steps.length && t.steps.some(function (x) { return parse(x).tag !== 'ex'; })) {
      out.push('<section class="section' + (t.note ? '' : ' section--gray') + '"><div class="container">' +
        head('', '진료 순서', '', note(t.stepsNote), 'head--center') +
        '<ol class="steps">' + t.steps.map(function (x, i) { return '<li' + anim(i) + '><span class="no">STEP ' + two(i + 1) + '</span><span class="st">' + inl(x) + '</span></li>'; }).join('') + '</ol></div></section>');
    }
    return out.join('');
  }
  function renderClinic(main, key) {
    var c = CL[key];
    var multi = c.tabs.length > 1;
    var first = c.tabs[0];
    var heroTitle = multi ? c.title : first.question;
    var copies = (Array.isArray(c.heroCopy) ? c.heroCopy : [c.heroCopy]).filter(function (x) { return x && parse(x).text !== parse(heroTitle).text; });
    var hero = '<section class="c-hero">' + media(c.heroImg, c.heroImgLabel, null, 'hero-img') +
      '<div class="hero-over"><div class="container"><div class="c-hero-text">' +
      '<span class="en c-hero-en">' + esc(c.title) + '</span>' +
      '<h1 class="c-hero-title">' + inl(heroTitle) + '</h1>' +
      copies.map(function (x) { return block(x, 'p', 'c-hero-sub'); }).join('') + '</div></div></div></section>';
    var jump = multi
      ? '<nav class="jumpbar" aria-label="' + esc(c.title) + ' 바로가기"><div class="container">' +
        c.tabs.map(function (t) { return '<a href="#' + t.id + '" data-jump="' + t.id + '">' + esc(t.name) + '</a>'; }).join('') + '</div></nav>'
      : '';
    var parts = c.tabs.map(function (t, i) {
      return '<div class="part" id="' + t.id + '">' +
        (multi ? '<div class="part-head on-dark"><div class="container"><span class="en">' + two(i + 1) + '</span><h2 class="part-title">' + esc(t.name) + '</h2></div></div>' +
          (t.img ? '<div class="part-img">' + media(t.img, t.imgLabel, '16/6') + '</div>' : '') : '') +
        renderPart(t, key, multi, i) + '</div>';
    }).join('');
    var cta = '<section class="section cta-sec"><div class="container"><div class="cta on-dark">' + media(c.heroImg, '', null, 'cta-img') + '<div class="cta-inner">' +
      '<h2 class="title title--big"' + anim(0) + '><span class="t1">진료 예약 · 상담</span><span class="t2">' + esc(c.title) + '</span></h2>' +
      '<p' + anim(1) + '>네이버 예약, 전화, 카카오톡으로 예약 · 상담하실 수 있습니다.</p>' +
      '<div class="btn-row"' + anim(2) + '><a class="btn btn--primary btn--lg" ' + bookingAttrs('clinic-' + key) + '>' + icon('cal') + '네이버 예약하기</a>' +
      '<a class="btn btn--tel btn--lg" ' + telAttrs('clinic-' + key) + '>' + icon('phone') + '전화 상담</a>' + kakaoButton('clinic-' + key) + '</div>' +
      '</div></div></div></section>';
    var hours = locationSection('clinic-' + key);
    main.innerHTML = hero + jump + parts + cta + hours;
  }
  function renderLegal(main, which) {
    var body;
    if (which === 'privacy') {
      var PV = C.privacy || {};
      var pvList = function (arr, tagName) { return '<' + tagName + ' class="pp-list">' + arr.map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</' + tagName + '>'; };
      var pvHtml = (PV.sections && PV.sections.length)
        ? (PV.intro ? block(PV.intro, 'p', 'pp-intro') : '') + PV.sections.map(function (s) {
          return '<div class="pp-sec"><h2 class="policy-sub">' + esc(s.h) + '</h2>' +
            [].concat(s.p || []).map(function (x) { return block(x); }).join('') +
            (s.list ? pvList(s.list, 'ol') : '') + (s.bullets ? pvList(s.bullets, 'ul') : '') +
            (s.table ? '<div class="table-scroll"><table class="nonpay nonpay--s"><thead><tr>' + s.table.head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
              s.table.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + inl(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '') +
            '</div>';
        }).join('')
        : block('[자료 대기] 오픈 전에 병원 정보(개인정보 보호책임자 등)를 받아 작성해 게시합니다.');
      body = '<section id="privacy">' + pvHtml + '</section>';
    } else {
      var cols = ['분류', '항목', '구분', '비용', '최저비용', '최고비용', '치료재료대 포함 여부', '약제비 포함 여부', '특이사항'];
      var row = function (n) { return '<tr><td>' + inl('[자료 대기] 분류') + '</td><td>' + inl('[자료 대기] 항목 ' + n) + '</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>'; };
      var NP = C.nonpay || {};
      var npItems = (NP.items || []).filter(function (r) { return r && (r.name || r.cat); });
      var npCerts = (NP.certs || []).filter(function (r) { return r && r.name; });
      var td = function (v) { return v ? '<td>' + esc(v) + '</td>' : '<td class="is-empty">—</td>'; };
      var KEYS = ['cat', 'name', 'kind', 'price', 'min', 'max', 'material', 'drug', 'note'];
      var show = KEYS.map(function (k, i) { return !npItems.length || i < 2 || k === 'price' || npItems.some(function (r) { return r[k]; }); });
      cols = cols.filter(function (c, i) { return show[i]; });
      var npRows = npItems.length ? npItems.map(function (r, j) {
        var first = !j || r.cat !== npItems[j - 1].cat, span = 1;
        if (first) { while (npItems[j + span] && npItems[j + span].cat === r.cat) { span++; } }
        return '<tr' + (first ? ' class="np-group"' : '') + '>' + KEYS.map(function (k, i) {
          if (!show[i]) { return ''; }
          if (k === 'cat') { return first ? '<th scope="rowgroup"' + (span > 1 ? ' rowspan="' + span + '"' : '') + '>' + esc(r.cat || '') + '</th>' : ''; }
          if (k === 'price') { return '<td class="np-price">' + (r.price ? esc(r.price) : '—') + '</td>'; }
          return td(r[k]);
        }).join('') + '</tr>';
      }).join('') : row(1) + row(2);
      var certRows = npCerts.length ? npCerts.map(function (r) { return '<tr>' + td(r.name) + td(r.price) + td(r.note) + '</tr>'; }).join('') : '<tr><td>' + inl('[자료 대기] 진단서 등') + '</td><td>—</td><td>—</td></tr>';
      body = '<section id="nonpay">' +
        (npItems.length ? '' : block('[자료 대기] 병원에서 쓰시는 비급여 진료비 목록을 받아 아래 표에 게시합니다.')) +
        note('[확인 필요] 고시 원문(보건복지부고시 제2023-192호) 재확인 — 첫 화면 찾기 쉬운 곳에 링크(맨 아래 「비급여 진료비 안내」), 항목이 많으면 검색 기능') +
        '<div class="table-scroll"><table class="nonpay' + (cols.length <= 6 ? ' nonpay--fit' : '') + '"><thead><tr>' + cols.map(function (c) { return '<th scope="col">' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + npRows + '</tbody></table></div>' +
        '<p class="help">최종변경일: ' + (NP.date ? esc(NP.date) : inl('[자료 대기] 목록을 받으면 적습니다')) + '</p>' +
        '<h2 class="policy-sub">제증명수수료</h2><div class="table-scroll"><table class="nonpay nonpay--s"><thead><tr><th scope="col">항목</th><th scope="col">비용</th><th scope="col">특이사항</th></tr></thead><tbody>' +
        certRows + '</tbody></table></div></section>';
    }
    main.innerHTML = '<section class="section policy"><div class="container">' +
      head('', which === 'privacy' ? '개인정보처리방침' : '비급여 진료비 안내', '', '', 'head--page', 'h1') + body + '</div></section>';
  }
  function jumpTo(y) {
    var prev = ROOT.style.scrollBehavior;
    ROOT.style.scrollBehavior = 'auto';
    window.scrollTo(0, Math.max(0, y));
    ROOT.style.scrollBehavior = prev;
  }
  function initMapImage() {
    var link = document.querySelector('[data-map-img]');
    if (!link || !S.mapKeyId || !S.mapLat || !S.mapLng) { return; }
    var host = location.hostname;
    if (!host || host === 'localhost' || host === '[::1]' || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) { return; }
    var img = link.querySelector('img');
    var fallback = document.querySelector('[data-map-fallback]');
    var done = false, timer = null;
    function fail() { done = true; clearTimeout(timer); }
    function show() {
      if (done) { return; }
      done = true; clearTimeout(timer);
      if (!img.naturalWidth) { return; }
      link.hidden = false;
      if (fallback) { fallback.hidden = true; }
    }
    function size() {
      var w = link.parentNode.clientWidth || 600;
      var h = window.matchMedia('(min-width: 1024px)').matches ? Math.max(460, fallback ? fallback.offsetHeight : 0) : (window.matchMedia('(max-width: 640px)').matches ? 260 : 340);
      return [Math.max(200, Math.min(1024, Math.round(w))), Math.max(200, Math.min(1024, Math.round(h)))];
    }
    function load() {
      var wh = size();
      img.onload = show;
      img.onerror = fail;
      timer = setTimeout(fail, 10000);
      img.width = wh[0]; img.height = wh[1];
      img.src = 'https://maps.apigw.ntruss.com/map-static/v2/raster-cors?w=' + wh[0] + '&h=' + wh[1] + '&scale=2&level=' + (S.mapLevel || 16) +
        '&center=' + (S.mapCenterLng || S.mapLng) + ',' + (S.mapCenterLat || S.mapLat) +
        '&markers=type:d|size:mid|color:0x44523A|pos:' + S.mapLng + '%20' + S.mapLat +
        '&X-NCP-APIGW-API-KEY-ID=' + encodeURIComponent(S.mapKeyId);
    }
    if (!('IntersectionObserver' in window)) { load(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (en) { return en.isIntersecting; })) { io.disconnect(); load(); }
    }, { rootMargin: '400px 0px' });
    io.observe(link.parentNode);
  }
  function initAnim() {
    if (!ROOT.classList.contains('js-anim')) { return; }
    var els = document.querySelectorAll('[data-anim]');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
    setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll('[data-anim]:not(.is-in)'), function (el) {
      var r = el.getBoundingClientRect(); if (r.top < window.innerHeight) { el.classList.add('is-in'); }
    }); }, 1500);
  }
  function initHero() {
    var hero = document.querySelector('[data-hero]');
    if (!hero) { return; }
    var slides = hero.querySelectorAll('[data-slide]');
    slides[0].classList.add('is-on');
    if (slides.length < 2) { return; }
    var cur = 0, timer = null, paused = REDUCED;
    var curEl = hero.querySelector('[data-cur]');
    function show(i) {
      slides[cur].hidden = true; slides[cur].classList.remove('is-on');
      cur = (i + slides.length) % slides.length;
      slides[cur].hidden = false;
      void slides[cur].offsetWidth;
      slides[cur].classList.add('is-on');
      curEl.textContent = two(cur + 1);
      runProg();
    }
    var prog = hero.querySelector('[data-prog]');
    function runProg() { if (!prog) { return; } prog.classList.remove('run'); void prog.offsetWidth; if (!paused) { prog.classList.add('run'); } }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() { stop(); runProg(); if (!paused) { timer = setInterval(function () { show(cur + 1); }, 6000); } }
    function hold(on) { if (REDUCED) { return; } paused = on; if (on) { stop(); if (prog) { prog.classList.remove('run'); } } else { start(); } }
    hero.addEventListener('mouseenter', function () { hold(true); });
    hero.addEventListener('mouseleave', function () { hold(false); });
    hero.addEventListener('focusin', function () { hold(true); });
    hero.addEventListener('focusout', function () { hold(false); });
    start();
  }
  function initTourPin() {
    var sec = document.querySelector('[data-tour]');
    if (!sec) { return; }
    var pin = sec.querySelector('.tour-pin');
    var sticky = sec.querySelector('.tour-sticky');
    var strip = sec.querySelector('[data-strip]');
    var items = Array.prototype.slice.call(strip.querySelectorAll('.tour-item'));
    var curEl = sec.querySelector('[data-tour-cur]');
    var bar = sec.querySelector('[data-tour-bar]');
    var enabled = !REDUCED;
    var shift = 0, total = 0, active = 0;
    function stickyTop() { return parseInt(getComputedStyle(ROOT).getPropertyValue('--sticky-top'), 10) || 0; }
    function setActive(i) {
      if (i === active && items[i].classList.contains('is-active')) { return; }
      active = i;
      items.forEach(function (it, k) { it.classList.toggle('is-active', k === i); });
      if (curEl) { curEl.textContent = two(i + 1); }
    }
    function layout() {
      if (!enabled) { sec.classList.remove('is-pinned'); pin.style.height = ''; strip.style.transform = ''; return; }
      sec.classList.add('is-pinned');
      strip.style.transform = 'translate3d(0,0,0)';
      shift = Math.max(0, strip.scrollWidth - strip.clientWidth);
      pin.style.height = (sticky.offsetHeight + shift) + 'px';
      total = pin.offsetHeight - sticky.offsetHeight;
      update();
    }
    function update() {
      if (!enabled) { return; }
      var r = pin.getBoundingClientRect();
      var p = total > 0 ? Math.min(1, Math.max(0, (stickyTop() - r.top) / total)) : 0;
      strip.style.transform = 'translate3d(' + (-p * shift).toFixed(1) + 'px,0,0)';
      if (bar) { bar.style.width = (p * 100).toFixed(1) + '%'; }
      setActive(Math.round(p * (items.length - 1)));
    }
    var ticking = false;
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); } }, { passive: true });
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    layout();
    function go(dir) {
      if (enabled && total > 0) {
        var next = Math.min(items.length - 1, Math.max(0, active + dir));
        var top = pin.getBoundingClientRect().top + window.pageYOffset - stickyTop();
        window.scrollTo({ top: top + total * (next / (items.length - 1)) + 1, behavior: 'smooth' });
      } else {
        strip.scrollBy({ left: dir * strip.clientWidth * 0.8, behavior: REDUCED ? 'auto' : 'smooth' });
      }
    }
    var pv = sec.querySelector('[data-strip-prev]'), nx = sec.querySelector('[data-strip-next]');
    if (pv) { pv.addEventListener('click', function () { go(-1); }); }
    if (nx) { nx.addEventListener('click', function () { go(1); }); }
  }
  function initStories() { Array.prototype.forEach.call(document.querySelectorAll('[data-cstory]'), setupStory); }
  function setupStory(sec) {
    var pin = sec.querySelector('.cs-pin');
    var stage = sec.querySelector('.cs-stage');
    var deck = sec.querySelector('[data-cs-deck]');
    var tabsBox = sec.querySelector('.cs-tabs');
    var tabs = Array.prototype.slice.call(sec.querySelectorAll('.cs-tab'));
    var cards = Array.prototype.slice.call(sec.querySelectorAll('.cs-card'));
    var bar = sec.querySelector('[data-cs-bar]');
    var count = sec.querySelector('[data-cs-count]');
    var label = sec.querySelector('[data-cs-label]');
    var staticLabel = label.textContent;
    var n = cards.length;
    var HOLD = 0.86;
    var mode = '', total = 0, step = 0, active = 0, ticking = false;
    var mqPc = window.matchMedia ? window.matchMedia('(min-width: 1024px)') : null;
    var mqTall = window.matchMedia ? window.matchMedia('(min-height: 600px)') : null;
    function clamp(v) { return Math.max(0, Math.min(1, v)); }
    function stickyTop() { return parseInt(getComputedStyle(ROOT).getPropertyValue('--sticky-top'), 10) || 0; }
    function scrolling() { return mode === 'story' || mode === 'mstory'; }
    function setActive(i, dir) {
      var changed = i !== active;
      active = i;
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      cards.forEach(function (c, k) {
        var on = k === i, shown = mode === 'stack' || on;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-hidden', String(!shown));
        Array.prototype.forEach.call(c.querySelectorAll('a'), function (a) { a.tabIndex = shown ? 0 : -1; });
        if (mode === 'tabs') {
          c.hidden = !on;
          c.classList.remove('is-enter', 'is-enter-back');
          if (on && changed && dir) { void c.offsetWidth; c.classList.add(dir > 0 ? 'is-enter' : 'is-enter-back'); }
        }
      });
      count.textContent = two(i + 1) + ' / ' + two(n);
      if (mode === 'tabs') {
        bar.style.transform = 'scaleX(' + ((i + 1) / n).toFixed(3) + ')';
        if (changed && tabsBox.scrollWidth > tabsBox.clientWidth + 2) {
          var t = tabs[i];
          tabsBox.scrollTo({ left: t.offsetLeft - (tabsBox.clientWidth - t.offsetWidth) / 2, behavior: REDUCED ? 'auto' : 'smooth' });
        }
      }
    }
    function update() {
      if (!scrolling()) { return; }
      var p = total > 0 ? clamp((stickyTop() - pin.getBoundingClientRect().top) / total) : 0;
      var phase = n > 1 ? Math.min(n - 1, (p / HOLD) * (n - 1)) : 0;
      if (mode === 'mstory') {
        deck.style.transform = 'translate3d(' + (-phase * step).toFixed(1) + 'px,0,0)';
      } else {
        var W = deck.clientWidth, Hd = deck.clientHeight;
        cards.forEach(function (c, i) {
          var rel = i - phase, x, y, r, s, o;
          if (rel >= 0) {
            var d = Math.min(rel, 3);
            x = d * 24; y = d * 12; r = d * 2.2; s = 1 - d * 0.045; o = rel > 2 ? Math.max(0, 3 - rel) : 1;
          } else {
            var l = Math.min(1, -rel);
            x = -l * W * 0.16; y = -l * Hd * 1.02; r = -l * 9; s = 1 - l * 0.06; o = 1 - l;
          }
          c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + r.toFixed(2) + 'deg) scale(' + s.toFixed(4) + ')';
          c.style.opacity = o.toFixed(3);
          c.style.zIndex = String(n - i);
        });
      }
      bar.style.transform = 'scaleX(' + Math.max(0.02, p).toFixed(4) + ')';
      var next = Math.min(n - 1, Math.round(phase));
      if (next !== active) { setActive(next, 0); }
    }
    function measure() {
      var pc = !!mqPc && mqPc.matches;
      var want = pc ? (!REDUCED && (!mqTall || mqTall.matches) ? 'story' : 'tabs') : (REDUCED ? 'stack' : 'mstory');
      if (want !== mode) {
        mode = want;
        sec.classList.toggle('is-story', mode === 'story');
        sec.classList.toggle('is-mstory', mode === 'mstory');
        sec.classList.toggle('is-stack', mode === 'stack');
        pin.style.height = '';
        deck.style.transform = '';
        cards.forEach(function (c, k) { c.style.transform = ''; c.style.opacity = ''; c.style.zIndex = ''; c.hidden = mode === 'tabs' ? k !== active : false; });
      }
      label.textContent = mode === 'story' ? 'SCROLL' : staticLabel;
      if (mode === 'story') {
        total = Math.round((n - 1) * Math.max(300, window.innerHeight * 0.48) / HOLD);
        pin.style.height = (stage.offsetHeight + total) + 'px';
        update();
      } else if (mode === 'mstory') {
        step = cards[0].offsetWidth + (parseFloat(getComputedStyle(deck).columnGap) || 16);
        total = Math.round((n - 1) * step / HOLD);
        pin.style.height = (stage.offsetHeight + total) + 'px';
        setActive(active, 0);
        update();
      } else {
        setActive(active, 0);
      }
    }
    function go(i, focus) {
      i = Math.max(0, Math.min(n - 1, i));
      if (focus) { tabs[i].focus({ preventScroll: true }); }
      if (scrolling()) {
        var top = pin.getBoundingClientRect().top + window.pageYOffset - stickyTop();
        window.scrollTo({ top: Math.round(top + total * HOLD * (n > 1 ? i / (n - 1) : 0)) + 2, behavior: REDUCED ? 'auto' : 'smooth' });
      } else if (i !== active) {
        setActive(i, i > active ? 1 : -1);
      }
    }
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { go(i, false); }); });
    tabsBox.addEventListener('keydown', function (e) {
      var i = active;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { i++; }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { i--; }
      else if (e.key === 'Home') { i = 0; }
      else if (e.key === 'End') { i = n - 1; }
      else { return; }
      e.preventDefault();
      go(i, true);
    });
    var sx = 0, sy = 0;
    deck.addEventListener('touchstart', function (e) { if (mode !== 'tabs') { return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    deck.addEventListener('touchend', function (e) {
      if (mode !== 'tabs') { return; }
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) { go(active + (dx < 0 ? 1 : -1), false); }
    }, { passive: true });
    window.addEventListener('scroll', function () { if (scrolling() && !ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); } }, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    measure();
  }
  function initTileLight() {
    var tiles = Array.prototype.slice.call(document.querySelectorAll('.ctile'));
    if (!tiles.length || !window.matchMedia || !window.matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) { return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-lit', en.isIntersecting); });
    }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });
    tiles.forEach(function (t) { io.observe(t); });
  }
  function initSnav() {
    var ul = document.querySelector('.snav ul');
    var cur = ul && ul.querySelector('a[aria-current="page"]');
    if (!cur) { return; }
    var li = cur.parentNode;
    if (li.offsetLeft + li.offsetWidth > ul.clientWidth - 24) { ul.scrollLeft = Math.max(0, li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2); }
  }
  function initHeader() {
    var head = document.querySelector('.site-header');
    if (!head) { return; }
    var hero = document.querySelector('.hero[data-hero], .c-hero');
    if (hero) { ROOT.classList.add('has-overlay-head'); }
    var DARK = '.hero, .c-hero, .ctiles-sec, .on-dark, .site-footer';
    var ticking = false;
    function update() {
      ticking = false;
      var hb = head.getBoundingClientRect();
      var glass = !hero || hero.getBoundingClientRect().top < hb.top - 24;
      var el = document.elementFromPoint(20, Math.max(0, Math.min(window.innerHeight - 1, hb.bottom + 1)));
      ROOT.classList.toggle('head-glass', glass);
      ROOT.classList.toggle('head-light', glass && !!el && !el.closest(DARK));
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
  function sizeHero() {
    var hero = document.querySelector('.hero[data-hero], .c-hero');
    if (!hero) { return; }
    ROOT.style.setProperty('--hero-top', Math.max(0, Math.round(hero.getBoundingClientRect().top + window.pageYOffset)) + 'px');
  }
  function initParallax() {
    if (REDUCED) { return; }
    var imgs = Array.prototype.slice.call(document.querySelectorAll('.c-hero .hero-img img, .cta-img img'));
    if (!imgs.length) { return; }
    var ticking = false;
    function run() {
      ticking = false;
      var vh = window.innerHeight;
      imgs.forEach(function (img) {
        var box = img.parentNode.getBoundingClientRect();
        if (!box.height || box.bottom < 0 || box.top > vh) { return; }
        var off = (box.top + box.height / 2 - vh / 2) * -0.1;
        img.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0) scale(1.12)';
      });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    window.addEventListener('resize', run);
    run();
  }
  function initJump() {
    var bar = document.querySelector('.jumpbar');
    if (!bar) { return; }
    ROOT.classList.add('has-jump');
    var links = Array.prototype.slice.call(bar.querySelectorAll('[data-jump]'));
    function mark(id) {
      links.forEach(function (a) {
        var on = a.getAttribute('data-jump') === id;
        a.classList.toggle('is-on', on);
        if (on) { a.setAttribute('aria-current', 'location'); } else { a.removeAttribute('aria-current'); }
      });
    }
    mark(links[0].getAttribute('data-jump'));
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) { entries.forEach(function (en) { if (en.isIntersecting) { mark(en.target.id); } }); }, { rootMargin: '-35% 0px -60% 0px' });
      links.forEach(function (a) { var el = document.getElementById(a.getAttribute('data-jump')); if (el) { io.observe(el); } });
    }
  }
  function initInquiry() {
    var toggle = document.querySelector('[data-inq-toggle]');
    var form = document.getElementById('inq-form');
    if (!toggle || !form) { return; }
    var done = form.parentNode.querySelector('.form-done');
    var msg = form.querySelector('.form-msg');
    toggle.addEventListener('click', function () {
      var open = form.hidden;
      form.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) { form.querySelector('input').focus(); }
    });
    if (location.hash === '#inquiry') { form.hidden = false; toggle.setAttribute('aria-expanded', 'true'); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var missing = [], first = null;
      Array.prototype.forEach.call(form.querySelectorAll('[required]'), function (el) {
        var ok = el.type === 'checkbox' ? el.checked : el.value.trim() !== '';
        el.setAttribute('aria-invalid', String(!ok));
        if (!ok) {
          var lb = form.querySelector('label[for="' + el.id + '"]');
          missing.push(el.type === 'checkbox' ? (el.id === 'inq-agree2' ? '민감정보 동의' : '개인정보 동의') : (lb ? lb.firstChild.textContent : el.name));
          if (!first) { first = el; }
        }
      });
      if (missing.length) { msg.textContent = '빠진 칸을 채워 주세요: ' + missing.join(', '); first.focus(); return; }
      msg.textContent = '';
      form.hidden = true; toggle.hidden = true; done.hidden = false;
      track('inquiry', 'submit');
    });
  }
  function initPopup() {
    var all = (C.popups || []).filter(Boolean);
    if (!all.length) { return; }
    var demo = QS.has('popup'), force = QS.has('force'), d = ymd();
    var mobile = window.matchMedia && window.matchMedia('(max-width: 1199px)').matches;
    var list = all.filter(function (p) {
      if (p.demo) { return demo; }
      if (p.on === false) { return false; }
      if (p.start && d < p.start) { return false; }
      if (p.end && d > p.end) { return false; }
      if (p.where === 'home' && PAGE !== 'home') { return false; }
      var dv = p.devices || {};
      if (mobile ? dv.mobile === false : dv.pc === false) { return false; }
      try { if (!force && localStorage.getItem('popup-hide-' + p.id) === d) { return false; } } catch (err) {   }
      return true;
    }).slice(0, 3);
    if (!list.length) { return; }
    var html = list.map(function (p) {
      var title = parse(p.title).text;
      var linkAttrs = p.link ? ' href="' + esc(p.link) + '" data-track="popup" data-loc="popup-' + esc(p.id) + '" data-pop' : '';
      var inner = p.type === 'image' && p.img
        ? (p.link ? '<a class="popup-img"' + linkAttrs + '><img src="' + esc(p.img) + '" alt="' + esc(title) + '"></a>' : '<div class="popup-img"><img src="' + esc(p.img) + '" alt="' + esc(title) + '"></div>')
        : '<div class="popup-body"><h2>' + inl(p.title) + '</h2>' + (p.body ? '<p>' + esc(parse(p.body).text).replace(/\n/g, '<br>') + '</p>' : '') +
          (p.link ? '<a class="btn btn--primary popup-link"' + linkAttrs + '>자세히 보기</a>' : '') + '</div>';
      return '<div class="popup" role="dialog" aria-modal="true" aria-label="' + esc(title) + '" data-id="' + esc(p.id) + '">' +
        '<button class="popup-x" type="button" data-close aria-label="닫기">' + icon('x') + '</button>' + inner +
        '<div class="popup-foot"><button type="button" data-today>오늘 하루 보지 않기</button><button type="button" data-close>닫기</button></div></div>';
    }).join('');
    document.body.insertAdjacentHTML('beforeend', '<div class="popup-wrap' + (list.length > 1 ? ' popup-wrap--multi' : '') + '">' + html + '</div>');
    var wrap = document.querySelector('.popup-wrap');
    function closeOne(box) {
      box.remove();
      var rest = wrap.querySelector('.popup:last-child [data-close]');
      if (rest) { rest.focus(); } else { wrap.remove(); }
    }
    wrap.addEventListener('click', function (e) {
      var box = e.target.closest('.popup');
      if (!box) { return; }
      if (e.target.closest('[data-close]')) { closeOne(box); }
      else if (e.target.closest('[data-today]')) { try { localStorage.setItem('popup-hide-' + box.getAttribute('data-id'), d); } catch (err) {   } closeOne(box); }
      else if (e.target.closest('[data-pop]')) { statPopup(box.getAttribute('data-id')); }
    });
    var first = wrap.querySelector('.popup:last-child .popup-foot [data-close]');
    if (first) { first.focus(); }
  }
  var STAT_KEY = '365_admin_stats';
  function statBump(fn) {
    try {
      var st = JSON.parse(localStorage.getItem(STAT_KEY) || '{}') || {};
      st.days = st.days || {};
      var day = st.days[ymd()] = st.days[ymd()] || { pv: 0, vis: 0, ev: {}, pop: {} };
      day.ev = day.ev || {}; day.pop = day.pop || {};
      fn(day);
      localStorage.setItem(STAT_KEY, JSON.stringify(st));
    } catch (err) {   }
  }
  function beacon(o) {
    try {
      var body = JSON.stringify(o);
      if (navigator.sendBeacon) { navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' })); }
      else { fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }); }
    } catch (err) {   }
  }
  function statPopup(id) {
    if (SERVER) { beacon({ k: 'pop', id: id }); return; }
    statBump(function (day) { var p = day.pop[id] = day.pop[id] || { c: 0 }; p.c = (p.c || 0) + 1; });
  }
  function statPage() {
    if (SERVER) {
      var nv = false;
      try { var today = ymd(); nv = localStorage.getItem('365_vday') !== today; localStorage.setItem('365_vday', today); } catch (err) { nv = false; }
      beacon({ k: 'pv', nv: nv });
      return;
    }
    statBump(function (day) {
      day.pv = (day.pv || 0) + 1;
      var first = true;
      try { first = !sessionStorage.getItem('365_vis'); sessionStorage.setItem('365_vis', '1'); } catch (err) {   }
      if (first) { day.vis = (day.vis || 0) + 1; }
    });
  }
  var EVENT_NAME = { reserve: '네이버 예약', call: '전화', map: '오시는 길', kakao: '카카오톡', blog: '블로그', clinic: '진료과목 카드', banner: '배너', popup: '팝업', inquiry: '문의 접수' };
  window.__stats = [];
  function track(ev, loc) {
    var rec = { event: ev, loc: loc || '', page: PAGE, time: new Date().toISOString() };
    window.__stats.push(rec);
    if (SERVER) { beacon({ k: 'ev', ev: ev }); } else { statBump(function (day) { day.ev[ev] = (day.ev[ev] || 0) + 1; }); }
    if (window.console && console.info) { console.info('[통계 자리]', rec.event, rec.loc, rec.page); }
    if (DEBUG) { toast('통계: ' + (EVENT_NAME[ev] || ev) + ' · ' + (loc || '')); }
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-track]');
    if (el) { track(el.getAttribute('data-track'), el.getAttribute('data-loc')); }
    var bk = e.target.closest('a[data-link="booking"]');
    if (bk && !S.bookingUrl) { e.preventDefault(); if (!DEBUG) { toast('네이버 예약 링크를 받으면 연결됩니다 (자료 대기)'); } }
  });
  var PRE = ROOT.getAttribute('data-pre');
  renderHeader();
  var main = document.getElementById('main');
  if (main && PRE !== ymd()) {
    if (PAGE === 'home') { renderHome(main); }
    else if (PAGE === 'nonpay' || PAGE === 'privacy') { renderLegal(main, PAGE); }
    else if (PAGE === 'policy') { renderLegal(main, 'nonpay'); }
    else if (CL[PAGE]) { renderClinic(main, PAGE); }
  }
  renderFooter();
  if (window.PRERENDER) { return; }
  renderMobileNav();
  renderQuickMenus();
  initHeader();
  sizeHero();
  window.addEventListener('resize', sizeHero);
  initHero();
  initStories();
  initSnav();
  initTileLight();
  initTourPin();
  initParallax();
  initJump();
  initInquiry();
  initPopup();
  initMapImage();
  statPage();
  initAnim();
  if (location.hash) {
    var target = document.getElementById(location.hash.slice(1));
    if (target) {
      setTimeout(function () {
        jumpTo(target.getBoundingClientRect().top + window.pageYOffset - (parseFloat(getComputedStyle(ROOT).scrollPaddingTop) || 0) - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0));
      }, 0);
    }
  }
  if (QS.has('y')) { setTimeout(function () { jumpTo(parseInt(QS.get('y'), 10) || 0); }, 60); }
})();
