import { execSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const APP_SOURCE = `import { createRef } from 'react'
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
`

const VITE_CONFIG_SOURCE = `import { defineConfig } from 'vite'
import { BAR_COLORS, PAGE_COLORS, themeInit, themeInitScript } from '@ponywen0819/ui-kit/vite'

export default defineConfig({ plugins: [themeInit({ fileName: 'theme.js', barColors: BAR_COLORS })], define: { X: JSON.stringify(PAGE_COLORS.dark + themeInitScript()) } })
`

const REACT_VERSIONS = ['18', '19']

const repo = fileURLToPath(new URL('..', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'ui-kit-consumer-'))
const run = (cmd, cwd = dir) => execSync(cmd, { cwd, stdio: 'inherit' })
const write = (name, content) =>
  writeFileSync(join(dir, name), typeof content === 'string' ? content : JSON.stringify(content))

const tsconfig = (moduleResolution, files) => ({
  compilerOptions: {
    strict: true,
    jsx: 'react-jsx',
    target: 'ES2022',
    lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    module: 'ESNext',
    moduleResolution,
    noEmit: true,
    skipLibCheck: false,
    types: ['node'],
  },
  files,
})

function packTarball() {
  run(`npm pack --ignore-scripts --pack-destination "${dir}"`, repo)
  return readdirSync(dir).find((f) => f.endsWith('.tgz'))
}

function writeConsumerProject() {
  write('package.json', { name: 'consumer', private: true, type: 'module' })
  write('app.tsx', APP_SOURCE)
  write('vite.config.ts', VITE_CONFIG_SOURCE)
  write('tsconfig.bundler.json', tsconfig('Bundler', ['app.tsx', 'vite.config.ts']))
  write('tsconfig.node10.json', tsconfig('Node10', ['app.tsx']))
}

function typecheckWithReact(version, tarball) {
  console.log(`\n== React ${version} ==`)
  const react = ['react', 'react-dom', '@types/react', '@types/react-dom'].map((name) => `${name}@${version}`).join(' ')
  run(`npm install --no-audit --no-fund --loglevel=error ./${tarball} ${react} vite@8 @types/node@22 typescript@5`)
  run('npx tsc -p tsconfig.bundler.json')
  run('npx tsc -p tsconfig.node10.json --ignoreDeprecations 5.0')
}

try {
  const tarball = packTarball()
  writeConsumerProject()
  for (const version of REACT_VERSIONS) typecheckWithReact(version, tarball)
  console.log('\nconsumer check: ok')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
