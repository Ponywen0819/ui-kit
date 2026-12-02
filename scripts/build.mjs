// 建置：tsc 輸出 JS 與型別 → 複製 CSS → 用 theme-script 產生不經打包的 theme-init.js（給不用 Vite 的專案直接 <script src>）
import { execSync } from 'node:child_process'
import { cpSync, rmSync, writeFileSync } from 'node:fs'

const root = new URL('..', import.meta.url)
const dist = new URL('dist/', root)
rmSync(dist, { recursive: true, force: true })
// npm run 時 node_modules/.bin 在 PATH 裡
execSync('tsc -p tsconfig.build.json', { cwd: root, stdio: 'inherit' })
cpSync(new URL('src/styles/', root), new URL('styles/', dist), { recursive: true })
const { themeInitScript } = await import(new URL('theme-script.js', dist).href)
writeFileSync(new URL('theme-init.js', dist), themeInitScript())
