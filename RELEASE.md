# 知愿 AI 手机端整合与论坛演示
手机入口 mobile/www/index.html。开发机用 Node 24，在项目根目录 npm ci 后执行 npm run dev -- --host 127.0.0.1 --port 5197。进入 /mobile/www/index.html#/profile。模拟档案 → 意愿分析 → 六维偏好 → 保存并折算 → 工作台。v0.5 虚构资料放在 mobile/www/explore，独立保存，河南查表与模拟样例不作跨库合并。猜薪资在工作台。

## 本机演示
首页或职业页的经验论坛入口，打开 mobile/www/forum/index.html。本机演示角色可以切换，所有数据只在当前设备的演示存储 zy.forum.demo.v1。仅用于演示，勿录入真实身份、单位或订单。演示模式和独立服务不共享数据。没有内置专家和薪酬样本。
1. 从业者申请认证。平台审核人员核对证明后填写依据，勾选核验、同意通过。演示请使用测试字段。
2. 从业者发帖，选择亲历与开启咨询；薪资格式例如 8-12万元/年。平台在经验流逐项核实，含风险项目须复审。未同意时驳回。内容先经规则筛选和脱敏，再人工审核。机器不能保证发现全部敏感内容。
3. 考生填写主题、预算和时段后匹配，预约并模拟支付。从业者接单，在订单中交换文字、另写拟公开摘要。语音和视频仅预约，不提供音视频通话。
4. 考生查看摘要并确认完成。双方均同意才进入待审核。退款和争议按订单状态处理。金额均按元显示，内部以分拆账，不涉及支付渠道或真实佣金。

## 独立服务
在根目录提供 FORUM_USERS 环境变量，值为 JSON 对象，键为各自独立的随机私密令牌，值含 id 和 role，角色为 seeker、expert 或 platform。令牌不要写入仓库或 APK。运行 node forum/server.mjs，在本机 http://127.0.0.1:5219 输入对应令牌。无配置默认拒绝访问。单进程原型，数据在 private/forum-db.json，勿公开该目录。上线前仍需要真实认证、支付对账、访问控制审计和隐私评估。
POST /api/forum，Authorization 为 Bearer 加令牌，正文与响应为 JSON。角色由服务端令牌映射决定。查看 view，匹配 match，申请 apply，审核认证 verify，发帖 publish，帖审 moderate，点赞 like，订单 book/pay/accept/message/summary/finish/rate，退款 refund，争议 dispute/resolve，高频复核 release，规则 rules。参考 forum/test.mjs 的参数与状态。服务端不把原始认证资料放入公开流。菜单 JSON 在页面底部可展开。
## 验收与构建
node test.mjs，node phone-test.mjs，node forum/test.mjs，node forum/http-test.mjs。Edge 验收 v5-test.mjs 和 forum-flow.mjs 需要本机 5197 服务。浏览器测试使用临时档案。
node build-phone.mjs 输出内嵌推演并复制 Android 资源。Android 原生重建需 mobile 下 npm ci、Android SDK 和 Gradle。交付 APK 基于团队 origin/main v0.4-signed 原生外壳替换 Web 资源，release.py 依赖该 Git 引用，随后用官方 zipalign 和 apksigner 测试签名。源码包不含私钥、用户数据或工具缓存。旧签名不一致时不能覆盖安装。未做真机验证。

