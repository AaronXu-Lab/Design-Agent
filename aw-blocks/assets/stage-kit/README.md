# stage-kit

These are reference implementations for a block stage. Copy them into the project, then adapt them. The kit has no runtime dependencies beyond React, and it does not ship a component library.

| File | Role | When to change it |
| --- | --- | --- |
| `core/tree.ts` | The tree model (container Sections, Dividers, units holding elements), plus move, group, ungroup and remove, keyed by node id or `unitId#index` | Rarely |
| `core/grammar.ts` | The grammar contract (units, whole units, gaps, Divider placement) and the rules derived from it: `toolbarItems`, `addAt`, `validate`, `editBlock`, layout, `structureText`, `presetOf` and `handoffMarkdown` | Rarely |
| `core/store.ts` | The shared store: localStorage with a versioned key, storing only non-default variables, ignoring an invalid cache, and syncing on `storage` events | Rarely |
| `core/channel.ts` | The popup editor: `openEditor`, `serveEditor` on the page side and `connectEditor` on the editor side, over same-origin postMessage | Rarely |
| `react/hooks.ts` | `useStage`, drag-to-reorder among siblings, toolbar density by measured width, and keyboard commands | Rarely |
| `react/StageStack.tsx` | The one renderer shared by the page preview and the editor canvas; elements are drawn through `renderElement` | Styling only |
| `react/StageEditor.example.tsx` | The editor skeleton: header, structure tree, canvas, an icon toolbar (sibling adds, child adds, Group or Ungroup, Remove), variable chips and properties | Replace the native HTML controls with design-system components; swap `title` for the design system's Tooltip (see `ToolButton`) and pass `icons` |
| `examples/form-actions.grammar.ts` | A form action area: Form and Buttons units, the whole Quick Input and Custom units, `block-gap` between units, and Dividers only between Sections | Copy it as the starting point for a form-like grammar |
| `examples/list-item.grammar.ts` | List item or card row slots: media, text and actions units in a row, with a nested stacked Section | Copy it as the starting point for a content-slot grammar |

`.ts` imports keep their extension so that Node can run the pure logic directly with `node --test`. If the project's bundler or `tsconfig` does not accept `.ts` extensions, drop them.

## Wiring

1. Write the grammar, the presets and the copy for every reason key (`needs-<unit>`, `rootSibling`, `notSection`, `dividerPlace`, `whole`, and the group and ungroup reasons), plus the toolbar labels `addSibling`, `addChild`, `group`, `ungroup` and `remove`.
2. Create one store per stage with `createStageStore({ key: '<stage>:state:v1', initial, isTree, variableOptions })`. The `isTree` check must call `validate`.
3. On the host page:
   - Render `StageStack` with real components.
   - Add a presets-plus-`custom` property. `custom` calls `openEditor(stage)`.
   - Add a Spacing section that edits `variables` and has its own Reset.
   - Add a copy action that outputs `handoffMarkdown`.
   - Call `serveEditor(stage, getTree, saveTree)` once.
4. On the route with `?editor=<stage>`, render `StageEditor`, or a port of it, instead of the page.
