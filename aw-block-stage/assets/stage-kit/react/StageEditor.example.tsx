/*
 * Editor window skeleton: header (preset, sync status, Save), structure tree, canvas (toolbar, real-component
 * preview, variable chips) and a properties panel that follows the focus. Plain HTML stands in for controls:
 * replace each with the project's design-system component (Button, Menu, Dropdown, Switch, Tooltip) and keep the
 * behavior. Copy is injected; nothing here is product text.
 * 编辑器窗口骨架：顶栏（预设、同步状态、保存）、结构树、画布（工具栏、真实组件预览、变量标签）以及跟随焦点的属性面板。
 * 控件暂用原生 HTML：逐个换成项目设计系统组件（Button、Menu、Dropdown、Switch、Tooltip），保留行为。文案由外部注入，这里没有产品文案。
 */
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import {
  childPath, createNode, elementKey, findNode, findParent, groupBlock, groupSelection, insertAfter, insertInside, isLive,
  moveNode, parseElementKey, removeSelection, shapeOf, ungroupBlock, ungroupNode, updateNode, type StageNode,
} from '../core/tree.ts'
import { addBlock, editBlock, presetOf, typeOf, structureText, type Grammar } from '../core/grammar.ts'
import { connectEditor } from '../core/channel.ts'
import type { StageStore } from '../core/store.ts'
import { StageStack } from './StageStack.tsx'
import { isAdditive, useEditorKeys, usePreviewDrag, useStage, useToolbarDensity } from './hooks.ts'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyGrammar = Grammar<any, any, any, any, any>

export interface StageEditorProps<N extends StageNode, S> {
  stage: string
  grammar: AnyGrammar
  store: StageStore<N, string, S>
  presets: Record<string, () => N>
  /** Ordinary element items, added inside the focus. / 普通元素添加项，放进焦点内部。 */
  items: readonly string[]
  /** Composite items, each added whole; key is the composite type. / 复合件添加项，每项整体添加；key 是复合类型。 */
  composites: readonly string[]
  /** Text for every key: items, block reasons, types, labels. Missing keys show the key itself. / 所有 key 的文案：添加项、阻止原因、类型、标签。缺失时显示 key 本身。 */
  copy: Record<string, string>
  locale: string
  renderElement: (element: string, node: N) => ReactNode
  renderDivider: (node: N) => ReactNode
  renderLead?: (label: string, node: N) => ReactNode
  /** Settings of the focused Section or element, as project controls. / 焦点 Section 或元素的设置，使用项目控件。 */
  renderProperties: (focus: { node: N; element?: number; change: (update: (node: N) => N) => void; blocked: (update: (node: N) => N) => string | null }) => ReactNode
}

