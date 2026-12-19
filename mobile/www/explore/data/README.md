# 本地数据库目录说明

> 当前全部数据均为**虚构测试数据**，院校名称、代码、招生计划、分数与位次都不对应真实院校，不得用于真实志愿填报决策。

## 目录与格式

```
www/
├── index.html            # 保留原有页面骨架，新增一行 engine.js 脚本引用
├── css/style.css         # 在原有样式末尾增量追加匹配页样式
├── js/
│   ├── app.js            # 在原有单页应用上增量修改（页面/存储/事件）
│   └── engine.js         # 新增：可解释规则引擎（加载/校验/筛选/分类/理由）
└── data/                 # 新增：本地 JSON 数据库
    ├── meta.json             # 数据集版本与免责声明
    ├── schools.json          # 院校库
    ├── majors.json           # 专业库
    ├── plans.json            # 年度招生计划
    ├── admissions.json       # 历年录取数据
    ├── rules.json            # 匹配规则参数（阈值/权重/理由模板）
    ├── profile.schema.json   # 考生档案字段结构（JSON Schema）
    ├── plan.schema.json      # 志愿方案字段结构（JSON Schema）
    └── README.md             # 本文件
```

## 数据规模

| 文件 | 条数 | 说明 |
|------|------|------|
| schools.json | 8 | 虚构院校，id 为 S0001… |
| majors.json | 12 | 专业目录，id 为 M001… |
| plans.json | 18 | 2026 年招生计划，id 为 P0001… |
| admissions.json | 54 | 2023–2025 三年录取，id 为 A0001… |

## 字段关系

```
plans.schoolId  -> schools.id
plans.majorId   -> majors.id
admissions 通过 (schoolId, majorId, province, category) 与 plan 关联
```

## 考生档案字段（localStorage: gkzy.profile.v1）

原有字段：`name / score / rank / subjects / regions / note / updatedAt`

本次新增（旧档案缺失时按默认值处理，向后兼容）：

| 字段 | 类型 | 说明 |
|------|------|------|
| province | string | 高考省份 |
| year | number | 高考年份 |
| category | string | 物理类/历史类/理科/文科/综合 |
| intendedMajors | string[] | 意向专业关键词（软性，命中加分） |
| exclude.regions | string[] | 排除地区（硬性） |
| exclude.majors | string[] | 排除专业（硬性） |
| exclude.keywords | string[] | 排除关键词，院校名或专业名命中即过滤（硬性） |

完整结构见 `profile.schema.json`。

## 冲稳保规则（可解释）

核心量：`ratio = 考生位次 / 参考位次`，参考位次取近 3 年（可由 `rules.referenceYears` 配置）同省同科类录取最低位次的**中位数**。位次越小越靠前，因此：

- `ratio > 1.15` → **冲**：考生位次相对靠后
- `0.85 < ratio <= 1.15` → **稳**：位次接近
- `ratio <= 0.85` → **保**：考生位次优于参考位次

阈值与排序权重都在 `rules.json` 的 `bandRules` / `ranking` 中，可直接改，不用动代码。每条匹配结果带 `reasons` 数组，逐条记录命中的规则（省份/科类/年份/选科/档位/意向/排除/参考依据），可追溯到具体数据记录。

**说明**：以上均为演示用虚构规则，不代表真实录取可能性，不构成任何录取承诺。

## 替换为真实数据

1. 保持文件结构与字段名不变，直接覆盖对应 JSON 文件即可，无需改功能代码。
2. `admissions.minRank` 必须是数字；位次口径要与考生 `rank` 一致（同省同科类同年份）。
3. 若要调整冲稳保口径，只改 `rules.json` 的 `bandRules` 阈值。
4. 真实数据请标注来源与年份；本 Demo 的免责声明文案在 `rules.json` 的 `disclaimer` 与 `meta.json`，替换数据时请同步更新。
5. 数据打包进 APK：修改 `www/` 后执行 `npm run sync`，再在 Android Studio 中构建，或命令行 gradle 构建。

## v0.3 新增数据文件

| 文件 | 内容 | 可信度标签 |
|------|------|-----------|
| `careers.json` | 12 个职业画像（薪资分位/时薪/节奏/稳定性） | 群体调查 + 模拟数据 |
| `salaryGame.json` | 猜薪资 6 题 | 模拟数据 |
| `intention.json` | 滑块/二选一/矛盾检测规则 | 演示配置 |
| `majorGroups.json` | 8 个专业组及 3 年历史 | 模拟数据 |
| `reviews.json` | 8 所院校在校生评价 | 群体调查 + 个人经历 |
| `salarySurvey.json` | 12 个职业薪资分布 | 群体调查 |
| `cultivation.json` | 12 个专业培养方案 | 模拟数据 |
| `checkup.json` | 10 条志愿体检规则 | 演示规则 |
| `community.json` | 社区帖 | 个人经历 |
| `rules_ext.json` | 排序模式/纯净度公式/摘要模板/雷达阈值 | 演示规则 |

所有新文件均为虚构测试数据；字段关系与可解释公式见项目根目录 `README.md`。
