/*
 * ai.js — 本地规则生成层（增量新增，非在线大模型）
 * 所有「AI」结论均由本地规则 + 虚构数据生成，界面明确标注为「规则生成」。
 * 暴露全局：window.GKZY_AI
 */
(function (global) {
  'use strict';

  var D = global.GKZY_DATA;

  function cfg() { return D.get('intention') || {}; }
  function ext() { return D.get('rules_ext') || {}; }
  function fmt(tpl, vars) {
    if (!tpl) return '';
    return String(tpl).replace(/\{(\w+)\}/g, function (_, k) {
      return vars[k] === undefined || vars[k] === null ? '' : String(vars[k]);
    });
  }
  function val(map, key, dflt) {
    if (!map || map[key] === undefined || map[key] === null) return dflt;
    return map[key];
  }

  /* ---------- 意愿矛盾检测 ---------- */
  function detectContradictions(profile, plans) {
    profile = profile || {};
    var rules = cfg().contradictionRules || [];
    var weights = profile.weights || {};
    var choices = profile.choices || {};
    var ex = profile.exclude || {};
    var regions = profile.regions || [];
    var intents = profile.intendedMajors || [];
    var prefs = profile.preferences || {};
    var out = [];

    function add(id, vars, extra) {
      var rule = rules.filter(function (r) { return r.id === id; })[0];
      if (!rule) return;
      var item = {
        id: rule.id, severity: rule.severity, title: rule.title,
        when: rule.when, message: fmt(rule.message, vars || {}),
        suggest: rule.suggest
      };
      if (extra) Object.keys(extra).forEach(function (k) { item[k] = extra[k]; });
      out.push(item);
    }

    // X01 意向地区 ∩ 排除地区
    var rHit = regions.filter(function (r) {
      return (ex.regions || []).some(function (x) { return D.norm(x) === D.norm(r); });
    });
    if (rHit.length) add('X01', { value: rHit.join('、') }, { value: rHit.join('、') });

    // X02 意向专业 ∩ 排除专业
    var mHit = intents.filter(function (kw) {
      return (ex.majors || []).some(function (m) { return String(m).indexOf(String(kw)) >= 0 || String(kw).indexOf(String(m)) >= 0; });
    });
    if (mHit.length) add('X02', { value: mHit.join('、') }, { value: mHit.join('、') });

    // X03 薪资权重高但选稳定
    var salaryW = Number(val(weights, 'salary', 50));
    if (salaryW >= 70 && choices.Q02 === 'b') {
      add('X03', { salaryWeight: salaryW }, { salaryWeight: salaryW });
    }

    // X04 稳定权重高但关注高波动职业
    var stabW = Number(val(weights, 'stability', 50));
    var favs = prefs.favCareers || [];
    var volatile = favs.filter(function (cid) {
      var c = D.career(cid);
      if (!c || !c.after3y) return false;
      var a = Number(c.after3y.p25) || 1, b = Number(c.after3y.p75) || 1;
      return b / a >= 2.5;
    });
    if (stabW >= 70 && favs.length && volatile.length / favs.length > 0.5) {
      add('X04', { stabilityWeight: stabW }, { stabilityWeight: stabW });
    }

    // X05 风险偏好稳妥但冲档过多
    var arr = plans || [];
    var chong = arr.filter(function (p) { return p.level === 'chong'; }).length;
    if (choices.Q04 === 'a' && arr.length && chong / arr.length > 0.5) {
      var ratio = Math.round(chong / arr.length * 100);
      add('X05', { ratio: ratio }, { ratio: ratio });
    }

    // X06 院校优先与专业优先同时偏高
    var schoolW = Number(val(weights, 'school', 50));
    var majorW = Number(val(weights, 'major', 50));
    if (schoolW >= 70 && majorW >= 70) {
      add('X06', { schoolWeight: schoolW, majorWeight: majorW }, {});
    }

    // X07 意向专业存在选科不满足
    var mine = profile.subjects || [];
    (D.get('majors') || []).forEach(function (m) {
      var hit = intents.some(function (kw) { return kw && m.name.indexOf(String(kw)) >= 0; });
      var req = m.subjectReq || [];
      if (hit && req.length && req.some(function (s) { return mine.indexOf(s) < 0; })) {
        add('X07', { value: m.name }, { value: m.name });
      }
    });

    return out;
  }

  /* ---------- 在校生评价 AI 摘要 ---------- */
  function summarizeReviews(schoolId) {
    var rv = D.review(schoolId);
    if (!rv) return { text: '暂无在校生评价数据。', credibility: '模拟数据' };
    var dim = rv.dimensions || {};
    var tpl = (ext().summaryTemplates) || {};
    var parts = [];
    function push(key, vars) { if (tpl[key]) parts.push(fmt(tpl[key], vars)); }

    var dorm = Number(dim.dorm || 0);
    push(dorm >= 4 ? 'dormHigh' : 'dormLow', { score: dorm.toFixed(1) });
    var canteen = Number(dim.canteen || 0);
    push(canteen >= 4 ? 'canteenHigh' : 'canteenLow', { score: canteen.toFixed(1) });
    var pressure = Number(dim.pressure || 0);
    push(pressure >= 3.5 ? 'pressureHigh' : 'pressureLow', { score: pressure.toFixed(1) });
    var regret = Number(dim.regret || 0);
    push(regret >= 25 ? 'regretHigh' : 'regretLow', { regret: regret });
    var rechoose = Number(dim.rechoose || 0);
    push(rechoose >= 75 ? 'rechooseHigh' : 'rechooseLow', { rechoose: rechoose });

    var hints = (rv.summaryHints || []).join('、');
    var text = parts.join('；') + '。' + (hints ? '高频提及：' + hints + '。' : '');
    return {
      text: text,
      credibility: '规则生成',
      basis: [
        '样本量 ' + rv.sample + ' 份（' + rv.credibility + '）',
        '阈值：宿舍/食堂 ≥4 分算高，课程压力 ≥3.5 分算高，后悔率 ≥25% 算高，重选意愿 ≥75% 算高'
      ]
    };
  }

  /* ---------- 猜薪资游戏 → 职业认知报告 ---------- */
  function gameReport(state) {
    state = state || {};
    var answers = state.answers || {};
    var rounds = (D.get('salaryGame') || {}).rounds || [];
    var correct = 0, answered = 0;
    var misses = [];
    rounds.forEach(function (q) {
      var a = answers[q.id];
      if (!a) return;
      answered++;
      if (a === q.answer) correct++;
      else {
        var c = D.career(q.careerId);
        misses.push({ name: c ? c.name : q.careerId, guess: a, answer: q.answer });
      }
    });
    var rate = answered ? Math.round(correct / answered * 100) : 0;

    var favs = state.favCareers || [];
    var favNames = favs.map(function (id) { var c = D.career(id); return c ? c.name : id; });
    var tags = [];
    var extCfg = ext();
    (extCfg.gameInsightTags || []).forEach(function (t) { tags.push(t.label); });
    if (rate >= 60) tags.push('职业认知较准确');

    return {
      answered: answered,
      correct: correct,
      rate: rate,
      favNames: favNames,
      misses: misses,
      tags: tags,
      text: '你完成了 ' + answered + ' 题，猜中 ' + correct + ' 题（' + rate + '%）。' +
        (misses.length ? '偏差较大的方向：' + misses.map(function (m) { return m.name; }).join('、') + '。' : '') +
        (favNames.length ? '你标记感兴趣的职业：' + favNames.join('、') + '。' : '') +
        '建议：不要只记住薪资数字，也看看分布形状与日常工作。',
      credibility: '规则生成',
      disclaimer: (D.get('salaryGame') || {}).disclaimer || ''
    };
  }

  /* ---------- AI 志愿反方辩手 ---------- */
  function debate(ctx) {
    var points = [];
    var school = ctx.schoolName || '';
    var majorName = ctx.majorName || '';
    var schoolId = ctx.schoolId;
    var majorId = ctx.majorId;

    var rv = D.review(schoolId);
    if (rv) {
      var d = rv.dimensions || {};
      if (Number(d.regret || 0) >= 20) {
        points.push({
          side: '反方', title: '后悔率信号',
          text: '在校生评价中后悔率为 ' + d.regret + '%（样本 ' + rv.sample + '，' + rv.credibility + '），高于演示阈值 20%。',
          suggest: '建议查看具体评价，确认后悔原因是否与你在意的事相关。'
        });
      }
      if (Number(d.pressure || 0) >= 3.5) {
        points.push({
          side: '反方', title: '课程压力',
          text: '课程压力评分 ' + d.pressure + '/5，高于演示阈值 3.5。',
          suggest: '如果你更看重生活节奏，这可能是一个代价。'
        });
      }
    }

    var c = (D.get('careers') || []).filter(function (x) {
      return (x.relatedMajors || []).indexOf(majorId) >= 0;
    })[0];
    if (c && c.after3y) {
      var ratio = (Number(c.after3y.p75) || 1) / (Number(c.after3y.p25) || 1);
      if (ratio >= 2.5) {
        points.push({
          side: '反方', title: '薪资方差大',
          text: '关联职业「' + c.name + '」三年后月薪 25 分位 ' + c.after3y.p25 + 'K、75 分位 ' + c.after3y.p75 + 'K，倍数 ' + ratio.toFixed(1) + '。',
          suggest: '平均值会掩盖分化，风险敏感型考生要谨慎。'
        });
      }
    }

    (D.get('majorGroups') || []).forEach(function (g) {
      if (g.schoolId !== schoolId) return;
      var has = (g.majors || []).some(function (m) { return m.majorId === majorId; });
      if (!has || !g.history || !g.history.length) return;
      var last = g.history[g.history.length - 1];
      var nowQ = (g.majors || []).filter(function (m) { return m.majorId === majorId; })[0];
      var oldQ = (last.majors || []).filter(function (m) { return m.majorId === majorId; })[0];
      var delta = (nowQ && nowQ.quota || 0) - (oldQ && oldQ.quota || 0);
      if (Math.abs(delta) >= 5) {
        points.push({
          side: '反方', title: '招生规模变化',
          text: '该专业在「' + g.name + '」中招生计划相比 ' + last.year + ' 年变化 ' + (delta > 0 ? '+' : '') + delta + ' 人。',
          suggest: '位次参考可能失效，建议结合招生变化雷达。'
        });
      }
    });

    if (!points.length) {
      points.push({
        side: '反方', title: '数据不足',
        text: '当前「' + school + ' · ' + majorName + '」没有触发规则化的反方观点。',
        suggest: '这不代表没有风险，只是演示数据未覆盖。请自行核实。'
      });
    }
    return { points: points, credibility: '规则生成', disclaimer: '反方观点由本地规则生成，仅用于演示，不构成决策建议。' };
  }

  /* ---------- 全局 AI 助手（本地规则问答） ---------- */
  function answer(question, ctx) {
    var q = String(question || '');
    ctx = ctx || {};
    var profile = ctx.profile || {};

    if (/矛盾|意愿|冲突/.test(q)) {
      var list = detectContradictions(profile, ctx.plans);
      return {
        title: '意愿矛盾检测',
        text: list.length ? '检测到 ' + list.length + ' 处矛盾：' + list.map(function (x) { return x.title; }).join('、') + '。' : '未检测到明显矛盾。',
        detail: list.map(function (x) { return x.message + ' 建议：' + x.suggest; }),
        credibility: '规则生成'
      };
    }
    if (/体检|风险|滑档|保底/.test(q)) {
      var arr = ctx.plans || [];
      var chong = arr.filter(function (p) { return p.level === 'chong'; }).length;
      var bao = arr.filter(function (p) { return p.level === 'bao'; }).length;
      return {
        title: '志愿结构速查',
        text: '当前共 ' + arr.length + ' 个志愿，冲 ' + chong + '、稳 ' + (arr.length - chong - bao) + '、保 ' + bao + '。',
        detail: bao === 0 ? '缺少保底志愿，建议至少放 1-2 个「保」。' : (chong / (arr.length || 1) > 0.5 ? '冲刺档占比超过 50%，注意风险。' : '档位结构在演示阈值内。'),
        credibility: '规则生成'
      };
    }
    if (/薪资|工资|收入|时薪/.test(q)) {
      var cs = D.get('careers') || [];
      var sorted = cs.slice().sort(function (a, b) { return b.entry.median - a.entry.median; });
      var top = sorted.slice(0, 3).map(function (c) { return c.name + ' ' + c.entry.median + 'K/月'; });
      return { title: '职业薪资（虚构数据）', text: '应届月薪中位数较高的演示职业：' + top.join('、') + '。', detail: ['所有薪资均为群体调查/模拟数据，不构成收入承诺。'], credibility: '规则生成' };
    }
    if (/专业组|纯净度|匹配度/.test(q)) {
      return {
        title: '专业组纯净度怎么算',
        text: (ext().purity || {}).formula || '',
        detail: ['按招生人数加权，避免「大专业不喜欢但小专业喜欢」被误判。', '可切换院校优先/专业优先/均衡/风险敏感四种排序模式。'],
        credibility: '规则生成'
      };
    }
    if (/宿舍|食堂|校区|评价|后悔/.test(q)) {
      var sid = ctx.schoolId || (ctx.plans && ctx.plans[0] && ctx.plans[0].schoolId);
      var s = D.review(sid);
      return s ? { title: '口碑摘要 · ' + D.school(sid), text: summarizeReviews(sid).text, detail: ['样本 ' + s.sample + '（' + s.credibility + '）'], credibility: '规则生成' }
        : { title: '口碑摘要', text: '请先选择一个院校，再问相关问题。', detail: [], credibility: '规则生成' };
    }
    if (/职业|工作|就业/.test(q)) {
      var list = (D.get('careers') || []).slice(0, 5).map(function (c) { return c.name + '（' + c.industry + '）'; });
      return { title: '反向职业搜索', text: '可从职业反查对应专业：' + list.join('、') + ' 等。', detail: ['去「职业体验」页查看完整职业画像与薪资分布。'], credibility: '规则生成' };
    }
    return {
      title: '本地规则助手',
      text: '我可以基于本地虚构数据回答：志愿体检风险、意愿矛盾、专业组纯净度、职业薪资、在校生口碑、培养方案解读。',
      detail: ['例如：帮我看看方案风险 / 我的意愿有矛盾吗 / 这个专业组纯净度怎么算。', '所有回答由规则生成，不是在线大模型。'],
      credibility: '规则生成'
    };
  }

  global.GKZY_AI = {
    detectContradictions: detectContradictions,
    summarizeReviews: summarizeReviews,
    gameReport: gameReport,
    debate: debate,
    answer: answer
  };
})(window);
