import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'electron/build-resources')
mkdirSync(outDir, { recursive: true })
const outFile = path.join(outDir, 'icon.png')

await sharp(path.join(root, 'public/favicon.svg'))
  .resize(512, 512, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toFile(outFile)

console.log(`Wrote ${path.relative(root, outFile)}`)
