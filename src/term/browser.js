/* History, mouse and keyboard input, screen updates */
import { anchor, locate, locateElement } from '../anchor.js'
import { box, topFromThumb } from '../layout.js'
import { width } from '../cells.js'
import { Grid, plain } from './grid.js'
import { Images } from './images.js'
import { allowed, load, message } from './page.js'
import { THEMES } from './theme.js'
import { open } from './tty.js'

const WHEEL = 3
/* Sideways wheel events that count as a swipe, and the pause in ms that ends one */
const SWIPE = 6, SWIPE_END = 250

/* A cell is 8px wide on the web. Keep that width so images take the same number of cells, and use the real cell ratio for height */
const context = (cols, ratio, image) => ({ w: 8, h: 8 * ratio, cols, styles: new Map(), image, live: () => 1 })

function arrange(page, cols, rows, ratio, image) {
  if (rows && page.host.classList.contains('tui-screen')) return box(context(cols, ratio, image), page.host, cols, rows).view
  const main = box(context(cols - 1, ratio, image), page.host, cols - 1)
  return { kind: 'scroll', node: page.host, w: cols - 1, h: rows ?? main.h, total: main.h, bar: true, kids: [{ x: main.x, y: main.y, view: main.view }] }
}

/* Prints the whole page as text when the output is not a terminal */
export async function print(url, cols) {
  const page = await load(url), noImage = img => ({ state: 'image:', src: img.src })
  const view = arrange(page, cols, undefined, 2.5, noImage)
  const grid = new Grid(cols, Math.max(1, view.total), THEMES.dark, new WeakMap())
  grid.paint(view, 0, 0)
  console.log(grid.lines().join('\n'))
}

function openOutside(url) {
  if (!/^(https?|mailto|file):$/.test(url.protocol)) return
  Bun.spawn([process.platform === 'darwin' ? 'open' : 'xdg-open', url.href], { env: process.env, stdin: 'ignore', stdout: 'ignore', stderr: 'ignore' })
}

export class Browser {
  history = []
  index = -1
  tops = new WeakMap()
  theme = 'dark'
  graphics = false
  ratio = 2.5
  images = new Images(() => this.refresh(true))
  loading = null
  hover = null
  pressed = null
  swiped = { count: 0, time: 0 }
  notice = ''

  get page() { return this.history[this.index] }

  async start(url) {
    const answered = new Promise(done => { this.answered = done })
    this.close = open(e => this.handle(e))
    for (const signal of ['SIGTERM', 'SIGHUP', 'SIGINT']) process.on(signal, () => this.quit())
    for (const type of ['uncaughtException', 'unhandledRejection']) process.on(type, error => { this.close(); console.error(error); process.exit(1) })
    await Promise.race([answered, Bun.sleep(300)])
    await this.go(url)
  }

  quit() {
    process.stdout.write(this.images.clear())
    this.close()
    process.exit(0)
  }

  /* Opening a new address cancels the request in progress */
  async go(url, { replace = false } = {}) {
    this.loading?.abort()
    const job = this.loading = new AbortController()
    this.notice = ''
    this.refresh()
    let page
    try { page = await load(url, job.signal) } catch (error) { page = message(url, 'Could not open the page.', error.message.split('. For more')[0]) }
    if (job.signal.aborted) return
    this.loading = null
    if (!replace) this.history.splice(++this.index)
    this.history[this.index] = page
    this.hover = null
    process.stdout.write(`\x1b]2;${plain(page.title)}\x07`)
    this.refresh(true)
    this.reveal(url.hash)
  }

  move(step) {
    if (!this.history[this.index + step]) return
    this.loading?.abort()
    this.loading = null
    this.index += step
    this.hover = null
    this.notice = ''
    this.refresh(true)
  }

  /* Scrolls to the #id in the address, or to the selected item in a list */
  reveal(hash) {
    const target = anchor(this.page.doc, hash)
    const found = target
      ? locateElement(this.view(), target)
      : locate(this.view(), n => n.matches('.item') && n.matches('.active,[aria-current]:not([aria-current=false])'))
    if (!found?.pane || !target && found.y < found.pane.h) return
    this.scrollTo(found.pane, target ? found.y : found.y - (found.pane.h >> 1))
  }

  activate(node) {
    if (typeof node === 'function') return node()
    if (node.tagName === 'SUMMARY') { node.parentNode.open = !node.parentNode.open; return this.refresh(true) }
    if (!node.matches('a[href]')) { this.notice = 'This button needs JavaScript and does not work in a terminal.'; return this.refresh() }
    const url = URL.parse(node.getAttribute('href'), this.page.base)
    if (!url) return
    if (node.hasAttribute('data-external') || url.protocol === 'mailto:') {
      if (url.protocol === 'file:' && !allowed(url, this.page.url)) return
      return openOutside(url)
    }
    if (!allowed(url, this.page.url)) { this.notice = `Cannot open this address: ${url.protocol}`; return this.refresh() }
    const here = this.page.url
    if (url.hash && url.href.split('#')[0] === here.href.split('#')[0]) return this.reveal(url.hash)
    this.go(url)
  }

  scrollTo({ node, total, h }, top) {
    this.tops.set(node, Math.max(0, Math.min(total - h, top)))
    this.refresh()
  }

  /* Starts from the last requested position so that input arriving before a redraw adds up */
  scrollBy(pane, rows) { this.scrollTo(pane, Math.min(pane.max, this.tops.get(pane.node) ?? 0) + rows) }

  paneAt(x, y) {
    const inside = p => p.max && x >= p.x && x <= p.x + p.w && y >= p.y && y < p.y + p.h
    return this.grid?.panes.findLast(inside)
  }

