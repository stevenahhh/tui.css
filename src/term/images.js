/* Kitty 그래픽 프로토콜로 원본 이미지를 보여 준다
   https://sw.kovidgoyal.net/kitty/graphics-protocol/ */
import { allowed, read } from './page.js'

const MAX_PIXELS = 64e6
const apc = (keys, data = '', quiet = 2) => `\x1b_G${keys},q=${quiet};${data}\x1b\\`

export class Images {
  #known = new Map()
  #shown = new Map()
  #resent = new Set()
  #next = 1

  constructor(changed) { this.changed = changed }

  /* 배치에 쓸 크기. 아직 모르면 읽기 시작하고 끝나면 알린다 */
  size(src, from) {
    const url = URL.parse(src, from), key = url?.href
    if (!url || !allowed(url, from)) return { state: '✕' }
    if (!this.#known.has(key)) {
      const info = { state: '…' }
      this.#known.set(key, info)
      this.#load(url).then(got => Object.assign(info, got), () => { info.state = '✕' }).then(this.changed)
    }
    return this.#known.get(key)
  }

  async #load(url) {
    const image = new Bun.Image((await read(url)).bytes)
    const { width, height } = await image.metadata()
    if (width * height > MAX_PIXELS) throw new Error('이미지가 너무 큽니다.')
    return { w: width, h: height, png: Buffer.from(await image.png().bytes()).toString('base64') }
  }

  /* 터미널이 저장 공간을 비우면서 버린 이미지를 다시 보낸다. 계속 실패하는 터미널에서 반복하지 않도록 입력 한 번에 한 번만 보낸다 */
  lost(id) {
    const info = [...this.#known.values()].find(i => i.id === id)
    if (!info || this.#resent.has(info)) return
    this.#resent.add(info)
    info.id = undefined
    this.changed()
  }
  allowResend() { this.#resent.clear() }

  /* photos: 화면에 보이는 자리. text(rows)는 글자를 출력하고 다시 그린 줄을 알려 준다.
     사진이 옮겨진 자리의 글자를 다시 그려야 이전 조각이 남지 않는 터미널이 있다 */
  draw(photos, from, text) {
    const now = new Map(), copies = new Map()
    let sent = ''
    photos.forEach(p => {
      const info = this.size(p.node.getAttribute('src'), from)
      if (!info.png) return
      if (!info.id) { info.id = this.#next++; sent += transmit(info) }
      const { shown } = p, sy = info.h / p.h, sx = info.w / p.w
      const rect = `x=${Math.round((shown.x0 - p.x) * sx)},y=${Math.round((shown.y0 - p.y) * sy)},w=${Math.round((shown.x1 - shown.x0) * sx)},h=${Math.round((shown.y1 - shown.y0) * sy)}`
      const place = `${rect},c=${shown.x1 - shown.x0},r=${shown.y1 - shown.y0}`
      const copy = (copies.get(info) ?? 0) + 1
      copies.set(info, copy)
      now.set(`i=${info.id},p=${copy}`, { info, place, shown, at: `\x1b[${shown.y0 + 1};${shown.x0 + 1}H` })
    })
    const moved = (a, b) => !b || a.at + a.place !== b.at + b.place
    const stale = new Set()
    let removed = ''
    for (const [key, old] of this.#shown) {
      if (!moved(old, now.get(key))) continue
      for (let y = old.shown.y0; y < old.shown.y1; y++) stale.add(y)
      // 같은 번호로 다시 배치하면 옮겨진다. 위치만 지워도 데이터까지 지우는 터미널이 있어 화면을 벗어난 이미지만 지운다
      if (now.has(key)) continue
      if (copies.has(old.info)) removed += apc(`a=d,d=i,${key}`)
      else if (old.info.id) { removed += apc(`a=d,d=I,i=${old.info.id}`); old.info.id = undefined }
    }
    const { out, rows } = text(stale)
    let placed = ''
    for (const [key, { at, place, shown }] of now) {
      const redrawn = [...rows].some(y => y >= shown.y0 && y < shown.y1)
      if (redrawn || moved(now.get(key), this.#shown.get(key))) placed += at + apc(`a=p,${key},${place},C=1`, '', 1)
    }
    this.#shown = now
    return sent + removed + out + placed
  }

  clear() {
    let out = ''
    for (const info of this.#known.values()) if (info.id) { out += apc(`a=d,d=I,i=${info.id}`); info.id = undefined }
    this.#shown.clear()
    return out
  }
}

function transmit({ id, png }) {
  let out = ''
  for (let i = 0; i < png.length; i += 4096) {
    const more = i + 4096 < png.length ? 1 : 0
    out += i ? `\x1b_Gm=${more},q=2;${png.slice(i, i + 4096)}\x1b\\` : apc(`a=t,f=100,i=${id},m=${more}`, png.slice(0, 4096))
  }
  return out
}
