/* Box layout. Reads the DOM and draws nothing; the web (src/web.js) and the terminal (src/term/) each draw the result.

   ctx: { w, h: pixel size of a cell, cols, styles: Map,
          image(img) -> { w, h } | { state }, live(node, cells) -> rows }
   Placed box: { view, x, y, w, h }. x and y are relative to the space given by the parent; h includes the margins
   view: { kind: 'box' | 'text' | 'column' | 'scroll' | 'photo' | 'live' | 'field', w, h, ... } */
import { cut, cutRow, hardWrap, natural, pad, width, wrap } from './cells.js'
import { ELEMENT, SKIP, TEXT, gauge, inline, isActive, join } from './inline.js'
import { styleOf } from './style.js'

const BLOCK = 'address,article,aside,blockquote,details,dd,div,dl,dt,fieldset,figcaption,figure,footer,form,h1,h2,h3,h4,h5,h6,header,hr,img,li,main,nav,ol,p,pre,section,table,textarea,ul,tui-live'
/* Elements that cannot be turned into text */
export const LIVE = 'iframe,video,audio,canvas,svg,object,embed,.live'

const isBlock = (ctx, n) => {
  if (n.nodeType !== ELEMENT) return false
  const s = styleOf(ctx, n)
  return n.matches(BLOCK) || s.row || s.panel || s.item || !!n.querySelector('img,tui-live')
}

const place = view => ({ view, x: 0, y: 0, w: view.w, h: view.h })
const textBox = (rows, w, align) => place({ kind: 'text', rows: align ? rows.map(r => pad(r, w, align)) : rows, w, h: rows.length })
const column = (ch, x, y, h, c) => ({ x, y, view: { kind: 'column', ch, w: 1, h, c } })
const fill = (boxes, h) => ({ boxes, h })

/* Splits children into runs of text and blocks */
function units(ctx, node, st, except) {
  const out = []
  let run = []
  const flush = () => { if (run.some(s => s.t.trim() || s.nb)) out.push({ segs: run }); run = [] }
  for (const n of node.childNodes) {
    if (n === except) continue
    if (isBlock(ctx, n)) { flush(); if (!n.matches(SKIP) && !styleOf(ctx, n).hidden) out.push({ node: n }) }
    else run.push(...inline(ctx, n, st))
  }
  flush()
  return out
}

function naturalWidth(ctx, node) {
  if (!isBlock(ctx, node)) return natural(inline(ctx, node))
  const s = styleOf(ctx, node)
  if (s.w != null) return s.w
  if (node.matches('img,tui-live,hr,textarea')) return Infinity
  const widths = units(ctx, node, {}).map(u => u.segs ? natural(u.segs) : naturalWidth(ctx, u.node))
  const inner = s.row ? widths.reduce((a, b) => a + b, 0) + (s.gap ?? 0) * Math.max(0, widths.length - 1) : Math.max(0, ...widths)
  return inner + s.pl + s.pr + (s.panel ? 2 : 0)
}

export function box(ctx, node, w, h, st = {}, sized = false) {
  const s = styleOf(ctx, node), b = s.panel ? 1 : 0
  const ml = s.ml === 'auto' ? 0 : s.ml, mr = s.mr === 'auto' ? 0 : s.mr
  const room = Math.max(1, w - ml - mr)
  const W = sized ? room : Math.min(room, s['max-w'] ?? Infinity, s.w ?? (s.ratio ? Math.floor(room * s.ratio) : room))
  const x = s.ml === 'auto' ? s.mr === 'auto' ? (w - W) >> 1 : w - mr - W : ml
  const edge = 2 * b + s.pt + s.pb
  const given = h != null ? h - s.mt - s.mb : s.h
  const iw = Math.max(1, W - 2 * b - s.pl - s.pr), ih = given != null ? Math.max(0, given - edge) : undefined
  const inner = content(ctx, node, s, iw, ih, { ...st, c: join(st.c, s.c) })
  const H = (ih ?? inner.h) + edge

  const actor = node.matches('a[href],button') && node.classList.contains('item') ? node : undefined
  const kids = b ? border(node, s, W, H) : []
  if (node.tagName === 'BLOCKQUOTE') kids.push(column('│', b, b, H - 2 * b, ''))
  if (s.scroll && ih != null) kids.push({ x: b, y: b, view: {
    kind: 'scroll', node, w: W - 2 * b, h: H - 2 * b, total: inner.h + s.pt + s.pb, bar: !!b,
    kids: inner.boxes.map(k => ({ x: s.pl + k.x, y: s.pt + k.y, view: k.view })),
  } })
  else for (const k of inner.boxes) kids.push({ x: b + s.pl + k.x, y: b + s.pt + k.y, view: k.view })
  const view = { kind: 'box', node, actor, w: W, h: H, c: join('box', actor && 'item', s.bg, isActive(node) && 'active'), kids }
  return { view, x, y: s.mt, w: W, h: H + s.mt + s.mb }
}

