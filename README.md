# @ponywen0819/ui-kit

從 [newsletter-ops](https://github.com/Ponywen0819/newsletter-ops) 的晨報 PWA 抽出來的 React 介面元件與設計 token，讓其他專案不必每次重做一遍。

做頁面前先看[設計指南](DESIGN.md)：什麼時候用哪個元件、顏色、字級與間距怎麼選。

設計原則：

- **報紙式外觀**：標題用宋體、內文用黑體，內容直接放在頁面上不包卡片；強調色只給可以操作的東西。
- **行動優先**：預設樣式就是手機，斷點只往上加。觸控裝置上，按鈕、選單、輸入框都至少 44px 高，字級 16px（避免 iOS 自動放大）。
- **可及性**：
  - 全站有一致的 `:focus-visible` 外框，也有「跳到主要內容」。
  - 控制項外框對比 3:1，常駐的 `role=status` 橫幅會被輔助科技唸出來。
  - 目錄跳轉時焦點會跟著移過去。
- **淺色／深色**：用 CSS `light-dark()` 實作。可以跟著系統，也可以固定淺色或深色。繪製前就套好主題，不會閃一下；裝成 App 時狀態列顏色也會跟著換。
- **中文長文**：行高 1.8，段落最寬 45em（`--measure`）。
- **不綁 router**：導覽連結由你自己放（react-router v5／v6／v7、Ionic 都可以）。
- **React 18、19 都支援**：CI 兩個版本都會跑。

## 安裝

用 GitHub Release 附的 tarball 安裝，不需要 npm 帳號，安裝時也不用建置：

```sh
npm install https://github.com/Ponywen0819/ui-kit/releases/download/v0.7.1/ponywen0819-ui-kit-0.7.1.tgz
# pnpm
pnpm add https://github.com/Ponywen0819/ui-kit/releases/download/v0.7.1/ponywen0819-ui-kit-0.7.1.tgz
```

升版時把網址裡的兩個版本號一起換掉。

這種安裝方式靠的是兩件事：這個 repo 必須保持 public（private 的話 release 網址要登入，各專案的 `npm ci`、Docker 建置都會失敗）；已發出的版本不要刪掉或換掉 tarball（lockfile 記著它的 integrity，換掉之後各專案就裝不起來）。要修就發下一個版本。

支援 React 18.2 以上與 19；每次發版都會把打包好的 tarball 裝進一個 React 18 與 19 的空專案做型別檢查（`npm run test:consumer`）。

## 開始使用

### 1. 樣式

在 App 入口引入一次，要放在你自己的 CSS 前面：

```ts
import '@ponywen0819/ui-kit/styles.css'
import './app.css'
```

也可以只引入一部分（例如只要 token 和按鈕）：`@ponywen0819/ui-kit/styles/tokens.css`、`base.css`、`layout.css`、`controls.css`、`overlays.css`、`lists.css`、`reader.css`、`app.css`。`tokens.css` 一定要引入。

跟其他 UI 框架（例如 Ionic）並用時：

- `base.css` 會設 `body` 的底色與字型、全站的焦點外框，可能跟框架打架；可以不引入它，只引入 `tokens.css` 加上要用的 `controls.css`、`lists.css`。
- 深色模式看的是 `<html data-theme>`（沒設時跟系統）。框架自己的深色模式（例如 Ionic 的 `.ion-palette-dark`）要自己同步，三個時機都要：開頁時（依 `readTheme()`，`auto` 時看 `prefers-color-scheme`）、系統淺色／深色切換時（`auto` 才需要，聽 `matchMedia` 的 change）、`ThemeSelect` 的 `onChange` 或呼叫 `setTheme` 之後。
- `useSectionNav` 的 scroll-spy 聽的是 window 的捲動。內文放在自己會捲的容器裡（例如 `IonContent`）時，點目錄跳過去仍然可用，但目前項不會跟著捲動變。

### 2. 主題：繪製前套用（Vite）

```ts
// vite.config.ts
import { themeInit } from '@ponywen0819/ui-kit/vite'

export default defineConfig({ plugins: [react(), themeInit()] })
```

這個外掛做三件事：

- 建置時輸出 `theme-init.js`，dev server 也會提供這支檔案。
- 在 `<head>` 最前面插入兩個 `theme-color`（淺色、深色），最後面插入 `<script src="/theme-init.js">`。用外部檔，所以 CSP `default-src 'self'` 不用放寬。
- 如果 `index.html` 已經自己寫了 `theme-color`，就設 `themeInit({ themeColorMeta: false })`。

PWA manifest 的顏色可以直接用 `BAR_COLORS.light`（標頭底色）和 `PAGE_COLORS.light`（頁面底色，v0.5 起兩者同色），這兩個也從 `@ponywen0819/ui-kit/vite` 匯出。

沒用 Vite 的話，把 `node_modules/@ponywen0819/ui-kit/dist/theme-init.js` 複製到網站根目錄，在 `<head>` 用 `<script src>` 引入。`theme-color` 的 `<meta>` 要寫在它前面。

### 3. 外框

```tsx
import { AppShell, Banner } from '@ponywen0819/ui-kit'
import { NavLink, Outlet, useLocation } from 'react-router-dom'

export function Layout() {
  const { pathname } = useLocation()
  return (
    <AppShell
      brand="我的 App"
      nav={
        <>
          <NavLink to="/" end>首頁</NavLink>
          <NavLink to="/history">紀錄</NavLink>
        </>
      }
      banners={<Banner live tone="warn">{offline && '離線中'}</Banner>}
      pageKey={pathname}
    >
      <Outlet />
    </AppShell>
  )
}
```

目前頁的連結有 `aria-current="page"` 就會變粗；react-router 的 `NavLink`（v5 起）會自動設。

## 元件

| 匯出 | 用途 |
|---|---|
| `AppShell` | 整個 App 的外框：跳到主要內容、標頭導覽、橫幅、置中的卡片，內容區包在錯誤邊界裡。<br>`layout="reader"` 時改成兩欄（頁面自己用 `ReaderShell`）。`pageKey` 改變時內容區會重新掛載，錯誤畫面也一起清掉。<br>`end` 是導覽列最右邊的內容，預設是 `ThemeSelect`，傳 `null` 就不放。 |
| `ReaderShell` | 寬度 ≥1100px 時的兩欄版面：左欄 sticky（標題、目錄），右欄是一路往下捲的內文。窄螢幕時左欄會排在內文上面。 |
| `Toc`、`MobileToc`、`TocList` | 目錄。`Toc` 是桌機左欄的目錄。`MobileToc` 是窄螢幕的收合目錄，點了會跳過去並收起來。每項可以帶 `meta`（靠右的次要資訊，例如份數）。 |
| `useSectionNav(ids, rootRef, navRef)` | 目錄和內文的連動：目前項、點擊捲動、`#hash`、scroll-spy（只在兩欄時運作）。<br>內文每一段要帶 `data-unit="<id>"`，建議再加 `tabIndex={-1}`。組的小標帶 `data-unit-group`。<br>用 `#hash` 記錄位置，所以不適用 HashRouter。 |
| `PageErrorBoundary` | 頁面出錯時只換掉內容區。lazy 分包載不到（例如新版 service worker 接手）時會說「網頁已更新」，並給「重新載入」按鈕。 |
| `ThemeSelect` | 自動／淺色／深色的切換選單。`storageKey` 要和 `themeInit` 的設定一樣。<br>`AppShell` 預設放的那個用預設的 `storageKey`；用了自訂的 key 或顏色時，自己傳 `end={<ThemeSelect storageKey="…" barColors={…} />}`。 |
| `Banner` | 標頭下方的橫幅，`tone` 可以是 `info`、`warn`、`bad`。設了 `live` 就會常駐 `role=status`：沒內容時藏起來，有內容時會被唸出來。 |
| `Notice`、`Loading` | 只有標題加一段話的頁面（同時設定分頁標題）；載入中提示。 |
| `Button`、`buttonClass()` | 按鈕，`variant` 可以是 `default`、`primary`、`warning`、`danger`，支援 `block`（滿寬），預設 `type="button"`，可以接 `ref`。<br>連結要長得像按鈕時用 `buttonClass()`（第二個參數可傳 class 字串或 `{ block, className }`）。 |
| `Icon`、`ICON_NAMES` | 內嵌 SVG 線條圖示（11 種常用圖示）。沒給 `label` 時為裝飾（`aria-hidden`），給 `label` 時為 `role="img"`。 |
| `Switch` | 36×20 開關（觸控範圍 44px；原生 `checkbox` 加 `role="switch"`），支援 `label`、`disabled` 與 ref。 |
| `SegmentedControl` | 分段切換器（`radiogroup`＋roving tabindex），方向鍵／Home／End 可循環選取並移焦。 |
| `Field` | 表單欄位包裝：用 `useId` 自動把 `label`、`suffix`（單位後綴）、`hint`、`error`（`role="alert"`）串到內部控制項的 `id`／`aria-describedby`／`aria-invalid`。 |
| `ChipSelect` | 多選膠囊按鈕群組（`role="group"`、`aria-pressed`），支援 `hinted`／`hintLabel` 顯示提醒圓點。 |
| `MenuButton` | WAI-ARIA 下拉選單按鈕：支援方向鍵循環、Home／End、Esc 還焦點、Tab／點外面關閉與 `shortcut` 快捷鍵提示。 |
| `Tabs` | 頁內分頁籤，每一籤是一個網址，裡面放 router 的 `NavLink`。不換網址的切換用 `SegmentedControl`。 |
| `Meter` | 比例條加百分比（0–1，`null` 顯示「—」），放在資料表裡比較多列。 |
| `Spinner`、`ProgressBar` | 載入轉圈（`role="status"`）與水平進度條（`role="progressbar"`，接受 0–1 比例與五種 `tone`）。 |
| `OverlayProvider`、`useToast`、`useActionSheet`、`useConfirm` | 全站 overlay 系統：掛在 App 最外層，提供 toast（每位置最多 3 則、可帶復原按鈕）、iOS 風格 action sheet、確認對話框（`alertdialog`，預設焦點在取消）。 |
| `Sheet` | 手機 bottom sheet（支援把手點擊與拖曳切換 `large`／`full` 或下拉關閉；內層標頭加 `data-sheet-drag` 也可拖曳）與桌面置中對話框（`presentation="dialog"`），`canClose` 可攔截關閉。<br>關閉時播退場動畫（`prefers-reduced-motion` 時直接移除），退場期間已解除 modal 行為並立刻還原焦點。 |
| `ListItem`、`ListHeader` | App 列表項目（主要點擊區與外側 `trailing` 分開，避免按鈕包按鈕；支援 `detail` 箭頭與 `mainProps`）與 sticky 分組標題。 |
| `SwipeRow` | 左右滑動列：支援 `start`／`end` 動作與 `fullSwipe` 一路滑到底直接觸發，關著時動作按鈕設 `inert` 與 `tabIndex=-1`；一次只開一列，按下或滑開別列時會自動收起已開的那列。 |
| `Page`、`PageHeader`、`HeaderButton`、`BackButton` | 獨立捲動的 App 頁面（支援頂端下拉更新 `onRefresh`，啟用時自動加 `ui-app-content-refresh` 關掉 iOS 原生回彈）與頁標題列（宋體、靠左；有 `start` 時小一級；自動閃開 `safe-top`）。 |
| `AppFrame`、`TabBar`、`TabBarAction` | 寬窄雙模式 App 主外框：窄螢幕為底部 `TabBar`（可放中間圓形主要按鈕 `TabBarAction`），寬螢幕改為頂端導覽（`header`，放 `SiteHeader`）或側欄（`sideNav`），切換時 `<main>` 不會重新掛載。 |
| `SiteHeader` | 頂端導覽列：站名、連結、右端內容。子網站給 `portal={{ href, label }}`，站名前面會多一個回入口網站的連結（`AppShell` 也有這個 prop）。`AppShell` 已經內含，只有 `AppFrame` 要自己放。 |
| `SideNav`、`SideNavLink` | 桌面側欄導覽容器與連結項目：支援 `header`／`footer`、`icon`、`current`（`aria-current="page"`）、`shortcut` 與一般左鍵點擊攔截 `onNavigate`。 |
| `useLongPress` | 以 pointer 事件與 `contextmenu` 實作長按，移動超過容許值自動取消。 |
| `useKeyboardInset`、`computeKeyboardInset` | 讀取 `visualViewport` 計算螢幕鍵盤高度，讓固定底部工具列往上閃開鍵盤。 |
| `useMediaQuery`、`matchesMedia` | 訂閱或單次查詢 CSS media query，可搭配 `mediaUp()` 使用。 |
| `useDocumentTitle`、`useFetch` | 設定分頁標題；依 deps 載入資料，舊的結果不會蓋掉新的。 |
| `setTheme`、`readTheme` | 用程式切換或讀取主題。 |

所有文案都有繁體中文預設值，也都能用 props 換掉（`label`、`labels`、`skipLinkLabel`、`summary`…）。

## 做成手機 App 的版面

除了傳統網站用的 `AppShell`，也可以用 `AppFrame`、`TabBar`、`Page` 與 `OverlayProvider` 組成接近原生手感的 PWA：

- 把 `OverlayProvider` 掛在 App 最外層，讓所有頁面與表單都能呼叫 `useToast`、`useActionSheet`、`useConfirm`。
- `AppFrame` 依 `useMediaQuery(mediaUp('desktop'))` 切換 `wide`：窄螢幕放底部 `TabBar`，寬螢幕放頂端 `SiteHeader`，切換時 `<main>` 不會重新掛載。
- `TabBar` 裡直接放 router 的 `NavLink` 並加上 `className="ui-tab"`，`aria-current="page"` 會自動變深變粗。
- 每個分頁包一層 `Page`＋`PageHeader`。因為每頁在自己的 `.ui-app-content` 捲動，切分頁想保留捲動位置與表單狀態時，讓分頁保持掛載、用 `hidden` 切換即可。
- 有底部 `TabBar`（`.ui-frame-tabs`）時，toast 會透過 `--ui-toast-bottom` 自動往上閃開 tab bar，內頁底部也不會重複加 `safe-bottom`。
- 表單放在 `Sheet` 裡時，傳 `canClose` 搭配 `useConfirm()` 就能在 Esc、點背景或往下拖關閉前先問「要捨棄嗎？」。

## CSS class

不想用元件，或想把連結做成按鈕的樣子時，可以直接用這些 class：

| class | 樣子 |
|---|---|
| `ui-card` | 內容欄（置中，≥768px 最寬 1080px；名字沿用舊版，沒有底色）。裡面的 `h1`、`h2`、`p`、`a`、`code`、`mark` 都有預設樣式 |
| `ui-btn`、`ui-btn-primary`、`ui-btn-warning`、`ui-btn-danger`、`ui-btn-block`、`ui-actions` | 按鈕、滿寬按鈕與一排按鈕 |
| `ui-select`、`ui-input`、`ui-switch`、`ui-segmented`、`ui-field`、`ui-chip-select` | 選單、輸入框（含 `textarea`、日期／時間輸入）、開關、分段切換器、表單欄位、多選膠囊群組 |
| `ui-spinner`、`ui-progress` | 載入轉圈、水平進度條 |
| `ui-msg`、`ui-msg-ok`、`ui-msg-err` | 操作結果訊息（先預留一行高度） |
| `ui-list`、`ui-list-inset` | App 列表：直接放在頁面上，列與列之間一條細線（`ui-list-inset` 從 v0.6 起跟 `ui-list` 一樣） |
| `ui-section-head` | 區塊標題右邊帶一個動作：`<div class="ui-section-head"><h2>…</h2><a>全部</a></div>` |
| `ui-tab`、`ui-tab-action`、`ui-sidenav`、`ui-menu` | `TabBar` 連結與中間操作按鈕、桌面側欄、下拉選單 |
| `ui-rows`（`ui-rows-key`、`ui-rows-text`） | 整列可點的列表：`<ul class="ui-rows"><li><a>…</a></li></ul>` |
| `ui-dl` | 名稱／值清單：手機上下排，≥768px 左右兩欄 |
| `ui-dl ui-dl-strip` | 橫排狀態：每組名稱在上、值在下 |
| `ui-table`、`ui-table-wrap` | 資料表：第一欄靠左、數字靠右；太寬時在外層裡捲 |
| `ui-muted`、`ui-loading` | 次要文字 |

## 自訂外觀

所有顏色、間距、字級都是 `:root` 上的 CSS 變數（見 [tokens.css](src/styles/tokens.css)），在自己的 CSS 覆寫就好：

```css
:root {
  --link: light-dark(#7c3aed, #a78bfa);
  --content-w: 100%;
}
@media (min-width: 768px) {
  :root { --content-w: 800px; }
}
```

改了 `--page` 的話，`themeInit({ barColors })` 也要給同樣的顏色，狀態列顏色才會一致。

### 語意色 token

四組語意色都保證淺深色對比至少 4.5:1。每組三個變數：base 是字、外框或實心底，`-soft` 是淡底（上面放 base 色的字），`on-` 是實心 base 底上的反白字。

| 組別 | base | 淡底（`-soft`） | 反白字（`on-`） | 用途 |
|---|---|---|---|---|
| primary | `--primary` | `--primary-soft` | `--on-primary` | 連結、主要按鈕、選中狀態 |
| success | `--success` | `--success-soft` | `--on-success` | 成功狀態、完成提示 |
| warning | `--warning` | `--warning-soft` | `--on-warning` | 警告、提醒 |
| danger | `--danger` | `--danger-soft` | `--on-danger` | 錯誤、危險操作 |

v0.1 的舊名稱仍可用，都是別名：`--link`／`--link-soft`／`--on-link` 指向 `--primary*`，`--ok` 指向 `--success`，`--warn` 指向 `--warning`。v0.2 起 `--danger` 淺色從 `#dc2626` 加深為 `#c81e1e`，確保在頁面與淡底上都達 4.5:1。

### Safe-area

提供四個 token：`--safe-top`、`--safe-right`、`--safe-bottom`、`--safe-left`（對應 `env(safe-area-inset-*, 0px)`）。

- `AppShell` 已經自動閃開安全區：標頭上方、卡片與標頭／橫幅左右、頁面底部、以及「跳到主要內容」。
- 自己寫的固定定位元素（例如底部 tab bar）要自己加上 `var(--safe-bottom)` 等對應變數。
- `index.html` 的 `<meta name="viewport">` 要加上 `viewport-fit=cover` 才會生效，沒加時四個變數都是 `0px`。

### 斷點

CSS 斷點寫死在樣式裡：768px（平板）、1024px（桌機，標頭開始 sticky）、1100px（兩欄，同 `READER_MIN_WIDTH`）。JS 端匯出同一組常數 `BREAKPOINTS` 與輔助函式 `mediaUp`，例如 `window.matchMedia(mediaUp('desktop'))`。

## 從 v0.5 升到 v0.6

照[設計指南](DESIGN.md)把 App 類元件改成跟網站同一種外觀，既有的 props 沒有變：

- `PageHeader` 標題改宋體、靠左；`ui-list` 拿掉底色與圓角；`TabBar`、`SideNav` 的目前項改用深色粗體，不再是青綠色。
- `Switch` 縮小為 36×20，打開是 `--primary`。
- `Banner` 跟著深淺色主題。
- `AppFrame` 多了 `header`，寬螢幕可以用頂端導覽；寬螢幕的頁標題與內容會自動置中在 `--content-w`，自己寫的置中樣式要拿掉。
- `h2` 上方間距改成 `--section-gap`（28px，≥768px 48px）。
- App 內容裡自己寫的左右留白改用 `--ui-row-x`：手機 16px，寬螢幕 0。

## 從 v0.4 升到 v0.5

元件的 API 沒有變，變的是預設外觀：

- 強調色由藍改青綠，灰階改中性，淺色底改 `#f5f5f3`。
- `AppShell` 的內容不再包卡片，寬度由 720px 改 1080px。要窄一點就覆寫 `--content-w`。
- `--card-radius` 拿掉了；`BAR_COLORS` 改成和 `PAGE_COLORS` 同色。
- 把舊的顏色寫死在自己專案裡的地方（例如 PWA manifest、測試）要一起改。

## 瀏覽器支援

深淺色靠 CSS `light-dark()`，需要 Safari／iOS 17.5 以上、Chrome 123 以上、Firefox 120 以上；更舊的瀏覽器顏色會整個失效。

## 開發

```sh
npm install
npm run check   # lint、typecheck、test、build，再把 tarball 裝進 React 18／19 的空專案做型別檢查（要連網）
npm run test:gestures   # 在 Chrome 用真的觸控事件測滑動列、Sheet、下拉更新（要先裝好 Chrome）
```

### 邊改 kit 邊在別的專案試

1. 在 kit 執行 `npm run build`（每次改完都要重跑，消費端讀的是 `dist/`）。
2. 在消費端用本機連結安裝：`pnpm add link:../ui-kit`（或 `npm install ../ui-kit`）。
3. 因為是 symlink，kit 自己 `node_modules` 裡的 React 會被解析進來而出現兩份 React（hooks 報錯）；在消費端的 `vite.config` 加上 `resolve: { dedupe: ['react', 'react-dom'] }`。
4. 試完後改回 Release tarball 網址再 commit lockfile。

發版：

1. 改 `package.json` 的 `version`，commit。
2. 打同版號的 tag 並推上去，例如 `git tag v0.2.0 && git push origin main v0.2.0`。
3. GitHub Actions 會跑檢查、打包，把 `.tgz` 附在 Release 上。

不要重發同一個版本：tag 打錯就改版號重發。
