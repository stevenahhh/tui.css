/* 터미널 모드와 입력 해석 */
const ENTER = '\x1b[?1049h\x1b[?25l\x1b[?7l\x1b[?1003h\x1b[?1006h'
const LEAVE = '\x1b[0m\x1b[?1006l\x1b[?1003l\x1b[?7h\x1b[?25h\x1b[?1049l'
/* 그래픽 지원, 칸 크기, 배경색을 묻는다. 마지막 질문에는 모든 터미널이 답하므로 응답이 끝났다는 신호로 쓴다 */
const ASK = '\x1b_Gi=4294967295,s=1,v=1,a=q,t=d,f=24;AAAA\x1b\\\x1b[16t\x1b]11;?\x1b\\\x1b[c'

const KEYS = { A: 'up', B: 'down', H: 'home', F: 'end', '5~': 'pageup', '6~': 'pagedown', D: 'back', C: 'forward' }
const CHARS = { q: 'quit', '\x03': 'quit', '\x7f': 'back', ' ': 'pagedown', r: 'reload', t: 'theme' }

const RULES = [
  [/^\x1b\[<(\d+);(\d+);(\d+)([Mm])/, m => ({ type: 'mouse', button: +m[1], x: m[2] - 1, y: m[3] - 1, down: m[4] === 'M' })],
  [/^\x1b_G([^\x1b]*)\x1b\\/, m => m[1].endsWith(';OK') ? { type: 'graphics' } : { type: 'lost', id: +m[1].match(/\bi=(\d+)/)?.[1] }],
  [/^\x1b\]11;rgb:(\w+)\/(\w+)\/(\w+)(?:\x07|\x1b\\)/, m => ({ type: 'background', light: m.slice(1).reduce((n, c) => n + parseInt(c.slice(0, 2), 16), 0) > 382 })],
  [/^\x1b\[6;(\d+);(\d+)t/, m => ({ type: 'cell', h: +m[1], w: +m[2] })],
  [/^\x1b\[\?[\d;]*c/, () => ({ type: 'ready' })],
  [/^\x1b[[O]([\d;]*[A-Za-z~])/, m => KEYS[m[1]] && { type: 'key', name: KEYS[m[1]] }],
  [/^[^\x1b]/u, m => CHARS[m[0]] && { type: 'key', name: CHARS[m[0]] }],
]

export function decoder(emit) {
  let rest = ''
  return chunk => {
    rest += chunk
    while (rest) {
      const rule = RULES.find(([re]) => re.test(rest))
      if (rule) {
        const m = rest.match(rule[0]), event = rule[1](m)
        rest = rest.slice(m[0].length)
        if (event) emit(event)
      } else if (rest.length > 64) rest = rest.slice(1)
      else return
    }
  }
}

export function open(emit) {
  const { stdin, stdout } = process
  stdin.setRawMode(true)
  stdin.setEncoding('utf8')
  stdin.on('data', decoder(emit))
  stdout.on('resize', () => emit({ type: 'resize' }))
  stdout.write(ENTER + ASK)
  let closed = false
  return () => {
    if (closed) return
    closed = true
    stdout.write(LEAVE)
    stdin.setRawMode(false)
    stdin.pause()
  }
}
