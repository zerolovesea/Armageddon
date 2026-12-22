// Run "npm run offline" to build and export the standalone edition.
// Reuse Vite's production module so the offline edition needs no web server.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const output = join(root, 'output', 'Armageddon.html')
const read = (path) => readFileSync(join(dist, path), 'utf8')
const base64 = (path) => readFileSync(join(dist, path), 'base64')
const mime = {
  '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.png':'image/png',
  '.svg':'image/svg+xml', '.avif':'image/avif', '.hdr':'image/vnd.radiance',
  '.glb':'model/gltf-binary', '.woff2':'font/woff2', '.woff':'font/woff',
  '.bin':'application/octet-stream', '.ktx2':'image/ktx2'
}
const type = path => mime[extname(path).toLowerCase()]

function stylesheet(path) {
  return read(path).replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (match, quote, url) => {
    if (/^(data:|#)/.test(url)) return match
    const file = posix.resolve(posix.dirname(path), url.split(/[?#]/)[0])
    if (!type(file)) throw Error('Unsupported CSS resource ' + url)
    return 'url("data:' + type(file) + ';base64,' + base64(file) + '")'
  })
}

// Keep the large base64 payloads outside executable JavaScript. Process and
// discard one inert element at a time, retaining only its binary blob URL.
function initializeMedia() {
  const media = Object.create(null)
  for (const node of document.querySelectorAll('script[data-media]')) {
    const bytes = Uint8Array.fromBase64
      ? Uint8Array.fromBase64(node.textContent)
      : Uint8Array.from(atob(node.textContent), c => c.charCodeAt(0))
    media[decodeURIComponent(node.dataset.media)] = URL.createObjectURL(new Blob([bytes], {type:node.type}))
    node.remove()
  }
  globalThis.__media = media
}

const files = readdirSync(dist, { recursive:true })
  .map(name => '/' + name.replaceAll('\\','/')).sort()
// Keep the earlier furniture studies in the source library only.
const studies = /^\/(?:loft\/(?:desk_lamp_arm_01|side_table_tall_01|sofa_02|throw_pillows_01)\.glb|maps\/(?:american_walnut_veneer|herringbone_parquet)-[^/]+\.jpg)$/
const media = files.filter(path => type(path) && !type(path).startsWith('font/') && !studies.test(path))
let html = read('/index.html')
const scripts = []
html = html.replace(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (_, src) => {
  scripts.push(read(src))
  return ''
})
if (scripts.length !== 1 || html.includes('rel="modulepreload"')) {
  throw Error('Expected one Vite entry bundle. Build with a single JS chunk before exporting.')
}
if (!scripts[0].includes('__media')) {
  throw Error('This dist predates the offline asset resolver. Run npm run build first.')
}
html = html.replace(/<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi, link => {
  const href = link.match(/\bhref=["']([^"']+)["']/i)?.[1]
  return '<style>' + stylesheet(href) + '</style>'
})

// Include redistribution notices directly in the document source.
const notices = [
  ...files.filter(path => /\/(credits|licenses?|attribution)\b/i.test(path)).map(path => join(dist, path)),
  ...['three/LICENSE','postprocessing/LICENSE.md','n8ao/LICENSE','lucide/LICENSE']
    .map(path => join(root, 'node_modules', path))
].filter(existsSync).map(path => path.slice(root.length) + '\n' + readFileSync(path, 'utf8')).join('\n\n')

const escapeScriptEnd = text => text.replace(/<\/script/gi, '<\\/script')
const embedded = [
  '<script type="text/plain" id="credits">' + escapeScriptEnd(notices) + '</script>',
  ...media.map(path => '<script type="' + type(path) + '" data-media="' + encodeURIComponent(path)
    + '">' + base64(path) + '</script>'),
  '<script>(' + initializeMedia.toString() + ')()</script>',
  '<script type="module">' + escapeScriptEnd(scripts[0]) + '</script>'
].join('\n')
html = html.replace('</body>', () => embedded + '\n</body>')
mkdirSync(join(root, 'output'), { recursive:true })
writeFileSync(output, html)
console.log(output, '(' + (Buffer.byteLength(html) / 1048576).toFixed(1) + ' MiB, ' + media.length + ' embedded media files)')
