import test from 'node:test'
import assert from 'node:assert/strict'
import { elementKey, groupBlock, groupSelection, moveNode, removeSelection, shapeOf, ungroupBlock, ungroupNode, findNode } from '../assets/stage-kit/core/tree.ts'
import { addAt, toolbarItems, editBlock, validate, structureText, handoffMarkdown, presetOf, visibleChildren } from '../assets/stage-kit/core/grammar.ts'
import { createStageStore } from '../assets/stage-kit/core/store.ts'
import { formActions, formPresets, createSection, createDivider, createUnit } from '../assets/stage-kit/examples/form-actions.grammar.ts'
import { listItem, listPresets } from '../assets/stage-kit/examples/list-item.grammar.ts'

const g = formActions
const memory = () => { const data = new Map(); return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), data } }
const kinds = node => node.children.map(child => child.kind)

test('every preset validates, and each kind of break is reported', () => {
  for (const make of Object.values(formPresets)) assert.deepEqual(validate(g, make()), [])
  for (const make of Object.values(listPresets)) assert.deepEqual(validate(listItem, make()), [])
  const reasons = tree => validate(g, tree).map(issue => issue.reason)
  assert.deepEqual(reasons(createUnit('form', ['field'])), ['root'])
  assert.deepEqual(reasons(createSection(createUnit('form', ['button-fill']))), ['elements'])
  assert.deepEqual(reasons(createSection(createUnit('quick', ['button-fill', 'field-bare']))), ['whole'])
  assert.deepEqual(reasons(createSection(createUnit('form', ['field']), createDivider(), createSection())), ['dividerPlace'])
  assert.deepEqual(reasons(createSection({ ...createUnit('nope', []) })), ['kind'])
  assert.deepEqual(reasons({ ...createSection(), elements: ['field'] }), ['sectionElements'])
})

test('sibling adds go after the focus, child adds go inside it', () => {
  const root = formPresets.single()
  const [form, buttons] = root.children
  // The root has no siblings; its children are blocks. / 根没有同级；子级是积木。
  assert.deepEqual(addAt(g, root, root.id, 'section', 'after'), { block: 'rootSibling' })
  const inRoot = addAt(g, root, root.id, 'quick', 'inside')
  assert.deepEqual(kinds(inRoot.tree), ['form', 'buttons', 'quick'])
  // A sibling block follows a unit; a unit takes no child blocks. / 同级积木跟在单位之后；单位不接受子级积木。
  assert.deepEqual(kinds(addAt(g, root, form.id, 'custom', 'after').tree), ['form', 'custom', 'buttons'])
  assert.deepEqual(addAt(g, root, form.id, 'section', 'inside'), { block: 'notSection' })
  // Element items go into the unit that takes them. / 元素项放进接受它的单位。
  assert.deepEqual(addAt(g, root, root.id, 'field', 'inside'), { block: 'needs-form' })
  assert.deepEqual(addAt(g, root, form.id, 'button', 'inside'), { block: 'needs-buttons' })
  assert.deepEqual(addAt(g, inRoot.tree, inRoot.key, 'field', 'inside'), { block: 'needs-form' })
  const select = addAt(g, root, form.id, 'select', 'inside')
  assert.deepEqual(findNode(select.tree, form.id).elements, ['field', 'field', 'select'])
  assert.equal(select.key, form.id)
  // A sibling element goes right after the focused element and takes the selection. / 同级元素紧跟焦点元素之后并获得选择。
  const sibling = addAt(g, root, elementKey(form.id, 0), 'select', 'after')
  assert.deepEqual(findNode(sibling.tree, form.id).elements, ['field', 'select', 'field'])
  assert.equal(sibling.key, elementKey(form.id, 1))
  // The card already has a Fill, so a new button is Ghost. / 卡片已有 Fill，新按钮为 Ghost。
  assert.deepEqual(findNode(addAt(g, root, buttons.id, 'button', 'inside').tree, buttons.id).elements, ['button-fill', 'button-ghost', 'button-ghost'])
  // Sections nest as children, or follow as siblings. / Section 作为子级嵌套，或作为同级跟随。
  const nested = addAt(g, root, root.id, 'section', 'inside')
  assert.deepEqual(kinds(findNode(addAt(g, nested.tree, nested.key, 'section', 'inside').tree, nested.key)), ['section'])
  assert.deepEqual(kinds(addAt(g, nested.tree, nested.key, 'section', 'after').tree), ['form', 'buttons', 'section', 'section'])
})

