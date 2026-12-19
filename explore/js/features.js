/*
 * features.js — v0.3 增量功能核心（P0）
 * 依赖：data.js / ai.js；由 app.js 通过 window.GKZY_FEATURES 调用。
 * 保留原有页面框架与 localStorage 键，仅新增路由与页面。
 */
(function (global) {
  'use strict';

  var D = global.GKZY_DATA;
  var AI = global.GKZY_AI;

  var KEY_PROFILE = 'zy.explore.profile';
  var KEY_PLANS = 'zy.explore.plans';
  var KEY_COMPARE = 'gkzy.compare.v1';

  var F = {
    pages: {},
    actions: {},
    inputs: {},
    tabMap: {
      home: 'home',
      groups: 'home', radar: 'home', checkup: 'home', compare: 'home', intention: 'home', assistant: 'home',
      schools: 'schools', school: 'schools', reviews: 'schools',
      majors: 'majors', major: 'majors', cultivation: 'majors',
      career: 'career', game: 'career', careers: 'career', salary: 'career', scene: 'career',
      community: 'community',
      mine: 'mine', profile: 'mine', plans: 'mine', about: 'mine', debate: 'mine', match: 'mine'
    }
  };
  global.GKZY_FEATURES = F;

  /* ---------------- 状态与工具 ---------------- */

  var S = {
    ready: false,
    schoolQuery: '', majorQuery: '', careerQuery: '',
    groupMode: 'balanced',
    salSort: 'median',
    onlyDiff: false, onlyFocus: false,
    communityFilter: 'all',
    compare: [],
    weights: null, choices: null,
    game: { idx: 0, answers: {}, favCareers: [], reveal: false },
    scene: { careerId: null, step: 0, picks: {} },
    debateTarget: null,
    assistantQ: ''
  };
  F.state = S;

  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  F.esc = esc;

  function getProfile() {
    try { return JSON.parse(localStorage.getItem(KEY_PROFILE) || 'null'); } catch (e) { return null; }
  }
  function patchProfile(patch) {
    var p = getProfile() || {};
    Object.keys(patch).forEach(function (k) { p[k] = patch[k]; });
    p.updatedAt = new Date().toISOString();
    localStorage.setItem(KEY_PROFILE, JSON.stringify(p));
  }
  function getPlans() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY_PLANS) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  F.getPlans = getPlans;
  F.getProfile = getProfile;
  F.patchProfile = patchProfile;

  function loadPrefs() {
    var p = getProfile() || {};
    S.weights = p.weights || { city: 50, school: 50, major: 50, salary: 50, stability: 50, cost: 50 };
    S.choices = p.choices || {};
    S.game.favCareers = (p.preferences && p.preferences.favCareers) || [];
    S.game.answers = (p.preferences && p.preferences.gameAnswers) || {};
    try {
      var c = JSON.parse(localStorage.getItem(KEY_COMPARE) || '[]');
      S.compare = Array.isArray(c) ? c : [];
    } catch (e) { S.compare = []; }
  }
  loadPrefs();

  function saveCompare() {
    localStorage.setItem(KEY_COMPARE, JSON.stringify(S.compare));
  }

  function app() { return global.GKZY_APP; }

  function toast(msg) { if (app()) app().toast(msg); }
  function go(hash) { if (app()) app().navigate(hash); }

  function disclaimer(extra) {
    return '<div class="disclaimer">' + esc(extra || '本页全部数据与规则均为虚构测试数据，不代表真实录取可能性，不构成任何承诺。') + '</div>';
  }
  F.disclaimer = disclaimer;

  function credBadge(c) {
    var cls = 'cred cred-' + (c === '官方统计' ? 'official' : c === '群体调查' ? 'survey' : c === '个人经历' ? 'personal' : 'mock');
    return '<span class="' + cls + '">' + esc(c || '模拟数据') + '</span>';
  }
  F.credBadge = credBadge;

  function bar(pct, color) {
    var w = Math.max(0, Math.min(100, Number(pct) || 0));
    return '<div class="bar"><span style="width:' + w + '%;background:' + (color || 'var(--primary)') + '"></span></div>';
  }
  F.bar = bar;

  function card(title, body, extraClass) {
    return '<div class="card' + (extraClass ? ' ' + extraClass : '') + '">' +
      (title ? '<div class="section-title">' + title + '</div>' : '') + body + '</div>';
  }
  F.card = card;

  function loading() {
    return '<div class="card empty"><div class="big">⏳</div><p>正在加载本地演示数据…</p></div>';
  }

  function explain(title, lines) {
    return '<div class="explain-box"><div class="explain-title">' + esc(title) + '</div>' +
      (lines || []).map(function (l) { return '<div class="reason-item"><span class="reason-dot"></span><span>' + esc(l) + '</span></div>'; }).join('') + '</div>';
  }
  F.explain = explain;

  function severityBadge(s) {
    var cls = s === 'high' ? 'sev-high' : s === 'medium' ? 'sev-medium' : 'sev-low';
    var label = s === 'high' ? '高风险' : s === 'medium' ? '中风险' : '提示';
    return '<span class="sev ' + cls + '">' + label + '</span>';
  }
  F.severityBadge = severityBadge;

  /* ---------------- 路由分发 ---------------- */

  F.hasRoute = function (route) { return !!F.pages[route]; };

  F.render = function (parts) {
    var route = parts[0] || 'home';
    var a = app();
    if (!a) return '';
    a.setTab(F.tabMap[route] || null);
    var page = F.pages[route];
    if (!page) { a.navigate('#/home'); return ''; }
    if (!S.ready) {
      a.renderTopbar('志愿填报助手', false);
      return loading();
    }
    return page(parts);
  };

  F.handle = function (action, value, id, btn) {
    var fn = F.actions[action];
    if (!fn) return false;
    fn(value, id, btn);
    return true;
  };

  F.onInput = function (e) {
    var el = e.target;
    var act = el && el.getAttribute && el.getAttribute('data-action');
    var fn = act && F.inputs[act];
    if (fn) { fn(el.getAttribute('data-value'), el.value, el); return true; }
    return false;
  };

  F.init = function () {
    loadPrefs();
    S.ready = true;
    if (app()) app().render();
  };

  /* ---------------- 首页 ---------------- */

  F.pages.home = function () {
    var a = app();
    a.renderTopbar('志愿填报助手', false);
    var p = getProfile();
    var plans = getPlans();
    var conflicts = AI.detectContradictions(p, plans);

    var p0 = [
      { r: '#/game', icon: '¥', title: '猜薪资', desc: '路演开场：猜行业薪资、对比工作、生成职业认知报告', tag: 'P0' },
      { r: '#/groups', icon: '◎', title: '专业组纯净度', desc: '按喜好与招生人数加权，四种排序模式', tag: 'P0' },
      { r: '#/intention', icon: '⚖', title: '意愿权重分析', desc: '硬性条件 + 滑块权重 + 二选一 + 矛盾检测', tag: 'P0' },
      { r: '#/compare', icon: '⇄', title: '多维对比', desc: '只看差异、只看在意指标，逐项可追溯', tag: 'P0' },
      { r: '#/radar', icon: '◈', title: '招生变化雷达', desc: '追踪专业组年度增减与位次波动', tag: 'P0' },
      { r: '#/checkup', icon: '✓', title: '志愿体检', desc: '扫描矛盾、风险、隐患，每条提示给依据', tag: 'P0' }
    ];
    var p1 = [
      { r: '#/reviews', icon: '★', title: '在校生评价', desc: '宿舍、食堂、课程压力、后悔率与口碑摘要', tag: 'P1' },
      { r: '#/salary', icon: '▥', title: '薪资调查', desc: '分布、中位数、折算时薪与可信度标签', tag: 'P1' },
      { r: '#/cultivation', icon: '▤', title: '培养方案翻译', desc: '把课程表翻译成人话与职业关联', tag: 'P1' },
      { r: '#/debate', icon: '⚔', title: 'AI 反方辩手', desc: '给自己的选择找反面证据', tag: 'P1' },
      { r: '#/scene', icon: '◐', title: '职业情境模拟', desc: '体验不同职业的一天', tag: 'P1' }
    ];

    function link(item) {
      return '<button type="button" class="feature-card" data-action="f-go" data-value="' + item.r + '">' +
        '<span class="feature-icon">' + item.icon + '</span>' +
        '<span class="feature-body"><span class="feature-title">' + esc(item.title) + '</span>' +
        '<span class="feature-desc">' + esc(item.desc) + '</span></span>' +
        '<span class="feature-tag ' + (item.tag === 'P0' ? 'tag-p0' : 'tag-p1') + '">' + item.tag + '</span></button>';
    }

    return '<div class="hero">' +
      '<div class="hero-title">看见分数背后的机会</div>' +
      '<div class="hero-sub">专业背后的生活 · 选择背后的代价</div>' +
      '<div class="hero-line">用可解释的规则，跨越<strong>招生 / 校园 / 职业 / 决策</strong>四层信息差</div>' +
      '</div>' +
      card('我的状态', '<div class="stat-grid">' +
        '<div class="stat"><div class="n">' + (p ? esc(p.score) : '—') + '</div><div class="l">分数</div></div>' +
        '<div class="stat"><div class="n">' + plans.length + '</div><div class="l">志愿</div></div>' +
        '<div class="stat"><div class="n">' + conflicts.length + '</div><div class="l">意愿矛盾</div></div>' +
        '</div><p class="hint">' + (p ? '省份：' + esc(p.province) + ' · 位次：' + esc(p.rank) : '还没有考生档案，先去「我的」填写。') + '</p>') +
      '<div class="section-title">P0 · 现场演示</div>' + p0.map(link).join('') +
      '<div class="section-title">P1 · 加分功能</div>' + p1.map(link).join('') +
      '<button type="button" class="btn block" data-action="f-go" data-value="#/community" style="margin:12px 0">社区：学长学姐评价与志愿复盘</button>' +
      disclaimer();
  };

  F.actions['f-go'] = function (hash) { go(hash); };

  /* ---------------- 探索院校 ---------------- */

  F.pages.schools = function () {
    var a = app();
    a.renderTopbar('探索院校', false);
    var list = D.get('schools') || [];
    var q = S.schoolQuery.trim().toLowerCase();
    var filtered = list.filter(function (s) {
      return !q || [s.name, s.province, s.city, s.type, s.nature].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    return '<div class="toolbar"><input id="school-search" class="search" type="search" placeholder="搜索院校 / 地区 / 类型" value="' + esc(S.schoolQuery) + '" /></div>' +
      card('', filtered.map(function (s) {
        var rv = D.review(s.id);
        return '<button type="button" class="list-row" data-action="f-go" data-value="#/school/' + s.id + '">' +
          '<span class="list-main"><strong>' + esc(s.name) + '</strong><span class="list-sub">' + esc(s.province + ' · ' + s.city + ' · ' + s.nature + ' · ' + s.type) + '</span></span>' +
          '<span class="list-score">' + (rv ? esc(rv.dimensions.rechoose) + '%' : '—') + '<small>重选意愿</small></span>' +
          '</button>';
      }).join('') || '<div class="empty"><p>没有匹配的院校</p></div>') +
      disclaimer();
  };
  F.inputs['f-school-search'] = function (_, v) { S.schoolQuery = v; app().render(); };

  F.pages.school = function (parts) {
    var a = app();
    var id = parts[1];
    var s = D.byId(D.get('schools'), id);
    if (!s) { a.navigate('#/schools'); return ''; }
    a.renderTopbar(s.name, true);
    var rv = D.review(s.id);
    var dims = rv ? rv.dimensions : {};
    var groups = (D.get('majorGroups') || []).filter(function (g) { return g.schoolId === s.id; });
    var plans = (D.get('plans') || []).filter(function (p) { return p.schoolId === s.id; });

    var dimHtml = rv ? ['dorm:宿舍', 'canteen:食堂', 'campus:校区', 'pressure:课程压力'].map(function (x) {
      var k = x.split(':')[0], label = x.split(':')[1];
      var v = Number(dims[k] || 0);
      return '<div class="dim-row"><span>' + label + '</span>' + bar(v / 5 * 100) + '<b>' + v.toFixed(1) + '</b></div>';
    }).join('') + '<div class="dim-row"><span>后悔率</span>' + bar(dims.regret || 0, 'var(--danger)') + '<b>' + esc(dims.regret) + '%</b></div>' +
      '<div class="dim-row"><span>重选意愿</span>' + bar(dims.rechoose || 0, 'var(--bao)') + '<b>' + esc(dims.rechoose) + '%</b></div>' +
      '<p class="hint">样本 ' + rv.sample + ' · ' + credBadge(rv.credibility) + '</p>' : '<p class="hint">暂无评价数据</p>';

    var summary = rv ? AI.summarizeReviews(s.id) : null;

    return card('', '<div class="detail-head"><div class="detail-name">' + esc(s.name) + '</div>' +
      '<div class="hint">' + esc(s.province + ' · ' + s.city + ' · ' + s.nature + ' · ' + s.type + ' · ' + s.level) + '</div>' +
      '<div class="tag-row">' + (s.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div></div>') +
      card('在校生评价', dimHtml + (summary ? '<div class="ai-summary"><span class="ai-label">规则生成 · 口碑摘要</span><p>' + esc(summary.text) + '</p>' + explain('摘要依据', summary.basis) + '</div>' : '')) +
      card('招生专业组', groups.map(function (g) {
        return '<button type="button" class="list-row" data-action="f-go" data-value="#/groups">' +
          '<span class="list-main"><strong>' + esc(g.name) + '</strong><span class="list-sub">' + (g.majors || []).map(function (m) { return D.major(m.majorId); }).join(' / ') + '</span></span>' +
          '<span class="list-score">' + esc(g.refRank) + '<small>参考位次</small></span></button>';
      }).join('') || '<p class="hint">暂无专业组数据</p>') +
      card('招生计划', '<p class="hint">该院校共有 ' + plans.length + ' 条虚构招生计划，可在「智能匹配」中查看。</p>') +
      '<div class="btn-row" style="margin:12px 0">' +
      '<button type="button" class="btn" data-action="f-compare-add" data-type="school" data-id="' + s.id + '">加入对比</button>' +
      '<button type="button" class="btn primary" data-action="f-debate" data-id="' + s.id + '">让 AI 反方挑刺</button></div>' +
      disclaimer();
  };

  /* ---------------- 探索专业 ---------------- */

  F.pages.majors = function () {
    var a = app();
    a.renderTopbar('探索专业', false);
    var list = D.get('majors') || [];
    var q = S.majorQuery.trim().toLowerCase();
    var filtered = list.filter(function (m) {
      return !q || [m.name, m.discipline, m.code].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    return '<div class="toolbar"><input id="major-search" class="search" type="search" placeholder="搜索专业 / 学科门类" value="' + esc(S.majorQuery) + '" /></div>' +
      card('', filtered.map(function (m) {
        return '<button type="button" class="list-row" data-action="f-go" data-value="#/major/' + m.id + '">' +
          '<span class="list-main"><strong>' + esc(m.name) + '</strong><span class="list-sub">' + esc(m.discipline + ' · ' + m.code + ' · 选科 ' + ((m.subjectReq || []).join('/') || '不限')) + '</span></span>' +
          '<span class="list-score">›</span></button>';
      }).join('') || '<div class="empty"><p>没有匹配的专业</p></div>') +
      disclaimer();
  };
  F.inputs['f-major-search'] = function (_, v) { S.majorQuery = v; app().render(); };

  function similarMajors(m) {
    return (D.get('majors') || []).filter(function (x) {
      return x.id !== m.id && (x.discipline === m.discipline ||
        (x.subjectReq || []).join() === (m.subjectReq || []).join());
    }).slice(0, 4);
  }
  F.similarMajors = similarMajors;

  F.pages.major = function (parts) {
    var a = app();
    var id = parts[1];
    var m = D.byId(D.get('majors'), id);
    if (!m) { a.navigate('#/majors'); return ''; }
    a.renderTopbar(m.name, true);
    var cul = D.cultivation(m.id);
    var careers = (D.get('careers') || []).filter(function (c) { return (c.relatedMajors || []).indexOf(m.id) >= 0; });
    var sim = similarMajors(m);

    return card('', '<div class="detail-head"><div class="detail-name">' + esc(m.name) + '</div>' +
      '<div class="hint">' + esc(m.discipline + ' · 专业代码 ' + m.code + ' · 选科要求 ' + ((m.subjectReq || []).join('、') || '不限')) + '</div></div>') +
      card('培养方案翻译', cul ? '<div class="ai-summary"><span class="ai-label">规则生成 · 通俗解读</span><p>' + esc(cul.plain) + '</p></div>' +
        '<p class="note-text">' + esc(cul.reality) + '</p>' + credBadge(cul.credibility) +
        '<div class="sub-title">主要课程</div><div class="tag-row">' + (cul.courses || []).map(function (c) { return '<span class="tag">' + esc(c) + '</span>'; }).join('') + '</div>' +
        '<div class="sub-title">训练能力</div><div class="tag-row">' + (cul.skills || []).map(function (c) { return '<span class="tag">' + esc(c) + '</span>'; }).join('') + '</div>'
        : '<p class="hint">暂无培养方案数据</p>') +
      card('对应职业（反向搜索）', careers.map(function (c) {
        return '<button type="button" class="list-row" data-action="f-go" data-value="#/careers">' +
          '<span class="list-main"><strong>' + esc(c.name) + '</strong><span class="list-sub">' + esc(c.industry + ' · 应届中位数 ' + c.entry.median + 'K') + '</span></span>' +
          '<span class="list-score">' + esc(c.entry.median) + 'K<small>月薪</small></span></button>';
      }).join('') || '<p class="hint">暂无对应职业</p>') +
      card('相似专业推荐', '<p class="hint">依据：同学科门类或相同选科要求</p>' +
        sim.map(function (x) { return '<button type="button" class="list-row" data-action="f-go" data-value="#/major/' + x.id + '"><span class="list-main"><strong>' + esc(x.name) + '</strong><span class="list-sub">' + esc(x.discipline) + '</span></span><span class="list-score">›</span></button>'; }).join('')) +
      '<div class="btn-row" style="margin:12px 0">' +
      '<button type="button" class="btn" data-action="f-compare-add" data-type="major" data-id="' + m.id + '">加入对比</button>' +
      '<button type="button" class="btn primary" data-action="f-go" data-value="#/cultivation">看完整培养方案</button></div>' +
      disclaimer();
  };

  /* ---------------- 专业组纯净度 ---------------- */

  function purityOf(g, profile) {
    var cfg = (D.get('rules_ext') || {}).purity || {};
    var total = 0, weighted = 0, parts = [];
    (g.majors || []).forEach(function (mm) {
      var r = D.majorLikeScore(mm.majorId, profile);
      var q = Number(mm.quota) || 0;
      total += q;
      weighted += r.score * q;
      parts.push({ name: D.major(mm.majorId), score: r.score, quota: q, hits: r.hits });
    });
    var purity = total ? Math.round(weighted / total) : 0;
    return { purity: purity, parts: parts, total: total, cfg: cfg };
  }
  F.purityOf = purityOf;

  function changeOf(g) {
    var cfg = (D.get('rules_ext') || {}).radar || {};
    var changes = [];
    var last = (g.history || [])[g.history.length - 1];
    if (!last) return { changes: changes, quotaDelta: 0, rankDelta: 0, last: null };
    var nowMap = {}, oldMap = {};
    (g.majors || []).forEach(function (m) { nowMap[m.majorId] = Number(m.quota) || 0; });
    (last.majors || []).forEach(function (m) { oldMap[m.majorId] = Number(m.quota) || 0; });
    Object.keys(nowMap).forEach(function (k) {
      var d = nowMap[k] - (oldMap[k] || 0);
      if (!oldMap[k]) changes.push({ type: 'add', text: '新增 ' + D.major(k) + '（' + d + ' 人）' });
      else if (Math.abs(d) >= Math.max(3, (oldMap[k] || 0) * Number(cfg.quotaChangeThreshold || 0.3))) {
        changes.push({ type: d > 0 ? 'up' : 'down', text: D.major(k) + ' ' + (d > 0 ? '扩招' : '缩招') + Math.abs(d) + ' 人' });
      }
    });
    Object.keys(oldMap).forEach(function (k) {
      if (!nowMap[k]) changes.push({ type: 'remove', text: '退出 ' + D.major(k) });
    });
    var quotaDelta = (g.majors || []).reduce(function (s, m) { return s + (Number(m.quota) || 0); }, 0) -
      (last.majors || []).reduce(function (s, m) { return s + (Number(m.quota) || 0); }, 0);
    var rankDelta = Number(last.refRank || 0) - Number(g.refRank || 0);
    if (rankDelta >= Number(cfg.rankChangeThreshold || 1500)) changes.push({ type: 'up', text: '参考位次前移 ' + rankDelta + ' 名' });
    if (rankDelta <= -Number(cfg.rankChangeThreshold || 1500)) changes.push({ type: 'down', text: '参考位次后移 ' + Math.abs(rankDelta) + ' 名' });
    return { changes: changes, quotaDelta: quotaDelta, rankDelta: rankDelta, last: last };
  }
  F.changeOf = changeOf;

  F.pages.groups = function () {
    var a = app();
    a.renderTopbar('专业组纯净度', true);
    var p = getProfile() || {};
    var modes = (D.get('rules_ext') || {}).sortModes || [];
    var groups = (D.get('majorGroups') || []).slice();

    var scored = groups.map(function (g) {
      var pu = purityOf(g, p);
      var ch = changeOf(g);
      var risk = Math.max(0, 100 - Math.abs(ch.rankDelta) / 30 - Math.abs(ch.quotaDelta) * 0.8);
      var schoolScore = Number(g.refRank) ? Math.max(0, Math.min(100, (40000 - Number(g.refRank)) / 400)) : 50;
      var salaryScore = 50;
      (g.majors || []).forEach(function (mm) {
        var cs = (D.get('careers') || []).filter(function (c) { return (c.relatedMajors || []).indexOf(mm.majorId) >= 0; });
        if (cs.length) salaryScore += Number(cs[0].entry.median || 10);
      });
      salaryScore = Math.min(100, salaryScore / Math.max(1, (g.majors || []).length));
      return { g: g, pu: pu, ch: ch, risk: risk, schoolScore: schoolScore, salaryScore: salaryScore };
    });

    var mode = modes.filter(function (m) { return m.key === S.groupMode; })[0] || modes[0];
    var w = mode ? mode.weights : { school: 0.3, major: 0.3, salary: 0.25, risk: 0.15 };
    scored.forEach(function (x) {
      x.final = x.schoolScore * w.school + x.pu.purity * w.major + x.salaryScore * w.salary + x.risk * w.risk;
    });
    scored.sort(function (x, y) { return y.final - x.final; });

    var cfg = (D.get('rules_ext') || {}).purity || {};

    return '<div class="disclaimer">专业组纯净度 = Σ(专业喜好分 × 招生人数) ÷ Σ招生人数。专业喜好分 = 基础分 ' + cfg.defaultMajorLike + ' + 意向关键词命中 +' + cfg.hitKeywordBonus + ' + 关联职业命中 +' + cfg.relatedCareerBonus + '。全部为演示规则。</div>' +
      card('排序模式', '<div class="segments modes">' + modes.map(function (m) {
        return '<button type="button" class="seg' + (m.key === S.groupMode ? ' active' : '') + '" data-action="f-mode" data-value="' + m.key + '">' + esc(m.label) + '</button>';
      }).join('') + '</div><p class="hint">' + esc(mode ? mode.hint : '') + '</p>' +
        (mode ? '<p class="hint">权重：院校 ' + Math.round(w.school * 100) + '% · 专业 ' + Math.round(w.major * 100) + '% · 薪资 ' + Math.round(w.salary * 100) + '% · 风险 ' + Math.round(w.risk * 100) + '%</p>' : '')) +
      scored.map(function (x) {
        var g = x.g, pu = x.pu, ch = x.ch;
        var high = pu.purity >= Number(cfg.highThreshold || 75);
        var low = pu.purity < Number(cfg.lowThreshold || 50);
        var color = high ? 'var(--bao)' : low ? 'var(--danger)' : 'var(--primary)';
        return card('', '<div class="group-card-head"><div><div class="group-name">' + esc(g.name) + '</div>' +
          '<div class="hint">' + esc(D.school(g.schoolId) + ' · 选科 ' + ((g.subjectReq || []).join('、') || '不限') + ' · 计划 ' + pu.total + ' 人') + '</div></div>' +
          '<div class="purity-ring" style="border-color:' + color + '"><b>' + pu.purity + '%</b><small>纯净度</small></div></div>' +
          '<div class="purity-bar">' + bar(pu.purity, color) + '</div>' +
          '<div class="sub-title">加权明细（按招生人数）</div>' +
          pu.parts.map(function (pt) {
            return '<div class="dim-row"><span>' + esc(pt.name) + ' <small>×' + pt.quota + '人</small></span>' +
              bar(pt.score) + '<b>' + pt.score + '</b></div>' +
              (pt.hits.length ? '<div class="reason-item"><span class="reason-dot"></span><span>' + esc(pt.hits.join('；')) + '</span></div>' : '');
          }).join('') +
          '<div class="sub-title">年度变化（对比 ' + (ch.last ? ch.last.year : '—') + ' 年）</div>' +
          (ch.changes.length ? ch.changes.map(function (c) {
            return '<div class="reason-item"><span class="reason-dot" style="background:' + (c.type === 'down' || c.type === 'remove' ? 'var(--danger)' : 'var(--bao)') + '"></span><span>' + esc(c.text) + '</span></div>';
          }).join('') : '<p class="hint">无显著变化（阈值：人数 ±30% / 位次 ±1500）</p>') +
          '<div class="formula-line">综合分 = 院校 ' + Math.round(x.schoolScore) + '×' + Math.round(w.school * 100) + '% + 专业 ' + pu.purity + '×' + Math.round(w.major * 100) + '% + 薪资 ' + Math.round(x.salaryScore) + '×' + Math.round(w.salary * 100) + '% + 风险 ' + Math.round(x.risk) + '×' + Math.round(w.risk * 100) + '% = <b>' + x.final.toFixed(1) + '</b></div>' +
          '<div class="plan-actions"><button type="button" class="btn small" data-action="f-compare-add" data-type="group" data-id="' + g.id + '">加入对比</button>' +
          '<button type="button" class="btn small" data-action="f-go" data-value="#/radar">查看雷达</button></div>');
      }).join('') + disclaimer();
  };
  F.actions['f-mode'] = function (v) { S.groupMode = v; app().render(); };

  /* ---------------- 招生变化雷达 ---------------- */

  F.pages.radar = function () {
    var a = app();
    a.renderTopbar('招生变化雷达', true);
    var groups = D.get('majorGroups') || [];
    var cfg = (D.get('rules_ext') || {}).radar || {};
    var rows = groups.map(function (g) {
      var ch = changeOf(g);
      var alert = ch.changes.length;
      return '<div class="radar-row' + (alert ? ' has-alert' : '') + '">' +
        '<div class="radar-name">' + esc(g.name) + '</div>' +
        '<div class="radar-stats"><span>计划 ' + (ch.quotaDelta >= 0 ? '+' : '') + ch.quotaDelta + ' 人</span>' +
        '<span>位次 ' + (ch.rankDelta >= 0 ? '前移 ' : '后移 ') + Math.abs(ch.rankDelta) + '</span></div>' +
        '<div class="radar-changes">' + (ch.changes.length ? ch.changes.map(function (c) {
          return '<span class="change-tag ' + c.type + '">' + esc(c.text) + '</span>';
        }).join('') : '<span class="tag">无显著变化</span>') + '</div>' +
        '<div class="hint">' + esc(g.note || '') + '</div></div>';
    }).join('');
    return card('说明', '<p class="hint">对比每组 2026 年与 ' + (groups[0] && groups[0].history && groups[0].history.length ? groups[0].history[groups[0].history.length - 1].year : '上年') + ' 年的专业构成、招生人数与参考位次。</p>' +
      '<p class="hint">预警阈值：单专业人数变化 ≥ ' + Math.round(Number(cfg.quotaChangeThreshold || 0.3) * 100) + '% 或 ≥3 人；参考位次变化 ≥ ' + (cfg.rankChangeThreshold || 1500) + ' 名。</p>') +
      card('年度变化', rows) + disclaimer();
  };

  /* ---------------- 意愿权重分析 ---------------- */

  F.pages.intention = function () {
    var a = app();
    a.renderTopbar('学生意愿分析', true);
    var icfg = D.get('intention') || {};
    var p = getProfile() || {};
    var w = S.weights || {};
    var choices = S.choices || {};
    var conflicts = AI.detectContradictions(p, getPlans());

    var sliders = (icfg.sliders || []).map(function (s) {
      var v = w[s.key] === undefined ? 50 : w[s.key];
      return '<div class="slider-row"><div class="slider-head"><span>' + esc(s.label) + '</span><b>' + v + '</b></div>' +
        '<input type="range" min="0" max="100" step="5" value="' + v + '" data-action="f-weight" data-value="' + s.key + '" />' +
        '<div class="hint">' + esc(s.hint) + '</div></div>';
    }).join('');

    var forced = (icfg.forcedChoices || []).map(function (q) {
      return '<div class="choice-card"><div class="choice-title">' + esc(q.title) + '</div>' +
        '<div class="choice-btns">' +
        '<button type="button" class="choice-btn' + (choices[q.id] === 'a' ? ' selected' : '') + '" data-action="f-choice" data-value="' + q.id + '" data-pick="a">' + esc(q.a.label) + '</button>' +
        '<button type="button" class="choice-btn' + (choices[q.id] === 'b' ? ' selected' : '') + '" data-action="f-choice" data-value="' + q.id + '" data-pick="b">' + esc(q.b.label) + '</button>' +
        '</div><div class="hint">' + esc(q.explain) + '</div></div>';
    }).join('');

    var hard = '<div class="hard-row"><span>排除地区</span><b>' + esc(((p.exclude || {}).regions || []).join('、') || '无') + '</b></div>' +
      '<div class="hard-row"><span>排除专业</span><b>' + esc(((p.exclude || {}).majors || []).join('、') || '无') + '</b></div>' +
      '<div class="hard-row"><span>排除关键词</span><b>' + esc(((p.exclude || {}).keywords || []).join('、') || '无') + '</b></div>' +
      '<div class="hard-row"><span>选科要求</span><b>' + esc((p.subjects || []).join('、') || '未填') + '</b></div>' +
      '<button type="button" class="btn small" data-action="f-go" data-value="#/profile" style="margin-top:8px">修改硬性条件</button>';

    return card('硬性条件（命中即过滤）', hard) +
      card('滑块权重（自定义重要性）', sliders +
        '<button type="button" class="btn primary block" data-action="f-save-intent" style="margin-top:10px">保存意愿档案</button>') +
      card('二选一困境（校准真实偏好）', forced) +
      card('AI 意愿矛盾检测 <span class="ai-label">规则生成</span>',
        conflicts.length ? conflicts.map(function (c) {
          return '<div class="conflict-item">' + severityBadge(c.severity) +
            '<div><strong>' + esc(c.title) + '</strong><p>' + esc(c.message) + '</p>' +
            '<p class="suggest">建议：' + esc(c.suggest) + '</p><p class="hint">检测规则：' + esc(c.when) + '</p></div></div>';
        }).join('') : '<p class="hint">未检测到矛盾。注意：这只覆盖演示规则，不代表没有风险。</p>') +
      disclaimer((icfg || {}).disclaimer);
  };

  F.inputs['f-weight'] = function (key, v) {
    S.weights[key] = Number(v);
    var label = document.querySelector('[data-action="f-weight"][data-value="' + key + '"]');
    if (label) {
      var b = label.parentNode.querySelector('b');
      if (b) b.textContent = v;
    }
  };
  F.actions['f-choice'] = function (qid, id, btn) {
    var pick = btn.getAttribute('data-pick');
    S.choices[qid] = pick;
    Array.prototype.forEach.call(btn.parentNode.children, function (b) { b.classList.remove('selected'); });
    btn.classList.add('selected');
  };
  F.actions['f-save-intent'] = function () {
    patchProfile({ weights: S.weights, choices: S.choices });
    localStorage.setItem('zy.six',JSON.stringify({weights:S.weights,choices:S.choices}));
    localStorage.setItem('gkzy.compare.weights.v1',JSON.stringify(S.weights));
    if(location.search.includes('source=intent')){location.href='../index.html#/intent';return}
    toast('已保存六维偏好，可回意愿分析应用');
    app().render();
  };

  /* ---------------- 多维对比 ---------------- */

  function dimensionsOf(item) {
    if (item.type === 'school') {
      var s = D.byId(D.get('schools'), item.id);
      if (!s) return [];
      var rv = D.review(s.id) || { dimensions: {} };
      var d = rv.dimensions || {};
      var cs = (D.get('careers') || []).filter(function (c) {
        return (c.relatedMajors || []).some(function (m) {
          return (D.get('plans') || []).some(function (p) { return p.schoolId === s.id && p.majorId === m; });
        });
      });
      return [
        { k: 'province', label: '地区', v: s.province + ' · ' + s.city, wk: 'city' },
        { k: 'nature', label: '性质/类型', v: s.nature + ' · ' + s.type, wk: 'school' },
        { k: 'level', label: '层次', v: s.level, wk: 'school' },
        { k: 'dorm', label: '宿舍', v: (d.dorm || 0).toFixed(1) + '/5', wk: 'stability' },
        { k: 'canteen', label: '食堂', v: (d.canteen || 0).toFixed(1) + '/5', wk: 'stability' },
        { k: 'pressure', label: '课程压力', v: (d.pressure || 0).toFixed(1) + '/5', wk: 'stability' },
        { k: 'regret', label: '后悔率', v: (d.regret || 0) + '%', wk: 'stability' },
        { k: 'salary', label: '关联职业薪资', v: cs.length ? cs[0].entry.median + 'K/月' : '—', wk: 'salary' }
      ];
    }
    if (item.type === 'major') {
      var m = D.byId(D.get('majors'), item.id);
      if (!m) return [];
      var careers = (D.get('careers') || []).filter(function (c) { return (c.relatedMajors || []).indexOf(m.id) >= 0; });
      var cul = D.cultivation(m.id) || {};
      return [
        { k: 'discipline', label: '学科门类', v: m.discipline, wk: 'major' },
        { k: 'subject', label: '选科要求', v: (m.subjectReq || []).join('、') || '不限', wk: 'major' },
        { k: 'entry', label: '应届月薪中位', v: careers.length ? careers[0].entry.median + 'K' : '—', wk: 'salary' },
        { k: 'after3', label: '三年后中位', v: careers.length ? careers[0].after3y.median + 'K' : '—', wk: 'salary' },
        { k: 'hourly', label: '折算时薪', v: careers.length ? careers[0].hourly + '元' : '—', wk: 'salary' },
        { k: 'courses', label: '课程数', v: (cul.courses || []).length + ' 门', wk: 'major' }
      ];
    }
    if (item.type === 'group') {
      var g = D.group(item.id);
      if (!g) return [];
      var p = getProfile() || {};
      var pu = purityOf(g, p), ch = changeOf(g);
      return [
        { k: 'school', label: '院校', v: D.school(g.schoolId), wk: 'school' },
        { k: 'subject', label: '选科要求', v: (g.subjectReq || []).join('、') || '不限', wk: 'major' },
        { k: 'purity', label: '纯净度', v: pu.purity + '%', wk: 'major' },
        { k: 'quota', label: '组内计划', v: pu.total + ' 人', wk: 'risk' },
        { k: 'rank', label: '参考位次', v: String(g.refRank || '—'), wk: 'risk' },
        { k: 'delta', label: '人数变化', v: (ch.quotaDelta >= 0 ? '+' : '') + ch.quotaDelta + ' 人', wk: 'risk' }
      ];
    }
    return [];
  }
  F.dimensionsOf = dimensionsOf;

  function itemName(item) {
    if (item.type === 'school') return D.school(item.id);
    if (item.type === 'major') return D.major(item.id);
    if (item.type === 'group') { var g = D.group(item.id); return g ? g.name : item.id; }
    return item.id;
  }
  F.itemName = itemName;

  F.actions['f-compare-add'] = function (_, id, btn) {
    var type = btn.getAttribute('data-type');
    if (S.compare.length >= 3) { toast('最多同时对比 3 项'); return; }
    if (S.compare.some(function (x) { return x.type === type && x.id === id; })) { toast('已在对比栏中'); return; }
    S.compare.push({ type: type, id: id });
    saveCompare();
    toast('已加入对比栏（' + S.compare.length + '/3）');
    app().render();
  };
  F.actions['f-compare-remove'] = function (idx) {
    S.compare.splice(Number(idx), 1);
    saveCompare();
    app().render();
  };
  F.actions['f-compare-clear'] = function () {
    S.compare = []; saveCompare(); app().render();
  };

  F.renderCompareBar = function () {
    if (!S.compare.length) return '';
    return '<div class="compare-bar">' +
      '<div class="compare-chips">' + S.compare.map(function (x, i) {
        return '<span class="compare-chip">' + esc(itemName(x)) +
          '<button type="button" data-action="f-compare-remove" data-value="' + i + '">×</button></span>';
      }).join('') + '</div>' +
      '<div class="compare-bar-actions"><button type="button" class="btn small" data-action="f-compare-clear">清空</button>' +
      '<button type="button" class="btn small primary" data-action="f-go" data-value="#/compare">开始对比</button></div></div>';
  };

  F.pages.compare = function () {
    var a = app();
    a.renderTopbar('多维对比', true);
    if (!S.compare.length) {
      return card('', '<div class="empty"><div class="big">⇄</div><p>还没有选择对比项</p><p>在院校、专业或专业组页面点「加入对比」，最多 3 项。</p></div>' +
        '<div class="btn-row"><button type="button" class="btn" data-action="f-go" data-value="#/schools">去探索院校</button>' +
        '<button type="button" class="btn" data-action="f-go" data-value="#/majors">去探索专业</button></div>') + disclaimer();
    }
    var all = S.compare.map(function (x) { return { item: x, dims: dimensionsOf(x) }; });
    var keys = [];
    all.forEach(function (x) { x.dims.forEach(function (d) { if (keys.indexOf(d.k) < 0) keys.push(d.k); }); });
    var weightKeys = {};
    keys.forEach(function (k) {
      var found = null;
      all.forEach(function (x) { x.dims.forEach(function (d) { if (d.k === k) found = d.wk; }); });
      weightKeys[k] = found;
    });
    var w = S.weights || {};
    var rows = keys.filter(function (k) {
      if (S.onlyDiff) {
        var vals = all.map(function (x) {
          var d = x.dims.filter(function (y) { return y.k === k; })[0];
          return d ? d.v : '—';
        });
        if (vals.every(function (v) { return v === vals[0]; })) return false;
      }
      if (S.onlyFocus) {
        var wk = weightKeys[k];
        if (wk && Number(w[wk] || 0) < 60) return false;
      }
      return true;
    });

    var head = '<div class="cmp-head"><div>对比维度</div>' + all.map(function (x) {
      return '<div>' + esc(itemName(x.item)) + '</div>';
    }).join('') + '</div>';
    var body = rows.map(function (k) {
      var label = '';
      all.forEach(function (x) {
        x.dims.forEach(function (d) { if (d.k === k) label = d.label; });
      });
      var wk = weightKeys[k];
      return '<div class="cmp-row"><div>' + esc(label) + (wk && Number(w[wk] || 0) >= 60 ? ' <span class="focus-dot">在意</span>' : '') + '</div>' +
        all.map(function (x) {
          var d = x.dims.filter(function (y) { return y.k === k; })[0];
          return '<div>' + esc(d ? d.v : '—') + '</div>';
        }).join('') + '</div>';
    }).join('');

    return card('', '<div class="toggle-row">' +
      '<button type="button" class="chip' + (S.onlyDiff ? ' selected' : '') + '" data-action="f-toggle-diff">只看差异</button>' +
      '<button type="button" class="chip' + (S.onlyFocus ? ' selected' : '') + '" data-action="f-toggle-focus">只看我在意指标</button>' +
      '<span class="hint">在意阈值：权重 ≥ 60</span></div>' +
      (rows.length ? '<div class="cmp-table">' + head + body + '</div>' : '<p class="hint">当前筛选下没有可比维度。</p>')) +
      explain('规则说明', [
        '只看差异：隐藏所有对比项取值完全相同的维度。',
        '只看我在意指标：按「意愿权重分析」中的滑块，隐藏权重低于 60 的维度。',
        '每一行的值来自本地虚构数据，可信度已在各详情页标注。'
      ]) + disclaimer();
  };
  F.actions['f-toggle-diff'] = function () { S.onlyDiff = !S.onlyDiff; app().render(); };
  F.actions['f-toggle-focus'] = function () { S.onlyFocus = !S.onlyFocus; app().render(); };

  /* ---------------- 志愿体检 ---------------- */

  function runCheckup() {
    var plans = getPlans();
    var p = getProfile() || {};
    var rules = (D.get('checkup') || {}).rules || [];
    var issues = [];
    function add(id, vars, extra) {
      var r = rules.filter(function (x) { return x.id === id; })[0];
      if (!r) return;
      var o = { id: id, severity: r.severity, title: r.title, when: r.when,
        message: String(r.message).replace(/\{(\w+)\}/g, function (_, k) { return (vars && vars[k]) || ''; }),
        suggest: r.suggest };
      if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
      issues.push(o);
    }

    var total = plans.length;
    var chong = plans.filter(function (x) { return x.level === 'chong'; }).length;
    var bao = plans.filter(function (x) { return x.level === 'bao'; }).length;
    if (!total) return { issues: [], total: 0 };
    if (!bao) add('R01', {});
    if (chong / total > 0.5) add('R02', { ratio: Math.round(chong / total * 100) });

    var ex = p.exclude || {};
    var seen = {};
    plans.forEach(function (pl) {
      var school = D.byId(D.get('schools'), pl.schoolId);
      var name = pl.school || '';
      var majorName = pl.majors || '';
      if ((ex.regions || []).some(function (r) { return D.norm(r) === D.norm(pl.region); })) {
        add('R03', { value: name }, { value: name });
      }
      if ((ex.keywords || []).some(function (k) { return name.indexOf(k) >= 0 || majorName.indexOf(k) >= 0; })) {
        add('R03', { value: name + '（关键词）' }, { value: name });
      }
      if (school && (ex.regions || []).some(function (r) { return D.norm(r) === D.norm(school.province); })) {
        add('R03', { value: school.name }, { value: school.name });
      }
      var mid = pl.ref && pl.ref.majorId;
      var m = D.byId(D.get('majors'), mid);
      if (m) {
        var req = m.subjectReq || [];
        var have = p.subjects || [];
        if (req.length && req.some(function (s) { return have.indexOf(s) < 0; })) {
          add('R04', { value: m.name, req: req.join('、'), have: have.join('、') || '未填' }, { value: m.name });
        }
        var key = pl.schoolId + '|' + mid;
        if (seen[key]) add('R05', { value: name + ' · ' + m.name }, { value: name });
        seen[key] = true;
        var hasAd = (D.get('admissions') || []).some(function (ad) {
          return ad.schoolId === pl.schoolId && ad.majorId === mid && D.norm(ad.province) === D.norm(p.province) && ad.category === p.category;
        });
        if (!hasAd) add('R06', { value: name + ' · ' + m.name }, { value: name });
        var intents = p.intendedMajors || [];
        if (Number((S.weights || {}).major || 0) >= 60 && !intents.some(function (kw) { return kw && m.name.indexOf(String(kw)) >= 0; })) {
          add('R07', { value: m.name }, { value: m.name });
        }
      }
      if (school) {
        var rv = D.review(school.id);
        if (rv && Number(rv.dimensions.regret || 0) >= 25) {
          add('R08', { value: school.name, rate: rv.dimensions.regret }, { value: school.name });
        }
      }
      (D.get('majorGroups') || []).forEach(function (g) {
        if (g.schoolId !== pl.schoolId) return;
        var ch = changeOf(g);
        if (Math.abs(ch.quotaDelta) >= g.majorQuotaThreshold || Math.abs(ch.quotaDelta) >= 10) {
          add('R09', { value: g.name, delta: (ch.quotaDelta > 0 ? '+' : '') + ch.quotaDelta }, { value: g.name });
        }
      });
    });
    return { issues: issues, total: total, chong: chong, bao: bao };
  }
  F.runCheckup = runCheckup;

  F.pages.checkup = function () {
    var a = app();
    a.renderTopbar('志愿体检', true);
    var r = runCheckup();
    if (!r.total) {
      return card('', '<div class="empty"><div class="big">✓</div><p>还没有志愿方案可体检</p><p>先去「智能匹配」生成，或手动添加志愿。</p></div>' +
        '<button type="button" class="btn primary block" data-action="f-go" data-value="#/plans">去我的志愿</button>') + disclaimer();
    }
    var bySev = { high: [], medium: [], low: [] };
    r.issues.forEach(function (i) { (bySev[i.severity] || bySev.low).push(i); });
    var order = ['high', 'medium', 'low'];
    var label = { high: '高风险', medium: '中风险', low: '提示' };
    return card('体检概览', '<div class="stat-grid">' +
      '<div class="stat"><div class="n">' + r.total + '</div><div class="l">志愿总数</div></div>' +
      '<div class="stat"><div class="n">' + r.chong + '</div><div class="l">冲</div></div>' +
      '<div class="stat"><div class="n">' + r.bao + '</div><div class="l">保</div></div>' +
      '<div class="stat"><div class="n">' + r.issues.length + '</div><div class="l">发现问题</div></div></div>') +
      order.map(function (sev) {
        if (!bySev[sev].length) return '';
        return '<div class="section-title">' + label[sev] + ' · ' + bySev[sev].length + ' 项</div>' +
          bySev[sev].map(function (i) {
            return card('', '<div class="issue-head">' + severityBadge(i.severity) + '<strong>' + esc(i.title) + '</strong></div>' +
              '<p>' + esc(i.message) + '</p><p class="suggest">建议：' + esc(i.suggest) + '</p>' +
              '<p class="hint">触发规则：' + esc(i.when) + '</p>');
          }).join('');
      }).join('') +
      (r.issues.length ? '' : card('', '<p class="hint">当前方案未触发演示体检规则。不等于没有风险，请自行核实。</p>')) +
      disclaimer();
  };

})(window);
