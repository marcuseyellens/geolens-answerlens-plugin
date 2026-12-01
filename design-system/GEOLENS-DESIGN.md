# 设计系统：GeoLens AnswerLens Plugin

> 由 ui-ux-pro-max 生成设计系统基线，结合第六/七批 spec 的口径纪律定制。
> 原则：**证据可核验 > 主观分数**；LY-0 零黑话、LY-1 白话+证据、LY-2 全量专业。

## Pattern & Style

- **LY-0（一眼层）**：Minimal Single Column — 单一 CTA、大字号、留白充足、无导航干扰。
- **LY-2（专家层）**：Data-Dense Dashboard — 多组件/表格、紧凑 padding、网格布局、高信息密度。

## Color palette

| 语义 | 色值 | 用途 |
| --- | --- | --- |
| Primary | `#1E40AF` | 主品牌/链接/选中态（沿用主站深蓝） |
| Secondary | `#3B82F6` | 次级按钮/图表系列 |
| CTA | `#F59E0B` | 主行动按钮（琥珀） |
| Background | `#F8FAFC` | 页面底色（浅色模式） |
| Surface | `#FFFFFF` | 卡片 |
| Text | `#1E3A8A` | 主文字 |
| Muted | `#64748B` | 次级文字 |
| Brand green | `#22C55E` | 品牌/可用/绿灯 |
| Amber | `#F59E0B` | 竞品/待改进/黄灯 |
| Red | `#EF4444` | 红灯（仅表示"低于低阈值"分类，非综合分） |
| Unknown | `#94A3B8` | 未采样灯（文案"还没测到"，非红） |

**深色模式**：background `#0F172A`、surface `#1E293B`、text `#E2E8F0`，状态色不变。

## Typography

- 标题/正文：Fira Sans（300/400/500/600/700）
- 数字/代码/枚举：Fira Code（400/500/600）
- LY-0 正文字号 16～18px（大字号降低认知负担）；LY-2 表格 12～13px（紧凑）。

## Spacing & Radius

- LY-0：spacing 24/32px，radius 12px，阴影柔和。
- LY-2：spacing 8/12px，radius 6px，边框分隔为主。
- 交通灯：三盏等宽独立卡片，间距 12px，禁止外框包裹成"总分"视觉。

## Icons

统一使用 Lucide SVG（24x24 默认），禁止 emoji 作为 UI 图标。

## Anti-patterns（明确禁止）

- 三灯合成单一数值/仪表盘/环形总分。
- LY-0/LY-1 出现 `mention` / `n_valid` / `paused_live` / `ghost citation` 等内部词。
- 前后对比使用 `improvement_pct` / `uplift` 等因果字段。
- unknown 灯显示为红色。

## Pre-delivery checklist

- [ ] 无 emoji 图标（SVG only）
- [ ] 可点击元素 cursor-pointer
- [ ] hover/focus 过渡 150-300ms
- [ ] 浅色模式文字对比度 ≥ 4.5:1
- [ ] 键盘焦点可见
- [ ] prefers-reduced-motion
- [ ] 375 / 768 / 1024 / 1440 响应式
