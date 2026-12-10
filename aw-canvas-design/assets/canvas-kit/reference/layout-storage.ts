let tabStorage: Storage | undefined

/** 隔离入口仅为顶层画布保留布局存储，预览仍使用文档内存。 */
export function captureCanvasLayoutStorage() {
  if (window.parent !== window) return
  try { tabStorage = window.sessionStorage } catch { /* Layout can still be kept in memory. */ }
}

export function canvasLayoutStorage(): Storage | undefined {
  if (window.parent !== window) return undefined
  return tabStorage ?? window.sessionStorage
}