export function StageEditor<N extends StageNode, S>(props: StageEditorProps<N, S>) {
  const { grammar, store, copy } = props
  const t = (key: string) => copy[key] ?? key
  const { variables } = useStage(store)
  const [root, setRoot] = useState<N | null>(null)
  const [history, setHistory] = useState<N[]>([])
  const [connected, setConnected] = useState(true)
  // Node ids and element keys; the last one is the focus. / 节点 id 与元素 key；最后一项为焦点。
  const [selection, setSelection] = useState<string[]>([])
  const toolbar = useToolbarDensity(props.locale)
  const drag = usePreviewDrag()
  const link = useRef<ReturnType<typeof connectEditor<N>> | null>(null)
  const sent = useRef('')
  const load = (next: N) => { setRoot(next); setSelection([next.id]) }

  // Ask the opener for the tree; without an answer, edit the shared cache and say changes cannot reach the page.
  // 向打开者请求树；没有回应时编辑共享缓存，并提示修改无法同步到原页面。
  useEffect(() => {
    link.current = connectEditor<N>(props.stage, {
      onState: tree => { sent.current = shapeOf(tree); load(tree) },
      onOffline: () => { setConnected(false); setRoot(current => current ?? store.get().tree); setSelection(current => current.length ? current : [store.get().tree.id]) },
    })
    return () => link.current?.dispose()
  }, [props.stage, store])

  // Every edit syncs at once; the shape check avoids echoing back what the page just sent.
  // 每次修改立即同步；比较结构，避免把原页面刚发来的内容回传。
  useEffect(() => {
    if (!root) return
    if (!connected) return store.update(current => ({ ...current, tree: root }))
    const shape = shapeOf(root)
    if (shape === sent.current) return
    sent.current = shape
    if (!link.current?.send(root)) setConnected(false)
  }, [root, connected, store])

  const keyActions = useRef<Record<'remove' | 'undo' | 'group' | 'ungroup', () => void> | null>(null)
  useEditorKeys(keyActions)

  if (!root) return <main aria-busy="true" />

  /*
   * Every edit except adding a composite from its own item passes editBlock, so no path forms a composite or an
   * invalid mix implicitly. Controls call `blocked` first to disable themselves with the same reason.
   * 除从专用入口添加复合件外，所有编辑都经过 editBlock，任何路径都不会隐式拼出复合件或非法组合。控件先调用 `blocked`，用同一原因禁用自身。
   */
  const blocked = (next: N, allowNewComposites = false) => editBlock(grammar, root as never, next as never, { allowNewComposites })
  const commit = (next: N, allowNewComposites = false) => {
    if (next === root || blocked(next, allowNewComposites)) return false
    setHistory(past => [...past.slice(-49), root])
    setRoot(next)
    return true
  }
  const undo = () => { if (history.length) { setRoot(history[history.length - 1]); setHistory(history.slice(0, -1)) } }

  const keys = selection.filter(key => isLive(root, key))
  const focusKey = keys[keys.length - 1]
  const focusElement = focusKey ? parseElementKey(focusKey) : null
  const focus = (focusKey && findNode(root, focusElement ? focusElement.id : focusKey)) || root
  const up = focusElement ? focus.id : findParent(root, focus.id)?.id
  const pick = (key: string, additive: boolean) => additive
    ? setSelection(current => current.includes(key) ? current.filter(item => item !== key) : [...current.filter(item => item !== root.id), key])
    : setSelection([key])

  // A click selects the innermost Section; inside an already selected Section it drills into the element.
  // 单击选中最内层 Section；在已选 Section 中点击会深入选中元素。
  const previewKey = (target: Element, container: Element) => {
    if (!container.contains(target) || target.closest('[data-canvas-chrome]')) return null
    const element = target.closest<HTMLElement>('[data-element-key]')
    const nodeId = target.closest<HTMLElement>('[data-node-id]')?.dataset.nodeId ?? root.id
    const drill = element && keys.some(key => key === nodeId || parseElementKey(key)?.id === nodeId)
    return drill ? element.dataset.elementKey! : nodeId
  }
  const pickFromPreview = (event: MouseEvent) => {
    if (drag.suppressClick()) return
    const key = previewKey(event.target as Element, event.currentTarget)
    // Blank space selects the root alone, to review the whole. / 点击空白只选中根节点，便于查看整体。
    if (key) pick(key, isAdditive(event) && key !== root.id)
  }
  drag.handlers.current = {
    keyAt: previewKey,
    onDrop: (key, anchor, place) => { const [next, moved] = moveNode(root, key, anchor, place); if (commit(next)) setSelection([moved]) },
  }

  const section = (patch: Partial<N> = {}) => createNode(grammar.defaultProps(), patch) as N
  // Each add is computed first, so its button can be disabled with the same reason the commit would give.
  // 每个添加操作先算出结果，按钮可以用提交时相同的原因禁用。
  const sectionNode = section(), dividerNode = section({ kind: 'divider' } as Partial<N>)
  const afterResult = (node: N) => insertAfter(root, focus.id, node)
  const addAfter = (node: N) => { if (commit(afterResult(node))) setSelection([node.id]) }
  const addInside = (item: string) => commit(updateNode(root, focus.id, node => ({ ...node, elements: [...node.elements, grammar.createElement(item, node)] })))
  // A composite fills an empty Section, nests in a Section of Sections, and otherwise follows the focus; it skips the composite guard by design.
  // 复合件填满空 Section，在包含 Section 的 Section 中嵌套，其余情况放在焦点之后；它按设计跳过复合件检查。
  const composite = (type: string) => {
    const node = section({ elements: grammar.composites[type]!() } as Partial<N>)
    const focusType = typeOf(grammar, focus as never)
    if (focusType === 'empty') return { node: focus as N, next: updateNode(root, focus.id, current => ({ ...current, elements: node.elements })) }
    return { node, next: focusType === 'group' ? insertInside(root, focus.id, node) : insertAfter(root, focus.id, node) }
  }
  const addComposite = (type: string) => { const { node, next } = composite(type); if (commit(next, true)) setSelection([node.id]) }
  const remove = () => { if (up && commit(removeSelection(root, keys))) setSelection([up]) }
  const groupNode = section()
  const grouped = groupBlock(root, keys) ? null : groupSelection(root, keys, groupNode)
  const groupReason = groupBlock(root, keys) ?? (grouped && blocked(grouped))
  const group = () => { if (!groupReason && grouped && commit(grouped)) setSelection([groupNode.id]) }
  const ungroupReason = ungroupBlock(root, keys)
  const ungroup = () => { if (!ungroupReason && commit(ungroupNode(root, keys[0]))) setSelection(findNode(root, keys[0])!.children.map(child => child.id)) }
  keyActions.current = { remove, undo, group, ungroup }

  const preset = presetOf(props.presets, root, shapeOf)
  const used = structureText(grammar, root as never).used
  const selected = new Set(keys)

  return <main data-stage-editor>
    <header>
      <label>{t('preset')}
        <select value={preset} onChange={event => { const make = props.presets[event.target.value]; if (make) { const next = make(); if (commit(next, true)) setSelection([next.id]) } }}>
          {Object.keys(props.presets).map(name => <option key={name} value={name}>{name}</option>)}
          <option value="custom" disabled>custom</option>
        </select>
      </label>
      {/* Without the page there is nowhere to sync to, so say so instead of failing silently. / 没有原页面就无处同步，明确提示而不是静默失败。 */}
      {!connected && <span role="status">{t('noOpener')}</span>}
      <button type="button" onClick={() => { if (!link.current?.send(root)) store.update(current => ({ ...current, tree: root })); window.close() }}>{t('save')}</button>
    </header>

    {/* The tree starts at the root's contents: the root is the canvas itself. / 结构树从根的内容开始：根就是画布本身。 */}
    <aside aria-label={t('structure')}>
      {root.children.map((child, index) => <TreeNode key={child.id} grammar={grammar} node={child as N} path={childPath(grammar.rootName, index, grammar.rootName)} selected={selected} onPick={pick} t={t} />)}
      <ElementRows node={root} selected={selected} onPick={pick} t={t} />
    </aside>

    <section ref={toolbar.canvasRef} aria-label={t('preview')} onClickCapture={pickFromPreview} onPointerDown={drag.onPointerDown}>
      <div ref={toolbar.toolbarRef} role="toolbar" data-canvas-chrome data-density={toolbar.density}>
        {/* Sections and Dividers go after the focus at the same level; nesting is the secondary action. / Section 与 Divider 加在焦点之后的同级；嵌套是次要操作。 */}
        <button type="button" disabled={Boolean(blocked(afterResult(sectionNode)))} title={t(blocked(afterResult(sectionNode)) ?? 'section')} onClick={() => addAfter(sectionNode)}>{t('section')}</button>
        <button type="button" disabled={Boolean(addBlock(grammar, focus as never, 'section'))} title={t(String(addBlock(grammar, focus as never, 'section') ?? 'addInside'))}
          onClick={() => { const node = section(); if (commit(insertInside(root, focus.id, node))) setSelection([node.id]) }}>{t('addInside')}</button>
        <button type="button" disabled={Boolean(blocked(afterResult(dividerNode)))} title={t(blocked(afterResult(dividerNode)) ?? 'divider')} onClick={() => addAfter(dividerNode)}>{t('divider')}</button>
        {props.items.map(item => { const reason = addBlock(grammar, focus as never, item); return <button key={item} type="button" disabled={Boolean(reason)} title={reason ? t(reason) : undefined} onClick={() => addInside(item)}>{t(item)}</button> })}
        {props.composites.map(type => { const reason = blocked(composite(type).next, true); return <button key={type} type="button" disabled={Boolean(reason)} title={t(reason ?? `${type}.description`)} onClick={() => addComposite(type)}>{t(type)}</button> })}
        <button type="button" disabled={Boolean(groupReason)} title={groupReason ? t(groupReason) : `${t('group')} ⌘G`} onClick={group}>{t('group')}</button>
        <button type="button" disabled={!up} title={`${t('remove')} ⌫`} onClick={remove}>{t('remove')}</button>
      </div>
      <StageStack grammar={grammar} root={root} values={variables} selected={selected} emptyLabel={<p>{t('empty')}</p>}
        renderElement={props.renderElement} renderDivider={props.renderDivider} renderLead={props.renderLead} />
      {/* Each variable in use once, with its value; explain its rule in a tooltip. / 每个用到的变量列一次并附取值；在提示中说明规则。 */}
      <ul data-canvas-chrome>{Object.keys(grammar.variables).filter(name => used.has(name)).map(name => <li key={name} title={t(`rule.${name}`)}>{name} <b>{variables[name]}</b></li>)}</ul>
    </section>

    <aside aria-label={t('properties')}>
      {focus === root && !focusElement ? <p>{t('selectHint')}</p> : props.renderProperties({
        node: focus as N, element: focusElement?.index,
        change: update => commit(updateNode(root, focus.id, update)),
        blocked: update => blocked(updateNode(root, focus.id, update)),
      })}
    </aside>
  </main>
}

function TreeNode({ grammar, node, path, selected, onPick, t }: { grammar: AnyGrammar; node: StageNode; path: string; selected: ReadonlySet<string>; onPick: (key: string, additive: boolean) => void; t: (key: string) => string }) {
  const type = typeOf(grammar, node as never)
  return <div>
    <button type="button" aria-pressed={selected.has(node.id)} title={t(`type.${type}`)} onClick={event => onPick(node.id, isAdditive(event))}>{type} <span>{path}</span></button>
    {node.children.map((child, index) => <TreeNode key={child.id} grammar={grammar} node={child} path={childPath(path, index, grammar.rootName)} selected={selected} onPick={onPick} t={t} />)}
    <ElementRows node={node} selected={selected} onPick={onPick} t={t} />
  </div>
}

function ElementRows({ node, selected, onPick, t }: { node: StageNode; selected: ReadonlySet<string>; onPick: (key: string, additive: boolean) => void; t: (key: string) => string }) {
  return <>{node.elements.map((element, index) => { const key = elementKey(node.id, index); return <button key={key} type="button" aria-pressed={selected.has(key)} onClick={event => onPick(key, isAdditive(event))}>{t(element)} {index + 1}</button> })}</>
}
