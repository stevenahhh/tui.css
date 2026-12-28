#!/usr/bin/env bun
import pkg from '../../package.json'
import { Browser, print } from './browser.js'
import { toURL } from './page.js'

const HELP = `사용법: tui <주소 또는 HTML 파일>

  tui example.com
  tui ./index.html
  tui ./index.html | less    화면 대신 텍스트로 출력한다

마우스로 링크를 클릭하고 휠로 스크롤한다.
키: ← 뒤로, → 앞으로, ↑ ↓ PgUp PgDn 스크롤, r 새로고침, t 테마, q 종료`

const [address] = process.argv.slice(2)
if (address === '--version') console.log(pkg.version)
else if (!address || address === '--help' || address === '-h') {
  console.log(HELP)
  process.exitCode = address ? 0 : 2
} else {
  let url
  try { url = toURL(address) } catch {
    console.error(`주소를 해석할 수 없습니다: ${address}`)
    process.exit(2)
  }
  if (process.stdin.isTTY && process.stdout.isTTY) await new Browser().start(url)
  else {
    try { await print(url, +process.env.COLUMNS || 100) } catch (error) {
      console.error(error.message)
      process.exitCode = 1
    }
  }
}
