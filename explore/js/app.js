(function () {
  'use strict';

  var KEY_PROFILE = 'zy.explore.profile';
  var KEY_PLANS = 'zy.explore.plans';
  var SUBJECTS = ['物理', '化学', '生物', '政治', '历史', '地理'];
  var REGIONS = [
    '北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江', '上海', '江苏',
    '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '广西',
    '海南', '重庆', '四川', '贵州', '云南', '西藏', '陕西', '甘肃', '青海', '宁夏',
    '新疆', '其他'
  ];
  var CATEGORIES = ['物理类', '历史类', '理科', '文科', '综合'];
  var BATCHES = ['本科批', '提前批', '专科批', '其他'];
  // 意向专业候选（演示词表，用户也可直接输入）
  var MAJOR_HINTS = ['计算机', '电子信息', '临床医学', '法学', '汉语言文学', '会计学', '机械', '教育学', '金融', '土木', '英语', '生物科学'];
  var LEVELS = [
    { key: 'chong', label: '冲', full: '冲一冲', color: '#d92d20' },
    { key: 'wen', label: '稳', full: '稳一稳', color: '#2563eb' },
    { key: 'bao', label: '保', full: '保一保', color: '#14804a' }
  ];
  var LEVEL_KEYS = LEVELS.map(function (l) { return l.key; });

  var state = {
    filter: 'all', query: '', subjects: [], regions: [], intendedMajors: [],
    exRegions: [], exMajors: [], exKeywords: [], formLevel: 'chong',
    matchResult: null, matchError: '', matchLoading: false, expandedReason: null
  };

  var $ = function (sel) { return document.querySelector(sel); };
  var topbar = $('#topbar');
  var page = $('#page');
  var tabbar = $('#tabbar');

  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function uid() {
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function readProfile() {
    try {
      var raw = localStorage.getItem(KEY_PROFILE);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function writeProfile(p) {
    p.updatedAt = new Date().toISOString();
    localStorage.setItem(KEY_PROFILE, JSON.stringify(p));
  }

  function readPlans() {
    try {
      var raw = localStorage.getItem(KEY_PLANS);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function writePlans(arr) {
    localStorage.setItem(KEY_PLANS, JSON.stringify(arr));
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function navigate(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function goBack() {
    if (window.history.length > 1) window.history.back();
    else navigate('#/plans');
  }

  function currentRoute() {
    var raw = (location.hash || '#/home').replace(/^#\/?/, '');
    return raw.split('/');
  }

  function levelByKey(key) {
    return LEVELS.filter(function (l) { return l.key === key; })[0] || LEVELS[0];
  }

  function renderTopbar(title, withBack) {
    topbar.innerHTML = '<div class="topbar-inner">' +
      (withBack ? '<button class="back-btn" data-action="back">‹ 返回</button>' : '') +
      '<h1>' + esc(title) + '</h1></div>';
  }

  function setTab(active) {
    tabbar.style.display = active ? '' : 'none';
    Array.prototype.forEach.call(tabbar.querySelectorAll('.tab'), function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-route') === '#/' + active);
    });
  }

  function render() {
    // v0.3 增量：同步浮动对比栏（与页面内容独立）
    if (window.GKZY_FEATURES && window.GKZY_FEATURES.renderCompareBar) {
      var slot = document.getElementById('compare-slot');
      if (slot) slot.innerHTML = window.GKZY_FEATURES.renderCompareBar();
    }
    var parts = currentRoute();
    var route = parts[0] || 'home';
    if(route==='profile'){location.replace('../index.html#/profile');return}
    if(route==='compare'){location.replace('compare/index.html?view=compare&from=app');return}
    // v0.3 增量：新页面交给 features 模块，原有页面继续由本文件处理
    if (window.GKZY_FEATURES && window.GKZY_FEATURES.hasRoute(route)) {
      page.innerHTML = window.GKZY_FEATURES.render(parts);
      return;
    }
    if (route === 'plan') {
      setTab(null);
      var editing = parts[1] === 'edit';
      renderPlanForm(editing ? parts[2] : null);
      return;
    }
    if (route === 'match') {
      setTab(null);
      renderMatch();
      return;
    }
    setTab(route === 'profile' || route === 'plans' || route === 'about' ? 'mine' : route);
    if (route === 'plans') renderPlans();
    else if (route === 'about') renderAbout();
    else renderProfile();
  }

  /* ---------------- 考生信息 ---------------- */

  function chips(list, selected, action, extraClass) {
    return list.map(function (s) {
      return '<button type="button" class="chip' + (extraClass ? ' ' + extraClass : '') +
        (selected.indexOf(s) >= 0 ? ' selected' : '') +
        '" data-action="' + action + '" data-value="' + esc(s) + '">' + esc(s) + '</button>';
    }).join('');
  }

  function renderProfile() {
    renderTopbar('考生信息', false);
    var p = readProfile();
    state.subjects = p && Array.isArray(p.subjects) ? p.subjects.slice() : [];
    state.regions = p && Array.isArray(p.regions) ? p.regions.slice() : [];
    state.intendedMajors = p && Array.isArray(p.intendedMajors) ? p.intendedMajors.slice() : [];
    var ex = (p && p.exclude) || {};
    state.exRegions = Array.isArray(ex.regions) ? ex.regions.slice() : [];
    state.exMajors = Array.isArray(ex.majors) ? ex.majors.slice() : [];
    state.exKeywords = Array.isArray(ex.keywords) ? ex.keywords.slice() : [];

    var saved = p
      ? '<div class="card"><div class="section-title">已保存的档案</div>' +
        '<div class="summary-grid">' +
        '<div class="summary-item"><div class="k">省份 / 年份</div><div class="v small">' + esc(p.province || '未填') + ' · ' + esc(p.year || '未填') + '</div></div>' +
        '<div class="summary-item"><div class="k">科类</div><div class="v small">' + esc(p.category || '未填') + '</div></div>' +
        '<div class="summary-item"><div class="k">分数</div><div class="v">' + esc(p.score) + '</div></div>' +
        '<div class="summary-item"><div class="k">位次</div><div class="v">' + esc(p.rank) + '</div></div>' +
        '</div>' +
        '<p class="hint">选科：' + esc((p.subjects || []).join(' / ') || '未填写') + '</p>' +
        '<p class="hint">意向地区：' + esc((p.regions || []).join('、') || '未填写') + '</p>' +
        '<p class="hint">意向专业：' + esc((p.intendedMajors || []).join('、') || '未填写') + '</p>' +
        '<p class="hint">排除条件：' + esc(
          [].concat(
            (p.exclude && p.exclude.regions || []).map(function (x) { return '地区:' + x; }),
            (p.exclude && p.exclude.majors || []).map(function (x) { return '专业:' + x; }),
            (p.exclude && p.exclude.keywords || []).map(function (x) { return '关键词:' + x; })
          ).join('、') || '无'
        ) + '</p>' +
        '<p class="hint">更新时间：' + esc((p.updatedAt || '').slice(0, 16).replace('T', ' ')) + '</p>' +
        '</div>'
      : '';

    var thisYear = new Date().getFullYear();
    page.innerHTML =
      saved +
      '<div class="card">' +
        '<div class="section-title">基本信息</div>' +
        '<div class="field"><label for="f-name">姓名（选填）</label><input id="f-name" type="text" maxlength="20" placeholder="例如：张三" value="' + esc(p ? p.name : '') + '" /></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="f-province">高考省份 *</label><select id="f-province">' +
            REGIONS.map(function (s) { return '<option' + (p && p.province === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field"><label for="f-year">高考年份 *</label><input id="f-year" type="number" inputmode="numeric" min="2000" max="2100" placeholder="' + thisYear + '" value="' + esc(p ? p.year : thisYear) + '" /></div>' +
        '</div>' +
        '<div class="field"><label for="f-category">科类 *</label><select id="f-category">' +
          CATEGORIES.map(function (s) { return '<option' + (p && p.category === s ? ' selected' : (!p && s === '物理类' ? ' selected' : '')) + '>' + s + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="f-score">高考分数 *</label><input id="f-score" type="number" inputmode="numeric" min="0" max="750" placeholder="例如：586" value="' + esc(p ? p.score : '') + '" /></div>' +
          '<div class="field"><label for="f-rank">全省位次 *</label><input id="f-rank" type="number" inputmode="numeric" min="1" placeholder="例如：12000" value="' + esc(p ? p.rank : '') + '" /></div>' +
        '</div>' +
        '<div class="field"><label>选科组合（物理类/历史类必选 3 科）</label><div class="chips" id="subject-chips">' +
          chips(SUBJECTS, state.subjects, 'toggle-subject') +
        '</div></div>' +
        '<div class="field"><label for="f-note">备注（选填）</label><textarea id="f-note" maxlength="300" placeholder="例如：优先省内、不想去东北">' + esc(p ? p.note : '') + '</textarea></div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="section-title">意向偏好（软性，仅加分不强制）</div>' +
        '<div class="field"><label>意向地区（可多选）</label><div class="chips" id="region-chips">' +
          chips(REGIONS, state.regions, 'toggle-region') +
        '</div></div>' +
        '<div class="field"><label>意向专业关键词（可多选，也可在备注中补充）</label><div class="chips" id="major-chips">' +
          chips(MAJOR_HINTS, state.intendedMajors, 'toggle-intent-major') +
        '</div></div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="section-title">排除条件（硬性，命中即过滤）</div>' +
        '<div class="field"><label>排除地区（院校所在省）</label><div class="chips" id="ex-region-chips">' +
          chips(REGIONS, state.exRegions, 'toggle-ex-region', 'chip-ex') +
        '</div></div>' +
        '<div class="field"><label for="f-ex-major">排除专业（逗号分隔）</label><input id="f-ex-major" type="text" placeholder="例如：护理学,土木类" value="' + esc(state.exMajors.join(',')) + '" /></div>' +
        '<div class="field"><label for="f-ex-keyword">排除关键词（逗号分隔，院校名或专业名命中即排除）</label><input id="f-ex-keyword" type="text" placeholder="例如：护理,专科" value="' + esc(state.exKeywords.join(',')) + '" /></div>' +
      '</div>' +
      '<div class="card">' +
        '<button type="button" class="btn primary block" data-action="save-profile">保存考生信息</button>' +
        (p ? '<button type="button" class="btn ghost block" data-action="clear-profile" style="margin-top:8px">清空档案</button>' : '') +
      '</div>' +
      '<p class="hint" style="text-align:center;padding:0 12px 12px">数据只保存在本机，断网可正常使用</p>';
  }

  function splitComma(v) {
    return String(v || '').split(/[,，]/).map(function (s) { return s.trim(); }).filter(function (s) { return !!s; });
  }

  function saveProfile() {
    var score = parseInt($('#f-score').value, 10);
    var rank = parseInt($('#f-rank').value, 10);
    var year = parseInt($('#f-year').value, 10);
    var province = $('#f-province').value;
    var category = $('#f-category').value;
    if (!province) return toast('请选择高考省份');
    if (isNaN(year) || year < 2000 || year > 2100) return toast('请填写有效的高考年份');
    if (CATEGORIES.indexOf(category) < 0) return toast('请选择科类');
    if (isNaN(score) || score < 0 || score > 750) return toast('请输入 0-750 之间的分数');
    if (isNaN(rank) || rank < 1) return toast('请输入正确的全省位次');
    if ((category === '物理类' || category === '历史类') && state.subjects.length !== 3) {
      return toast('新高考科类请从 6 科中选择 3 科');
    }

    writeProfile({
      name: $('#f-name').value.trim(),
      province: province,
      year: year,
      category: category,
      score: score,
      rank: rank,
      subjects: state.subjects.slice(),
      regions: state.regions.slice(),
      intendedMajors: state.intendedMajors.slice(),
      exclude: {
        regions: state.exRegions.slice(),
        majors: splitComma($('#f-ex-major').value),
        keywords: splitComma($('#f-ex-keyword').value)
      },
      note: $('#f-note').value.trim()
    });
    toast('考生信息已保存到本机');
    render();
  }

  /* ---------------- 院校方案 ---------------- */

  function renderPlans() {
    renderTopbar('院校方案', false);
    var p = readProfile();
    var profileBar = p
      ? '<div class="card"><div class="summary-grid">' +
        '<div class="summary-item"><div class="k">分数</div><div class="v">' + esc(p.score) + '</div></div>' +
        '<div class="summary-item"><div class="k">位次</div><div class="v">' + esc(p.rank) + '</div></div>' +
        '<div class="summary-item"><div class="k">选科</div><div class="v small">' + esc((p.subjects || []).join('/')) + '</div></div>' +
        '</div></div>'
      : '<div class="card"><p class="hint" style="margin:0">还没有考生信息，先去填一下方便对照方案吧。 <button type="button" class="btn small" data-action="goto-profile">去填写</button></p></div>';

    page.innerHTML =
      profileBar +
      '<div class="toolbar">' +
        '<input id="plan-search" class="search" type="search" placeholder="搜索院校 / 专业 / 备注" value="' + esc(state.query) + '" />' +
        '<button type="button" class="btn" data-action="new-plan">+ 新增</button>' +
      '</div>' +
      '<div class="card match-entry">' +
        '<div class="match-entry-text"><div class="match-entry-title">自动筛选 · 生成方案</div>' +
        '<p class="hint">按考生档案查询本地数据库，生成冲 / 稳 / 保方案并附匹配理由</p></div>' +
        '<button type="button" class="btn primary" data-action="goto-match">智能匹配</button>' +
      '</div>' +
      '<div class="segments">' +
        '<button type="button" class="seg' + (state.filter === 'all' ? ' active' : '') + '" data-action="filter" data-value="all">全部</button>' +
        LEVELS.map(function (l) {
          return '<button type="button" class="seg' + (state.filter === l.key ? ' active' : '') + '" data-action="filter" data-value="' + l.key + '">' + l.label + '</button>';
        }).join('') +
      '</div>' +
      '<div id="plan-list"></div>';

    refreshPlanList();
  }

  function refreshPlanList() {
    var box = $('#plan-list');
    if (!box) return;
    var all = readPlans();
    var q = state.query.trim().toLowerCase();
    var list = all.filter(function (item) {
      if (state.filter !== 'all' && item.level !== state.filter) return false;
      if (!q) return true;
      return [item.school, item.majors, item.note, item.region, item.code, item.batch]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    });

    if (!list.length) {
      box.innerHTML = '<div class="card empty"><div class="big">▤</div>' +
        '<p>' + (all.length ? '没有符合条件的方案' : '还没有院校方案') + '</p>' +
        '<p>点右上角「+ 新增」记录第一所院校</p></div>';
      return;
    }

    var groups = state.filter === 'all' ? LEVEL_KEYS : [state.filter];
    box.innerHTML = groups.map(function (key) {
      var items = list.filter(function (x) { return x.level === key; });
      if (!items.length) return '';
      var lv = levelByKey(key);
      return '<div class="group-head"><span class="dot" style="background:' + lv.color + '"></span>' +
        lv.full + '<span class="group-count">' + items.length + ' 所</span></div>' +
        items.map(function (item) {
          return '<div class="plan-card ' + key + '">' +
            '<div class="plan-head"><div class="plan-name">' + esc(item.school) + '</div>' +
            '<span class="badge ' + key + '">' + lv.label + '</span></div>' +
            '<div class="plan-meta">' +
              (item.batch ? '<span class="tag">' + esc(item.batch) + '</span>' : '') +
              (item.region ? '<span class="tag">' + esc(item.region) + '</span>' : '') +
              (item.code ? '<span class="tag">代码 ' + esc(item.code) + '</span>' : '') +
              (item.scoreLine ? '<span class="tag">参考分 ' + esc(item.scoreLine) + '</span>' : '') +
              (item.rankLine ? '<span class="tag">参考位次 ' + esc(item.rankLine) + '</span>' : '') +
            '</div>' +
            (item.majors ? '<div class="plan-detail">专业：' + esc(item.majors) + '</div>' : '') +
            (item.note ? '<div class="plan-detail">备注：' + esc(item.note) + '</div>' : '') +
            '<div class="plan-actions">' +
              '<button type="button" class="btn small" data-action="edit-plan" data-id="' + esc(item.id) + '">编辑</button>' +
              '<button type="button" class="btn small danger" data-action="delete-plan" data-id="' + esc(item.id) + '">删除</button>' +
            '</div></div>';
        }).join('');
    }).join('');
  }

  function renderPlanForm(id) {
    var editing = !!id;
    var item = editing ? readPlans().filter(function (x) { return x.id === id; })[0] : null;
    if (editing && !item) {
      toast('方案不存在或已被删除');
      navigate('#/plans');
      return;
    }
    state.formLevel = item ? item.level : 'chong';
    renderTopbar(editing ? '编辑院校方案' : '新增院校方案', true);

    page.innerHTML =
      '<div class="card">' +
        '<input type="hidden" id="f-id" value="' + esc(item ? item.id : '') + '" />' +
        '<div class="field"><label for="f-school">院校名称 *</label><input id="f-school" type="text" maxlength="40" placeholder="例如：某某大学" value="' + esc(item ? item.school : '') + '" /></div>' +
        '<div class="field"><label>冲稳保分类 *</label><div class="chips" id="level-chips">' +
          LEVELS.map(function (l) {
            return '<button type="button" class="chip level-' + l.key + (state.formLevel === l.key ? ' selected' : '') +
              '" data-action="pick-level" data-value="' + l.key + '">' + l.full + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="f-batch">录取批次</label><select id="f-batch">' +
            BATCHES.map(function (b) {
              return '<option' + (item && item.batch === b ? ' selected' : '') + '>' + b + '</option>';
            }).join('') +
          '</select></div>' +
          '<div class="field"><label for="f-region">地区</label><input id="f-region" type="text" maxlength="20" placeholder="例如：江苏" value="' + esc(item ? item.region : '') + '" /></div>' +
        '</div>' +
        '<div class="field"><label for="f-code">院校代码（选填）</label><input id="f-code" type="text" maxlength="20" value="' + esc(item ? item.code : '') + '" /></div>' +
        '<div class="field"><label for="f-majors">意向专业（选填）</label><textarea id="f-majors" maxlength="200" placeholder="例如：计算机类、电子信息类">' + esc(item ? item.majors : '') + '</textarea></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="f-scoreline">参考分数线</label><input id="f-scoreline" type="number" inputmode="numeric" min="0" max="750" placeholder="选填" value="' + esc(item ? item.scoreLine : '') + '" /></div>' +
          '<div class="field"><label for="f-rankline">参考位次</label><input id="f-rankline" type="number" inputmode="numeric" min="1" placeholder="选填" value="' + esc(item ? item.rankLine : '') + '" /></div>' +
        '</div>' +
        '<div class="field"><label for="f-pnote">备注（选填）</label><textarea id="f-pnote" maxlength="300" placeholder="例如：往年位次波动大，谨慎冲">' + esc(item ? item.note : '') + '</textarea></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn" data-action="cancel-plan">取消</button>' +
          '<button type="button" class="btn primary" data-action="save-plan">保存方案</button>' +
        '</div>' +
        (editing ? '<button type="button" class="btn danger block" data-action="delete-plan" data-id="' + esc(item.id) + '" style="margin-top:10px">删除这个方案</button>' : '') +
      '</div>';
  }

  function numOrNull(id) {
    var v = $(id).value.trim();
    if (!v) return null;
    var n = parseInt(v, 10);
    return isNaN(n) ? null : n;
  }

  function savePlan() {
    var school = $('#f-school').value.trim();
    if (!school) return toast('请填写院校名称');
    var id = $('#f-id').value;
    var arr = readPlans();
    var now = new Date().toISOString();
    var data = {
      id: id || uid(),
      school: school,
      level: state.formLevel,
      batch: $('#f-batch').value,
      region: $('#f-region').value.trim(),
      code: $('#f-code').value.trim(),
      majors: $('#f-majors').value.trim(),
      scoreLine: numOrNull('#f-scoreline'),
      rankLine: numOrNull('#f-rankline'),
      note: $('#f-pnote').value.trim(),
      createdAt: now,
      updatedAt: now
    };
    var idx = -1;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { idx = i; break; }
    if (idx >= 0) {
      data.createdAt = arr[idx].createdAt || now;
      arr[idx] = data;
    } else {
      arr.unshift(data);
    }
    writePlans(arr);
    toast(idx >= 0 ? '方案已更新' : '方案已添加');
    navigate('#/plans');
  }

  function deletePlan(id) {
    if (!window.confirm('确定删除这个院校方案吗？删除后无法恢复。')) return;
    writePlans(readPlans().filter(function (x) { return x.id !== id; }));
    toast('已删除');
    if (currentRoute()[0] === 'plan') navigate('#/plans');
    else refreshPlanList();
  }

  /* ---------------- 智能匹配 ---------------- */

  function ensureProfileForMatch() {
    var p = readProfile();
    if (!p) return null;
    var check = window.GKZY_ENGINE.validateProfile(p);
    if (!check.ok) { toast(check.errors[0]); return null; }
    return p;
  }

  function runMatch() {
    var p = ensureProfileForMatch();
    if (!p) { navigate('#/profile'); return; }
    state.matchResult = null;
    state.matchError = '';
    state.matchLoading = true;
    state.expandedReason = null;
    renderMatch();
    window.GKZY_ENGINE.load().then(function () {
      state.matchResult = window.GKZY_ENGINE.generate(p);
      state.matchLoading = false;
      renderMatch();
    }).catch(function (err) {
      state.matchError = (err && err.message) || '数据库加载失败';
      state.matchLoading = false;
      renderMatch();
    });
  }

  function renderMatch() {
    renderTopbar('智能匹配', true);
    if (state.matchLoading) {
      page.innerHTML = '<div class="card empty"><div class="big">⏳</div><p>正在加载本地数据库并计算方案…</p></div>';
      return;
    }
    if (state.matchError) {
      page.innerHTML = '<div class="card"><p class="err-text">' + esc(state.matchError) + '</p>' +
        '<p class="hint">请确认 data 目录与 js/engine.js 已一同打包。</p>' +
        '<button type="button" class="btn primary block" data-action="run-match" style="margin-top:10px">重试</button></div>';
      return;
    }
    var r = state.matchResult;
    if (!r) {
      var p = readProfile();
      page.innerHTML =
        '<div class="card"><div class="section-title">数据库已就绪</div>' +
        '<p class="hint">按当前考生档案查询本地院校库，自动筛选并生成冲 / 稳 / 保方案。</p>' +
        (p
          ? '<div class="summary-grid" style="margin-top:10px">' +
            '<div class="summary-item"><div class="k">省份 / 年份</div><div class="v small">' + esc(p.province) + ' · ' + esc(p.year) + '</div></div>' +
            '<div class="summary-item"><div class="k">科类</div><div class="v small">' + esc(p.category) + '</div></div>' +
            '<div class="summary-item"><div class="k">分数 / 位次</div><div class="v small">' + esc(p.score) + ' / ' + esc(p.rank) + '</div></div>' +
            '</div>'
          : '<p class="hint" style="margin-top:8px">尚未保存考生档案。</p>') +
        '<button type="button" class="btn primary block" data-action="run-match" style="margin-top:14px">开始匹配</button>' +
        '</div>' +
        '<div class="disclaimer">本功能使用虚构测试数据与演示规则，不代表真实录取可能性，不构成任何录取承诺。</div>';
      return;
    }
    if (!r.ok) {
      page.innerHTML = '<div class="card"><p class="err-text">考生信息不完整：' + esc(r.errors.join('；')) + '</p>' +
        '<button type="button" class="btn primary block" data-action="goto-profile" style="margin-top:10px">去完善信息</button></div>';
      return;
    }

    var st = r.stats;
    var head =
      '<div class="card">' +
        '<div class="section-title">匹配概览</div>' +
        '<div class="stat-grid">' +
          '<div class="stat"><div class="n">' + st.totalPlans + '</div><div class="l">招生计划</div></div>' +
          '<div class="stat"><div class="n">' + st.candidates + '</div><div class="l">候选</div></div>' +
          '<div class="stat"><div class="n">' + st.excluded + '</div><div class="l">已排除</div></div>' +
        '</div>' +
        '<p class="hint" style="margin-top:10px">生成时间：' + esc((r.generatedAt || '').slice(0, 16).replace('T', ' ')) + '</p>' +
      '</div>' +
      '<div class="disclaimer">' + esc(r.disclaimer || '本结果基于虚构测试数据。') + '</div>' +
      '<p class="hint" style="margin:10px 4px 4px">' + esc(r.ruleNotice || '') + '</p>';

    var body = LEVELS.map(function (lv) {
      var items = r.groups[lv.key] || [];
      var list = items.length
        ? items.map(function (x) { return matchCard(x, lv); }).join('')
        : '<div class="card empty"><p>该档位暂无候选</p></div>';
      return '<div class="group-head"><span class="dot" style="background:' + lv.color + '"></span>' +
        lv.full + '<span class="group-count">' + items.length + ' 条</span></div>' + list;
    }).join('');

    var footer =
      '<div class="btn-row" style="margin:16px 0 8px">' +
        '<button type="button" class="btn" data-action="run-match">重新计算</button>' +
        '<button type="button" class="btn primary" data-action="save-match-all">保存全部为方案</button>' +
      '</div>' +
      '<p class="hint" style="text-align:center;padding-bottom:12px">保存后可到「院校方案」查看与编辑；每条方案的匹配理由会一并留存。</p>';

    page.innerHTML = head + body + footer;
  }

  function matchCard(x, lv) {
    var rid = x.planId;
    var open = state.expandedReason === rid;
    var reasons = (x.reasons || []).map(function (rr) {
      return '<div class="reason-item"><span class="reason-dot"></span><span>' + esc(rr.text) + '</span></div>';
    }).join('');
    return '<div class="plan-card ' + lv.key + '">' +
      '<div class="plan-head"><div class="plan-name">' + esc(x.school) + '</div>' +
      '<span class="badge ' + lv.key + '">' + lv.label + '</span></div>' +
      '<div class="plan-detail">专业：' + esc(x.major) + '</div>' +
      '<div class="plan-meta">' +
        '<span class="tag">' + esc(x.region) + '</span>' +
        (x.city ? '<span class="tag">' + esc(x.city) + '</span>' : '') +
        '<span class="tag">' + esc(x.batch) + '</span>' +
        '<span class="tag">' + esc(x.nature) + '</span>' +
        '<span class="tag">计划 ' + esc(x.quota) + ' 人</span>' +
        (x.refRank !== null ? '<span class="tag">参考位次 ' + esc(x.refRank) + '</span>' : '') +
        (x.refScore !== null ? '<span class="tag">参考分 ' + esc(x.refScore) + '</span>' : '') +
        (x.ratio !== null ? '<span class="tag">比值 ' + x.ratio.toFixed(2) + '</span>' : '') +
      '</div>' +
      (x.bandExplain ? '<div class="band-explain">' + esc(x.bandExplain) + '</div>' : '') +
      '<div class="plan-actions">' +
        '<button type="button" class="btn small" data-action="toggle-reason" data-id="' + esc(rid) + '">' +
          (open ? '收起理由' : '查看理由') + '</button>' +
        '<button type="button" class="btn small primary" data-action="save-match-one" data-id="' + esc(rid) + '">保存该方案</button>' +
      '</div>' +
      (open ? '<div class="reason-box"><div class="reason-title">匹配理由（逐条可追溯）</div>' + reasons + '</div>' : '') +
      '</div>';
  }

  function findMatchItem(id) {
    var r = state.matchResult;
    if (!r || !r.ok) return null;
    var found = null;
    LEVEL_KEYS.forEach(function (k) {
      (r.groups[k] || []).forEach(function (x) { if (x.planId === id) found = x; });
    });
    return found;
  }

  function saveMatchPlans(ids) {
    if (!ids.length) { toast('没有可保存的方案'); return; }
    var r = state.matchResult;
    var arr = readPlans();
    var existing = {};
    arr.forEach(function (it) { if (it.ref && it.ref.planId) existing[it.ref.planId] = true; });
    var now = new Date().toISOString();
    var added = 0, dup = 0;
    ids.forEach(function (id) {
      var x = findMatchItem(id);
      if (!x) return;
      if (existing[x.planId]) { dup++; return; }
      arr.unshift({
        id: uid(),
        school: x.school,
        level: x.band || 'wen',
        batch: x.batch,
        region: x.region,
        code: x.code,
        majors: x.major,
        scoreLine: x.refScore,
        rankLine: x.refRank,
        note: '由虚构测试数据自动生成',
        createdAt: now,
        updatedAt: now,
        source: 'auto',
        ref: {
          schoolId: x.schoolId, majorId: x.majorId, planId: x.planId,
          admissionIds: (x.admissionIds || []).slice()
        },
        band: { key: x.band, ratio: x.ratio, explain: x.bandExplain },
        reasons: (x.reasons || []).map(function (rr) { return { type: rr.type, text: rr.text }; }),
        profileSnapshot: r.profileSnapshot
      });
      existing[x.planId] = true;
      added++;
    });
    writePlans(arr);
    toast('已保存 ' + added + ' 条方案' + (dup ? '，跳过 ' + dup + ' 条重复' : ''));
    if (ids.length === 1) return;
    navigate('#/plans');
  }

  /* ---------------- 关于 / 数据 ---------------- */

  function renderAbout() {
    renderTopbar('关于与数据', false);
    var p = readProfile();
    var plans = readPlans();
    var counts = { chong: 0, wen: 0, bao: 0 };
    plans.forEach(function (x) { if (counts[x.level] !== undefined) counts[x.level]++; });

    page.innerHTML =
      '<div class="card"><div class="section-title">应用</div>' +
        '<div style="font-size:17px;font-weight:600">志愿填报助手 Demo</div>' +
        '<p class="hint">版本 0.3.0 · 纯本地离线版 · 增量迭代</p>' +
        '<ul class="note-list">' +
          '<li>不连接网络，不依赖服务器，断网可打开。</li>' +
          '<li>数据保存在手机本地浏览器中，卸载应用会丢失。</li>' +
          '<li>院校、专业、招生计划、录取数据均为虚构测试数据，不是官方数据。</li>' +
          '<li>冲稳保由演示规则按位次比值计算，不代表真实录取可能性，不构成录取承诺。</li>' +
          '<li>匹配结果逐条记录规则与依据，方案保存后仍可查看理由。</li>' +
        '</ul></div>' +
      '<div class="card"><div class="section-title">当前数据</div>' +
        '<div class="stat-grid">' +
          '<div class="stat"><div class="n">' + (p ? '已填' : '未填') + '</div><div class="l">考生档案</div></div>' +
          '<div class="stat"><div class="n">' + counts.chong + '</div><div class="l">冲</div></div>' +
          '<div class="stat"><div class="n">' + counts.wen + '</div><div class="l">稳</div></div>' +
          '<div class="stat"><div class="n">' + counts.bao + '</div><div class="l">保</div></div>' +
        '</div></div>' +
      '<div class="card"><div class="section-title">导出数据</div>' +
        '<p class="hint">下方为本机全部数据，可长按复制保存。</p>' +
        '<textarea id="data-box" class="data-box" readonly>' + esc(JSON.stringify({ version: 1, profile: p, plans: plans }, null, 2)) + '</textarea>' +
        '<button type="button" class="btn block" data-action="copy-data" style="margin-top:8px">复制数据</button></div>' +
      '<div class="card"><div class="section-title">导入数据</div>' +
        '<p class="hint">粘贴之前导出的 JSON，覆盖当前数据。</p>' +
        '<textarea id="import-box" class="data-box" placeholder="在这里粘贴 JSON"></textarea>' +
        '<button type="button" class="btn block" data-action="import-data" style="margin-top:8px">导入并覆盖</button></div>' +
      '<button type="button" class="btn danger block" data-action="clear-all" style="margin:4px 0 16px">清空全部数据</button>';
  }

  function copyData() {
    var text = $('#data-box').value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制到剪贴板'); }, function () { toast('复制失败，请长按文本复制'); });
    } else {
      var box = $('#data-box');
      box.removeAttribute('readonly');
      box.select();
      box.setSelectionRange(0, text.length);
      toast('请长按选择复制');
    }
  }

  function importData() {
    var raw = $('#import-box').value.trim();
    if (!raw) return toast('请先粘贴 JSON 数据');
    var data;
    try { data = JSON.parse(raw); } catch (e) { return toast('JSON 格式不正确'); }
    if (!data || (!data.profile && !Array.isArray(data.plans))) return toast('数据格式不匹配');
    if (!window.confirm('导入会覆盖当前全部数据，确定继续吗？')) return;
    if (data.profile) writeProfile(data.profile);
    else localStorage.removeItem(KEY_PROFILE);
    writePlans(Array.isArray(data.plans) ? data.plans : []);
    toast('导入成功');
    render();
  }

  function clearAll() {
    if (!window.confirm('确定清空考生信息和全部院校方案吗？此操作不可恢复。')) return;
    localStorage.removeItem(KEY_PROFILE);
    localStorage.removeItem(KEY_PLANS);
    toast('已清空全部数据');
    render();
  }

  /* ---------------- 事件 ---------------- */

  document.addEventListener('click', function (e) {
    var routeBtn = e.target.closest('[data-route]');
    if (routeBtn) {
      e.preventDefault();
      navigate(routeBtn.getAttribute('data-route'));
      return;
    }
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    var value = btn.getAttribute('data-value');
    var id = btn.getAttribute('data-id');

    // v0.3 增量：未识别的 action 交给 features 模块，原有交互保持不变
    if (window.GKZY_FEATURES && window.GKZY_FEATURES.handle(action, value, id, btn)) return;

    if (action === 'back') goBack();
    else if (action === 'goto-profile') navigate('#/profile');
    else if (action === 'toggle-subject') {
      var si = state.subjects.indexOf(value);
      if (si >= 0) state.subjects.splice(si, 1);
      else if (state.subjects.length < 3) state.subjects.push(value);
      else return toast('最多选 3 科，请先取消一科');
      btn.classList.toggle('selected');
    } else if (action === 'toggle-region') {
      var ri = state.regions.indexOf(value);
      if (ri >= 0) state.regions.splice(ri, 1);
      else state.regions.push(value);
      btn.classList.toggle('selected');
    } else if (action === 'toggle-intent-major') {
      var mi = state.intendedMajors.indexOf(value);
      if (mi >= 0) state.intendedMajors.splice(mi, 1);
      else state.intendedMajors.push(value);
      btn.classList.toggle('selected');
    } else if (action === 'toggle-ex-region') {
      var ei = state.exRegions.indexOf(value);
      if (ei >= 0) state.exRegions.splice(ei, 1);
      else state.exRegions.push(value);
      btn.classList.toggle('selected');
    } else if (action === 'save-profile') saveProfile();
    else if (action === 'clear-profile') {
      if (window.confirm('确定清空考生信息吗？')) {
        localStorage.removeItem(KEY_PROFILE);
        toast('已清空考生信息');
        render();
      }
    } else if (action === 'new-plan') navigate('#/plan/new');
    else if (action === 'edit-plan') navigate('#/plan/edit/' + id);
    else if (action === 'delete-plan') deletePlan(id);
    else if (action === 'pick-level') {
      state.formLevel = value;
      Array.prototype.forEach.call($('#level-chips').children, function (chip) {
        chip.classList.toggle('selected', chip.getAttribute('data-value') === value);
      });
    } else if (action === 'cancel-plan') goBack();
    else if (action === 'save-plan') savePlan();
    else if (action === 'goto-match') {
      state.matchResult = null; state.matchError = ''; state.matchLoading = false;
      navigate('#/match');
    } else if (action === 'run-match') runMatch();
    else if (action === 'toggle-reason') {
      state.expandedReason = state.expandedReason === id ? null : id;
      renderMatch();
    } else if (action === 'save-match-one') saveMatchPlans([id]);
    else if (action === 'save-match-all') {
      var r = state.matchResult;
      if (!r || !r.ok) return;
      var all = [];
      LEVEL_KEYS.forEach(function (k) {
        (r.groups[k] || []).forEach(function (x) { all.push(x.planId); });
      });
      saveMatchPlans(all);
    }
    else if (action === 'filter') {
      state.filter = value;
      Array.prototype.forEach.call(document.querySelectorAll('.seg'), function (seg) {
        seg.classList.toggle('active', seg.getAttribute('data-value') === value);
      });
      refreshPlanList();
    } else if (action === 'copy-data') copyData();
    else if (action === 'import-data') importData();
    else if (action === 'clear-all') clearAll();
  });

  document.addEventListener('input', function (e) {
    if (window.GKZY_FEATURES && window.GKZY_FEATURES.onInput(e)) return;
    if (e.target && e.target.id === 'plan-search') {
      state.query = e.target.value;
      refreshPlanList();
    }
  });

  document.addEventListener('change', function (e) {
    if (window.GKZY_FEATURES && window.GKZY_FEATURES.onInput(e)) return;
  });

  window.addEventListener('hashchange', render);

  // v0.3 增量：向 features 暴露原有能力，不改动原有存储与页面逻辑
  window.GKZY_APP = {
    renderTopbar: renderTopbar,
    setTab: setTab,
    toast: toast,
    navigate: navigate,
    render: render,
    esc: esc,
    readProfile: readProfile,
    writeProfile: writeProfile,
    readPlans: readPlans,
    writePlans: writePlans,
    state: state,
    LEVELS: LEVELS
  };

  render();

  // 本地数据异步加载完成后再渲染新页面，保持首屏可用
  if (window.GKZY_DATA && window.GKZY_FEATURES) {
    window.GKZY_DATA.load().then(function () {
      window.GKZY_FEATURES.init();
    }).catch(function (err) {
      toast('本地数据加载失败：' + ((err && err.message) || '未知错误'));
    });
  }
})();
