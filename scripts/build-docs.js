/* Turns the fragments in docs/ into full pages in _site/, which GitHub Pages publishes.

   Tags for fragments
   <example>HTML</example>     shows a preview and its code
   <code-block lang="js">      shows code only
   <classes head="Class|Use">  one table row per line, cells separated by |, first cell shown as code */
import { cp, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { REPO, SECTIONS } from '../docs/nav.js'

const root = resolve(import.meta.dir, '..'), site = `${root}/_site`
const { version } = await Bun.file(`${root}/package.json`).json()
const pages = SECTIONS.flatMap(s => s.pages)

function dedent(text) {
  const lines = text.replace(/^\n+|\s+$/g, '').split('\n')
  const margin = Math.min(...lines.filter(l => l.trim()).map(l => l.search(/\S/)))
  return lines.map(l => l.slice(margin)).join('\n')
}
const code = (lang, text) => `<pre><code class="language-${lang}">${Bun.escapeHTML(dedent(text))}</code></pre>`

function table(head, body) {
  const row = (tag, cells) => `<tr>${cells.map((c, i) => `<${tag}>${tag === 'td' && !i ? `<code>${c.trim()}</code>` : c.trim()}</${tag}>`).join('')}</tr>`
  return `<table>${row('th', head.split('|'))}${body.trim().split('\n').map(l => row('td', l.split('|'))).join('')}</table>`
}

const expand = html => html
  .replaceAll('{{version}}', version)
  .replaceAll('{{repo}}', REPO)
  .replace(/<example>([\s\S]*?)<\/example>/g, (_, body) => `<div class="panel px-1 py-1" data-title="Preview">${body}</div>${code('html', body)}`)
  .replace(/<code-block lang="(\w+)">([\s\S]*?)<\/code-block>/g, (_, lang, body) => code(lang, body))
  .replace(/<classes head="([^"]+)">([\s\S]*?)<\/classes>/g, (_, head, body) => table(head, body))

const menu = current => SECTIONS.map(s => `
<section class="pb-1"><p class="px-1 text-accent bold">${s.title}</p>
${s.pages.map(([slug, title]) => `<a class="item px-1" href="${slug}.html"${slug === current ? ' aria-current="page"' : ''}>${title}</a>`).join('\n')}</section>`).join('')

function contents(html) {
  const heads = [...html.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)]
  return heads.length < 3 ? '' : `<ul>${heads.map(([, id, text]) => `<li><a href="#${id}">${text}</a></li>`).join('')}</ul>`
}

function step(index) {
  const link = (page, label) => page ? `<a class="btn" href="${page[0]}.html">${label(page[1])}</a>` : ''
  return `<hr><nav class="row gap-1">${link(pages[index - 1], t => `← ${t}`)}<span class="ml-auto"></span>${link(pages[index + 1], t => `${t} →`)}</nav>`
}

const layout = ({ slug, title, description, body }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${slug === 'index' ? 'tui.css' : `${title} - tui.css`}</title>
<meta name="description" content="${description}">
<script>
  document.documentElement.dataset.theme =
    localStorage.getItem('theme') ?? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
</script>
<link rel="stylesheet" href="tui.css">
<script src="tui.js"></script>
</head>
<body class="tui tui-screen">
<header class="panel row gap-1 px-1">
<a class="btn" href="index.html">tui.css</a>
<a class="btn md:hidden" href="menu.html">Menu</a>
<a class="btn" href="examples/blog/index.html">Example</a>
<a class="btn" href="${REPO}">GitHub</a>
<button class="btn ml-auto" id="theme">Theme</button>
</header>
<div class="row grow">
<nav class="panel scroll hidden md:block md:w-28" data-title="v${version}">${menu(slug)}</nav>
<main class="panel scroll prose measure-90 grow px-1 py-1 md:px-3" data-title="${title}">
${body}
</main>
</div>
<script>
document.getElementById('theme').onclick = () => {
  const root = document.documentElement
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light'
  localStorage.setItem('theme', root.dataset.theme)
}
</script>
</body>
</html>
`

await rm(site, { recursive: true, force: true })
await Promise.all(['tui.css', 'tui.js', 'fonts', 'examples'].map(p => cp(`${root}/${p}`, `${site}/${p}`, { recursive: true })))
await Promise.all(pages.map(async ([slug, title, description], i) => {
  const html = expand(await Bun.file(`${root}/docs/pages/${slug}.html`).text())
  const body = `<h1>${title}</h1>\n<p>${description}</p>\n${contents(html)}\n${html}\n${step(i)}`
  await Bun.write(`${site}/${slug}.html`, layout({ slug, title, description, body }))
}))
await Bun.write(`${site}/menu.html`, layout({ slug: 'menu', title: 'Menu', description: 'All pages', body: menu() }))
await Bun.write(`${site}/.nojekyll`, '')
console.log(`_site: ${pages.length} pages`)
