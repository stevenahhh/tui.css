/* Class names. Numbers are cells horizontally and rows vertically */
const TIERS = { sm: 60, md: 90, lg: 130 }
const TONES = 'hi|dim|line|accent|link|code|ok|warn|err'
const SIDES = { '': 'trbl', x: 'lr', y: 'tb', t: 't', r: 'r', b: 'b', l: 'l' }

function apply(s, name) {
  let m
  if (m = name.match(/^([pm])([xytrbl]?)-(\d+|auto)$/)) for (const side of SIDES[m[2]]) s[m[1] + side] = m[3] === 'auto' ? 'auto' : +m[3]
  else if (m = name.match(/^w-(?:(\d+)\/(\d+)|full)$/)) { s.ratio = m[1] ? m[1] / m[2] : 1; s.w = undefined }
  else if (m = name.match(/^(w|h|gap|max-w|measure)-(\d+)$/)) { s[m[1]] = +m[2]; if (m[1] === 'w') s.ratio = undefined }
  else if (m = name.match(/^grow(-0)?$/)) s.grow = !m[1]
  else if (m = name.match(new RegExp(`^text-(${TONES})$`))) s.c.push('t-' + m[1])
  else if (m = name.match(/^text-(left|center|right)$/)) s.align = m[1]
  else if (m = name.match(new RegExp(`^border-(${TONES})$`))) s.border = 't-' + m[1]
  else if (m = name.match(/^bg-(sel|accent)$/)) s.bg = 'b-' + m[1]
  else if (/^(bold|italic)$/.test(name)) s.c.push('t-' + name)
  else if (name === 'hidden') s.hidden = true
  else if (name === 'block' || name === 'row') { s.hidden = false; s.row = name === 'row' }
  else if (/^(panel|scroll|prose|item|wide)$/.test(name)) s[name] = true
}

export function styleOf(ctx, node) {
  let s = ctx.styles.get(node)
  if (s) return s
  s = { pt: 0, pr: 0, pb: 0, pl: 0, mt: 0, mr: 0, mb: 0, ml: 0, c: [], hidden: node.hidden }
  if (node.tagName === 'PRE') Object.assign(s, { panel: true, pl: 1, pr: 1 })
  if (node.tagName === 'BLOCKQUOTE') s.pl = 2
  const names = [...node.classList]
  for (const n of names) if (!n.includes(':')) apply(s, n)
  for (const [tier, min] of Object.entries(TIERS)) if (ctx.cols >= min)
    for (const n of names) if (n.startsWith(tier + ':')) apply(s, n.slice(tier.length + 1))
  ctx.styles.set(node, s)
  return s
}
