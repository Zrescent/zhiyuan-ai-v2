/*
 * game.js — 「猜薪资」职业认知小游戏（增量新增，不依赖任何第三方库）
 *
 * 职责：
 *   1. 内置 5 关 10 题题库（猜行业薪资 / 猜谁的工资更高 / 猜工作内容 /
 *      猜专业对口 / 猜四年后的生活）
 *   2. 记录答题过程，保存/读取本机结果
 *   3. 生成「职业认知偏差报告」（高估 / 低估 / 关注点 / 建议探索方向）
 *
 * 注意：薪资与岗位数据均为演示用示例样本，不代表真实行业水平。
 * 暴露全局：window.GKZY_GAME
 */
(function (global) {
  'use strict';

  var RESULT_KEY = 'gkzy.salarygame.v1';

  /* ---------------- 题库 ---------------- */
  // 说明：薪资数值为演示示例（标注为调研样例），真实路演时可替换为真实调查结果。
  var QUESTIONS = [
    /* ===== 第一关：猜行业薪资 ===== */
    {
      id: 'q01', level: 1, levelTitle: '猜行业薪资', type: 'salary',
      icon: '👨‍💻', job: '软件开发工程师',
      meta: ['工作城市：郑州', '学历要求：本科', '工作经验：应届毕业生'],
      question: '你认为该群体月薪中位数是？',
      hint: '选一个你认为最接近的区间',
      options: [
        { label: 'A', text: '4000—6000 元', mid: 5000 },
        { label: 'B', text: '6000—8000 元', mid: 7000 },
        { label: 'C', text: '8000—12000 元', mid: 10000 },
        { label: 'D', text: '12000—16000 元', mid: 14000 }
      ],
      correct: 1,
      reveal: {
        headline: '示例调研中位数约 7,000 元 / 月',
        source: '示例调研数据（N≈1,240，2026 届本科，演示用样本）',
        daily: '在团队中负责业务模块的开发与维护：把产品需求拆成技术方案、编写代码、联调接口、修 Bug、参与code review，应届生前期多在导师带领下完成具体任务。',
        skills: ['一门主力语言（Java / Python / Go 等）', '数据结构与算法', 'Git 与团队协作', '数据库与 SQL 基础'],
        majors: ['计算机科学与技术', '软件工程', '电子信息工程'],
        note: '互联网校招起薪常被高估，实际因城市、公司规模差异很大。'
      },
      biasOver: '互联网 / 软件行业应届生的起薪',
      biasUnder: '部分互联网技术岗的实际起薪',
      suggestMajors: ['计算机科学与技术', '软件工程'],
      misconception: '互联网应届生起薪并非普遍过万，城市与岗位差异很大。'
    },
    {
      id: 'q02', level: 1, levelTitle: '猜行业薪资', type: 'salary',
      icon: '🏭', job: '电气自动化工程师',
      meta: ['工作城市：苏州', '学历要求：本科', '工作经验：3 年'],
      question: '你认为该群体月薪中位数是？',
      hint: '制造业技术岗，工作 3 年左右',
      options: [
        { label: 'A', text: '4000—6000 元', mid: 5000 },
        { label: 'B', text: '6000—8000 元', mid: 7000 },
        { label: 'C', text: '8000—12000 元', mid: 10000 },
        { label: 'D', text: '12000—16000 元', mid: 14000 }
      ],
      correct: 2,
      reveal: {
        headline: '示例调研中位数约 10,000 元 / 月',
        source: '示例调研数据（N≈860，制造业本科，演示用样本）',
        daily: '负责产线电气与自动化系统的设计、调试和维护：PLC 编程、设备联调、故障排查、产线改造，需要经常到现场。',
        skills: ['PLC 与自动化控制', '电气制图与电路基础', '传感器与驱动', '现场调试与问题定位'],
        majors: ['自动化', '电气工程及其自动化', '机械电子工程'],
        note: '传统制造业技术岗收入常被低估，越有经验差距越明显。'
      },
      biasOver: '制造业技术岗的起薪',
      biasUnder: '传统制造业技术岗的收入水平',
      suggestMajors: ['自动化', '电气工程及其自动化'],
      misconception: '制造业技术岗并非“低薪”，经验积累后收入提升明显。'
    },

    /* ===== 第二关：猜谁的工资更高 ===== */
    {
      id: 'q03', level: 2, levelTitle: '猜谁的工资更高', type: 'compare',
      question: '猜一猜：下面两位，谁的月薪中位数更高？',
      a: { name: '一线城市 · 互联网运营', meta: ['北京', '本科', '工作 2 年'] },
      b: { name: '二线城市 · 工业自动化工程师', meta: ['苏州', '本科', '工作 3 年'] },
      options: [
        { label: 'A', text: '一线城市互联网运营' },
        { label: 'B', text: '二线城市工业自动化工程师' },
        { label: 'C', text: '两者基本相当' }
      ],
      correct: 1,
      reveal: {
        headline: '示例样本中，B 的名义月薪略高',
        source: '示例调研数据（演示用样本）',
        factors: [
          '工作时间：互联网运营常有加班与“大小周”，自动化工程师作息相对稳定。',
          '生活成本：北京房租与通勤成本明显高于苏州，实际可支配收入会缩小差距。',
          '成长曲线：技术岗随经验积累涨薪更稳，运营岗更依赖行业与平台。'
        ],
        note: '“工资更高”要看名义月薪，更要看可支配收入与时间的性价比。'
      },
      suggestMajors: ['自动化', '电气工程及其自动化'],
      misconception: '只看名义月薪会误判，需叠加生活成本与工作时间。'
    },
    {
      id: 'q04', level: 2, levelTitle: '猜谁的工资更高', type: 'compare',
      question: '再猜一猜：下面两位，谁的月薪中位数更高？',
      a: { name: '二线城市 · 在编中学教师', meta: ['郑州', '本科', '工作 3 年'] },
      b: { name: '一线城市 · 自由职业设计师', meta: ['深圳', '本科', '工作 3 年'] },
      options: [
        { label: 'A', text: '二线城市在编中学教师' },
        { label: 'B', text: '一线城市自由职业设计师' },
        { label: 'C', text: '两者基本相当' }
      ],
      correct: 0,
      reveal: {
        headline: '示例样本中，A 的月度现金收入更稳定且略高',
        source: '示例调研数据（演示用样本）',
        factors: [
          '稳定性：在编教师有编制、公积金与隐性福利，收入可预期。',
          '波动性：自由职业收入波动大，接单多时高、淡季可能很低。',
          '自由度：设计师时间更自由，教师有寒暑假但日常作息固定。'
        ],
        note: '“更高”不只是月薪数字，还包含稳定性、福利与自由度。'
      },
      suggestMajors: ['汉语言文学', '数学与应用数学', '视觉传达设计'],
      misconception: '自由职业的高收入想象常忽略收入波动与空窗期。'
    },

    /* ===== 第三关：猜工作内容 ===== */
    {
      id: 'q05', level: 3, levelTitle: '猜工作内容', type: 'content',
      question: '一位人工智能工程师，日常工作中花时间最多的是哪件事？',
      hint: '来自一位行业从业者的真实分享（个人经历）',
      options: [
        { label: 'A', text: '设计全新的神经网络' },
        { label: 'B', text: '清洗和检查数据' },
        { label: 'C', text: '阅读前沿论文' },
        { label: 'D', text: '开发聊天机器人' }
      ],
      correct: 1,
      reveal: {
        headline: '答案是 B：清洗和检查数据',
        source: '行业人员个人经历（示例引用，非统计结论）',
        daily: '真实分享里，大部分时间花在数据清洗、标注核对、特征处理与模型调参上；真正“设计新网络”只占很小一部分。',
        skills: ['Python 与数据处理', '统计学基础', '机器学习框架', '问题拆解与耐心'],
        majors: ['计算机科学与技术', '统计学', '自动化'],
        note: '很多岗位的日常，和想象中的“高光时刻”并不一样。'
      },
      suggestMajors: ['计算机科学与技术', '统计学'],
      misconception: 'AI 工程师的日常更多是数据处理，而非炫酷的模型设计。'
    },
    {
      id: 'q06', level: 3, levelTitle: '猜工作内容', type: 'content',
      question: '一名金融行业的数据分析师，日常花时间最多的是哪件事？',
      options: [
        { label: 'A', text: '训练复杂 AI 模型' },
        { label: 'B', text: '写 SQL 取数、清洗并核对数据' },
        { label: 'C', text: '设计金融产品' },
        { label: 'D', text: '做市场路演' }
      ],
      correct: 1,
      reveal: {
        headline: '答案是 B：取数与数据核对',
        source: '行业人员个人经历（示例引用，非统计结论）',
        daily: '大量时间用于理解业务口径、写 SQL 取数、清洗与核对数据，再做可视化与结论汇报，数据“准不准”是第一位的。',
        skills: ['SQL 与数据库', 'Excel / 可视化工具', '基础统计', '业务理解与沟通'],
        majors: ['金融学', '统计学', '计算机科学与技术', '数学与应用数学'],
        note: '数据分析的核心是“把数据弄对”，工具反而是其次。'
      },
      suggestMajors: ['金融学', '统计学', '数学与应用数学'],
      misconception: '数据分析岗位更多在做取数与校验，而非建模。'
    },

    /* ===== 第四关：猜专业对口 ===== */
    {
      id: 'q07', level: 4, levelTitle: '猜专业对口', type: 'major',
      question: '一名金融行业的数据分析师，本科可能来自哪些专业？',
      options: [
        { label: 'A', text: '只有金融学' },
        { label: 'B', text: '只有统计学' },
        { label: 'C', text: '金融、统计、计算机、数学都有可能' },
        { label: 'D', text: '只有计算机' }
      ],
      correct: 2,
      reveal: {
        headline: '答案是 C：一个职业往往对应多条专业路径',
        source: '示例岗位样本（演示用）',
        paths: [
          '金融学 / 经济学：懂业务与业务逻辑',
          '统计学 / 数学：懂方法与建模',
          '计算机 / 软件：懂工具与工程实现'
        ],
        note: '专业不是唯一入口，能力组合才是关键。'
      },
      suggestMajors: ['金融学', '统计学', '计算机科学与技术'],
      misconception: '一个职业通常对应多种专业路径，而非单一专业。'
    },
    {
      id: 'q08', level: 4, levelTitle: '猜专业对口', type: 'major',
      question: '一名人工智能工程师，本科可能来自哪些专业？',
      options: [
        { label: 'A', text: '只有计算机科学与技术' },
        { label: 'B', text: '计算机、自动化、数学、电子信息都有可能' },
        { label: 'C', text: '只有自动化' },
        { label: 'D', text: '只有数学' }
      ],
      correct: 1,
      reveal: {
        headline: '答案是 B：AI 是典型的交叉学科',
        source: '示例岗位样本（演示用）',
        paths: [
          '计算机 / 软件：算法与工程实现',
          '自动化 / 电子信息：控制与硬件基础',
          '数学 / 统计：理论与建模能力'
        ],
        note: '选专业时，可以关注“能力组合”而非只盯专业名称。'
      },
      suggestMajors: ['计算机科学与技术', '自动化', '电子信息工程'],
      misconception: '人工智能是交叉学科，多个专业都能进入。'
    },

    /* ===== 第五关：猜四年后的生活 ===== */
    {
      id: 'q09', level: 5, levelTitle: '猜四年后的生活', type: 'preference',
      question: '四年后，你更向往哪种工作状态？',
      hint: '没有标准答案，选择更符合你想法的即可',
      options: [
        { label: 'A', text: '高收入、高压力', tag: 'income' },
        { label: 'B', text: '收入适中、生活规律', tag: 'stability' },
        { label: 'C', text: '前期投入长、后期空间大', tag: 'growth' },
        { label: 'D', text: '收入有波动、自由度高', tag: 'freedom' }
      ],
      correct: null,
      reveal: {
        headline: '已记录你的偏好',
        note: '这个选择会用于生成你的关注点分析，没有对错之分。'
      }
    },
    {
      id: 'q10', level: 5, levelTitle: '猜四年后的生活', type: 'preference',
      question: '选择工作时，你最看重哪一项？',
      hint: '没有标准答案，选择你最在意的即可',
      options: [
        { label: 'A', text: '收入', tag: 'income' },
        { label: 'B', text: '自由时间', tag: 'freeTime' },
        { label: 'C', text: '工作城市', tag: 'city' },
        { label: 'D', text: '成长空间', tag: 'growth' }
      ],
      correct: null,
      reveal: {
        headline: '已记录你的偏好',
        note: '结合前面的选择，一起生成你的职业认知报告。'
      }
    }
  ];

  var TAG_LABELS = {
    income: '收入水平', stability: '生活规律', growth: '发展空间',
    freedom: '自由度', freeTime: '自由时间', city: '工作城市'
  };
  var TAG_SUGGEST = {
    income: '金融学', stability: '师范类 / 医学类', growth: '计算机科学与技术',
    freedom: '设计学类', freeTime: '信息与计算科学', city: '电子信息工程'
  };

  /* ---------------- 存取结果 ---------------- */
  function saveResult(result) {
    try { localStorage.setItem(RESULT_KEY, JSON.stringify(result)); } catch (e) {}
  }
  function readResult() {
    try {
      var raw = localStorage.getItem(RESULT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function clearResult() {
    try { localStorage.removeItem(RESULT_KEY); } catch (e) {}
  }

  /* ---------------- 报告计算 ---------------- */
  function uniq(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }

  // answers: [{ qid, choice, correct, direction }]
  //   choice: 选项下标；correct: true/false/null（偏好题为 null）
  //   direction: 'over' | 'under' | 'right'（仅薪资题有）
  function computeReport(answers) {
    answers = Array.isArray(answers) ? answers : [];
    var byId = {};
    QUESTIONS.forEach(function (q) { byId[q.id] = q; });

    var scored = answers.filter(function (a) { return a && byId[a.qid] && byId[a.qid].correct !== null && typeof a.correct === 'boolean'; });
    var correctCount = scored.filter(function (a) { return a.correct; }).length;

    var over = [], under = [], misconceptions = [], suggests = [];

    answers.forEach(function (a) {
      var q = byId[a.qid];
      if (!q) return;
      if (q.type === 'salary') {
        if (a.direction === 'over') over.push(q.biasOver);
        else if (a.direction === 'under') under.push(q.biasUnder);
      }
      if (typeof a.correct === 'boolean' && a.correct === false && q.misconception) {
        misconceptions.push(q.misconception);
      }
      if (typeof a.correct === 'boolean' && a.correct === false && q.suggestMajors) {
        suggests = suggests.concat(q.suggestMajors);
      }
    });

    // 偏好题：统计关注点
    var tagCount = {};
    answers.forEach(function (a) {
      var q = byId[a.qid];
      if (!q || q.type !== 'preference') return;
      var opt = q.options[a.choice];
      if (opt && opt.tag) tagCount[opt.tag] = (tagCount[opt.tag] || 0) + 1;
    });
    var focusTags = Object.keys(tagCount).sort(function (x, y) { return tagCount[y] - tagCount[x]; });
    var focusLabels = focusTags.slice(0, 3).map(function (t) { return TAG_LABELS[t] || t; });

    // 建议探索：错题对应专业 + 偏好映射
    focusTags.forEach(function (t) { if (TAG_SUGGEST[t]) suggests.push(TAG_SUGGEST[t]); });
    var suggestList = uniq(suggests).slice(0, 4);

    return {
      generatedAt: new Date().toISOString(),
      total: QUESTIONS.length,
      answered: answers.length,
      scoredTotal: 8,
      correct: correctCount,
      over: uniq(over),
      under: uniq(under),
      focus: focusLabels,
      misconceptions: uniq(misconceptions).slice(0, 3),
      suggest: suggestList
    };
  }

  global.GKZY_GAME = {
    QUESTIONS: QUESTIONS,
    RESULT_KEY: RESULT_KEY,
    saveResult: saveResult,
    readResult: readResult,
    clearResult: clearResult,
    computeReport: computeReport
  };
})(window);
