/*
 * Example grammar: the action area of a form-like card (sign-in, sign-up, settings). Sections hold fields or
 * buttons, never both, except the quick input composite: one unlabeled field bound to one Fill CTA.
 * Replace the gap rules and defaults with the project's own design rules; these values are only a sample.
 * 示例语法：表单类卡片（登录、注册、设置）的操作区。Section 只放输入或只放按钮，唯一例外是快速输入复合件：一个无 Label 输入绑定一个 Fill CTA。
 * 间距规则与默认值需换成项目自己的设计规则；这里的数值只是样例。
 */
import { createNode, type StageNode } from '../core/tree.ts'
import type { Grammar } from '../core/grammar.ts'

export const BUTTON_VARIANTS = ['fill', 'ghost', 'outline'] as const
export type ButtonVariant = typeof BUTTON_VARIANTS[number]
/** `-bare` marks a control without a Label; copy is always placeholder text, so only layout is compared. / `-bare` 表示无 Label 的控件；文案一律为占位文字，只比较排版。 */
export type FormElement = 'field' | 'field-bare' | 'select' | 'select-bare' | `button-${ButtonVariant}`
export interface FormProps {
  /** Buttons only: a consent row above the buttons. / 仅 Buttons：按钮上方的勾选协议行。 */
  consent: boolean
  /** Buttons only: a per-Section tier, not a variable. / 仅 Buttons：每个 Section 的档位，不是变量。 */
  buttonGap: 4 | 8
}
export type FormType = 'form' | 'quick' | 'buttons'
export type FormVariable = 'form-gap' | 'form-gap-compact' | 'quick-input-gap' | 'consent-gap' | 'section-gap' | 'divider-gap'
export type FormItem = 'field' | 'select' | 'button'
export type FormNode = StageNode<FormElement, FormProps>

export const isButton = (element: FormElement) => element.startsWith('button-')
export const isLabeled = (element: FormElement) => element === 'field' || element === 'select'

export const formActions: Grammar<FormElement, FormProps, FormType, FormVariable, FormItem> = {
  rootName: 'Actions',
  defaultProps: () => ({ consent: false, buttonGap: 4 }),
  typeOfElements(elements) {
    if (elements.every(element => !isButton(element))) return 'form'
    if (elements.length === 2 && !isButton(elements[0]) && !isLabeled(elements[0]) && elements[1] === 'button-fill') return 'quick'
    if (elements.every(isButton)) return 'buttons'
    return 'invalid'
  },
  composites: { quick: () => ['field-bare', 'button-fill'] },
  createElement: (item, node) => item === 'button' ? (node.elements.some(isButton) ? 'button-ghost' : 'button-fill') : item,
  // Specific reasons read better than the generic `formsComposite` / `invalid`. / 具体原因比通用的 `formsComposite` / `invalid` 更易懂。
  elementBlock: (type, item) => type === 'form' && item === 'button' ? 'buttonNeedsSection' : type === 'buttons' && item !== 'button' ? 'fieldNeedsSection' : null,
  innerGap: (type, node) => type === 'form'
    ? { variable: node.elements.some(isLabeled) ? 'form-gap' : 'form-gap-compact' }
    : type === 'quick' ? { variable: 'quick-input-gap' } : { value: node.props.buttonGap },
  lead: (type, node) => type === 'buttons' && node.props.consent ? { label: 'consent', gap: { variable: 'consent-gap' } } : null,
  siblingGap: (above, below) => above.kind === 'divider' || below.kind === 'divider' ? 'divider-gap' : 'section-gap',
  elementLabel: element => isButton(element) ? `button(${element.slice(7)})` : `${element.startsWith('select') ? 'select' : 'input'}${isLabeled(element) ? '+Label' : ''}`,
  variables: { 'form-gap': 20, 'form-gap-compact': 16, 'quick-input-gap': 12, 'consent-gap': 12, 'section-gap': 24, 'divider-gap': 20 },
}

const section = (patch: Partial<FormNode> = {}): FormNode => createNode<FormElement, FormProps>(formActions.defaultProps(), patch)
export const createFormSection = section
export const createFormDivider = () => section({ kind: 'divider' })
export const createQuickInput = () => section({ elements: formActions.composites.quick!() })

/** Whole-tree presets; any tree that matches none is `custom` and edited in the editor window. / 整棵树的预设；不匹配任何预设即为 `custom`，在编辑器窗口中编辑。 */
export const formPresets = {
  single: () => section({ children: [section({ elements: ['field', 'field'] }), section({ elements: ['button-fill', 'button-ghost'], props: { consent: true, buttonGap: 4 } })] }),
  quick: () => section({ children: [createQuickInput(), createFormDivider(), section({ elements: ['button-outline', 'button-outline'] })] }),
  blank: () => section(),
}
