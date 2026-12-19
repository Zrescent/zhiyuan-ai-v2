# 一分一段 · 位次可视化组件

知愿AI「志愿决策」模块小插件。学生输入高考分数即可看到全省位次，并可**用手指/鼠标拖动曲线上的光标**自由探索分数与位次的关系。

## 安装位置

把整个 `rank-visualizer/` 文件夹放到：

```
src/features/admission/rankVisualizer/
```

（属于 B 同学的「招生分析」模块；如需放到其它目录，改 import 路径即可。）

依赖：仅 `react`，样式内联注入，**不需要**改 `tailwind.config`，不需要额外 CSS。无第三方图表库——曲线用原生 SVG 绘制，触摸拖动用 Pointer Events。

## 用法

```tsx
import { RankVisualizer } from './rankVisualizer';

// 独立页面
<RankVisualizer />

// 嵌入招生分析页（紧凑模式）
<section className="my-6">
  <RankVisualizer compact initialScore={580} initialCategory="物理类" />
</section>
```

### Props

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `compact` | `boolean` | `false` | 紧凑模式，作为卡片嵌入页面 |
| `initialScore` | `number` | `550` | 初始分数 |
| `initialCategory` | `'物理类' \| '历史类'` | `'物理类'` | 初始科类 |

## 数据说明

- 数据源：河南省教育考试院《2026年河南省普通高招分数段统计表》（物理类 / 历史类），由扫描件 OCR 提取。
- 覆盖 **300–750 分**，每 1 分一个位次点；个别 OCR 识别缺口按分数-位次单调性线性插值补齐。
- `queryRank(category, score)` 支持任意分数插值查询；`getRankData(category)` 返回完整点位数组。
- 省份、年份目前各只有「河南省 / 2026」，选择栏已预留，后续在 `data.ts` 的 `PROVINCES` / `YEARS` 里扩展即可。

**重要**：一分一段的位次为投稿/统计口径，OCR 提取可能存在个体误差，正式填报请以官方公布数据为准。界面已注明"仅供参照"。

## 曲线交互

- 分布曲线 = 每个分数的「同分人数」（相邻累计位次之差），形态近似正态。
- 光标支持 **Pointer Events**：手机触摸拖动、鼠标拖动均可，`touch-action: none` 防止页面滚动干扰。
- 拖动时分数、位次、超越百分比、同分人数实时联动，数字带滚动动画。
