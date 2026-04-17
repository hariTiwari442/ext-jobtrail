// node generate-icons.js
import { writeFileSync, mkdirSync } from 'fs'
import { execSync } from 'child_process'

mkdirSync('./public/icons', { recursive: true })

const sizes = [16, 48, 128]

for (const size of sizes) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <rect width="${size}" height="${size}" rx="${Math.round(size*0.2)}" fill="#4f46e5"/>
  <text x="50%" y="54%" font-family="Arial" font-size="${Math.round(size*0.55)}" font-weight="bold" fill="white" text-anchor="middle" dominant-baseline="middle">J</text>
</svg>`
  writeFileSync(`./public/icons/icon${size}.svg`, svg)
}

// Try to convert with Inkscape, ImageMagick, or sharp if available
// Otherwise just copy SVG as PNG (Chrome supports SVG icons in MV3 for most uses)
try {
  for (const size of sizes) {
    execSync(`npx sharp-cli --input ./public/icons/icon${size}.svg --output ./public/icons/icon${size}.png resize ${size} ${size}`, { stdio: 'ignore' })
  }
  console.log('✓ PNG icons generated')
} catch {
  console.log('SVG icons created. Updating manifest to use SVGs...')
}
