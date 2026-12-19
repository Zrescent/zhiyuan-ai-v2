/*
 * model.js — 对比模块数据模型与规则引擎（独立模块，本地计算，不联网）
 *
 * 暴露 window.ZYModel：
 *   load()                       加载维度/项目/意愿/规则数据（fetch 失败自动降级到内嵌数据）
 *   allItems() / findItem(id,type)
 *   displayRows(items, mode, weights)  生成对比表行（含筛选逻辑）
 *   focusKeys(weights)           当前在意的维度 key 列表
 *   opportunityCost(items)       机会成本三段式分析（逐项目）
 *   cultivationStructure(items)  培养方案对比数据结构（占位，不含 AI 调用）
 */
(function (global) {
  'use strict';

  var cache = null;
  var FILES = ['dimensions', 'compareCatalog', 'intentionDefault', 'opportunityRules'];

  function fetchJSON(name) {
    return fetch('data/' + name + '.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function embedded() {
    var e = global.ZY_EMBEDDED;
    if (!e) return null;
    return {
      dimensions: e.dimensions,
      compareCatalog: e.compareCatalog,
      intentionDefault: e.intentionDefault,
      opportunityRules: e.opportunityRules
    };
  }

  function load() {
    if (cache) return Promise.resolve(cache);
    return Promise.all(FILES.map(fetchJSON)).then(function (arr) {
      cache = {
        dimensions: arr[0].dimensions,
        dimensionMeta: arr[0],
        catalog: arr[1].items,
        catalogMeta: arr[1],
        intention: arr[2],
        intentionDefault: arr[2],
        rules: arr[3].rules,
        rulesMeta: arr[3]
      };
      return cache;
    }).catch(function () {
      var em = embedded();
      if (!em) throw new Error('数据加载失败：无网络且无内嵌数据');
      cache = {
        dimensions: em.dimensions.dimensions,
        dimensionMeta: em.dimensions,
        catalog: em.compareCatalog.items,
        catalogMeta: em.compareCatalog,
        intention: em.intentionDefault,
        intentionDefault: em.intentionDefault,
        rules: em.opportunityRules.rules,
        rulesMeta: em.opportunityRules
      };
      return cache;
    });
  }

  function data() { return cache; }

  function findItem(id, type) {
    if (!cache) return null;
    return cache.catalog.filter(function (x) { return x.id === id && (!type || x.type === type); })[0] || null;
  }

  function allItems() { return cache ? cache.catalog : []; }

  // ---- 数值解析工具 ----
  function firstNum(v) {
    var m = String(v == null ? '' : v).match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  }
  function num(v, fallback) { var n = firstNum(v); return n == null ? (fallback == null ? 0 : fallback) : n; }
  function money(v) { // 学费按「元/年」；本体数字即元
    return num(v, 0);
  }
  function salary(v) { // 薪资 K/月，本体数字即 K
    return num(v, 0);
  }
  function rank(v) { return num(v, 999999); }
  function percent(v) { return num(v, 0); }

  // ---- 筛选：重点维度 ----
  function focusKeys(weights) {
    if (!cache) return [];
    var cfg = cache.intention || {};
    var threshold = Number(cfg.weightThreshold || 60);
    var w = weights && typeof weights === 'object' ? weights : (cfg.defaultWeights || {});
    var hasWeight = weights && typeof weights === 'object' && Object.keys(weights).length > 0;
    if (!hasWeight) {
      // 无意愿数据：用默认重点维度（与 dimensions.defaultFocus 双重保险）
      var defaults = cfg.defaultFocusDimensions || [];
      return cache.dimensions.filter(function (d) {
        return defaults.indexOf(d.key) >= 0 || d.defaultFocus;
      }).map(function (d) { return d.key; });
    }
    return cache.dimensions.filter(function (d) {
      return Number(w[d.weightKey] || 0) >= threshold;
    }).map(function (d) { return d.key; });
  }

  // ---- 生成对比行 ----
  // items: [{type,id}]；mode: all|diff|focus；weights: {}
  function displayRows(items, mode, weights) {
    if (!cache) return [];
    var resolved = items.map(function (x) { return findItem(x.id, x.type); }).filter(Boolean);
    if (!resolved.length) return [];
    var focus = focusKeys(weights);
    var rows = [];

    cache.dimensions.forEach(function (dim) {
      var values = resolved.map(function (it) {
        var v = it.values && it.values[dim.key];
        return (v == null || v === '') ? '—' : String(v);
      });
      // 只看差异：所有项目取值完全相同则隐藏
      if (mode === 'diff' && values.every(function (v) { return v === values[0]; })) return;
      // 只看我在意：不在重点维度则隐藏
      if (mode === 'focus' && focus.indexOf(dim.key) < 0) return;
      rows.push({
        key: dim.key,
        label: dim.label,
        weightKey: dim.weightKey,
        focused: focus.indexOf(dim.key) >= 0,
        values: values,
        credits: resolved.map(function (it) {
          return (it.credibility && it.credibility[dim.key]) || '模拟数据';
        })
      });
    });
    return rows;
  }

  // ---- 机会成本：本地规则生成 ----
  function match(rule, target, all) {
    var v = target.values || {};
    var op = rule.op;
    var threshold = Number(rule.value || 0);
    var others = all.filter(function (x) { return x.id !== target.id || x.type !== target.type; });

    switch (op) {
      case 'tuition_gt_peer': {
        var t = money(v.tuition);
        var avg = others.length ? others.reduce(function (s, x) { return s + money(x.values.tuition); }, 0) / others.length : 0;
        return t >= threshold && t > avg;
      }
      case 'salary_top': {
        var s = salary(v.salaryMedian);
        return others.every(function (x) { return s >= salary(x.values.salaryMedian); });
      }
      case 'rank_top': {
        var r = rank(v.lastRank);
        return others.every(function (x) { return r <= rank(x.values.lastRank); });
      }
      case 'match_gte': return percent(v.groupMatch) >= threshold;
      case 'plan_down': return String(v.planChange || '').indexOf('-') >= 0 || String(v.planChange || '').indexOf('缩招') >= 0;
      case 'rechoose_lt': {
        var rc = percent(v.rechoose);
        return rc > 0 && rc < threshold;
      }
      case 'coding_gte': return percent(v.codingRatio) >= threshold;
      case 'always': return true;
      default: return false;
    }
  }

  function fill(tpl, target) {
    var v = target.values || {};
    return String(tpl || '')
      .replace(/\{name\}/g, target.name || '')
      .replace(/\{value\}/g, function () {
        // 优先用触发维度的值，回退到学费/薪资
        return v[target._hitDim] || v.tuition || v.salaryMedian || '—';
      });
  }

  function opportunityCost(items) {
    if (!cache) return [];
    var resolved = items.map(function (x) { return findItem(x.id, x.type); }).filter(Boolean);
    var rules = cache.rules || [];

    return resolved.map(function (it) {
      var advantage = [], risk = [], question = [];
      rules.forEach(function (rule) {
        var hit = match(rule, it, resolved);
        if (!hit) return;
        var t = it._hitDim = rule.dim || (rule.op === 'salary_top' ? 'salaryMedian' :
          rule.op === 'rank_top' ? 'lastRank' : rule.op === 'plan_down' ? 'planChange' :
          rule.op === 'rechoose_lt' ? 'rechoose' : rule.op === 'coding_gte' ? 'codingRatio' : rule.dim);
        advantage.push({ text: fill(rule.advantage, it), rule: rule.id, when: rule.when });
        risk.push({ text: fill(rule.risk, it), rule: rule.id, when: rule.when });
        question.push({ text: fill(rule.question, it), rule: rule.id, when: rule.when });
      });
      if (!advantage.length) {
        advantage.push({ text: '暂无规则命中：该项在本次对比维度中没有显著突出项，建议补充更多维度数据后再判断。', rule: 'NONE', when: '无命中规则' });
      }
      return {
        id: it.id, type: it.type, name: it.name,
        advantage: advantage, risk: risk, question: question,
        credibility: (cache.rulesMeta && cache.rulesMeta.disclaimer) || '规则生成 · 模拟数据'
      };
    });
  }

  // ---- 培养方案对比数据结构（预留，不含 AI 调用）----
  function cultivationStructure(items) {
    var resolved = items.map(function (x) { return findItem(x.id, x.type); }).filter(Boolean);
    return {
      version: 'compare-1.0',
      status: 'placeholder',
      note: '本轮仅预留数据结构，不做 AI 接口调用；课程清单与倾向字段待后续接入真实培养方案与 AI 分析。',
      items: resolved.map(function (it) {
        return {
          id: it.id, type: it.type, name: it.name,
          courses: [],                    // 待填：完整课程清单
          theoryOrEngineering: null,      // 待填：理论/工程倾向分值
          targetCareers: [],              // 待填：目标职业列表
          mathRatio: (it.values && it.values.mathRatio) || null,
          codingRatio: (it.values && it.values.codingRatio) || null
        };
      }),
      analysis: {
        commonCourses: [],                // 待 AI：共同课程
        uniqueCourses: {},                // 待 AI：独有课程 { itemId: [...] }
        tendency: null,                   // 待 AI：理论 or 工程倾向结论
        careerMatch: {}                   // 待 AI：目标职业匹配度
      }
    };
  }

  global.ZYModel = {
    load: load,
    data: data,
    allItems: allItems,
    findItem: findItem,
    focusKeys: focusKeys,
    displayRows: displayRows,
    opportunityCost: opportunityCost,
    cultivationStructure: cultivationStructure,
    _num: num, _percent: percent, _rank: rank
  };
})(window);
