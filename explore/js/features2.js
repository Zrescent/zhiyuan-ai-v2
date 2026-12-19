/*
 * features2.js — v0.3 增量功能（P1 + 配套）
 * 依赖：data.js / ai.js / features.js；注册到 window.GKZY_FEATURES。
 */
(function (global) {
  'use strict';

  var F = global.GKZY_FEATURES;
  var D = global.GKZY_DATA;
  var AI = global.GKZY_AI;
  if (!F) return;

  var esc = F.esc;
  var card = F.card;
  var bar = F.bar;
  var credBadge = F.credBadge;
  var disclaimer = F.disclaimer;
  var explain = F.explain;
  var S = F.state;
  var toast = function (m) { if (global.GKZY_APP) global.GKZY_APP.toast(m); };
  var go = function (h) { if (global.GKZY_APP) global.GKZY_APP.navigate(h); };

  S.game.cmpA = S.game.cmpA || 'C01';
  S.game.cmpB = S.game.cmpB || 'C06';

  /* ---------------- 职业体验 Hub ---------------- */

  F.pages.career = function (parts) {
    if (parts[1]) return careerDetail(parts[1]);
    var a = global.GKZY_APP;
    a.renderTopbar('职业体验', false);
    var report = AI.gameReport(S.game);
    var cards = [
      { r: '#/game', i: '¥', t: '猜薪资小游戏', d: '路演开场：猜薪资 → 看分布 → 生成职业认知报告' },
      { r: '#/careers', i: '⌕', t: '反向职业搜索', d: '从职业反查需要哪些专业与技能' },
      { r: '#/salary', i: '▥', t: '毕业生薪资调查', d: '分布 / 中位数 / 折算时薪 / 可信度标签' },
      { r: '#/scene', i: '◐', t: '职业情境模拟', d: '用三个情境体验职业背后的生活' },
      { r: '#/cultivation', i: '▤', t: '培养方案翻译', d: '把课表翻译成人话' },
      { r: '#/debate', i: '⚔', t: 'AI 反方辩手', d: '给自己的选择找反面证据' }
    ];
    return card('', '<p class="hint">职业信息差：不只是知道「做什么」，还要知道「过得怎么样」。</p>' +
      cards.map(function (c) {
        return '<button type="button" class="feature-card" data-action="f-go" data-value="' + c.r + '">' +
          '<span class="feature-icon">' + c.i + '</span><span class="feature-body">' +
          '<span class="feature-title">' + esc(c.t) + '</span><span class="feature-desc">' + esc(c.d) + '</span></span>' +
          '<span class="feature-tag tag-p1">P1</span></button>';
      }).join('')) +
      card('我的职业认知报告', '<p class="hint">已完成 ' + report.answered + ' 题 · 猜中 ' + report.correct + ' 题 · 正确率 ' + report.rate + '%</p>' +
        (report.favNames.length ? '<p class="hint">感兴趣：' + esc(report.favNames.join('、')) + '</p>' : '') +
        '<button type="button" class="btn primary block" data-action="f-go" data-value="#/game">' + (report.answered ? '查看报告' : '开始游戏') + '</button>') +
      disclaimer();
  };

  function careerDetail(id) {
    var a = global.GKZY_APP;
    var c = D.career(id);
    if (!c) { a.navigate('#/careers'); return ''; }
    a.renderTopbar(c.name, true);
    var sv = D.survey(c.id);
    var majors = (c.relatedMajors || []).map(function (m) { return D.major(m); });
    return card('', '<div class="detail-head"><div class="detail-name">' + esc(c.name) + '</div>' +
      '<div class="hint">' + esc(c.industry + ' · 工作节奏 ' + c.workload + ' · 稳定性 ' + c.stability + ' · 成长 ' + c.growth) + '</div>' +
      '<div class="tag-row">' + (c.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<p class="note-text">' + esc(c.dayLife) + '</p>' + credBadge(c.credibility) + '</div>') +
      card('薪资分布（应届 · 虚构数据）', sv ? sv.buckets.map(function (b) {
        return '<div class="dim-row"><span>' + esc(b.label) + '</span>' + bar(b.pct, 'var(--primary)') + '<b>' + b.pct + '%</b></div>';
      }).join('') + '<div class="summary-grid" style="margin-top:10px">' +
        '<div class="summary-item"><div class="k">中位数</div><div class="v">' + sv.median + 'K</div></div>' +
        '<div class="summary-item"><div class="k">平均值</div><div class="v">' + sv.mean + 'K</div></div>' +
        '<div class="summary-item"><div class="k">折算时薪</div><div class="v">' + c.hourly + '元</div></div>' +
        '</div><p class="hint">样本 ' + sv.sample + ' · ' + credBadge(sv.credibility) + '</p>' : '<p class="hint">暂无薪资调查</p>') +
      card('三年后薪资', '<div class="summary-grid">' +
        '<div class="summary-item"><div class="k">25 分位</div><div class="v">' + c.after3y.p25 + 'K</div></div>' +
        '<div class="summary-item"><div class="k">中位数</div><div class="v">' + c.after3y.median + 'K</div></div>' +
        '<div class="summary-item"><div class="k">75 分位</div><div class="v">' + c.after3y.p75 + 'K</div></div></div>' +
        '<p class="hint">分位差 ' + (c.after3y.p75 / c.after3y.p25).toFixed(1) + ' 倍，平均值会掩盖分化。</p>') +
      card('对应专业', majors.map(function (m) { return '<span class="tag">' + esc(m) + '</span>'; }).join(' ') || '—') +
      '<div class="btn-row" style="margin:12px 0">' +
      '<button type="button" class="btn" data-action="f-game-fav" data-id="' + c.id + '">' +
      ((S.game.favCareers || []).indexOf(c.id) >= 0 ? '取消感兴趣' : '标记感兴趣') + '</button>' +
      '<button type="button" class="btn primary" data-action="f-go" data-value="#/scene">体验这个职业</button></div>' +
      disclaimer();
  }

  /* ---------------- 猜薪资小游戏 ---------------- */

  F.pages.game = function () {
    var a = global.GKZY_APP;
    a.renderTopbar('猜薪资', true);
    var rounds = (D.get('salaryGame') || {}).rounds || [];
    var idx = Math.min(S.game.idx, rounds.length);

    if (idx >= rounds.length) {
      var report = AI.gameReport(S.game);
      return card('职业认知报告 <span class="ai-label">规则生成</span>',
        '<div class="stat-grid"><div class="stat"><div class="n">' + report.rate + '%</div><div class="l">猜中率</div></div>' +
        '<div class="stat"><div class="n">' + report.correct + '/' + report.answered + '</div><div class="l">答对</div></div></div>' +
        '<p class="note-text">' + esc(report.text) + '</p>' +
        '<div class="tag-row">' + report.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
        explain('报告依据', [
          '猜中率 = 答对题数 ÷ 已答题数；题目答案为虚构数据中的薪资区间。',
          '偏好标签来自你标记感兴趣的职业与猜测偏差方向。',
          '本报告仅用于职业认知演示，不构成能力测评。'
        ])) +
        gameCompare() +
        '<div class="btn-row" style="margin:12px 0"><button type="button" class="btn" data-action="f-game-reset">重新玩</button>' +
        '<button type="button" class="btn primary" data-action="f-go" data-value="#/career">回到职业体验</button></div>' +
        disclaimer();
    }

    var q = rounds[idx];
    var c = D.career(q.careerId);
    var answered = S.game.answers[q.id];
    var isFav = (S.game.favCareers || []).indexOf(q.careerId) >= 0;
    var correct = answered === q.answer;

    return card('第 ' + (idx + 1) + ' / ' + rounds.length + ' 题',
      '<p class="game-q">' + esc(q.question) + '</p><p class="hint">' + esc(q.hint) + '</p>' +
      '<div class="game-options">' + q.options.map(function (o) {
        var cls = 'game-option';
        if (answered) {
          if (o === q.answer) cls += ' correct';
          else if (o === answered) cls += ' wrong';
        }
        return '<button type="button" class="' + cls + '" data-action="f-game-answer" data-id="' + q.id + '" data-value="' + esc(o) + '"' + (answered ? ' disabled' : '') + '>' + esc(o) + '</button>';
      }).join('') + '</div>' +
      (answered ? '<div class="reveal"><strong>' + (correct ? '猜中了！' : '差一点') + '</strong><p>' + esc(q.reveal) + '</p>' +
        '<p class="insight">洞察：' + esc(q.insight) + '</p>' + credBadge('模拟数据') + '</div>' : '')) +
      (answered ? card('', '<div class="btn-row">' +
        '<button type="button" class="btn" data-action="f-game-fav" data-id="' + q.careerId + '">' + (isFav ? '✓ 已标记感兴趣' : '☆ 这个职业我有兴趣') + '</button>' +
        '<button type="button" class="btn primary" data-action="f-game-next">下一题</button></div>') : '') +
      gameCompare() + disclaimer();
  };

  function gameCompare() {
    var cs = D.get('careers') || [];
    var opts = cs.map(function (c) { return '<option value="' + c.id + '"' + (c.id === S.game.cmpA ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('');
    var optsB = cs.map(function (c) { return '<option value="' + c.id + '"' + (c.id === S.game.cmpB ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('');
    var a = D.career(S.game.cmpA), b = D.career(S.game.cmpB);
    return card('对比不同工作',
      '<div class="field-row"><div class="field"><select id="game-cmp-a" data-action="f-cmp-a">' + opts + '</select></div>' +
      '<div class="field"><select id="game-cmp-b" data-action="f-cmp-b">' + optsB + '</select></div></div>' +
      (a && b ? '<div class="cmp-table mini"><div class="cmp-head"><div>维度</div><div>' + esc(a.name) + '</div><div>' + esc(b.name) + '</div></div>' +
        [['应届月薪中位', a.entry.median + 'K', b.entry.median + 'K'],
         ['三年后中位', a.after3y.median + 'K', b.after3y.median + 'K'],
         ['折算时薪', a.hourly + '元', b.hourly + '元'],
         ['工作节奏', a.workload, b.workload],
         ['稳定性', a.stability, b.stability],
         ['薪资倍数', (a.after3y.p75 / a.after3y.p25).toFixed(1) + '×', (b.after3y.p75 / b.after3y.p25).toFixed(1) + '×']]
          .map(function (r) { return '<div class="cmp-row"><div>' + r[0] + '</div><div>' + r[1] + '</div><div>' + r[2] + '</div></div>'; }).join('') + '</div>' : ''));
  }

  F.actions['f-game-answer'] = function (v, qid) {
    S.game.answers[qid] = v;
    F.patchProfile({ preferences: Object.assign((F.getProfile() || {}).preferences || {}, { gameAnswers: S.game.answers, favCareers: S.game.favCareers }) });
    global.GKZY_APP.render();
  };
  F.actions['f-game-next'] = function () { S.game.idx++; global.GKZY_APP.render(); };
  F.actions['f-game-reset'] = function () {
    S.game.idx = 0; S.game.answers = {};
    global.GKZY_APP.render();
  };
  F.actions['f-game-fav'] = function (_, cid) {
    var i = (S.game.favCareers || []).indexOf(cid);
    if (i >= 0) S.game.favCareers.splice(i, 1);
    else S.game.favCareers.push(cid);
    F.patchProfile({ preferences: Object.assign((F.getProfile() || {}).preferences || {}, { gameAnswers: S.game.answers, favCareers: S.game.favCareers }) });
    toast(i >= 0 ? '已取消标记' : '已标记感兴趣，将用于专业喜好计算');
    global.GKZY_APP.render();
  };
  F.inputs['f-cmp-a'] = function (_, v) { S.game.cmpA = v; global.GKZY_APP.render(); };
  F.inputs['f-cmp-b'] = function (_, v) { S.game.cmpB = v; global.GKZY_APP.render(); };

  /* ---------------- 反向职业搜索 ---------------- */

  F.pages.careers = function () {
    var a = global.GKZY_APP;
    a.renderTopbar('反向职业搜索', true);
    var cs = D.get('careers') || [];
    var q = S.careerQuery.trim().toLowerCase();
    var list = cs.filter(function (c) {
      return !q || [c.name, c.industry, (c.tags || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    return '<div class="toolbar"><input id="career-search" class="search" type="search" placeholder="搜索职业 / 行业 / 标签" value="' + esc(S.careerQuery) + '" /></div>' +
      card('从职业反查专业', list.map(function (c) {
        return '<button type="button" class="list-row" data-action="f-go" data-value="#/career/' + c.id + '">' +
          '<span class="list-main"><strong>' + esc(c.name) + '</strong><span class="list-sub">' + esc(c.industry + ' · ' + (c.tags || []).join(' / ')) + '</span></span>' +
          '<span class="list-score">' + c.entry.median + 'K<small>应届中位</small></span></button>';
      }).join('') || '<div class="empty"><p>没有匹配的职业</p></div>') +
      explain('检索规则', ['按职业名称、行业、标签做包含匹配。', '点进职业后可看到对应专业、薪资分布与工作日常。']) + disclaimer();
  };
  F.inputs['f-career-search'] = function (_, v) { S.careerQuery = v; global.GKZY_APP.render(); };

  /* ---------------- 毕业生薪资调查 ---------------- */

  F.pages.salary = function () {
    var a = global.GKZY_APP;
    a.renderTopbar('毕业生薪资调查', true);
    var sv = (D.get('salarySurvey') || {}).items || [];
    var cs = D.get('careers') || [];
    var rows = sv.map(function (x) {
      var c = D.career(x.careerId);
      return { x: x, c: c };
    });
    rows.sort(function (p, q) {
      if (S.salSort === 'hourly') return (q.c.hourly || 0) - (p.c.hourly || 0);
      return (q.x.median || 0) - (p.x.median || 0);
    });
    return '<div class="segments"><button type="button" class="seg' + (S.salSort === 'median' ? ' active' : '') + '" data-action="f-sal-sort" data-value="median">按中位数</button>' +
      '<button type="button" class="seg' + (S.salSort === 'hourly' ? ' active' : '') + '" data-action="f-sal-sort" data-value="hourly">按时薪</button></div>' +
      card('薪资分布（虚构数据）', rows.map(function (r) {
        return '<div class="salary-item"><div class="salary-head"><strong>' + esc(r.c.name) + '</strong>' + credBadge(r.x.credibility) + '</div>' +
          '<div class="salary-bars">' + r.x.buckets.map(function (b) {
            return '<div class="salary-bucket"><div class="bar vertical"><span style="height:' + b.pct + '%"></span></div><small>' + esc(b.label.replace('K', '')) + '</small><em>' + b.pct + '%</em></div>';
          }).join('') + '</div>' +
          '<div class="salary-meta"><span>平均 ' + r.x.mean + 'K</span><span>中位 ' + r.x.median + 'K</span><span>时薪 ' + r.c.hourly + '元</span><span>样本 ' + r.x.sample + '</span></div>' +
          (r.x.mean - r.x.median >= 2 ? '<div class="hint">平均值高于中位数 ' + (r.x.mean - r.x.median).toFixed(1) + 'K，分布右偏，少数高薪拉高了均值。</div>' : '') +
          '</div>';
      }).join('')) +
      explain('口径说明', [
        '中位数比平均值更抗极端值；两者差距大说明分布不均。',
        '折算时薪 = 月薪中位数 ÷ 174 小时（演示口径），未计加班费与年终奖。',
        '可信度标签：群体调查 / 个人经历 / 模拟数据；本页均为虚构测试数据。'
      ]) + disclaimer((D.get('salarySurvey') || {}).disclaimer);
  };
  F.actions['f-sal-sort'] = function (v) { S.salSort = v; global.GKZY_APP.render(); };

  /* ---------------- 职业情境模拟 ---------------- */

  var SCENES = [
    { id: 'S1', title: '晚上 9 点，项目还有问题没修完',
      a: '留下来修完再说', b: '先沟通明天处理',
      hint: '不同职业对「交付」的压力差别很大。' },
    { id: 'S2', title: '高薪但频繁出差 vs 稳定但平淡',
      a: '选高薪出差', b: '选稳定规律',
      hint: '这是薪资与稳定的经典取舍。' },
    { id: 'S3', title: '工作三年，发现自己并不喜欢这行',
      a: '转行重新开始', b: '继续积累再判断',
      hint: '沉没成本与机会成本，往往比想象中更难权衡。' }
  ];

  F.pages.scene = function () {
    var a = global.GKZY_APP;
    a.renderTopbar('职业情境模拟', true);
    var cs = D.get('careers') || [];
    var cid = S.scene.careerId || cs[0].id;
    var c = D.career(cid);
    var opts = cs.map(function (x) { return '<option value="' + x.id + '"' + (x.id === cid ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('');
    var picked = S.scene.picks[cid] || {};
    var done = Object.keys(picked).length >= SCENES.length;
    var workloadHint = c.workload === '高' || c.workload === '较高' ? '这个职业节奏偏快，场景中的压力会更真实。' : '这个职业节奏相对可控，但仍有交付压力。';

    return card('选择要体验的职业', '<div class="field"><select id="scene-career" data-action="f-scene-career">' + opts + '</select></div>' +
      '<p class="hint">' + esc(workloadHint) + '</p><p class="hint">日常：' + esc(c.dayLife) + '</p>' + credBadge(c.credibility)) +
      card('情境 ' + Object.keys(picked).length + ' / ' + SCENES.length, SCENES.map(function (s, i) {
        var ans = picked[s.id];
        return '<div class="choice-card"><div class="choice-title">' + (i + 1) + '. ' + esc(s.title) + '</div>' +
          '<div class="choice-btns">' +
          '<button type="button" class="choice-btn' + (ans === 'a' ? ' selected' : '') + '" data-action="f-scene-pick" data-id="' + s.id + '" data-pick="a">' + esc(s.a) + '</button>' +
          '<button type="button" class="choice-btn' + (ans === 'b' ? ' selected' : '') + '" data-action="f-scene-pick" data-id="' + s.id + '" data-pick="b">' + esc(s.b) + '</button></div>' +
          '<div class="hint">' + esc(s.hint) + '</div>' +
          (ans ? '<div class="scene-feedback">' + esc(sceneFeedback(s, ans, c)) + '</div>' : '') + '</div>';
      }).join('')) +
      (done ? card('情境总结 <span class="ai-label">规则生成</span>', '<p>' + esc(sceneSummary(picked, c)) + '</p>' +
        explain('生成依据', ['根据你三个情境的选择与职业画像中的工作节奏、稳定性、薪资方差组合生成。', '这是演示规则，不是性格测评。'])) : '') +
      disclaimer();
  };
  F.inputs['f-scene-career'] = function (_, v) { S.scene.careerId = v; global.GKZY_APP.render(); };
  F.actions['f-scene-pick'] = function (_, sid, btn) {
    var cid = S.scene.careerId;
    if (!S.scene.picks[cid]) S.scene.picks[cid] = {};
    S.scene.picks[cid][sid] = btn.getAttribute('data-pick');
    global.GKZY_APP.render();
  };
  function sceneFeedback(s, pick, c) {
    var high = c.workload === '高' || c.workload === '较高';
    if (s.id === 'S1') return pick === 'a'
      ? (high ? '你选择了交付优先。该职业节奏偏快，这类情况可能经常出现。' : '你选择了交付优先。该职业节奏相对可控，偶发为主。')
      : '你选择了边界优先。在节奏较快的岗位上，这需要提前沟通与共识。';
    if (s.id === 'S2') return pick === 'a'
      ? '你倾向高薪机会。注意该职业三年后薪资倍数为 ' + (c.after3y.p75 / c.after3y.p25).toFixed(1) + '×，高薪伴随分化。'
      : '你倾向稳定规律。该职业稳定性为「' + c.stability + '」，与你的选择一致。';
    return pick === 'a'
      ? '你愿意重置赛道。转行的机会成本包括已积累的经验与资格。'
      : '你倾向继续积累。注意评估这份积累是否真的指向你想要的生活。';
  }
  function sceneSummary(picks, c) {
    var a = 0;
    Object.keys(picks).forEach(function (k) { if (picks[k] === 'a') a++; });
    return '在「' + c.name + '」的 3 个情境中，你有 ' + a + ' 次选择了进取/交付优先。结合该职业「' + c.workload + '」的工作节奏与「' + c.stability + '」的稳定性，' +
      (a >= 2 ? '你似乎更能接受高强度换取回报，建议同时关注长期可持续性。' : '你更看重可控的节奏，建议优先筛选稳定性较高的方向。');
  }

  /* ---------------- 在校生评价 ---------------- */

  F.pages.reviews = function (parts) {
    if (parts[1]) return reviewDetail(parts[1]);
    var a = global.GKZY_APP;
    a.renderTopbar('在校生评价', true);
    var list = D.get('reviews') || [];
    return card('真实口碑（虚构演示）', list.map(function (rv) {
      var s = D.byId(D.get('schools'), rv.schoolId);
      var sum = AI.summarizeReviews(rv.schoolId);
      return '<button type="button" class="review-card" data-action="f-go" data-value="#/reviews/' + rv.schoolId + '">' +
        '<div class="review-head"><strong>' + esc(s ? s.name : rv.schoolId) + '</strong>' + credBadge(rv.credibility) + '</div>' +
        '<p>' + esc(sum.text) + '</p>' +
        '<div class="review-stats"><span>宿舍 ' + rv.dimensions.dorm + '</span><span>食堂 ' + rv.dimensions.canteen + '</span><span>压力 ' + rv.dimensions.pressure + '</span><span>后悔 ' + rv.dimensions.regret + '%</span></div>' +
        '</button>';
    }).join('')) + disclaimer();
  };

  function reviewDetail(id) {
    var a = global.GKZY_APP;
    var rv = D.review(id);
    if (!rv) { a.navigate('#/reviews'); return ''; }
    var s = D.byId(D.get('schools'), id);
    a.renderTopbar((s ? s.name : id) + ' · 评价', true);
    var sum = AI.summarizeReviews(id);
    return card('AI 口碑摘要 <span class="ai-label">规则生成</span>', '<p class="note-text">' + esc(sum.text) + '</p>' + explain('摘要依据', sum.basis)) +
      card('维度评分', ['dorm:宿舍', 'canteen:食堂', 'campus:校区', 'pressure:课程压力'].map(function (x) {
        var k = x.split(':')[0];
        return '<div class="dim-row"><span>' + x.split(':')[1] + '</span>' + bar(rv.dimensions[k] / 5 * 100) + '<b>' + rv.dimensions[k] + '/5</b></div>';
      }).join('') +
        '<div class="dim-row"><span>后悔率</span>' + bar(rv.dimensions.regret, 'var(--danger)') + '<b>' + rv.dimensions.regret + '%</b></div>' +
        '<div class="dim-row"><span>重新选择意愿</span>' + bar(rv.dimensions.rechoose, 'var(--bao)') + '<b>' + rv.dimensions.rechoose + '%</b></div>' +
        '<p class="hint">样本 ' + rv.sample + ' · ' + credBadge(rv.credibility) + '</p>') +
      card('逐条评价', rv.reviews.map(function (v) {
        return '<div class="review-item"><div class="review-head"><span class="tag">' + esc(v.tag) + '</span>' + credBadge(v.credibility) + '</div><p>' + esc(v.text) + '</p></div>';
      }).join('')) + disclaimer();
  }

  /* ---------------- 培养方案翻译 ---------------- */

  F.pages.cultivation = function () {
    var a = global.GKZY_APP;
    a.renderTopbar('培养方案翻译', true);
    var items = (D.get('cultivation') || {}).items || [];
    var mid = S.cultivationId || (items[0] && items[0].majorId);
    var cul = D.cultivation(mid);
    var opts = items.map(function (x) { return '<option value="' + x.majorId + '"' + (x.majorId === mid ? ' selected' : '') + '>' + esc(D.major(x.majorId)) + '</option>'; }).join('');
    if (!cul) return card('', '<p class="hint">暂无培养方案数据</p>');
    var careers = (cul.careers || []).map(function (cid) { return D.career(cid); }).filter(Boolean);
    return card('选择专业', '<div class="field"><select id="cul-major" data-action="f-cul-major">' + opts + '</select></div>') +
      card('人话版解读 <span class="ai-label">规则生成</span>', '<p class="note-text">' + esc(cul.plain) + '</p>' +
        '<p class="note-text">' + esc(cul.reality) + '</p>' + credBadge(cul.credibility)) +
      card('课程与能力', '<div class="sub-title">主要课程</div><div class="tag-row">' + (cul.courses || []).map(function (c) { return '<span class="tag">' + esc(c) + '</span>'; }).join('') + '</div>' +
        '<div class="sub-title">训练能力</div><div class="tag-row">' + (cul.skills || []).map(function (c) { return '<span class="tag">' + esc(c) + '</span>'; }).join('') + '</div>') +
      card('对应职业', careers.map(function (c) {
        return '<button type="button" class="list-row" data-action="f-go" data-value="#/career/' + c.id + '"><span class="list-main"><strong>' + esc(c.name) + '</strong>' +
          '<span class="list-sub">' + esc(c.industry + ' · 应届 ' + c.entry.median + 'K') + '</span></span><span class="list-score">›</span></button>';
      }).join('')) +
      explain('翻译规则', ['通俗解读与「现实提示」来自本地虚构培养方案数据，按固定文案映射生成。', '课程与能力标签直接取自数据集，未做语义推理。']) + disclaimer();
  };
  F.inputs['f-cul-major'] = function (_, v) { S.cultivationId = v; global.GKZY_APP.render(); };

  /* ---------------- AI 反方辩手 ---------------- */

  F.pages.debate = function () {
    var a = global.GKZY_APP;
    a.renderTopbar('AI 志愿反方辩手', true);
    var plans = F.getPlans();
    var opts = plans.map(function (p, i) { return '<option value="' + i + '"' + (S.debateTarget === i ? ' selected' : '') + '>' + esc(p.school + (p.majors ? ' · ' + p.majors : '')) + '</option>'; }).join('');
    var target = plans[Number(S.debateTarget || 0)];
    var result = target ? AI.debate({
      schoolId: target.schoolId, majorId: target.ref && target.ref.majorId,
      schoolName: target.school, majorName: target.majors || '未指定专业'
    }) : null;

    return card('选择要反驳的志愿', plans.length
      ? '<div class="field"><select id="debate-plan" data-action="f-debate-plan">' + opts + '</select></div>'
      : '<p class="hint">还没有志愿方案。可以先去「智能匹配」生成，或手动添加。</p>') +
      (result ? card('反方观点 <span class="ai-label">规则生成</span>', result.points.map(function (pt) {
        return '<div class="debate-item"><span class="sev sev-medium">反方</span><div><strong>' + esc(pt.title) + '</strong><p>' + esc(pt.text) + '</p><p class="suggest">' + esc(pt.suggest) + '</p></div></div>';
      }).join('') + explain('依据来源', [
        '在校生评价中的后悔率与课程压力阈值。',
        '关联职业三年后薪资的 25/75 分位倍数。',
        '专业组年度招生计划变化。'
      ])) : '') +
      disclaimer(result ? result.disclaimer : undefined);
  };
  F.inputs['f-debate-plan'] = function (_, v) { S.debateTarget = Number(v); global.GKZY_APP.render(); };
  F.actions['f-debate'] = function (_, sid) {
    var plans = F.getPlans();
    var idx = -1;
    plans.forEach(function (p, i) { if (p.schoolId === sid && idx < 0) idx = i; });
    S.debateTarget = idx >= 0 ? idx : 0;
    go('#/debate');
  };

  /* ---------------- 社区 ---------------- */

  F.pages.community = function () {
    var a = global.GKZY_APP;
    a.renderTopbar('社区', false);
    var posts = (D.get('community') || {}).posts || [];
    var types = ['all', '学长学姐评价', '志愿复盘'];
    var list = posts.filter(function (p) { return S.communityFilter === 'all' || p.type === S.communityFilter; });
    return '<div class="segments">' + types.map(function (t) {
      return '<button type="button" class="seg' + (S.communityFilter === t ? ' active' : '') + '" data-action="f-community-filter" data-value="' + t + '">' + (t === 'all' ? '全部' : esc(t)) + '</button>';
    }).join('') + '</div>' +
      card('', list.map(function (p) {
        return '<div class="post-item"><div class="review-head"><span class="tag">' + esc(p.type) + '</span>' + credBadge(p.credibility) + '</div>' +
          '<h4>' + esc(p.title) + '</h4><p>' + esc(p.body) + '</p>' +
          '<div class="hint">' + esc(p.author) + ' · ' + esc(D.school(p.schoolId)) + ' · ' + esc(D.major(p.majorId)) + ' · ♥ ' + p.likes + '</div></div>';
      }).join('')) +
      '<p class="hint" style="text-align:center;padding-bottom:12px">社区内容为虚构演示数据，比赛 Demo 阶段不做发帖与互动。</p>' + disclaimer();
  };
  F.actions['f-community-filter'] = function (v) { S.communityFilter = v; global.GKZY_APP.render(); };

  /* ---------------- 我的志愿（意愿档案入口） ---------------- */

  F.pages.mine = function () {
    var a = global.GKZY_APP;
    a.renderTopbar('我的', false);
    var p = F.getProfile() || {};
    var plans = F.getPlans();
    var conflicts = AI.detectContradictions(p, plans);
    var w = S.weights || {};
    var choices = S.choices || {};
    var favs = (S.game.favCareers || []).map(function (id) { var c = D.career(id); return c ? c.name : id; });
    var icfg = D.get('intention') || {};

    return card('考生档案', '<div class="summary-grid">' +
      '<div class="summary-item"><div class="k">省份 / 年份</div><div class="v small">' + esc(p.province || '未填') + ' · ' + esc(p.year || '—') + '</div></div>' +
      '<div class="summary-item"><div class="k">分数 / 位次</div><div class="v small">' + esc(p.score || '—') + ' / ' + esc(p.rank || '—') + '</div></div></div>' +
      '<button type="button" class="btn block" data-action="f-go" data-value="#/profile" style="margin-top:10px">编辑考生信息</button>') +
      card('个人意愿档案', '<div class="sub-title">权重</div>' +
        (icfg.sliders || []).map(function (s) {
          return '<div class="dim-row"><span>' + esc(s.label) + '</span>' + bar(Number(w[s.key] || 0)) + '<b>' + (w[s.key] === undefined ? 50 : w[s.key]) + '</b></div>';
        }).join('') +
        '<div class="sub-title">二选一</div><p class="hint">' + (icfg.forcedChoices || []).map(function (q) {
          return esc(q.title) + '：' + (choices[q.id] === 'a' ? esc(q.a.label) : choices[q.id] === 'b' ? esc(q.b.label) : '未选');
        }).join('　|　') + '</p>' +
        '<div class="sub-title">感兴趣职业</div><p class="hint">' + esc(favs.join('、') || '未标记') + '</p>' +
        '<div class="btn-row" style="margin-top:10px"><button type="button" class="btn" data-action="f-go" data-value="#/intention">调整意愿</button>' +
        '<button type="button" class="btn primary" data-action="f-go" data-value="#/checkup">体检 ' + conflicts.length + ' 项矛盾</button></div>') +
      card('志愿方案', '<p class="hint">已保存 ' + plans.length + ' 个志愿。冲 ' + plans.filter(function (x) { return x.level === 'chong'; }).length +
        ' · 稳 ' + plans.filter(function (x) { return x.level === 'wen'; }).length + ' · 保 ' + plans.filter(function (x) { return x.level === 'bao'; }).length + '</p>' +
        '<div class="btn-row"><button type="button" class="btn" data-action="f-go" data-value="#/plans">管理志愿</button>' +
        '<button type="button" class="btn primary" data-action="f-go" data-value="#/match">智能匹配</button></div>') +
      card('数据与关于', '<div class="btn-row"><button type="button" class="btn" data-action="f-go" data-value="#/about">导入导出</button>' +
        '<button type="button" class="btn" data-action="f-go" data-value="#/assistant">AI 助手</button></div>') +
      disclaimer();
  };

  /* ---------------- 全局 AI 助手页 ---------------- */

  F.pages.assistant = function () {
    var a = global.GKZY_APP;
    a.renderTopbar('全局 AI 助手', true);
    var samples = ['帮我看看方案风险', '我的意愿有矛盾吗', '专业组纯净度怎么算', '哪些职业薪资高', '这个学校口碑怎么样'];
    return card('本地规则助手 <span class="ai-label">不是在线大模型</span>',
      '<p class="hint">基于本地虚构数据与规则生成回答。所有结论都可展开依据。</p>' +
      '<div class="toolbar"><input id="assistant-q" class="search" type="search" placeholder="输入你的问题" value="' + esc(S.assistantQ) + '" />' +
      '<button type="button" class="btn primary" data-action="f-ask">提问</button></div>' +
      '<div class="chips" style="margin-top:8px">' + samples.map(function (q) {
        return '<button type="button" class="chip" data-action="f-ask-preset" data-value="' + esc(q) + '">' + esc(q) + '</button>';
      }).join('') + '</div>') +
      (S.assistantResult ? card('回答', '<strong>' + esc(S.assistantResult.title) + '</strong><p class="note-text">' + esc(S.assistantResult.text) + '</p>' +
        (Array.isArray(S.assistantResult.detail) ? S.assistantResult.detail : [S.assistantResult.detail]).filter(Boolean)
          .map(function (d) { return '<div class="reason-item"><span class="reason-dot"></span><span>' + esc(d) + '</span></div>'; }).join('') +
        '<p class="hint">来源：' + esc(S.assistantResult.credibility || '规则生成') + '</p>') : '') +
      disclaimer();
  };
  F.inputs['f-assistant-q'] = function (_, v) { S.assistantQ = v; };
  function ask(q) {
    S.assistantQ = q;
    var plans = F.getPlans();
    S.assistantResult = AI.answer(q, { profile: F.getProfile(), plans: plans, schoolId: plans[0] && plans[0].schoolId });
    global.GKZY_APP.render();
  }
  F.actions['f-ask'] = function () { ask(S.assistantQ || '帮我看看方案风险'); };
  F.actions['f-ask-preset'] = function (v) { ask(v); };

  /* ---------------- 悬浮 AI 按钮 ---------------- */

  F.renderFab = function () {
    return '<button type="button" id="ai-fab" data-action="f-fab" aria-label="AI 助手">AI</button>';
  };
  F.actions['f-fab'] = function () { go('#/assistant'); };

})(window);
