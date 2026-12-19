/** 专业组纯净度分析插件 · 统一导出 */

export { default as GroupPurityPanel } from './GroupPurityPanel';
export { analyzeGroups, normalizeMajorName } from './analyze';
export {
  RAW_GROUPS_PHYSICS,
  RAW_GROUPS_HISTORY,
  GROUP_DATA_BY_SUBJECT,
} from './data';
export type {
  SubjectType,
  Major,
  RejectMajor,
  AnalyzedGroup,
  RawGroup,
  Preferences,
  AnalysisResult,
} from './types';