function border(node, s, W, H) {
  const line = s.border ?? 't-line'
  const title = node.dataset.title ?? (node.tagName === 'PRE' ? node.firstElementChild?.className.match(/language-(\S+)/)?.[1] : '')
  const name = title && W > 8 ? cut(title, W - 6) : ''
  const top = name
    ? [{ t: '╭─ ', c: line }, { t: name, c: s.border ?? 't-dim' }, { t: ` ${'─'.repeat(W - 5 - width(name))}╮`, c: line }]
    : [{ t: `╭${'─'.repeat(Math.max(0, W - 2))}╮`, c: line }]
  return [
    { x: 0, y: 0, view: textBox([top], W).view },
    { x: 0, y: H - 1, view: textBox([[{ t: `╰${'─'.repeat(Math.max(0, W - 2))}╯`, c: line }]], W).view },
    column('│', 0, 1, H - 2, line), column('│', W - 1, 1, H - 2, line),
  ]
}

function content(ctx, node, s, w, h, st) {
  const text = (rows, align = s.align) => fill([textBox(rows, w, align)], rows.length)
  if (s.item) {
    const end = [...node.children].find(n => n.classList.contains('end'))
    const tail = end ? inline(ctx, end, st) : [], tailW = end ? natural(tail) : 0
    const line = [...node.childNodes].filter(n => n !== end).flatMap(n => inline(ctx, n, st))
    const row = cutRow(wrap(line, Infinity)[0], w - (tailW ? tailW + 2 : 0))
    return text([tailW ? [...pad(row, w - tailW), ...wrap(tail, Infinity)[0]] : row], null)
  }
  switch (node.tagName) {
    case 'HR': return text([[{ t: '─'.repeat(w), c: 't-line' }]])
    case 'H1': case 'H2': case 'H3': case 'H4': case 'H5': case 'H6': {
      const mark = '#'.repeat(+node.tagName[1]) + ' '
      const rows = wrap([...node.childNodes].flatMap(n => inline(ctx, n, { ...st, c: join('t-accent t-bold', st.c) })), w - mark.length)
      return text(rows.map((r, i) => [{ t: i ? ' '.repeat(mark.length) : mark, c: 't-dim' }, ...r]))
    }
    case 'PRE': return text(node.textContent.replace(/\n$/, '').replaceAll('\t', '    ').split('\n')
      .flatMap(l => hardWrap(l, w)).map(t => [{ t, c: 't-code' }]))
    case 'TABLE': return text(table(ctx, node, w, st), null)
    case 'IMG': return photo(ctx, node, w)
    case 'TUI-LIVE': {
      const rows = ctx.live(node.live, w)
      return fill([place({ kind: 'live', node: node.live, w, h: rows })], rows)
    }
    case 'TEXTAREA': {
      const rows = h ?? +node.rows
      return fill([place({ kind: 'field', node, w, h: rows })], rows)
    }
    case 'UL': case 'OL': return list(ctx, node, s, w, st)
    case 'DETAILS': return details(ctx, node, w, st)
  }
  return s.row ? hstack(ctx, node, s, w, h, st) : vstack(ctx, units(ctx, node, st), s, w, h, st)
}

