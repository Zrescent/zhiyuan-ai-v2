# 对比模块数据结构说明（compare/data）

本目录是「院校与专业对比」独立模块的数据层，全部为**虚构演示数据**，不依赖联网，随 WebView 资源一起打包进 APK。需要替换真实数据时，保持字段名不变即可，UI 与规则逻辑无需改动。

## 文件清单

| 文件 | 作用 |
|---|---|
| `dimensions.json` | 16 个对比维度的定义：`key` / `label` / `weightKey`（对应意愿权重键）/ `defaultFocus`（默认重点）/ `higherBetter`（越大越好，用于机会成本判断） |
| `compareCatalog.json` | 对比项目目录（院校 + 专业）。`items[].values` 用维度 `key` 取值；`items[].credibility` 记录逐维度可信度标签 |
| `intentionDefault.json` | 无意愿档案时的兜底权重与默认重点维度，阈值与主应用一致（60） |
| `opportunityRules.json` | 机会成本分析的本地规则模板：优势 / 风险 / 需核实问题三段式 |

## 16 个维度 key（顺序即表格行顺序）

1. `schoolLevel` 院校层次
2. `city` 所在城市
3. `lastRank` 去年最低位次
4. `thisYearPlan` 今年招生计划
5. `planChange` 招生变化
6. `groupMatch` 专业组匹配度
7. `tuition` 学费
8. `furtherStudy` 升学情况
9. `employment` 就业情况
10. `salaryMedian` 薪资中位数
11. `mathRatio` 数学课程占比
12. `codingRatio` 编程课程占比
13. `dorm` 宿舍条件
14. `commute` 校区通勤
15. `reviewSummary` 在校生评价摘要
16. `rechoose` 重新选择意愿

## 对比项目结构

```json
{
  "id": "S0001",
  "type": "school",              // school | major
  "name": "云海大学",
  "subtitle": "江苏省 · 南京市 · 公办综合类本科",
  "values": { "schoolLevel": "本科 · 综合类", "city": "江苏省 南京市", "...": "..." },
  "credibility": { "lastRank": "模拟数据", "salaryMedian": "群体调查" }
}
```

- `values` 的值统一用字符串展示，便于直接替换为真实文案；数值型维度（位次、学费、百分比）在字符串中保留数字，规则引擎会做解析。
- `credibility` 取值为四档：`官方统计` / `群体调查` / `个人经历` / `模拟数据`。缺省时按 `模拟数据` 处理。
- 院校与专业共用同一套维度；专业项不涉及宿舍/通勤等字段时，填「依报考院校而定」，不填假数值。

## 替换真实数据的步骤

1. 用真实数据覆盖 `compareCatalog.json` 的 `items`，保持 `id` / `type` / `values` 结构。
2. 逐维度补充 `credibility`，把可信来源标为 `官方统计` 或 `群体调查`。
3. 如维度口径变化，只改 `dimensions.json` 的 `label` / `weightKey`，UI 会自动跟随。
4. 机会成本规则可在 `opportunityRules.json` 增删，字段含义见文件内 `note`。
5. 修改后无需重新编译原生代码，替换 APK 中 `assets/public/compare/data/` 对应文件即可（见上级 README 打包步骤）。

## 免责声明

所有位次、计划、薪资、匹配度均为演示数据，**不得写成官方结论，不得承诺录取**。规则生成的机会成本分析仅用于引导学生核实信息。
