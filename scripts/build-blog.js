/* The blog example builds its screen with JavaScript. Open every route in a browser and save static HTML for terminals */
import { rm } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const blog = resolve(import.meta.dir, '../examples/blog'), out = `${blog}/static`

const SERIALIZE = `(() => {
  const name = hash => { const [, page = '', id] = hash.split('/'); return page === 'post' ? 'post-' + id + '.html' : (page || 'index') + '.html' }
  let n = 0
  const lives = [...document.body.lives].map(([node, mark]) => {
    mark.dataset.key = ++n
    const frame = document.createElement('iframe'), media = node.querySelector('iframe') ?? node
    frame.setAttribute('src', media.dataset.src ?? document.getElementById('source').href)
    frame.title = media.title
    return frame
  })
  const body = document.body.cloneNode(true)
  for (const e of body.querySelectorAll('tui-live')) e.replaceWith(lives[e.dataset.key - 1])
  for (const e of body.querySelectorAll('script,[slot],#theme')) e.remove()
  for (const a of body.querySelectorAll('a[href^="#/"]')) a.setAttribute('href', name(a.getAttribute('href')))
  body.removeAttribute('data-tui-ready')
  return JSON.stringify({ name: name(location.hash), html: '<!DOCTYPE html>\\n<html lang="ko">\\n<meta charset="UTF-8">\\n<title>' + document.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</title>\\n' + body.outerHTML + '\\n</html>\\n' })
})()`
const settled = cond => `new Promise((done, fail) => {
  const end = Date.now() + 15000
  const look = () => { try { if (${cond}) return done(1) } catch {} Date.now() > end ? fail(new Error('Timed out: ' + location.hash)) : requestAnimationFrame(look) }
  look()
})`
const READY = `cache.get('posts').state === 'ok' && ![...cache.values()].some(e => e.state !== 'ok')`

await rm(out, { recursive: true, force: true })
await using view = new Bun.WebView({ width: 1440, height: 900 })
await view.navigate(pathToFileURL(`${blog}/index.html`).href)
await view.evaluate(settled(READY))
const posts = JSON.parse(await view.evaluate(`JSON.stringify(cache.get('posts').value.map(p => p.id))`))
for (const hash of ['#/', '#/about', '#/portfolio', ...posts.map(id => '#/post/' + encodeURIComponent(id))]) {
  await view.evaluate(`(location.hash = ${JSON.stringify(hash)}, new Promise(done => setTimeout(done)))`)
  await view.evaluate(settled(`${READY} && current === location.hash`))
  // Wait two frames for tui.js to place the iframes
  await view.evaluate(`new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(1))))`)
  const page = JSON.parse(await view.evaluate(SERIALIZE))
  await Bun.write(`${out}/${page.name}`, page.html)
}
console.log(`examples/blog/static: ${posts.length + 3} pages`)
