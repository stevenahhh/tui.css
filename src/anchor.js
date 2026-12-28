/* 주소의 #id가 가리키는 요소를 배치 결과에서 찾는다 */
export function anchor(doc, hash) {
  const id = hash.slice(1)
  if (!id) return null
  let decoded = id
  try { decoded = decodeURIComponent(id) } catch { /* 잘못된 % 표기는 글자 그대로 찾는다 */ }
  return doc.getElementById(id) ?? doc.getElementById(decoded)
}

/* 조건에 맞는 상자가 놓인 스크롤 영역과 그 안에서의 줄 번호 */
export function locate(view, match, y = 0, pane = null) {
  if (view.kind === 'box' && match(view.node)) return { pane, y }
  const inner = view.kind === 'scroll' ? view : pane
  for (const k of view.kids ?? []) {
    const found = locate(k.view, match, (view.kind === 'scroll' ? 0 : y) + k.y, inner)
    if (found) return found
  }
}
export const locateElement = (view, target) => locate(view, n => n === target || target.contains(n))
