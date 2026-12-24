---
name: aw-design-shaping
description: "Shape ideas, PRDs, or competitor references into an agreed UI/UX direction through focused questions, research, and visual exploration. Use before initial interface generation or when rethinking task flow, structure, or visual direction; explicit tasks proceed directly to component guidance."
metadata:
  version: "1.11.0"
  author: "aaron_xu"
  creation_context: "为将不同成熟度的需求、想法与竞品参考，通过主动追问、研究和可视化讨论共同塑形成可交给初版界面生成的设计方向而创建。"
---

# AW Design Shaping · 设计塑形

交付：当前设计简报、必要图稿与未决项，供组件指导与初版生成使用。

先读 [工作流](references/workflow.md)，按当前问题选择追问、研究或可视化，不要求先补成 PRD。

| 当前任务 | 按需资料 |
| --- | --- |
| 给出竞品地址、产品名，或需要外部参照 | [竞品研究](references/competitor-research.md) |
| 需要线框图、布局对比或低保真交互消除分歧 | [可视化对齐](references/visual-alignment.md) |
| 视觉方向未定或比较风格 | [视觉方向探索](references/visual-directions.md)：方向卡与代表性小样 |
| 维护本 Skill、核对借鉴方法的边界 | [方法来源与取舍](references/sources.md) |

给用户看的方案图直接画在会话里（Claude 桌面端用 `show_widget`，Codex 用 `visualize` Skill），不要写成 HTML 再截 PNG 发送；例外与做法见 [会话内出图](references/workflow.md#会话内出图)。

关键取舍由用户决定，局部方案由 AI 先提出。按复杂程度给出 1–3 个有实质差异的方向；简单明确任务只提炼一个方向并直接交接。用户明确要求与 AI 提案分开标注，探索原型不进入正式业务代码。

![设计塑形工作流：理解输入，按需追问、研究与可视化，按复杂程度比较 1–3 个方向，确认后交付设计简报](docs/workflow.svg)
