import test from 'node:test'
import assert from 'node:assert/strict'
import { elementKey, groupBlock, groupSelection, moveNode, removeSelection, shapeOf, ungroupNode, insertAfter, findNode } from '../assets/stage-kit/core/tree.ts'
import { addBlock, editBlock, validate, structureText, handoffMarkdown, presetOf, typeOf } from '../assets/stage-kit/core/grammar.ts'
import { createStageStore } from '../assets/stage-kit/core/store.ts'
import { formActions, formPresets, createFormSection, createQuickInput } from '../assets/stage-kit/examples/form-actions.grammar.ts'
import { listItem, listPresets } from '../assets/stage-kit/examples/list-item.grammar.ts'

const g = formActions
const memory = () => { const data = new Map(); return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), data } }

test('types are inferred from content and every preset validates', () => {
  for (const make of Object.values(formPresets)) assert.deepEqual(validate(g, make()), [])
  for (const make of Object.values(listPresets)) assert.deepEqual(validate(listItem, make()), [])
  assert.equal(typeOf(g, createQuickInput()), 'quick')
  assert.equal(typeOf(g, createFormSection({ elements: ['field', 'button-fill'] })), 'invalid')
})

test('a form never takes a button, labeled or not; the composite comes only from its own item', () => {
  assert.equal(addBlock(g, createFormSection({ elements: ['field'] }), 'button'), 'buttonNeedsSection')
  assert.equal(addBlock(g, createFormSection({ elements: ['field-bare'] }), 'button'), 'buttonNeedsSection')
  assert.equal(addBlock(g, createQuickInput(), 'field'), 'compositeFull')
  assert.equal(addBlock(g, createFormSection({ elements: ['button-fill'] }), 'field'), 'fieldNeedsSection')
  assert.equal(addBlock(g, createFormSection(), 'button'), null)
  assert.equal(addBlock(g, createFormSection({ elements: ['field'] }), 'section'), 'hasElements')
  assert.equal(addBlock(g, createFormSection({ kind: 'divider' }), 'field'), 'divider')
  // Without the specific reason, the generic result check still refuses. / 没有具体原因时，通用结果检查仍会拒绝。
  const plain = { ...g, elementBlock: undefined }
  assert.equal(addBlock(plain, createFormSection({ elements: ['field-bare'] }), 'button'), 'formsComposite')
})

test('grouping and other edits cannot create a composite implicitly', () => {
  const buttons = createFormSection({ elements: ['button-fill', 'button-ghost'] })
  const root = createFormSection({ children: [buttons] })
  const keys = [elementKey(buttons.id, 1)]
  assert.equal(groupBlock(root, keys), null)
  const grouped = groupSelection(root, keys, createFormSection())
  assert.equal(editBlock(g, root, grouped), null)
  assert.equal(findNode(grouped, buttons.id).children.length, 2)
  // A tree whose split would yield [field-bare, button-fill] is refused. / 拆分会得到 [field-bare, button-fill] 的树被拒绝。
  const forged = createFormSection({ children: [createFormSection({ elements: ['field-bare'] })] })
  const after = insertAfter(forged, forged.children[0].id, createFormSection({ elements: ['field-bare', 'button-fill'] }))
  assert.equal(editBlock(g, forged, after), 'formsComposite')
  // Adding the composite from its own item is the one allowed path, so it skips this guard by design.
  assert.equal(editBlock(g, after, after), null)
})

test('reordering a composite or mixing content is refused by validation', () => {
  const quick = createQuickInput()
  const root = createFormSection({ children: [quick] })
  const [moved] = moveNode(root, elementKey(quick.id, 1), elementKey(quick.id, 0), 'before')
  assert.equal(editBlock(g, root, moved), 'invalid')
  const mixed = { ...root, elements: ['field'] }
  assert.deepEqual(validate(g, mixed).map(issue => issue.reason), ['mixed'])
})

