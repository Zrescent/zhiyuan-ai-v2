# 志愿填报助手 v0.3（增量迭代版）

> 面向高考生的 AI 志愿决策平台演示版。看见分数背后的机会、专业背后的生活、选择背后的代价。

## 新增：独立「院校与专业对比」模块（compare/）

本次在原有基础上再次增量开发了一个**完全独立**的对比模块，通过 WebView 加载、本地离线运行，不修改队友负责的 `app.js` / `engine.js` / `features.js` / `features2.js` / `data.js`（仅在 `index.html` 增加 2 行脚本引用）：

- 入口：`compare/index.html`（16 维度横向对比、4 项上限、悬浮对比栏、三种筛选、机会成本分析、培养方案对比入口）。
- 接入：院校/专业详情页的「加入对比」按钮由 `js/compare-mount.js` 在捕获阶段接管，写入独立存储；主应用任意页显示悬浮对比栏，点「开始对比」跳转独立页。
- 数据：`compare/data/*.json`，全部虚构并标注可信度；App↔Web 通信接口见 `compare/README.md`。
- 验证：独立模块 39/39、挂载拦截 11/11、主应用回归 18/18 全部通过。

> 旧的内置对比页 `#/compare`（最多 3 项）保留以兼容历史数据；新的路演演示请使用独立模块 `compare/index.html`（最多 4 项）。

## 0. 迭代原则（重要）

本版本是在你提供的 `志愿填报助手-demo-v0.2.apk` 基础上**增量开发**，没有推倒重写：

- 保留原 `assets/public/index.html` 的页面骨架、`css/style.css` 的全部原样式、`js/app.js` 的路由与事件机制。
- 保留原 `js/engine.js` 可解释规则引擎与全部原有 localStorage 键（`gkzy.profile.v1`、`gkzy.plans.v1`）。
- 保留原 `data/` 下 8 个数据文件与字段结构；新数据以**新增文件**方式加入。
- 新增模块通过 `window.GKZY_FEATURES` / `window.GKZY_DATA` / `window.GKZY_AI` 挂载，`app.js` 只增加约 20 行分发代码。
- 所有虚构数据均带 `credibility` 可信度标签与免责声明，不编造真实录取概率，不承诺录取。

---

## 1. 页面结构

### 1.1 六页签框架

| 页签 | 路由 | 说明 |
|---|---|---|
| 首页 | `#/home` | 四层信息差入口、P0/P1 功能卡、我的状态 |
| 院校 | `#/schools` | 探索院校列表 → 院校详情 |
| 专业 | `#/majors` | 探索专业列表 → 专业详情 |
| 职业 | `#/career` | 职业体验 Hub（猜薪资/反向搜索/薪资调查/情境模拟） |
| 社区 | `#/community` | 学长学姐评价、志愿复盘（低优先级，只读） |
| 我的 | `#/mine` | 考生档案、个人意愿档案、志愿方案、数据导入导出 |

### 1.2 功能页路由

| 优先级 | 页面 | 路由 | 核心内容 |
|---|---|---|---|
| P0 | 猜薪资 | `#/game` | 6 题猜薪资 → 看分布 → 职业认知报告 → 收集偏好 |
| P0 | 学生意愿分析 | `#/intention` | 硬性条件 + 6 个滑块权重 + 6 组二选一 + 矛盾检测 |
| P0 | 专业组纯净度 | `#/groups` | 按喜好×招生人数加权，四种排序模式，年度变化 |
| P0 | 多维对比 | `#/compare` | 最多 3 项，只看差异/只看在意指标 |
| P0 | 招生变化雷达 | `#/radar` | 专业组年度人数与位次变化预警 |
| P0 | 志愿体检 | `#/checkup` | 10 条规则扫描，按风险等级分组，逐条给依据 |
| P1 | 在校生评价 | `#/reviews` / `#/reviews/:id` | 宿舍/食堂/校区/压力/后悔率/重选意愿 + AI 口碑摘要 |
| P1 | 薪资调查 | `#/salary` | 分布直方图、中位数、平均值、折算时薪、可信度 |
| P1 | 培养方案翻译 | `#/cultivation` | 课程表 → 通俗解读 + 能力标签 + 对应职业 |
| P1 | AI 反方辩手 | `#/debate` | 从口碑/薪资方差/招生变化找反面证据 |
| P1 | 职业情境模拟 | `#/scene` | 3 个情境体验职业日常 |
| 配套 | 反向职业搜索 | `#/careers` / `#/career/:id` | 职业 → 专业 → 薪资分布 |
| 配套 | 全局 AI 助手 | `#/assistant` | 右下角悬浮 AI 按钮，本地规则问答 |
| 配套 | 浮动对比栏 | 全局 | 最多 3 项，跨页保留 |
| 保留 | 考生信息 | `#/profile` | 原页面，未改动 |
| 保留 | 院校方案 | `#/plans` | 原页面，未改动 |
| 保留 | 智能匹配 | `#/match` | 原页面，未改动 |
| 保留 | 关于与数据 | `#/about` | 原页面，版本号更新为 0.3.0 |

