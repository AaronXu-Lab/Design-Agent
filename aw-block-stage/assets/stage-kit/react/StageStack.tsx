/*
 * One renderer for the page preview and the editor canvas, so what is assembled is exactly what is shown.
 * Elements are drawn by the project's real components through `renderElement`; every gap comes from the grammar
 * and the current variable values at render time. In the editor (`selected` given) empty Sections stay visible and
 * selectable; elsewhere they and dangling Dividers disappear.
 * 页面预览与编辑器画布共用一个渲染器，拼的就是看到的。元素经由 `renderElement` 使用项目真实组件绘制；
 * 每个间距在渲染时由语法与当前变量值决定。编辑器中（传入 `selected`）空 Section 保持可见、可选；其他地方空 Section 与悬空 Divider 不显示。
 */
import type { CSSProperties, ReactNode } from 'react'
import { childPath, elementKey, type StageNode } from '../core/tree.ts'
import { gapPx, typeOf, visibleChildren, type Grammar } from '../core/grammar.ts'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyGrammar = Grammar<any, any, any, any, any>

export interface StageStackProps<N extends StageNode> {
  grammar: AnyGrammar
  root: N
  values: Record<string, number>
  renderElement: (element: N['elements'][number], node: N) => ReactNode
  renderDivider: (node: N) => ReactNode
  renderLead?: (label: string, node: N) => ReactNode
  /** Shown inside an empty Section while editing. / 编辑时显示在空 Section 中。 */
  emptyLabel?: ReactNode
  /** Selected node ids and element keys; present only in the editor. / 已选节点 id 与元素 key；仅编辑器提供。 */
  selected?: ReadonlySet<string>
  className?: string
}

export function StageStack<N extends StageNode>(props: StageStackProps<N>) {
  return <div className={props.className} data-stage-root><Node {...props} node={props.root} path={props.grammar.rootName} /></div>
}

function Node<N extends StageNode>(props: StageStackProps<N> & { node: N; path: string }) {
  const { grammar, node, path, values, selected } = props
  const editing = selected !== undefined
  const isRoot = path === grammar.rootName
  const type = typeOf(grammar, node as never)
  const common = {
    'data-node-id': node.id,
    'data-node-type': type,
    'data-node-path': path,
    // The root is the whole canvas, so selecting it draws no frame. / 根节点就是整个画布，选中时不画框。
    'data-selected': !isRoot && selected?.has(node.id) ? '' : undefined,
    'data-editable': editing && !isRoot ? '' : undefined,
  }
  if (node.kind === 'divider') return <div {...common}>{props.renderDivider(node)}</div>
  if (node.children.length || !node.elements.length) {
    const children = (editing ? node.children : visibleChildren(node)) as N[]
    const row = grammar.axis?.(node) === 'row'
    const stack: CSSProperties = { display: 'flex', flexDirection: row ? 'row' : 'column' }
    return <div {...common} data-axis={row ? 'row' : 'column'} style={stack}>
      {children.map((child, index) => {
        const gap = index === 0 ? 0 : values[grammar.siblingGap(children[index - 1], child, node)]
        return <div key={child.id} data-stage-item style={row ? { marginLeft: gap } : { marginTop: gap }}>
          <Node {...props} node={child} path={childPath(path, node.children.indexOf(child), grammar.rootName)} />
        </div>
      })}
      {editing && children.length === 0 && props.emptyLabel}
    </div>
  }
  const inner = gapPx(grammar.innerGap(type, node), values)
  const lead = grammar.lead?.(type, node)
  return <div {...common} style={{ display: 'flex', flexDirection: 'column' }}>
    {lead && props.renderLead && <div data-stage-lead>{props.renderLead(lead.label, node)}</div>}
    {node.elements.map((element, index) => {
      const key = elementKey(node.id, index)
      const gap = index === 0 ? (lead ? gapPx(lead.gap, values) : 0) : inner
      return <div key={index} data-stage-item data-element-key={key} data-selected={selected?.has(key) ? '' : undefined} style={{ marginTop: gap }}>
        {props.renderElement(element, node)}
      </div>
    })}
  </div>
}
