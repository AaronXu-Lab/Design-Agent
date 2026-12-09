/*
 * Block tree: Sections hold either child Sections and Dividers, or elements, never both. Keeping the two
 * apart makes every rule local to one node: a Section's type is inferred from what it holds and decides its
 * inner gap, while the gap between siblings depends only on the two siblings.
 * 积木树：Section 要么容纳子 Section 与 Divider，要么容纳元素，二者不混放。这样每条规则只看一个节点：
 * Section 的类型由内容推断并决定内部间距，同级之间的间距只取决于相邻两项。
 *
 * Pure functions only: no React, no DOM, so the rules run in node tests and in import validation alike.
 * 只有纯函数：不依赖 React 与 DOM，规则在 node 测试和导入校验中同样可用。
 */

export type NodeKind = 'section' | 'divider'

/** `E` is the element token (for example `field-bare` or `button-fill`); `P` holds per-Section settings. / `E` 是元素标记（如 `field-bare`、`button-fill`）；`P` 是 Section 级设置。 */
export interface StageNode<E extends string = string, P = Record<string, unknown>> {
  id: string
  kind: NodeKind
  props: P
  children: StageNode<E, P>[]
  elements: E[]
}

// Ids must stay unique across the host page and the editor window, which build trees independently.
// 原页面与编辑器窗口各自建树，id 需在两者之间保持唯一。
export const newId = () => `node-${Math.random().toString(36).slice(2, 10)}`

export function createNode<E extends string, P>(props: P, patch: Partial<StageNode<E, P>> = {}): StageNode<E, P> {
  return { id: newId(), kind: 'section', props, children: [], elements: [], ...patch }
}

/** An element is addressed as `sectionId#index`; its key follows its position. / 元素以 `sectionId#index` 寻址，key 随位置变化。 */
export const elementKey = (sectionId: string, index: number) => `${sectionId}#${index}`
export const parseElementKey = (key: string) => {
  const [id, index] = key.split('#')
  return index === undefined ? null : { id, index: Number(index) }
}

/** Shape without ids, to compare a tree with presets or skip echoing an unchanged tree. / 去掉 id 的结构，用于与预设比较，或跳过未变化的回传。 */
export const shapeOf = (node: StageNode): string =>
  JSON.stringify([node.kind, node.props, node.elements, node.children.map(shapeOf)])

export function findNode<N extends StageNode>(root: N, id: string): N | undefined {
  if (root.id === id) return root
  for (const child of root.children as N[]) { const found = findNode(child, id); if (found) return found }
}
export function findParent<N extends StageNode>(root: N, id: string): N | undefined {
  if (root.children.some(child => child.id === id)) return root
  for (const child of root.children as N[]) { const found = findParent(child, id); if (found) return found }
}
/** Whether a selection key still points at a node or an element. / 选择 key 是否仍指向节点或元素。 */
export function isLive(root: StageNode, key: string) {
  const element = parseElementKey(key)
  return element ? findNode(root, element.id)?.elements[element.index] !== undefined : findNode(root, key) !== undefined
}

/** Applies `update` to the node with `id`; returning null removes it (the root cannot be removed). / 对指定节点应用更新；返回 null 即删除（根节点不可删除）。 */
export function updateNode<N extends StageNode>(root: N, id: string, update: (node: N) => N | null): N {
  if (root.id === id) return update(root) ?? root
  return { ...root, children: (root.children as N[]).flatMap(child => {
    if (child.id !== id) return [updateNode(child, id, update)]
    const next = update(child)
    return next ? [next] : []
  }) }
}

/** Inserts right after the target at the same level; the root receives it as its last child. / 插在目标之后的同级；目标为根时追加为最后一个子项。 */
export function insertAfter<N extends StageNode>(root: N, targetId: string, node: N): N {
  const parent = findParent(root, targetId)
  if (!parent) return { ...root, children: [...root.children, node] }
  return updateNode(root, parent.id, group => {
    const index = group.children.findIndex(child => child.id === targetId)
    return { ...group, children: [...group.children.slice(0, index + 1), node, ...group.children.slice(index + 1)] }
  })
}
export function insertInside<N extends StageNode>(root: N, targetId: string, node: N): N {
  return updateNode(root, targetId, section => ({ ...section, children: [...section.children, node] }))
}

/*
 * Drag reorders among siblings only: a Section within its parent, an element within its Section.
 * Returns the new tree and the moved item's key (element keys follow their index).
 * 拖动只在同级之间排序：Section 在父级内，元素在所属 Section 内。返回新树与移动后该项的 key（元素 key 随序号变化）。
 */
export function moveNode<N extends StageNode>(root: N, key: string, anchor: string, place: 'before' | 'after'): [N, string] {
  const from = parseElementKey(key), to = parseElementKey(anchor)
  if (from && to) {
    if (from.id !== to.id || from.index === to.index) return [root, key]
    const target = to.index - (to.index > from.index ? 1 : 0) + (place === 'after' ? 1 : 0)
    return [updateNode(root, from.id, section => {
      const elements = [...section.elements]
      const [item] = elements.splice(from.index, 1)
      elements.splice(target, 0, item)
      return { ...section, elements }
    }), elementKey(from.id, target)]
  }
  const parent = findParent(root, key)
  const dragged = parent?.children.find(child => child.id === key)
  if (from || to || !parent || !dragged || key === anchor || !parent.children.some(child => child.id === anchor)) return [root, key]
  return [updateNode(root, parent.id, section => {
    const children = section.children.filter(child => child.id !== key)
    children.splice(children.findIndex(child => child.id === anchor) + (place === 'after' ? 1 : 0), 0, dragged)
    return { ...section, children }
  }), key]
}

