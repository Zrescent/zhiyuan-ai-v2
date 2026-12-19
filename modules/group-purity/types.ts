/** 科类：物理类 / 历史类 */
export type SubjectType = 'physics' | 'history';

/** 一个招生专业 */
export interface Major {
  major_code: string;
  major_name: string;
  plan_count: number;
  category: 'want' | 'acceptable' | 'reject';
  match_reason: 'code' | 'name' | 'synonym' | 'unmatched' | 'reject_list';
}

/** 被排斥的专业 */
export interface RejectMajor {
  major_code: string;
  major_name: string;
  plan_count: number;
  reason: string;
}

/** 分析后的专业组 */
export interface AnalyzedGroup {
  college_code: string;
  college_name: string;
  group_code: string;
  subject_requirement: string;
  total_count: number;
  total_plan: number;
  want_count: number;
  acceptable_count: number;
  reject_count: number;
  acceptable_ratio: number;
  pure_want_ratio: number;
  reject_ratio: number;
  reject_plan_ratio: number;
  purity_level: 'A' | 'B' | 'C' | 'D';
  has_reject: boolean;
  recommendation: 'safe' | 'caution' | 'risky' | 'avoid';
  majors: Major[];
  reject_majors: RejectMajor[];
  risk_note: string;
}

/** 原始专业组（来自招生之友 OCR 数据） */
export interface RawGroup {
  college_code: string;
  college_name: string;
  group_code: string;
  subject_requirement: string;
  total_plan: number;
  majors: { major_code: string; major_name: string; plan_count: number }[];
  source?: string;
}

/** 用户偏好配置 */
export interface Preferences {
  want: string[];
  acceptable: string[];
  reject: string[];
  /** 未匹配任何偏好的专业是否视为可接受，默认 false */
  unmatchedAsAcceptable?: boolean;
}

/** 分析结果 */
export interface AnalysisResult {
  subject_type: SubjectType;
  preference_missing: boolean;
  summary: {
    total_groups: number;
    safe_groups: number;
    caution_groups: number;
    risky_groups: number;
    avoid_groups: number;
  };
  groups: AnalyzedGroup[];
}
