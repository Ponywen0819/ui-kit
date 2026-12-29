# 精簡化重構：驗收目標

基準：`main` 的 `b57ca59`（v0.7.1）。分支：`feature/refactor-clean-code` → `develop`。

這次只改寫法，不改行為、不改公開 API、不改外觀。

## 目標

| # | 目標 | 怎麼驗 | 基準 |
|---|---|---|---|
| 1 | 所有原始碼、測試、腳本、CSS、workflow 只留 JSDoc，沒有其他註解，包含 `oxlint-disable`、`@ts-expect-error`、`@vitest-environment` | 列出 JSDoc 以外的註解，總數為 0；原有 JSDoc 都在 | 342 |
| 2 | 公開 API 不變：匯出名稱相同，每個匯出的型別新舊互相可指派 | 重構前後的 `dist` 並排做型別檢查 | v0.7.1 的 `dist` |
| 3 | 畫面結構不變 | 重構前後的 `dist` 用同一組 props 渲染，HTML 完全相同 | v0.7.1 的 `dist` |
| 4 | 樣式不變 | 每支 CSS 壓縮後與重構前完全相同 | v0.7.1 的 `dist/styles` |
| 5 | 測試不縮水：原有的測試標題一個不少，全部通過 | 比對測試標題清單 | 17 檔、188 個 |
| 6 | 函式夠小：非測試程式每個函式 ≤60 行、循環複雜度 ≤10、巢狀 ≤3 層，每檔 ≤200 行（不計空行與註解） | oxlint 的 `max-lines-per-function`、`complexity`、`max-depth`、`max-lines` | 23 處超標 |
| 7 | 不重複：class 名稱串接、內容是否為空、修飾鍵判斷、方向鍵循環、指標捕捉都只有一份實作 | 搜尋與審查 | 各 2 份以上 |
| 8 | 測試檔依元件命名，不用版本號或「稽核後補」這種歷史名稱 | 檔名與 `describe` 清單 | `v04`、`regressions` 等 |
| 9 | 程式變少：非測試 TS／TSX 去掉註解與空行後的行數不增加 | 計算行數 | 見驗收結果 |
| 10 | 完整檢查通過：lint、typecheck、test、build、React 18／19 消費端，另外在 React 18 下跑 typecheck 與 test | `npm run check` 的各步驟與 CI 的 `react-18` 工作 | 全部通過 |
| 11 | lint 標準不降低：不全域關閉規則；非關不可的只限定在單一檔案 | 比對 `.oxlintrc.json` | — |
| 12 | 照 gitflow：`main` 不直接改，所有 commit 都在 `feature/` 上 | `git log` | — |

## 不做

- 不改版號、不發版。
- 不改 `README.md`、`DESIGN.md` 的內容；那是文件，不是註解。
- 不調整 CSS 規則本身，只去掉註解。

## 驗收結果（2026-12-29）

12 項全部通過。

| # | 結果 |
|---|---|
| 1 | JSDoc 以外的註解為 0；原有 144 段 JSDoc 留 143 段，少的一段屬於已刪除的 `wrapperClassName` |
| 2 | 匯出 63 個值、66 個型別，名稱相同，型別新舊互相可指派 |
| 3 | 1414 組渲染結果全部相同（`useId` 流水號正規化後比對） |
| 4 | 9 支 CSS 壓縮後全部相同 |
| 5 | 原有 188 個測試標題都在，另加 2 個，共 190 個，全部通過 |
| 6 | 非測試程式超標 0 處 |
| 7 | 共用邏輯集中在 `src/internal/` |
| 8 | 測試依元件分成 33 檔 |
| 9 | 2487 → 2443 行；檔案 36 → 50 個 |
| 10 | lint、typecheck、test、build、React 18／19 消費端通過；React 18 的 typecheck 與 test 通過 |
| 11 | 只多一條限定 `src/hooks.ts` 的設定，取代原本寫在該檔的 `oxlint-disable` |
| 12 | `main` 沒有動 |

驗收途中抓到並修正：React 18 的 ref 型別錯誤，以及兩個 `Sheet` 的行為退步（已補測試）。

### 接受的行為差異

- toast 的倒數從它出現在畫面上開始算，原本從呼叫 `toast()` 開始算。
- `theme-init.js` 的輸出不再帶註解。
