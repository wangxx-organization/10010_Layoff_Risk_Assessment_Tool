/* app.js —— 界面状态机与渲染（数据经 adapter，计分经 scoring；不使用 innerHTML 拼接用户输入） */
(function () {
  'use strict';

  var STORAGE_KEY = 'risk10010_state_v1';
  var DEFAULT_LOAD_MS = 800;
  var FONT_STACK = '"Bahnschrift", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif';
  var BAND_COLORS = { low: '#6FE0B7', mid: '#F2C35C', high: '#FF9366', top: '#FF7A7A' };
  var ZONE_COLORS = { low: '#4FBF9A', mid: '#E0B04A', high: '#FF8A5C', top: '#F16A6A' };
  var FACTOR_COLORS = { cycle: '#D8F25A', ai: '#FF7A4D', protect: '#9DB3AA' };
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var adapter = window.RiskAdapter;
  var scoring = window.RiskScoring;

  var data = null;
  var ui = null;
  var params = { slow: null, fail: false, fresh: false, demo: null, record: false };

  var S = {
    view: 'cover',
    industryCode: '',
    role: '',
    answers: {},
    qIndex: 0,
    report: null,
    reportMeta: null,
    fromShare: false,
    pendingShare: null
  };

  var loadTimer = null;
  var toastTimer = null;
  var toastHideTimer = null;
  var failConsumed = false;

  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function button(cls, text) {
    var b = el('button', cls, text);
    b.type = 'button';
    return b;
  }

  function fillTemplate(tpl, map) {
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(map, k) ? String(map[k]) : m;
    });
  }

  function answerCount() {
    var n = 0;
    var qs = data.questions;
    for (var i = 0; i < qs.length; i++) if (Number.isInteger(S.answers[qs[i].id])) n += 1;
    return n;
  }

  function firstMissingIndex() {
    var qs = data.questions;
    for (var i = 0; i < qs.length; i++) {
      var idx = S.answers[qs[i].id];
      if (!(Number.isInteger(idx) && idx >= 0 && idx < qs[i].options.length)) return i;
    }
    return -1;
  }

  /* ---------- 本地草稿（只存行业/岗位/选项下标，答案不出浏览器） ---------- */

  function loadDraft() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return;
      if (adapter.isValidIndustry(obj.industryCode)) S.industryCode = obj.industryCode;
      if (typeof obj.role === 'string') S.role = obj.role.slice(0, 16);
      if (obj.answers && typeof obj.answers === 'object') {
        var qs = data.questions;
        for (var i = 0; i < qs.length; i++) {
          var idx = obj.answers[qs[i].id];
          if (Number.isInteger(idx) && idx >= 0 && idx < qs[i].options.length) S.answers[qs[i].id] = idx;
        }
      }
    } catch (e) { /* 本地存储不可用时静默降级为内存状态 */ }
  }

  function saveDraft() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        v: 1, industryCode: S.industryCode, role: S.role, answers: S.answers
      }));
    } catch (e) { /* ignore */ }
  }

  function clearDraft() {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  }

  function hasProgress() {
    if (S.industryCode || S.role) return true;
    for (var k in S.answers) if (Object.prototype.hasOwnProperty.call(S.answers, k)) return true;
    return false;
  }

  function syncChrome() {
    $('clearBtn').hidden = !hasProgress();
  }

  function mount(node) {
    document.body.dataset.view = S.view;
    var view = $('view');
    view.innerHTML = '';
    view.classList.remove('view-enter');
    view.appendChild(node);
    void view.offsetWidth;
    view.classList.add('view-enter');
    window.scrollTo(0, 0);
    syncChrome();
  }

  function svgEl(tag, attrs) {
    var n = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
      }
    }
    return n;
  }

  function factorCounts() {
    var out = { cycle: 0, ai: 0, protect: 0 };
    var qs = (data && data.questions) || [];
    for (var i = 0; i < qs.length; i++) {
      var f = qs[i].factor;
      if (Object.prototype.hasOwnProperty.call(out, f)) out[f] += 1;
    }
    return out;
  }

  function buildHeroRing() {
    var svg = svgEl('svg', { viewBox: '0 0 180 180', 'aria-hidden': 'true', focusable: 'false' });
    var CX = 90, CY = 90, R = 70;
    var qs = (data && data.questions) || [];
    var total = qs.length || 12;
    var step = 360 / total;
    var span = step * 0.7;

    svg.appendChild(svgEl('circle', { cx: CX, cy: CY, r: 84, fill: 'none', stroke: 'rgba(244,240,230,0.10)', 'stroke-width': 1 }));
    svg.appendChild(svgEl('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: 'rgba(244,240,230,0.08)', 'stroke-width': 10 }));

    for (var i = 0; i < total; i++) {
      var f = (qs[i] && qs[i].factor) || 'cycle';
      var a0 = -90 + i * step + (step - span) / 2;
      var a1 = a0 + span;
      var rad0 = a0 * Math.PI / 180;
      var rad1 = a1 * Math.PI / 180;
      var x0 = (CX + R * Math.cos(rad0)).toFixed(2);
      var y0 = (CY + R * Math.sin(rad0)).toFixed(2);
      var x1 = (CX + R * Math.cos(rad1)).toFixed(2);
      var y1 = (CY + R * Math.sin(rad1)).toFixed(2);
      svg.appendChild(svgEl('path', {
        d: 'M ' + x0 + ' ' + y0 + ' A ' + R + ' ' + R + ' 0 0 1 ' + x1 + ' ' + y1,
        fill: 'none',
        stroke: FACTOR_COLORS[f] || FACTOR_COLORS.cycle,
        'stroke-width': 10,
        'stroke-linecap': 'round'
      }));

      var tickA = (-90 + i * step) * Math.PI / 180;
      svg.appendChild(svgEl('line', {
        x1: (CX + 79 * Math.cos(tickA)).toFixed(2),
        y1: (CY + 79 * Math.sin(tickA)).toFixed(2),
        x2: (CX + 86 * Math.cos(tickA)).toFixed(2),
        y2: (CY + 86 * Math.sin(tickA)).toFixed(2),
        stroke: 'rgba(244,240,230,0.26)',
        'stroke-width': 1.5,
        'stroke-linecap': 'round'
      }));
    }
    return svg;
  }

  function cancelLoad() {
    if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
  }

  function toast(msg) {
    var t = $('toast');
    if (toastTimer) clearTimeout(toastTimer);
    if (toastHideTimer) clearTimeout(toastHideTimer);
    t.textContent = msg;
    t.hidden = false;
    t.classList.add('show');
    toastTimer = setTimeout(function () {
      t.classList.remove('show');
      toastHideTimer = setTimeout(function () { t.hidden = true; }, 220);
    }, 1700);
  }

  function stripUrlParams() {
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch (e) { /* ignore */ }
    params.fail = false;
    params.slow = null;
    params.demo = null;
    params.fresh = false;
  }

  /* ---------- 封面 ---------- */

  function renderCover() {
    cancelLoad();
    S.view = 'cover';
    var wrap = el('section', 'cover');
    wrap.appendChild(el('div', 'eyebrow', ui.coverEyebrow));
    wrap.appendChild(el('h1', '', ui.coverTitle));
    wrap.appendChild(el('p', 'cover-lede', ui.coverLede));

    var qs = data.questions;
    var fc = factorCounts();
    var fl = ui.factorLabels || { cycle: ui.factorCycle, ai: ui.factorAi, protect: ui.factorProtect };

    var art = el('div', 'hero-art');
    art.setAttribute('aria-hidden', 'true');
    art.appendChild(buildHeroRing());
    var center = el('div', 'dial-center');
    center.appendChild(el('span', 'dial-num', String(qs.length)));
    center.appendChild(el('span', 'dial-cap', '道题 · 两个因子'));
    art.appendChild(center);
    [
      ['callout-cycle', fl.cycle, fc.cycle],
      ['callout-ai', fl.ai, fc.ai],
      ['callout-protect', fl.protect, fc.protect]
    ].forEach(function (row) {
      var c = el('span', 'dial-callout ' + row[0]);
      c.appendChild(el('i'));
      c.appendChild(document.createTextNode(row[1] + ' '));
      c.appendChild(el('b', '', row[2] + ' 题'));
      art.appendChild(c);
    });
    wrap.appendChild(art);

    var list = el('div', 'preview-list');
    for (var i = 0; i < ui.coverCards.length; i++) {
      var c = ui.coverCards[i];
      var row = el('div', 'preview-row');
      row.appendChild(el('span', 'k', c.k));
      row.appendChild(el('span', 'v', c.v));
      list.appendChild(row);
    }
    wrap.appendChild(list);

    var acts = el('div', 'cover-actions');
    var cta = button('btn btn-lime btn-block', ui.coverCta);
    cta.id = 'startBtn';
    cta.addEventListener('click', startFlow);
    var demo = button('btn btn-text', ui.coverDemoCta);
    demo.id = 'demoBtn';
    demo.addEventListener('click', function () { runScenario('typical'); });
    acts.appendChild(cta);
    acts.appendChild(demo);
    wrap.appendChild(acts);

    wrap.appendChild(el('p', 'cover-note', ui.coverNote));
    mount(wrap);
  }

  function startFlow() {
    if (!hasProgress()) { renderProfile(); return; }
    var idx = firstMissingIndex();
    if (!S.industryCode && answerCount() === 0) { renderProfile(); return; }
    if (idx >= 0) {
      S.qIndex = idx;
      renderQuiz();
      return;
    }
    beginLoading();
  }

  function runScenario(key) {
    var sc = adapter.getScenarios()[key];
    if (!sc) { renderError('load'); return; }
    S.industryCode = adapter.isValidIndustry(sc.industry) ? sc.industry : '';
    S.role = typeof sc.role === 'string' ? sc.role.slice(0, 16) : '';
    S.answers = {};
    var qs = data.questions;
    for (var i = 0; i < qs.length; i++) {
      var v = sc.answers ? sc.answers[qs[i].id] : undefined;
      if (Number.isInteger(v) && v >= 0 && v < qs[i].options.length) S.answers[qs[i].id] = v;
    }
    S.qIndex = 0;
    saveDraft();
    beginLoading();
  }

  /* ---------- 行业 / 岗位 ---------- */

  function renderProfile() {
    cancelLoad();
    S.view = 'profile';
    var wrap = el('section', '');
    wrap.appendChild(el('div', 'step-tag', ui.profileStep));
    wrap.appendChild(el('h2', 'page-title', ui.profileTitle));
    wrap.appendChild(el('p', 'page-hint', ui.profileHint));

    var grid = el('div', 'ind-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', ui.profileTitle);
    var tip = el('div', 'inline-tip');
    var btns = [];
    adapter.getIndustries().forEach(function (ind) {
      var b = button('ind', '');
      b.appendChild(el('span', '', ind.name));
      b.appendChild(el('span', 'dot'));
      b.setAttribute('aria-pressed', ind.code === S.industryCode ? 'true' : 'false');
      b.addEventListener('click', function () {
        S.industryCode = ind.code;
        saveDraft();
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        tip.textContent = '';
        syncChrome();
      });
      btns.push(b);
      grid.appendChild(b);
    });
    wrap.appendChild(grid);
    tip.textContent = S.industryCode ? '' : ui.noIndustryTip;
    wrap.appendChild(tip);

    var field = el('div', 'field');
    var label = el('label', '', ui.roleLabel);
    label.setAttribute('for', 'roleInput');
    var input = el('input');
    input.id = 'roleInput';
    input.type = 'text';
    input.maxLength = 16;
    input.autocomplete = 'off';
    input.placeholder = ui.rolePlaceholder;
    input.value = S.role;
    input.addEventListener('input', function () {
      if (input.value.length > 16) input.value = input.value.slice(0, 16);
      S.role = input.value;
      saveDraft();
      syncChrome();
    });
    field.appendChild(label);
    field.appendChild(input);
    wrap.appendChild(field);

    var acts = el('div', 'page-actions');
    var next = button('btn btn-primary btn-block', ui.profileNext);
    next.id = 'profileNext';
    next.addEventListener('click', function () {
      if (input.value.length > 16) input.value = input.value.slice(0, 16);
      S.role = input.value;
      saveDraft();
      if (!S.industryCode) tip.textContent = ui.noIndustryTip;
      var idx = firstMissingIndex();
      S.qIndex = idx >= 0 ? idx : 0;
      renderQuiz();
    });
    var back = button('btn btn-ghost btn-block', ui.profileBack);
    back.addEventListener('click', function () {
      S.role = input.value;
      saveDraft();
      renderCover();
    });
    acts.appendChild(next);
    acts.appendChild(back);
    wrap.appendChild(acts);
    mount(wrap);
  }

  /* ---------- 答题 ---------- */

  function renderQuiz() {
    cancelLoad();
    S.view = 'quiz';
    var qs = data.questions;
    var total = qs.length;
    if (S.qIndex < 0) S.qIndex = 0;
    if (S.qIndex > total - 1) S.qIndex = total - 1;
    var q = qs[S.qIndex];
    var factorNames = ui.factorLabels || { cycle: ui.factorCycle, ai: ui.factorAi, protect: ui.factorProtect };

    var wrap = el('section', '');
    var head = el('div', 'quiz-head');
    head.appendChild(el('span', 'quiz-count', fillTemplate(ui.quizStep, { n: S.qIndex + 1, total: total })));
    head.appendChild(el('span', 'factor-chip ' + q.factor, factorNames[q.factor] || ''));
    wrap.appendChild(head);

    var track = el('div', 'progress-track');
    var segs = [];
    for (var p = 0; p < total; p++) {
      var seg = el('span', 'seg ' + (qs[p].factor || 'cycle'));
      if (Number.isInteger(S.answers[qs[p].id])) seg.classList.add('on');
      if (p === S.qIndex) seg.classList.add('cur');
      segs.push(seg);
      track.appendChild(seg);
    }
    wrap.appendChild(track);

    var card = el('div', 'question-card f-' + q.factor);
    card.id = 'qCard';
    card.appendChild(el('h2', 'question-title', q.title));

    var optsBox = el('div', 'options');
    optsBox.setAttribute('role', 'radiogroup');
    optsBox.setAttribute('aria-label', q.title);

    var err = el('div', 'opt-error');
    err.id = 'qErr';
    err.setAttribute('role', 'alert');

    var optBtns = [];
    function select(idx, focus) {
      S.answers[q.id] = idx;
      saveDraft();
      optBtns.forEach(function (b, i) { b.setAttribute('aria-checked', i === idx ? 'true' : 'false'); });
      if (segs[S.qIndex]) segs[S.qIndex].classList.add('on');
      err.textContent = '';
      syncChrome();
      if (focus && optBtns[idx]) optBtns[idx].focus();
    }

    q.options.forEach(function (opt, i) {
      var b = button('opt', '');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', S.answers[q.id] === i ? 'true' : 'false');
      b.appendChild(el('span', 'tag', String.fromCharCode(65 + i)));
      b.appendChild(el('span', 'txt', opt.label));
      b.addEventListener('click', function () { select(i, false); });
      b.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') {
          ev.preventDefault();
          select((i + 1) % q.options.length, true);
        } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') {
          ev.preventDefault();
          select((i - 1 + q.options.length) % q.options.length, true);
        }
      });
      optBtns.push(b);
      optsBox.appendChild(b);
    });

    card.appendChild(optsBox);
    card.appendChild(err);
    wrap.appendChild(card);

    var nav = el('div', 'quiz-nav');
    var prev = button('btn btn-ghost btn-prev', S.qIndex === 0 ? ui.profileBack : ui.quizPrev);
    prev.id = 'prevBtn';
    prev.addEventListener('click', function () {
      if (S.qIndex === 0) { renderProfile(); return; }
      S.qIndex -= 1;
      renderQuiz();
    });

    var next = button('btn btn-primary btn-next', S.qIndex === total - 1 ? ui.quizSubmit : ui.quizNext);
    next.id = 'nextBtn';
    next.addEventListener('click', function () {
      if (!Number.isInteger(S.answers[q.id])) {
        err.textContent = ui.quizError;
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
        return;
      }
      if (S.qIndex < total - 1) {
        S.qIndex += 1;
        renderQuiz();
        return;
      }
      var missing = scoring.validateAnswers(data, S.answers);
      if (missing.length) {
        var mi = -1;
        for (var i = 0; i < qs.length; i++) if (qs[i].id === missing[0]) { mi = i; break; }
        S.qIndex = mi >= 0 ? mi : 0;
        renderQuiz();
        var e = $('qErr');
        if (e) e.textContent = ui.quizError;
        return;
      }
      beginLoading();
    });

    nav.appendChild(prev);
    nav.appendChild(next);
    wrap.appendChild(nav);
    mount(wrap);
  }

  /* ---------- 计算中 / 错误态 ---------- */

  function beginLoading() {
    cancelLoad();
    S.view = 'loading';
    var wrap = el('section', 'state-card');
    wrap.setAttribute('role', 'status');
    var orbit = el('div', 'orbit');
    orbit.setAttribute('aria-hidden', 'true');
    orbit.appendChild(el('span', 'orbit-a'));
    orbit.appendChild(el('span', 'orbit-b'));
    orbit.appendChild(el('span', 'orbit-core'));
    wrap.appendChild(orbit);
    var sk = el('div', 'skeleton');
    sk.appendChild(el('div', 'sk-line sk-big'));
    sk.appendChild(el('div', 'sk-line w90'));
    sk.appendChild(el('div', 'sk-line w70'));
    sk.appendChild(el('div', 'sk-line w40'));
    wrap.appendChild(sk);
    wrap.appendChild(el('div', 'loading-title', ui.loadingText));
    wrap.appendChild(el('div', 'loading-sub', ui.loadingSub));
    mount(wrap);

    var dur = params.slow != null ? params.slow : DEFAULT_LOAD_MS;
    loadTimer = setTimeout(function () {
      loadTimer = null;
      finishLoading();
    }, dur);
  }

  function finishLoading() {
    if (params.fail && !failConsumed && !S.pendingShare) {
      failConsumed = true;
      renderError('load');
      return;
    }
    var res;
    if (S.pendingShare) {
      var sh = S.pendingShare;
      S.pendingShare = null;
      res = {
        report: scoring.computeFromScores(data, sh.C, sh.A, sh.P),
        meta: {
          industryCode: adapter.isValidIndustry(sh.industryCode) ? sh.industryCode : 'other',
          role: '',
          fromShare: true
        }
      };
    } else {
      var missing = scoring.validateAnswers(data, S.answers);
      if (missing.length) {
        var mi = -1;
        for (var i = 0; i < data.questions.length; i++) {
          if (data.questions[i].id === missing[0]) { mi = i; break; }
        }
        S.qIndex = mi >= 0 ? mi : 0;
        renderQuiz();
        var e = $('qErr');
        if (e) e.textContent = ui.quizError;
        return;
      }
      var rep = scoring.computeScores(data, S.answers);
      if (!rep) { renderError('load'); return; }
      res = {
        report: rep,
        meta: {
          industryCode: S.industryCode || 'other',
          role: S.role || '',
          fromShare: false
        }
      };
    }
    S.report = res.report;
    S.reportMeta = res.meta;
    S.fromShare = res.meta.fromShare;
    renderReport();
  }

  function renderError(kind) {
    cancelLoad();
    S.view = 'error';
    var isShare = kind === 'share';
    var wrap = el('section', 'state-card');
    wrap.appendChild(el('div', 'state-emoji', '!'));
    wrap.appendChild(el('div', 'error-title', isShare ? ui.shareErrorTitle : ui.errorTitle));
    wrap.appendChild(el('div', 'error-sub', isShare ? ui.shareErrorSub : ui.errorSub));

    var row = el('div', 'btn-row');
    if (!isShare) {
      var retry = button('btn btn-primary', ui.errorRetry);
      retry.id = 'retryBtn';
      retry.addEventListener('click', function () { beginLoading(); });
      row.appendChild(retry);
    }
    var home = button(isShare ? 'btn btn-primary' : 'btn btn-ghost', isShare ? ui.home : ui.errorHome);
    home.id = 'errorHomeBtn';
    home.addEventListener('click', function () {
      if (isShare) stripUrlParams();
      S.pendingShare = null;
      S.report = null;
      S.reportMeta = null;
      S.fromShare = false;
      renderCover();
    });
    row.appendChild(home);
    wrap.appendChild(row);
    mount(wrap);
  }

  /* ---------- 结果报告 ---------- */

  function bandZones() {
    var bands = data.rules.bands;
    var prev = 0;
    var out = [];
    for (var i = 0; i < bands.length; i++) {
      out.push({ key: bands[i].key, name: bands[i].name, width: Math.max(0, bands[i].max - prev) });
      prev = bands[i].max;
    }
    return out;
  }

  function factorCard(name, val, colorCls, sub) {
    var card = el('div', 'factor-card ' + colorCls);
    var row = el('div', 'factor-row');
    row.appendChild(el('span', 'factor-name', name));
    var v = el('span', 'factor-val', val);
    v.appendChild(el('small', '', '/100'));
    row.appendChild(v);
    card.appendChild(row);
    var bar = el('div', 'factor-bar');
    var f = el('div', 'factor-fill ' + colorCls);
    f.style.width = '0%';
    var target = Math.max(0, Math.min(100, val)) + '%';
    setTimeout(function () { f.style.width = target; }, 50);
    bar.appendChild(f);
    card.appendChild(bar);
    if (sub) card.appendChild(el('div', 'factor-sub', sub));
    return card;
  }

  function renderReport() {
    cancelLoad();
    S.view = 'report';
    var rep = S.report;
    var meta = S.reportMeta || { industryCode: 'other', role: '', fromShare: false };
    var ind = adapter.getIndustry(meta.industryCode);
    var wrap = el('section', 'report');

    if (meta.fromShare) {
      var shareBtn = button('share-banner', '');
      shareBtn.id = 'shareRetestBtn';
      shareBtn.appendChild(el('span', '', ui.shareFrom));
      shareBtn.addEventListener('click', function () {
        stripUrlParams();
        S.fromShare = false;
        S.report = null;
        S.reportMeta = null;
        S.pendingShare = null;
        startFlow();
      });
      wrap.appendChild(shareBtn);
    }

    var rhead = el('div', 'report-head');
    rhead.appendChild(el('span', 'report-kicker', ui.reportKicker));
    wrap.appendChild(rhead);
    wrap.appendChild(el('div', 'role-line', ind.name + ' · ' + (meta.role || ui.defaultRoleLabel)));

    var scoreCard = el('div', 'score-card');
    var stop = el('div', 'score-top');
    stop.appendChild(el('span', 'score-kicker', ui.scoreUnit));
    stop.appendChild(el('span', 'band-chip band-' + rep.bandKey, rep.bandName));
    scoreCard.appendChild(stop);

    var srow = el('div', 'score-row');
    srow.appendChild(el('span', 'score-num tone-' + rep.bandKey, rep.T));
    srow.appendChild(el('span', 'score-denom', ui.scoreSuffix));
    scoreCard.appendChild(srow);

    var zones = bandZones();
    var scale = el('div', 'score-scale');
    var bar = el('div', 'scale-bar');
    var labels = el('div', 'scale-labels');
    zones.forEach(function (z) {
      var zn = el('span', 'scale-zone z-' + z.key);
      zn.style.width = z.width + '%';
      bar.appendChild(zn);
      var lb = el('span', '', z.name);
      lb.style.width = z.width + '%';
      labels.appendChild(lb);
    });
    scale.appendChild(bar);
    var marker = el('span', 'scale-marker');
    marker.style.left = Math.max(0, Math.min(100, rep.T)) + '%';
    scale.appendChild(marker);
    scale.appendChild(labels);
    scoreCard.appendChild(scale);

    scoreCard.appendChild(el('p', 'band-summary', rep.bandSummary));
    var base = ui.baselinePrefix + '：' + ind.name + ' · ' + ui.factorCycle + ' ' + ind.baseCycle + ' · ' + ui.factorAi + ' ' + ind.baseAi;
    scoreCard.appendChild(el('div', 'baseline', base));
    wrap.appendChild(scoreCard);

    var readings = el('div', 'readings');
    readings.appendChild(factorCard(ui.factorCycle, rep.C, 'cycle', ui.factorCycleSub));
    readings.appendChild(factorCard(ui.factorAi, rep.A, 'ai', ui.factorAiSub));

    var pcard = el('div', 'factor-card protect');
    var phead = el('div', 'protect-head');
    phead.appendChild(el('span', 'factor-name', ui.factorProtect));
    var pval = el('span', 'protect-val', rep.P);
    pval.appendChild(el('small', '', '/100'));
    phead.appendChild(pval);
    pcard.appendChild(phead);
    pcard.appendChild(el('p', 'protect-text', rep.protectText));
    readings.appendChild(pcard);
    wrap.appendChild(readings);

    var dom = el('div', 'panel dom-panel');
    dom.appendChild(el('div', 'panel-label', ui.dominanceLabel));
    dom.appendChild(el('h3', 'dom-headline', rep.headline));
    dom.appendChild(el('p', 'dom-text', rep.text));
    wrap.appendChild(dom);

    var act = el('div', 'panel');
    act.appendChild(el('h3', 'actions-title', ui.actionsTitle));
    var ol = el('ol', 'action-list');
    rep.actions.forEach(function (a) { ol.appendChild(el('li', '', a)); });
    act.appendChild(ol);
    wrap.appendChild(act);

    var how = el('details', 'how');
    how.appendChild(el('summary', '', ui.howTitle));
    how.appendChild(el('p', '', ui.howText));
    how.appendChild(el('p', 'how-note', ui.howNote));
    wrap.appendChild(how);

    wrap.appendChild(el('p', 'disclaimer', ui.disclaimer));

    var actions = el('div', 'report-actions');

    var row1 = el('div', 'btn-row');
    var copyTextBtn = button('btn btn-ghost', ui.copyText);
    copyTextBtn.id = 'copyTextBtn';
    copyTextBtn.addEventListener('click', function () {
      copyToClipboard(buildShareText(rep, meta)).then(function (ok) {
        toast(ok ? ui.copied : ui.copyFail);
      });
    });
    var copyLinkBtn = button('btn btn-ghost', ui.copyLink);
    copyLinkBtn.id = 'copyLinkBtn';
    copyLinkBtn.addEventListener('click', function () {
      var link = buildShareUrl(rep, meta.industryCode);
      if (!link) {
        toast(ui.shareFallbackLink);
        return;
      }
      copyToClipboard(link).then(function (ok) {
        toast(ok ? ui.copied : ui.copyFail);
      });
    });
    row1.appendChild(copyTextBtn);
    row1.appendChild(copyLinkBtn);
    actions.appendChild(row1);

    var row2 = el('div', 'btn-row');
    var saveBtn = button('btn btn-primary', ui.saveCard);
    saveBtn.id = 'saveCardBtn';
    saveBtn.addEventListener('click', function () { openCardModal(rep, ind, meta); });
    var retestBtn = button('btn btn-ghost', ui.retest);
    retestBtn.id = 'retestBtn';
    retestBtn.addEventListener('click', function () {
      if (S.fromShare) {
        stripUrlParams();
        S.industryCode = '';
        S.role = '';
      }
      S.answers = {};
      S.qIndex = 0;
      S.report = null;
      S.reportMeta = null;
      S.fromShare = false;
      S.pendingShare = null;
      saveDraft();
      renderProfile();
    });
    row2.appendChild(saveBtn);
    row2.appendChild(retestBtn);
    actions.appendChild(row2);

    var homeBtn = button('btn btn-ghost btn-block', ui.home);
    homeBtn.id = 'reportHomeBtn';
    homeBtn.addEventListener('click', function () {
      if (S.fromShare) stripUrlParams();
      S.answers = {};
      S.report = null;
      S.reportMeta = null;
      S.fromShare = false;
      S.pendingShare = null;
      saveDraft();
      renderCover();
    });
    actions.appendChild(homeBtn);
    wrap.appendChild(actions);

    mount(wrap);
  }

  /* ---------- 分享文案 / 链接 / 复制 ---------- */

  function buildShareUrl(rep, industryCode) {
    if (window.location.protocol === 'file:') return '';
    var code = adapter.isValidIndustry(industryCode) ? industryCode : 'other';
    var q = adapter.buildShareQuery(rep.C, rep.A, rep.P, code);
    return window.location.href.split('#')[0].split('?')[0] + '?' + q;
  }

  function buildShareText(rep, meta) {
    var head = fillTemplate(ui.shareRoleLess, {
      T: rep.T, band: rep.bandName, C: rep.C, A: rep.A, headline: rep.headline
    });
    var link = buildShareUrl(rep, meta.industryCode);
    return head + '\n' + ui.shareTail + '\n' + (link || ui.shareFallbackLink);
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  /* ---------- 结果卡（Canvas 1080×1350） ---------- */

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var lines = [];
    var line = '';
    var noStart = '，。、；：？！）」』】》,.;:?!)';
    var s = String(text || '');
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      var test = line + ch;
      if (line && ctx.measureText(test).width > maxWidth) {
        if (noStart.indexOf(ch) >= 0) { line = test; continue; }
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
      lines[maxLines - 1] = last + '…';
    }
    return lines;
  }

  function drawCard(canvas, rep, ind, role) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var W = 1080, H = 1350;
    var bandColor = BAND_COLORS[rep.bandKey] || BAND_COLORS.mid;
    var x = 84;
    var innerW = W - x * 2;
    var cream = '#F6F2E8';

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0C1B17';
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(1000, 40, 0, 1000, 40, 760);
    glow.addColorStop(0, 'rgba(216,242,90,0.16)');
    glow.addColorStop(1, 'rgba(216,242,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    var glow2 = ctx.createRadialGradient(40, 1320, 0, 40, 1320, 700);
    glow2.addColorStop(0, 'rgba(255,122,77,0.12)');
    glow2.addColorStop(1, 'rgba(255,122,77,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(244,240,230,0.035)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx <= W; gx += 90) {
      ctx.beginPath(); ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, H); ctx.stroke();
    }
    for (var gy = 0; gy <= H; gy += 90) {
      ctx.beginPath(); ctx.moveTo(0, gy + 0.5); ctx.lineTo(W, gy + 0.5); ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(244,240,230,0.07)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(1000, 20, 240, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(216,242,90,0.10)';
    ctx.beginPath(); ctx.arc(1000, 20, 310, 0, Math.PI * 2); ctx.stroke();

    roundRectPath(ctx, 40, 40, W - 80, H - 80, 44);
    ctx.strokeStyle = 'rgba(244,240,230,0.10)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#F3EFE4';
    ctx.font = '700 30px ' + FONT_STACK;
    ctx.fillText(ui.cardTitle, x, 112);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8FA69D';
    ctx.font = '500 24px ' + FONT_STACK;
    ctx.fillText(ui.cardSub, x + innerW, 112);
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(244,240,230,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 146); ctx.lineTo(x + innerW, 146); ctx.stroke();

    ctx.font = '700 26px ' + FONT_STACK;
    var nameW = ctx.measureText(ind.name).width + 66;
    roundRectPath(ctx, x, 164, nameW, 48, 24);
    ctx.fillStyle = 'rgba(216,242,90,0.09)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(216,242,90,0.32)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#D8F25A';
    ctx.beginPath(); ctx.arc(x + 28, 188, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E9F7B8';
    ctx.fillText(ind.name, x + 44, 197);

    ctx.fillStyle = '#9FB5AC';
    ctx.font = '600 28px ' + FONT_STACK;
    ctx.fillText(ui.scoreUnit, x, 282);

    ctx.font = '800 36px ' + FONT_STACK;
    var bandW = ctx.measureText(rep.bandName).width + 72;
    var chipX = x + innerW - bandW;
    roundRectPath(ctx, chipX, 244, bandW, 58, 29);
    ctx.fillStyle = bandColor;
    ctx.fill();
    ctx.fillStyle = '#0C1B17';
    ctx.beginPath(); ctx.arc(chipX + 30, 273, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillText(rep.bandName, chipX + 46, 286);

    ctx.textAlign = 'left';
    ctx.fillStyle = bandColor;
    ctx.font = '800 214px ' + FONT_STACK;
    var scoreStr = String(rep.T);
    ctx.fillText(scoreStr, x - 6, 490);
    var scoreW = ctx.measureText(scoreStr).width;
    ctx.fillStyle = '#93AAA1';
    ctx.font = '600 38px ' + FONT_STACK;
    ctx.fillText(ui.scoreSuffix, x - 6 + scoreW + 14, 490);

    var zones = bandZones();
    var barX = x;
    var barY = 526;
    var barH = 10;
    var gap = 4;
    var usable = innerW - gap * (zones.length - 1);
    ctx.save();
    roundRectPath(ctx, barX, barY, innerW, barH, 5);
    ctx.clip();
    var zx = barX;
    for (var zi = 0; zi < zones.length; zi++) {
      var zw = usable * zones[zi].width / 100;
      ctx.fillStyle = ZONE_COLORS[zones[zi].key] || '#888';
      ctx.fillRect(zx, barY, zw, barH);
      ctx.fillStyle = '#0C1B17';
      ctx.fillRect(zx + zw, barY, gap, barH);
      zx += zw + gap;
    }
    ctx.restore();
    var mx = barX + innerW * Math.max(0, Math.min(100, rep.T)) / 100;
    roundRectPath(ctx, mx - 4, barY - 10, 8, 30, 4);
    ctx.fillStyle = cream;
    ctx.fill();

    ctx.fillStyle = '#D9E4DE';
    ctx.font = '500 31px ' + FONT_STACK;
    var sumLines = wrapLines(ctx, rep.bandSummary, innerW, 3);
    var sy = 598;
    for (var si = 0; si < sumLines.length; si++) {
      ctx.fillText(sumLines[si], x, sy);
      sy += 42;
    }

    ctx.strokeStyle = 'rgba(244,240,230,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 722); ctx.lineTo(x + innerW, 722); ctx.stroke();

    var rows = [
      { name: ui.factorCycle, val: rep.C, color: ZONE_COLORS.low, key: 'cycle' },
      { name: ui.factorAi, val: rep.A, color: FACTOR_COLORS.ai, key: 'ai' },
      { name: ui.factorProtect, val: rep.P, color: FACTOR_COLORS.protect, key: 'protect' }
    ];
    for (var j = 0; j < rows.length; j++) {
      var r = rows[j];
      var ry = 768 + j * 82;
      roundRectPath(ctx, x, ry - 18, 12, 12, 3);
      ctx.fillStyle = r.color;
      ctx.fill();
      ctx.fillStyle = '#F3EFE4';
      ctx.font = '700 28px ' + FONT_STACK;
      ctx.textAlign = 'left';
      ctx.fillText(r.name, x + 24, ry - 4);
      ctx.textAlign = 'right';
      ctx.font = '800 30px ' + FONT_STACK;
      ctx.fillText(r.val + '/100', x + innerW, ry - 4);
      ctx.textAlign = 'left';
      var trackY = ry + 16;
      roundRectPath(ctx, x, trackY, innerW, 16, 8);
      ctx.fillStyle = 'rgba(244,240,230,0.10)';
      ctx.fill();
      var fw = Math.max(16, Math.round(innerW * Math.max(0, Math.min(100, r.val)) / 100));
      roundRectPath(ctx, x, trackY, fw, 16, 8);
      ctx.fillStyle = r.color;
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(244,240,230,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 1000); ctx.lineTo(x + innerW, 1000); ctx.stroke();

    ctx.fillStyle = '#8FA69D';
    ctx.font = '700 24px ' + FONT_STACK;
    ctx.fillText(ui.dominanceLabel, x, 1040);
    ctx.fillStyle = '#F6F2E8';
    ctx.font = '800 40px ' + FONT_STACK;
    ctx.fillText(rep.headline, x, 1092);
    ctx.fillStyle = '#B9CBC2';
    ctx.font = '500 26px ' + FONT_STACK;
    var domLines = wrapLines(ctx, rep.text, innerW, 3);
    var dy = 1134;
    for (var k = 0; k < domLines.length; k++) {
      ctx.fillText(domLines[k], x, dy);
      dy += 38;
    }

    ctx.strokeStyle = 'rgba(244,240,230,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 1242); ctx.lineTo(x + innerW, 1242); ctx.stroke();

    ctx.font = '700 23px ' + FONT_STACK;
    var pText = ui.cardFooter1;
    var pw = ctx.measureText(pText).width + 44;
    roundRectPath(ctx, x, 1258, pw, 42, 21);
    ctx.fillStyle = '#D8F25A';
    ctx.fill();
    ctx.fillStyle = '#10221C';
    ctx.textBaseline = 'middle';
    ctx.fillText(pText, x + 22, 1280);
    ctx.textBaseline = 'alphabetic';

    ctx.textAlign = 'right';
    ctx.fillStyle = '#82998F';
    ctx.font = '500 23px ' + FONT_STACK;
    ctx.fillText(ui.cardFooter2, x + innerW, 1287);
    ctx.textAlign = 'left';
  }

  function openCardModal(rep, ind, meta) {
    var canvas = $('cardCanvas');
    drawCard(canvas, rep, ind, meta.role);
    var modal = $('modal');
    var save = $('cardSave');
    try { save.href = canvas.toDataURL('image/png'); } catch (e) { save.href = '#'; }
    save.setAttribute('download', '裁员风险评估仪_结果卡_' + rep.T + '.png');
    save.textContent = ui.cardSave;
    $('cardClose').textContent = ui.cardClose;
    modal.hidden = false;
    save.focus();
  }

  function closeCardModal() {
    $('modal').hidden = true;
  }

  /* ---------- 启动 / 全局事件 ---------- */

  function parseParams() {
    var sp = null;
    try { sp = new URLSearchParams(window.location.search || ''); } catch (e) { sp = null; }
    if (!sp) return;
    var slow = sp.get('slow');
    if (slow !== null && /^\d{1,5}$/.test(slow)) {
      params.slow = Math.min(10000, Math.max(0, parseInt(slow, 10)));
    }
    params.fail = sp.get('fail') === '1';
    params.fresh = sp.get('fresh') === '1';
    params.record = sp.get('record') === '1';
    var demo = sp.get('demo');
    params.demo = demo && /^(typical|extremeLow|extremeHigh)$/.test(demo) ? demo : null;
  }

  function renderFatal(title, sub) {
    document.body.dataset.view = 'error';
    var wrap = el('section', 'state-card');
    wrap.appendChild(el('div', 'state-emoji', '!'));
    wrap.appendChild(el('div', 'error-title', title));
    wrap.appendChild(el('div', 'error-sub', sub));
    var view = $('view');
    view.innerHTML = '';
    view.appendChild(wrap);
  }

  function boot() {
    params = { slow: null, fail: false, fresh: false, demo: null, record: false };
    parseParams();
    document.body.dataset.record = params.record ? '1' : '0';

    if (!adapter.init(window.RISK_DEMO_DATA)) {
      renderFatal('页面初始化失败', '数据未加载，请刷新页面重试。');
      return;
    }
    data = window.RISK_DEMO_DATA;
    if (scoring.validateData(data).length) {
      renderFatal('页面初始化失败', '数据校验未通过，请刷新页面重试。');
      return;
    }

    ui = adapter.getUi();
    document.title = ui.brand;
    $('brandBtn').textContent = ui.brand;
    $('clearBtn').textContent = ui.clearLocal;
    $('demoLine').textContent = ui.demoLine;
    $('footNote').textContent = ui.footNote;

    loadDraft();
    if (params.fresh) {
      clearDraft();
      S.industryCode = '';
      S.role = '';
      S.answers = {};
      S.qIndex = 0;
    }

    $('brandBtn').addEventListener('click', function () {
      if (S.view === 'cover') return;
      if (S.fromShare || S.pendingShare) stripUrlParams();
      S.report = null;
      S.reportMeta = null;
      S.fromShare = false;
      S.pendingShare = null;
      renderCover();
    });

    $('clearBtn').addEventListener('click', function () {
      clearDraft();
      S.industryCode = '';
      S.role = '';
      S.answers = {};
      S.qIndex = 0;
      S.report = null;
      S.reportMeta = null;
      S.fromShare = false;
      S.pendingShare = null;
      failConsumed = false;
      renderCover();
      toast(ui.cleared);
    });

    $('cardClose').addEventListener('click', closeCardModal);
    $('modal').addEventListener('click', function (ev) {
      if (ev.target === $('modal')) closeCardModal();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('modal').hidden) closeCardModal();
    });

    var rawSearch = window.location.search || '';
    var share = adapter.parseShareParams(rawSearch);
    if (share) {
      S.pendingShare = share;
      beginLoading();
      return;
    }
    if (/(?:^\?|&)r=1(?:&|$)/.test(rawSearch)) {
      renderError('share');
      return;
    }
    if (params.demo && data.scenarios && data.scenarios[params.demo]) {
      runScenario(params.demo);
      return;
    }
    renderCover();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.RiskApp = {
    getView: function () { return S.view; }
  };
})();
