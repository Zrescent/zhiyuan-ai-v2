import type {
  AnalysisResult,
  AnalyzedGroup,
  Major,
  Preferences,
  RawGroup,
  RejectMajor,
  SubjectType,
} from './types';

/** 专业名称标准化：去除空格、括号说明、方向后缀，用于匹配 */
export function normalizeMajorName(name: string): string {
  let s = name.replace(/\s+/g, '').replace(/[（）()]/g, '');
  // 去掉常见括号说明内容（已去括号，这里去掉"学制五年""中外合作办学"等描述）
  s = s.replace(/学制五年|学制四年|学制三年/g, '');
  s = s.replace(/包含专业[：:].*$/g, '');
  s = s.replace(/卓越工程师班|拔尖人才计划|实验班|试验班/g, '');
  return s.trim();
}

/** 判断专业是否命中某个偏好词（代码精确 / 名称标准化包含匹配） */
function matchPreference(
  major: { major_code: string; major_name: string },
  pref: string,
): { hit: boolean; reason: 'code' | 'name' | 'synonym' } | null {
  const p = pref.trim();
  if (!p) return null;
  if (/^\d{2}$/.test(p)) {
    if (major.major_code === p) return { hit: true, reason: 'code' };
    return null;
  }
  const pNorm = normalizeMajorName(p);
  const mNorm = normalizeMajorName(major.major_name);
  if (mNorm === pNorm) return { hit: true, reason: 'name' };
  // 包含匹配：避免跨层次误判（如"计算机科学与技术" vs "计算机应用技术"）
  if (mNorm.includes(pNorm) || pNorm.includes(mNorm)) {
    const short = mNorm.length < pNorm.length ? mNorm : pNorm;
    if (short.length >= 3) return { hit: true, reason: 'synonym' };
  }
  return null;
}

function classifyMajor(
  major: { major_code: string; major_name: string; plan_count: number },
  prefs: Preferences,
): { category: Major['category']; match_reason: Major['match_reason']; reason?: string } {
  // 1. 先判 reject（最高优先级）
  for (const r of prefs.reject) {
    const m = matchPreference(major, r);
    if (m) return { category: 'reject', match_reason: 'reject_list', reason: `命中不能接受列表：${r}` };
  }
  // 2. 再判 want
  for (const w of prefs.want) {
    const m = matchPreference(major, w);
    if (m) return { category: 'want', match_reason: m.reason };
  }
  // 3. 再判 acceptable
  for (const a of prefs.acceptable) {
    const m = matchPreference(major, a);
    if (m) return { category: 'acceptable', match_reason: m.reason };
  }
  // 4. 未匹配
  if (prefs.unmatchedAsAcceptable) {
    return { category: 'acceptable', match_reason: 'unmatched' };
  }
  return { category: 'reject', match_reason: 'unmatched', reason: '未匹配任何偏好' };
}

const ratio = (part: number, total: number): number | null =>
  total === 0 ? null : Math.round((part / total) * 100) / 100;

function purityLevel(acceptableRatio: number | null): 'A' | 'B' | 'C' | 'D' {
  if (acceptableRatio === null) return 'D';
  if (acceptableRatio >= 0.9) return 'A';
  if (acceptableRatio >= 0.75) return 'B';
  if (acceptableRatio >= 0.5) return 'C';
  return 'D';
}

function analyzeGroup(g: RawGroup, prefs: Preferences): AnalyzedGroup {
  const majors: Major[] = [];
  const rejectMajors: RejectMajor[] = [];
  let want = 0, acceptable = 0, reject = 0;

  for (const m of g.majors) {
    const c = classifyMajor(m, prefs);
    majors.push({
      major_code: m.major_code,
      major_name: m.major_name,
      plan_count: m.plan_count,
      category: c.category,
      match_reason: c.match_reason,
    });
    if (c.category === 'want') want++;
    else if (c.category === 'acceptable') acceptable++;
    else reject++;

    if (c.category === 'reject') {
      rejectMajors.push({
        major_code: m.major_code,
        major_name: m.major_name,
        plan_count: m.plan_count,
        reason: c.reason || '未匹配任何偏好',
      });
    }
  }

  const totalCount = g.majors.length;
  const totalPlan = g.majors.reduce((sum, m) => sum + (m.plan_count || 0), 0);
  const rejectPlan = rejectMajors.reduce((sum, m) => sum + (m.plan_count || 0), 0);

  const aRatio = ratio(want + acceptable, totalCount);
  const pRatio = ratio(want, totalCount);
  const rRatio = ratio(reject, totalCount);
  const rpRatio = ratio(rejectPlan, totalPlan);
  const hasReject = reject > 0;

  let recommendation: AnalyzedGroup['recommendation'];
  if (aRatio !== null && aRatio < 0.5) recommendation = 'avoid';
  else if (rpRatio !== null && rpRatio > 0.1) recommendation = 'risky';
  else if (aRatio !== null && aRatio < 0.75) recommendation = 'risky';
  else if (!hasReject && aRatio !== null && aRatio >= 0.9) recommendation = 'safe';
  else recommendation = 'caution';

  let riskNote = '';
  if (hasReject) {
    riskNote = `该组含 ${reject} 个排斥专业，占计划 ${rpRatio === null ? '—' : (rpRatio * 100).toFixed(0) + '%'}，服从调剂可能被分流至排斥专业。`;
  }
  if (totalCount === 0) riskNote += ' 数据缺失：组内专业列表为空。';
  if (totalPlan === 0) riskNote += ' 数据缺失：计划数缺失。';

  return {
    college_code: g.college_code,
    college_name: g.college_name,
    group_code: g.group_code,
    subject_requirement: g.subject_requirement,
    total_count: totalCount,
    total_plan: totalPlan,
    want_count: want,
    acceptable_count: acceptable,
    reject_count: reject,
    acceptable_ratio: aRatio as number,
    pure_want_ratio: pRatio as number,
    reject_ratio: rRatio as number,
    reject_plan_ratio: rpRatio as number,
    purity_level: purityLevel(aRatio),
    has_reject: hasReject,
    recommendation,
    majors,
    reject_majors: rejectMajors,
    risk_note: riskNote.trim(),
  };
}

/** 主分析入口：按需求文档规则输出结构化结果 */
export function analyzeGroups(
  rawGroups: RawGroup[],
  prefs: Preferences,
  subjectType: SubjectType,
): AnalysisResult {
  const preferenceMissing =
    !prefs.want?.length && !prefs.acceptable?.length && !prefs.reject?.length;

  const groups = rawGroups.map((g) => analyzeGroup(g, prefs));

  const summary = {
    total_groups: groups.length,
    safe_groups: groups.filter((g) => g.recommendation === 'safe').length,
    caution_groups: groups.filter((g) => g.recommendation === 'caution').length,
    risky_groups: groups.filter((g) => g.recommendation === 'risky').length,
    avoid_groups: groups.filter((g) => g.recommendation === 'avoid').length,
  };

  return { subject_type: subjectType, preference_missing: preferenceMissing, summary, groups };
}
