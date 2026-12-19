import type { CategoryConfig, CategoryKey, DatabaseInfo, SalaryRecord, SlotPreset } from './types';

/**
 * 郑州大学毕业生薪资大调查 · 45 条真实投稿
 * 来源：薪飞扬 / 郑大小黑板小程序公开分享，整理于 2026-12-19
 * 注意：salary 为统一折算的「万元/年」用于游戏判定；salaryText 保留原文。
 *       原文单位不一（月薪/日薪/年薪，部分未标单位），折算值仅供参照。
 */
export const SALARY_DATA: SalaryRecord[] = [
  { id: 1, degree: '本科', major: '工程管理', job: '预算', company: '某公司', city: '郑州市', salary: 15, salaryText: '税后 15 万元/年', desc: '15 到 18 差不多到手', message: '加班到死，无法休息', tag: '', cat: '工', industry: '建筑业 · 工程造价' },
  { id: 2, degree: '本科', major: '金融数学', job: '法务', company: '某科技公司', city: '杭州市', salary: 15, salaryText: '税前 15 万元/年', desc: '税后', message: '没必要卷，已躺平', tag: '社招', cat: '商', industry: '金融科技 · 法务合规' },
  { id: 3, degree: '硕士', major: '法学', job: '律师', company: '某本地律所', city: '郑州市', salary: 10, salaryText: '税前 10 万元/年', desc: '事实胜于雄辩', message: '', tag: '', cat: '法', industry: '法律服务 · 律师' },
  { id: 4, degree: '本科', major: '过程装备与控制工程', job: '计划工程师', company: '某国企', city: '哈萨克斯坦', salary: 13, salaryText: '税后 13 万元/年', desc: '拖工资，挣得的都是窝囊费，不推荐，建议进厂', message: '不建议进入化工、土木行业，不能进大厂还是考研考公去吧', tag: '', cat: '工', industry: '能源化工 · 装备制造' },
  { id: 5, degree: '本科', major: '城市地下空间工程', job: '工程技术', company: '某公司', city: '越南', salary: 18, salaryText: '税前 18 万元/年', desc: '刚毕业，目前国外薪资一个月一万多点，土木能跑就跑，累死', message: '跑', tag: '', cat: '工', industry: '基建工程 · 海外项目' },
  { id: 6, degree: '本科', major: '机械工程', job: '工艺', company: '航空领域', city: '西安市', salary: 12, salaryText: '税后 12 万元/年', desc: '工资多少不重要，纯奉献', message: '', tag: '', cat: '工', industry: '航空航天 · 机械制造' },
  { id: 7, degree: '本科', major: '汉语言文学', job: '保密岗', company: '某单位', city: '郑州市', salary: 10, salaryText: '税前 10 万元/年', desc: '8000 × 12 + 奖金', message: '早点做职业规划', tag: '', cat: '文', industry: '公共部门 · 行政文秘' },
  { id: 8, degree: '硕士', major: '地理信息科学', job: '软件开发', company: '某公司', city: '上海市', salary: 35, salaryText: '税前 35 万元/年', desc: '14.5 薪', message: '转码转 AI，制造业节奏慢一些，没互联网那么卷', tag: '', cat: '理', industry: '地理信息 · 互联网科技' },
  { id: 9, degree: '本科', major: '新闻学', job: '宣传思想文化岗', company: '某国企', city: '武汉市', salary: 14.5, salaryText: '税前 14.5 万元/年', desc: '绩效奖遥遥无期…', message: '工作不好找，有班上就先苟着。', tag: '', cat: '文', industry: '国企 · 宣传文化' },
  { id: 10, degree: '硕士', major: '计算机科学与技术', job: '开发', company: '某国企', city: '郑州市', salary: 25, salaryText: '税前 25 万元/年', desc: '不买房挣多少钱都够花，就算要买房，买现房', message: '贷款总额要控制在税后年薪的 5–10 倍以内，男生晚点结婚', tag: '', cat: '工', industry: '互联网 · 软件开发' },
  { id: 11, degree: '本科', major: '机械工程', job: '结构工程师', company: '某大厂', city: '深圳市', salary: 48, salaryText: '税前 48 万元/年', desc: '税前 32k × 15', message: '不要做非标！！！', tag: '社招', cat: '工', industry: '智能制造 · 结构研发' },
  { id: 12, degree: '本科', major: '软件工程', job: '客户经理', company: '建设银行河南省分行', city: '郑州市', salary: 17, salaryText: '税前 17 万元/年', desc: '', message: '离开河南', tag: '', cat: '工', industry: '银行金融 · 科技客户经理' },
  { id: 13, degree: '本科', major: '经济统计学', job: '经理', company: '金融公司', city: '郑州市', salary: 45, salaryText: '税前 45 万元/年', desc: '12 薪 + 8 年终 + 绩效 + 补贴 + 公积金', message: '所有工作本质都是销售，学会搞人际关系，提高情商比学好专业知识更重要。', tag: '', cat: '商', industry: '金融投资 · 经营管理' },
  { id: 14, degree: '本科', major: '信息管理与信息系统', job: '产品策划', company: '某汽车主机厂', city: '武汉市', salary: 15, salaryText: '税前 15 万元/年', desc: '一点班都加不了 稳定的穷', message: '', tag: '', cat: '工', industry: '汽车制造 · 产品策划' },
  { id: 15, degree: '硕士', major: '体育教育', job: '销售岗', company: '某白酒公司', city: '郑州市', salary: 14, salaryText: '税前 14 万元/年', desc: '税前 14w 每年', message: '有不错的工作就先行动，不要对某编或某些行业死磕', tag: '', cat: '文', industry: '快消 · 销售' },
  { id: 16, degree: '硕士', major: '药学', job: '临床监察员(TO)', company: '某 CRO', city: '泰州市', salary: 17, salaryText: '税前 17 万元/年', desc: '饿不死，趁早转行。', message: '', tag: '', cat: '医', industry: '医药研发 · CRO' },
  { id: 17, degree: '硕士', major: '计算机', job: '算法工程师', company: '某智驾公司', city: '深圳市', salary: 45, salaryText: '税前 45 万元/年', desc: '', message: '多实习，多面试，不气馁，总是更合适更好的', tag: '', cat: '工', industry: '自动驾驶 · 人工智能' },
  { id: 18, degree: '博士', major: '粉体材料科学与工程', job: '研发员', company: '某国企', city: '南昌市', salary: 35, salaryText: '日薪 900 元/天', desc: '税前 35 万', message: '挣钱还得到私企', tag: '实习', cat: '工', industry: '新材料 · 研发' },
  { id: 19, degree: '本科', major: '市场营销', job: '预算管理', company: '某车企', city: '杭州市', salary: 15, salaryText: '税前 15 万元/年', desc: '一年掌握 2 个亿预算生杀大权', message: '三年，一定要开始跳槽，不要犹豫，要不然会成为卡了米', tag: '', cat: '商', industry: '汽车 · 市场营销' },
  { id: 20, degree: '本科', major: '计算机科学与技术', job: '信息化工程师', company: '新能源车企', city: '宁波市', salary: 20, salaryText: '税前 20 万元/年', desc: '月薪 15k，有两个月年终', message: '首先只有跳槽才能涨工资，其次，记得早点思考一下自己到底要干什么', tag: '社招', cat: '工', industry: '新能源车 · 信息化' },
  { id: 21, degree: '本科', major: '经济统计学', job: '销售', company: '某 AI 相关', city: '上海市', salary: 25, salaryText: '税前 25 万元/年', desc: '', message: '万行皆销售，不是卖产品就是卖自己。', tag: '社招', cat: '商', industry: '人工智能 · 销售' },
  { id: 22, degree: '硕士', major: '计算机技术', job: '算法', company: '某大厂', city: '北京市', salary: 45, salaryText: '税前 45 万元/年', desc: '45w', message: '能力大于一切', tag: '', cat: '工', industry: '互联网大厂 · 算法' },
  { id: 23, degree: '本科', major: '护理学', job: '业务岗', company: '某金融公司', city: '杭州市', salary: 25, salaryText: '税后 25 万元/年', desc: '上不封顶，销售岗 25 万就是地板砖', message: '人生的容错率大到可怕', tag: '社招', cat: '医', industry: '金融保险 · 业务' },
  { id: 24, degree: '本科', major: '工业工程', job: '普通工作', company: '某企业', city: '邯郸', salary: 7.2, salaryText: '月薪 6000（含车话补）', desc: '', message: '', tag: '2025届', cat: '工', industry: '制造业 · 工业工程' },
  { id: 25, degree: '本科', major: '测控技术与仪器', job: '工程师', company: '某企业', city: '保定', salary: 6.4, salaryText: '实习期税前 5333，到手 4500，后面有绩效', desc: '', message: '', tag: '2026届', cat: '工', industry: '仪器仪表 · 测控' },
  { id: 26, degree: '本科', major: '会计学', job: '成本会计', company: '某企业', city: '厦门', salary: 8.76, salaryText: '税前 7300，税后 6900', desc: '', message: '', tag: '2023届', cat: '商', industry: '财会 · 成本会计' },
  { id: 27, degree: '本科', major: '建筑学', job: '工程管理', company: '城投工程部', city: '南京', salary: 22, salaryText: '税前年薪 22 万', desc: '', message: '', tag: '2017届', cat: '工', industry: '建筑 · 工程管理' },
  { id: 28, degree: '本科', major: '自动化', job: '技术岗', company: '移动公司', city: '郑州', salary: 12, salaryText: '税后月薪 1w', desc: '', message: '', tag: '2022届', cat: '工', industry: '通信运营 · 自动化' },
  { id: 29, degree: '硕士', major: '计算机', job: '开发', company: '某中厂', city: '深圳', salary: 30, salaryText: '税后 30（原文未标单位）', desc: '', message: '', tag: '2022届', cat: '工', industry: '互联网 · 软件开发' },
  { id: 30, degree: '本科', major: '药学', job: '研发 QC', company: '某企业', city: '珠海', salary: 7.8, salaryText: '税前 6500', desc: '研究生出来一样的工作内容，工资会更好，一起进来的研究生税前一万左右', message: '读研究生确实很辛苦', tag: '2022届', cat: '医', industry: '医药 · 质量控制' },
  { id: 31, degree: '硕士', major: '材料与化工', job: '化工研发', company: '某企业', city: '宜昌', salary: 22, salaryText: '年税前 22 万', desc: '', message: '', tag: '2025届', cat: '工', industry: '化工新材料 · 研发' },
  { id: 32, degree: '本科', major: '通信工程', job: '宽带安装', company: '某公司', city: '郑州', salary: 6, salaryText: '5k', desc: '', message: '', tag: '2022届', cat: '工', industry: '通信 · 网络运维' },
  { id: 33, degree: '本科', major: '教育学', job: '新媒体运营', company: '某公司', city: '郑州', salary: 5.4, salaryText: '月薪 4500', desc: '', message: '', tag: '2025届', cat: '文', industry: '教育 · 新媒体运营' },
  { id: 34, degree: '本科', major: '英语', job: '老师', company: '某私企', city: '武汉市', salary: 12, salaryText: '1w+', desc: '', message: '教培你就干吧，健健康康入职，浑身是病离职', tag: '2023届', cat: '文', industry: '教育培训 · 教师' },
  { id: 35, degree: '硕士', major: '软件工程', job: 'Java 后端', company: '某私企', city: '上海市', salary: 55, salaryText: '税前 55（原文未标单位）', desc: '', message: '多实习吧，我们这专业你不实习是找不到好工作的（大概率）', tag: '2023届', cat: '工', industry: '互联网 · 后端开发' },
  { id: 36, degree: '硕士', major: '计算机科学与技术', job: '开发', company: '某头部大厂', city: '深圳市', salary: 60, salaryText: '年 60（原文未标单位）', desc: '', message: '有加班费的加班那能叫加班吗', tag: '2022届', cat: '工', industry: '互联网大厂 · 开发' },
  { id: 37, degree: '本科', major: '汉语言文学', job: '汉服主播', company: '抖音', city: '郑州市', salary: 24, salaryText: '保底 5000 + 礼物抽成，差不多 2w 吧', desc: '', message: '不跳舞不唱歌也能当主播', tag: '社招', cat: '文', industry: '直播电商 · 内容创作' },
  { id: 38, degree: '本科', major: '国际经济与贸易', job: '业务经理', company: '某外贸私企', city: '深圳市', salary: 27.6, salaryText: '税前 2.3w', desc: '', message: '中美贸易战那段时间都准备卖房解套回家种地了', tag: '社招', cat: '商', industry: '外贸 · 国际业务' },
  { id: 39, degree: '本科', major: '法学', job: '公务员', company: '某单位', city: '驻马店市', salary: 5.4, salaryText: '4500', desc: '', message: '稳定是稳定，但稳定的一眼到头。', tag: '2021届', cat: '法', industry: '公共部门 · 公务员' },
  { id: 40, degree: '本科', major: '体育教育', job: '销售', company: '本省养猪首富企业', city: '郑州市', salary: 12, salaryText: '底薪 1W，奖金高了能拿 3w', desc: '忽高忽低', message: '大学是人生的暑假，好好珍惜', tag: '2024届', cat: '文', industry: '快消 · 销售' },
  { id: 41, degree: '硕士', major: '临床医学', job: '保险销售', company: 'CHUBB', city: '香港', salary: 72, salaryText: '月薪差不多稳定在 6w', desc: '', message: '去羞耻感，卖保险没什么丢脸的', tag: '社招', cat: '医', industry: '保险金融 · 高端销售' },
  { id: 42, degree: '博士', major: '眼视光学', job: '研发岗', company: '某外企', city: '上海市', salary: 80, salaryText: '年薪 80（原文未标单位）', desc: '', message: '', tag: '社招', cat: '医', industry: '医疗器械 · 研发' },
  { id: 43, degree: '本科', major: '音乐表演', job: '配音', company: '某私企', city: '广州市', salary: 24, salaryText: '20k', desc: '', message: '别学艺术了', tag: '2021届', cat: '文', industry: '文化传媒 · 配音' },
  { id: 44, degree: '本科', major: '汉语言文学', job: '办公室', company: '国企', city: '北京市', salary: 40, salaryText: '税前 40（原文未标单位）', desc: '', message: '写到头秃', tag: '2015届', cat: '文', industry: '国企 · 综合管理' },
  { id: 45, degree: '本科', major: '生物医学工程', job: '技术审核', company: '光伏企业', city: '深圳市', salary: 12, salaryText: '基础底薪 1W，每月有工作绩效和加班费', desc: '', message: '没有必要死磕自己专业，还能受得了就先干着', tag: '2024届', cat: '工', industry: '新能源光伏 · 技术审核' },
];

