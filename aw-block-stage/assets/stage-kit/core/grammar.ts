/*
 * The grammar is the only project-specific part of the logic: which elements exist, which element mixes make a
 * valid Section type, which types are composites, and which spacing variable each gap uses. Everything else
 * (add, group, move, validation, layout steps, handoff) is derived here from it, so a rule is written once and
 * the same function disables a control, explains why, and validates an imported tree.
 * 语法是逻辑中唯一与项目相关的部分：有哪些元素、哪些元素组合构成合法的 Section 类型、哪些类型是复合件、每个间距用哪个变量。
 * 添加、打组、移动、校验、间距步骤与交接都在这里由它推导，因此每条规则只写一次，同一个函数既禁用控件、说明原因，也校验导入的树。
 */
import type { StageNode } from './tree.ts'

/** A gap is a named spacing variable, read at render time, or a per-Section setting value. / 间距是渲染时读取的命名变量，或 Section 级设置值。 */
export type Gap<V extends string> = { variable: V } | { value: number }
export type StructuralType = 'group' | 'empty' | 'divider'
export type Verdict<T extends string> = T | 'invalid'

export interface Grammar<E extends string, P, T extends string, V extends string, I extends string> {
  /** Name of the root in paths and the handoff, such as `Actions`. / 根在路径与交接中的名称，如 `Actions`。 */
  rootName: string
  defaultProps(): P
  /** Type of a Section that holds elements; `invalid` when the mix matches no type. / 容纳元素的 Section 的类型；组合不合法时为 `invalid`。 */
  typeOfElements(elements: readonly E[], props: P): Verdict<T>
  /*
   * Composite types are units such as a quick input (one unlabeled field bound to one CTA). They are added whole
   * from their own item and never formed by adding, grouping, moving or editing ordinary elements.
   * 复合类型是快速输入这类整体（一个无 Label 输入绑定一个 CTA）。只能从专用入口整体添加，不能经由添加、打组、移动或修改普通元素拼出来。
   */
  composites: Partial<Record<T, () => E[]>>
  /** The element an add item creates in `node`, such as Fill for the first button and Ghost after it. / 添加项在 `node` 中生成的元素，如第一个按钮为 Fill、之后为 Ghost。 */
  createElement(item: I, node: StageNode<E, P>): E
  /** Optional specific reason, checked before the generic result check. / 可选的具体原因，先于通用结果检查。 */
  elementBlock?(type: T, item: I, node: StageNode<E, P>): string | null
  innerGap(type: T, node: StageNode<E, P>): Gap<V>
  /** A row drawn above the elements, such as a consent checkbox. / 画在元素上方的一行，如勾选协议。 */
  lead?(type: T, node: StageNode<E, P>): { label: string; gap: Gap<V> } | null
  /** Gap between two visible siblings inside `parent`. / `parent` 中两个可见同级之间的间距。 */
  siblingGap(above: StageNode<E, P>, below: StageNode<E, P>, parent: StageNode<E, P>): V
  /** Direction a Section of Sections stacks in; column when omitted. / 包含子 Section 的 Section 的排列方向；省略时为纵向。 */
  axis?(node: StageNode<E, P>): 'column' | 'row'
  elementLabel(element: E): string
  /** Canonical order and default values of the spacing variables. / 间距变量的规范顺序与默认值。 */
  variables: Record<V, number>
}
// A grammar with its type parameters erased, for the generic helpers. / 擦除类型参数的语法，供通用函数使用。
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyGrammar = Grammar<any, any, any, any, any>
type NodeOf<G> = G extends Grammar<infer E, infer P, string, string, string> ? StageNode<E, P> : never

export function typeOf<G extends AnyGrammar>(grammar: G, node: NodeOf<G>): Verdict<string> | StructuralType {
  if (node.kind === 'divider') return 'divider'
  if (node.children.length) return 'group'
  if (!node.elements.length) return 'empty'
  return grammar.typeOfElements(node.elements, node.props)
}
const isComposite = (grammar: AnyGrammar, type: string) => type in grammar.composites

/** Generic block reasons; a grammar may add its own through `elementBlock`. / 通用阻止原因；语法可通过 `elementBlock` 补充自己的原因。 */
export type AddBlock = 'divider' | 'hasElements' | 'hasChildren' | 'compositeFull' | 'formsComposite' | 'invalid'

