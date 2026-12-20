# 架構說明（ARCHITECTURE）

本文件是專案的技術規範來源。`AGENTS.md`、`.github/copilot-instructions.md` 只保留摘要，規則衝突時以本文件為準。協作流程見 [docs/WORKFLOW.md](docs/WORKFLOW.md)。

## 1. 產品範圍

- 心理測驗網站：**管理員出題，使用者作答並得到結果類型**。
- 題型：**單選題**、**多選題**。
- 計分：每個選項可對各「結果類型」加 0～10 分，總分最高者為測驗結果；同分時以結果類型的排列順序決定。
- 管理員以 Firebase Auth（Email/密碼）登入；一般使用者不需登入。
- 作答結果匿名記錄（只存測驗 ID、結果類型 ID、時間），供管理員查看各結果的人數統計。
- **不在範圍內**（新需求若涉及以下項目，PM 須在票中明確核准）：計時、個人作答紀錄、排行榜、隨機排序、使用者登入、留言或社群功能。

需求與驗收條件以 [docs/user-stories.md](docs/user-stories.md) 為準。

## 2. 技術棧

| 項目     | 選用                                              |
| -------- | ------------------------------------------------- |
| 語言     | TypeScript（`strict: true`）                      |
| 框架     | Next.js（App Router），前端為 React               |
| 樣式     | Tailwind CSS + shadcn/ui                          |
| 單元測試 | Vitest                                            |
| E2E 測試 | Playwright                                        |
| 後端     | Firebase Auth、Firestore（Client SDK + 安全規則） |

沒有自建的後端 API。**「後端」指的是 repository 實作與 Firestore 安全規則。**

## 3. 領域劃分

系統依使用者切成兩個業務領域，加上兩個共用層：

| 層 | 內容 | 負責人 |
| -- | ---- | ------ |
| **core**（共用模型與合約） | 資料型別、驗證規則、repository 介面、錯誤訊息 | 2 號 |
| **data**（組裝點） | 選擇 Firebase／本機實作、React hooks、Firebase 與 localStorage 的共用工具 | 2 號 |
| **player**（領域 A：作答端） | 目錄、作答、計分、結果、分享；`submissions` 集合的寫入 | 3 號 |
| **admin**（領域 B：管理端） | 登入、出題、統計、範例匯入；`quizzes`、`admins` 集合 | 4 號 |
| **shared**（設計系統） | `components/ui/` 原始元件、`components/shared/` 跨領域元件、`app/globals.css` | 5 號 |

## 4. 目錄結構

```
app/                         路由（只負責組合元件，不放邏輯）
  page.tsx、quiz/            → 領域 A
  admin/                     → 領域 B
  layout.tsx、globals.css    → shared
components/
  ui/                        shadcn/ui 原始元件，不含業務邏輯
  shared/                    跨領域元件（頁首、頁尾、狀態訊息）
  player/                    領域 A 的功能元件
  admin/                     領域 B 的功能元件
lib/
  core/                      共用模型與合約（不 import 專案內其他目錄）
    types.ts                 Quiz、Question、ResultType 等資料型別
    validation.ts            測驗內容驗證（validateQuiz、isPlayableQuiz、LIMITS）
    contracts.ts             QuizRepository、SubmissionRepository、AuthService、DataError
    messages.ts              共用錯誤訊息與預設值
    sample.ts                範例測驗（本機模式與測試共用）
  data/                      組裝點
    index.ts                 getRepositories()：依環境選擇下面其中一組
    firebase.ts              createFirebaseRepositories()：組合 A、B 的 Firebase 實作
    local.ts                 createLocalRepositories()：組合 A、B 的本機實作
    hooks.ts                 useRepositoryData、useAdminSession、useBackend
    firebase-client.ts       Firebase Client SDK 初始化
    firebase-errors.ts       Firebase 錯誤轉換為 DataError
    local-storage.ts         localStorage 讀寫工具
    repository.contract.ts   與實作無關的 repository 行為測試
  player/                    領域 A 的邏輯
    data/                    SubmissionRepository 的 Firebase／本機實作
  admin/                     領域 B 的邏輯
    data/                    QuizRepository、AuthService 的 Firebase／本機實作
  utils.ts                   cn()（shadcn/ui 使用）
tests/
  e2e/                       Playwright 關鍵流程（本機模式）
  e2e-firebase/              Playwright 流程（Firebase Emulator）
  firestore.rules.ts         Firestore 安全規則測試
docs/                        協作與需求文件
scripts/                     開發工具（AC 對齊檢查、Firestore 備份）
```

