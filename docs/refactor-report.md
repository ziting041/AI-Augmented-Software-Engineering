# 小組重構報告：統一本機版與 Firebase 版的資料存取行為

| 項目 | 內容 |
| --- | --- |
| 專案 | 心理測驗網站（Next.js 16 + Firebase） |
| Repository | [ziting041/AI-Augmented-Software-Engineering](https://github.com/ziting041/AI-Augmented-Software-Engineering) |
| 重構評估文件 | [docs/refactor-assessment.md](refactor-assessment.md)（2026-11-30） |
| 本次執行的重構 | 項目 2：本機版和 Firebase 版的資料存取行為不一致 → [issue #12](https://github.com/ziting041/AI-Augmented-Software-Engineering/issues/12) |
| 重構前還原點 | git tag `pre-refactor-2026-11-30` → commit `8eb2f57` |
| 重構分支 | `refactor/unify-repository-normalization` |
| Pull Request | [#13](https://github.com/ziting041/AI-Augmented-Software-Engineering/pull/13)（CI 全部通過） |
| 驗證日期 | 2026-12-13 |

## 目錄

1. [Agent 建議的重構項目](#1-agent-建議的重構項目)
2. [重構評估](#2-重構評估)
3. [重構決策](#3-重構決策)
4. [小組觀摩決策結果](#4-小組觀摩決策結果)
5. [老師確認決策結果](#5-老師確認決策結果)
6. [重構前準備：資料庫與程式碼備份](#6-重構前準備資料庫與程式碼備份)
7. [重構內容：改了什麼](#7-重構內容改了什麼)
8. [重構前後的功能驗證證據](#8-重構前後的功能驗證證據)
9. [結論與後續](#9-結論與後續)

---

## 1. Agent 建議的重構項目

我們請 AI Agent 掃描 `lib/`、`components/`、`app/`、`firestore.rules`、開發規範（`.github/copilot-instructions.md`）、`ARCHITECTURE.md` 與 `docs/user-stories.md`，找出最需要重構的架構問題。Agent 提出 5 項，依嚴重程度排序：

| # | 一句話說明 | 問題類型 | 主要位置 |
| --- | --- | --- | --- |
| 1 | 「看結果」按鈕背後的流程（驗證、計分、防重複送出、寫入）全部寫在畫面元件裡 | 職責混雜、違反開發規範 | `components/features/quiz-player.tsx` 的 `finish()` |
| 2 | 本機版和 Firebase 版的資料存取各寫一套，而且行為已經不一樣 | 跨檔案重複 | `lib/data/local.ts`、`lib/data/firebase.ts` |
| 3 | 測驗的上限數字（題數、字數等）在三個地方各寫一次 | 硬編碼、高耦合 | `lib/quiz/validation.ts`、`firestore.rules`、`quiz-editor.tsx` |
| 4 | 作答時間公式和人格配色在多個元件裡重複 | 跨檔案重複、硬編碼 | `quiz-list.tsx`、`quiz-cover.tsx`、`emblem.ts` |
| 5 | 管理後台每個頁面各自處理「送出、等待、顯示錯誤」 | 跨檔案重複、違反開發規範 | `admin-dashboard.tsx`、`quiz-editor.tsx`、`admin-login-form.tsx` |

每一項的完整說明（問題在哪裡、為什麼難維護、不改會怎樣、怎麼改）見 [docs/refactor-assessment.md](refactor-assessment.md)。

---

## 2. 重構評估

我們用四個面向評估每一項：**不改的後果**、**觸發機率**（近期開發會不會碰到）、**改動範圍與風險**、**是否阻擋其他重構**。

| # | 不改的後果 | 觸發機率 | 改動範圍／風險 | 是否阻擋其他項目 | 評估結論 |
| --- | --- | --- | --- | --- | --- |
| 1 | 修改驗證文案時，畫面的中文字串比對會無聲失效（AC-4.6 出錯但單元測試全過） | 低：近期沒有修改文案或新增題型的規劃 | 中：動到作答主流程，且和項目 2 都會改到「記錄作答」 | 否，但**被項目 2 阻擋** | 下一輪第一個做 |
| 2 | 本機 E2E 通過不代表正式環境正常；加欄位漏改時，要到 Demo 切換 Firebase 才發現 | **高：每次改資料欄位都會碰到** | 低：只動 `lib/data/`，介面不變 | **是：其他項目的 E2E 都建立在本機版上** | **本次執行** |
| 3 | 改上限數字時前端可存、Firestore 拒絕，管理員看不到原因 | 低：只有管理員能寫入 | 高：要部署 rules，需要 Java 21 與 Emulator 環境 | 否 | 暫緩，先加 PR 檢查清單 |
| 4 | 目錄寫「約 2 分鐘」、封面寫「3 min」這類顯示不一致 | 低：近期不改秒數或顏色數 | 很低 | 否 | 暫緩，下一輪做 |
| 5 | 新增管理功能時錯誤處理要複製第四次；連點可能重複匯入範例 | 低：只影響管理員，不在 Demo 主線 | 中：三個頁面都要改 | 否 | 暫緩，下次加管理功能時一起做 |

**項目 2 的具體證據**：兩個實作對同一個介面 `QuizRepository` 已經出現三處行為分歧（Agent 讀程式碼找出，之後也由 contract 測試在舊程式碼上重現，見 [8.3](#83-證明重構有用同一組測試在舊程式碼上會失敗)）：

| 情況 | Firebase 版（正式環境） | 本機版（E2E 使用） |
| --- | --- | --- |
| 建立／更新時，標題、說明前後有空白 | 會去掉空白 | **不會去掉** |
| 讀出時，分類欄位存在但不是字串 | 變成 `""`，目錄不顯示 | **變成「未分類」，目錄會顯示** |
| 記錄作答時，指向未發布測驗或不存在的結果 | 被 `firestore.rules` 擋下 | **照樣寫入** |

因為 `npm run test:e2e` 預設使用本機版，**這三個分歧代表「E2E 全綠」不能證明正式環境正確**。

---

## 3. 重構決策

**決策：本輪只執行項目 2，開成 [issue #12](https://github.com/ziting041/AI-Augmented-Software-Engineering/issues/12)；項目 1、3、4、5 暫不處理。**

理由：

1. **它是其他重構的測試基礎。** 本機版和 Firebase 版行為一致之後，之後每一項重構的 E2E 通過才可信。
2. **風險最低、範圍最集中。** 只動 `lib/data/`，`QuizRepository` 介面不變，畫面元件一行都不用改。
3. **一次只開一個 PR。** 項目 1 和項目 2 都會改到「記錄作答」這條路，同時進行會互相衝突，E2E 壞了也分不出是哪一項造成。

暫不處理的項目各有「暫時的做法」，例如在 PR 檢查清單加上「修改 `LIMITS` 時必須同步修改 `firestore.rules`」。下一輪建議順序：**項目 1 → 項目 4 → 項目 3 → 項目 5**，每一項開一個 PR。

**issue #12 的內容**（範圍、不在範圍內、驗收條件、影響檔案、風險）：

![GitHub issue #12：refactor 統一 local/firebase repository 的資料正規化與作答驗證](images/refactor/github-issue-12.png)

> 圖 3-1：GitHub issue #12，列出本次重構的範圍、不在範圍內的項目、驗收條件、影響檔案與風險。

重構前已合併的 PR（#7 ~ #11，CI、AC 測試對應、Firebase Emulator E2E），本次重構建立在這些測試之上：

![GitHub Pull requests 列表](images/refactor/github-pulls.png)

> 圖 3-2：重構前的 PR 紀錄。#10 讓測試與 AC 對齊、#11 加入 Firebase Emulator E2E，這兩組測試就是本次驗證「行為沒變」的依據。

![GitHub Issues 列表](images/refactor/github-issues.png)

> 圖 3-3：Issues 列表。#1 ~ #6 是 User Stories（測試的需求來源），#12 是本次重構票。

---

## 4. 小組觀摩決策結果

| 項目 | 內容 |
| --- | --- |
| 觀摩日期 | 2026-__-__ |
| 觀摩方式 | 課堂上展示評估文件、issue #12 與重構前後測試結果 |
| 參與者 | （填寫觀摩組別或同學） |

**觀摩時的提問與回覆**

| # | 提問 | 我們的回覆 | 是否調整決策 |
| --- | --- | --- | --- |
| 1 | 項目 1 也很嚴重，為什麼不先做項目 1？ | 項目 1 和項目 2 都會改到「記錄作答」這條路，同時做會衝突；而且要先讓本機版和正式環境一致，項目 1 重構後的 E2E 結果才可信。項目 1 已排在下一輪第一個。 | 否 |
| 2 | 改了本機版的行為，算不算「改變外部行為」？ | 本機版是測試替身，本來就應該和正式環境（Firebase 版）一致；Firebase 版的行為完全沒變，由 `test:rules` 和 `test:e2e:firebase` 證明。本機版的改變正是要修的分歧。 | 否 |
| 3 | 怎麼確定新加的測試真的有用，而不是寫了一定會過的測試？ | 把新測試放到重構前的程式碼上跑，4 項失敗，正好對應 3 個已知分歧（見 8.3）。 | 否 |
| 4 | 正式資料庫裡的舊資料會不會受影響？ | 重構前先備份並跑相容性檢查：4 份測驗都缺少分類欄位，重構前後都讀成「未分類」，顯示不變（見 6.1）。 | 否 |
| 5 | contract 測試為什麼沒有在 Firebase Emulator 上跑？ | 這一輪先控制範圍；Firebase 這一側由既有的 rules 測試和 Firebase E2E 把關。已列入後續工作（見第 9 節）。 | 列入後續 |

**觀摩結論**：同意本輪只做項目 2；建議下一輪把 contract 測試接上 Firebase Emulator。

---

## 5. 老師確認決策結果

| 項目 | 內容 |
| --- | --- |
| 確認日期 | |
| 確認方式 | |
| 老師意見 | |
| 結論 | ☐ 同意依決策執行　☐ 需調整（說明：　　　　） |
| 後續調整 | |

---

## 6. 重構前準備：資料庫與程式碼備份

項目 2 會改變資料的讀取和寫入方式，所以動工前先做兩種備份。

### 6.1 正式 Firestore 資料庫備份

新增唯讀備份腳本 [scripts/backup-firestore.mjs](../scripts/backup-firestore.mjs)，以 `npm run backup:firestore` 執行：

- 用管理員帳號登入，讀出 `quizzes`、`submissions` 全部文件，存到 `backups/firestore-<時間>/`；**只讀取，不寫入任何資料**。
- Firestore 的 `Timestamp` 轉成可讀、可還原的 JSON（保留 `seconds`、`nanoseconds` 和 ISO 字串）。
- 同時依重構計畫產生 `report.md`，列出「重構一改就會受影響」的既有資料（分類不是字串、缺少 `resultIds`、多出欄位、孤兒作答紀錄等）。
- `backups/` 已加入 `.gitignore`，因為裡面有正式環境的作答紀錄，不進版控。

```jsonc
// package.json
"backup:firestore": "node --env-file-if-exists=.env scripts/backup-firestore.mjs"
```

**備份結果**（2026-11-30，正式專案 `ai-ase-3ea87`）：

![Firestore 備份資料夾、meta.json、相容性檢查 report.md 與 git tag](images/refactor/backup.png)

> 圖 6-1：備份資料夾內容。共 4 份測驗、2 筆作答紀錄；匯出者 UID 已遮蔽。

**相容性檢查的結論**：

| 發現 | 重構前怎麼讀 | 重構後怎麼讀 | 影響 |
| --- | --- | --- | --- |
| 4 份測驗都**缺少** `category` 欄位 | 兩個版本都讀成「未分類」 | `normalizeStoredQuiz` 一樣讀成「未分類」 | **無**，目錄顯示不變 |
| 沒有「分類不是字串」的測驗 | — | — | 不需要先決定資料遷移方式 |
| 2 筆作答紀錄都指向存在的測驗與結果 | — | — | 統計頁數字不變 |

因此本次重構**不需要修改任何正式資料**。

**限制**：這份 JSON 只保留資料內容，不能從前端原樣還原（規則要求 `createdAt == request.time`，作答紀錄也不能改寫）。如果需要完整還原，要用 Admin SDK 或 `gcloud firestore export`（需 Blaze 方案）。

### 6.2 程式碼還原點

```bash
$ git tag -n1 pre-refactor-2026-11-30
pre-refactor-2026-11-30 重構（項目 2，issue #12）前的還原點
$ git rev-parse --short pre-refactor-2026-11-30^{commit}
8eb2f57
```

如果重構出問題，`git checkout pre-refactor-2026-11-30` 就能回到重構前的狀態。

### 6.3 本機模式資料

本機模式的資料存在瀏覽器的 localStorage（`quiz-site:quizzes`、`quiz-site:submissions`），只是 Demo 用的資料。如果要保留，可在 DevTools Console 執行：

```js
copy(JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith("quiz-site:")))))
```

---

## 7. 重構內容：改了什麼

### 7.1 變更檔案總覽

| 檔案 | 變更 | 說明 |
| --- | --- | --- |
| `lib/data/normalize.ts` | **新增** | `normalizeStoredQuiz`、`normalizeDraftForWrite`、`canAcceptSubmission`，兩個實作共用 |
| `lib/data/messages.ts` | **新增** | 「未分類」、「權限不足」訊息只定義一次 |
| `lib/data/repository.contract.ts` | **新增** | 和實作無關的 contract 測試案例 |
| `lib/data/normalize.test.ts` | **新增** | 9 個單元測試 |
| `lib/data/firebase.ts` | 修改 | 改用共用函式；**只搬移邏輯，行為不變** |
| `lib/data/local.ts` | 修改 | 改用共用函式；**有意修正**與 Firebase 版的 3 個分歧 |
| `lib/data/local.test.ts` | 只新增 | 加上 contract 呼叫（+10 行），**既有案例 0 行修改** |
| `scripts/backup-firestore.mjs`、`package.json`、`.gitignore` | 新增／修改 | 重構前備份工具（見 6.1） |

```text
$ git diff --stat   # 既有檔案
 .gitignore             |  3 +++
 lib/data/firebase.ts   | 31 +++++++++----------------------
 lib/data/local.test.ts | 10 ++++++++++
 lib/data/local.ts      | 18 +++++++++++-------
 package.json           |  3 ++-
```

`QuizRepository`、`SubmissionRepository`、`AuthService` 介面**沒有修改**，`components/`、`app/`、`firestore.rules`、`tests/` **沒有任何變更**。

### 7.2 新增的共用模組

**`lib/data/normalize.ts`**：規則以 Firebase 版原本的行為為準，本身不依賴 Firebase SDK。

```ts
export function normalizeStoredQuiz(id: string, raw: StoredQuizData): Quiz {
  return {
    id,
    title: String(raw.title ?? ""),
    description: String(raw.description ?? ""),
    category:
      typeof raw.category === "string"
        ? raw.category
        : raw.category === undefined
          ? UNCATEGORIZED
          : "",
    published: raw.published === true,
    results: Array.isArray(raw.results) ? raw.results : [],
    questions: Array.isArray(raw.questions) ? raw.questions : [],
    createdAt: toMillisOrNull(raw.createdAt),
    updatedAt: toMillisOrNull(raw.updatedAt),
  }
}

export function normalizeDraftForWrite(draft: QuizDraft): QuizDraft {
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    category: draft.category.trim(),
    published: draft.published,
    results: draft.results,
    questions: draft.questions,
  }
}

/** 語意與 firestore.rules 的 submissions create 規則一致 */
export function canAcceptSubmission(quiz: Quiz | null | undefined, resultId: string): boolean {
  if (!quiz || quiz.published !== true) return false
  return quiz.results.some((result) => result.id === resultId)
}
```

**`lib/data/messages.ts`**：

```ts
export const UNCATEGORIZED = "未分類"
export const PERMISSION_DENIED = "權限不足：請確認你已用管理員帳號登入"
```

重構後，這兩個字串在 `lib/data/` 裡只出現一次：

```text
$ grep -rn "\"未分類\"\|權限不足：請確認" lib/data --include=*.ts | grep -v "\.test\.ts"
lib/data/messages.ts:4:export const UNCATEGORIZED = "未分類"
lib/data/messages.ts:7:export const PERMISSION_DENIED = "權限不足：請確認你已用管理員帳號登入"
```

### 7.3 Firebase 版：只搬移，不改語意

```diff
 function fromFirestore(id: string, data: DocumentData): Quiz {
-  return {
-    id,
-    title: String(data.title ?? ""),
-    description: String(data.description ?? ""),
-    category:
-      typeof data.category === "string"
-        ? data.category
-        : data.category === undefined
-          ? "未分類"
-          : "",
-    published: data.published === true,
-    results: Array.isArray(data.results) ? data.results : [],
-    questions: Array.isArray(data.questions) ? data.questions : [],
+  return normalizeStoredQuiz(id, {
+    ...data,
     createdAt: toMillis(data.createdAt),
     updatedAt: toMillis(data.updatedAt),
-  }
+  })
 }

 function toFirestore(draft: QuizDraft) {
+  const normalized = normalizeDraftForWrite(draft)
   return {
-    title: draft.title.trim(),
-    description: draft.description.trim(),
-    category: draft.category.trim(),
-    published: draft.published,
-    results: draft.results,
-    questions: draft.questions,
-    resultIds: draft.results.map((r) => r.id),
+    ...normalized,
+    resultIds: normalized.results.map((r) => r.id),
     updatedAt: serverTimestamp(),
   }
 }
```

寫入 Firestore 的欄位和原本完全相同，所以 `firestore.rules` 的 `hasOnly([...])` 檢查不受影響，由 `test:rules` 和 `test:e2e:firebase` 證明（見 8.2）。

### 7.4 本機版：修正 3 個分歧

```diff
 function loadQuizzes(): Quiz[] {
   ...
-  return read<Quiz[]>(KEYS.quizzes, []).map((quiz) => ({
-    ...quiz,
-    category: typeof quiz.category === "string" ? quiz.category : "未分類",
-  }))
+  return read<Record<string, unknown>[]>(KEYS.quizzes, []).map((raw) =>
+    normalizeStoredQuiz(String(raw.id ?? ""), raw),
+  )
 }

   async create(draft: QuizDraft) {
-      { ...draft, category: draft.category.trim(), id, createdAt: now, updatedAt: now },
+      { ...normalizeDraftForWrite(draft), id, createdAt: now, updatedAt: now },

   async update(id, draft) {
-          ? { ...q, ...draft, category: draft.category.trim(), updatedAt: Date.now() }
+          ? { ...q, ...normalizeDraftForWrite(draft), updatedAt: Date.now() }

   async submit(quizId, resultId) {
+    // 與 firestore.rules 一致：只能記錄已發布測驗中存在的結果類型
+    const quiz = loadQuizzes().find((q) => q.id === quizId)
+    if (!canAcceptSubmission(quiz, resultId)) throw new DataError(PERMISSION_DENIED)
     const list = read<StoredSubmission[]>(KEYS.submissions, [])
```

| 分歧 | 修正方式 |
| --- | --- |
| 標題、說明沒有去掉空白 | `create`／`update` 改用 `normalizeDraftForWrite` |
| 非字串分類讀成「未分類」 | `loadQuizzes` 改用 `normalizeStoredQuiz` |
| 不合法的作答照樣寫入 | `submit` 先檢查 `canAcceptSubmission`，不符合就丟出和 Firebase 版相同的「權限不足」錯誤，不寫入 |

**對使用者的影響**：作答頁呼叫 `submit` 的地方（`quiz-player.tsx`）原本就用 `.catch` 只記 `console.warn`，所以就算被拒，使用者仍然會看到結果，畫面不用改。

### 7.5 Contract 測試：讓兩個實作跑同一組案例

`lib/data/repository.contract.ts` 匯出 `runRepositoryContract(name, setup)`，案例只透過 `Repositories` 介面操作，不依賴任何實作：

| 案例 | 對應 AC |
| --- | --- |
| 建立與更新測驗時去掉標題、說明、分類前後的空白 | AC-1.1 |
| 讀出時的分類：缺少為「未分類」，非字串為空字串且不出現在目錄 | AC-1.1 |
| 已發布測驗中存在的結果可以記錄，並計入統計 | AC-4.7 |
| 未發布測驗的作答紀錄被拒，且不計入統計 | AC-1.1 |
| 不存在的測驗或結果類型的作答紀錄被拒，且不計入統計 | AC-5.3 |

本機版在 `local.test.ts` 最後加上一段呼叫：

```ts
runRepositoryContract("local（localStorage）", async () => ({
  repos,
  signInAdmin: () => repos.auth.signIn(LOCAL_DEMO_ADMIN.email, LOCAL_DEMO_ADMIN.password),
  async seedRawQuiz(id, raw) { /* 直接寫進 localStorage，模擬舊資料 */ },
}))
```

**AC 對齊的決定**：`npm run check:ac` 要求每個測試都要標上存在的 AC。新增 AC 需要同步修改 GitHub issue #1 ~ #6，所以本輪改成**掛到最接近的既有 AC**：

- **AC-1.1**（不顯示未發布的測驗）：分類正規化、去空白、拒絕未發布測驗的作答。
- **AC-5.3**（結果識別資料無效）：拒絕不存在的結果。
- **AC-4.7**（合法提交只記錄一次）：接受合法作答。

---

## 8. 重構前後的功能驗證證據

### 8.1 驗證方法

1. **重構前**：在 `main`（commit `8eb2f57`）跑一次全部 8 項自動化檢查，確認全綠。
2. **重構後**：在重構分支用**同樣的 8 個指令**再跑一次。
3. **既有測試不修改**：`tests/` 和既有的測試案例一行都不改；它們重構前後都通過，就代表外部行為沒變。
4. **新測試有效性**：把新寫的測試套用到重構前的程式碼，必須失敗，證明測試抓得到原本的問題。

| 指令 | 驗證什麼 |
| --- | --- |
| `npm run lint` | 程式碼風格 |
| `npm run typecheck` | TypeScript 型別 |
| `npm run check:ac` | 每個測試都對應到存在的 AC，每條 AC 都有測試 |
| `npm run test:unit` | Vitest 單元測試 |
| `npm run test:rules` | Firestore 安全規則（Firebase Emulator） |
| `npm run test:e2e` | Playwright E2E（本機版後端） |
| `npm run test:e2e:firebase` | Playwright E2E（Firebase Auth + Firestore Emulator） |
| `npm run build` | 正式環境建置 |

> 執行環境：Node.js、Playwright Chromium（E2E）、OpenJDK 21（Firebase Emulator，`test:rules` 與 `test:e2e:firebase` 需要）。CI 使用相同的設定（見 8.7）。

### 8.2 重構前後測試結果對照

| 指令 | 重構前（`main` @ `8eb2f57`） | 重構後（重構分支） | 變化 |
| --- | --- | --- | --- |
| `lint` | ✅ 通過 | ✅ 通過 | — |
| `typecheck` | ✅ 通過 | ✅ 通過 | — |
| `check:ac` | ✅ 60 個測試對應 32 條 AC | ✅ 69 個測試對應 32 條 AC | +9 個測試，AC 數不變 |
| `test:unit` | ✅ 8 檔、39 個測試 | ✅ 9 檔、53 個測試 | +14 個新測試（normalize 9 + contract 5） |
| `test:rules` | ✅ 5 個測試 | ✅ 5 個測試 | 不變，Firebase 安全規則行為相同 |
| `test:e2e` | ✅ 16 個測試 | ✅ 16 個測試 | 不變，本機版使用者流程正常 |
| `test:e2e:firebase` | ✅ 5 個測試 | ✅ 5 個測試 | 不變，Firebase 版使用者流程正常 |
| `build` | ✅ 通過 | ✅ 通過 | — |

> `check:ac` 只掃描 `*.test.ts`／`*.spec.ts`，所以放在 `repository.contract.ts` 的 5 個 contract 案例不會計入它的 +9，但這 5 個案例名稱一樣都有標註 AC。

![重構前：8 項檢查全部通過](images/refactor/tests-before.png)

> 圖 8-1：重構前，在 `main` @ `8eb2f57` 上的測試結果。

![重構後：8 項檢查全部通過](images/refactor/tests-after.png)

> 圖 8-2：重構後，在 `refactor/unify-repository-normalization` 上的測試結果。

**既有測試沒有被修改的證據**：

```text
$ git diff --stat -- tests lib/data/local.test.ts
 lib/data/local.test.ts | 10 ++++++++++
 1 file changed, 10 insertions(+)
```

`tests/`（E2E、Firebase E2E、rules 測試）沒有任何變更；`local.test.ts` 只有新增 10 行（contract 呼叫），0 行刪除或修改。

### 8.3 證明重構有用：同一組測試在舊程式碼上會失敗

只看「重構後全綠」，還不能證明重構修好了東西。所以我們把新寫的 contract 測試，放到**重構前**的 `lib/data/local.ts`（commit `8eb2f57`）上執行：

![contract 測試套用到重構前的程式碼：4 項失敗](images/refactor/contract-on-old-code.png)

> 圖 8-3：重構前，4 項失敗、6 項通過。

| 失敗的案例 | 錯誤訊息 | 對應的分歧 |
| --- | --- | --- |
| 建立與更新時去掉空白 | 存進去的標題是 `'  前後有空白  '` | 本機版不 trim |
| 讀出時的分類 | 目錄中出現 `'bad-category'` | 非字串分類被讀成「未分類」而顯示 |
| 未發布測驗的作答被拒 | `promise resolved … instead of rejecting` | 本機版照樣寫入 |
| 不存在的結果類型被拒 | `promise resolved … instead of rejecting` | 本機版照樣寫入 |

同一組測試在**重構後**全部通過：

![新增測試在重構後全部通過](images/refactor/contract-on-new-code.png)

> 圖 8-4：重構後，本次新增的 14 個測試（normalize 9 個 + contract 5 個）全部通過。

**結論**：失敗的 4 項正好對應評估時找到的 3 個分歧，重構後全部消失。這證明 (1) 新測試確實抓得到問題，(2) 重構確實修正了問題。

### 8.4 核心操作驗證（實際操作網站）

除了自動化測試，重構後也實際啟動網站（本機模式，`NEXT_PUBLIC_DATA_BACKEND=local`），用瀏覽器走一遍學生與管理員的核心流程：

| # | 操作 | 結果 |
| --- | --- | --- |
| 1 | 開啟首頁 | ✅ 目錄正常顯示範例測驗（標題、題數、預估時間、分類） |
| 2 | 作答「你是哪一種森林動物？」並按「看結果」 | ✅ 結果頁顯示「貓頭鷹・冷靜的思考者」，作答紀錄寫入 1 筆 |
| 3 | 管理員登入 | ✅ 進入「測驗管理」 |
| 4 | 新增測驗，標題、說明、分類**前後故意加空白** | ✅ 儲存成功；存入的資料為 `早餐性格測驗`、`從早餐看個性`、`生活風格`，空白已去掉（重構後的新行為，和正式環境一致） |
| 5 | 回首頁作答新測驗 | ✅ 結果「鹹食派」 |
| 6 | 管理員查看統計 | ✅ 共 1 人次，鹹食派 1 人・100% |

![首頁目錄](images/refactor/site-local-home.png)

> 圖 8-5：首頁目錄。

![結果頁](images/refactor/site-local-result.png)

> 圖 8-6：作答後的結果頁。

![管理後台：新增的測驗標題已去掉前後空白](images/refactor/site-local-admin.png)

> 圖 8-7：管理後台。新增時輸入「   早餐性格測驗   」，列表顯示「早餐性格測驗」。

![統計頁](images/refactor/site-local-stats.png)

> 圖 8-8：作答統計頁，合法作答正確計入。

### 8.5 issue #12 驗收條件逐項對照

| 驗收條件 | 結果 | 證據 |
| --- | --- | --- |
| 「未分類」、「權限不足」在 `lib/data/` 中只定義一次 | ✅ | 7.2 的 grep 結果 |
| `local.ts` 和 `firebase.ts` 都使用 `normalizeStoredQuiz`、`normalizeDraftForWrite` | ✅ | 7.3、7.4 的 diff |
| 本機版建立／更新時 trim 標題、說明、分類 | ✅ | contract 案例 1（圖 8-3 → 圖 8-4） |
| 本機版讀出非字串分類時，結果和 Firebase 版相同 | ✅ | contract 案例 2、normalize 單元測試 |
| 本機版記錄未發布測驗或不存在的 `resultId` 時被拒，不寫入 | ✅ | contract 案例 4、5（統計數為 0） |
| 新增 Vitest 並標註 AC 編號 | ✅ | 圖 8-4 |
| 既有測試不修改就通過 | ✅ | 8.2 的 `git diff --stat` |
| 8 個指令全部通過 | ✅ | 圖 8-2（本機）、圖 8-10（CI） |

### 8.6 資料庫影響

| 檢查 | 結果 |
| --- | --- |
| 重構有沒有改 `firestore.rules`？ | 沒有 |
| 寫入 Firestore 的欄位有沒有變？ | 沒有，`toFirestore` 輸出的欄位相同；`test:rules` 5/5 通過 |
| 正式資料讀出來會不會不一樣？ | 不會，4 份測驗都缺少分類，重構前後都是「未分類」（見 6.1） |
| 需不需要資料遷移？ | 不需要 |
| 出問題能不能還原？ | 程式碼：`pre-refactor-2026-11-30`；資料：`backups/firestore-2026-11-30T02-06-09-553Z/` |

### 8.7 CI／CD 驗證（GitHub Actions）

重構以 [PR #13](https://github.com/ziting041/AI-Augmented-Software-Engineering/pull/13) 送出。專案的 CI（`.github/workflows/ci.yml`）在每個 PR 上，於乾淨的 Ubuntu 環境重新安裝依賴（`npm ci`、Playwright Chromium、Java 21），再依序執行同樣的 8 項檢查，結果和本機一致：

| 檢查 | CI 結果 |
| --- | --- |
| `lint`、`typecheck`、`build` | ✅ |
| `check:ac` | ✅ 69 個測試對應 32 條 AC |
| `test:unit` | ✅ 9 檔、53 個測試 |
| `test:rules` | ✅ 5 個測試 |
| `test:e2e` | ✅ 16 個測試 |
| `test:e2e:firebase` | ✅ 5 個測試 |
| 總耗時 | 3 分 28 秒 |

![PR #13](images/refactor/github-pr-13.png)

> 圖 8-9：PR #13。說明重構內容與驗證結果，並連結 issue #12（合併後自動關閉）。

![GitHub Actions CI 執行結果](images/refactor/github-ci-run.png)

> 圖 8-10：PR #13 的 CI 執行結果，所有步驟都通過（標題中的 #12 是 CI 執行編號）。

---

## 9. 結論與後續

**本次成果**

- 本機版和 Firebase 版改用同一套正規化規則與作答驗證，3 個已知分歧全部消除。
- 新增 14 個測試，並證明它們在舊程式碼上會失敗、在新程式碼上會通過。
- 既有 8 項自動化檢查重構前後都全綠（本機與 CI 都通過），既有測試 0 行修改，Firebase 版行為不變，正式資料不需遷移。
- 實際操作網站：作答、看結果、管理員新增測驗、查看統計都正常。
- 重構前完成資料庫唯讀備份與相容性檢查，以及 git 還原點。

**後續工作**

1. PR 審查通過後合併，關閉 #12。
2. 把 `runRepositoryContract` 接上 Firebase Emulator，讓兩個實作真正跑同一組案例。
3. **正式環境的 Firestore 安全規則需要重新部署。** 驗證時發現，正式專案目前部署的規則和 repo 的 `firestore.rules` 不一致：匿名使用者讀取已發布的測驗會被拒（`permission-denied`），首頁目錄因此顯示「權限不足」。直接用 Firebase SDK 查詢也一樣被拒，所以和網站程式碼、和本次重構都無關；repo 內的規則由 `test:rules` 驗證是正確的。部署 `firebase deploy --only firestore:rules` 後即可恢復。
4. 依決策進行下一輪：項目 1 → 項目 4 → 項目 3 → 項目 5，每一項一個 PR，並沿用本次「重構前後同一組測試、新測試先在舊碼上失敗」的驗證方式。

---

## 附錄：重現驗證的指令

```bash
# 重構前
git checkout pre-refactor-2026-11-30
npm ci && npx playwright install chromium
export PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH   # Firebase Emulator 需要 Java 21
for s in lint typecheck check:ac test:unit test:rules test:e2e test:e2e:firebase build; do npm run $s; done

# 重構後
git checkout refactor/unify-repository-normalization
for s in lint typecheck check:ac test:unit test:rules test:e2e test:e2e:firebase build; do npm run $s; done

# 資料庫唯讀備份（需管理員帳號）
npm run backup:firestore
```
