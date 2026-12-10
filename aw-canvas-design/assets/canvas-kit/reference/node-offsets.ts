import { useRef, useState } from 'react'
import type { NodeChange } from '@xyflow/react'
import type { IPoint } from './layout'
import { canvasLayoutStorage } from './layout-storage'

type TNodeOffsets = Record<string, IPoint>
const offsetsByPage = new Map<string, TNodeOffsets>()

function readOffsets(key: string, nodes: readonly { id: string }[]): TNodeOffsets {
  let value: Record<string, Partial<IPoint>> | null = offsetsByPage.get(key) ?? null
  try {
    const storage = canvasLayoutStorage()
    if (storage) value = JSON.parse(storage.getItem(key) ?? 'null')
  } catch { /* Use the current tab's memory when storage is unavailable. */ }
  const entries: [string, IPoint][] = []
  for (const { id } of nodes) {
    const { x, y } = value?.[id] ?? {}
    if (typeof x === 'number' && Number.isFinite(x) && typeof y === 'number' && Number.isFinite(y) && (x || y)) {
      entries.push([id, { x, y }])
    }
  }
  return Object.fromEntries(entries)
}

function saveOffsets(key: string, offsets: TNodeOffsets) {
  offsetsByPage.set(key, offsets)
  try {
    if (Object.keys(offsets).length) canvasLayoutStorage()?.setItem(key, JSON.stringify(offsets))
    else canvasLayoutStorage()?.removeItem(key)
  } catch { /* The page can still be adjusted in memory. */ }
}

/** 保存相对自动布局的偏移，预览尺寸变化后仍能使用新的自动布局。 */
export function useCanvasNodeOffsets(pageKey: string, nodes: readonly { id: string }[]) {
  const key = `canvas-kit:node-offsets:${pageKey}`
  const [offsets, setOffsets] = useState(() => readOffsets(key, nodes))
  const latest = useRef(offsets)

  function applyNodeOffsets(changes: readonly NodeChange[], positions?: TNodeOffsets) {
    let next: TNodeOffsets | undefined
    let complete = false
    for (const change of changes) {
      if (change.type !== 'position') continue
      const base = positions?.[change.id]
      if (!base || !change.position) continue
      const x = change.position.x - base.x
      const y = change.position.y - base.y
      next ??= { ...latest.current }
      if (x || y) next[change.id] = { x, y }
      else delete next[change.id]
      if (!change.dragging) complete = true
    }
    if (!next) return false
    latest.current = next
    setOffsets(next)
    if (complete) saveOffsets(key, next)
    return true
  }

  function resetOffsets() {
    latest.current = {}
    setOffsets(latest.current)
    saveOffsets(key, latest.current)
  }

  return { offsets, applyNodeOffsets, resetOffsets }
}
