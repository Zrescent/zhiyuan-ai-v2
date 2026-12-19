/*
 * engine.js — 可解释规则引擎（增量新增，不依赖任何第三方库）
 *
 * 职责：
 *   1. 加载本地 JSON 数据库（院校 / 专业 / 招生计划 / 历年录取 / 规则）
 *   2. 考生信息校验
 *   3. 硬过滤 + 软偏好筛选、排序
 *   4. 冲 / 稳 / 保 分类（基于位次比值 ratio = 考生位次 / 参考位次）
 *   5. 为每条结果生成可追溯的匹配理由（逐条命中规则）
 *
 * 注意：数据是虚构测试数据，规则阈值是演示参数，不构成录取承诺。
 * 暴露全局：window.GKZY_ENGINE
 */
(function (global) {
  'use strict';

  var DATA_DIR = 'data/';
  var FILES = ['meta', 'schools', 'majors', 'plans', 'admissions', 'rules'];
  var SUBJECTS = ['物理', '化学', '生物', '政治', '历史', '地理'];
  var CATEGORIES = ['物理类', '历史类', '理科', '文科', '综合'];

  var db = null;           // 加载后的数据缓存
  var loadPromise = null;  // 防止重复加载

  /* ---------- 工具 ---------- */

  function normProvince(p) {
    if (!p) return '';
    return String(p).replace(/省|市|自治区|壮族|回族|维吾尔|特别行政区/g, '').trim();
  }
  function has(list, value) {
    return Array.isArray(list) && list.some(function (x) { return normProvince(x) === normProvince(value); });
  }
  function includesText(list, text) {
    if (!Array.isArray(list) || !text) return false;
    var t = String(text);
    return list.some(function (kw) { return kw && t.indexOf(String(kw)) >= 0; });
  }
  function median(nums) {
    if (!nums || !nums.length) return null;
    var a = nums.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function fmtTemplate(tpl, vars) {
    if (!tpl) return '';
    return String(tpl).replace(/\{(\w+)\}/g, function (_, k) {
      return vars[k] === undefined || vars[k] === null ? '' : String(vars[k]);
    });
  }
  function t(name, vars, rules) {
    var templates = (rules && rules.reasonTemplates) || {};
    return fmtTemplate(templates[name] || name, vars || {});
  }

  /* ---------- 数据加载 ---------- */

  function fetchJSON(file) {
    return fetch(DATA_DIR + file + '.json').then(function (res) {
      if (!res.ok) throw new Error('加载 ' + file + '.json 失败：HTTP ' + res.status);
      return res.json();
    });
  }

  function load() {
    if (db) return Promise.resolve(db);
    if (loadPromise) return loadPromise;
    loadPromise = Promise.all(FILES.map(fetchJSON)).then(function (arr) {
      var data = {};
      FILES.forEach(function (f, i) { data[f] = arr[i]; });
      if (!Array.isArray(data.schools) || !Array.isArray(data.plans) || !Array.isArray(data.admissions)) {
        throw new Error('数据库文件格式不正确');
      }
      db = data;
      return db;
    }).catch(function (err) {
      loadPromise = null; // 允许重试
      throw err;
    });
    return loadPromise;
  }

  function getDB() { return db; }

  /* ---------- 考生信息校验 ---------- */

  function validateProfile(p) {
    var errors = [];
    if (!p || typeof p !== 'object') return { ok: false, errors: ['考生档案为空'] };
    if (!p.province) errors.push('请选择高考省份');
    var year = parseInt(p.year, 10);
    if (isNaN(year) || year < 2000 || year > 2100) errors.push('请填写有效的高考年份');
    if (CATEGORIES.indexOf(p.category) < 0) errors.push('请选择科类');
    var score = parseInt(p.score, 10);
    if (isNaN(score) || score < 0 || score > 750) errors.push('分数需在 0-750 之间');
    var rank = parseInt(p.rank, 10);
    if (isNaN(rank) || rank < 1) errors.push('位次需为正整数');
    var subjects = Array.isArray(p.subjects) ? p.subjects : [];
    var badSubject = subjects.some(function (s) { return SUBJECTS.indexOf(s) < 0; });
    if (badSubject) errors.push('选科包含未知科目');
    if (new Set(subjects).size !== subjects.length) errors.push('选科不能重复');
    // 新高考科类要求 3 科；传统科类（理科/文科）允许用 category 直接表达
    if ((p.category === '物理类' || p.category === '历史类') && subjects.length !== 3) {
      errors.push('新高考科类需选择 3 门选科');
    }
    return { ok: errors.length === 0, errors: errors };
  }

  /* ---------- 构建索引 ---------- */

  function buildIndex(database) {
    var idx = { school: {}, major: {}, admissionByPlan: {} };
    database.schools.forEach(function (s) { idx.school[s.id] = s; });
    database.majors.forEach(function (m) { idx.major[m.id] = m; });
    (database.admissions || []).forEach(function (a) {
      var key = a.schoolId + '|' + a.majorId + '|' + a.province + '|' + a.category;
      if (!idx.admissionByPlan[key]) idx.admissionByPlan[key] = [];
      idx.admissionByPlan[key].push(a);
    });
    Object.keys(idx.admissionByPlan).forEach(function (k) {
      idx.admissionByPlan[k].sort(function (a, b) { return b.year - a.year; });
    });
    return idx;
  }

  /* ---------- 单条候选计算 ---------- */

  // 生成一名考生 + 一条招生计划 => 一条候选结果（含理由）
  function evaluate(plan, profile, idx, rules) {
    var school = idx.school[plan.schoolId];
    var major = idx.major[plan.majorId];
    if (!school || !major) return null;

    var reasons = [];
    var filters = rules.filters || {};
    var ex = profile.exclude || {};
    var excludeRegions = ex.regions || [];
    var excludeMajors = ex.majors || [];
    var excludeKeywords = ex.keywords || [];

    // —— 硬过滤：排除条件 ——
    if (filters.excludeByRegions && has(excludeRegions, school.province)) {
      return { excluded: true, reason: t('excludedByRegion', { value: school.province }, rules), planId: plan.id };
    }
    if (filters.excludeByMajors && includesText(excludeMajors, major.name)) {
      return { excluded: true, reason: t('excludedByMajor', { value: major.name }, rules), planId: plan.id };
    }
    if (filters.excludeByKeywords && (includesText(excludeKeywords, school.name) || includesText(excludeKeywords, major.name))) {
      var hit = includesText(excludeKeywords, school.name) ? school.name : major.name;
      return { excluded: true, reason: t('excludedByKeyword', { value: hit }, rules), planId: plan.id };
    }

    // —— 硬过滤：省份 / 科类 / 年份 / 选科 ——
    if (filters.requireProvinceMatch && normProvince(plan.province) !== normProvince(profile.province)) return null;
    if (filters.requireCategoryMatch && plan.category !== profile.category) return null;
    if (filters.requireYearMatch && parseInt(plan.year, 10) !== parseInt(profile.year, 10)) return null;

    var req = (plan.subjectReq && plan.subjectReq.length) ? plan.subjectReq : (major.subjectReq || []);
    var mine = profile.subjects || [];
    if (req.some(function (s) { return mine.indexOf(s) < 0; })) {
      return { excluded: true, reason: '选科不满足：需要 ' + req.join('、') + '，考生已选 ' + (mine.join('、') || '无'), planId: plan.id };
    }

    // —— 通过项理由 ——
    reasons.push({ type: 'provinceMatch', text: t('provinceMatch', { value: plan.province }, rules) });
    reasons.push({ type: 'categoryMatch', text: t('categoryMatch', { value: plan.category }, rules) });
    reasons.push({ type: 'yearMatch', text: t('yearMatch', { value: plan.year }, rules) });
    reasons.push({ type: 'subjectMatch', text: t('subjectMatch', {
      req: req.length ? req.join('、') : '不限',
      have: mine.length ? mine.join('、') : '传统科类'
    }, rules) });

    // —— 近年录取参考（中位数） ——
    var key = plan.schoolId + '|' + plan.majorId + '|' + plan.province + '|' + plan.category;
    var recs = (idx.admissionByPlan[key] || []).slice(0, (rules.referenceYears || 3));
    var refRank = median(recs.map(function (a) { return parseInt(a.minRank, 10); }).filter(Boolean));
    var refScore = median(recs.map(function (a) { return parseInt(a.minScore, 10); }).filter(Boolean));

    if (refRank === null) {
      reasons.push({ type: 'noAdmissionData', text: t('noAdmissionData', {}, rules) });
    }

    // —— 冲稳保分类 ——
    var bandRules = rules.bandRules || [];
    var matchBand = null;
    var ratio = null;
    if (refRank !== null) {
      ratio = parseInt(profile.rank, 10) / refRank;
      for (var i = 0; i < bandRules.length; i++) {
        var b = bandRules[i];
        var lo = b.ratioMin === null ? -Infinity : b.ratioMin;
        var hi = b.ratioMax === null ? Infinity : b.ratioMax;
        if (ratio > lo && ratio <= hi) { matchBand = b; break; }
      }
      if (matchBand) {
        reasons.push({
          type: 'bandRule',
          text: '分类规则(' + matchBand.key + ')：ratio=' + ratio.toFixed(2) +
            '，区间(' + (bText(matchBand.ratioMin)) + ',' + (bText(matchBand.ratioMax)) + ']。' +
            fmtTemplate(matchBand.explain, { ratio: ratio.toFixed(2) })
        });
      } else {
        reasons.push({ type: 'bandRule', text: '分类规则：ratio=' + ratio.toFixed(2) + ' 未落入任何档位区间，未分类。' });
      }
    }

    // —— 软偏好：意向地区 / 意向专业（加分，不硬性过滤） ——
    var bonus = 0;
    var bonusCfg = (rules.ranking && rules.ranking.bonus) || {};
    if (has(profile.regions, school.province)) {
      bonus += Number(bonusCfg.preferredRegion || 0);
      reasons.push({ type: 'regionPreferred', text: t('regionPreferred', { value: school.province }, rules) });
    }
    var hitMajor = null;
    (profile.intendedMajors || []).some(function (kw) {
      if (kw && major.name.indexOf(String(kw)) >= 0) { hitMajor = kw; return true; }
      return false;
    });
    if (hitMajor) {
      bonus += Number(bonusCfg.preferredMajor || 0);
      reasons.push({ type: 'majorPreferred', text: t('majorPreferred', { value: hitMajor }, rules) });
    }

    // —— 录取数据依据理由 ——
    if (recs.length) {
      reasons.push({ type: 'refBasis', text: t('refBasis', {
        years: recs.length,
        ranks: recs.map(function (a) { return a.minRank; }).join(' / '),
        refRank: refRank
      }, rules) });
    }

    // 排序分：ratio 越接近 1 越靠前 + 软偏好加分
    var closeness = ratio === null ? -1 : (1 / (1 + Math.abs(ratio - 1)));
    var score = closeness * 10 + bonus;

    return {
      excluded: false,
      planId: plan.id,
      schoolId: school.id,
      majorId: major.id,
      school: school.name,
      major: major.name,
      code: school.code,
      region: school.province,
      city: school.city,
      nature: school.nature,
      batch: plan.batch,
      quota: plan.quota,
      refRank: refRank,
      refScore: refScore,
      ratio: ratio,
      band: matchBand ? matchBand.key : null,
      bandExplain: matchBand ? fmtTemplate(matchBand.explain, { ratio: ratio === null ? '' : ratio.toFixed(2) }) : '',
      reasons: reasons,
      admissionIds: recs.map(function (a) { return a.id; }),
      score: score,
      disclaimer: rules.disclaimer || ''
    };
  }

  function bText(v) { return v === null || v === undefined ? '∞' : v; }

  /* ---------- 主流程 ---------- */

  function generate(profile) {
    if (!db) throw new Error('数据库尚未加载');
    var valid = validateProfile(profile);
    if (!valid.ok) return { ok: false, errors: valid.errors };

    var rules = db.rules || {};
    var idx = buildIndex(db);
    var results = [];
    var excluded = [];
    (db.plans || []).forEach(function (plan) {
      var r = evaluate(plan, profile, idx, rules);
      if (!r) return;
      if (r.excluded) excluded.push(r);
      else results.push(r);
    });

    var groups = { chong: [], wen: [], bao: [] };
    results.forEach(function (r) {
      if (groups[r.band]) groups[r.band].push(r);
    });
    var limit = (rules.ranking && rules.ranking.perBandLimit) || 6;
    Object.keys(groups).forEach(function (k) {
      groups[k].sort(function (a, b) { return b.score - a.score; });
      groups[k] = groups[k].slice(0, limit);
    });

    return {
      ok: true,
      groups: groups,
      excluded: excluded,
      stats: {
        totalPlans: (db.plans || []).length,
        candidates: results.length,
        excluded: excluded.length,
        chong: groups.chong.length,
        wen: groups.wen.length,
        bao: groups.bao.length
      },
      disclaimer: rules.disclaimer || '',
      ruleNotice: rules.notice || '',
      generatedAt: new Date().toISOString(),
      profileSnapshot: {
        province: profile.province,
        year: parseInt(profile.year, 10),
        category: profile.category,
        score: parseInt(profile.score, 10),
        rank: parseInt(profile.rank, 10)
      }
    };
  }

  global.GKZY_ENGINE = {
    load: load,
    getDB: getDB,
    validateProfile: validateProfile,
    generate: generate
  };
})(window);
