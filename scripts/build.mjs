import { execSync } from 'node:child_process'
import { cpSync, rmSync, writeFileSync } from 'node:fs'

const root = new URL('..', import.meta.url)
const dist = new URL('dist/', root)
rmSync(dist, { recursive: true, force: true })
execSync('tsc -p tsconfig.build.json', { cwd: root, stdio: 'inherit' })
cpSync(new URL('src/styles/', root), new URL('styles/', dist), { recursive: true })
const { themeInitScript } = await import(new URL('theme-script.js', dist).href)
writeFileSync(new URL('theme-init.js', dist), themeInitScript())