---

## 2. 数据结构

### 2.1 原有数据（保留）

| 文件 | 内容 | 关联 |
|---|---|---|
| `schools.json` | 8 所虚构院校 | `id` → `S0001…` |
| `majors.json` | 12 个专业 | `id` → `M001…`，含 `subjectReq` |
| `plans.json` | 18 条 2026 招生计划 | `schoolId` / `majorId` |
| `admissions.json` | 54 条 2023–2025 录取 | 按 `schoolId+majorId+province+category` 关联 |
| `rules.json` | 冲稳保阈值、理由模板、排序权重 | `ratio = 考生位次 / 参考位次` |
| `meta.json` | 数据集版本与免责声明 | — |
| `profile.schema.json` / `plan.schema.json` | 字段结构 | — |

### 2.2 新增数据（全部虚构，带可信度标签）

| 文件 | 内容 | 关键字段 |
|---|---|---|
| `careers.json` | 12 个职业画像 | `entry` / `after3y`（p25/median/p75/sample）、`hourly`、`workload`、`stability`、`tags`、`relatedMajors` |
| `salaryGame.json` | 6 道猜薪资题 | `question` / `options` / `answer` / `reveal` / `insight` |
| `intention.json` | 6 个滑块 + 6 组二选一 + 7 条矛盾规则 | `sliders` / `forcedChoices` / `contradictionRules` |
| `majorGroups.json` | 8 个专业组 + 3 年历史 | `majors[{majorId,quota}]`、`history[]`、`refRank` |
| `reviews.json` | 8 所院校在校生评价 | `dimensions`、`sample`、`reviews[]`、`summaryHints` |
| `salarySurvey.json` | 12 个职业薪资分布 | `buckets[]`、`mean`/`median`/`sample`/`credibility` |
| `cultivation.json` | 12 个专业培养方案 | `courses` / `skills` / `careers` / `plain` / `reality` |
| `checkup.json` | 10 条志愿体检规则 | `severity` / `when` / `message` / `suggest` |
| `community.json` | 6 条社区帖 | `type` / `credibility` |
| `rules_ext.json` | 排序模式、纯净度公式、摘要模板、雷达阈值 | `sortModes` / `purity` / `radar` / `summaryTemplates` |

### 2.3 localStorage 键（向后兼容）

| 键 | 内容 |
|---|---|
| `gkzy.profile.v1` | 考生档案；**新增** `weights`、`choices`、`preferences{ favCareers, gameAnswers }` |
| `gkzy.plans.v1` | 志愿方案（原结构不变） |
| `gkzy.compare.v1` | 新增：浮动对比栏选中项 `[{type,id}]` |

旧档案缺少新字段时按默认值处理，不会报错。

### 2.4 核心可解释公式

```
专业组纯净度 = Σ(专业喜好分 × 招生人数) ÷ Σ招生人数
专业喜好分   = 基础分40 + 意向关键词命中45 + 关联职业命中20（上限100）

综合排序分   = 院校分×w1 + 纯净度×w2 + 薪资分×w3 + 风险分×w4
四种模式权重：院校优先 55/20/10/15；专业优先 15/60/15/10；
              均衡 30/30/25/15；风险敏感 10/20/10/60

志愿体检     = 10 条规则逐条扫描，输出 severity / 触发条件 / 依据 / 建议
```

