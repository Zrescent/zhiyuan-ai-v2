# 院校与专业对比模块（独立 · WebView 加载）

本模块是「知愿」APP 的增量功能，**完全独立**：自带 HTML/CSS/JS/JSON，通过 WebView 加载，本地离线运行，不依赖联网。不修改队友负责的 `app.js` / `engine.js` / `features.js` / `features2.js` / `data.js`，仅在 `index.html` 增加了 2 行脚本引用（`compare/js/store.js`、`js/compare-mount.js`）。

## 目录结构

```
compare/
├── index.html               独立页面入口（WebView 直接加载）
├── css/compare.css          独立样式（极简、竖屏、触屏、无多余动画）
├── js/
│   ├── bridge.js            App ↔ Web 双向通信
│   ├── store.js             本地持久化（对比列表/权重/模式/缓存）
│   ├── model.js             16 维度取值、筛选、机会成本规则、培养方案结构
│   └── ui.js                界面与交互
└── data/
    ├── dimensions.json      16 维度定义
    ├── compareCatalog.json  对比项目（院校 + 专业，模拟数据）
    ├── intentionDefault.json 兜底权重与默认重点维度
    ├── opportunityRules.json 机会成本规则模板
    ├── embedded.js          上述 JSON 的内嵌降级副本（file:// 离线用）
    └── README.md            数据结构与替换真实数据说明
```

## 功能对照（需求 → 实现）

1. **加入对比（≤4）**：项目目录每项有「加入对比」按钮，达到 4 项后其余按钮禁用；重复项禁止。主应用详情页的「加入对比」按钮由 `js/compare-mount.js` 在捕获阶段接管，写入同一本地存储。
2. **悬浮对比栏**：页面底部固定，显示已选项目 chip、可逐项移除、可清空，提供「查看已选」与「开始对比」；主应用任意页面也会显示同一悬浮栏。
3. **横向对比表**：表头为「对比维度 / 项目 A / 项目 B / 项目 C / 项目 D」，窄屏横向滚动，表头与维度列吸附。
4. **16 个维度**：全部在 `dimensions.json` 定义，逐格标注可信度，顺序即表格行顺序。
5. **三个切换**：全部信息 / 只看差异（隐藏全同值行）/ 只看我在意的指标（读本地意愿档案高权重维度，无数据用默认重点维度，阈值 60）。
6. **机会成本分析**：本地规则生成，逐项目给出「优势 / 风险 / 提交前需核实」，每条展示触发依据与规则 ID，无 AI 联网调用。
7. **培养方案对比入口**：页面提供入口，点开展示预留 JSON 结构（`commonCourses` / `uniqueCourses` / `tendency` / `careerMatch`），字段为空，`status=placeholder`，本轮不接 AI。
8. **本地持久化**：对比列表 `gkzy.compare.items.v1`、权重 `gkzy.compare.weights.v1`（并兼容读取主应用 `gkzy.profile.v1`）、模式 `gkzy.compare.mode.v1`、分析缓存 `gkzy.compare.ocache.v1`，重启后保留。
9. **模拟数据**：8 个项目（4 院校 + 4 专业）全部标注可信度与免责声明；JSON 结构清晰，替换真实数据只改 `compare/data/*.json`，无需重编原生。
10. **通信接口**：见下节。

## App ↔ Web 通信接口（bridge.js）

### Web → App（回传）

统一入口 `window.ZYBridge.emit(event, data)`。底层按优先级使用：Capacitor Plugins → Android `JavascriptInterface` → iOS `messageHandlers`；无原生桥时降级为 `localStorage`（键 `gkzy.compare.events.v1`）+ `CustomEvent` + `postMessage`，保证纯浏览器演示可用。

| 事件 | data | 时机 |
|---|---|---|
| `ready` | `{ items, media }` | 页面数据就绪 |
| `addItem` | `{ id, type, total }` | 加入项目 |
| `removeItem` | `{ id, type }` | 移除项目 |
| `clearItems` | `{ items }` | 清空 |
| `startCompare` | `{ ids, items }` | 点「开始对比」 |
| `back` | `{}` | 点返回且已在首页 |

原生侧监听示例（Android）：

```java
webView.addJavascriptInterface(new Object() {
  @JavascriptInterface
  public void postMessage(String json) {
    // json: {"event":"startCompare","data":{...},"from":"web"}
  }
}, "ZYAndroidBridge");
```

### App → Web（下发）

任选其一：

1. **URL 参数**：`compare/index.html?items=school:S0001,major:M001&mode=all&view=compare`
   - `view` 可选 `catalog` / `selected` / `compare` / `oc` / `cultivation`，指定直接进入的页面（如带 items 时直接打开对比表）。
   - `weights` / `intention` 也支持 URL 编码 JSON。
2. **注入全局**：在加载 `ui.js` 前设置 `window.ZY_APP_STATE = { items:[...], weights:{...}, intention:{...}, mode:'all' }`
3. **调用 API**：页面就绪后 `window.ZYBridge.receive('setItems', { items:[...] })` / `receive('setWeights', {...})` / `receive('openCompare')`

`items` 元素格式：`{ "type": "school"|"major", "id": "S0001" }`。

## WebView 加载与 APK 嵌入

模块是 Capacitor 静态资源的一部分，随 `assets/public/` 打包。

- 主应用打开对比页：`window.location.href = 'compare/index.html'`（挂载脚本已实现）。
- 原生也可直接开新 WebView 加载：`file:///android_asset/public/compare/index.html`。
- 打包方式：把本 `compare/` 目录整体放入 `assets/public/compare/`，并按根目录 README 第 5 节执行 zipalign + apksigner 签名。无需重编 Kotlin 原生代码。
- 离线保证：优先 `fetch('data/*.json')`；若以 `file://` 打开导致 fetch 被拦截，自动回退到 `data/embedded.js` 内嵌数据，功能一致。

## 可解释性与合规

- 每条推荐/风险展示规则 ID 与触发条件；逐格数据带可信度标签。
- 所有位次、计划、薪资、匹配度均为虚构演示数据，**不构成录取结论，不承诺录取**。
- 机会成本为本地规则生成，明确标注「规则生成 · 模拟数据」。
