# 知愿 AI · 手机端整合版

天一黑客松 · AI × 专业选择与职业体验

推荐 Node.js 24。在项目根目录执行

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5197
```

打开 [手机预览](http://127.0.0.1:5197/preview.html) 或 [考生档案](http://127.0.0.1:5197/mobile/www/index.html#/profile)。填写模拟档案，完成意愿分析后进入首页。底栏提供首页、找大学、职业、对比和我的。首页可直达猜薪资、一分一段表及 v0.5 院校对比。

手机主入口位于 mobile/www，内嵌推演源码位于 src/phone。预览服务启动后可在安装 Edge 的 Windows 上运行 node nav-test.mjs。

v0.5 对比及游戏含模拟数据，位次曲线含插值，OCR 专业明细未经人工核验。仅供演示，请勿录入真实个人信息。

[论坛与构建说明](RELEASE.md) 中的历史打包流程及 prepare-ocr.py 依赖旧仓库的 Git 对象。本仓库已包含生成的网页和数据，预览无需运行这两个脚本。

## 原仓库组件

modules/rank-visualizer 和 modules/salary-game 直接取自 Zrescent/zhiyuan-ai 的 develop 提交 bb5ed28。修改后执行 node build-tools.mjs，重新生成手机网页并同步 Android 资源。运行时无需访问 GitHub。薪资为个人投稿，部分单位经折算，不代表行业均值。

专业组纯净度使用 bb5ed28 的 modules/group-purity 原版组件、算法和数据。首页或找大学进入，未匹配专业在导入意愿时默认按排斥处理，可在面板切换。静态站点只发布 mobile/www，不含 AI 与论坛后端。
