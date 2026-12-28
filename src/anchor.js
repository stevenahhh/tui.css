/* Finds the element for a #id in the layout result */
export function anchor(doc, hash) {
  const id = hash.slice(1)
  if (!id) return null
  let decoded = id
  try { decoded = decodeURIComponent(id) } catch { /* look up malformed % escapes as they are */ }
  return doc.getElementById(id) ?? doc.getElementById(decoded)
}

/* The scroll area that contains the matching box, and its row inside that area */
export function locate(view, match, y = 0, pane = null) {
  if (view.kind === 'box' && match(view.node)) return { pane, y }
  const inner = view.kind === 'scroll' ? view : pane
  for (const k of view.kids ?? []) {
    const found = locate(k.view, match, (view.kind === 'scroll' ? 0 : y) + k.y, inner)
    if (found) return found
  }
}
export const locateElement = (view, target) => locate(view, n => n === target || target.contains(n))
