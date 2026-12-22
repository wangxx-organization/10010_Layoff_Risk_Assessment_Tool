/* adapter.js —— 数据读取与分享参数适配层（界面不直接碰原始数据源） */
(function (root) {
  'use strict';

  var state = { data: null, error: null };

  function init(raw) {
    var data = raw || (root ? root.RISK_DEMO_DATA : null);
    if (!data || !Array.isArray(data.industries) || !Array.isArray(data.questions) || !data.rules) {
      state.error = 'RISK_DEMO_DATA not loaded';
      return false;
    }
    state.data = data;
    state.error = null;
    return true;
  }

  function ensure() {
    if (!state.data && !init()) throw new Error('RISK_DEMO_DATA not loaded');
    return state.data;
  }

  function getIndustry(code) {
    var list = ensure().industries;
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    for (var j = 0; j < list.length; j++) if (list[j].code === 'other') return list[j];
    return list[0];
  }

  function isValidIndustry(code) {
    return ensure().industries.some(function (i) { return i.code === code; });
  }

  // 解析分享链接参数：?c=..&a=..&p=..&i=..&r=1；非法返回 null
  function parseShareParams(search) {
    var p;
    try { p = new URLSearchParams(search || ''); } catch (e) { return null; }
    if (p.get('r') !== '1') return null;
    var fields = { c: p.get('c'), a: p.get('a'), p: p.get('p') };
    var out = {};
    for (var k in fields) {
      if (fields[k] === null || !/^\d{1,3}$/.test(fields[k])) return null;
      var n = parseInt(fields[k], 10);
      if (n < 0 || n > 100) return null;
      out[k] = n;
    }
    var i = p.get('i') || 'other';
    if (!isValidIndustry(i)) return null;
    return { C: out.c, A: out.a, P: out.p, industryCode: i };
  }

  function buildShareQuery(C, A, P, industryCode) {
    var code = isValidIndustry(industryCode) ? industryCode : 'other';
    return 'c=' + encodeURIComponent(C) + '&a=' + encodeURIComponent(A) + '&p=' + encodeURIComponent(P) + '&i=' + encodeURIComponent(code) + '&r=1';
  }

  var api = {
    init: init,
    isReady: function () { return !!state.data; },
    getError: function () { return state.error; },
    getMeta: function () { return ensure().meta; },
    getUi: function () { return ensure().ui; },
    getIndustries: function () { return ensure().industries; },
    getQuestions: function () { return ensure().questions; },
    getRules: function () { return ensure().rules; },
    getScenarios: function () { return ensure().scenarios || {}; },
    getIndustry: getIndustry,
    isValidIndustry: isValidIndustry,
    parseShareParams: parseShareParams,
    buildShareQuery: buildShareQuery
  };

  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (root) { root.RiskAdapter = api; }
})(typeof window !== 'undefined' ? window : null);
