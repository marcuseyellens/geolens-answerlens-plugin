# AnswerLens Extension v2 — 工程交付说明

本仓库当前版本 **v2.0**：`extension/` 是按《CodeBuddy_Engineering_Spec_Extension_20261129_v1.0》实现的 **AnswerLens Extension 浏览器插件版独立产品线**（EXB-01～22 / XU-1～10 / MSG-01～18）；`server/` 为按用户要求保留的 Web 平台既有后端与测试，插件不调用它（零 Web 后端依赖）。

## v2 独立产品线（当前主线）

- 插件：`extension/`（React 18 + TS + Vite + Tailwind；MV3 五组件：popup / sidepanel / content / background / options）
- 领域层：`extension/src/domain/`（枚举 XU-1～10、MSG-01～18、状态机、BYOK WebCrypto、prompt-injection 拦截）
- 数据：本地 `chrome.storage.local` 存配置与 BYOK 密文，IndexedDB 存 AnswerSnapshot / ApprovalRecord 等；Background 为唯一写入者
- CI：`scripts/ci-extension-check.mjs`（§7 插件版独立 12 项红线；不复用 Web 检查器）
- 测试：`extension/tests/tc-x.test.ts`（TC-X-01～27 等插件版契约）

### v2 红线（CI 断言，不靠人工）

1. 三态 mention/recommendation/link 独立字段，禁任何综合分。
2. `unknown ≠ red`，显示「暂时看不准」，不计入分母。
3. 禁因果与效果承诺；复测固定「两次观察，不代表因果」。
4. 内容流水线止于导出草案；无自动发布端点；不渲染模型 HTML。
5. `send / delete` 恒 forbidden，任何批准不放行。
6. 广告批准只到 `paused_live`，客户手动启用，无自动投放端点。
7. 财务不自动过账，只导出 journal；财务与 AEO 分严格分离。
8. 写操作草案→人批准→受控生效；非人批准 403；`pending→published` 无直接边（409）；prompt-injection 转人工。
9. 隐私最小化 + BYOK WebCrypto AES-GCM 本地加密；不抓浏览历史；点「捕获」才留存。
10. 三层披露 LY-0/1/2：默认零术语，黑话只在 LY-2，能力不删只折叠。

feature flag：`aeo_extension_20261129`（与 Web 平台八个 flag 天然正交）；`methodology_version` 保持 1.3。

## Web 平台既有后端（保留，插件不依赖）

`server/`：Node.js + TypeScript + 零原生依赖数据层，16 张表；`server/tests/`（TC-D-01～20 / TC-M-01～22）；`scripts/ci-check.mjs`。

## 快速启动

```bash
npm install
npm run dev:extension  # 插件 dev server（预览 http://localhost:5174/preview.html）
npm run build:extension
npm test               # server 43 + extension 24 契约测试 + 两套 CI 静态检查
```

加载插件：`npm run build:extension` 后在 Chrome/Edge 开发者模式加载 `extension/dist/`。

详见 `docs/ARCHITECTURE.md`。