test('moves stay among siblings and group, ungroup and remove round-trip', () => {
  const a = createFormSection({ elements: ['field'] }), b = createFormSection({ elements: ['button-fill'] })
  const root = createFormSection({ children: [a, b] })
  const [swapped, key] = moveNode(root, b.id, a.id, 'before')
  assert.deepEqual(swapped.children.map(child => child.id), [b.id, a.id])
  assert.equal(key, b.id)
  assert.equal(moveNode(root, elementKey(a.id, 0), elementKey(b.id, 0), 'after')[0], root)
  const group = createFormSection()
  const grouped = groupSelection(root, [a.id, b.id], group)
  assert.equal(grouped.children.length, 1)
  assert.equal(shapeOf(ungroupNode(grouped, group.id)), shapeOf(root))
  assert.equal(removeSelection(root, [a.id, elementKey(b.id, 0)]).children.length, 1)
  assert.equal(groupBlock(root, [root.id]), 'root')
  assert.equal(groupBlock(root, [a.id, elementKey(b.id, 0)]), 'mixed')
})

test('presets are detected by id-free shape', () => {
  assert.equal(presetOf(formPresets, formPresets.quick(), shapeOf), 'quick')
  const edited = formPresets.quick()
  edited.children.pop()
  assert.equal(presetOf(formPresets, edited, shapeOf), 'custom')
})

test('structure and handoff write variable names, list only used variables in canonical order', () => {
  const { text, used } = structureText(g, formPresets.single())
  assert.equal(text, [
    'Actions',
    '  form (gap form-gap): input+Label, input+Label',
    '  ↕ section-gap',
    '  buttons (gap 4, consent consent-gap above): button(fill), button(ghost)',
  ].join('\n'))
  assert.deepEqual([...used].sort(), ['consent-gap', 'form-gap', 'section-gap'])
  const markdown = handoffMarkdown({ title: 'Sign-in Card', reference: { label: 'Reference: ', url: 'https://example.test/stage' }, notes: ['note'], settings: { height: 'auto' }, variables: g.variables, used, structure: text })
  assert.match(markdown, /^# Sign-in Card\n\n> Reference: https:\/\/example.test\/stage\n> note\n\n---\n\n```text\nheight: auto\n\nform-gap: 20\nconsent-gap: 12\nsection-gap: 24\n\nActions/)
  const row = structureText(listItem, listPresets.standard()).text
  assert.match(row, /^Item row\n  media: avatar\n  ↔ slot-gap\n  text \(gap text-gap\): title, description/)
})

test('the store keeps only changed variables, ignores invalid caches and drops legacy variables', () => {
  const storage = memory()
  const options = { key: 'stage:v2', legacyKeys: ['stage:v1'], variableOptions: [4, 8, 12, 16, 20, 24, 28, 32], storage,
    initial: () => ({ tree: formPresets.single(), variables: { ...g.variables }, settings: { height: 'auto' } }),
    isTree: value => value != null && typeof value === 'object' && Array.isArray(value.children) && validate(g, value).length === 0 }
  const store = createStageStore(options)
  store.update(current => ({ ...current, variables: { ...current.variables, 'section-gap': 28 } }))
  assert.deepEqual(JSON.parse(storage.data.get('stage:v2')).variables, { 'section-gap': 28 })
  assert.equal(createStageStore(options).get().variables['section-gap'], 28)
  storage.setItem('stage:v2', JSON.stringify({ tree: { children: [{ elements: ['field', 'button-fill'], children: [] }] }, variables: {} }))
  assert.equal(shapeOf(createStageStore(options).get().tree), shapeOf(formPresets.single()))
  const legacy = memory()
  legacy.setItem('stage:v1', JSON.stringify({ tree: formPresets.quick(), variables: { 'section-gap': 40 } }))
  const migrated = createStageStore({ ...options, storage: legacy }).get()
  assert.equal(shapeOf(migrated.tree), shapeOf(formPresets.quick()))
  assert.equal(migrated.variables['section-gap'], 24)
})

test('presets and composite items may add composites, but validation always applies', () => {
  const blank = formPresets.blank()
  assert.equal(editBlock(g, blank, formPresets.quick()), 'formsComposite')
  assert.equal(editBlock(g, blank, formPresets.quick(), { allowNewComposites: true }), null)
  // A root that holds elements cannot also take a composite Section after it. / 直接容纳元素的根不能再接一个复合件 Section。
  const fielded = { ...blank, elements: ['field'] }
  const mixed = insertAfter(fielded, fielded.id, createQuickInput())
  assert.equal(editBlock(g, fielded, mixed, { allowNewComposites: true }), 'invalid')
})
