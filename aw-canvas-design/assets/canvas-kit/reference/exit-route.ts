import type { IEdgeRoute, IPoint, IRect, ISize } from './layout'

const CLEARANCE = 24

function hits(a: IPoint, b: IPoint, rect: IRect, margin: number) {
  return Math.max(a.x, b.x) > rect.x - margin
    && Math.min(a.x, b.x) < rect.x + rect.width + margin
    && Math.max(a.y, b.y) > rect.y - margin
    && Math.min(a.y, b.y) < rect.y + rect.height + margin
}

export function routeExit(
  source: IPoint, target: IPoint, direction: -1 | 1,
  cards: IRect[], obstacles: IRect[], labelSize: ISize,
): IEdgeRoute | undefined {
  const start = { x: source.x + direction * CLEARANCE, y: source.y }
  const end = { x: target.x - direction * CLEARANCE, y: target.y }
  if (obstacles.some((card) => hits(source, start, card, 10) || hits(end, target, card, 10))) return

  const lanesX = new Set([(start.x + end.x) / 2, start.x, end.x,
    ...cards.flatMap((card) => [card.x - CLEARANCE, card.x + card.width + CLEARANCE])])
  const lanesY = new Set([start.y, end.y,
    ...cards.flatMap((card) => [card.y - CLEARANCE, card.y + card.height + CLEARANCE])])
  const candidates = [
    ...Array.from(lanesX, (x) => [start, { x, y: start.y }, { x, y: end.y }, end]),
    ...Array.from(lanesY, (y) => [start, { x: start.x, y }, { x: end.x, y }, end]),
  ]
  let best: IEdgeRoute | undefined
  let bestScore = Infinity

  for (const candidate of candidates) {
    if (candidate.slice(1).some((point, index) => cards.some((card) => hits(candidate[index], point, card, 10)))) continue
    const points = [source, ...candidate, target].filter((point, index, all) =>
      index === 0 || point.x !== all[index - 1].x || point.y !== all[index - 1].y)
      .filter((point, index, all) => {
        if (index === 0 || index === all.length - 1) return true
        const previous = all[index - 1]
        const next = all[index + 1]
        return !((point.x - previous.x) * (next.x - point.x) > 0 || (point.y - previous.y) * (next.y - point.y) > 0)
      })
    const segments = points.slice(1).map((point, index) => {
      const previous = points[index]
      return { length: Math.abs(point.x - previous.x) + Math.abs(point.y - previous.y),
        x: (previous.x + point.x) / 2, y: (previous.y + point.y) / 2, horizontal: point.y === previous.y }
    })
    const length = segments.reduce((sum, segment) => sum + segment.length, 0)
    const label = [...segments].sort((a, b) => Number(b.horizontal) - Number(a.horizontal) || b.length - a.length)
      .map(({ x, y }) => ({ x: x - labelSize.width / 2, y: y - labelSize.height / 2, ...labelSize }))
      .find((box) => cards.every((card) => !hits(box, { x: box.x + box.width, y: box.y + box.height }, card, 4)))
    const score = length + (points.length - 2) * CLEARANCE
    if (label && score < bestScore) {
      best = { points, label }
      bestScore = score
    }
  }
  return best
}
