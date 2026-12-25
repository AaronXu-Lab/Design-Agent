# Design Agent

中文 · [English](./README.md)

收录 **14 个活跃 Skill**，覆盖 UI/UX 设计主流程和可独立调用的设计工具。

## 安装

```bash
npx skills@latest add AaronXu-Lab/Design-Agent
npx skills@latest add AaronXu-Lab/Design-Agent --skill aw-design-orchestrator
```

本地软链接安装运行 `python3 link-skills.py`；用 `--dry-run` 预览，或用 `--target` 指定 Skill 目录。已有冲突条目会被保留。

## Skills

### 设计 · Agent

直接参与界面判断、审查和表达质量控制的设计 Agent。

| Skill | 版本 | 它解决什么问题 | 关键边界 |
| --- | --- | --- | --- |
| [`aw-design-orchestrator`](./aw-design-orchestrator/) | `1.7.0` | 顺序编排塑形、实时组件指导、AaronUI-Web 实现、审查、任务走查与文案收敛，提供独立 `/help` | 维护阶段顺序、产物交接、人工 Review、独立会话交接与续接；专项方法和规则由对应 Skill 维护；后续变更仅复查受影响阶段 |
| [`aw-design-shaping`](./aw-design-shaping/) | `1.11.0` | 通过聚焦追问、竞品研究、线框图与视觉方向探索，明确 UI/UX 方向、首屏取舍和初版核对项 | 线框图与低保真比较以会话内 inline-html 展示，宿主限制说明后才降级；仅指明方向与补足空白；明确任务直接推进；AI 提案服从匹配 Example 规则，简报标清来源和实施状态；交接组件指导，不复制规则或自动实施正式界面 |
| [`aw-component-advisor`](./aw-component-advisor/) | `1.8.0` | 实现前指导 AaronUI-Web 组件用法，实现后通过同一实时知识源审查 | 按任务发现并选读实时组件、关联 Doc、Example 与明确规则并回校简报；文案局部取证可复用，缺口单列；只保存方法，无规则副本或旧 Reference 兜底；源码是精确 API 依据；按模式按需加载资料；审查纳入无组件文字，实测字号、截断与位置；Dialog / Sheet 动效接入与初版即时检查，检查实例连续性，进入、退出、重开与目标切换以事件为准取证，区分减少动态效果与静态预览；未覆盖和待验证不算通过 |
| [`aw-ux-info-redundancy-audit`](./aw-ux-info-redundancy-audit/) | `1.10.2` | 审计信息任务价值、语义重复、适用阶段与视觉承载物必要性 | 实施前交付证据与最小改动决策；Dialog 用法受影响时交接组件审查，不替代信息价值判断 |
| [`aw-flow-completeness-audit`](./aw-flow-completeness-audit/) | `1.3.0` | 审查步骤、分支、转换、交接、恢复与可观察结果，交付证据和最小补全建议 | 已实现界面优先；人工 Review 后才实施获准修复；同步已有简报；Dialog 用法变化局部复核，不替代流程结果验证 |
| [`aw-task-walkthrough`](./aw-task-walkthrough/) | `1.3.0` | 独立走查用户选定的可交互原型或产品任务，判断理解、发现、负担与结果 | 以新会话执行；可读完整 PRD，简报仅辅助规划；不预读组件规则或旧审查；真实交互后交人工 review，默认只报问题不修复 |
| [`aw-wording-reviewer`](./aw-wording-reviewer/) | `0.19.0` | 审查简体中文排版、术语、数据展示与微文案 | 相关项目 Wording 文章优先于内置默认规则；默认只审查；Dialog 标题 / CTA 与内容语义须取得组件及关联 Wording Doc 证据；纯标点可跳过查询；获准修改影响 Dialog 用法时局部 audit；不用于其他语言或信息架构 |

统一入口为 [`aw-design-orchestrator`](./aw-design-orchestrator/)，调用时附带 `/help` 可单独查看新手帮助。

建议顺序：塑形 → `aw-component-advisor guidance` → 当前执行者用 AaronUI-Web 真实组件实现并对照简报核对 → 信息冗余审计 → `aw-component-advisor audit` → 流程完整性审查 → 人工 Review 与获准修复 → 独立任务走查 → 人工 Review 与获准修复 → 文案收敛。两模式读取同一规范；后续改动影响组件用法时局部复核，未变证据复用。关键决定变化同步简报；Wording 保留一致化规则，包括必要的解释性重复。首次独立走查不预读组件规则、Example 参考或前序发现。

### 散兵