function vstack(ctx, list, s, w, h, st) {
  const gap = s.gap ?? (s.prose ? 1 : 0)
  const fit = u => u.node && styleOf(ctx, u.node).wide ? w : Math.min(w, s.measure ?? w)
  const make = (u, height) => u.segs ? textBox(wrap(u.segs, fit(u)), fit(u), s.align) : box(ctx, u.node, fit(u), height, st)
  const grows = u => h != null && u.node && styleOf(ctx, u.node).grow
  const boxes = list.map(u => grows(u) ? null : make(u))
  const flexible = list.filter(grows).length
  if (flexible) {
    let free = h - boxes.reduce((n, b) => n + (b?.h ?? 0), 0) - gap * (list.length - 1), left = flexible
    list.forEach((u, i) => {
      if (boxes[i]) return
      const part = Math.max(1, Math.floor(free / left--))
      free -= part
      boxes[i] = make(u, part)
    })
  }
  let y = 0
  for (const b of boxes) { b.y += y; y += b.h + gap }
  return fill(boxes, Math.max(0, y - gap))
}

function hstack(ctx, node, s, w, h, st) {
  const gap = s.gap ?? 0
  const kids = [...node.childNodes].flatMap(n => {
    if (n.nodeType === TEXT) return n.data.trim() ? [{ segs: [{ ...st, t: n.data.trim() }], s: { ml: 0, mr: 0 } }] : []
    if (n.nodeType !== ELEMENT || n.matches(SKIP) || styleOf(ctx, n).hidden) return []
    return [{ node: n, s: styleOf(ctx, n), block: isBlock(ctx, n) }]
  })
  const num = v => v === 'auto' ? 0 : v
  for (const k of kids) {
    const own = k.segs ? natural(k.segs) : k.s.ratio === 1 ? w : k.s.ratio ? Math.floor((w - gap * (kids.length - 1)) * k.s.ratio) : k.s.w ?? (k.s.grow ? 0 : naturalWidth(ctx, k.node))
    k.w = Math.min(w, own + num(k.s.ml) + num(k.s.mr))
  }
  // Move to the next line when there is no room
  const lines = [[]]
  let used = 0
  for (const k of kids) {
    const need = Math.max(k.w, k.s.grow ? 1 : 0) + (lines.at(-1).length ? gap : 0)
    if (lines.at(-1).length && used + need > w) { lines.push([]); used = 0 }
    lines.at(-1).push(k)
    used += need
  }
  const boxes = []
  let y = 0
  for (const line of lines) {
    let free = w - line.reduce((n, k) => n + k.w, 0) - gap * (line.length - 1)
    let growing = line.filter(k => k.s.grow).length
    for (const k of line) if (k.s.grow) { const part = Math.floor(free / growing--); k.w += part; free -= part }
    const height = lines.length === 1 ? h : undefined
    const make = (k, tall) => {
      if (k.block) return box(ctx, k.node, k.w, tall, st, true)
      let segs = k.segs ?? inline(ctx, k.node, st)
      if (k.s.grow) segs = segs.map(g => g.field || k.node.matches('progress') ? { ...g, t: g.field ? ' '.repeat(k.w) : gauge(k.node, k.w) } : g)
      return textBox(wrap(segs, k.w), k.w, k.s.align)
    }
    let made = line.map(k => make(k, k.block ? height : undefined))
    const tall = Math.max(0, ...made.map(b => b.h))
    if (height == null) made = made.map((b, i) => line[i].s.panel && b.h < tall ? make(line[i], tall) : b)
    let x = 0
    line.forEach((k, i) => {
      if (k.s.ml === 'auto') { x += free; free = 0 }
      if (!k.block) made[i].x += num(k.s.ml)
      made[i].x += x; made[i].y += y
      x += k.w + gap
      boxes.push(made[i])
    })
    y += height ?? tall
  }
  return fill(boxes, y)
}

