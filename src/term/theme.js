/* Turns classes into terminal colors. Values come from tui.css, as on the web */
const css = await Bun.file(`${import.meta.dir}/../../tui.css`).text()
const tokens = selector => Object.fromEntries(
  [...css.slice(css.indexOf(selector + ' {')).split('}')[0].matchAll(/--tui-(\w+): (#\w+)/g)].map(m => [m[1], m[2]]))
const dark = tokens(':root')
export const THEMES = { dark, light: { ...dark, ...tokens(':root[data-theme="light"]') } }

const depth = /truecolor|24bit/.test(process.env.COLORTERM ?? '') || /ghostty|kitty|direct/.test(process.env.TERM ?? '') ? 'ansi-16m' : 'ansi-256'

/* style: { fg, bg, bold, italic, del, underline } */
export function sgr({ fg, bg, bold, italic, del, underline }) {
  return '\x1b[0' + (bold ? ';1' : '') + (italic ? ';3' : '') + (underline ? ';4' : '') + (del ? ';9' : '') + 'm'
    + Bun.color(fg, depth) + Bun.color(bg, depth).replace('[38', '[48')
}

export function styled(base, classes, theme) {
  if (!classes) return base
  const s = { ...base }, names = classes.split(' ')
  for (const n of names) {
    if (n === 't-bold') s.bold = true
    else if (n === 't-italic') s.italic = true
    else if (n === 't-del') s.del = true
    else if (n === 't-link') { s.fg = theme.link; s.underline = true }
    else if (n === 'b-sel' || n === 'btn' || n === 'badge') s.bg = theme.sel
    else if (n === 'b-accent') { s.bg = theme.accent; s.fg = theme.bg }
    else if (n.startsWith('t-') && theme[n.slice(2)]) s.fg = theme[n.slice(2)]
  }
  if (names.includes('active')) Object.assign(s, names.includes('btn') ? { bg: theme.fg, fg: theme.bg } : { bg: theme.sel, fg: theme.hi })
  return s
}

const INLINE = {
  color: (s, v) => { const c = Bun.color(v, 'hex'); if (c) s.fg = c },
  'background-color': (s, v) => { const c = Bun.color(v, 'hex'); if (c) s.bg = c },
  'font-weight': (s, v) => { s.bold = v === 'bold' || +v >= 600 },
  'font-style': (s, v) => { s.italic = v === 'italic' },
  'text-decoration-line': (s, v) => { s.underline = v.includes('underline'); s.del = v.includes('line-through') },
}
export function inlineStyled(base, cssText) {
  const s = { ...base }
  for (const d of cssText.split(';')) {
    const [name, value] = d.split(/:(.*)/)
    INLINE[name]?.(s, value.trim())
  }
  return s
}
