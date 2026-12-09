/*
 * Example grammar: the slots of a list item or card row. The root lays its Sections out side by side
 * (leading media, text, trailing actions); nested Sections stack. It shows that the same tree, rules and
 * handoff cover content slots, not only forms. Values are samples.
 * 示例语法：列表项或卡片行的槽位。根节点横向排列各 Section（前置媒体、文本、后置操作），嵌套 Section 纵向堆叠。
 * 说明同一套树、规则与交接也适用于内容槽位，而不只是表单。数值只是样例。
 */
import { createNode, type StageNode } from '../core/tree.ts'
import type { Grammar } from '../core/grammar.ts'

export type SlotElement = 'avatar' | 'icon' | 'title' | 'description' | 'meta' | 'button' | 'icon-button'
export interface SlotProps { axis: 'row' | 'column' }
export type SlotType = 'media' | 'text' | 'actions'
export type SlotVariable = 'slot-gap' | 'stack-gap' | 'text-gap' | 'action-gap' | 'divider-gap'
export type SlotItem = SlotElement
export type SlotNode = StageNode<SlotElement, SlotProps>

const isAction = (element: SlotElement) => element === 'button' || element === 'icon-button'

export const listItem: Grammar<SlotElement, SlotProps, SlotType, SlotVariable, SlotItem> = {
  rootName: 'Item',
  defaultProps: () => ({ axis: 'column' }),
  typeOfElements(elements) {
    // Media is a single avatar or icon; text starts with one title; actions hold only actions.
    // 媒体是单个头像或图标；文本以唯一的标题开头；操作区只放操作。
    if (elements.length === 1 && (elements[0] === 'avatar' || elements[0] === 'icon')) return 'media'
    if (elements[0] === 'title' && elements.slice(1).every(element => element === 'description' || element === 'meta')) return 'text'
    if (elements.every(isAction)) return 'actions'
    return 'invalid'
  },
  composites: {},
  createElement: item => item,
  innerGap: type => type === 'text' ? { variable: 'text-gap' } : type === 'actions' ? { variable: 'action-gap' } : { value: 0 },
  siblingGap: (above, below, parent) => above.kind === 'divider' || below.kind === 'divider' ? 'divider-gap' : parent.props.axis === 'row' ? 'slot-gap' : 'stack-gap',
  axis: node => node.props.axis,
  elementLabel: element => element,
  variables: { 'slot-gap': 12, 'stack-gap': 8, 'text-gap': 4, 'action-gap': 8, 'divider-gap': 12 },
}

const section = (patch: Partial<SlotNode> = {}): SlotNode => createNode<SlotElement, SlotProps>(listItem.defaultProps(), patch)
export const listPresets = {
  standard: () => section({ props: { axis: 'row' }, children: [section({ elements: ['avatar'] }), section({ elements: ['title', 'description'] }), section({ elements: ['icon-button'] })] }),
  textOnly: () => section({ props: { axis: 'row' }, children: [section({ elements: ['title', 'meta'] })] }),
}
