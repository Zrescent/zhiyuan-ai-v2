# 猜薪资大挑战 · React 组件

知愿AI「职业探索」模块的小插件。基于郑州大学薪资大调查 45 条真实投稿，
玩法：选学科门类 → 自定义四个薪资档位 → 猜匿名案例真实年薪 → 揭晓真实薪资 + 投稿人寄语 + 行业与院校专业数据库。

## 安装位置

把整个 `salaryGame/` 文件夹放到：

```
src/features/career/salaryGame/
```

依赖：组件仅用 `react` 和 `zustand`（工程已装）。样式全部内联注入，**不需要**改 `tailwind.config`、不需要额外 CSS 文件。

## 用法

### 方式一：作为独立路由页面

```tsx
// src/features/career/SalaryGamePage.tsx
import { SalaryGuessGame } from './salaryGame';

export default function SalaryGamePage() {
  return (
    <div className="min-h-screen bg-slate-950">
      <SalaryGuessGame onFinish={(r) => console.log('本局成绩', r)} />
    </div>
  );
}
```

在你们的路由表里注册（示例，按实际路由结构调整）：

```tsx
<Route path="/career/salary-game" element={<SalaryGamePage />} />
```

### 方式二：作为卡片嵌入现有页面（compact 模式）

```tsx
import { SalaryGuessGame } from './salaryGame';

// 在职业探索页里作为一块内容
<section className="my-6">
  <SalaryGuessGame compact questionCount={5} onFinish={(r) => saveMyScore(r)} />
</section>
```

`compact` 模式去掉外层大留白，宽度自适应父容器。

## Props

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `compact` | `boolean` | `false` | 紧凑模式，作为卡片嵌入页面 |
| `questionCount` | `number` | `10` | 每局题数（不超过所选门类样本数） |
| `onFinish` | `(result: GameResult) => void` | — | 一局结束回调，回传成绩 |

## 数据说明

- `SALARY_DATA`：45 条真实投稿。`salary` 是统一折算的「万元/年」，仅用于游戏判定；`salaryText` 保留原文（单位不一、部分未标单位）。
- 门类分布：工 22 / 文 9 / 商 6 / 医 5 / 法 2 / 理 1；**农、政暂无样本**，界面已自动禁用并提示。
- `CATEGORY_DB` 是揭晓时的行业与院校专业展示数据，示例性质，可替换成你们真实的院校专业库。
- 若要把成绩接入全局状态，已导出 `useSalaryGameStore`（Zustand），可读取 `score / combo / maxCombo / lastFinish` 等。

## 移植提醒

- 组件用 `shuffle` 每次渲染重新打乱选项，React StrictMode 下开发态会重复渲染，但答案判定基于数值不受影响。
- 若团队规范要求减少内联样式，`STYLE` 常量可抽到独立 `.css` 文件并 `import './salaryGame.css'`。
