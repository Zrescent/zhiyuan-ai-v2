/*
 * data.js — 本地数据统一加载层（增量新增）
 * 复用现有 engine.js 的数据文件，并加载 v0.3 新增的职业/意愿/评价/薪资/专业组等数据。
 * 所有数据均为虚构测试数据，带可信度标签。
 * 暴露全局：window.GKZY_DATA
 */
(function (global) {
  'use strict';

  var DIR = 'data/';
  var FILES = [
    'meta', 'schools', 'majors', 'plans', 'admissions', 'rules',
    'careers', 'salaryGame', 'intention', 'checkup', 'majorGroups',
    'reviews', 'salarySurvey', 'cultivation', 'community', 'rules_ext'
  ];

  var db = null;
  var pending = null;

  function fetchJSON(name) {
    return fetch(DIR + name + '.json').then(function (res) {
      if (!res.ok) throw new Error('加载 ' + name + '.json 失败：HTTP ' + res.status);
      return res.json();
    });
  }

  function load() {
    if (db) return Promise.resolve(db);
    if (pending) return pending;
    pending = Promise.all(FILES.map(fetchJSON)).then(function (arr) {
      var data = {};
      FILES.forEach(function (f, i) { data[f] = arr[i]; });
      db = data;
      return db;
    }).catch(function (err) {
      pending = null;
      throw err;
    });
    return pending;
  }

  function get(name) { return db ? db[name] : null; }
  function isReady() { return !!db; }

  function byId(list, id) {
    if (!Array.isArray(list)) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function school(id) {
    var s = byId(get('schools'), id);
    return s ? s.name : (id || '未知院校');
  }
  function major(id) {
    var m = byId(get('majors'), id);
    return m ? m.name : (id || '未知专业');
  }
  function career(id) { return byId(get('careers'), id); }
  function review(schoolId) { return byId(get('reviews'), schoolId); }
  function survey(careerId) {
    var items = (get('salarySurvey') || {}).items || [];
    for (var i = 0; i < items.length; i++) if (items[i].careerId === careerId) return items[i];
    return null;
  }
  function cultivation(majorId) {
    return byId((get('cultivation') || {}).items || [], majorId);
  }
  function group(id) { return byId(get('majorGroups'), id); }

  function norm(s) {
    return String(s || '').replace(/省|市|自治区|壮族|回族|维吾尔|特别行政区/g, '').trim();
  }

  // 专业喜好分（可解释）：基础分 + 意向关键词命中 + 关联职业命中
  function majorLikeScore(majorId, profile) {
    var cfg = (get('rules_ext') || {}).purity || {};
    var m = byId(get('majors'), majorId);
    if (!m) return { score: 0, hits: [] };
    var score = Number(cfg.defaultMajorLike || 40);
    var hits = [];
    var intents = (profile && profile.intendedMajors) || [];
    intents.forEach(function (kw) {
      if (kw && m.name.indexOf(String(kw)) >= 0) {
        score += Number(cfg.hitKeywordBonus || 45);
        hits.push('意向关键词「' + kw + '」命中');
      }
    });
    // 通过薪资游戏收集的职业偏好标签，换算为专业兴趣
    var favCareers = (profile && profile.preferences && profile.preferences.favCareers) || [];
    if (favCareers.length) {
      var hit = favCareers.some(function (cid) {
        var c = career(cid);
        return c && (c.relatedMajors || []).indexOf(majorId) >= 0;
      });
      if (hit) {
        score += Number(cfg.relatedCareerBonus || 20);
        hits.push('关注职业关联专业');
      }
    }
    score = Math.min(Number(cfg.maxScore || 100), score);
    return { score: score, hits: hits };
  }

  global.GKZY_DATA = {
    load: load,
    get: get,
    isReady: isReady,
    byId: byId,
    school: school,
    major: major,
    career: career,
    review: review,
    survey: survey,
    cultivation: cultivation,
    group: group,
    norm: norm,
    majorLikeScore: majorLikeScore
  };
})(window);
