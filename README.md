# GeoLens AnswerLens Plugin — 工程交付说明

本仓库实现 AnswerLens / AEO 平台第七批（初级客户极简界面 EXM-01～12）与第六批（七款新品能力 EXD-01～14），以 **Manifest V3 浏览器扩展 + 独立后端 API** 的前后端分离架构落地。

- 后端：`server/`（Node.js + TypeScript + SQLite，零外部依赖即可运行）
- 插件：`extension/`（React 18 + TypeScript + Vite + Tailwind）
- CI：`scripts/ci-check.mjs`（禁综合分、禁黑话、禁因果、路由检查、flag 隔离）
- 测试：`server/tests/`（TC-D-01～20 / TC-M-01～22 契约测试）

## 口径纪律（不可覆盖）

1. 不出综合可见度分，不做「优化→提升引用」因果叙事。
2. ghost citation 单列、不计入 n_valid。
3. 引用溯源到原始答案（answer_ref），无来源数字阻断不出报告。
4. 三态 mention/recommendation/link 分列，份额对比不是分数。
5. 内容/技术变更先提议人批准，不自动发布。
6. 客户面 Agent 四步构建，逐条批准才上线，never made up。
7. Agent 权限逐次批准，永不发送/删除，账户隐藏，承诺账本只读。
8. 调用成功率与任务完成率分母分离，人工确认纳入观测，execution ID 串联，禁 mock。
9. 不建已删 6 条路由（`/prompts` 等），意图问题集走 `/facts` 内嵌视图。
10. methodology_version 保持 1.3，不改套餐、不新增 MCP/Webhook、不回填历史。
11. 外部竞品数据均为 `[观察]/[自述数据]`，只作设计动机。

## feature flag（七者正交）

`aeo_delta_20261116`、`aeo_competitor_20261116`、`aeo_social_signals_20261117`、`aeo_customer_facing_20261120`、`aeo_seven_products_20261123`、`aeo_minimal_ui_20261126` 独立开关，关闭时逐层回退。

## 快速启动

```bash
npm install && npm run install:all
npm run dev:server     # http://127.0.0.1:18098
npm run dev:extension  # 插件 dev server
npm test               # 全量契约测试 + CI 静态检查
```

详见 `docs/ARCHITECTURE.md` 与 `docs/SELF_CHECK_REPORT.md`。