可独立调用的设计工具，用于主流程之外的专项任务。

| Skill | 版本 | 它解决什么问题 | 关键边界 |
| --- | --- | --- | --- |
| [`aw-design-system-gallery`](./aw-design-system-gallery/) | `4.41.1` | 创建、审查或优化 Gallery 的默认示例、包含可感知动画行为的真实设计轴与状态对比 | 源码优先、必要时浏览器复核；其他页面与 Components 分流，组件按九项渐进检查并用编号矩阵报告；组件 Usage 聚焦 UI/UX 选择，开发接入说明归开发契约；语义复核默认实例、稳定部位与调用方效果归属；对照设计默认值与运行时默认值；设计属性名固定使用小写英文，Playground 和 Properties 示例固定使用英文；通用示例使用 Text、Placeholder 图标、默认 Avatar 占位和 😀 Emoji，描述角色可用 Description；Interactive Demo 默认省略，仅保留需要独立呈现的核心行为；视觉比较归 Properties，常规交互归 Playground；任意自定义插槽用 Content 加虚线占位，真实组合归场景 Example；核对目标单层 Bounds、宽度与排列、核心演示及 Restore 时机；Anatomy 区分部件身份与职责，组合属性归属实际职责所有者；Container 通常省略 Anatomy，组件自身有值得说明的可视构成时除外；Composition 先说明通用角色与约束，再用具体组合举例，仅在确有依赖时写为使用条件；完整案例在独立 Example 集中维护，已知相关案例通过 Relates 提供入口；已有文章关联复用 Relates 与 Announcement；组件 Panel 复用当地标准结构及文档版式；项目明确规定时 Internal 页面只显示一个 Playground；Playground 与 Properties 共享轴序、取值及依赖禁用。控件显示生效值，被动调整合并提示，恢复前提时还原原选择；Playground 默认状态须在默认背景下正常呈现，其他状态可用现有背景切换审阅；Reset 包含主题覆写；Section 链接使用路径路由与页内锚点；纯健壮性验证不默认进入正式 Gallery；复合展示不替代子级矩阵；Caption 仅含真实公开轴；共享默认禁用态集中展示，不重复列为组件设计轴，保留运行时 API；边界提示接入现有开关并验证两态；项目配置留在目标仓库；组件按纯容器、可分别搭配的不同部件或特化业务语义的顺序判定 Container／Composites／Foundations，并在新增组件或部件变化时复核 Docs 正文使用 technical-writing。 |
| [`aw-design-fake`](./aw-design-fake/) | `1.9.0` | 统一原型 fake 数据、源码展示、占位交互与尚未接后端的演示数据临时本地持久化，并初始化或同步 bundle | 真实契约优先；模拟持久化统一注册、作用域隔离、读写受开关控制、显式重置并可替换后端；不治理真实接口缓存或单测 mock |
| [`aw-dumb-designer`](./aw-dumb-designer/) | `1.0.0` | 在 ADM（app-design-mock）快速搭建可点击的水平原型，方便评审者逐项核对入口、字段和操作结果 | 仅在明确要求先搭骨架时启用。新增或重做区域限用 Button、Input、InputArea、SheetBasic 和 Divider。标明未实现的交互，暂不做视觉精修 |
| [`aw-find-and-port-ui-component`](./aw-find-and-port-ui-component/) | `2.3.3` | 从 Base UI 与其他 React 来源（含 Lobe UI）发现、比较具体组件，并适配为 Base UI ＋ CSS Modules 实现 | 仅处理组件级意图；Find 核验准确源码与许可证后等待选择，Port 提前确认所需细节损失或新增依赖 |
| [`aw-canvas-design`](./aw-canvas-design/) | `1.25.0` | 在流程模式审查业务分支，或平铺真实页面、Dialog、Sheet 做比较，提供 canvas-kit、隔离预览与按用户判断组织的覆盖记录 | 当前视图全部自动挂载预览、不设数量上限，内存保存与恢复状态；可预览卡片在自身标题栏右上角新标签打开当前场景；独立夹具居中显示，可返回画布并定位原节点；复用项目能力和共享展示；卡片高度跟随真实内容，分离渲染视口与展示边界；加载、切换和重置保留已提交几何，目标内容和布局就绪才更新；流程按主流程/其他流程分组，主/子/分支异形图标，文件夹保留主入口；跨流程接续跳到目标流程并选中、聚焦对应节点；顶部放默认成功主路径，其下从最深分叉回排，每个分叉内先正常、后异常；平铺类型组下直接业务模块，一流程一行；可选组件状态平铺不混入操作弹窗，明确审阅弹窗自身时除外；Dialog 用法变化按需指导/审查；业务迁移须明确要求 |
| [`aw-blocks`](./aw-blocks/) | `0.2.2` | 为表单类区域（表单与按钮区、列表或卡片槽位）搭建积木舞台：真实组件预览、预设加 `custom` 弹窗编辑器、受语法约束的 Section 与单位拼装、命名间距变量，以及可复制给 AI 的变量化交接 | 规则只来自用户或项目规范，不自行发明；所有编辑经过同一道校验，整体单位只从专用入口添加；页面与编辑器共用同一渲染器；附带项目中立的 stage-kit 与 node 规则测试；不用于单组件属性或流程审查 |
| [`aw-temp-visual-design-review`](./aw-temp-visual-design-review/) | `1.0.0` | 试验性审查实际界面、截图或设计稿的构图、层级与视觉方向，给出画面依据及复查建议 | 仅点名时独立执行，只出报告，不修改界面，不接入主流程 |

