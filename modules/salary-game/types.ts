/** 学科门类（对应文理工农医法商政） */
export type CategoryKey = '文' | '理' | '工' | '农' | '医' | '法' | '商' | '政';

/** 一条薪资投稿 */
export interface SalaryRecord {
  id: number;
  degree: '本科' | '硕士' | '博士';
  major: string;
  job: string;
  company: string;
  city: string;
  /** 统一折算后的年薪数值（万元/年），仅用于游戏判定 */
  salary: number;
  /** 投稿原文薪资表述（保留单位与不确定性） */
  salaryText: string;
  /** 投稿人对薪资的补充说明 */
  desc: string;
  /** 投稿人想对学弟学妹说的话 */
  message: string;
  /** 应届 / 社招 / 实习等标签 */
  tag: string;
  cat: CategoryKey;
  /** 所在行业方向 */
  industry: string;
}

export interface CategoryConfig {
  key: CategoryKey;
  icon: string;
  label: string;
  full: string;
}

/** 揭晓时的「行业 + 院校专业数据库」展示信息 */
export interface DatabaseInfo {
  majors: string[];
  schools: string;
}

export interface SlotPreset {
  name: string;
  values: [number, number, number, number];
}

/** 一局游戏结果，可通过 onFinish 回传给宿主页面 */
export interface GameResult {
  score: number;
  accuracy: number;
  maxCombo: number;
  hits: number;
  answered: number;
  category: CategoryKey;
}

/** 答题揭晓态 */
export interface RevealState {
  record: SalaryRecord;
  picked: number;
  hit: boolean;
  near: boolean;
  correctIndex: number;
}