### 遷移對照（Sprint 1）

目前程式碼仍是舊結構，Sprint 1 依下表搬移。**搬移時只改位置與 import，不改行為**；全部完成後刪除本小節。

| 目前位置 | 目標位置 | 任務 |
| -------- | -------- | ---- |
| `lib/quiz/types.ts` | `lib/core/types.ts` | ✅ S1-1（2 號） |
| `lib/quiz/validation.ts`（＋test） | `lib/core/validation.ts` | ✅ S1-1 |
| `lib/data/types.ts` | `lib/core/contracts.ts` | ✅ S1-1 |
| `lib/data/messages.ts` | `lib/core/messages.ts` | ✅ S1-1 |
| `lib/quiz/sample.ts` | `lib/core/sample.ts` | ✅ S1-1 |
| `lib/firebase/client.ts` | `lib/data/firebase-client.ts` | ✅ S1-1 |
| `lib/data/firebase.ts` 的 `wrap`、`isPermissionDenied` | `lib/data/firebase-errors.ts` | ✅ S1-1 |
| `lib/data/local.ts` 的 `read`、`write` | `lib/data/local-storage.ts` | ✅ S1-1 |
| `lib/data/single-flight.ts`（＋test） | 留在 `lib/data/` | — |
| `components/features/site-header.tsx`、`site-footer.tsx`、`status-message.tsx` | `components/shared/` | ✅ S1-2（5 號） |
| `lib/quiz/editor.ts`、`stats.ts`、`seeds.ts` | `lib/admin/` | ✅ S1-3（B） |
| `lib/data/admin-access.ts`（＋test）、`normalize.ts`（＋test）、`serialize.ts` | `lib/admin/` | ✅ S1-3 |
| `lib/data/firebase.ts`、`local.ts` 中的 quizzes、auth 實作 | `lib/admin/data/`（`lib/data/firebase.ts`、`local.ts` 改為只負責組合） | ✅ S1-3 |
| `components/features/admin/` | `components/admin/` | ✅ S1-3 |
| `lib/quiz/scoring.ts`、`analysis.ts`、`emblem.ts`、`keyboard.ts`、`catalog.ts`（＋test） | `lib/player/` | ✅ S1-4（A） |
| `lib/share/result-link.ts`（＋test）、`result-card.ts` | `lib/player/` | ✅ S1-4 |
| `lib/admin/normalize.ts` 的 `canAcceptSubmission` | `lib/player/data/` | ✅ S1-4 |
| `lib/data/firebase.ts`、`local.ts` 中的 submissions 實作 | `lib/player/data/` | ✅ S1-4 |
| `components/features/` 其餘檔案（`home/`、`quiz/`、`quiz-list`、`quiz-player`、`persona-emblem`） | `components/player/` | ✅ S1-4 |

## 5. 介面合約

### 5.1 Repository 介面

`lib/core/contracts.ts` 是領域 A、B 之間唯一的溝通方式：

| 介面 | 實作者 | 使用者 |
| ---- | ------ | ------ |
| `QuizRepository` | B | A 讀已發布測驗（`listPublished`、`get`）；B 讀寫全部 |
| `SubmissionRepository` | A | A 寫入作答（`submit`）；B 讀統計（`countByResult`） |
| `AuthService` | B | B |

元件一律透過 `getRepositories()`（`lib/data/index.ts`）或 `lib/data/hooks.ts` 取得資料，不直接 import 任何 `lib/*/data/` 實作。

### 5.2 Firestore 資料結構

| 集合 | 擁有者 | 欄位 | 權限 |
| ---- | ------ | ---- | ---- |
| `quizzes/{id}` | B | title、description、category、published、results、questions、resultIds、createdAt、updatedAt | 已發布者任何人可讀；寫入與讀草稿限管理員 |
| `submissions/{id}` | A | quizId、resultId、createdAt | 任何人可新增（須指向已發布測驗的結果）；僅管理員可讀；不可修改刪除 |
| `admins/{uid}` | B | 空文件即可，存在代表該帳號為管理員 | 本人可讀；前端不可寫，需於 Console 新增 |

`resultIds` 是 `results` 的 ID 清單，讓安全規則能驗證作答結果是否合法。

### 5.3 合約變更流程