---

## 3. 代码框架

```
gkzy-demo/
├── index.html              # 六页签骨架 + 全局组件；脚本加载顺序见下
├── css/style.css           # 原样式 + v0.3 增量样式（文末标注）
├── js/
│   ├── engine.js           # 【保留】原可解释匹配引擎
│   ├── data.js             # 【新增】本地数据统一加载与索引
│   ├── ai.js               # 【新增】本地规则生成（矛盾检测/口碑摘要/报告/辩手/问答）
│   ├── features.js         # 【新增】路由分发 + P0 页面
│   ├── features2.js        # 【新增】P1 页面 + 配套组件
│   └── app.js              # 【保留+微量扩展】原路由/存储/事件；暴露 GKZY_APP
├── data/                   # 原 8 个 + 新增 10 个 JSON
└── README.md
```

**脚本加载顺序**：`engine.js → data.js → ai.js → features.js → features2.js → app.js`

**扩展方式**：
- 新增页面：在 `F.pages[route]` 注册渲染函数，在 `F.tabMap` 声明页签映射。
- 新增交互：在 `F.actions[actionName]` 注册处理函数，模板里用 `data-action` 绑定。
- 新增规则：直接改 `data/*.json`，不用改代码。
- 新模块通过 `window.GKZY_APP` 调用原有的 `navigate / toast / render / readProfile / writeProfile` 等能力。

**已有验证**：Node 语法检查全部通过；18 项交互冒烟测试全部通过（含答题、权重保存、矛盾检测、模式切换、对比栏、体检、助手、原页面回归）。

---

## 4. 模拟示例数据（节选）

所有数据均为**虚构测试数据**，不对应真实院校、专业录取分数或薪资。

```json
// careers.json —— 职业画像示例
{
  "id": "C03", "name": "算法工程师", "industry": "人工智能",
  "relatedMajors": ["M001", "M002", "M012"],
  "entry":     { "p25": 15, "median": 22, "p75": 35, "sample": 186, "credibility": "群体调查" },
  "after3y":   { "p25": 30, "median": 48, "p75": 80, "sample": 96,  "credibility": "群体调查" },
  "hourly": 128, "workload": "高", "stability": "中",
  "tags": ["高薪", "学历门槛高", "竞争激烈"],
  "credibility": "模拟数据"
}
```

```json
// majorGroups.json —— 专业组示例（含年度变化）
{
  "id": "MG01", "schoolId": "S0001", "name": "云海大学 · 物理类专业组 01",
  "year": 2026, "subjectReq": ["物理"], "refRank": 12000,
  "majors": [ { "majorId": "M001", "quota": 30 }, { "majorId": "M002", "quota": 20 } ],
  "history": [ { "year": 2025, "refRank": 12600,
                 "majors": [ {"majorId":"M001","quota":30}, {"majorId":"M002","quota":16} ] } ]
}
```

**可信度标签体系**：`官方统计`（本 Demo 未使用）/ `群体调查` / `个人经历` / `模拟数据` / `规则生成`。每条结论在界面上都标明来源与生成依据。

**免责声明**：所有页面底部显示虚构数据声明；志愿体检、匹配结果、反方观点均不承诺录取、不构成决策建议。

---

## 5. 打包 APK 的步骤

### 方式 A：直接替换 Web 资源并重签名（最快，推荐用于路演 Demo）

本 APP 是 Capacitor 壳，`assets/public/` 就是全部界面。改动只在 Web 层，因此不必重编原生代码。

