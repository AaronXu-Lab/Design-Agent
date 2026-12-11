---
name: aw-block-stage
description: "Build a block stage for form-like design areas, such as form and button regions or list and card content slots. Users assemble real components under a grammar that keeps them legal, tune named spacing variables, and copy a variable-based handoff for AI, to batch-produce layout variants. Not for single-component props or flow review."
metadata:
  version: "0.2.0"
  author: "aaron_xu"
  creation_context: "源于在设计系统 Pattern 页中用积木编辑器拼装登录卡片操作区的实践：用真实组件预览、受语法约束的结构、命名间距变量与可复制给 AI 的交接内容来批量生成复杂表单设计，并将其抽象为可复用的方法与代码骨架。"
---

# Block Stage

为表单类区域搭建「积木舞台」。在页面上用预设和真实组件预览这个区域，复杂组合则在独立编辑器窗口中用积木方式拼装。拼法由语法约束，不合法的操作直接禁用，并说明原因。间距使用命名变量，调整后处处同步。复制得到的交接内容用变量名描述结构，AI 可以直接实现。

## 执行入口

先读 [执行工作流](references/workflow.md)，再按任务选择资料：

| 当前任务 | 读取入口 |
| --- | --- |
| 判断是否适用、新建舞台 | [执行工作流](references/workflow.md)，从适用判断开始 |
| 整理 Section、单位、元素、间距变量与预设 | [语法建模](references/modeling.md) |
| 实现 store、渲染、编辑器窗口与交接 | 复制 [stage-kit](assets/stage-kit/README.md)，按项目设计系统替换控件 |
| 调整规则或默认值 | [执行工作流](references/workflow.md#迭代) |
| 验收 | [执行工作流](references/workflow.md#4-验证)；规则测试可从 [stage-kit 测试](tests/stage-kit.test.mjs) 改写 |

## 红线

- 规则只来自用户或项目规范，未覆盖处先问，不自行发明；所有编辑（添加、移动、打组、解组、删除、预设）都经过同一道校验，不能留下非法的树。
- 页面与编辑器共用同一个真实组件渲染器，不得另写一套 UI 或用截图代替。

![积木舞台工作流](docs/workflow.svg)
