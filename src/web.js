/* class="tui" 안의 HTML을 읽어 글자 격자로 그린다.
   원본 HTML은 그대로 두고 화면은 Shadow DOM에 그리므로, 이벤트와 DOM 수정은 평소처럼 쓰면 된다. */
import { anchor, locateElement } from './anchor.js'
import { ICON, SAFE, glyphs, gw, width } from './cells.js'
import { LIVE, box, thumb, topFromThumb } from './layout.js'

const el = (tag, className = '', props = {}) => Object.assign(document.createElement(tag), { className }, props)
const size = (ctx, node, w, h) => { node.style.width = w * ctx.w + 'px'; node.style.height = h * ctx.h + 'px' }
const move = (ctx, node, x, y) => { node.style.left = x * ctx.w + 'px'; node.style.top = y * ctx.h + 'px' }

/* ---------- 줄 ---------- */
const JOINED = '│├┤┼┬┴╭╮╰╯'
function emit(ctx, parent, str) {
  let run = '', kind = 0
  const flush = () => {
    if (run) parent.append(kind ? el('span', 'v', { textContent: run }) : run)
    run = ''
  }
  for (const g of glyphs(str)) {
    const k = JOINED.includes(g) ? 1 : 0
    if (k !== kind) flush()
    kind = k
    if (SAFE.test(g)) { run += g; continue }
    // 폰트에 없을 수 있는 글자는 칸 폭을 직접 고정한다
    flush()
    const cell = el('span', ICON.test(g) ? 'n icon' : 'n', { textContent: g })
    cell.style.width = gw(g) * ctx.w + 'px'
    parent.append(cell)
  }
  flush()
}

function emitRow(ctx, parent, row) {
  let group = null
  for (const s of row) {
    if (s.src) {
      if (group?.src !== s.src) { group = { src: s.src, out: actor(ctx, s.src, s.actor ?? '') }; parent.append(group.out) }
    } else group = null
    const at = group?.out ?? parent
    if (s.field) {
      const cell = el('span', 'cell')
      cell.style.width = width(s.t) * ctx.w + 'px'
      cell.append(field(ctx, s.field, width(s.t), 1))
      at.append(cell)
    } else if (s.c || s.css) {
      const span = el('span', s.c ?? '')
      if (s.css) span.style.cssText = s.css
      emit(ctx, span, s.t)
      at.append(span)
    } else emit(ctx, at, s.t)
  }
}

/* 원본 요소를 누를 수 있는 화면 요소로 만든다. 클릭은 원본으로 전달한다 */
function actor(ctx, src, className) {
  const link = src.matches('a[href]')
  const out = el(link ? 'a' : 'button', className)
  if (link) { out.href = src.href; out.target = src.target; out.rel = src.rel }
  else {
    out.type = 'button'
    out.disabled = !!src.disabled
    if (src.matches('input')) { out.setAttribute('role', src.type); out.setAttribute('aria-checked', src.checked) }
    if (src.matches('summary')) out.setAttribute('aria-expanded', src.parentNode.open)
  }
  for (const a of ['aria-label', 'aria-current', 'aria-pressed', 'aria-expanded', 'title'])
    if (src.hasAttribute(a)) out.setAttribute(a, src.getAttribute(a))
  ctx.sources.set(out, src)
  return out
}

function field(ctx, src, w, h) {
  const out = el(src.tagName.toLowerCase(), 'field')
  if (src.matches('select')) out.append(...[...src.options].map(o => o.cloneNode(true)))
  else {
    if (src.matches('input')) out.type = src.type
    out.placeholder = src.placeholder
    out.readOnly = src.readOnly
  }
  out.value = src.value
  out.disabled = src.disabled
  const label = src.getAttribute('aria-label') ?? src.labels?.[0]?.textContent.trim()
  if (label) out.setAttribute('aria-label', label)
  size(ctx, out, w, h)
  ctx.sources.set(out, src)
  for (const type of ['input', 'change']) out.addEventListener(type, () => {
    src.value = out.value
    src.dispatchEvent(new Event(type, { bubbles: true }))
  })
  out.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing && src.matches('input') && src.form) { e.preventDefault(); src.form.requestSubmit() }
  })
  return out
}

