# 團隊分工（TEAM）

本文件說明每個角色的職責和負責的檔案。協作流程見 [WORKFLOW.md](WORKFLOW.md)，技術規範見 [ARCHITECTURE.md](../ARCHITECTURE.md)。

## 1. 角色總覽

| # | 角色 | 負責人 | 一句話職責 |
| - | ---- | ------ | ---------- |
| 1 | 產品與規格設計師（PM） | @ziting041 | 決定做什麼、不做什麼；開票、寫 AC、驗收 |
| 2 | 脈絡架構與合約守門員 | @Cindyisdead | 寫程式**之前**定規則：規範、資料模型、介面合約、CI/CD、Skill |
| 3 | 領域 A：作答端 | @Angelaliii | 一般使用者從瀏覽、作答到看結果的完整功能 |
| 4 | 領域 B：管理端 | @Angelaliii（暫代） | 管理員從登入、出題到看統計的完整功能 |
| 5 | 系統整合與體驗防禦者 | @pinyunlin | 寫程式**之後**檢查規則：PR 審查、E2E 與規則測試、設計系統一致性 |

領域 A、B 採**垂直切分**：每個人負責自己領域從畫面、狀態、資料存取到 Firestore 規則的全部實作，跨領域只能透過 2 號定義的介面合約。

## 2. 各角色職責

### 1. 產品與規格設計師（PM）— @ziting041

**評量核心：** 需求轉化的精準度、範疇控制。

- 開功能票：User Story 寫在描述中，撰寫 Given-When-Then 驗收條件（AC），預先列出邊緣情況
- 一個故事要改資料結構或跨兩個領域時，拆成多張功能票（`[DB]` 票給 2 號先做，A、B 各一張）
- 守住 MVP 範圍（[ARCHITECTURE.md §1](../ARCHITECTURE.md#1-產品範圍)），超出範圍的想法在票中寫明「不在範圍內」
- 每個 PR 依照 AC 驗收，核准（approve）後才能合併

**在 GitHub 上的成果：** Issues、Milestones、PR 驗收審查

### 2. 脈絡架構與合約守門員 — @Cindyisdead

**評量核心：** 專案知識庫治理、跨領域介面合約（Contract-First）。

- 維護 AI 全域脈絡：`AGENTS.md`、`CLAUDE.md`、`GEMINI.md`、`.github/copilot-instructions.md`、`.agents/skills/`
- 定義資料模型、介面合約（`lib/core/`）、Firestore 資料結構與安全規則
- 負責功能中的 `[DB]` 票：先改合約與安全規則（維持向下相容），合併後通知 A、B 開始
- 建立與維護 CI/CD
- 5 號回報 AI 重複犯錯時，修改規範或 skill，把 AI 導回正軌

**負責檔案：** `AGENTS.md`、`CLAUDE.md`、`GEMINI.md`、`ARCHITECTURE.md`、`CONTRIBUTING.md`、`docs/`（`user-stories.md` 除外）、`.github/`、`.agents/`、`lib/core/`、`lib/data/`、`firestore.rules`、`eslint.config.mjs`、`firebase.json`

### 3. 領域 A：作答端 — @Angelaliii

**評量核心：** 作答流程的垂直閉環交付、合約遵循。

- 路由：`/`（測驗目錄）、`/quiz/[id]`（作答與結果）
- 畫面：首頁、目錄搜尋與篩選、作答流程、結果頁、分享與下載結果卡，含 RWD 與載入／錯誤／空狀態
- 邏輯：計分、結果分析、人格圖騰、鍵盤操作、分享連結
- 資料：`submissions` 集合的寫入（`SubmissionRepository` 實作）
- 讀測驗只透過 `QuizRepository` 介面，不直接查詢 `quizzes` 集合
- 為自己的邏輯寫單元測試

**負責檔案：** `app/page.tsx`、`app/quiz/`、`components/player/`、`lib/player/`

### 4. 領域 B：管理端 — @Angelaliii（暫代）

**評量核心：** 管理流程的垂直閉環交付、存取權限與例外處理。

- 路由：`/admin/login`、`/admin`、`/admin/quizzes/new`、`/admin/quizzes/[id]`、`/admin/quizzes/[id]/stats`
- 畫面：登入、測驗管理列表、出題編輯器、作答統計，含 RWD 與互動狀態
- 邏輯：編輯器操作、統計計算、範例測驗匯入、管理員身分判斷
- 資料：`quizzes`、`admins` 集合（`QuizRepository`、`AuthService` 實作）
- 讀作答統計只透過 `SubmissionRepository` 介面
- 權限：前端 `AdminGuard` 只負責導向，真正的控管在 Firestore 規則
- 為自己的邏輯寫單元測試

**負責檔案：** `app/admin/`、`components/admin/`、`lib/admin/`

### 5. 系統整合與體驗防禦者 — @pinyunlin

**評量核心：** 跨模組程式碼審查、體驗一致性、端到端品質。

- 審查所有 PR：攔截架構衝突、跨領域越界、資安漏洞與程式碼壞味道，留下具體的審查留言
- 維護設計系統（`docs/DESIGN.md`，Sprint 1 建立），確保 A、B 兩個領域的視覺與互動一致
- 撰寫並維護 E2E 測試與 Firestore 規則測試，涵蓋跨領域流程
- AI 重複犯同樣的錯時，開票回報給 2 號修改規範

**負責檔案：** `components/ui/`、`components/shared/`、`app/globals.css`、`app/layout.tsx`、`tests/`、`playwright*.config.ts`、`vitest*.config.mts`、`scripts/check-ac-coverage.mjs`

## 3. 2 號與 5 號的分界

判斷原則：**這件事是在寫程式之前做，還是之後做？** 之前歸 2 號（定規則），之後歸 5 號（檢查規則）。

| 情況 | 負責 |
| ---- | ---- |
| 定義介面合約、資料模型 | 2 |
| 檢查實作是否符合合約 | 5 |
| 撰寫 AI 規範、命名規範 | 2 |
| PR 中發現命名或架構不符規範 | 5 留言指出 |
| 同樣的錯一再出現 | 5 開票，2 修改規範或 skill |
| 建立或修改 CI/CD | 2 |
| 撰寫放進 CI 執行的 E2E、規則測試 | 5 |
| CI 失敗，原因是 workflow 設定 | 2 |
| CI 失敗，原因是測試沒通過 | 5 判斷是 bug 還是測試寫錯，留言通知負責人 |

5 號不直接修改規範檔，只開票回報；規範由 2 號修改。

## 4. 審查分配

| PR 作者 | 程式審查 | 驗收 |
| ------- | -------- | ---- |
| @Angelaliii（A、B） | @pinyunlin；動到 `lib/core/`、`firestore.rules` 時加上 @Cindyisdead | @ziting041 |
| @Cindyisdead | @pinyunlin | @ziting041 |
| @pinyunlin | @Cindyisdead | @ziting041 |

`.github/CODEOWNERS` 會依照檔案路徑自動指派審查者。合併需要兩個核准：一個程式審查、一個 PM 驗收。
