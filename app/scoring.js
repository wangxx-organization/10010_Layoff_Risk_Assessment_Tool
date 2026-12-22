/* scoring.js —— 纯函数计分（浏览器 + Node 均可用；不含任何界面逻辑） */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (root) { root.RiskScoring = api; }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  function validateData(data) {
    var errs = [];
    if (!data) return ['data is empty'];
    if (!Array.isArray(data.industries) || !data.industries.length) errs.push('industries missing');
    if (!Array.isArray(data.questions) || data.questions.length !== 12) errs.push('questions must be 12');
    if (!data.rules || !data.rules.weights || !Array.isArray(data.rules.bands)) errs.push('rules missing');
    if (!data.ui) errs.push('ui copy missing');
    return errs;
  }

  function validateAnswers(data, answers) {
    var missing = [];
    var list = (data && data.questions) || [];
    for (var i = 0; i < list.length; i++) {
      var q = list[i];
      var idx = answers ? answers[q.id] : undefined;
      if (!(Number.isInteger(idx) && idx >= 0 && idx < q.options.length)) missing.push(q.id);
    }
    return missing;
  }

  function factorScore(data, answers, factor) {
    var qs = data.questions.filter(function (q) { return q.factor === factor; });
    if (!qs.length) return null;
    var sum = 0;
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i];
      var idx = answers ? answers[q.id] : undefined;
      if (!(Number.isInteger(idx) && idx >= 0 && idx < q.options.length)) return null;
      sum += q.options[idx].score;
    }
    return Math.round((sum / qs.length) / 4 * 100);
  }

  function bandFor(rules, total) {
    var bands = rules.bands || [];
    for (var i = 0; i < bands.length; i++) {
      if (total <= bands[i].max) return bands[i];
    }
    return bands[bands.length - 1];
  }

  function dominanceKey(C, A, T) {
    if (C >= A + 10) return 'cycle';
    if (A >= C + 10) return 'ai';
    if (Math.abs(C - A) < 10) return T >= 55 ? 'both' : 'balanced';
    return 'balanced';
  }

  function pickActions(data, domKey, P) {
    var acts = (data.rules && data.rules.actions) || {};
    var base = (acts[domKey] || []).slice(0, 2);
    var third = P < data.rules.protectThreshold ? acts.protectLow : acts.protectHigh;
    if (third) base = base.concat([third]);
    return base.slice(0, 3);
  }

  function protectText(ui, P, lowThreshold, highThreshold) {
    if (P < lowThreshold) return ui.protectLow;
    if (P < highThreshold) return ui.protectMid;
    return ui.protectHigh;
  }

  function computeFromScores(data, C, A, P) {
    var r = data.rules;
    C = clamp(Math.round(C), 0, 100);
    A = clamp(Math.round(A), 0, 100);
    P = clamp(Math.round(P), 0, 100);
    var rawTotal = Math.round(r.weights.cycle * C + r.weights.ai * A);
    var T = clamp(rawTotal, r.clampMin, r.clampMax);
    var band = bandFor(r, T);
    var domKey = dominanceKey(C, A, T);
    var dom = r.dominance[domKey];
    var highThreshold = typeof r.protectHighThreshold === 'number' ? r.protectHighThreshold : 75;
    return {
      C: C, A: A, P: P, T: T,
      bandKey: band.key,
      bandName: band.name,
      bandSummary: band.summary,
      domKey: domKey,
      headline: dom.headline,
      text: dom.text,
      actions: pickActions(data, domKey, P),
      protectText: protectText(data.ui, P, r.protectThreshold, highThreshold)
    };
  }

  function computeScores(data, answers) {
    var C = factorScore(data, answers, 'cycle');
    var A = factorScore(data, answers, 'ai');
    var P = factorScore(data, answers, 'protect');
    if (C === null || A === null || P === null) return null;
    return computeFromScores(data, C, A, P);
  }

  return {
    clamp: clamp,
    validateData: validateData,
    validateAnswers: validateAnswers,
    factorScore: factorScore,
    bandFor: bandFor,
    dominanceKey: dominanceKey,
    computeFromScores: computeFromScores,
    computeScores: computeScores
  };
});