/** Why `item` cannot go into `node`, or null. `section` nests a child Section. / `item` 不能放入 `node` 的原因；可以时为 null。`section` 表示嵌套子 Section。 */
export function addBlock<G extends AnyGrammar>(grammar: G, node: NodeOf<G>, item: string): AddBlock | string | null {
  const type = typeOf(grammar, node)
  if (type === 'divider') return 'divider'
  if (item === 'section') return type === 'empty' || type === 'group' ? null : 'hasElements'
  if (type === 'group') return 'hasChildren'
  if (isComposite(grammar, type)) return 'compositeFull'
  if (type !== 'empty' && type !== 'invalid') { const reason = grammar.elementBlock?.(type, item, node); if (reason) return reason }
  const next = grammar.typeOfElements([...node.elements, grammar.createElement(item, node)], node.props)
  if (next === 'invalid') return 'invalid'
  return isComposite(grammar, next) ? 'formsComposite' : null
}

/** Every node that breaks the grammar: elements next to children, or an element mix that is no type. / 所有违反语法的节点：元素与子项混放，或元素组合不构成任何类型。 */
export function validate<G extends AnyGrammar>(grammar: G, root: NodeOf<G>): { id: string; reason: 'mixed' | 'invalid' | 'dividerContent' }[] {
  const issues: { id: string; reason: 'mixed' | 'invalid' | 'dividerContent' }[] = []
  const walk = (node: NodeOf<G>) => {
    if (node.kind === 'divider' && (node.children.length || node.elements.length)) issues.push({ id: node.id, reason: 'dividerContent' })
    else if (node.children.length && node.elements.length) issues.push({ id: node.id, reason: 'mixed' })
    else if (typeOf(grammar, node) === 'invalid') issues.push({ id: node.id, reason: 'invalid' })
    node.children.forEach(child => walk(child as NodeOf<G>))
  }
  walk(root)
  return issues
}

const compositeIds = (grammar: AnyGrammar, root: StageNode) => {
  const ids = new Set<string>()
  const walk = (node: StageNode) => { if (isComposite(grammar, typeOf(grammar, node as never))) ids.add(node.id); node.children.forEach(walk) }
  walk(root)
  return ids
}

/*
 * Guard for every edit other than adding a composite from its own item: the result must validate, and no node may
 * become a composite that was not one before. This closes the paths that would form a composite implicitly: grouping
 * part of a Section, reordering, or toggling an element property.
 * 除从专用入口添加复合件外，所有编辑都经过这道检查：结果必须通过校验，且不能有原本不是复合件的节点变成复合件。
 * 这样堵住了隐式拼出复合件的路径：对 Section 部分元素打组、调整顺序或切换元素属性。
 */
export function editBlock<G extends AnyGrammar>(grammar: G, before: NodeOf<G>, after: NodeOf<G>, options: { allowNewComposites?: boolean } = {}): 'invalid' | 'formsComposite' | null {
  if (validate(grammar, after).length) return 'invalid'
  // Adding a composite from its own item, or applying a preset, may introduce composites; validation still applies.
  // 从专用入口添加复合件或套用预设时可以引入复合件，但校验照常执行。
  if (options.allowNewComposites) return null
  const existing = compositeIds(grammar, before)
  for (const id of compositeIds(grammar, after)) if (!existing.has(id)) return 'formsComposite'
  return null
}

export const gapPx = <V extends string>(gap: Gap<V>, values: Record<V, number>) => 'variable' in gap ? values[gap.variable] : gap.value
const gapName = <V extends string>(gap: Gap<V>, use: (name: V) => V) => 'variable' in gap ? use(gap.variable) : String(gap.value)

const hasContent = (node: StageNode): boolean => node.kind === 'divider' ? false : node.children.length ? node.children.some(hasContent) : node.elements.length > 0
/** Outside the editor, empty Sections disappear and a Divider shows only between visible Sections. / 编辑器外，空 Section 不显示；Divider 只在可见 Section 之间显示。 */
export function visibleChildren<N extends StageNode>(node: N): N[] {
  const children = (node.children as N[]).filter(child => child.kind === 'divider' || hasContent(child))
  return children.filter((child, index) => child.kind !== 'divider' || (children[index - 1]?.kind === 'section' && children.slice(index + 1).some(c => c.kind === 'section')))
}

