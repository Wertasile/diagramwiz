import { toComponentName, type CodegenNode } from './walk'

function styleObject(node: CodegenNode, isRoot: boolean): string {
  const lines: string[] = []
  if (!isRoot) {
    lines.push(`position: 'absolute'`)
    lines.push(`left: ${node.left}`)
    lines.push(`top: ${node.top}`)
  } else {
    lines.push(`position: 'relative'`)
  }
  lines.push(`width: ${node.width}`)
  lines.push(`height: ${node.height}`)
  if (node.fill && node.kind !== 'textbox') lines.push(`background: '${node.fill}'`)
  if (node.stroke) lines.push(`border: '${node.strokeWidth ?? 1}px solid ${node.stroke}'`)
  if (node.rx || node.ry) lines.push(`borderRadius: ${Math.max(node.rx ?? 0, node.ry ?? 0)}`)
  if (node.opacity !== undefined && node.opacity !== 1) lines.push(`opacity: ${node.opacity}`)
  if (node.kind === 'textbox' || node.text !== undefined) {
    if (node.fill) lines.push(`color: '${node.fill}'`)
    if (node.fontSize) lines.push(`fontSize: ${node.fontSize}`)
    if (node.fontFamily) lines.push(`fontFamily: '${node.fontFamily}'`)
    if (node.fontWeight) lines.push(`fontWeight: ${JSON.stringify(node.fontWeight)}`)
    if (node.textAlign) lines.push(`textAlign: '${node.textAlign}'`)
  }
  if (node.layoutMode && node.layoutMode !== 'free') {
    lines.push(`display: 'flex'`)
    lines.push(`flexDirection: '${node.layoutMode === 'column' ? 'column' : 'row'}'`)
  }
  return `{ ${lines.join(', ')} }`
}

function emitNode(node: CodegenNode, indent: number, isRoot: boolean): string {
  const pad = '  '.repeat(indent)
  const tag = node.text !== undefined || node.kind === 'textbox' ? 'p' : 'div'
  const style = styleObject(node, isRoot)
  if (node.children.length === 0 && (node.text !== undefined || node.kind === 'textbox')) {
    const text = JSON.stringify(node.text ?? '')
    return `${pad}<${tag} style={${style}}>${text.slice(1, -1)}</${tag}>`
  }
  if (node.children.length === 0) {
    return `${pad}<${tag} style={${style}} />`
  }
  const kids = node.children.map((c) => emitNode(c, indent + 1, false)).join('\n')
  return `${pad}<${tag} style={${style}}>\n${kids}\n${pad}</${tag}>`
}

export function generateReactCode(root: CodegenNode): string {
  const name = toComponentName(root.name)
  const body = emitNode(root, 2, true)
  return `import React from 'react'

export default function ${name}() {
  return (
${body}
  )
}
`
}
