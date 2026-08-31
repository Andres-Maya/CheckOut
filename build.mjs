import { compile } from 'tailwindcss'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = process.cwd()
const [html, sourceJs, sourceCss, tailwindBase] = await Promise.all([
  readFile(resolve(root, 'index.html'), 'utf8'),
  readFile(resolve(root, 'src/main.js'), 'utf8'),
  readFile(resolve(root, 'src/style.css'), 'utf8'),
  readFile(resolve(root, 'node_modules/tailwindcss/index.css'), 'utf8'),
])

const classValues = [...sourceJs.matchAll(/class(?:Name)?=["'`]([^"'`]+)["'`]/g)].flatMap(match => match[1].split(/\s+/))
const candidates = [...new Set(classValues.filter(Boolean))]
const compiler = await compile(sourceCss, {
  base: root,
  loadStylesheet: async id => ({
    path: resolve(root, 'node_modules/tailwindcss/index.css'),
    base: root,
    content: id === 'tailwindcss' ? tailwindBase : '',
  }),
})
const css = compiler.build(candidates)
const outputHtml = html
  .replace('</head>', '    <link rel="stylesheet" href="/style.css" />\n  </head>')
  .replace('/src/main.js', '/main.js')
const outputJs = sourceJs.replace("import './style.css'", '')

await mkdir(resolve(root, 'dist'), { recursive: true })
await Promise.all([
  writeFile(resolve(root, 'dist/index.html'), outputHtml),
  writeFile(resolve(root, 'dist/main.js'), outputJs),
  writeFile(resolve(root, 'dist/style.css'), css),
])
console.log(`Build listo: ${candidates.length} utilidades Tailwind compiladas en dist/`)
