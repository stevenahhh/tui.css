/* Turns inline elements into segments */
import { width } from './cells.js'
import { styleOf } from './style.js'

export const TEXT = 3, ELEMENT = 1
export const SKIP = 'script,style,template,link,meta,title,noscript,datalist'
export const isActive = n => n.classList.contains('active') || n.matches('[aria-current]:not([aria-current=false]),[aria-selected=true],[aria-pressed=true]')
export const join = (...c) => c.flat().filter(Boolean).join(' ')

const INLINE = { CODE: 't-code', STRONG: 't-bold t-hi', B: 't-bold t-hi', EM: 't-italic', I: 't-italic', DEL: 't-del', S: 't-del', SUP: 't-sup', SUB: 't-sub', MARK: 'b-accent' }

export function inline(ctx, node, st = {}) {
  if (node.nodeType === TEXT) return [{ ...st, t: node.data }]
  if (node.nodeType !== ELEMENT || node.matches(SKIP)) return []
  const s = styleOf(ctx, node)
  if (s.hidden) return []
  const next = { ...st, c: join(st.c, INLINE[node.tagName], s.c) }
  const label = () => node.textContent.trim().replace(/\s+/g, ' ')
  switch (node.tagName) {
    case 'BR': return [{ t: '', br: true }]
    case 'KBD': return [{ ...next, t: `[${label()}]`, nb: true }]
    case 'SELECT': return [{ t: ' '.repeat(s.w ?? Math.max(4, ...[...node.options].map(o => width(o.text)))), nb: true, field: node }, { t: '▾', c: 't-dim' }]
    case 'INPUT':
      if (node.type === 'checkbox') return [{ ...next, t: node.checked ? '[x]' : '[ ]', nb: true, src: node, actor: 'toggle' }]
      if (node.type === 'radio') return [{ ...next, t: node.checked ? '(•)' : '( )', nb: true, src: node, actor: 'toggle' }]
      if (node.type === 'hidden') return []
      return [{ t: ' '.repeat(s.w ?? node.size), nb: true, field: node }]
    case 'PROGRESS': return [{ ...next, t: gauge(node, s.w ?? 20), nb: true }]
  }
  if (node.classList.contains('badge')) return [{ ...next, t: ` ${label()} `, nb: true, c: join(next.c, 'badge') }]
  if (node.classList.contains('btn')) return [{ t: ` ${label()} `, nb: true, src: node, actor: join('btn', isActive(node) && 'active', next.c) }]
  if (node.matches('a[href],button')) Object.assign(next, { src: node, actor: 't-link' })
  // Inline styles that do not change the cell width apply as they are
  for (const p of ['color', 'background-color', 'font-weight', 'font-style', 'text-decoration-line']) {
    const v = node.style.getPropertyValue(p)
    if (v) next.css = `${next.css ?? ''}${p}:${v};`
  }
  return [...node.childNodes].flatMap(n => inline(ctx, n, next))
}

export function gauge(node, w) {
  const rate = node.max ? Math.min(1, node.value / node.max) : 0
  const bar = Math.max(1, w - 5), on = Math.round(bar * rate)
  return '█'.repeat(on) + '░'.repeat(bar - on) + `${Math.round(rate * 100)}%`.padStart(5)
}