  handle(e) {
    switch (e.type) {
      case 'mouse': this.images.allowResend(); return this.mouse(e)
      case 'key': this.images.allowResend(); return this.key(e.name)
      case 'lost': return this.images.lost(e.id)
      case 'graphics': this.graphics = true; return this.refresh(true)
      case 'cell': if (e.w && e.h) this.ratio = e.h / e.w; return this.refresh(true)
      case 'background': this.theme = e.light ? 'light' : 'dark'; return this.refresh()
      case 'ready': return this.answered()
      case 'resize': this.grid = null; process.stdout.write('\x1b[2J' + this.images.clear() + '\x1b[16t'); return this.refresh(true)
    }
  }

  mouse({ button, x, y, down }) {
    const hit = this.grid?.at(x, y)?.hit ?? null
    // Side buttons of a mouse
    if (button & 128) return down && this.move(button & 1 ? 1 : -1)
    if ((button & 66) === 66) return this.swipe(button & 1 ? 1 : -1)
    if (button & 64) {
      this.swiped.count = 0
      const pane = this.paneAt(x, y)
      if (pane) this.scrollBy(pane, button & 1 ? WHEEL : -WHEEL)
      return
    }
    if (button & 32) {
      if (this.drag) return this.dragBar(y)
      if (hit !== this.hover) { this.hover = hit; this.refresh() }
      return
    }
    if (button & 3) return
    if (down) {
      const pane = this.paneAt(x, y)
      this.pressed = hit
      this.drag = pane?.bar && x === pane.x + pane.w ? pane : null
      if (this.drag) this.dragBar(y)
      return
    }
    const pressed = this.pressed
    this.pressed = this.drag = null
    if (pressed && pressed === hit) this.activate(hit)
  }

  /* One swipe moves one page, however long it is */
  swipe(step) {
    const now = performance.now(), last = this.swiped
    const fresh = now - last.time > SWIPE_END
    this.swiped = { count: (fresh ? 0 : last.count) + step, time: now, done: !fresh && last.done }
    if (this.swiped.done || Math.abs(this.swiped.count) < SWIPE) return
    this.swiped.done = true
    this.move(step)
  }

  dragBar(y) { this.scrollTo(this.drag, topFromThumb(this.drag.h, this.drag.total, y - this.drag.y)) }

  key(name) {
    const pane = this.grid?.panes.findLast(p => p.max)
    const by = { up: -1, down: 1, pageup: -(pane?.h - 2), pagedown: pane?.h - 2, home: -Infinity, end: Infinity }[name]
    if (by !== undefined) return pane && this.scrollBy(pane, by)
    if (name === 'quit') return this.quit()
    if (name === 'back') return this.move(-1)
    if (name === 'forward') return this.move(1)
    if (name === 'reload') return this.page && this.go(this.page.url, { replace: true })
    this.theme = this.theme === 'dark' ? 'light' : 'dark'
    this.refresh()
  }

  /* ---------- Screen ---------- */
  refresh(relayout = false) {
    if (relayout) this.arranged = null
    if (this.queued) return
    this.queued = true
    setImmediate(() => { this.queued = false; this.draw() })
  }

  view() {
    const image = img => this.graphics ? this.images.size(img.getAttribute('src'), this.page.base) : { state: 'image:' }
    return this.arranged ??= arrange(this.page, process.stdout.columns, process.stdout.rows - 1, this.ratio, image)
  }

  draw() {
    const { columns: w, rows: h } = process.stdout
    const grid = new Grid(w, h, THEMES[this.theme], this.tops)
    if (w >= 20 && h >= 6) {
      if (this.page) grid.paint(this.view(), 0, 1)
      this.toolbar(grid)
    }
    if (this.hover) grid.highlight(this.hover)
    const text = stale => grid.diff(this.grid, stale)
    const out = this.graphics && this.page ? this.images.draw(grid.photos, this.page.base, text) : text().out
    this.grid = grid
    if (out) process.stdout.write('\x1b[?2026h' + out + '\x1b[?2026l')
  }

  toolbar(grid) {
    const { theme, w } = grid, bar = { fg: theme.fg, bg: theme.sel }, clip = { x0: 0, y0: 0, x1: w, y1: 1 }
    grid.fill(0, 0, w, 1, bar, null, clip)
    const buttons = [
      ['← Back', this.index > 0 && this.buttons.back],
      ['→', this.index < this.history.length - 1 && this.buttons.forward],
      ['↻', this.page && this.buttons.reload],
    ]
    let x = 0
    for (const [label, act] of buttons) {
      grid.write(x, 0, ` ${label} `, act ? bar : { ...bar, fg: theme.dim }, act || null, clip)
      x += width(label) + 2
    }
    const right = [[THEMES.dark === theme ? 'light' : 'dark', this.buttons.theme], ['✕', this.buttons.quit]]
    let end = w
    for (const [label, act] of right.reverse()) {
      end -= width(label) + 2
      grid.write(end, 0, ` ${label} `, bar, act, clip)
    }
    const link = this.hover?.getAttribute?.('href')
    const text = this.loading ? 'Loading...' : this.notice || (link ? URL.parse(link, this.page.base)?.href ?? '' : this.page?.url.href ?? '')
    const color = this.notice && !this.loading ? theme.warn : link ? theme.link : theme.dim
    grid.write(x + 1, 0, text, { ...bar, fg: color }, null, { ...clip, x1: end - 1 })
  }

  buttons = { back: () => this.move(-1), forward: () => this.move(1), reload: () => this.key('reload'), theme: () => this.key('theme'), quit: () => this.quit() }
}
