/*
 * Example grammar: the slots of a list item or card row. The root lays its content out side by side; a nested
 * Section stacks (for example text over actions). Units are media (one avatar or icon), text (one title, then
 * descriptions or meta) and actions. It shows that the same tree, rules and handoff cover content slots, not only
 * forms. Values are samples.
 * 示例语法：列表项或卡片行的槽位。根节点横向排列内容；嵌套 Section 纵向堆叠（例如文本在上、操作在下）。单位有媒体（一个头像或图标）、
 * 文本（一个标题，其后为描述或元信息）与操作。说明同一套树、规则与交接也适用于内容槽位，而不只是表单。数值只是样例。
 */
import { createNode, type StageNode } from '../core/tree.ts'
import type { Grammar } from '../core/grammar.ts'

export type SlotElement = 'avatar' | 'icon' | 'title' | 'description' | 'meta' | 'button' | 'icon-button'
export interface SlotProps { axis: 'row' | 'column' }
export type SlotUnit = 'media' | 'text' | 'actions'
export type SlotVariable = 'slot-gap' | 'stack-gap' | 'text-gap' | 'action-gap' | 'divider-gap'
export type SlotItem = 'description' | 'meta' | 'button' | 'icon-button'
export type SlotNode = StageNode<SlotElement, SlotProps>

const isAction = (element: SlotElement) => element === 'button' || element === 'icon-button'

export const listItem: Grammar<SlotElement, SlotProps, SlotUnit, SlotVariable, SlotItem> = {
  rootName: 'Item',
  defaultProps: () => ({ axis: 'column' }),
  units: {
    // Media holds one avatar or icon, switched in properties; nothing is added inside. / 媒体只有一个头像或图标，在属性中切换；不能再添加。
    media: { accepts: [], initial: () => ['avatar'], allows: element => element === 'avatar' || element === 'icon', valid: elements => elements.length === 1 },
    text: { accepts: ['description', 'meta'], initial: () => ['title'], allows: element => element === 'title' || element === 'description' || element === 'meta',
      valid: elements => elements[0] === 'title' && !elements.slice(1).includes('title') },
    actions: { accepts: ['button', 'icon-button'], initial: () => ['icon-button'], allows: isAction },
  },
  createElement: item => item,
  innerGap: unit => unit.kind === 'text' ? { variable: 'text-gap' } : unit.kind === 'actions' ? { variable: 'action-gap' } : { value: 0 },
  siblingGap: (above, below, parent) => above.kind === 'divider' || below.kind === 'divider' ? 'divider-gap' : parent.props.axis === 'row' ? 'slot-gap' : 'stack-gap',
  axis: section => section.props.axis,
  elementLabel: element => element,
  variables: { 'slot-gap': 12, 'stack-gap': 8, 'text-gap': 4, 'action-gap': 8, 'divider-gap': 12 },
}

const node = (kind: string, patch: Partial<SlotNode> = {}): SlotNode => createNode<SlotElement, SlotProps>(listItem.defaultProps('section'), { kind, ...patch })
const row = (...children: SlotNode[]) => node('section', { props: { axis: 'row' }, children })
const unit = (kind: SlotUnit, ...elements: SlotElement[]) => node(kind, { elements })
export const listPresets = {
  standard: () => row(unit('media', 'avatar'), unit('text', 'title', 'description'), unit('actions', 'icon-button')),
  textOnly: () => row(unit('text', 'title', 'meta')),
  // Units and a nested Section mix in one row: media beside a stack of text over actions. / 单位与嵌套 Section 混放在一行：媒体旁边是文本在上、操作在下的堆叠。
  stacked: () => row(unit('media', 'icon'), node('section', { children: [unit('text', 'title', 'description'), unit('actions', 'button', 'button')] })),
}
