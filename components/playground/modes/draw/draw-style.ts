/** Last paints chosen in the draw properties card. New shapes / paint tool use these. */
let drawFill = '#ffec99'
let drawStroke = '#1e1e1e'
let drawStrokeWidth = 2

export function getDrawFill() {
  return drawFill
}

export function setDrawFill(fill: string) {
  drawFill = fill
}

export function getDrawStroke() {
  return drawStroke
}

export function setDrawStroke(stroke: string) {
  drawStroke = stroke
}

export function getDrawStrokeWidth() {
  return drawStrokeWidth
}

export function setDrawStrokeWidth(width: number) {
  drawStrokeWidth = Math.max(0, width)
}
