import { FabricObject, Textbox, classRegistry } from 'fabric'

const DATE_BAND = 28
const NOTE_PAD = 14

type NoteOptions = ConstructorParameters<typeof Textbox>[1] & {
  noteDate?: string
}

export function formatNoteDate(date = new Date()) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function noteColors() {
  const dark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  return dark
    ? { paper: '#6e5430', text: '#f3e6c8', muted: 'rgba(243, 230, 200, 0.62)' }
    : { paper: '#e4c27a', text: '#3a2914', muted: 'rgba(58, 41, 20, 0.55)' }
}

function registerNoteProperties() {
  const current = FabricObject.customProperties ?? []
  FabricObject.customProperties = Array.from(new Set([...current, 'noteDate']))
}

registerNoteProperties()

/** A plain note card: theme-colored paper, editable text, creation date at the bottom right. */
export class NoteObject extends Textbox {
  static type = 'note'
  declare noteDate: string
  declare shapeKind: string
  declare rx: number

  constructor(text = '', options: NoteOptions = {}) {
    const colors = noteColors()
    super(text, {
      fontSize: 15,
      fontFamily: 'Arial',
      lineHeight: 1.25,
      textAlign: 'left',
      padding: NOTE_PAD,
      originX: 'left',
      originY: 'top',
      fill: colors.text,
      backgroundColor: '',
      strokeWidth: 0,
      objectCaching: false,
      ...options,
    } as NoteOptions)
    this.noteDate = options.noteDate || formatNoteDate()
    this.shapeKind = 'stickyNote'
    this.rx = typeof options.rx === 'number' ? options.rx : 8
    this.set({ ry: this.rx })
    this.editable = true
    this.on('editing:entered', () => {
      this.set('fill', noteColors().text)
    })
    if (this.initialized) this.initDimensions()
  }

  initDimensions() {
    super.initDimensions()
    if (!this.initialized) return
    this.height = Math.max(72, this.calcTextHeight() + DATE_BAND)
  }

  _render(ctx: CanvasRenderingContext2D) {
    const colors = noteColors()
    const w = this.width ?? 0
    const h = this.height ?? 0
    const radius = Math.min(typeof this.rx === 'number' ? this.rx : 8, w / 2, h / 2)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, radius)
    ctx.fillStyle = colors.paper
    ctx.fill()
    ctx.restore()

    const empty = !(this.text ?? '').trim()
    const previousFill = this.fill
    const previousBg = this.backgroundColor
    if (!this.isEditing) this.fill = empty ? colors.muted : colors.text
    this.backgroundColor = ''
    super._render(ctx)
    this.fill = previousFill
    this.backgroundColor = previousBg

    if (empty && !this.isEditing) {
      ctx.save()
      ctx.fillStyle = colors.muted
      ctx.font = `${this.fontSize ?? 15}px ${this.fontFamily ?? 'Arial'}`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'
      ctx.fillText('Write…', -w / 2 + NOTE_PAD, -h / 2 + NOTE_PAD)
      ctx.restore()
    }

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, radius)
    ctx.clip()
    ctx.fillStyle = colors.paper
    ctx.fillRect(-w / 2, h / 2 - DATE_BAND, w, DATE_BAND)
    ctx.fillStyle = colors.muted
    ctx.font = '11px Arial'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.fillText(this.noteDate || '', w / 2 - 10, h / 2 - 8)
    ctx.restore()
  }
}

classRegistry.setClass(NoteObject)
classRegistry.setClass(NoteObject, 'note')