/* ---------- 상자 ---------- */
function paint(ctx, view, x, y) {
  const out = PAINT[view.kind](ctx, view)
  if (view.kind !== 'column') size(ctx, out, view.w, view.h)
  move(ctx, out, x, y)
  return out
}
const PAINT = {
  box(ctx, view) {
    const out = view.actor ? actor(ctx, view.actor, view.c) : el('div', view.c)
    for (const k of view.kids) {
      out.append(paint(ctx, k.view, k.x, k.y))
      if (k.view.kind === 'scroll') scrollBar(ctx, out, k)
    }
    return out
  },
  text(ctx, view) {
    const out = el('div', 'text')
    for (const r of view.rows) {
      const row = el('div', 'row')
      emitRow(ctx, row, r)
      out.append(row)
    }
    return out
  },
  /* 세로선은 줄 간격을 절반으로 줄여 겹쳐 그려야 끊기지 않는다 */
  column(ctx, view) {
    const out = el('div', 'col ' + view.c, { textContent: Array(Math.max(0, view.h * 2)).fill(view.ch).join('\n') })
    out.setAttribute('aria-hidden', 'true')
    return out
  },
  photo(ctx, { node, link }) {
    const out = link ? actor(ctx, link, 'box') : el('div', 'box')
    out.append(el('img', 'photo', { src: node.src, alt: node.alt }))
    return out
  },
  /* slot으로 연결하므로 화면을 다시 그려도 iframe이 다시 로드되지 않는다 */
  live(ctx, { node }) {
    const out = el('div', 'slot')
    out.append(el('slot', '', { name: node.slot }))
    return out
  },
  field: (ctx, { node, w, h }) => field(ctx, node, w, h),
  scroll,
}

/* 스크롤은 줄 단위로 움직인다 */
const tops = new WeakMap()
function scroll(ctx, { node, h, total, kids }) {
  const pane = el('div', 'pane', { tabIndex: 0 }), sheet = el('div')
  pane.setAttribute('role', 'region')
  if (node.dataset.title) pane.setAttribute('aria-label', node.dataset.title)
  size(ctx, sheet, 1, total)
  pane.append(...kids.map(k => paint(ctx, k.view, k.x, k.y)), sheet)
  ctx.sources.set(pane, node)
  ctx.after.push(() => { pane.scrollTop = (tops.get(node) ?? 0) * ctx.h })

  let rest = 0
  pane.addEventListener('wheel', e => {
    if (e.ctrlKey || total <= h) return
    e.preventDefault()
    rest += e.deltaMode ? e.deltaY * ctx.h : e.deltaY
    const lines = Math.trunc(rest / ctx.h)
    rest -= lines * ctx.h
    pane.scrollTop += lines * ctx.h
  }, { passive: false })
  pane.addEventListener('scrollend', () => { pane.scrollTop = Math.round(pane.scrollTop / ctx.h) * ctx.h })
  pane.addEventListener('scroll', () => tops.set(node, pane.scrollTop / ctx.h))
  return pane
}

/* 스크롤 막대는 오른쪽 테두리 칸에 글자로 그린다 */
function scrollBar(ctx, out, { x, y, view: { w, h, total, bar } }) {
  if (!bar || total <= h) return
  const pane = out.lastElementChild, track = el('div', 'track')
  const knob = paint(ctx, { kind: 'column', ch: '█', h: thumb(h, total, 0).long, c: 'thumb' }, x + w, y)
  move(ctx, track, x + w, y); size(ctx, track, 1, h)
  out.append(knob, track)
  const follow = () => move(ctx, knob, x + w, y + thumb(h, total, pane.scrollTop / ctx.h).at)
  const jump = e => { pane.scrollTop = topFromThumb(h, total, (e.clientY - track.getBoundingClientRect().top) / ctx.h) * ctx.h }
  track.onpointerdown = e => { track.setPointerCapture(e.pointerId); jump(e) }
  track.onpointermove = e => { if (track.hasPointerCapture(e.pointerId)) jump(e) }
  pane.addEventListener('scroll', follow)
  ctx.after.push(follow)
}

/* ---------- 이미지와 원본 요소 ---------- */
const hosts = new Set()
const photos = new Map()
function image({ src }) {
  if (!photos.has(src)) {
    const img = new Image()
    const done = info => { photos.set(src, info); hosts.forEach(h => h.schedule()) }
    photos.set(src, { state: '…' })
    img.src = src
    img.decode().then(() => done({ w: img.naturalWidth, h: img.naturalHeight }), () => done({ state: '✕' }))
  }
  return photos.get(src)
}

let serial = 0
function adopt(host, watcher) {
  for (const node of host.querySelectorAll(LIVE)) {
    if (node.closest('[slot^=tui-]') || node.parentElement.closest(LIVE)) continue
    const mark = el('tui-live')
    mark.live = node
    if (node.classList.contains('wide')) mark.className = 'wide'
    node.replaceWith(mark)
    node.slot = `tui-${++serial}`
    host.append(node)
    host.lives.set(node, mark)
    watcher.observe(node)
  }
  for (const [node, mark] of host.lives) if (!mark.isConnected) {
    watcher.unobserve(node); node.remove(); host.lives.delete(node)
  }
}
const liveRows = (node, ch) => Math.max(1, Math.ceil(node.offsetHeight / ch))

/* ---------- 연결 ---------- */
const sheet = document.currentScript.src.replace(/\.js(\?.*)?$/, '.css')

