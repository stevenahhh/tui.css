/* Draws the layout into an array of cells and prints only the changed rows as ANSI */
import { ICON, SAFE, glyphs, gw } from '../cells.js'
import { thumb } from '../layout.js'
import { inlineStyled, sgr, styled } from './theme.js'

/* Keeps control characters in the page from running as terminal commands */
const CONTROL = /[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g
export const plain = s => s.replace(CONTROL, '')

export class Grid {
  constructor(w, h, theme, tops) {
    this.w = w; this.h = h; this.theme = theme; this.tops = tops
    this.base = { fg: theme.fg, bg: theme.bg }
    this.cells = Array.from({ length: w * h }, () => ({ ch: ' ', style: this.base, hit: null }))
    this.panes = []
    this.photos = []
  }

  at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.cells[y * this.w + x] : undefined }

  /* clip: { x0, y0, x1, y1 } */
  write(x, y, text, style, hit, clip) {
    if (y < clip.y0 || y >= clip.y1) return
    for (const g of glyphs(plain(text))) {
      const n = gw(g), whole = x >= clip.x0 && x + n <= clip.x1
      for (let i = 0; i < n; i++) if (x + i >= clip.x0 && x + i < clip.x1)
        Object.assign(this.at(x + i, y), { ch: whole ? (i ? '' : g) : ' ', style, hit })
      x += n
    }
  }

  fill(x, y, w, h, style, hit, clip) {
    for (let r = Math.max(y, clip.y0); r < Math.min(y + h, clip.y1); r++) this.write(x, r, ' '.repeat(w), style, hit, clip)
  }

  paint(view, x, y, clip = { x0: 0, y0: 0, x1: this.w, y1: this.h }, style = this.base, hit = null) {
    PAINT[view.kind](this, view, x, y, clip, style, hit)
  }

  /* Highlights the link under the pointer */
  highlight(node) {
    const style = { ...this.base, fg: this.theme.bg, bg: this.theme.accent }
    for (const c of this.cells) if (c.hit === node) c.style = style
  }

  lines() {
    return Array.from({ length: this.h }, (_, y) => this.cells.slice(y * this.w, (y + 1) * this.w).map(c => c.ch).join('').trimEnd())
  }

  /* Prints rows that differ from the previous screen or are in stale. Sets the cursor again after characters whose width is unreliable */
  diff(prev, stale = new Set()) {
    const rows = new Set()
    let out = ''
    for (let y = 0; y < this.h; y++) {
      const row = this.cells.slice(y * this.w, (y + 1) * this.w)
      if (prev && !stale.has(y) && row.every((c, x) => { const p = prev.cells[y * this.w + x]; return p.ch === c.ch && same(p.style, c.style) })) continue
      rows.add(y)
      out += `\x1b[${y + 1};1H`
      let last = null
      row.forEach((c, x) => {
        if (!c.ch) return
        if (!last || !same(last, c.style)) out += sgr(last = c.style)
        if (SAFE.test(c.ch)) { out += c.ch; return }
        out += ' '.repeat(gw(c.ch)) + `\x1b[${y + 1};${x + 1}H` + c.ch
        if (x + gw(c.ch) < this.w) out += `\x1b[${y + 1};${x + gw(c.ch) + 1}H`
      })
    }
    return { out, rows }
  }
}

const KEYS = ['fg', 'bg', 'bold', 'italic', 'del', 'underline']
const same = (a, b) => a === b || KEYS.every(k => a[k] === b[k])
const crop = (c, x, y, w, h) => ({ x0: Math.max(c.x0, x), y0: Math.max(c.y0, y), x1: Math.min(c.x1, x + w), y1: Math.min(c.y1, y + h) })

const PAINT = {
  box(grid, view, x, y, clip, style, hit) {
    const own = styled(style, view.c, grid.theme), target = view.actor ?? hit
    if (own.bg !== style.bg || view.actor) grid.fill(x, y, view.w, view.h, own, target, clip)
    for (const k of view.kids) grid.paint(k.view, x + k.x, y + k.y, clip, own, target)
  },
  text(grid, view, x, y, clip, style, hit) {
    view.rows.forEach((row, i) => {
      if (y + i < clip.y0 || y + i >= clip.y1) return
      let at = x
      for (const s of row) {
        let own = styled(styled(style, s.actor, grid.theme), s.c, grid.theme)
        if (s.css) own = inlineStyled(own, s.css)
        grid.write(at, y + i, s.t, own, s.src ?? hit, clip)
        if (s.field) field(grid, s.field, at, y + i, s.t.length, 1, clip)
        at += [...glyphs(s.t)].reduce((n, g) => n + gw(g), 0)
      }
    })
  },
  column(grid, view, x, y, clip, style) {
    for (let i = 0; i < view.h; i++) grid.write(x, y + i, view.ch, styled(style, view.c || 't-line', grid.theme), null, clip)
  },
  scroll(grid, view, x, y, clip, style, hit) {
    const max = Math.max(0, view.total - view.h), top = Math.min(max, grid.tops.get(view.node) ?? 0)
    const inside = crop(clip, x, y, view.w, view.h)
    const pane = { node: view.node, x, y, w: view.w, h: view.h, total: view.total, top, max, bar: view.bar && max > 0 }
    grid.panes.push(pane)
    for (const k of view.kids) grid.paint(k.view, x + k.x, y + k.y - top, inside, style, hit)
    if (!pane.bar) return
    const { long, at } = thumb(view.h, view.total, top)
    for (let i = 0; i < long; i++) grid.write(x + view.w, y + at + i, '█', { ...style, fg: grid.theme.fg }, null, clip)
  },
  photo(grid, view, x, y, clip, style, hit) {
    grid.fill(x, y, view.w, view.h, style, view.link ?? hit, clip)
    const shown = crop(clip, x, y, view.w, view.h)
    if (shown.x1 > shown.x0 && shown.y1 > shown.y0) grid.photos.push({ node: view.node, x, y, w: view.w, h: view.h, shown })
  },
  field: (grid, view, x, y, clip) => field(grid, view.node, x, y, view.w, view.h, clip),
}

function field(grid, node, x, y, w, h, clip) {
  const style = { ...grid.base, bg: grid.theme.sel }
  grid.fill(x, y, w, h, style, null, clip)
  const text = node.tagName === 'SELECT' ? node.options[node.selectedIndex]?.text ?? '' : node.value
  const own = { ...style, fg: text ? grid.theme.hi : grid.theme.dim }
  const inner = crop(clip, x, y, w, h)
  ;(text || node.placeholder || '').split('\n').forEach((line, i) => grid.write(x, y + i, line, own, null, inner))
}
