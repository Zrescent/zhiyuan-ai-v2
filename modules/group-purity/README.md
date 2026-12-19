# 专业组纯净度分析插件

高考志愿填报辅助模块：把专业组内每个专业按用户偏好归入「想去 / 可接受 / 不能接受」，计算纯净度指标、识别排斥专业与调剂风险，输出可被 App 直接渲染的结果。

> **数据来源**：《招生之友》2026 河南专业目录扫描件，经 macOS Vision OCR 提取，只取「普通本科批·普通类」，物理类与历史类分别处理。数据仅供参照，正式填报以河南省教育考试院官方公布为准。

## 目录结构

```
group-purity/
├── types.ts              # 类型定义
├── analyze.ts            # 纯分析逻辑（分类 / 指标 / 判定）
├── data.ts               # OCR 提取的专业组数据（自动生成）
├── GroupPurityPanel.tsx  # React 主组件
├── index.ts              # 统一导出
└── README.md
```

## 在 App 中接入

推荐放到 `src/features/admission/groupPurity/`：

```tsx
import { GroupPurityPanel, GROUP_DATA_BY_SUBJECT } from './features/admission/groupPurity';

// 方式一：整页使用（自动按物理/历史 tab 切换数据集）
<GroupPurityPanel
  data={GROUP_DATA_BY_SUBJECT}
  subjectType="physics"
/>

// 方式二：嵌入卡片
<GroupPurityPanel data={GROUP_DATA_BY_SUBJECT} compact />

// 方式三：只传单一科类数组
<GroupPurityPanel data={RAW_GROUPS_PHYSICS} subjectType="physics" />
```

### Props

| 参数 | 类型 | 说明 |
|---|---|---|
| `data` | `RawGroup[] \| { physics: RawGroup[]; history: RawGroup[] }` | 原始专业组数据。传对象可让物理/历史 tab 切换真实数据集；传数组视为物理类 |
| `subjectType` | `'physics' \| 'history'` | 初始科类，默认 `'physics'` |
| `compact` | `boolean` | 紧凑模式，适合嵌入卡片 |
| `initialPreferences` | `Preferences` | 初始偏好，默认内置示例 |

## 分析逻辑（analyze.ts）

- **归类优先级**：`reject` > `want` > `acceptable`；未命中任何偏好默认判为 `reject`（可通过 `unmatchedAsAcceptable` 反转）。
- **匹配规则**：两位数字按专业代码精确匹配；否则专业名标准化（去空格/括号/方向后缀）后包含匹配，短词长度 ≥ 3 才判定以避免跨层次误判。每个专业都记录 `match_reason`，可追溯。
- **指标**：`acceptable_ratio`=(想去+可接受)/总数，`reject_plan_ratio`=排斥专业计划数/总计划数，所有比例保留两位小数，分母为 0 时为 `null`。
- **纯净度等级**：A ≥ 0.90 / B 0.75–0.89 / C 0.50–0.74 / D < 0.50。
- **判定**：`safe`（无排斥且 ≥0.90）/ `caution` / `risky` / `avoid`（<0.50 或排斥计划占比 >0.10）。
- **物理/历史隔离**：输出带 `subject_type`，独立统计，不跨类合并。
- **偏好缺失**：三类偏好全空时 `preference_missing=true`，仅展示原始列表。

## 单独调用分析逻辑

```ts
import { analyzeGroups } from './group-purity';
import type { Preferences } from './group-purity';

const prefs: Preferences = {
  want: ['计算机', '软件工程', '临床医学'],
  acceptable: ['数学', '自动化'],
  reject: ['土木', '化工'],
};
const result = analyzeGroups(GROUP_DATA_BY_SUBJECT.physics, prefs, 'physics');
// result.summary / result.groups 可直接渲染或序列化给后端
```

## 数据再生成

OCR 产物在临时目录，解析脚本为 `/tmp/parse_full.py`，转换脚本为 `/tmp/json_to_data.py`。重新生成时：

```bash
python3 /tmp/parse_full.py <ocr批次目录>          # 输出 /tmp/groups_sample.json（物理）
python3 /tmp/parse_full.py <历史OCR批次目录>      # 覆盖输出到历史 json
python3 /tmp/json_to_data.py <物理json> <历史json> group-purity/data.ts
```

## 已知限制

- OCR 扫描件存在换行、误识别，个别专业可能被漏抽或误判；界面已保留「仅供参照」提示。
- 数据只覆盖普通本科批普通类，不含专项计划、艺术类、专科批。
