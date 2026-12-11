# Design Agent

[中文](./README.zh-CN.md) · English

Nine active Skills for shaping UI/UX, guiding and auditing component use, building block stages for form-like layouts, and walking through real user tasks.

## Install

```bash
npx skills@latest add AaronXu-Lab/Design-Agent
npx skills@latest add AaronXu-Lab/Design-Agent --skill aw-design-orchestrator
```

For local symlinks, run `python3 link-skills.py`; use `--dry-run` to preview or `--target` to select a Skills directory. Existing conflicting entries are preserved.

## Skills

### Design agents

Design agents that make interface decisions, conduct reviews, and improve communication quality.

| Skill | Version | What it does | Key boundaries |
| --- | --- | --- | --- |
| [`aw-design-orchestrator`](./aw-design-orchestrator/) | `1.6.1` | Coordinates shaping, live component guidance, AaronUI-Web implementation, audits, task walkthrough, and wording review; offers standalone `/help` | Sequential orchestration, stage handoffs, human review, independent-session handoff and resumption; specialist methods and rules stay in their owning Skills; later changes revisit only affected stages |
| [`aw-design-shaping`](./aw-design-shaping/) | `1.7.0` | Shapes ideas, PRDs, and competitor references into an agreed UI/UX direction through focused questions, research, wireframes, and visual direction exploration | Wireframes and low-fidelity comparisons are displayed inline as HTML; host limitations are explained before fallback; direction and gap-filling only; explicit tasks proceed directly; AI proposals yield to matched Example rules; keeps decision sources and implementation status clear; hands off to component guidance without copying rules or automatically implementing production UI |
| [`aw-canvas-design`](./aw-canvas-design/) | `1.24.0` | Reviews business branches in flow mode or tiles real pages, Dialogs, and Sheets for comparison, using shared canvas-kit components, isolated previews, and explicit coverage organized by user decisions | Auto-mounts every preview in the current view with no count cap, with in-memory state restoration; each previewable card opens its current scene in a new tab from its header; reuses project capabilities and shared presentation code; card height follows real content with separate rendering and display bounds; loading, switching and resets retain committed geometry until target content and layout are ready; flow groups main/other tasks with typed main/subflow/branch entries and folders retaining the main entry; continuation links open the destination flow and select and center its exact node; flow layout keeps default success on top and arranges branches from the deepest fork back toward the entry, with secondary paths before exceptions at each fork; tiling uses type groups → business-module items, one related flow per row; optional component state tiles exclude operation dialogs unless the dialog itself is reviewed; Dialog use changes receive focused guidance/audit; business migration requires an explicit request |
| [`aw-block-stage`](./aw-block-stage/) | `0.2.0` | Builds a block stage for form-like areas (form and button regions, list or card slots): real-component preview, presets plus a `custom` popup editor, grammar-enforced assembly of container Sections and units, named spacing variables, and a copyable variable-based handoff for AI | Rules come from the user or project specs, never invented; every edit passes one validation gate, and whole units are added only from their own item; page and editor share one renderer; ships a project-neutral stage-kit with node-tested rules; not for single-component props or flow review |
| [`aw-component-advisor`](./aw-component-advisor/) | `1.7.0` | Guides AaronUI-Web component use before implementation and audits existing use against the same live knowledge source | Task-scoped discovery and section reads for live component, related Doc and Gallery Example discovery, explicit rules and brief reconciliation; focused wording evidence with reuse and explicit gaps; method-only Skill, no rule copies or old Reference fallback; source code is the precise API authority; Mode-specific references load on demand; Dialog/Sheet motion hookup and immediate first-build checks; instance continuity and event-based evidence for entry, exit, reopening and target switching; reduced motion and static previews distinguished; uncovered and unverified work is not passed |
| [`aw-ux-info-redundancy-audit`](./aw-ux-info-redundancy-audit/) | `1.10.1` | Audits information value, semantic duplication, appropriate stage, and visual necessity | Reports evidence and minimal-change decisions before implementation; hands affected Dialog use to component audit without replacing information-value judgment |
| [`aw-flow-completeness-audit`](./aw-flow-completeness-audit/) | `1.3.0` | Audits steps, branches, transitions, handoffs, recovery, and observable outcomes, with evidence and minimal completion proposals | Prioritizes implemented interfaces; requires human review before approved fixes; updates existing briefs; Dialog use changes trigger focused component rechecks without replacing flow-result validation |
| [`aw-task-walkthrough`](./aw-task-walkthrough/) | `1.3.0` | Independently walks through user-selected tasks on interactive prototypes or working products to assess understanding, discoverability, burden, and outcomes | Fresh session; full PRD allowed, brief only supports planning; no component rules or prior audit preloading; real interaction and human review; reports problems without fixes by default |
| [`aw-wording-reviewer`](./aw-wording-reviewer/) | `0.19.0` | Reviews Simplified Chinese typography, terminology, data display, and microcopy | Reviews without editing by default; relevant project Wording articles override built-in defaults; Dialog title/CTA and component content semantics require focused component and related Wording Doc evidence; punctuation-only edits can skip retrieval; approved changes affecting Dialog use trigger focused audit; not for other languages or information architecture |

