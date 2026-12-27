// Renders the scene of each step of a data lesson to a standalone SVG (light theme), so scenes can be
// eyeballed without a browser. Usage: node scripts/snapshot.mjs <slug> [outDir]
// Convert to PNG with e.g.:  python3 -c "import cairosvg,sys; cairosvg.svg2png(url=sys.argv[1], write_to=sys.argv[2], output_width=900)" in.svg out.png
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildScene, bounds } from '../src/scenes/engine/build.js'
import { iso, pts } from '../src/lib/iso.js'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const [slug, outDir = '/tmp/snap'] = process.argv.slice(2)
if (!slug) { console.error('usage: node scripts/snapshot.mjs <slug> [outDir]'); process.exit(1) }
const L = (await import(pathToFileURL(path.join(root, 'src/lessons', slug + '.js')).href)).default
fs.mkdirSync(outDir, { recursive: true })

const C = {
  stage: '#fbf9f5', grid: '#e6dfd3', edge: '#8e8a83', ink: '#2a2b2f', ink2: '#46464c', ink3: '#7b776f', ink4: '#a9a49b',
  accent: '#e06c55', accentDeep: '#cc5a43', paper: '#fbf9f5', paper2: '#efebe3', line: '#cec7bb',
  tone: {
    stone: ['#f3f0ea', '#e6e1d8', '#d6d0c5'], accent: ['#ec8f78', '#dc6d55', '#c45640'], blush: ['#f6dfd5', '#eccabd', '#e0b5a5'],
    dark: ['#5d5e64', '#4b4c52', '#3c3d42'], mint: ['#cfe6dc', '#b5d6c8', '#9cc5b3'], ghost: ['none', 'none', 'none'], dim: ['#f3f0ea', '#e6e1d8', '#d6d0c5'],
  },
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')

function svgFor(layers, vb) {
  const m = buildScene(layers)
  const out = []
  // floor grid
  for (let k = -640; k <= 640; k += 32) {
    const a = iso(k, -640), b = iso(k, 640), c = iso(-640, k), d = iso(640, k)
    out.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${C.grid}" stroke-width="0.6"/>`, `<line x1="${c[0]}" y1="${c[1]}" x2="${d[0]}" y2="${d[1]}" stroke="${C.grid}" stroke-width="0.6"/>`)
  }
  const line = (l) => {
    const accent = /accent|bracket/.test(l.cls)
    const col = accent ? C.accent : /link/.test(l.cls) ? C.ink3 : /dark/.test(l.cls) ? C.ink2 : C.ink4
    const w = accent ? 3 : 2
    const op = /dim/.test(l.cls) ? 0.25 : 1
    const dash = /ghost/.test(l.cls) ? ' stroke-dasharray="4 4"' : /flow/.test(l.cls) ? ' stroke-dasharray="5 7"' : ''
    return `<path d="${l.d}" fill="none" stroke="${col}" stroke-width="${w}" opacity="${op}"${dash} stroke-linecap="round"${l.arrow ? ` marker-end="url(#${accent ? 'ah' : 'am'})"` : ''}/>`
  }
  m.under.forEach((l) => out.push(line(l)))
  ;[...m.floor].forEach((t) => {
    const col = /on|blabel/.test(t.cls) ? C.accent : C.ink3
    const weight = /ftitle|on|blabel/.test(t.cls) ? 700 : 500
    out.push(`<text x="${t.x}" y="${t.y}" text-anchor="${t.anchor}" font-family="monospace" font-size="10.5" font-weight="${weight}" fill="${col}">${esc(/ftitle/.test(t.cls) ? t.text.toUpperCase() : t.text)}</text>`)
  })
  m.boxes.forEach((b) => {
    const [top, r, l] = C.tone[b.tone] || C.tone.stone
    const [x, y] = iso(b.x, b.y, b.z)
    const { w, d, h } = b
    const op = b.tone === 'dim' ? ' opacity="0.32"' : ''
    const stroke = b.tone === 'ghost' ? `stroke="${C.edge}" stroke-dasharray="3 3"` : `stroke="${C.edge}"`
    out.push(`<g transform="translate(${x},${y})"${op}>`,
      `<polygon points="${pts([[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]])}" fill="${l}" ${stroke} stroke-width="0.7"/>`,
      `<polygon points="${pts([[w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]])}" fill="${r}" ${stroke} stroke-width="0.7"/>`,
      b.hatch ? `<polygon points="${pts([[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]])}" fill="url(#hatch)"/><polygon points="${pts([[w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]])}" fill="url(#hatch)"/>` : '',
      `<polygon points="${pts([[0, 0, h], [w, 0, h], [w, d, h], [0, d, h]])}" fill="${top}" ${stroke} stroke-width="0.7"/>`)
    if (b.text !== '') {
      const [tx, ty] = iso(w / 2, d / 2, h)
      out.push(`<text x="${tx}" y="${ty + 4}" text-anchor="middle" font-family="monospace" font-weight="700" font-size="${b.small ? 9.5 : 12}" fill="${b.tone === 'dark' ? '#f4f1ec' : C.ink}">${esc(b.text)}</text>`)
    }
    out.push('</g>')
  })
  m.late.forEach((t) => out.push(`<text x="${t.x}" y="${t.y}" text-anchor="${t.anchor}" font-family="monospace" font-size="10.5" font-weight="600" fill="${C.ink2}" stroke="${C.stage}" stroke-width="3" paint-order="stroke">${esc(t.text)}</text>`))
  m.over.forEach((l) => out.push(line(l)))
  m.chips.forEach((c) => {
    const w = c.text.length * 6.5 + 12
    const acc = /accent/.test(c.cls)
    out.push(`<g transform="translate(${c.x},${c.y})"><rect x="${-w / 2}" y="-9" width="${w}" height="18" rx="5" fill="${acc ? C.accent : C.paper}" stroke="${C.line}"/><text y="3.5" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="600" fill="${acc ? '#fff' : C.ink2}">${esc(c.text)}</text></g>`)
  })
  m.tags.forEach((t) => {
    const [x, y] = iso(...t.at)
    const w = t.text.length * 6.6 + 18
    const rx = t.dx > 0 ? 0 : t.dx < 0 ? -w : -w / 2
    const bg = t.tone === 'accent' ? C.accent : t.tone === 'quiet' ? C.paper2 : C.ink
    const fg = t.tone === 'quiet' ? C.ink3 : '#fff'
    out.push(`<g transform="translate(${x},${y})"><line x1="0" y1="0" x2="${t.dx}" y2="${t.dy}" stroke="${t.tone === 'accent' ? C.accent : '#6b6862'}"/><circle r="2.6" fill="${bg}" stroke="#fff"/>`,
      `<g transform="translate(${t.dx},${t.dy})"><rect x="${rx}" y="-10.5" width="${w}" height="21" rx="5" fill="${bg}"/><text x="${rx + w / 2}" y="4" text-anchor="middle" font-family="monospace" font-size="11" font-weight="600" fill="${fg}">${esc(t.text)}</text></g></g>`)
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="900">
<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><rect width="6" height="6" fill="#c45640"/><rect width="2.2" height="6" fill="#ec8f78"/></pattern>
<marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.accent}"/></marker>
<marker id="am" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.ink3}"/></marker></defs>
<rect x="-5000" y="-5000" width="10000" height="10000" fill="${C.stage}"/>
${out.join('\n')}
</svg>`
}

const models = L.steps.map((s) => buildScene(s.scene))
let [x, y, w, h] = bounds(models)
const pad = 28
x -= pad; y -= pad; w += pad * 2; h += pad * 2
if (w < 420) { x -= (420 - w) / 2; w = 420 }
if (h < 280) { y -= (280 - h) / 2; h = 280 }
const vb = `${x} ${y} ${w} ${h}`
L.steps.forEach((s, i) => {
  const file = path.join(outDir, `${slug}-${String(i + 1).padStart(2, '0')}.svg`)
  fs.writeFileSync(file, svgFor(s.scene, vb))
  console.log(file)
})
