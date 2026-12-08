(function () {
  'use strict';
  var D = window.CONTENT;
  var root = document.getElementById('adm-root');
  if (!root) { return; }
  if (!D) { root.textContent = '내용 파일(content.js)을 불러오지 못했습니다.'; return; }
  var KEY = '365_admin_overrides';
  var STAT = '365_admin_stats';
  var MAX_POP_ON = 3, MAX_BANNERS = 5, MAX_GALLERY = 12, MAX_EQUIP = 8;
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function untag(s) { return String(s == null ? '' : s).replace(/^\[(예시|확인 필요|제안|자료 대기)\]\s*/, ''); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(t, src) {
    Object.keys(src || {}).forEach(function (k) {
      var v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) { merge(t[k], v); }
      else { t[k] = v; }
    });
    return t;
  }
  var SERVER = !!window.SERVER_MODE;
  var OVC = SERVER ? clone(window.CONTENT_OVERRIDES || {}) : null;
  var STC = null;
  var ME = null;
  function getOv() {
    if (SERVER) { return clone(OVC || {}); }
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function setOv(ov) { try { localStorage.setItem(KEY, JSON.stringify(ov)); return true; } catch (e) { return false; } }
  function cur() { return merge(clone(D), getOv()); }
  function readStats() {
    if (SERVER) { return STC || {}; }
    try { return JSON.parse(localStorage.getItem(STAT) || '{}') || {}; } catch (e) { return {}; }
  }
  var API_ERR = { wrong: '아이디 또는 비밀번호가 맞지 않습니다.', locked: '비밀번호를 여러 번 틀려 잠시 잠겼습니다. 10분 뒤 다시 시도해 주세요.',
    old: '현재 비밀번호가 맞지 않습니다.', weak: '새 비밀번호는 8자 이상, 지금과 다르게 정해 주세요.', 'change-password': '비밀번호를 먼저 바꿔 주세요.',
    login: '다시 로그인해 주세요.', size: '사진 용량이 너무 큽니다.', type: '이미지 파일만 등록할 수 있습니다.', busy: '잠시 뒤 다시 시도해 주세요.' };
  function api(method, url, body) {
    var h = { 'X-365-Admin': '1' };
    if (body !== undefined) { h['Content-Type'] = 'application/json'; }
    return fetch(url, { method: method, credentials: 'same-origin', headers: h, body: body !== undefined ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401 && url !== '/api/login') { ME = null; location.hash = '#login'; }
          if (!r.ok || j.ok === false) { var e = new Error(API_ERR[j.error] || '저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'); e.code = j.error; throw e; }
          return j;
        });
      });
  }
  function loadServerData() {
    return Promise.all([
      api('GET', '/api/overrides').then(function (j) { OVC = j.overrides || {}; }),
      api('GET', '/api/stats?days=31').then(function (j) { STC = { days: j.days || {} }; })
    ]);
  }
  function uploadDataUrls(o) {
    var jobs = [];
    (function walk(x) {
      Object.keys(x).forEach(function (k) {
        var v = x[k];
        if (typeof v === 'string' && /^data:image\//.test(v)) { jobs.push([x, k, v]); } else if (v && typeof v === 'object') { walk(v); }
      });
    })(o);
    return Promise.all(jobs.map(function (j) { return api('POST', '/api/upload', { dataUrl: j[2] }).then(function (r) { j[0][j[1]] = r.url; }); })).then(function () { return o; });
  }
  function saveServer(ov) {
    return uploadDataUrls(ov).then(function (o) { return api('PUT', '/api/overrides', { overrides: o }).then(function () { OVC = clone(o); }); });
  }
  function pic(p) { return !p ? '' : (/^(data:|https?:|\/)/.test(p) ? p : '../' + p); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(dt) { dt = dt || new Date(); return dt.getFullYear() + '-' + two(dt.getMonth() + 1) + '-' + two(dt.getDate()); }
  function dot(s) { return s ? String(s).replace(/-/g, '.') : ''; }
  function fmt(n) { return Math.round(n || 0).toLocaleString('ko-KR'); }
  function uid(pre) { return (pre || 'p') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function val(sel, r) { var el = $(sel, r); return el ? el.value.trim() : ''; }
  function home(ov) { ov.home = ov.home || {}; return ov.home; }
  function isUrl(s) { return !s || /^https?:\/\//.test(s); }
  function period(s, e, none) { return (s || e) ? (dot(s) + ' ~ ' + dot(e)).trim() : none; }
  function periodStatus(s, e) {
    var d = ymd();
    if (s && d < s) { return ['soon', '노출 예정']; }
    if (e && d > e) { return ['end', '기간 종료']; }
    return ['on', '노출 중'];
  }
  function tag(st) { return '<span class="a-tag a-tag--' + st[0] + '">' + st[1] + '</span>'; }
  var dirty = false;
  function markDirty(e) { var t = e.target; if (t && t.closest && (t.closest('[data-form]') || t.closest('.a-cards'))) { dirty = true; } }
  document.addEventListener('input', markDirty);
  document.addEventListener('change', markDirty);
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  function leaveOk() { return !dirty || window.confirm('저장하지 않은 내용이 있습니다. 이동하시겠습니까?'); }
  var toastTimer = null;
  function toast(msg) {
    var t = $('.a-toast');
    if (!t) { t = document.createElement('div'); t.className = 'a-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3000);
  }
  function saveOv(mut, msg) {
    var ov = getOv();
    mut(ov);
    if (SERVER) {
      OVC = clone(ov);
      dirty = false;
      saveServer(ov).then(function () { toast(msg || '저장되었습니다.'); }, function (err) { dirty = true; toast(err.message); });
      return true;
    }
    if (!setOv(ov)) { toast('저장 공간이 부족합니다. 시안에서는 큰 이미지를 여러 장 저장할 수 없습니다.'); return false; }
    dirty = false;
    toast(msg || '저장되었습니다.');
    return true;
  }
  function setTitle(t) {
    var h = $('#a-title');
    if (h) { h.textContent = t; }
    document.title = t + ' | 365바로그한의원 관리자';
  }
  function readImage(file, maxW) {
    return new Promise(function (ok, fail) {
      if (!file || !/^image\//.test(file.type)) { fail(new Error('이미지 파일만 등록할 수 있습니다.')); return; }
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var k = Math.min(1, maxW / im.naturalWidth);
          var cv = document.createElement('canvas');
          cv.width = Math.round(im.naturalWidth * k);
          cv.height = Math.round(im.naturalHeight * k);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          ok(cv.toDataURL('image/jpeg', 0.82));
        };
        im.onerror = function () { fail(new Error('이미지를 불러오지 못했습니다.')); };
        im.src = fr.result;
      };
      fr.onerror = function () { fail(new Error('이미지를 불러오지 못했습니다.')); };
      fr.readAsDataURL(file);
    });
  }
  function frow(label, html, opt) {
    opt = opt || {};
    return '<div class="a-frow"' + (opt.attr || '') + '><div class="a-fth">' +
      (opt.id ? '<label for="' + opt.id + '">' + label + '</label>' : '<span>' + label + '</span>') +
      (opt.req ? '<em class="a-req" title="필수">*</em>' : '') + '</div>' +
      '<div class="a-ftd">' + html + (opt.help ? '<p class="a-help">' + opt.help + '</p>' : '') + '</div></div>';
  }
  function panel(title, inner) {
    return '<section class="a-panel">' + (title ? '<div class="a-panel-head"><h2>' + esc(title) + '</h2></div>' : '') + '<div class="a-ftable">' + inner + '</div></section>';
  }
  function input(id, value, type, extra) { return '<input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(value || '') + '"' + (extra || '') + '>'; }
  function radio(name, value, label, on) { return '<label class="a-check"><input type="radio" name="' + name + '" value="' + value + '"' + (on ? ' checked' : '') + '>' + esc(label) + '</label>'; }
  function check(id, label, on) { return '<label class="a-check"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '>' + esc(label) + '</label>'; }
  function dates(idA, a, idB, b) {
    return '<div class="a-dates">' + input(idA, a, 'date', ' aria-label="시작일"') + '<span aria-hidden="true">~</span>' + input(idB, b, 'date', ' aria-label="종료일"') + '</div>';
  }
  function photo(key, url, max, help, name, optional) {
    return '<div class="a-photo">' +
      (url ? '<img data-prev="' + key + '" src="' + esc(pic(url)) + '" alt="">' : '<div class="a-ph" data-prev="' + key + '">이미지 없음</div>') +
      '<div class="a-photo-ctl"><div class="a-btns"><label class="a-btn a-btn--sm a-file">' + (url ? '이미지 변경' : '파일 선택') +
      '<input type="file" accept="image/*" data-img="' + key + '" data-max="' + (max || 1600) + '" aria-label="' + esc(name) + ' 파일 선택"></label>' +
      (optional ? '<button class="a-btn a-btn--sm a-btn--danger" type="button" data-photo-del="' + key + '"' + (url ? '' : ' hidden') + '>삭제</button>' : '') + '</div>' +
      (help ? '<p class="a-help">' + help + '</p>' : '') + '</div>' +
      '<input type="hidden" name="' + key + '" value="' + esc(url || '') + '"></div>';
  }
  function bindPhotos(box, after) {
    function setLabel(key, text) {
      var inp = $('input[type=file][data-img="' + key + '"]', box);
      if (inp && inp.parentNode.firstChild.nodeType === 3) { inp.parentNode.firstChild.nodeValue = text; }
    }
    box.addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp.matches || !inp.matches('input[type=file][data-img]')) { return; }
      var key = inp.getAttribute('data-img');
      readImage(inp.files[0], parseInt(inp.getAttribute('data-max'), 10) || 1600).then(function (url) {
        var h = $('input[type=hidden][name="' + key + '"]', box);
        if (h) { h.value = url; }
        var prev = $('[data-prev="' + key + '"]', box);
        if (prev && prev.tagName !== 'IMG') {
          var im = document.createElement('img');
          im.setAttribute('data-prev', key); im.alt = '';
          prev.parentNode.replaceChild(im, prev);
          prev = im;
        }
        if (prev) { prev.src = url; }
        setLabel(key, '이미지 변경');
        var del = $('[data-photo-del="' + key + '"]', box);
        if (del) { del.hidden = false; }
        if (after) { after(key, url); }
      }, function (err) { toast(err.message); });
      inp.value = '';
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-photo-del]');
      if (!b || !box.contains(b)) { return; }
      var key = b.getAttribute('data-photo-del');
      var h = $('input[type=hidden][name="' + key + '"]', box);
      if (h) { h.value = ''; }
      var prev = $('[data-prev="' + key + '"]', box);
      if (prev && prev.tagName === 'IMG') {
        var ph = document.createElement('div');
        ph.className = 'a-ph'; ph.setAttribute('data-prev', key); ph.textContent = '이미지 없음';
        prev.parentNode.replaceChild(ph, prev);
      }
      setLabel(key, '파일 선택');
      b.hidden = true;
      dirty = true;
      if (after) { after(key, ''); }
    });
  }
  function rowTpl(cols, vals, ph) {
    var ins = '';
    for (var c = 0; c < cols; c++) {
      var p = (ph && ph[c]) || '';
      ins += '<input type="text" data-c="' + c + '" value="' + esc(vals[c] || '') + '" placeholder="' + esc(p) + '" aria-label="' + esc(p || '내용') + '">';
    }
    return '<div class="a-line' + (cols === 2 ? ' a-line--2' : '') + '">' + ins + '<div class="a-btns a-line-tools">' +
      '<button class="a-btn a-btn--sm a-ibtn" type="button" data-act="up" aria-label="위로" title="위로">▲</button>' +
      '<button class="a-btn a-btn--sm a-ibtn" type="button" data-act="down" aria-label="아래로" title="아래로">▼</button>' +
      '<button class="a-btn a-btn--sm a-btn--danger" type="button" data-act="del">삭제</button></div></div>';
  }
  function rowsBlock(name, cols, list, ph, addLabel) {
    return '<div class="a-lines" data-rows="' + name + '" data-cols="' + cols + '" data-ph="' + esc(JSON.stringify(ph || [])) + '">' +
      list.map(function (vals) { return rowTpl(cols, vals, ph); }).join('') + '</div>' +
      '<button class="a-btn a-btn--sm a-add" type="button" data-add="' + name + '">' + esc(addLabel) + '</button>';
  }
  function bindRows(box) {
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !box.contains(b)) { return; }
      var add = b.getAttribute('data-add');
      if (add) {
        var wrap = $('[data-rows="' + add + '"]', box);
        wrap.insertAdjacentHTML('beforeend', rowTpl(+wrap.getAttribute('data-cols'), [], JSON.parse(wrap.getAttribute('data-ph') || '[]')));
        var first = $('input', wrap.lastElementChild);
        if (first) { first.focus(); }
        dirty = true;
        return;
      }
      var act = b.getAttribute('data-act');
      var row = b.closest('.a-line');
      if (!act || !row) { return; }
      if (act === 'del') { row.remove(); }
      else if (act === 'up' && row.previousElementSibling) { row.parentNode.insertBefore(row, row.previousElementSibling); }
      else if (act === 'down' && row.nextElementSibling) { row.parentNode.insertBefore(row.nextElementSibling, row); }
      dirty = true;
    });
  }
  function readRows(box, name) {
    var wrap = $('[data-rows="' + name + '"]', box);
    if (!wrap) { return []; }
    return $$('.a-line', wrap).map(function (r) { return $$('input', r).map(function (i) { return i.value.trim(); }); })
      .filter(function (vals) { return vals.some(Boolean); });
  }
  function formBar(left, page) {
    return '<div class="a-formbar' + (page ? ' a-formbar--page' : '') + '">' + (left || '') + '<span class="sp"></span>' +
      (page ? '' : '<button class="a-btn" type="button" data-cancel>목록</button>') +
      '<button class="a-btn a-btn--primary" type="submit">저장</button></div>';
  }
  var EV = [['reserve', '네이버 예약'], ['call', '전화'], ['kakao', '카카오톡'], ['clinic', '진료과목'], ['map', '네이버 지도'], ['popup', '팝업'], ['blog', '블로그'], ['banner', '배너']];
  function exData(days) {
    var k = days === 1 ? 0.034 : days === 7 ? 0.245 : 1;
    var ev = { clinic: 521, reserve: 412, call: 268, kakao: 155, map: 133, popup: 47, blog: 38 };
    var out = { vis: Math.round(2480 * k), pv: Math.round(6120 * k), ev: {} };
    Object.keys(ev).forEach(function (x) { out.ev[x] = Math.round(ev[x] * k); });
    return out;
  }
  function pcData(days) {
    var st = readStats(), out = { vis: 0, pv: 0, ev: {} };
    var from = new Date(); from.setDate(from.getDate() - (days - 1));
    var fromS = ymd(from);
    Object.keys(st.days || {}).forEach(function (d) {
      if (d < fromS) { return; }
      var x = st.days[d];
      out.vis += x.vis || 0; out.pv += x.pv || 0;
      Object.keys(x.ev || {}).forEach(function (kk) { out.ev[kk] = (out.ev[kk] || 0) + x.ev[kk]; });
    });
    return out;
  }
  function kpi(label, value, unit) {
    return '<div class="a-kpi"><p class="lbl">' + esc(label) + '</p><p class="val">' + fmt(value) + '<small>' + esc(unit) + '</small></p></div>';
  }
  function clickTable(rows) {
    var max = rows.reduce(function (m, r) { return Math.max(m, r.v); }, 0) || 1;
    return '<table class="a-clicks"><caption class="sr-only">버튼별 클릭 수</caption><colgroup><col class="c-name"><col></colgroup>' +
      '<thead><tr><th scope="col">버튼</th><th scope="col" class="n">클릭 수</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><th scope="row">' + esc(r.name) + '</th><td><div class="a-barcell"><span class="track" aria-hidden="true">' +
          '<span class="fill' + (r.v ? '' : ' z') + '" style="--w:' + (r.v / max).toFixed(4) + '"></span></span>' +
          '<span class="num">' + fmt(r.v) + '</span></div></td></tr>';
      }).join('') + '</tbody></table>';
  }
  var dashDays = 30;
  var VIEWS = {};
  VIEWS.dash = function (box, args) {
    var src = SERVER || (args && args[0] === 'pc') ? 'pc' : 'ex';
    if (SERVER) { api('GET', '/api/stats?days=31').then(function (j) { STC = { days: j.days || {} }; render(); }, function () {   }); }
    function range() {
      var to = new Date(), from = new Date();
      from.setDate(from.getDate() - (dashDays - 1));
      return dashDays === 1 ? dot(ymd(to)) : dot(ymd(from)) + ' ~ ' + dot(ymd(to));
    }
    function render() {
      var x = src === 'pc' ? pcData(dashDays) : exData(dashDays);
      var rows = EV.map(function (e) { return { key: e[0], name: e[1], v: x.ev[e[0]] || 0 }; })
        .filter(function (r) { return r.key !== 'banner' || r.v > 0; });
      var total = rows.reduce(function (a, r) { return a + r.v; }, 0);
      box.innerHTML =
        '<div class="a-toolbar"><div class="a-seg" role="group" aria-label="조회 기간">' +
        [[1, '오늘'], [7, '최근 7일'], [30, '최근 30일']].map(function (p) {
          return '<button type="button" data-days="' + p[0] + '" aria-pressed="' + (dashDays === p[0]) + '">' + p[1] + '</button>';
        }).join('') + '</div><span class="a-range">' + range() + '</span></div>' +
        '<div class="a-kpis">' + kpi('방문자 수', x.vis, '명') + kpi('조회수', x.pv, '회') + '</div>' +
        '<section class="a-panel"><div class="a-panel-head"><h2>버튼별 클릭 수</h2><span class="a-muted">전체 ' + fmt(total) + '회</span></div>' +
        (total ? clickTable(rows) : '<p class="a-empty">클릭 기록이 없습니다.</p>') + '</section>' +
        '<ul class="a-notes"><li>네이버 예약·전화는 홈페이지에서 버튼을 누른 횟수입니다. 실제 예약 건수는 네이버 스마트플레이스 통계에서 확인할 수 있습니다.</li>' +
        '<li>' + (SERVER ? '방문자 수는 같은 기기를 하루 한 번만 셉니다. 쿠키나 개인을 알아볼 수 있는 정보는 쓰지 않습니다.' : src === 'pc' ? '이 기기에서 홈페이지를 보고 누른 기록입니다. (시연용)' : '예시 수치입니다. 실제 통계는 홈페이지를 연 뒤부터 쌓입니다.') + '</li></ul>';
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-days]');
      if (b) { dashDays = +b.getAttribute('data-days'); render(); }
    });
    render();
  };
  function popupsAll() { return clone((cur().popups || []).filter(function (p) { return p && !p.demo; })); }
  function popStatus(p) { return p.on === false ? ['off', '사용 안 함'] : periodStatus(p.start, p.end); }
  function popClicks(id) {
    var st = readStats(), c = 0;
    Object.keys(st.days || {}).forEach(function (d) { var p = st.days[d].pop && st.days[d].pop[id]; if (p) { c += p.c || 0; } });
    return c;
  }
  function onCount(list) { return list.filter(function (p) { return popStatus(p)[0] === 'on'; }).length; }
  function newPopup() { return { id: uid('pop'), type: 'text', title: '', body: '', img: '', link: '', start: ymd(), end: '', where: 'home', devices: { pc: true, mobile: true }, on: true }; }
  VIEWS.popup = function (box, args) {
    var st = { mode: 'list', edit: null, isNew: false };
    function rowHtml(p) {
      var dv = p.devices || {};
      var dev = [dv.pc === false ? '' : 'PC', dv.mobile === false ? '' : '모바일'].filter(Boolean).join(', ') || '없음';
      var title = untag(p.title) || '(제목 없음)';
      return '<tr>' +
        '<td data-th="구분">' + (p.type === 'image' ? '이미지' : '텍스트') + '</td>' +
        '<td data-th="제목" class="a-td-main"><div class="a-cell">' + (p.type === 'image' && p.img ? '<img class="a-thumb" src="' + esc(pic(p.img)) + '" alt="">' : '') +
        '<span class="t">' + esc(title) + '</span></div></td>' +
        '<td data-th="노출 기간">' + esc(period(p.start, p.end, '상시')) + '</td>' +
        '<td data-th="위치">' + (p.where === 'all' ? '전체 페이지' : '메인 페이지') + '</td>' +
        '<td data-th="기기">' + esc(dev) + '</td>' +
        '<td data-th="클릭 수" class="n">' + (p.link ? fmt(popClicks(p.id)) : '-') + '</td>' +
        '<td data-th="상태">' + tag(popStatus(p)) + '</td>' +
        '<td data-th="관리" class="a-td-act"><button class="a-btn a-btn--sm" type="button" data-edit="' + esc(p.id) + '">수정</button>' +
        '<button class="a-btn a-btn--sm a-btn--danger" type="button" data-delete="' + esc(p.id) + '">삭제</button></td></tr>';
    }
    function listHtml() {
      var list = popupsAll();
      return '<section class="a-panel"><div class="a-panel-head"><p class="a-count">전체 <b>' + list.length + '</b>건 · 노출 중 <b>' + onCount(list) + '</b>건' +
        ' <span class="a-muted">(동시 노출 최대 ' + MAX_POP_ON + '건)</span></p>' +
        '<button class="a-btn a-btn--primary" type="button" data-new>팝업 등록</button></div>' +
        (list.length
          ? '<table class="a-table"><thead><tr><th scope="col">구분</th><th scope="col" class="a-th-main">제목</th><th scope="col">노출 기간</th><th scope="col">위치</th>' +
            '<th scope="col">기기</th><th scope="col" class="n">클릭 수</th><th scope="col">상태</th><th scope="col">관리</th></tr></thead><tbody>' +
            list.map(rowHtml).join('') + '</tbody></table>'
          : '<p class="a-empty">등록된 팝업이 없습니다.</p>') + '</section>';
    }
    function formHtml(p) {
      var dv = p.devices || {}, img = p.type === 'image';
      return '<div class="a-edit"><form class="a-panel" data-form="popup" novalidate><div class="a-ftable">' +
        frow('팝업 종류', '<div class="a-checks">' + radio('ptype', 'text', '텍스트', !img) + radio('ptype', 'image', '이미지', img) + '</div>') +
        frow('제목', input('p-title', untag(p.title), 'text', ' maxlength="60"') + '<p class="a-help" data-for="image">이미지 팝업은 제목이 화면에 보이지 않습니다.</p>', { id: 'p-title', req: true }) +
        frow('내용', '<textarea id="p-body" maxlength="400">' + esc(untag(p.body)) + '</textarea>', { id: 'p-body', attr: ' data-for="text"' }) +
        frow('이미지', photo('pimg', p.img, 800, '권장 크기 가로 800px', '팝업 이미지'), { req: true, attr: ' data-for="image"' }) +
        frow('링크', input('p-link', p.link, 'url', ' placeholder="https://"'), { id: 'p-link' }) +
        frow('노출 기간', dates('p-start', p.start, 'p-end', p.end), { help: '비워 두면 상시 노출됩니다.' }) +
        frow('노출 위치', '<div class="a-checks">' + radio('pwhere', 'home', '메인 페이지', p.where !== 'all') + radio('pwhere', 'all', '전체 페이지', p.where === 'all') + '</div>') +
        frow('노출 기기', '<div class="a-checks">' + check('p-pc', 'PC', dv.pc !== false) + check('p-m', '모바일', dv.mobile !== false) + '</div>') +
        frow('사용 여부', '<div class="a-checks">' + radio('pon', '1', '사용함', p.on !== false) + radio('pon', '0', '사용 안 함', p.on === false) + '</div>') +
        '</div>' + formBar(st.isNew ? '' : '<button class="a-btn a-btn--danger" type="button" data-delete="' + esc(p.id) + '">삭제</button>') + '</form>' +
        '<aside class="a-panel a-preview"><div class="a-panel-head"><h2>미리보기</h2></div><div class="a-pop-prev" data-pop-prev></div></aside></div>';
    }
    function preview() {
      var f = $('[data-form="popup"]', box);
      if (!f) { return; }
      var type = ($('input[name=ptype]:checked', f) || {}).value || 'text';
      $$('[data-for]', f).forEach(function (el) { el.hidden = el.getAttribute('data-for') !== type; });
      var title = val('#p-title', f) || '제목', body = val('#p-body', f), img = val('input[name=pimg]', f), link = val('#p-link', f);
      var inner;
      if (type === 'image') { inner = img ? '<div class="popup-img"><img src="' + esc(pic(img)) + '" alt=""></div>' : '<div class="popup-body"><p class="a-help">이미지를 등록하면 여기에 표시됩니다.</p></div>'; }
      else { inner = '<div class="popup-body"><h2>' + esc(title) + '</h2>' + (body ? '<p>' + esc(body).replace(/\n/g, '<br>') + '</p>' : '') + (link ? '<span class="btn btn--primary popup-link">자세히 보기</span>' : '') + '</div>'; }
      $('[data-pop-prev]', box).innerHTML = '<div class="popup"><span class="popup-x" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></span>' + inner +
        '<div class="popup-foot"><button type="button" tabindex="-1">오늘 하루 보지 않기</button><button type="button" tabindex="-1">닫기</button></div></div>';
    }
    function render() {
      box.innerHTML = st.mode === 'list' ? listHtml() : formHtml(st.edit);
      setTitle(st.mode === 'list' ? '팝업' : st.isNew ? '팝업 등록' : '팝업 수정');
      if (st.mode === 'form') { preview(); }
      window.scrollTo(0, 0);
    }
    function saveList(list, msg) { return saveOv(function (ov) { ov.popups = list; }, msg); }
    function submit() {
      var f = $('[data-form="popup"]', box), p = st.edit;
      p.type = ($('input[name=ptype]:checked', f) || {}).value || 'text';
      p.title = val('#p-title', f); p.body = val('#p-body', f); p.img = val('input[name=pimg]', f); p.link = val('#p-link', f);
      p.start = val('#p-start', f); p.end = val('#p-end', f);
      p.where = ($('input[name=pwhere]:checked', f) || {}).value || 'home';
      p.devices = { pc: $('#p-pc', f).checked, mobile: $('#p-m', f).checked };
      p.on = (($('input[name=pon]:checked', f) || {}).value || '1') === '1';
      if (!p.title) { toast('제목을 입력해 주세요.'); $('#p-title', f).focus(); return; }
      if (p.type === 'image' && !p.img) { toast('이미지를 등록해 주세요.'); return; }
      if (!isUrl(p.link)) { toast('링크는 http:// 또는 https://로 시작해야 합니다.'); $('#p-link', f).focus(); return; }
      if (p.start && p.end && p.end < p.start) { toast('종료일이 시작일보다 빠릅니다.'); return; }
      if (!p.devices.pc && !p.devices.mobile) { toast('노출 기기를 하나 이상 선택해 주세요.'); return; }
      var list = popupsAll(), i = list.findIndex(function (x) { return x.id === p.id; });
      if (i < 0) { list.unshift(p); } else { list[i] = p; }
      if (onCount(list) > MAX_POP_ON) { toast('동시에 노출할 수 있는 팝업은 최대 ' + MAX_POP_ON + '건입니다. 다른 팝업을 사용 안 함으로 바꾸거나 기간을 조정해 주세요.'); return; }
      if (saveList(list, '저장되었습니다.')) { st.mode = 'list'; render(); }
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) { return; }
      var id;
      if (b.hasAttribute('data-new')) { st.edit = newPopup(); st.isNew = true; st.mode = 'form'; render(); }
      else if ((id = b.getAttribute('data-edit'))) { st.edit = popupsAll().filter(function (x) { return x.id === id; })[0]; st.isNew = false; st.mode = 'form'; render(); }
      else if ((id = b.getAttribute('data-delete'))) {
        if (!window.confirm('이 팝업을 삭제하시겠습니까?')) { return; }
        if (saveList(popupsAll().filter(function (x) { return x.id !== id; }), '삭제되었습니다.')) { st.mode = 'list'; render(); }
      } else if (b.hasAttribute('data-cancel')) { if (leaveOk()) { dirty = false; st.mode = 'list'; render(); } }
    });
    box.addEventListener('change', function (e) { if (e.target.name === 'ptype' || e.target.name === 'pon' || e.target.type === 'checkbox') { preview(); } });
    box.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    box.addEventListener('input', preview);
    bindPhotos(box, preview);
    if (args && args[0] === 'new') { st.edit = newPopup(); st.isNew = true; st.mode = 'form'; }
    render();
  };
  function newBanner() { return { title: '', title2: '', sub: '', img: '', imgMobile: '', imgLabel: '', btn: '', link: 'booking', start: '', end: '' }; }
  VIEWS.banner = function (box, args) {
    var st = { mode: 'list', idx: -1, edit: null, prev: 'pc' };
    function list() { return clone(cur().home.banners || []); }
    function rowHtml(b, i, n) {
      return '<tr><td data-th="순서" class="a-td-order"><span class="a-btns">' +
        '<button class="a-btn a-btn--sm a-ibtn" type="button" data-move="' + i + '" data-dir="-1" aria-label="위로" title="위로"' + (i === 0 ? ' disabled' : '') + '>▲</button>' +
        '<button class="a-btn a-btn--sm a-ibtn" type="button" data-move="' + i + '" data-dir="1" aria-label="아래로" title="아래로"' + (i === n - 1 ? ' disabled' : '') + '>▼</button></span></td>' +
        '<td data-th="이미지"><img class="a-thumb a-thumb--wide" src="' + esc(pic(b.img)) + '" alt=""></td>' +
        '<td data-th="제목" class="a-td-main"><span class="t">' + esc(untag(b.title)) + '</span><span class="t">' + esc(untag(b.title2)) + '</span></td>' +
        '<td data-th="노출 기간">' + esc(period(b.start, b.end, '상시')) + '</td>' +
        '<td data-th="모바일 이미지">' + (b.imgMobile ? '등록' : '<span class="a-muted">PC 이미지 사용</span>') + '</td>' +
        '<td data-th="상태">' + tag(periodStatus(b.start, b.end)) + '</td>' +
        '<td data-th="관리" class="a-td-act"><button class="a-btn a-btn--sm" type="button" data-edit="' + i + '">수정</button>' +
        (n > 1 ? '<button class="a-btn a-btn--sm a-btn--danger" type="button" data-delete="' + i + '">삭제</button>' : '') + '</td></tr>';
    }
    function listHtml() {
      var bs = list();
      return '<section class="a-panel"><div class="a-panel-head"><p class="a-count">전체 <b>' + bs.length + '</b>건' +
        ' <span class="a-muted">(최대 ' + MAX_BANNERS + '건 · 2건 이상이면 6초마다 넘어갑니다)</span></p>' +
        (bs.length < MAX_BANNERS ? '<button class="a-btn a-btn--primary" type="button" data-new>배너 등록</button>' : '') + '</div>' +
        '<table class="a-table a-table--banner"><thead><tr><th scope="col">순서</th><th scope="col">이미지</th><th scope="col" class="a-th-main">제목</th>' +
        '<th scope="col">노출 기간</th><th scope="col">모바일 이미지</th><th scope="col">상태</th><th scope="col">관리</th></tr></thead><tbody>' +
        bs.map(function (b, i) { return rowHtml(b, i, bs.length); }).join('') + '</tbody></table></section>';
    }
    function formHtml(b) {
      return '<div class="a-edit"><form class="a-panel" data-form="banner" novalidate><div class="a-ftable">' +
        frow('제목', '<div class="a-stack">' + input('b-t1', untag(b.title), 'text', ' maxlength="40" placeholder="첫째 줄"') +
          input('b-t2', untag(b.title2), 'text', ' maxlength="40" placeholder="둘째 줄" aria-label="제목 둘째 줄"') + '</div>', { id: 'b-t1', req: true }) +
        frow('설명', '<textarea id="b-sub" maxlength="160">' + esc(untag(b.sub)) + '</textarea>', { id: 'b-sub' }) +
        frow('PC 이미지', photo('bimg', b.img, 1920, '권장 크기 1920×1080px', 'PC 이미지'), { req: true }) +
        frow('모바일 이미지', photo('bimgm', b.imgMobile, 900, '권장 크기 900×1600px. 비워 두면 PC 이미지가 표시됩니다.', '모바일 이미지', true)) +
        frow('노출 기간', dates('b-start', b.start, 'b-end', b.end), { help: '비워 두면 상시 노출됩니다.' }) +
        '</div>' + formBar(st.idx >= 0 && list().length > 1 ? '<button class="a-btn a-btn--danger" type="button" data-delete="' + st.idx + '">삭제</button>' : '') + '</form>' +
        '<aside class="a-panel a-preview"><div class="a-panel-head"><h2>미리보기</h2><div class="a-seg a-seg--sm" role="group" aria-label="미리보기 화면">' +
        '<button type="button" data-prev-mode="pc" aria-pressed="' + (st.prev === 'pc') + '">PC</button>' +
        '<button type="button" data-prev-mode="m" aria-pressed="' + (st.prev === 'm') + '">모바일</button></div></div>' +
        '<div class="a-hero-prev" data-hero-prev><div class="tx"><span class="t1"></span><span class="t2"></span><p class="sub"></p></div></div></aside></div>';
    }
    function preview() {
      var f = $('[data-form="banner"]', box), pv = $('[data-hero-prev]', box);
      if (!f || !pv) { return; }
      var img = val('input[name=bimg]', f), imgm = val('input[name=bimgm]', f);
      var use = st.prev === 'm' && imgm ? imgm : img;
      pv.classList.toggle('is-m', st.prev === 'm');
      pv.style.backgroundImage = use ? 'url("' + pic(use) + '")' : 'none';
      $('.t1', pv).textContent = val('#b-t1', f);
      $('.t2', pv).textContent = val('#b-t2', f);
      $('.sub', pv).textContent = val('#b-sub', f);
    }
    function render() {
      box.innerHTML = st.mode === 'list' ? listHtml() : formHtml(st.edit);
      setTitle(st.mode === 'list' ? '메인 배너' : st.idx < 0 ? '배너 등록' : '배너 수정');
      if (st.mode === 'form') { preview(); }
      window.scrollTo(0, 0);
    }
    function saveList(bs, msg) { return saveOv(function (ov) { home(ov).banners = bs; }, msg); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) { return; }
      var bs, i;
      if (b.hasAttribute('data-new')) { st.idx = -1; st.edit = newBanner(); st.mode = 'form'; render(); }
      else if (b.hasAttribute('data-edit')) { st.idx = +b.getAttribute('data-edit'); st.edit = list()[st.idx]; st.mode = 'form'; render(); }
      else if (b.hasAttribute('data-move')) {
        bs = list(); i = +b.getAttribute('data-move');
        var j = i + (+b.getAttribute('data-dir'));
        if (j < 0 || j >= bs.length) { return; }
        var t = bs[i]; bs[i] = bs[j]; bs[j] = t;
        if (saveList(bs, '순서가 변경되었습니다.')) { render(); }
      } else if (b.hasAttribute('data-delete')) {
        if (!window.confirm('이 배너를 삭제하시겠습니까?')) { return; }
        bs = list(); bs.splice(+b.getAttribute('data-delete'), 1);
        if (saveList(bs, '삭제되었습니다.')) { st.mode = 'list'; render(); }
      } else if (b.hasAttribute('data-prev-mode')) {
        st.prev = b.getAttribute('data-prev-mode');
        $$('[data-prev-mode]', box).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        preview();
      } else if (b.hasAttribute('data-cancel')) { if (leaveOk()) { dirty = false; st.mode = 'list'; render(); } }
    });
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = $('[data-form="banner"]', box), bn = st.edit, oldImg = bn.img;
      bn.title = val('#b-t1', f); bn.title2 = val('#b-t2', f); bn.sub = val('#b-sub', f);
      bn.img = val('input[name=bimg]', f); bn.imgMobile = val('input[name=bimgm]', f);
      bn.start = val('#b-start', f); bn.end = val('#b-end', f);
      if (bn.img !== oldImg) { bn.imgLabel = ''; }
      if (!bn.title && !bn.title2) { toast('제목을 입력해 주세요.'); $('#b-t1', f).focus(); return; }
      if (!bn.img) { toast('PC 이미지를 등록해 주세요.'); return; }
      if (bn.start && bn.end && bn.end < bn.start) { toast('종료일이 시작일보다 빠릅니다.'); return; }
      var bs = list();
      if (st.idx < 0) { bs.push(bn); } else { bs[st.idx] = bn; }
      if (saveList(bs, '저장되었습니다.')) { st.mode = 'list'; render(); }
    });
    box.addEventListener('input', preview);
    bindPhotos(box, preview);
    if (args && args[0] === 'new' && list().length < MAX_BANNERS) { st.idx = -1; st.edit = newBanner(); st.mode = 'form'; }
    if (args && args[0] === 'edit' && list()[+args[1]]) { st.idx = +args[1]; st.edit = list()[st.idx]; st.mode = 'form'; }
    render();
  };
  VIEWS.info = function (box) {
    var S = cur().site;
    box.innerHTML = '<form data-form="info" novalidate>' +
      panel('연락처·주소',
        frow('대표 전화', input('i-phone', S.phone, 'tel', ' class="a-in-s"'), { id: 'i-phone', req: true }) +
        frow('주소', input('i-addr', S.address), { id: 'i-addr' }) +
        frow('상세 위치', input('i-note', S.addressNote), { id: 'i-note' })) +
      panel('진료시간',
        frow('요일별 시간', rowsBlock('hours', 2, (S.hours || []).map(function (h) { return [h[0], h[1]]; }), ['요일', '시간'], '시간 추가')) +
        frow('접수 마감', input('i-recep', S.reception), { id: 'i-recep' })) +
      panel('오시는 길 안내',
        frow('교통·주차', rowsBlock('dir', 2, (S.directions || []).map(function (d) { return [d.label, untag(d.text)]; }), ['구분', '내용'], '안내 추가'))) +
      panel('링크',
        frow('네이버 예약', input('i-book', S.bookingUrl, 'url'), { id: 'i-book' }) +
        frow('카카오톡 채널', input('i-kakao', S.kakaoUrl, 'url'), { id: 'i-kakao' }) +
        frow('네이버 블로그', input('i-blog', S.blogUrl, 'url'), { id: 'i-blog' }) +
        frow('네이버 지도', input('i-map', S.mapUrl, 'url'), { id: 'i-map' })) +
      panel('사업자 정보',
        frow('사업자등록번호', input('i-biz', S.bizNo, 'text', ' class="a-in-s"'), { id: 'i-biz' }) +
        frow('사업장 주소', input('i-bizaddr', S.bizAddress), { id: 'i-bizaddr' })) +
      formBar('', true) + '</form>';
    var f = $('form', box);
    bindRows(f);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!val('#i-phone', f)) { toast('대표 전화를 입력해 주세요.'); $('#i-phone', f).focus(); return; }
      var urls = ['#i-book', '#i-kakao', '#i-blog', '#i-map'];
      for (var k = 0; k < urls.length; k++) { if (!isUrl(val(urls[k], f))) { toast('링크는 http:// 또는 https://로 시작해야 합니다.'); $(urls[k], f).focus(); return; } }
      var site = {
        phone: val('#i-phone', f), address: val('#i-addr', f), addressNote: val('#i-note', f),
        hours: readRows(f, 'hours').map(function (r) { return [r[0], r[1]]; }), reception: val('#i-recep', f),
        directions: readRows(f, 'dir').map(function (r) { return { label: r[0], text: r[1] }; }),
        bookingUrl: val('#i-book', f), kakaoUrl: val('#i-kakao', f), blogUrl: val('#i-blog', f), mapUrl: val('#i-map', f),
        bizNo: val('#i-biz', f), bizAddress: val('#i-bizaddr', f)
      };
      saveOv(function (ov) { ov.site = merge(ov.site || {}, site); }, '저장되었습니다.');
    });
  };
  VIEWS.doctor = function (box) {
    var Dc = cur().home.doctor;
    box.innerHTML = '<form data-form="doctor" novalidate>' +
      panel('',
        frow('이름', input('d-name', Dc.name, 'text', ' class="a-in-s"'), { id: 'd-name' }) +
        frow('직책', input('d-role', Dc.role, 'text', ' class="a-in-s"'), { id: 'd-role' }) +
        frow('사진', photo('dimg', Dc.img, 900, '권장 크기 가로 900px', '원장 사진'), { req: true }) +
        frow('소개 문구', '<textarea id="d-t1" maxlength="120">' + esc(untag(Dc.title)) + '</textarea>', { id: 'd-t1', help: '줄을 바꾸면 홈페이지에서도 줄이 바뀝니다.' }) +
        frow('강조 문구', input('d-t2', untag(Dc.title2), 'text', ' maxlength="40"'), { id: 'd-t2' }) +
        frow('약력', '<textarea id="d-career" class="a-ta-tall">' + esc((Dc.career || []).map(untag).join('\n')) + '</textarea>', { id: 'd-career', help: '한 줄에 하나씩 입력합니다.' })) +
      formBar('', true) + '</form>';
    var f = $('form', box);
    bindPhotos(f);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!val('input[name=dimg]', f)) { toast('원장 사진을 등록해 주세요.'); return; }
      var doc = { img: val('input[name=dimg]', f), title: $('#d-t1', f).value.trim(), title2: val('#d-t2', f), role: val('#d-role', f), name: val('#d-name', f),
        career: $('#d-career', f).value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean) };
      saveOv(function (ov) { home(ov).doctor = merge(home(ov).doctor || {}, doc); }, '저장되었습니다.');
    });
  };
  function cardsView(box, opt) {
    var items = opt.load();
    function cardHtml(it, i, n) {
      var no = opt.nameLabel + ' ' + (i + 1);
      return '<li class="a-pcard" data-i="' + i + '">' +
        (it.img ? '<img class="pimg" src="' + esc(pic(it.img)) + '" alt="">'
          : '<div class="pimg a-ph">이미지 없음' + (opt.hiddenTag ? '<span class="a-tag a-tag--off">홈페이지 미표시</span>' : '') + '</div>') +
        '<div class="pbody"><input type="text" data-label value="' + esc(it[opt.nameKey]) + '" aria-label="' + esc(no) + '" placeholder="' + esc(opt.nameLabel) + '">' +
        '<div class="a-btns ptools"><label class="a-btn a-btn--sm a-file">' + (it.img ? '이미지 변경' : '파일 선택') +
        '<input type="file" accept="image/*" data-card-img="' + i + '" aria-label="' + esc(no) + ' 이미지 파일 선택"></label><span class="sp"></span>' +
        '<button class="a-btn a-btn--sm a-ibtn" type="button" data-move="-1" aria-label="앞으로" title="앞으로"' + (i === 0 ? ' disabled' : '') + '>◀</button>' +
        '<button class="a-btn a-btn--sm a-ibtn" type="button" data-move="1" aria-label="뒤로" title="뒤로"' + (i === n - 1 ? ' disabled' : '') + '>▶</button>' +
        '<button class="a-btn a-btn--sm a-btn--danger" type="button" data-remove>삭제</button></div></div></li>';
    }
    function render() {
      var shown = items.filter(function (it) { return it.img; }).length;
      box.innerHTML = '<section class="a-panel"><div class="a-panel-head"><p class="a-count">전체 <b>' + items.length + '</b>' + opt.unit +
        (opt.hiddenTag ? ' · 홈페이지 표시 <b>' + shown + '</b>' + opt.unit : '') +
        ' <span class="a-muted">(최대 ' + opt.max + opt.unit + ')</span></p>' +
        (items.length < opt.max ? '<button class="a-btn a-btn--primary" type="button" data-add-card>' + esc(opt.addLabel) + '</button>' : '') + '</div>' +
        (opt.help ? '<p class="a-help a-help--top">' + opt.help + '</p>' : '') +
        (items.length ? '<ul class="a-cards">' + items.map(function (it, i) { return cardHtml(it, i, items.length); }).join('') + '</ul>' : '<p class="a-empty">' + esc(opt.empty) + '</p>') +
        '</section><div class="a-formbar a-formbar--page"><span class="sp"></span><button class="a-btn a-btn--primary" type="button" data-save>저장</button></div>';
    }
    function sync() { $$('.a-pcard', box).forEach(function (c) { items[+c.getAttribute('data-i')][opt.nameKey] = $('[data-label]', c).value.trim(); }); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) { return; }
      var card = b.closest('.a-pcard'), i = card ? +card.getAttribute('data-i') : -1;
      if (b.hasAttribute('data-move')) {
        sync();
        var j = i + (+b.getAttribute('data-move'));
        if (j < 0 || j >= items.length) { return; }
        var t = items[i]; items[i] = items[j]; items[j] = t; dirty = true; render();
      } else if (b.hasAttribute('data-remove')) {
        if (!window.confirm('삭제하시겠습니까? 저장을 눌러야 홈페이지에 반영됩니다.')) { return; }
        sync(); items.splice(i, 1); dirty = true; render();
      }
      else if (b.hasAttribute('data-add-card')) { sync(); var n = { img: '' }; n[opt.nameKey] = ''; items.push(n); dirty = true; render(); }
      else if (b.hasAttribute('data-save')) { sync(); if (opt.save(items)) { items = opt.load(); render(); } }
    });
    box.addEventListener('change', function (e) {
      var inp = e.target;
      if (!inp.matches || !inp.matches('input[type=file][data-card-img]')) { return; }
      var i = +inp.getAttribute('data-card-img');
      readImage(inp.files[0], opt.maxW).then(function (url) { sync(); items[i].img = url; items[i].imgLabel = ''; dirty = true; render(); }, function (err) { toast(err.message); });
    });
    render();
  }
  VIEWS.gallery = function (box) {
    cardsView(box, {
      load: function () { return clone(cur().home.gallery || []).map(function (g) { return { label: untag(g.label), img: g.img }; }); },
      nameKey: 'label', nameLabel: '사진 설명', unit: '장', max: MAX_GALLERY, maxW: 1200, addLabel: '사진 추가', empty: '등록된 사진이 없습니다.',
      save: function (items) {
        var out = items.filter(function (g) { return g.img; }).map(function (g) { return { label: g.label, img: g.img }; });
        return saveOv(function (ov) { home(ov).gallery = out; }, out.length < items.length ? '저장되었습니다. 이미지가 없는 항목은 제외했습니다.' : '저장되었습니다.');
      }
    });
  };
  VIEWS.equip = function (box) {
    cardsView(box, {
      load: function () { return clone((cur().home.equipment || {}).items || []).map(function (it) { return { name: untag(it.name), img: it.img || '', imgLabel: untag(it.imgLabel) }; }); },
      nameKey: 'name', nameLabel: '기기 이름', unit: '개', max: MAX_EQUIP, maxW: 1000, addLabel: '기기 추가', empty: '등록된 기기가 없습니다.',
      help: '이미지가 있는 기기만 홈페이지에 표시됩니다.', hiddenTag: true,
      save: function (items) {
        var out = items.filter(function (it) { return it.name || it.img; }).map(function (it) {
          return { name: it.name, img: it.img || null, imgLabel: it.imgLabel || it.name || '검사·치료 기기' };
        });
        return saveOv(function (ov) { home(ov).equipment = merge(home(ov).equipment || {}, { items: out }); }, '저장되었습니다.');
      }
    });
  };
  var NAV = [
    ['', [['dash', '통계']]],
    ['팝업·배너', [['popup', '팝업'], ['banner', '메인 배너']]],
    ['홈페이지 내용', [['info', '기본 정보'], ['doctor', '원장 소개'], ['gallery', '둘러보기 사진'], ['equip', '검사·치료 기기']]]
  ];
  var TITLES = {};
  NAV.forEach(function (g) { g[1].forEach(function (n) { TITLES[n[0]] = n[1]; }); });
  var VIEW_PAGE = { dash: '../home.html', popup: '../home.html', banner: '../home.html', info: '../home.html#location',
    doctor: '../home.html#doctor', gallery: '../home.html#tour', equip: '../home.html#equipment' };
  function shell() {
    if ($('.a-app')) { return; }
    root.innerHTML = '<div class="a-app"><aside class="a-side">' +
      '<div class="a-brand"><a href="#dash"><img src="../images/logo-horizontal-light.svg" alt="365바로그한의원"></a><span>' + (SERVER ? '관리자' : '관리자 미리보기') + '</span></div>' +
      '<nav class="a-nav" aria-label="관리자 메뉴">' + NAV.map(function (g) {
        return (g[0] ? '<p class="a-nav-group">' + g[0] + '</p>' : '') +
          g[1].map(function (n) { return '<a href="#' + n[0] + '" data-r="' + n[0] + '">' + n[1] + '</a>'; }).join('');
      }).join('') + '</nav></aside>' +
      '<main class="a-main"><header class="a-top"><h1 id="a-title"></h1><div class="a-top-r">' +
      '<a class="a-btn a-btn--sm" id="a-view" href="../home.html" target="_blank" rel="noopener">홈페이지 보기</a>' +
      (SERVER ? '<a class="a-link" href="#password">비밀번호 변경</a><a class="a-link" href="#logout">로그아웃</a>' : '<a class="a-link" href="#login">로그아웃</a>') + '</div></header>' +
      '<div class="a-body" id="a-body"></div></main></div>';
  }
  function renderLogin() {
    root.innerHTML = '<div class="a-login"><form class="a-login-card" novalidate>' +
      '<img class="a-login-logo" src="../images/logo-horizontal.svg" alt="365바로그한의원">' +
      '<h1>관리자 로그인</h1>' +
      '<div class="a-field"><label for="lg-id">아이디</label><input id="lg-id" type="text" autocomplete="off"></div>' +
      '<div class="a-field"><label for="lg-pw">비밀번호</label><input id="lg-pw" type="password" autocomplete="off"></div>' +
      '<button class="a-btn a-btn--primary a-btn--lg" type="submit">로그인</button></form>' +
      (SERVER ? '<p class="a-login-err" role="alert" hidden></p></div>' :
      '<p class="a-login-note">미리보기용 화면으로, 실제 관리자 화면은 제작하면서 달라질 수 있습니다.<br>아이디와 비밀번호 없이 로그인을 누르면 들어가며, 바꾼 내용은 보고 계신 기기에만 저장됩니다.</p></div>');
    $('.a-login-card').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!SERVER) { location.hash = '#dash'; return; }
      var err = $('.a-login-err'), btn = $('.a-login-card button[type="submit"]');
      err.hidden = true; btn.disabled = true;
      api('POST', '/api/login', { id: val('#lg-id'), pw: $('#lg-pw').value }).then(function (j) {
        ME = { name: j.name, role: j.role, mustChange: j.mustChange };
        if (j.mustChange) { location.hash = '#password'; return; }
        return loadServerData().then(function () { location.hash = '#dash'; });
      }, function (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; $('#lg-pw').value = ''; $('#lg-pw').focus(); });
    });
    document.title = '관리자 로그인 | 365바로그한의원';
  }
  var lastHash = location.hash || '#login';
  function route() {
    var h = location.hash || '#login';
    if (h !== lastHash && dirty) {
      if (!window.confirm('저장하지 않은 내용이 있습니다. 이동하시겠습니까?')) { history.replaceState(null, '', lastHash); return; }
    }
    dirty = false;
    lastHash = h;
    var parts = h.slice(1).split('/');
    var r = parts[0], args = parts.slice(1);
    if (SERVER) {
      if (r === 'logout') { api('POST', '/api/logout').then(null, function () {   }).then(function () { ME = null; OVC = {}; STC = null; location.replace('#login'); renderLogin(); }); return; }
      if (r !== 'login' && !ME) { location.replace('#login'); renderLogin(); return; }
      if (ME && ME.mustChange && r !== 'password' && r !== 'login') { location.replace('#password'); renderPassword(); return; }
      if (r === 'password') { renderPassword(); return; }
      if (r === 'reset') { r = 'dash'; }
    }
    if (r === 'login') { renderLogin(); return; }
    if (r === 'reset') {
      if (window.confirm('관리자 시안에서 바꾼 내용을 모두 지우고 처음 상태로 되돌리시겠습니까?')) {
        try { localStorage.removeItem(KEY); localStorage.removeItem(STAT); } catch (e) {   }
        toast('시안 데이터를 초기화했습니다.');
      }
      location.replace('#dash');
      return;
    }
    if (!VIEWS[r]) { r = 'dash'; }
    shell();
    $$('.a-nav a').forEach(function (a) {
      var on = a.getAttribute('data-r') === r;
      a.classList.toggle('is-on', on);
      if (on) { a.setAttribute('aria-current', 'page'); } else { a.removeAttribute('aria-current'); }
    });
    setTitle(TITLES[r]);
    $('#a-view').setAttribute('href', VIEW_PAGE[r] || '../home.html');
    var body = $('#a-body');
    body.innerHTML = '';
    var box = document.createElement('div');
    body.appendChild(box);
    VIEWS[r](box, args);
    window.scrollTo(0, 0);
  }
  function renderPassword() {
    var first = ME && ME.mustChange;
    root.innerHTML = '<div class="a-login"><form class="a-login-card" novalidate>' +
      '<img class="a-login-logo" src="../images/logo-horizontal.svg" alt="365바로그한의원">' +
      '<h1>' + (first ? '처음 로그인 — 비밀번호 바꾸기' : '비밀번호 변경') + '</h1>' +
      '<div class="a-field"><label for="pw-old">' + (first ? '받으신 임시 비밀번호' : '현재 비밀번호') + '</label><input id="pw-old" type="password" autocomplete="current-password"></div>' +
      '<div class="a-field"><label for="pw-new">새 비밀번호 (8자 이상)</label><input id="pw-new" type="password" autocomplete="new-password"></div>' +
      '<div class="a-field"><label for="pw-new2">새 비밀번호 확인</label><input id="pw-new2" type="password" autocomplete="new-password"></div>' +
      '<button class="a-btn a-btn--primary a-btn--lg" type="submit">바꾸기</button>' +
      (first ? '' : '<a class="a-link" href="#dash">취소</a>') + '</form><p class="a-login-err" role="alert" hidden></p></div>';
    document.title = '비밀번호 변경 | 365바로그한의원 관리자';
    $('.a-login-card').addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('.a-login-err');
      err.hidden = true;
      if ($('#pw-new').value !== $('#pw-new2').value) { err.textContent = '새 비밀번호가 서로 다릅니다.'; err.hidden = false; return; }
      api('POST', '/api/password', { oldPw: $('#pw-old').value, newPw: $('#pw-new').value }).then(function () {
        ME.mustChange = false;
        return loadServerData().then(function () { toast('비밀번호를 바꿨습니다.'); location.hash = '#dash'; });
      }, function (x) { err.textContent = x.message; err.hidden = false; });
    });
  }
  window.addEventListener('hashchange', route);
  if (SERVER) {
    api('GET', '/api/me').then(function (j) {
      ME = j.ok ? { name: j.name, role: j.role, mustChange: j.mustChange } : null;
      return ME && !ME.mustChange ? loadServerData() : null;
    }).then(null, function () { ME = null; }).then(route);
  } else { route(); }
})();