Use [`aw-design-orchestrator`](./aw-design-orchestrator/) as the workflow entry point; invoke it with `/help` for a standalone beginner guide.

Recommended sequence: shaping → `aw-component-advisor guidance` → current executor implements with real AaronUI-Web components and DESIGN.md → information redundancy audit → `aw-component-advisor audit` → flow completeness audit → human review and approved fixes → independent task walkthrough → human review and approved fixes → wording review. Guidance and audit use the same canonical document. Later changes affecting component use trigger focused rechecks; unchanged evidence is reused. Update the brief when approved changes affect key decisions. Wording retains its consistency rules, including necessary explanatory repetition; the first independent walkthrough does not preload rules, Example references or prior findings.

## Dependencies and validation

Use `aw-design-orchestrator` for the main workflow or invoke each Skill independently. Canvas review and block stages are available separately. Read each `SKILL.md` for its inputs and authorization boundaries. Browser access is required for interactive walkthroughs; research may require network access.

Design support Skills such as `aw-design-fake` remain in [AaronSkill](https://github.com/AaronXu-Lab/AaronSkill). Install them separately when needed; do not assume adjacent repository directories exist. Skill maintenance uses `aw-meta-skill` from AaronSkill and the base `skill-creator` validator.

The [AaronUI-Web knowledge MCP](https://github.com/AaronXu-Lab/AaronUI-Web/tree/main/mcp) is started manually and uses current discovery and section reads through `search`, `list_documents` and `get_document({type,id,sections})`; generic Example discovery/reads use `list_examples` and `get_example` according to the current service schema. The default Streamable HTTP endpoint is `http://127.0.0.1:7331/mcp` (`MCP_PORT` can change the port). In that repository, install dependencies with `npm ci --prefix mcp`, then run `npm --prefix mcp start`; configure the host's MCP client using its service documentation. No cloud service, autostart, or external design generator is required.

Shaping supplies direction and fills gaps only; explicit tasks proceed without an extra confirmation gate. Explicit user requirements take priority, followed by the matched Example’s explicit rules and structure; AI proposals cannot override them. Guidance reconciles the brief and records decision sources and differences. Rule absence must be distinguished from missing or unreadable evidence using the current MCP contract; unresolved rule reads stay unverified.


Specification coverage and Example references follow the current service catalog. For full component guidance/audit, the advisor reads the complete paginated Example directory, selects relevant implementations, and reads all implementations within the task’s component scope before concluding that no reference fits. Reference source remains useful even without transplant validation; portable reuse requires separate evidence. For a matching Example, retain its structure and component composition by default, adjusting only for user needs and applicable specifications. `source-reference` calls for dependency adaptation, not redesign. After implementation or fixes, compare applicable dimensions against the original Example’s actual rendering and record evidence even when no differences remain. Explain each difference’s alignment, explicit user or valid business basis for retention, or missing evidence; public API support alone does not justify deviation. Mark unavailable comparisons unverified. Current TypeScript source governs exact API/behavior. Unsupported resource types remain uncovered; unavailable sources, invalid documents, or missing evidence remain unverified. Skills do not retain component-rule copies or fall back to the old checker. Its entire former `references/components/` directory and static index have been removed from the current package and remain in Git history; Example availability does not imply independent specification coverage. Current source MCP 4.1 supports Component, Doc, Style and Scenario discovery, including Wording Docs and explicit `core-rules`; related entries require separate reads. Public responses are direct JSON in text content, without `ok/data`, revision or `expectedRevision`. Use the deployed tool schema; source inspection alone does not verify a running service. See the advisor's [access contract](./aw-component-advisor/references/knowledge-access.md) for response and citation fields.

```bash
python3 /path/to/skill-creator/scripts/quick_validate.py ./<skill-name>
python3 /path/to/aw-meta-skill/scripts/validate_aw_skill.py ./<skill-name>
```

Initially migrated from [AaronSkill commit 0f430b6](https://github.com/AaronXu-Lab/AaronSkill/tree/0f430b6); earlier history remains in the source repository. Active design Skills are maintained here. Human product acceptance is separate from structural Skill validation and engineering checks.