/*
 * The handoff structure: one indented outline with every gap written in place as a variable name, so the reader
 * gets layout and spacing together. Empty Sections are left out. Notation: `(gap …)` is the gap inside a Section,
 * `↕ name` / `↔ name` the gap between stacked / side-by-side Sections.
 * 交接结构：一份缩进大纲，每个间距在原位写成变量名，读者一次拿到排版与间距。空 Section 不输出。
 * 记法：`(gap …)` 是 Section 内部间距，`↕ name` / `↔ name` 是纵向 / 横向排列的 Section 之间的间距。
 */
export function structureText<G extends AnyGrammar>(grammar: G, root: NodeOf<G>): { text: string; used: Set<string> } {
  const lines: string[] = []
  const used = new Set<string>()
  const use = (name: string) => { used.add(name); return name }
  const walk = (node: NodeOf<G>, depth: number) => {
    const indent = '  '.repeat(depth)
    if (node.kind === 'divider') return void lines.push(`${indent}divider`)
    if (node.children.length || !node.elements.length) {
      const row = grammar.axis?.(node) === 'row'
      lines.push(`${indent}${depth ? 'section' : grammar.rootName}${row ? ' row' : ''}`)
      const children = visibleChildren(node)
      children.forEach((child, index) => {
        if (index > 0) lines.push(`${indent}  ${row ? '↔' : '↕'} ${use(grammar.siblingGap(children[index - 1], child, node))}`)
        walk(child, depth + 1)
      })
      return
    }
    const type = typeOf(grammar, node)
    const lead = grammar.lead?.(type, node)
    const notes = [
      ...(node.elements.length > 1 ? [`gap ${gapName(grammar.innerGap(type, node), use)}`] : []),
      ...(lead ? [`${lead.label} ${gapName(lead.gap, use)} above`] : []),
    ]
    lines.push(`${indent}${type}${notes.length ? ` (${notes.join(', ')})` : ''}: ${node.elements.map(element => grammar.elementLabel(element)).join(', ')}`)
  }
  if (hasContent(root)) walk(root, 0)
  return { text: lines.join('\n'), used }
}

/** The preset a tree matches by id-free shape, or `custom`. / 按去掉 id 的结构匹配预设；不匹配时为 `custom`。 */
export function presetOf<K extends string>(presets: Record<K, () => StageNode>, root: StageNode, shape: (node: StageNode) => string): K | 'custom' {
  const target = shape(root)
  return (Object.keys(presets) as K[]).find(name => shape(presets[name]()) === target) ?? 'custom'
}

export interface HandoffInput {
  title: string
  /** Label and URL of the page the stage lives on. / 舞台所在页面的标签与网址。 */
  reference: { label: string; url: string }
  /** Notes such as the notation legend, safe areas, and the variable reuse rule. / 记法说明、安全区域、变量复用规则等说明。 */
  notes: string[]
  /** Design properties by canonical name. / 使用规范名称的设计属性。 */
  settings: Record<string, string | number | boolean>
  /** Current values in canonical order; only `used` ones are written. / 按规范顺序的当前取值；只输出 `used` 中的变量。 */
  variables: Record<string, number>
  used: ReadonlySet<string>
  structure: string
}

/*
 * Markdown handoff: title, a quote with the reference and notes, a rule, then one text block in three parts:
 * properties, the variables in use (each value stated once), and the structure written in variable names.
 * Markdown 交接：标题、含参考网址与说明的引用块、分隔线，然后一个文本块分三部分：属性、用到的变量（每个取值只出现一次）、用变量名书写的结构。
 */
export function handoffMarkdown(input: HandoffInput) {
  const lines = (entries: [string, unknown][]) => entries.map(([name, value]) => `${name}: ${value}`).join('\n')
  const parts = [
    lines(Object.entries(input.settings)),
    lines(Object.entries(input.variables).filter(([name]) => input.used.has(name))),
    input.structure,
  ].filter(Boolean)
  return [
    `# ${input.title}`,
    [`${input.reference.label}${input.reference.url}`, ...input.notes].map(line => `> ${line}`).join('\n'),
    '---',
    `\`\`\`text\n${parts.join('\n\n')}\n\`\`\``,
  ].join('\n\n')
}
