# 项目概览：GeoLens AnswerLens Plugin

## 1. 架构

```
┌─────────────────────────────────────────────────────────┐
│  MV3 Browser Extension (React + TS + Vite + Tailwind)  │
│  popup / options / dev-preview / content / background   │
│  ├─ DisclosureGate (LY-0/1/2)                          │
│  ├─ OneLineReport + TrafficLightTrio (三灯独立)         │
│  ├─ WhyDrawer (LY-1 白话) + answer_ref 入口             │
│  ├─ AgentBuilder (四步) / RunReplay (双分母)            │
│  └─ Shared components + flags                          │
└──────────────────────┬──────────────────────────────────┘
                       │ REST (Bearer / same-origin)
┌──────────────────────▼──────────────────────────────────┐
│  Backend (Node + TS + Express + SQLite)                 │
│  ├─ 16 tables (12 batch-6 + 4 batch-7)                  │
│  ├─ feature flags (7 orthogonal)                        │
│  ├─ state machines: proposal / agent / permission / ly  │
│  ├─ traffic classifier / glossary / dual-denominator    │
│  └─ routes per spec §4                                  │
└─────────────────────────────────────────────────────────┘
```

## 2. 为什么这样分

- **后端独立**：spec 的 DDL、状态机、契约、CI 禁词检查都在后端集中 enforce，避免前端绕过门禁。
- **插件纯呈现**：LY-0/1/2、交通灯、白话映射、专家门都在前端按后端返回的 `level` / `disclosure_level` 渲染；flag 关闭时前端强制 LY-2，逐字节回到第六批全量界面。
- **SQLite**：本仓库是插件配套后端，使用 SQLite 让本地零配置运行；DDL 以 spec 为源，字段语义与 INV 一致（生成列在应用层断言补齐）。

## 3. 目录

| 路径 | 说明 |
| --- | --- |
| `server/src/db/migrations.ts` | 16 张表 up/down 迁移（EXD 12 + EXM 4） |
| `server/src/db/seeds.ts` | GLOSS-01～24、plain_disclaimer、traffic_rule_config 种子 |
| `server/src/flags.ts` | 7 个正交 flag 注册表 |
| `server/src/constants.ts` | 固定文案常量（不可改） |
| `server/src/domain/*` | 交通灯分类器 / 白话映射 / 状态机 / 分母 |
| `server/src/routes/*` | spec §4 REST 契约 |
| `server/tests/tc-d.test.ts` | TC-D-01～20 |
| `server/tests/tc-m.test.ts` | TC-M-01～22 |
| `scripts/ci-check.mjs` | EXD-13 / EXM-11 CI 静态检查 |
| `extension/src/components/*` | EZ-01～08 + 第六批增强组件 |

## 4. 关键设计决策（对齐 spec，未发明默认值）

- 交通灯阈值 `HIGH=0.6 / LOW=0.2` 为 `[推导]` 可配置初值（`traffic_rule_config`），非 KPI。
- `n_valid` 只含 `verified`；ghost 单列 `ghost_citation_rate`。
- `recommendation` 无 `answer_ref` 证据最高 yellow（INV-M-4）。
- `ly1` 不落库（仅内存态），`user_disclosure_pref` 只存 ly0/ly2。
- 变更/Agent/权限门禁无自动发布、无 send/delete、非人批准 403。
- 双分母 `call_success_rate` / `task_completion_rate` 分列，无第三字段。

## 5. 运行

```bash
npm install && npm run install:all
npm test                    # 全量契约测试（TC-D + TC-M + CI 静态）
npm run dev:server          # 后端 API :18098
npm run dev:extension       # 插件 dev server（Web 预览）
```

插件加载：构建 `npm run build:extension` 后在 `chrome://extensions` 加载 `extension/dist`。
