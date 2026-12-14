import { toComponentName, type CodegenNode } from './walk'

function cssBlock(node: CodegenNode, className: string, isRoot: boolean): string {
  const lines: string[] = []
  if (!isRoot) {
    lines.push('  position: absolute;')
    lines.push(`  left: ${node.left}px;`)
    lines.push(`  top: ${node.top}px;`)
  } else {
    lines.push('  position: relative;')
  }
  lines.push(`  width: ${node.width}px;`)
  lines.push(`  height: ${node.height}px;`)
  if (node.fill && node.kind !== 'textbox') lines.push(`  background: ${node.fill};`)
  if (node.stroke) lines.push(`  border: ${node.strokeWidth ?? 1}px solid ${node.stroke};`)
  if (node.rx || node.ry) lines.push(`  border-radius: ${Math.max(node.rx ?? 0, node.ry ?? 0)}px;`)
  if (node.opacity !== undefined && node.opacity !== 1) lines.push(`  opacity: ${node.opacity};`)
  if (node.kind === 'textbox' || node.text !== undefined) {
    if (node.fill) lines.push(`  color: ${node.fill};`)
    if (node.fontSize) lines.push(`  font-size: ${node.fontSize}px;`)
    if (node.fontFamily) lines.push(`  font-family: ${node.fontFamily};`)
    if (node.fontWeight) lines.push(`  font-weight: ${node.fontWeight};`)
    if (node.textAlign) lines.push(`  text-align: ${node.textAlign};`)
    lines.push('  margin: 0;')
  }
  if (node.layoutMode && node.layoutMode !== 'free') {
    lines.push('  display: flex;')
    lines.push(`  flex-direction: ${node.layoutMode === 'column' ? 'column' : 'row'};`)
  }
  return `.${className} {\n${lines.join('\n')}\n}`
}

function collectCss(node: CodegenNode, isRoot: boolean, out: string[], counter: { n: number }) {
  const className = isRoot ? 'frame-root' : `el-${counter.n++}`
  ;(node as CodegenNode & { _class?: string })._class = className
  out.push(cssBlock(node, className, isRoot))
  for (const child of node.children) collectCss(child, false, out, counter)
}

function emitHtml(node: CodegenNode, indent: number): string {
  const pad = '  '.repeat(indent)
  const className = (node as CodegenNode & { _class?: string })._class ?? 'el'
  const tag = node.text !== undefined || node.kind === 'textbox' ? 'p' : 'div'
  const dataAttrs =
    node.interactions.length > 0
      ? ` data-proto-id="${node.id}" data-has-interactions="true"`
      : ` data-proto-id="${node.id}"`
  if (node.children.length === 0 && (node.text !== undefined || node.kind === 'textbox')) {
    const text = (node.text ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
    return `${pad}<${tag} class="${className}"${dataAttrs}>${text}</${tag}>`
  }
  if (node.children.length === 0) {
    return `${pad}<${tag} class="${className}"${dataAttrs}></${tag}>`
  }
  const kids = node.children.map((c) => emitHtml(c, indent + 1)).join('\n')
  return `${pad}<${tag} class="${className}"${dataAttrs}>\n${kids}\n${pad}</${tag}>`
}

function emitJs(root: CodegenNode): string {
  const handlers: string[] = []
  const walk = (node: CodegenNode) => {
    for (const i of node.interactions) {
      if (i.trigger.type === 'onClick' && i.action.type === 'openLink') {
        handlers.push(
          `  bindClick('${node.id}', () => window.open(${JSON.stringify(i.action.url)}, ${
            i.action.newTab === false ? "'_self'" : "'_blank'"
          }));`
        )
      }
      if (i.trigger.type === 'onClick' && (i.action.type === 'navigateTo' || i.action.type === 'changeTo')) {
        handlers.push(
          `  bindClick('${node.id}', () => console.log('Navigate to', ${JSON.stringify(
            i.action.type === 'navigateTo' || i.action.type === 'changeTo' ? i.action.targetFrameId : ''
          )}));`
        )
      }
    }
    for (const child of node.children) walk(child)
  }
  walk(root)
  if (!handlers.length) {
    return `// No click interactions exported.\n`
  }
  return `function bindClick(id, fn) {
  const el = document.querySelector('[data-proto-id="' + id + '"]');
  if (el) el.addEventListener('click', fn);
}

document.addEventListener('DOMContentLoaded', () => {
${handlers.join('\n')}
});
`
}

export function generateHtmlCssJs(root: CodegenNode): string {
  const name = toComponentName(root.name)
  const cssParts: string[] = []
  collectCss(root, true, cssParts, { n: 1 })
  const html = emitHtml(root, 2)
  const js = emitJs(root)
  return `<!-- ${name} -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${name}</title>
  <style>
${cssParts.join('\n\n')}
  </style>
</head>
<body>
${html}
  <script>
${js}  </script>
</body>
</html>
`
}
