/* Bundles src/web.js into tui.js, which works from a single script tag */
const root = `${import.meta.dir}/..`
const { version } = await Bun.file(`${root}/package.json`).json()

await Bun.build({
  entrypoints: [`${root}/src/web.js`],
  outdir: root,
  naming: 'tui.js',
  format: 'iife',
  banner: `/*! tui.css v${version} | MIT | Generated from src/. Do not edit */`,
})
console.log('tui.js')
