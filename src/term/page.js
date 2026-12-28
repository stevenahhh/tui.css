/* Loads an address as a document ready for layout. Scripts in the page do not run */
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Window } from 'happy-dom'
import { LIVE } from '../layout.js'
import pkg from '../../package.json'

const LIMIT = 20 * 1024 * 1024
const HEADERS = { 'user-agent': `tui.css/${pkg.version} (terminal browser)`, accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }

export function toURL(address) {
  if (existsSync(address)) return pathToFileURL(resolve(address))
  if (/^(https?|file):/i.test(address)) return new URL(address)
  return new URL((/^(localhost|127\.|\[::1\])/.test(address) ? 'http://' : 'https://') + address)
}

/* Keeps web pages from opening local files */
export function allowed(url, from) {
  if (!/^(https?|file):$/.test(url.protocol)) return false
  return url.protocol !== 'file:' || !from || from.protocol === 'file:'
}

export async function read(url, signal) {
  if (url.protocol === 'file:') {
    const file = Bun.file(url)
    if (!await file.exists()) throw new Error('File not found.')
    return { url, type: file.type, bytes: await file.bytes() }
  }
  const timeout = AbortSignal.timeout(20_000)
  const r = await fetch(url, { headers: HEADERS, signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
  if (+r.headers.get('content-length') > LIMIT) throw new Error('The file is larger than 20MB.')
  const chunks = []
  let size = 0
  for await (const chunk of r.body ?? []) {
    size += chunk.length
    if (size > LIMIT) throw new Error('The file is larger than 20MB.')
    chunks.push(chunk)
  }
  return { url: new URL(r.url), status: r.status, type: r.headers.get('content-type') ?? 'text/html', bytes: Buffer.concat(chunks) }
}

function decode({ type, bytes }) {
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 2048))
  const name = type.match(/charset=["']?([\w-]+)/i)?.[1] ?? head.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] ?? 'utf-8'
  try { return new TextDecoder(name).decode(bytes) } catch { return new TextDecoder().decode(bytes) }
}

const escape = s => Bun.escapeHTML(s)
export const message = (url, title, text) => parse(
  `<title>${escape(title)}</title><body class="tui"><main class="px-2 py-1 prose"><p class="text-err bold">${escape(title)}</p><p>${escape(text)}</p><p><a data-external href="${escape(url.href)}">Open in a web browser</a></p></main>`, url)

export async function load(url, signal) {
  const got = await read(url, signal)
  if (/^image\//.test(got.type)) return parse(`<title>${escape(got.url.pathname)}</title><body class="tui"><img src="${escape(got.url.href)}">`, got.url)
  if (!/html|xml/.test(got.type)) {
    if (/^text\/|json|javascript/.test(got.type)) return parse(`<title>${escape(got.url.pathname)}</title><body class="tui"><pre>${escape(decode(got))}</pre>`, got.url)
    return message(got.url, 'This file type cannot be shown in a terminal.', got.type)
  }
  const page = parse(decode(got), got.url)
  // Open the terminal version if the page has one
  const tty = page.doc.querySelector('link[rel=alternate][media=tty][href]')
  const alternate = tty && URL.parse(tty.getAttribute('href'), page.base)
  if (alternate && alternate.href !== got.url.href && allowed(alternate, got.url)) return load(alternate, signal)
  if (!page.host.textContent.trim() && !page.host.querySelector('img'))
    return message(got.url, 'Nothing to show.', page.scripts ? 'This page creates its content with JavaScript, which the terminal browser does not run.' : 'The page is empty.')
  if (got.status >= 400) page.title = `${got.status} ${page.title}`
  return page
}

const newWindow = url => new Window({
  url: url.href,
  settings: {
    enableJavaScriptEvaluation: false, disableJavaScriptFileLoading: true, disableCSSFileLoading: true,
    navigation: { disableMainFrameNavigation: true, disableChildFrameNavigation: true, disableChildPageNavigation: true },
  },
})

export function parse(html, url) {
  const doc = new (newWindow(url).DOMParser)().parseFromString(html, 'text/html')
  const base = URL.parse(doc.querySelector('base[href]')?.getAttribute('href') ?? '', url) ?? url
  const scripts = doc.querySelectorAll('script:not([type]),script[type="module"],script[type*="javascript"]').length
  for (const n of doc.querySelectorAll('noscript')) n.replaceWith(...n.childNodes)
  const host = doc.querySelector('.tui') ?? article(doc.body)
  for (const n of host.querySelectorAll(LIVE)) if (!n.parentElement.closest(LIVE)) n.replaceWith(...stand(doc, n))
  return { url, base, doc, host, scripts, title: doc.title || url.href }
}

/* Replaces elements a terminal cannot draw with links that open in a web browser */
function stand(doc, node) {
  const media = node.matches('iframe,video,audio,object,embed') ? node : node.querySelector('iframe,video,audio,object,embed')
  const src = media && (media.dataset.src ?? media.getAttribute('src') ?? media.getAttribute('data') ?? media.querySelector('source')?.getAttribute('src'))
  if (!src) return [...node.childNodes].filter(n => node.matches('.live,object'))
  const p = doc.createElement('p'), a = doc.createElement('a')
  a.setAttribute('href', src)
  a.setAttribute('data-external', '')
  const name = media.title || media.getAttribute('aria-label') || media.tagName.toLowerCase()
  const titled = node.closest('[data-title]')?.dataset.title === name
  a.textContent = titled ? '▸ Open in a web browser' : `▸ ${name} (open in a web browser)`
  p.append(a)
  return [p]
}

/* Shows pages without tui.css as a document with space between paragraphs */
function article(body) {
  body.className = 'prose px-2 py-1 measure-100'
  for (const n of body.querySelectorAll('*')) n.removeAttribute('class')
  for (const n of body.querySelectorAll('div,section,article,main,header,footer,aside,figure,td'))
    if ([...n.children].some(c => /^(P|H[1-6]|UL|OL|PRE|TABLE|BLOCKQUOTE)$/.test(c.tagName))) n.className = 'prose'
  return body
}