## 依赖与校验

完整主流程使用 `aw-design-orchestrator`，也可独立调用各 Skill。画布审查与积木舞台可单独使用。各自输入与授权边界以 `SKILL.md` 为准；交互走查需要浏览器访问，研究可能需要网络访问。

其他设计支撑 Skill 与维护工具 `aw-meta-skill` 可从 [AaronSkill](https://github.com/AaronXu-Lab/AaronSkill) 按需安装。维护 Skill 时也使用基础 `skill-creator` 校验器。

[AaronUI-Web 知识 MCP](https://github.com/AaronXu-Lab/AaronUI-Web/tree/main/mcp) 手动启动，以当前 `search`、`list_documents` 和 `get_document({type,id,sections})` 发现并选读组件章节；通用 Example 发现/读取使用 `list_examples` 和 `get_example`，参数以当前服务 schema 为准。默认 Streamable HTTP 端点为 `http://127.0.0.1:7331/mcp`，端口可用 `MCP_PORT` 修改。在该仓库执行 `npm ci --prefix mcp` 安装依赖，再执行 `npm --prefix mcp start`，按服务文档配置宿主 MCP 客户端。无需云端服务、自动启动或外部设计生成器。

塑形只指明方向并补足空白，简单明确任务不新增确认关口。用户真正明确的要求优先，其次默认采用匹配 Example 的明确规则和结构，AI 提案不能覆盖。guidance 回校简报并记录决定来源与差异。按当前 MCP 契约区分无规则与规则证据缺失/不可读；未完成规则读取保持待验证。


规范覆盖与 Example 参考以当前服务目录为准。完整组件 guidance / audit 中，advisor 读完整分页目录后选择相关实现；没有明显候选时，读完任务组件范围内的全部实现才判定无适用参考。未通过移植验证的源码仍可参考，直接移植需独立证据。匹配 Example 后默认沿用其结构与组件组合，只按用户需求和适用规范调整；`source-reference` 仅表示需要适配依赖，不代表需要重新设计。实现或修复完成后，按适用维度对照原 Example 的实际渲染，无差异也保留证据。逐项说明差异的对齐、用户明确要求或有效业务保留依据、或证据缺口；仅公开 API 支持不足以支持偏离。无法对照时标记待验证。精确 API/行为来自当前 TypeScript 源码。不支持的资源类型记为未覆盖；来源不可用、正文无效或证据缺失仍为待验证。Skill 不保存组件规则副本，也不回退旧 checker。旧包的整个 `references/components/` 目录与静态索引已移出当前包，Git 历史保留原文；Example 可读取不代表独立规范已覆盖。当前源项目 MCP 4.1 支持 Component、Doc、Style、Scenario 发现，包括 Wording Docs 与显式 `core-rules`；关联入口须另行读取。公开响应为文本中的直接 JSON，不含 `ok/data`、revision 或 `expectedRevision`。调用以部署工具 schema 为准，源码核对不等于运行服务验证。响应和引用字段见 [访问契约](./aw-component-advisor/references/knowledge-access.md)。

```bash
python3 /path/to/skill-creator/scripts/quick_validate.py ./<skill-name>
python3 /path/to/aw-meta-skill/scripts/validate_aw_skill.py ./<skill-name>
```

最初从 [AaronSkill 提交 0f430b6](https://github.com/AaronXu-Lab/AaronSkill/tree/0f430b6) 迁入，更早的历史保留在原仓库；活跃设计 Skill 在此维护。用户产品验收与 Skill 结构校验、工程检查分别记录。
