// Checks every data lesson in src/lessons: shape of steps, pseudocode line refs, scene layers build.
// Usage: node scripts/validate.mjs [slug ...]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { allTopics } from '../src/data/course.js'
import { buildScene, BUILDERS } from '../src/scenes/engine/build.js'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const dir = path.join(root, 'src/lessons')
const only = process.argv.slice(2)
const slugs = new Set(allTopics.map((t) => t.slug))
const TAGS_MAX = 18
let errors = 0, checked = 0

const err = (slug, msg) => { errors++; console.log(`✗ ${slug}: ${msg}`) }

for (const f of fs.readdirSync(dir).sort()) {
  if (!f.endsWith('.js') || f === 'index.js' || f.startsWith('_')) continue
  const slug = f.slice(0, -3)
  if (only.length && !only.includes(slug)) continue
  if (!slugs.has(slug)) { err(slug, 'file name is not a slug in src/data/course.js'); continue }
  const src = fs.readFileSync(path.join(dir, f), 'utf8')
  if (src.includes('.vue')) continue // classic hand-built lesson
  let L
  try { L = (await import(pathToFileURL(path.join(dir, f)).href)).default } catch (e) { err(slug, 'import failed: ' + e.message); continue }
  checked++
  if (!L || !Array.isArray(L.steps)) { err(slug, 'default export must have steps[]'); continue }
  if (!Array.isArray(L.code) || !L.code.length) err(slug, 'code[] (pseudocode lines) missing')
  if (L.steps.length < 5 || L.steps.length > 12) err(slug, `has ${L.steps.length} steps (want 5–12)`)
  L.steps.forEach((s, i) => {
    const at = `step ${i + 1}`
    if (!s.title || typeof s.title !== 'string') err(slug, `${at}: title missing`)
    if (!s.tag) err(slug, `${at}: tag missing`)
    if (!Array.isArray(s.body) || !s.body.length) err(slug, `${at}: body[] missing`)
    else s.body.forEach((p) => typeof p !== 'string' && err(slug, `${at}: body entries must be strings`))
    if (!Array.isArray(s.lines)) err(slug, `${at}: lines[] missing`)
    else s.lines.forEach((n) => (n < 1 || n > (L.code?.length || 0)) && err(slug, `${at}: line ${n} outside code`))
    if (!Array.isArray(s.scene) || !s.scene.length) err(slug, `${at}: scene[] missing`)
    else {
      s.scene.forEach((ly) => !BUILDERS[ly?.type] && err(slug, `${at}: unknown layer type ${ly?.type}`))
      try {
        const m = buildScene(s.scene)
        if (!m.boxes.length) err(slug, `${at}: scene draws no blocks`)
        if (m.tags.length > TAGS_MAX) err(slug, `${at}: ${m.tags.length} tags (max ${TAGS_MAX}); too cluttered`)
        const keys = new Set()
        for (const k of [...m.boxes, ...m.tags, ...m.under, ...m.over, ...m.chips, ...m.floor, ...m.late].map((x) => x.key)) {
          if (keys.has(k)) err(slug, `${at}: duplicate element key ${k} (give layers unique ids / pointer labels)`)
          keys.add(k)
        }
      } catch (e) { err(slug, `${at}: scene build failed: ${e.message}`) }
    }
    if (s.panel !== undefined && !Array.isArray(s.panel)) err(slug, `${at}: panel must be an array of rows`)
  })
}
console.log(`\n${checked} data lessons checked, ${errors} problem(s).`)
process.exit(errors ? 1 : 0)