function mount(host) {
  const shadow = host.attachShadow({ mode: 'open' })
  const root = el('div', 'tui-root')
  let styled = false
  shadow.append(el('link', '', { rel: 'stylesheet', href: sheet, onload() { styled = true; schedule() } }), root)
  host.lives = new Map()
  let ctx = null, main = null, queued = false, composing = false, pressed = false

  const draw = () => {
    queued = false
    if (composing || pressed || !styled) return
    const css = getComputedStyle(host)
    const cw = parseFloat(css.fontSize) / 2, ch = parseFloat(css.lineHeight)
    const cols = Math.floor(host.clientWidth / cw)
    if (!cols) return
    adopt(host, liveSize)
    const screen = host.classList.contains('tui-screen')
    const active = shadow.activeElement, focused = ctx?.sources.get(active)
    const caret = active?.selectionStart
    const heights = new Map()
    ctx = {
      w: cw, h: ch, cols, styles: new Map(), image, heights, sources: new WeakMap(), after: [],
      live(node, w) {
        node.style.width = w * cw + 'px'
        node.style.margin = '0'
        if (getComputedStyle(node).display === 'inline') node.style.display = 'block'
        heights.set(node, liveRows(node, ch))
        return heights.get(node)
      },
    }
    const first = !main
    main = box(ctx, host, cols, screen ? Math.floor(host.clientHeight / ch) : undefined)
    root.replaceChildren(paint(ctx, main.view, main.x, main.y))
    size(ctx, root, cols, main.h)
    root.style.left = Math.floor((host.clientWidth - cols * cw) / 2) + 'px'
    ctx.after.forEach(f => f())
    if (focused) {
      const again = [...root.querySelectorAll('a,button,.pane,.field')].find(n => ctx.sources.get(n) === focused)
      again?.focus({ preventScroll: true })
      if (caret != null && again?.setSelectionRange && again.type !== 'number') again.setSelectionRange(caret, caret)
    }
    host.dataset.tuiReady = ''
    changes.takeRecords()
    if (first) reveal()
    // 처음 자리를 잡은 요소는 폭이 정해진 뒤에야 높이를 알 수 있다
    if ([...heights].some(([n, h]) => liveRows(n, ch) !== h)) schedule()
  }
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(draw) } }
  // 원본 요소는 화면에 없으므로 브라우저 대신 #id 위치로 이동한다
  const reveal = () => {
    const target = anchor(document, location.hash)
    const found = main && target && host.contains(target) && locateElement(main.view, target)
    if (!found) return
    if (found.pane) { tops.set(found.pane.node, found.y); schedule() }
    else scrollTo(0, scrollY + root.getBoundingClientRect().top + found.y * ctx.h)
  }
  addEventListener('hashchange', reveal)

  const changes = new MutationObserver(records => {
    if (records.some(r => !(r.target.nodeType === Node.ELEMENT_NODE ? r.target : r.target.parentElement)?.closest('[slot^=tui-]'))) schedule()
  })
  changes.observe(host, { subtree: true, childList: true, attributes: true, characterData: true })
  const liveSize = new ResizeObserver(entries => {
    if (entries.some(e => ctx?.heights.get(e.target) !== liveRows(e.target, ctx.h))) schedule()
  })
  let seen = ''
  new ResizeObserver(() => {
    const now = host.classList.contains('tui-screen') ? `${host.clientWidth}x${host.clientHeight}` : `${host.clientWidth}`
    if (now !== seen) { seen = now; schedule() }
  }).observe(host)

  root.addEventListener('click', e => {
    const out = e.target.closest('a,button'), src = out && ctx.sources.get(out)
    if (!src) return
    e.preventDefault()
    e.stopPropagation()
    const followed = src.dispatchEvent(new MouseEvent('click', {
      bubbles: true, cancelable: true, view: window, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey,
    }))
    // 같은 #id를 다시 누르면 hashchange가 발생하지 않는다
    if (followed && src.hash && src.href === location.href) reveal()
  })
  // checked와 value는 속성 변경으로 감지되지 않는다
  host.addEventListener('change', schedule)
  host.addEventListener('toggle', schedule, true)
  // 한글을 조합하는 동안 다시 그리면 조합이 끊긴다
  root.addEventListener('compositionstart', () => { composing = true })
  root.addEventListener('compositionend', () => { composing = false; schedule() })

  // 누르는 도중에 다시 그리면 버튼이 교체되어 click이 발생하지 않는다
  root.addEventListener('pointerdown', () => { pressed = true })
  for (const type of ['pointerup', 'pointercancel'])
    addEventListener(type, () => { if (pressed) setTimeout(() => { pressed = false; schedule() }) }, true)

  hosts.add({ host, schedule })
  schedule()
}

window.TUI = {
  mount,
  width,
  scrollTop(node, row) {
    if (row === undefined) return tops.get(node) ?? 0
    tops.set(node, row)
    for (const h of hosts) if (h.host.contains(node)) h.schedule()
  },
}
const start = () => document.querySelectorAll('.tui').forEach(h => h.shadowRoot || mount(h))
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start)
else start()