function list(ctx, node, s, w, st) {
  const boxes = []
  let y = 0, n = node.start ?? 1
  for (const li of node.children) {
    if (li.matches(SKIP) || styleOf(ctx, li).hidden) continue
    const mark = node.tagName === 'OL' ? `${n++}. ` : '• ', mw = width(mark)
    const item = box(ctx, li, w - mw, undefined, st)
    if (li.querySelector(':scope > p') && boxes.length) y++
    const dot = textBox([[{ t: mark, c: 't-dim' }]], mw)
    dot.y = y; item.x += mw; item.y += y
    boxes.push(dot, item)
    y += item.h + (s.gap ?? 0)
  }
  return fill(boxes, Math.max(0, y - (boxes.length ? s.gap ?? 0 : 0)))
}

function details(ctx, node, w, st) {
  const summary = node.querySelector(':scope > summary')
  const label = [{ t: `[${node.open ? '-' : '+'}] ${summary?.textContent.trim() ?? ''}`, src: summary, actor: 'toggle t-accent t-bold' }]
  const head = textBox(wrap(label, w), w)
  if (!node.open) return fill([head], head.h)
  const inner = vstack(ctx, units(ctx, node, st, summary), { gap: 1 }, Math.max(1, w - 4), undefined, st)
  for (const b of inner.boxes) { b.x += 4; b.y += head.h + 1 }
  return fill([head, ...inner.boxes], head.h + 1 + inner.h)
}

function table(ctx, node, max, st) {
  const cells = [...node.rows].map(tr => [...tr.cells].map(c => ({
    align: c.getAttribute('align') || styleOf(ctx, c).align,
    segs: [...c.childNodes].flatMap(n => inline(ctx, n, c.tagName === 'TH' ? { ...st, c: 't-bold t-hi' } : st)),
  })))
  const count = Math.max(0, ...cells.map(r => r.length))
  if (!count) return []
  const widths = Array.from({ length: count }, (_, i) => Math.max(2, ...cells.map(r => natural(r[i]?.segs ?? []))))
  const over = () => widths.reduce((a, b) => a + b) > max - 3 * count - 1
  while (over() && Math.max(...widths) > 2) widths[widths.indexOf(Math.max(...widths))]--
  const rule = (a, b, c) => [{ t: a + widths.map(w => '─'.repeat(w + 2)).join(b) + c, c: 't-line' }]
  return [
    rule('╭', '┬', '╮'),
    ...cells.flatMap((r, i) => {
      const cols = widths.map((w, k) => wrap(r[k]?.segs ?? [], w))
      const lines = Array.from({ length: Math.max(...cols.map(c => c.length)) }, (_, y) =>
        [...cols.flatMap((c, k) => [{ t: k ? ' │ ' : '│ ', c: 't-line' }, ...pad(c[y] ?? [], widths[k], r[k]?.align)]), { t: ' │', c: 't-line' }])
      return i ? [rule('├', '┼', '┤'), ...lines] : lines
    }),
    rule('╰', '┴', '╯'),
  ]
}

/* Images keep their original resolution; only the space they take is fitted to the grid */
function photo(ctx, node, w) {
  const known = ctx.image(node), link = node.closest('a[href]')
  if (!known.w) {
    const rows = wrap([{ t: `[${known.state} ${node.alt || 'image'}]`, c: 't-dim' }], w)
    return fill([textBox(rows, w)], rows.length)
  }
  const want = parseFloat(node.getAttribute('width')) || known.w
  const cols = Math.max(1, Math.min(w, Math.round(want / ctx.w)))
  const rows = Math.max(1, Math.round(cols * ctx.w * known.h / known.w / ctx.h))
  return fill([place({ kind: 'photo', node, link, w: cols, h: rows })], rows)
}

/* Length and position of the scrollbar thumb, shared by the web and the terminal */
export function thumb(rows, total, top) {
  const long = Math.max(1, Math.round(rows * rows / total))
  return { long, at: Math.round(top / (total - rows) * (rows - long)) }
}
export const topFromThumb = (rows, total, at) => {
  const { long } = thumb(rows, total, 0)
  return Math.min(total - rows, Math.max(0, Math.round((at - long / 2) / Math.max(1, rows - long) * (total - rows))))
}