export const CATEGORIES: CategoryConfig[] = [
  { key: '文', icon: '📚', label: '文学', full: '文学门类' },
  { key: '理', icon: '🔬', label: '理学', full: '理学门类' },
  { key: '工', icon: '⚙️', label: '工学', full: '工学门类' },
  { key: '农', icon: '🌾', label: '农学', full: '农学门类' },
  { key: '医', icon: '🩺', label: '医学', full: '医学门类' },
  { key: '法', icon: '⚖️', label: '法学', full: '法学门类' },
  { key: '商', icon: '💼', label: '商学', full: '经济学 / 商学' },
  { key: '政', icon: '🏛️', label: '政学', full: '政治学 / 公共管理' },
];

/** 揭晓时的行业与院校专业数据库展示（示例性质，可替换为你们真实的院校库数据） */
export const CATEGORY_DB: Record<CategoryKey, DatabaseInfo> = {
  文: { majors: ['汉语言文学', '新闻学', '英语', '广告学', '网络与新媒体'], schools: '北京大学、复旦大学、南京大学、郑州大学等' },
  理: { majors: ['地理信息科学', '数学与应用数学', '物理学', '统计学', '计算机科学与技术'], schools: '北京大学、中国科学技术大学、复旦大学、郑州大学等' },
  工: { majors: ['计算机科学与技术', '软件工程', '机械工程', '电子信息工程', '自动化'], schools: '清华大学、浙江大学、哈尔滨工业大学、郑州大学等' },
  农: { majors: ['农学', '园艺', '植物保护', '农业工程', '林学'], schools: '中国农业大学、南京农业大学、华中农业大学、河南农业大学等' },
  医: { majors: ['临床医学', '药学', '护理学', '口腔医学', '医学影像学'], schools: '北京协和医学院、复旦大学上海医学院、中山大学、郑州大学等' },
  法: { majors: ['法学', '知识产权', '政治学与行政学', '社会学'], schools: '中国政法大学、中国人民大学、武汉大学、郑州大学等' },
  商: { majors: ['金融学', '会计学', '经济学', '国际经济与贸易', '工商管理'], schools: '中国人民大学、上海财经大学、中央财经大学、郑州大学等' },
  政: { majors: ['政治学与行政学', '行政管理', '社会工作', '公共事业管理'], schools: '北京大学、中国人民大学、复旦大学、郑州大学等' },
};

export const SLOT_PRESETS: SlotPreset[] = [
  { name: '新手友好', values: [5, 10, 20, 40] },
  { name: '标准四档', values: [8, 15, 25, 45] },
  { name: '高薪挑战', values: [15, 30, 50, 80] },
  { name: '紧凑区间', values: [10, 13, 16, 20] },
];

/** 各门类样本数量，供 UI 展示与禁用空门类 */
export const CATEGORY_COUNTS: Record<CategoryKey, number> = CATEGORIES.reduce(
  (acc, c) => {
    acc[c.key] = SALARY_DATA.filter((d) => d.cat === c.key).length;
    return acc;
  },
  {} as Record<CategoryKey, number>,
);
