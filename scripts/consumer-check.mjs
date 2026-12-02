// 從使用者的角度檢查打包好的 tarball：裝進一個暫存專案，用 React 18 與 19 的型別、bundler 與舊的 node 解析各 tsc 一次。
// 防的是「原始碼在這個 repo 的 React 19 下能編譯，但產出的 .d.ts 在使用的專案（例如 React 18 的 car-record）裡壞掉」。
// 需要先 npm run build；會連網安裝套件。
import { execSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('..', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'ui-kit-consumer-'))
const run = (cmd, cwd = dir) => execSync(cmd, { cwd, stdio: 'inherit' })

try {
  run(`npm pack --ignore-scripts --pack-destination "${dir}"`, repo)
  const tgz = readdirSync(dir).find((f) => f.endsWith('.tgz'))
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'consumer', private: true, type: 'module' }))

  writeFileSync(
    join(dir, 'app.tsx'),
    `import { createRef } from 'react'
import {
  AppShell, Banner, Button, buttonClass, Loading, MobileToc, Notice, PageErrorBoundary, ReaderShell, ThemeSelect, Toc,
  TocList, isChunkError, isReaderWide, readTheme, setTheme, useDocumentTitle, useFetch, useSectionNav,
  type Fetched, type Theme, type TocGroup,
} from '@ponywen0819/ui-kit'

const groups: TocGroup[] = [{ label: 'A', items: [{ id: 'a', label: 'A1', meta: 1 }] }]

export function Page() {
  useDocumentTitle('t')
  const data: Fetched<number> = useFetch(() => Promise.resolve(1), [])
  const root = createRef<HTMLDivElement>()
  const nav = createRef<HTMLElement>()
  const btn = createRef<HTMLButtonElement>()
  const { activeId, onLinkClick } = useSectionNav(['a'], root, nav)
  const theme: Theme = readTheme()
  setTheme(theme)
  return (
    <AppShell brand={<a href="/">B</a>} nav={<a href="/x">X</a>} banners={<Banner tone="info">hi</Banner>} layout="reader" className="x">
      <PageErrorBoundary reader labels={{ reload: 'R' }}>
        <ReaderShell ref={root} className="y" side={<Toc ref={nav} label="toc" groups={groups} activeId={activeId} onLinkClick={onLinkClick} />}>
          <MobileToc label="m" groups={groups} onLinkClick={onLinkClick} />
          <TocList groups={groups} onLinkClick={onLinkClick} />
          {data.data === undefined ? <Loading /> : <Notice title="n" documentTitle={false}>{data.data}</Notice>}
          <Button ref={btn} variant="primary">ok</Button>
          <a className={buttonClass('danger')} href="/">link</a>
          <ThemeSelect storageKey="k" />
          {String(isChunkError(null) && isReaderWide())}
        </ReaderShell>
      </PageErrorBoundary>
    </AppShell>
  )
}
`,
  )
  writeFileSync(
    join(dir, 'vite.config.ts'),
    `import { defineConfig } from 'vite'
import { BAR_COLORS, PAGE_COLORS, themeInit, themeInitScript } from '@ponywen0819/ui-kit/vite'

export default defineConfig({ plugins: [themeInit({ fileName: 'theme.js', barColors: BAR_COLORS })], define: { X: JSON.stringify(PAGE_COLORS.dark + themeInitScript()) } })
`,
  )
  const tsconfig = (moduleResolution, module) =>
    JSON.stringify({
      compilerOptions: { strict: true, jsx: 'react-jsx', target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module, moduleResolution, noEmit: true, skipLibCheck: false, types: ['node'] },
      files: ['app.tsx', 'vite.config.ts'],
    })
  writeFileSync(join(dir, 'tsconfig.bundler.json'), tsconfig('Bundler', 'ESNext'))
  // 舊的 node 解析不看 exports：靠 package.json 的 types 找到主入口的型別。
  // vite 本身要求 Bundler／Node16，所以這組不放 vite.config，/vite 子路徑（typesVersions）也就不在這裡驗
  writeFileSync(join(dir, 'tsconfig.node10.json'), JSON.stringify({ ...JSON.parse(tsconfig('Node10', 'ESNext')), files: ['app.tsx'] }))

  for (const react of ['18', '19']) {
    console.log(`\n== React ${react} ==`)
    run(`npm install --no-audit --no-fund --loglevel=error ./${tgz} react@${react} react-dom@${react} @types/react@${react} @types/react-dom@${react} vite@8 @types/node@22 typescript@5`)
    run('npx tsc -p tsconfig.bundler.json')
    run('npx tsc -p tsconfig.node10.json --ignoreDeprecations 5.0')
  }
  console.log('\nconsumer check: ok')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
