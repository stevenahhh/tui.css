/* src/web.js를 script 태그 하나로 쓸 수 있는 tui.js로 묶는다 */
const root = `${import.meta.dir}/..`
const { version } = await Bun.file(`${root}/package.json`).json()

await Bun.build({
  entrypoints: [`${root}/src/web.js`],
  outdir: root,
  naming: 'tui.js',
  format: 'iife',
  banner: `/*! tui.css v${version} | MIT | src/에서 생성한 파일이므로 직접 고치지 않는다 */`,
})
console.log('tui.js')
