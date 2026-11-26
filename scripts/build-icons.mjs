import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import pngToIco from 'png-to-ico'

const root = fileURLToPath(new URL('..', import.meta.url))
const svg = fileURLToPath(new URL('../resources/icon.svg', import.meta.url))
const buildDir = fileURLToPath(new URL('../build', import.meta.url))
const sizes = [16, 32, 48, 64, 128, 256, 512]
const pngPaths = []

await mkdir(buildDir, { recursive: true })

for (const size of sizes) {
  const target = `${buildDir}/icon-${size}.png`
  await sharp(svg).resize(size, size).png().toFile(target)
  pngPaths.push(target)
}

// Main app icon used by BrowserWindow and the Linux/macOS packagers.
await sharp(svg)
  .resize(512, 512)
  .png()
  .toFile(`${root}/resources/icon.png`)

await sharp(svg)
  .resize(512, 512)
  .png()
  .toFile(`${buildDir}/icon.png`)

const ico = await pngToIco(pngPaths.filter((path) => !path.endsWith('icon-512.png')))
await writeFile(`${buildDir}/icon.ico`, ico)

console.log('Icons generated in build/, root:', root)
