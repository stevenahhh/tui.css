/* 칸 수 계산과 줄바꿈.
   조각(segment): { t: 글자, c: 클래스, css, src: 누르면 반응할 원본 요소, nb: 나누지 않음, field: 입력 요소 } */
const WIDE = /\p{Emoji_Presentation}|[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/u
/* Nerd Font 아이콘은 그림이 2칸 크기다. 파워라인 기호(U+E0A0-E0D7)는 1칸을 쓴다 */
export const ICON = /[\ue000-\ue09f\ue0d8-\uf8ff\u{f0000}-\u{f2fff}]/u
/* 폰트가 달라도 칸 폭이 어긋나지 않는 글자 */
export const SAFE = /[\x20-\x7e\u3131-\u318e\uac00-\ud7a3\u2500-\u259f\ue0a0-\ue0d7]/

const segmenter = new Intl.Segmenter()
export const glyphs = s => /^[\x20-\x7e]*$/.test(s) ? [...s] : [...segmenter.segment(s)].map(g => g.segment)
export const gw = g => WIDE.test(g) || ICON.test(g) || g.includes('\ufe0f') ? 2 : 1
export const width = s => glyphs(s).reduce((n, g) => n + gw(g), 0)
export const rowWidth = row => row.reduce((n, s) => n + width(s.t), 0)
export const natural = segs => Math.max(0, ...wrap(segs, Infinity).map(rowWidth))

/* 단어 단위로 줄을 나누고, 한 줄보다 긴 단어는 글자 단위로 나눈다 */
export function wrap(segs, max) {
  const rows = [[]]
  let used = 0, word = [], wordW = 0, space = null
  const push = (g, s) => {
    const row = rows.at(-1), last = row.at(-1)
    if (last?.key === s) last.t += g
    else row.push({ ...s, t: g, key: s })
    used += gw(g)
  }
  const newline = () => { rows.push([]); used = 0 }
  const flush = () => {
    if (!word.length) return
    if (used && used + (space ? 1 : 0) + wordW > max) newline()
    else if (space && used) push(' ', space)
    for (const [g, s] of word) {
      if (used && used + gw(g) > max) newline()
      push(g, s)
    }
    word = []; wordW = 0; space = null
  }
  for (const s of segs) {
    if (s.br) { flush(); newline(); space = null; continue }
    if (s.nb) flush()
    for (const g of glyphs(s.nb && width(s.t) > max ? cut(s.t, max) : s.t)) {
      if (!s.nb && /\s/.test(g) && g !== '\u00a0') { flush(); space ??= s }
      else { word.push([g, s]); wordW += gw(g) }
    }
    if (s.nb) flush()
  }
  flush()
  return rows
}

/* 공백을 보존하면서 칸 수로만 나눈다 */
export function hardWrap(line, max) {
  const out = ['']
  let n = 0
  for (const g of glyphs(line)) {
    if (n && n + gw(g) > max) { out.push(''); n = 0 }
    out[out.length - 1] += g; n += gw(g)
  }
  return out
}

export function cut(s, max) {
  if (width(s) <= max) return s
  let out = '', n = 0
  for (const g of glyphs(s)) {
    if (n + gw(g) > max - 1) break
    out += g; n += gw(g)
  }
  return out + '…'
}

export function cutRow(row, max) {
  if (rowWidth(row) <= max) return row
  const out = []
  let left = max
  for (const s of row) {
    const w = width(s.t)
    if (w < left) { out.push(s); left -= w } else { out.push({ ...s, t: cut(s.t + ' ', left) }); break }
  }
  return out
}

export function pad(row, w, align) {
  const free = Math.max(0, w - rowWidth(row)), left = align === 'right' ? free : align === 'center' ? free >> 1 : 0
  return [{ t: ' '.repeat(left) }, ...row, { t: ' '.repeat(free - left) }].filter(s => s.t)
}