> ✅ **最终可安装包：`release/志愿填报助手-demo-v0.4-signed.apk`** —— 已 zipalign 对齐，并用固定 keystore 签好 v1 + v2 + v3，`apksigner verify --verbose` 验证通过（Verifies，v1/v2/v3 全 true），可直接安装。
> SHA256：`fc2c892699d96e40d7abf0f3d818826f07fcca4c85889a88c8b3bed215d007e5`，大小 3,559,486 字节。
>
> **固定 keystore 约定（后续所有测试包复用，不要更换）**：`D:\Users\Lenovo\dev\keystore\gkzy-test.jks`，别名 `gkzy`，storepass / keypass 均为 `gkzy2026`，证书 CN=ZhiYuan Test，RSA 2048。更换签名会导致无法覆盖安装。
>
> 包信息：包名 `com.workbuddy.gkzy`，versionCode `1` / versionName `1.0`，minSdk `23`，targetSdk `35`。
>
> 安装提示：用文件管理器打开本地 APK 安装，勿从应用宝入口；若已装旧版请先卸载（签名不同无法覆盖）。若安装后打开 App 提示「网络异常」，那是 WebView 层逻辑问题，与安装/签名无关。
>
> `release/志愿填报助手-demo-v0.4-unsigned.apk`、`v0.3-unsigned.apk` 为历史备份（未签名、不可安装）。

```bash
# 1. 解压原 APK
unzip -q 志愿填报助手-demo-v0.2.apk -d apkwork

# 2. 用本目录覆盖 assets/public
cp -r gkzy-demo/. apkwork/assets/public/

# 3. 删除旧签名（v1 的 META-INF 中的 CERT.* / MANIFEST.MF / CERT.SF）
rm -f apkwork/META-INF/CERT.RSA apkwork/META-INF/CERT.SF apkwork/META-INF/MANIFEST.MF

# 4. 重新打包为 zip
cd apkwork && zip -qr ../志愿填报助手-demo-v0.3-unsigned.apk . && cd ..

# 5. 对齐（Android SDK build-tools）
zipalign -v -p 4 志愿填报助手-demo-v0.3-unsigned.apk 志愿填报助手-demo-v0.3-aligned.apk

# 6. 同时打 v1 + v2 签名（原包 targetSdk≥30 时必须包含 v2）
apksigner sign --ks my-release.jks --ks-key-alias gkzy \
  --v1-signing-enabled true --v2-signing-enabled true \
  --out 志愿填报助手-demo-v0.3.apk 志愿填报助手-demo-v0.3-aligned.apk

# 7. 验证
apksigner verify --verbose --print-certs 志愿填报助手-demo-v0.3.apk
```

> 首次签名用 `keytool -genkeypair -v -keystore my-release.jks -alias gkzy -keyalg RSA -keysize 2048 -validity 10000` 生成 keystore。
> **如果要覆盖安装旧版，必须与原 APK 使用同一个 keystore**；否则先卸载旧版再装。

### 方式 B：标准 Capacitor 原生工程构建（推荐用于长期迭代）

```bash
# 1. 准备原生工程（首次）
npm init -y
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap init "志愿填报助手" com.workbuddy.gkzy --web-dir=gkzy-demo
npx cap add android

# 2. 每次改完 Web 层
npx cap sync android

# 3. 用 Android Studio 打开 android/ 目录
#    Build → Generate Signed Bundle/APK → APK → 选 keystore → 勾 v1 + v2 → Build
# 或命令行：
cd android && ./gradlew assembleRelease
```

`capacitor.config.json` 保持原样（`appId: com.workbuddy.gkzy`，`androidScheme: https`），本地 `fetch('data/*.json')` 可正常读取。

### 本地预览（不打包也能演示）

```bash
cd gkzy-demo
python -m http.server 8765
# 浏览器打开 http://127.0.0.1:8765/#/home
```

---

## 6. 演示建议路线（评委现场）

1. 首页 → 点「猜薪资」做 1–2 题，展示分布与职业认知报告（路演开场）。
2. 「我的」→ 填考生档案（模拟分数/位次），再进「意愿权重分析」拖滑块、做二选一，展示矛盾检测。
3. 「专业组纯净度」→ 切换四种模式，展开加权明细与年度变化。
4. 「多维对比」→ 从院校详情页加入 2–3 项，切「只看差异」「只看在意指标」。
5. 「招生变化雷达」→ 看扩招/缩招与位次波动。
6. 「志愿体检」→ 先智能匹配生成志愿，再体检，逐条展开依据。
7. 加分：在校生评价 → 薪资调查 → 反方辩手 → 全局 AI 助手。

每一步都能点开「依据/规则」，这是本版本的核心设计约束。
