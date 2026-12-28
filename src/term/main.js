#!/usr/bin/env bun
import pkg from '../../package.json'
import { Browser, print } from './browser.js'
import { toURL } from './page.js'

const HELP = `Usage: tui <address or HTML file>

  tui example.com
  tui ./index.html
  tui ./index.html | less    print as text

Click links with the mouse and scroll with the wheel.
Keys: ← back, → forward, ↑ ↓ PgUp PgDn scroll, r reload, t theme, q quit`

const [address] = process.argv.slice(2)
if (address === '--version') console.log(pkg.version)
else if (!address || address === '--help' || address === '-h') {
  console.log(HELP)
  process.exitCode = address ? 0 : 2
} else {
  let url
  try { url = toURL(address) } catch {
    console.error(`Invalid address: ${address}`)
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