test('the toolbar offers each focus its sibling and child items', () => {
  const root = formPresets.single()
  const [form] = root.children
  const quick = createUnit('quick', ['field-bare', 'button-fill'])
  const withQuick = createSection(quick)
  assert.deepEqual(toolbarItems(g, root, root.id), { sibling: ['section', 'divider', 'form', 'buttons', 'quick', 'custom'], child: ['section', 'form', 'buttons', 'quick', 'custom'] })
  assert.deepEqual(toolbarItems(g, root, form.id).child, ['field', 'select'])
  assert.deepEqual(toolbarItems(g, root, elementKey(form.id, 0)), { sibling: ['field', 'select'], child: [] })
  assert.deepEqual(toolbarItems(g, withQuick, quick.id).child, [])
})

test('a Divider stands only between Sections', () => {
  const root = formPresets.single()
  assert.deepEqual(addAt(g, root, root.children[0].id, 'divider', 'after'), { block: 'dividerPlace' })
  assert.deepEqual(addAt(g, root, root.children[1].id, 'divider', 'after'), { block: 'dividerPlace' })
  const quick = formPresets.quick()
  // With the Divider focused, a new Section goes right after it. / 选中 Divider 时，新 Section 紧跟在它之后。
  const added = addAt(g, quick, quick.children[1].id, 'section', 'after')
  assert.deepEqual(kinds(added.tree), ['section', 'divider', 'section', 'section'])
  // Two Dividers side by side are refused; between the last two Sections one fits. / 两个 Divider 相邻被拒绝；最后两个 Section 之间可以放一个。
  assert.deepEqual(addAt(g, added.tree, quick.children[1].id, 'divider', 'after'), { block: 'dividerPlace' })
  assert.deepEqual(kinds(addAt(g, added.tree, added.key, 'divider', 'after').tree), ['section', 'divider', 'section', 'divider', 'section'])
  // Outside the editor a Divider without content on both sides is hidden. / 编辑器外，两侧没有内容的 Divider 不显示。
  const dangling = createSection(createSection(createUnit('form', ['field'])), createDivider(), createSection())
  assert.deepEqual(visibleChildren(g, dangling).map(child => child.kind), ['section'])
})

test('grouping wraps sibling nodes in a new Section; elements stay in their unit', () => {
  const root = formPresets.single()
  const [form, buttons] = root.children
  assert.equal(groupBlock(root, []), 'empty')
  assert.equal(groupBlock(root, [elementKey(form.id, 0)]), 'elements')
  assert.equal(groupBlock(root, [root.id]), 'root')
  const nested = createSection(createSection(createUnit('form', ['field'])), createUnit('buttons', ['button-fill']))
  assert.equal(groupBlock(nested, [nested.children[0].children[0].id, nested.children[1].id]), 'parents')
  const wrapper = createSection()
  const grouped = groupSelection(root, [form.id, buttons.id], wrapper)
  assert.deepEqual(kinds(grouped), ['section'])
  assert.deepEqual(kinds(findNode(grouped, wrapper.id)), ['form', 'buttons'])
  assert.equal(editBlock(g, grouped), null)
  assert.equal(ungroupBlock(grouped, [form.id]), 'notSection')
  assert.equal(ungroupBlock(grouped, [grouped.id]), 'root')
  assert.equal(shapeOf(ungroupNode(grouped, wrapper.id)), shapeOf(root))
})