1. 需要新欄位或新方法時，實作者**不可自行修改** `lib/core/`、`firestore.rules`，要在票上留言 @Cindyisdead。
2. 改合約的工作是一張 `[DB]` 票，由 2 號負責：PM 規劃新功能時就先開好；實作中才發現需要的，由 2 號開票。修改 `lib/core/`、`firestore.rules` 與本文件 §5.2，並維持**向下相容**（新欄位為選填，讀取時給預設值），讓既有資料與測試不受影響。
3. `[DB]` 票合併後，A、B 再各自實作。

## 6. 依賴規則

| 目錄 | 可以 import | 不可以 import |
| ---- | ----------- | ------------- |
| `lib/core/` | 只有 `lib/core/` 自己 | 其他所有專案目錄 |
| `lib/data/` | `lib/core/`；`firebase.ts`、`local.ts` 可 import 兩個領域的 `data/` 實作 | 元件 |
| `lib/player/` | `lib/core/`、`lib/data/` 的工具 | `lib/admin/` |
| `lib/admin/` | `lib/core/`、`lib/data/` 的工具 | `lib/player/` |
| `components/player/` | `lib/core/`、`lib/data`（`index`、`hooks`）、`lib/player/`、`components/ui/`、`components/shared/` | `lib/admin/`、`components/admin/`、任何 `*/data/` 實作、`firebase-client` |
| `components/admin/` | 同上，把 player 換成 admin | `lib/player/`、`components/player/`、任何 `*/data/` 實作、`firebase-client` |
| `components/shared/` | `lib/utils.ts`、`lib/core/`、`components/ui/` | 兩個領域 |
| `components/ui/` | `lib/utils.ts`、`lib/core/` | 兩個領域、`components/shared/` |

Sprint 1 結束後，以上規則由 ESLint（`eslint.config.mjs` 的 `no-restricted-imports`）在 CI 中強制檢查。

## 7. 程式慣例

- **UI 只負責呈現**：元件只負責顯示與事件轉發，計分、驗證、資料存取等邏輯一律放在 `lib/`。
- **設計系統**：所有色彩、字體、圓角等 token 定義於 `app/globals.css`；不寫死色碼。合併 className 一律用 `cn()`。動畫一律尊重 `prefers-reduced-motion`。細節見 `docs/DESIGN.md`。
- **互動狀態**：每個讀取資料的畫面都要處理載入中、錯誤（含重試）、空狀態。
- **RWD**：以 375px（手機）與 1280px（桌機）兩種寬度確認版面。
- **依賴套件**：未經 2 號核准不得新增 npm 套件。

## 8. 在地化

- 所有 UI 文字使用繁體中文（zh-TW），採台灣用語。
- 用語對照：使用者（非「用戶」）、專案（非「項目」）、資訊（非「信息」）、預設（非「默認」）。

## 9. Firebase 邊界

- 預設使用 Firebase；`NEXT_PUBLIC_DATA_BACKEND=local` 時改用 localStorage（內建範例測驗與示範管理員帳號，僅供 E2E 測試與離線展示）。
- 只有 `lib/data/firebase-client.ts` 和各領域的 `data/*.firebase.ts` 可以 import Firebase SDK。
- 真正的權限控管在 `firestore.rules`；前端檢查只負責導向與提示。
- 服務金鑰與 `.env*` 檔案絕不提交。

## 10. 測試

| 種類 | 位置 | 撰寫者 | 執行 |
| ---- | ---- | ------ | ---- |
| 單元測試 | 與程式放在一起（`*.test.ts`） | 該領域負責人 | `npm run test:unit` |
| E2E（本機模式） | `tests/e2e/*.spec.ts` | 5 號 | `npm run test:e2e` |
| E2E（Firebase Emulator） | `tests/e2e-firebase/*.spec.ts` | 5 號 | `npm run test:e2e:firebase` |
| 安全規則 | `tests/firestore.rules.ts` | 5 號 | `npm run test:rules` |

- 每個測試名稱必須以 `[AC-x.y]` 標註所驗證的 AC；`npm run check:ac` 確認測試與 AC 雙向對齊。
- 新功能的順序：**先寫 AC → 再寫測試 → 最後實作**。
- E2E 以本機模式在 port 3100 啟動，Firebase E2E 使用 `demo-quiz-site` 假專案，都不會連到正式 Firebase。
- Emulator 測試需要 Java 21。本機沒有 Java 時可以只跑其他檢查，由 CI 把關，但要在 PR 中註明。

開 PR 前須通過：

```bash
npm run lint
npm run typecheck
npm run check:ac
npm run test:unit
npm run test:e2e
npm run build
# 有 Java 21 時再加上：
npm run test:rules
npm run test:e2e:firebase
```
