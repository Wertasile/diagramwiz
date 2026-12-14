import { Polyline } from 'fabric'

export type LineHeadKind = 'none' | 'open' | 'filled'

export type LineWithHeads = Polyline & {
  lineStartHead?: LineHeadKind
  lineEndHead?: LineHeadKind
  __lineHeadsPatched?: boolean
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  kind: LineHeadKind,
  stroke: string,
  strokeWidth: number
) {
  if (kind === 'none') return
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const size = 10 + strokeWidth
  ctx.save()
  ctx.translate(to.x, to.y)
  ctx.rotate(angle)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-size, -size * 0.45)
  ctx.lineTo(-size, size * 0.45)
  ctx.closePath()
  if (kind === 'filled') {
    ctx.fillStyle = stroke
    ctx.fill()
  } else {
    ctx.strokeStyle = stroke
    ctx.lineWidth = strokeWidth
    ctx.stroke()
  }
  ctx.restore()
}

/** Patch a connector polyline to render simple start/end arrow heads. */
export function ensureLineHeadRendering(line: Polyline) {
  const tagged = line as LineWithHeads
  if (tagged.__lineHeadsPatched) return
  tagged.__lineHeadsPatched = true
  tagged.lineStartHead ??= 'none'
  tagged.lineEndHead ??= 'none'

  const original = line._render.bind(line)
  line._render = function (ctx: CanvasRenderingContext2D) {
    original(ctx)
    const pts = this.points
    if (!pts || pts.length < 2) return
    const ox = this.pathOffset?.x ?? 0
    const oy = this.pathOffset?.y ?? 0
    const local = (p: { x: number; y: number }) => ({ x: p.x - ox, y: p.y - oy })
    const stroke = typeof this.stroke === 'string' ? this.stroke : '#000'
    const sw = this.strokeWidth ?? 2
    const start = local(pts[0])
    const second = local(pts[1])
    const end = local(pts[pts.length - 1])
    const beforeEnd = local(pts[pts.length - 2])
    const self = this as LineWithHeads
    drawArrow(ctx, second, start, self.lineStartHead ?? 'none', stroke, sw)
    drawArrow(ctx, beforeEnd, end, self.lineEndHead ?? 'none', stroke, sw)
  }
}

export function setLineHeads(
  line: Polyline,
  heads: { start?: LineHeadKind; end?: LineHeadKind }
) {
  const tagged = line as LineWithHeads
  if (heads.start !== undefined) tagged.lineStartHead = heads.start
  if (heads.end !== undefined) tagged.lineEndHead = heads.end
  ensureLineHeadRendering(line)
  line.set('dirty', true)
}
