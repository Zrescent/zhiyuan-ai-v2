# 全局可拖动「院校对比」悬浮按钮（FAB）

> 增量模块，附在现有「知愿」APK 上。不推倒重做、不改底部导航栏、不改其他队友模块。

## 一、改了哪些文件

严格最小侵入——**只新增 2 个文件 + 在 index.html 加 2 行引用**，其他文件一行未动。

| 文件 | 类型 | 说明 |
|---|---|---|
| `css/compare-fab.css` | **新增** | FAB 外观，沿用现有配色变量（`--primary`/`--line` 等），不改 style.css |
| `js/compare-fab.js` | **新增** | 显示 / 拖动 / 边缘吸附 / 位置持久化 / 角标 / 点击跳转 / 返回恢复全部逻辑 |
| `index.html` | **改 2 行** | `<head>` 加 1 行 CSS 引用；store.js 之后加 1 行 JS 引用 |
| `app.js` / `engine.js` / `features.js` / `features2.js` / `data.js` / `ai.js` | 未改 | 队友模块零改动 |
| `compare-mount.js` / `compare/` 目录 | 未改 | 原对比模块零改动 |
| `css/style.css` | 未改 | 原样式零改动 |

index.html 的两行：
```html
<link rel="stylesheet" href="css/compare-fab.css" />
<script src="js/compare-fab.js"></script>   <!-- 位于 compare/js/store.js 之后 -->
```

## 二、功能与实现要点

1. **显示**：全局固定在页面右侧偏下（默认 `right` 边缘、距底约 150px），避开 `#ai-fab`（bottom:74px）和底部 Nav（约 60px）。桌面端吸附到 520px 内容区边缘，手机端贴屏幕边缘。
2. **拖动**：Pointer Events（同时兼容触摸与鼠标），`touch-action:none` 防止拖动时页面滚动；移动超过 8px 判定为拖动，松手后**不触发跳转**。
3. **边缘吸附**：松手按按钮中心与内容区中线比较，吸附到左/右边缘，动画回位。
4. **位置持久化**：`localStorage['gkzy.compare.fab.pos.v1'] = {side, y}`；下次打开（含 `pageshow` 从 bfcache 恢复）自动还原。
5. **角标**：读取 `ZYStore.getItems()`，显示 `N/4`；有项时显示角标，满 4 项按钮变红并提示"已达上限 4/4"。角标在 storage 事件、页面点击、hashchange 后自动刷新。
6. **点击跳转**：非拖动的点击跳转到已有对比页 `compare/index.html?view=compare&from=app&items=...`，App→Web 通过 URL 参数透传当前已选列表（格式 `school:S0001,major:M001`），对比页 `bridge.js` 原生支持。
7. **加入对比不跳转**：详情页/列表页点「加入对比」仍只更新本地列表和角标（由原 `compare-mount.js` 处理），不强制跳转；只有点 FAB 才进入对比页。
8. **返回保留状态**：跳转前把来源 `hash` + `scrollY` 写入 `localStorage['gkzy.compare.fab.return.v1']`；返回主应用时 FAB 模块用 `history.replaceState` + `hashchange` 恢复来源页，并多次重试 `scrollTo` 恢复滚动位置（兼容 app.js 异步渲染导致的页面高度变化）。
9. **不遮挡**：z-index 25（低于 toast 50、对比栏 9998、弹窗）；输入框/键盘聚焦时自动隐藏（`focusin`/`visualViewport`）；顶部栏与底部导航之间做了垂直限位。
10. **小屏适配**：≤360px 时按钮缩到 44px 高、88px 宽，仍满足触控最小尺寸。

## 三、通信接口（App ↔ Web）

- **App → Web**：URL 参数 `items`（已选列表）、`view=compare`、`from=app`（原 bridge.js 已支持 `items`/`weights`/`intention`/`mode`/`view`）。
- **Web → App**：对比页原有 `ZYBridge.emit('back'/'removeItem'/'clearItems'/'startCompare')` 保持不变。
- **原生可调用**：`window.ZYCompareFab.open()` / `.refresh()` / `.move(side,y)` / `.getPos()`。
- WebView 内所有资源为相对路径，`https://localhost/`（Capacitor assets 映射）或 `file:///android_asset/` 均可命中，**飞行模式下完全可用，无 CDN / 无网络接口**。

## 四、存储键

| 键 | 值 | 用途 |
|---|---|---|
| `gkzy.compare.fab.pos.v1` | `{side:'left'\|'right', y:number}` | FAB 位置 |
| `gkzy.compare.fab.return.v1` | `{hash, scroll, ts}` | 跳转前来源状态，30 分钟内有效 |
| `gkzy.compare.items.v1` | `[{type,id}]` | 已选对比列表（原模块，本模块只读） |

## 五、测试

- `smoke-fab.js`：25/25 通过（创建 / 默认位置 / 角标 / 拖动吸附 / 位置持久化 / 拖动不跳转 / 满4变色 / 清空 / API / 返回状态代码检查）
- 回归：`smoke-compare.js` 39/39、`smoke-mount.js` 11/11、`smoke.js` 18/18
- Edge 无头浏览器：FAB 渲染正常、跳转目标页正确接收 4 项参数并渲染项目 A–D