test('ungroup, remove and move that would put a Divider next to a unit are refused', () => {
  // Ungrouping the first Section of [Section[form, buttons], Divider, Section]. / 解组 [Section[form, buttons], Divider, Section] 的第一个 Section。
  const first = createSection(createUnit('form', ['field']), createUnit('buttons', ['button-fill']))
  const a = createSection(first, createDivider(), createSection(createUnit('buttons', ['button-outline'])))
  assert.equal(editBlock(g, ungroupNode(a, first.id)), 'dividerPlace')
  // Removing the middle Section of [unit, Section, Divider, Section]. / 删除 [unit, Section, Divider, Section] 中间的 Section。
  const middle = createSection(createUnit('buttons', ['button-fill']))
  const b = createSection(createUnit('form', ['field']), middle, createDivider(), createSection(createUnit('buttons', ['button-outline'])))
  assert.equal(editBlock(g, removeSelection(b, [middle.id])), 'dividerPlace')
  const [moved] = moveNode(b, b.children[0].id, b.children[1].id, 'after')
  assert.equal(editBlock(g, moved), 'dividerPlace')
  // A whole unit cannot be reordered from inside. / 整体单位不能从内部换序。
  const quick = createUnit('quick', ['field-bare', 'button-fill'])
  const c = createSection(quick)
  assert.equal(editBlock(g, moveNode(c, elementKey(quick.id, 1), elementKey(quick.id, 0), 'before')[0]), 'whole')
})

test('a unit rule from the grammar holds: a list text unit starts with its one title', () => {
  const root = listPresets.standard()
  const text = root.children[1]
  assert.deepEqual(addAt(listItem, root, root.id, 'meta', 'inside'), { block: 'needs-text' })
  assert.ok(!('block' in addAt(listItem, root, text.id, 'meta', 'inside')))
  const [moved] = moveNode(root, elementKey(text.id, 1), elementKey(text.id, 0), 'before')
  assert.equal(editBlock(listItem, moved), 'unitInvalid')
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
    '  ↕ block-gap',
    '  buttons (gap 4, consent consent-gap above): button(fill), button(ghost)',
  ].join('\n'))
  assert.deepEqual([...used].sort(), ['block-gap', 'consent-gap', 'form-gap'])
  assert.equal(structureText(g, formPresets.quick()).text, [
    'Actions',
    '  section',
    '    quick (gap quick-input-gap): input, button(fill)',
    '  ↕ divider-gap',
    '  divider',
    '  ↕ divider-gap',
    '  section',
    '    buttons (gap 4): button(outline), button(outline)',
  ].join('\n'))
  const markdown = handoffMarkdown({ title: 'Sign-in Card', reference: { label: 'Reference: ', url: 'https://example.test/stage' }, notes: ['note'], settings: { height: 'auto' }, variables: g.variables, used, structure: text })
  assert.match(markdown, /^# Sign-in Card\n\n> Reference: https:\/\/example.test\/stage\n> note\n\n---\n\n```text\nheight: auto\n\nform-gap: 20\nconsent-gap: 12\nblock-gap: 24\n\nActions/)
  const row = structureText(listItem, listPresets.stacked()).text
  assert.equal(row, ['Item row', '  media: icon', '  ↔ slot-gap', '  section', '    text (gap text-gap): title, description', '    ↕ stack-gap', '    actions (gap action-gap): button, button'].join('\n'))
})

test('the store keeps only changed variables, ignores invalid caches and drops legacy variables', () => {
  const storage = memory()
  const options = { key: 'stage:v2', legacyKeys: ['stage:v1'], variableOptions: [4, 8, 12, 16, 20, 24, 28, 32], storage,
    initial: () => ({ tree: formPresets.single(), variables: { ...g.variables }, settings: { height: 'auto' } }),
    isTree: value => value != null && typeof value === 'object' && Array.isArray(value.children) && validate(g, value).length === 0 }
  const store = createStageStore(options)
  store.update(current => ({ ...current, variables: { ...current.variables, 'block-gap': 28 } }))
  assert.deepEqual(JSON.parse(storage.data.get('stage:v2')).variables, { 'block-gap': 28 })
  assert.equal(createStageStore(options).get().variables['block-gap'], 28)
  // A cached Divider next to a unit is invalid, so the default tree is used. / 缓存中 Divider 挨着单位属于非法，改用默认树。
  storage.setItem('stage:v2', JSON.stringify({ tree: createSection(createUnit('form', ['field']), createDivider()), variables: {} }))
  assert.equal(shapeOf(createStageStore(options).get().tree), shapeOf(formPresets.single()))
  const legacy = memory()
  legacy.setItem('stage:v1', JSON.stringify({ tree: formPresets.quick(), variables: { 'section-gap': 40 } }))
  const migrated = createStageStore({ ...options, storage: legacy }).get()
  assert.equal(shapeOf(migrated.tree), shapeOf(formPresets.quick()))
  assert.equal(migrated.variables['section-gap'], 24)
})