/*
 * Grouping. Sibling nodes are wrapped in a new Section at the first one's position. Contiguous elements of one
 * Section split it into child Sections: the elements before, the selected ones, and the ones after.
 * 打组。同级节点包进新 Section，放在第一个节点的位置。同一 Section 的连续元素会把它拆成子 Section：之前、所选、之后。
 */
export type GroupBlock = 'empty' | 'mixed' | 'root' | 'parents' | 'gap' | 'whole' | null
export function groupBlock(root: StageNode, keys: readonly string[]): GroupBlock {
  if (!keys.length) return 'empty'
  const elements = keys.map(parseElementKey)
  if (elements.every(Boolean)) {
    const ids = new Set(elements.map(item => item!.id))
    if (ids.size > 1) return 'parents'
    const section = findNode(root, elements[0]!.id)
    const indexes = elements.map(item => item!.index).sort((a, b) => a - b)
    if (!section || indexes.some((value, i) => i > 0 && value !== indexes[i - 1] + 1)) return 'gap'
    return indexes.length === section.elements.length ? 'whole' : null
  }
  if (elements.some(Boolean)) return 'mixed'
  if (keys.includes(root.id)) return 'root'
  return new Set(keys.map(key => findParent(root, key)?.id)).size > 1 ? 'parents' : null
}

/**
 * `split` decides the props of each piece when a Section's elements are split; by default every piece keeps the
 * original props. / 拆分元素时由 `split` 决定每一部分的设置；默认每一部分沿用原设置。
 */
export function groupSelection<N extends StageNode>(root: N, keys: readonly string[], group: N,
  split: (props: N['props'], index: number) => N['props'] = props => props): N {
  const elements = keys.map(parseElementKey)
  if (elements.every(Boolean)) {
    const indexes = elements.map(item => item!.index).sort((a, b) => a - b)
    return updateNode(root, elements[0]!.id, section => {
      const first = indexes[0], last = indexes[indexes.length - 1]
      const before = section.elements.slice(0, first), after = section.elements.slice(last + 1)
      const pieces = [
        ...(before.length ? [{ ...group, id: newId(), elements: before }] : []),
        { ...group, elements: section.elements.slice(first, last + 1) },
        ...(after.length ? [{ ...group, id: newId(), elements: after }] : []),
      ].map((piece, index) => ({ ...piece, props: split(section.props, index) })) as N[]
      return { ...section, elements: [], children: pieces }
    })
  }
  const parent = findParent(root, keys[0])!
  return updateNode(root, parent.id, current => {
    const picked = current.children.filter(child => keys.includes(child.id))
    const at = current.children.findIndex(child => keys.includes(child.id))
    const rest = current.children.filter(child => !keys.includes(child.id))
    const insertAt = current.children.slice(0, at).filter(child => !keys.includes(child.id)).length
    return { ...current, children: [...rest.slice(0, insertAt), { ...group, children: picked }, ...rest.slice(insertAt)] }
  })
}

/** Ungrouping lifts a Section's children into its place; only a non-root Section holding Sections qualifies. / 解组把子项提升到原位；只适用于包含子 Section 的非根 Section。 */
export type UngroupBlock = 'single' | 'root' | 'noChildren' | null
export function ungroupBlock(root: StageNode, keys: readonly string[]): UngroupBlock {
  if (keys.length !== 1 || parseElementKey(keys[0])) return 'single'
  if (keys[0] === root.id) return 'root'
  return findNode(root, keys[0])?.children.length ? null : 'noChildren'
}
export function ungroupNode<N extends StageNode>(root: N, id: string): N {
  const parent = findParent(root, id), target = findNode(root, id)
  if (!parent || !target) return root
  return updateNode(root, parent.id, current => ({ ...current, children: current.children.flatMap(child => child.id === id ? target.children : [child]) }))
}

/** Removes nodes and elements together; element indexes are removed from the end first. / 同时移除节点与元素；元素从后往前删除。 */
export function removeSelection<N extends StageNode>(root: N, keys: readonly string[]): N {
  let next = root
  const elements = keys.map(parseElementKey).filter(Boolean).sort((a, b) => b!.index - a!.index)
  for (const item of elements) next = updateNode(next, item!.id, section => ({ ...section, elements: section.elements.filter((_, i) => i !== item!.index) }))
  for (const key of keys) if (!parseElementKey(key) && key !== root.id) next = updateNode(next, key, () => null)
  return next
}

/** Path labels such as `1.2`, used by the structure tree and the handoff. / `1.2` 这样的路径，用于结构树与交接内容。 */
export const childPath = (path: string, index: number, rootName: string) => path === rootName ? `${index + 1}` : `${path}.${index + 1}`
