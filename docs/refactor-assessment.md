# 架構重構評估（Refactor Assessment）

- 評估日期：2026-11-30
- 範圍：`lib/`、`components/`、`app/`、`firestore.rules`、`.github/copilot-instructions.md`、`ARCHITECTURE.md`、`docs/user-stories.md`

這份文件列出 5 個最需要重構的架構問題，依嚴重程度排序。每一項都會說明：

1. **問題在哪裡**：檔案和函式
2. **問題是什麼**：屬於哪一類問題，以及為什麼難維護
3. **不改會怎樣**：之後加功能或 Demo 時，會出什麼具體狀況
4. **怎麼改**：重構方向。原則是外部的輸入和輸出都不變
5. **這次做不做**：決策和理由

## 總覽

| 項目 | 一句話說明 | 問題類型 | 決策 |
| --- | --- | --- | --- |
| 1 | 「看結果」按鈕背後的流程全部寫在畫面元件裡 | 職責混雜、違反開發規範 | [暫不處理] |
| 2 | 本機版和 Firebase 版的資料存取各寫一套，而且行為已經不一樣 | 跨檔案重複 | **[本次執行]** |
| 3 | 測驗的上限數字（題數、字數等）在三個地方各寫一次 | 硬編碼、高耦合 | [暫不處理] |
| 4 | 作答時間公式和人格配色在多個元件裡重複 | 跨檔案重複、硬編碼 | [暫不處理] |
| 5 | 管理後台每個頁面各自處理「送出、等待、顯示錯誤」 | 跨檔案重複、違反開發規範 | [暫不處理] |

**這次只做項目 2。** 它是其他重構的測試基礎：本機版和 Firebase 版的行為一致之後，其他項目的 E2E 通過才可信。其他項目暫不處理的原因寫在各項目的最後一段，下一輪的建議順序是 項目 1 → 項目 4 → 項目 3 → 項目 5。


---

## 項目 1：「看結果」的流程全部寫在畫面元件裡　[暫不處理]

**一句話**：使用者按下「看結果」時，驗證、計分、防重複送出、寫入資料這些事，全部在一個 React 函式裡完成。

**問題在哪裡**
- `components/features/quiz-player.tsx` → `QuizSession` 元件的 `finish()`、`restart()`
- `lib/quiz/scoring.ts` → `determineResult()`、`getAnswerValidationErrors()`

**問題是什麼**（職責混雜、違反開發規範）
- `finish()` 一個函式做了五件事：
  1. 驗證答案
  2. 用 `errors.includes("尚有題目未作答")` 比對中文字串，決定要顯示哪段提示
  3. 用 `useRef` 自己做防重複送出，但 `lib/data/single-flight.ts` 已經有現成的工具
  4. 計算結果
  5. 直接呼叫 `getRepositories().submissions.submit()` 寫入資料
- `.github/copilot-instructions.md` 規定「UI 保持呈現用途，商業邏輯放 `lib/`」，這裡違反了這條規範。
- 最危險的是第 2 點：畫面靠另一個檔案裡的一句中文判斷錯誤類型。只要有人改了那句話，判斷就會失效，而且不會報錯。

**不改會怎樣**
- 之後要做「選答題」或修改驗證文案時，修改的人通常只會改 `scoring.ts`，不知道 `quiz-player.tsx` 也在比對同一句話。結果沒答完的使用者看到的是「答案無效」，不是「尚有題目未完成」。AC-4.6 會在 Demo 時出錯，但單元測試全部通過，事前不會發現。
- 之後要加「寫入失敗時重試」或「結果頁顯示總人數」時，只能繼續往元件裡加程式碼。這段流程沒辦法寫 Vitest，只能靠 E2E 測試。

**怎麼改**
1. 在 `lib/quiz/` 新增純函式 `evaluateSubmission(quiz, answers)`，回傳「成功與結果」，或「失敗與原因」（`incomplete` 未答完、`invalid` 答案無效）。
2. `getAnswerValidationErrors` 改成回傳錯誤代碼。要顯示哪段中文提示，由畫面自己對照代碼決定，不再比對字串。
3. 防重複送出改用現有的 `createSingleFlight()`。
4. 寫入作答紀錄的部分抽成 `lib/data` 裡的 `recordSubmission()`。原本的行為保留：寫入失敗不影響使用者看到結果，只記一筆 `console.warn`。
5. 改完後，元件只負責「現在顯示哪一頁」。`determineResult` 的對外用法不變。

**為什麼暫不處理**
- **要等項目 2 完成。** 兩項都會改到「記錄作答」這條路：項目 2 會讓本機版的 `submit` 開始拒絕不合法的作答，項目 1 則把呼叫 `submit` 的地方抽成 `recordSubmission()`。同時進行的話，兩個 PR 會互相衝突，E2E 壞掉時也分不出是哪一項造成的。
- **目前不會觸發。** 這個問題要等有人修改 `scoring.ts` 的驗證文案或新增題型才會出現，這段期間沒有這類規劃。
- **排定在下一輪。** 項目 2 已開成 #12；#12 合併後，項目 1 另開 issue，作為下一輪第一個處理的項目。

**暫時的做法**：PR 檢查清單加上一條「修改 `lib/quiz/scoring.ts` 的驗證錯誤文案時，必須同步檢查 `components/features/quiz-player.tsx` 的字串比對」。

---

## 項目 2：本機版和 Firebase 版的資料存取行為不一致　**[本次執行]**

**一句話**：同一份 `QuizRepository` 介面有兩種實作，兩邊的程式碼各寫各的，已經出現「本機正常、正式環境不一樣」的差異。

**問題在哪裡**
- `lib/data/local.ts` → `loadQuizzes()`、`quizzes.create/update`、`submissions.submit`、`requireAdmin()`
- `lib/data/firebase.ts` → `fromFirestore()`、`toFirestore()`、`wrap()`
- `firestore.rules` 中 `submissions` 的 create 規則

**問題是什麼**（跨檔案重複）
- 分類預設值「未分類」、權限錯誤訊息、資料整理邏輯，兩邊各寫一份。目前已知的差異：

  | 情況 | Firebase 版 | 本機版 |
  | --- | --- | --- |
  | 標題、說明前後有空白 | 會去掉空白 | **不會去掉** |
  | 分類欄位不是字串 | 變成 `""` | 變成「未分類」 |
  | 寫入不存在的結果類型 | 被安全規則擋下 | **照樣寫入** |

- `npm run test:e2e` 預設使用本機版，所以 E2E 全部通過，也不代表正式環境的行為相同。

**不改會怎樣**
- 之後幫測驗新增任何欄位（例如封面圖）時，要同時改 `fromFirestore`、`toFirestore`、`local.ts` 和 rules 的欄位清單。只要漏改 rules，正式環境的「儲存測驗」就會全部失敗。本機 E2E 還是通過，所以要等到 Demo 切換成 Firebase 時才會發現。
- 本機版能記錄不合法的結果，管理員統計頁的人數會和正式環境對不起來。

**怎麼改**
1. 新增 `lib/data/normalize.ts`，放 `normalizeStoredQuiz(raw)`（整理讀出來的資料）和 `normalizeDraftForWrite(draft)`（整理要寫入的資料），兩個實作都改用它。
2. 錯誤訊息集中到 `lib/data/messages.ts`。
3. 新增純函式 `canAcceptSubmission(quiz, resultId)`，讓本機版也檢查「只能記錄已發布測驗裡存在的結果」，和安全規則一致。
4. 寫一組 contract 測試，讓兩種實作跑同一組案例。Firebase 版接 Emulator 跑。
5. `QuizRepository` 介面不變，元件不用改。

**為什麼這次做**：這是其他重構的測試基礎。如果本機和正式環境的行為不同，其他項目的 E2E 通過也不可信，所以這次只做這一項。改動只在 `lib/data/`，不碰畫面。

---

## 項目 3：測驗的上限數字在三個地方各寫一次　[暫不處理]

**一句話**：「標題最多 100 字、最多 50 題」這類規則，在 TypeScript、Firestore 安全規則和編輯器裡各寫一次，而且安全規則檢查得比前端還少。

**問題在哪裡**
- `lib/quiz/validation.ts` → `LIMITS`
- `firestore.rules` → `isValidQuiz()`（直接寫死 100、1000、40、2～20、1～50）
- `components/features/admin/quiz-editor.tsx` → 各欄位的 `maxLength` 和按鈕停用條件

**問題是什麼**（硬編碼、高耦合）
- 同一組數字分散在兩種語言、三個檔案裡，彼此沒有連結，改一邊不會提醒你改另一邊。
- 安全規則沒有檢查選項數、分數範圍 0～10，也沒有檢查 `resultIds` 和結果清單是否一致。後端的防線比規格寬鬆。

**不改會怎樣**
- 之後為了 Demo 做一份 60 題的測驗，把 `LIMITS.maxQuestions` 改成 80 時，編輯器可以儲存，Firestore 卻拒絕。管理員只會看到「無法儲存測驗」，找不到原因。
- 用腳本或 Console 寫入的測驗可能有 50 個選項或 999 分。這類測驗會被 `isPlayableQuiz` 擋在目錄外，使用者不會看到，但管理員也不知道測驗為什麼「消失」。

**怎麼改**
1. 以 `LIMITS` 作為唯一來源。在 `scripts/` 新增一支檢查腳本（和 `check-ac-coverage.mjs` 類似，不需要新套件），比對 rules 裡的數字，並加進 CI。
2. 在 `tests/firestore.rules.ts` 補上邊界測試。
3. rules 補上 `resultIds` 一致性檢查。

**為什麼暫不處理**：只有管理員能寫入 rules 保護的資料，一般使用者沒辦法利用這個漏洞，實際風險是管理員自己誤用。修改 rules 必須部署到正式 Firebase，還需要 Java 21 和 Emulator 環境驗證，時間成本和風險都比較高。
**暫時的做法**：PR 檢查清單加上一條「修改 `LIMITS` 時，必須同步修改 `firestore.rules`」。下一輪優先處理。

---

## 項目 4：作答時間公式和人格配色在多個元件裡重複　[暫不處理]

**一句話**：「每題 20 秒」的公式寫了兩次，人格顏色的 CSS 變數名稱是各元件自己拼出來的。

**問題在哪裡**
- `components/features/quiz-list.tsx` → `estimateMinutes()`（每題 20 秒）
- `components/features/quiz/quiz-cover.tsx` 第 20 行（同一個公式又寫一次）
- `components/features/quiz/result-spread.tsx` → 自己拼出 `--persona-N`
- `lib/quiz/emblem.ts` → `PERSONA_COLOR_COUNT = 6`，要和 `app/globals.css` 的 `--persona-1` 到 `--persona-6` 手動保持一致

**問題是什麼**（跨檔案重複、硬編碼）
- AC-3.1 規定要顯示「預估作答時間」，這是商業規則，卻分別寫在兩個畫面元件裡，還用了沒有名稱的數字 20。
- 顏色數量在 TypeScript 和 CSS 裡各記一次，沒有東西檢查兩邊是否一致。

**不改會怎樣**
- 之後想把每題改成 30 秒時，很容易只改到一處。Demo 時目錄寫「約 2 分鐘」，點進去的封面卻寫「3 min」，評審一眼就看得出來。
- 之後新增第 7 種人格顏色時，要同時改 CSS、`PERSONA_COLOR_COUNT` 和拼字串的地方。漏改一處，就會出現沒有顏色的花瓣，或下載的結果卡顏色不對。

**怎麼改**
1. 在 `lib/quiz/` 新增 `estimateMinutes(quiz)`，數字改成具名常數 `SECONDS_PER_QUESTION`，並補上 Vitest 測試（標註 AC-3.1）。兩個元件都改用這個函式。
2. 在 `emblem.ts` 新增 `personaColorVar(index)`，讓 result-spread、result-actions、result-card 共用，不再各自拼字串。
3. 加一個測試，檢查 `globals.css` 裡 `--persona-*` 的數量等於 `PERSONA_COLOR_COUNT`。
4. 畫面顯示的結果完全不變。

**為什麼暫不處理**
- **目前不會觸發。** 只有修改「每題秒數」或人格顏色數量時才會出問題，這段期間沒有這類規劃。現在兩處公式相同，畫面也一致。
- **嚴重度最低。** 出錯時只是顯示不一致，不影響作答結果和資料正確性。
- **控制範圍。** 這一輪只開一個 PR，審查和驗證的時間集中在項目 2，比同時開多個小 PR 更容易確認行為沒變。

改動很小、風險很低，排在下一輪項目 1 之後。

**暫時的做法**：要修改每題秒數時，`quiz-list.tsx` 和 `quiz-cover.tsx` 兩處要一起改。

---

## 項目 5：管理後台每個頁面各自處理送出流程　[暫不處理]

**一句話**：「送出 → 顯示處理中 → 出錯時顯示訊息」這套流程，在三個管理頁面裡各寫一次。

**問題在哪裡**
- `components/features/admin/admin-dashboard.tsx` → `run()`、`importSamples()`、`remove()`
- `components/features/admin/quiz-editor.tsx` → `QuizForm.handleSubmit()`
- `components/features/admin/admin-login-form.tsx` → `handleSubmit()`
- `components/features/admin/admin-guard.tsx` → 兩處重複的登出程式碼

**問題是什麼**（跨檔案重複、違反開發規範）
- 三個元件各自寫了「設為處理中 → try → `toUserMessage` → 解除處理中」，防重複送出的方法也各不相同，都沒有用現成的 `single-flight`。
- 「只匯入還沒有的範例測驗、倒序建立」是商業規則，卻寫在畫面元件裡。

**不改會怎樣**
- 之後要做「權限被撤銷時自動回到登入頁」（AC-6.3 的體驗改善）或新增「複製測驗」時，同一段錯誤處理要複製第四次。只要漏改一個頁面，那一頁在權限失效時就只會顯示一般的錯誤訊息。
- 「處理中」的狀態要等畫面更新後才會生效。如果快速連點「匯入範例測驗」，第二次點擊可能在按鈕停用前送出，造成範例測驗重複建立。

**怎麼改**
1. 在 `lib/data/hooks.ts` 新增 `useRepositoryMutation(action, fallback)`，回傳 `{ run, busy, error }`，內部使用 `createSingleFlight`。三個元件都改用它。
2. 匯入流程抽到 `lib/quiz/seeds.ts` 的 `importMissingSeeds(repo)`。
3. 登出包成 `useSignOut()`。
4. 文案和頁面跳轉的行為都不變。

**為什麼暫不處理**：只影響管理員，不在學生的 Demo 主線上。目前功能正常，權限保護（AC-6.x）也由 rules 和 repository 負責。考量時間，先完成作答主線相關的項目（這次做項目 2，下一輪做項目 1、4），下次新增管理功能時再一起處理，避免為了重構而重構。

---

## 執行順序與驗證

### 第 0 步：重構前先備份
項目 2 會改變既有資料的讀取和寫入方式，所以先備份。

- **程式碼還原點**：git tag `pre-refactor-2026-11-30`（指向 `8eb2f57`）。
- **正式 Firestore**：執行 `npm run backup:firestore`。這個指令只讀取資料，需要用管理員帳號登入，輸出到 `backups/firestore-<時間>/`（已加入 `.gitignore`）。
  - 先看 `report.md`，裡面會列出受影響的既有資料。如果有分類不是字串、缺少 `resultIds`、多出欄位這類情況，要先決定 `normalizeStoredQuiz` 怎麼處理，再開始項目 2。
  - 注意：這份 JSON 只保留資料內容，沒辦法透過前端原樣還原，因為規則要求 `createdAt == request.time`，作答紀錄也不能改寫。如果需要完整還原，要用 Admin SDK 或 `gcloud firestore export`（需 Blaze 方案）。
- **本機模式資料**：存在瀏覽器的 localStorage（`quiz-site:quizzes`、`quiz-site:submissions`），只是 Demo 用的資料。如果要保留，在 DevTools Console 執行：
  `copy(JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith("quiz-site:")))))`

### 第 1 步：執行順序
這次只做項目 2（issue #12），開一個 `refactor:` PR。

下一輪的建議順序是 項目 1 → 項目 4 → 項目 3 → 項目 5，一樣每一項開一個 PR。

### 第 2 步：每改完一項都要通過

```bash
npm run lint
npm run typecheck
npm run check:ac
npm run test:unit
npm run test:rules
npm run test:e2e
npm run test:e2e:firebase
npm run build
```

現有的 `[AC-x.y]` 測試不需要修改就要能通過，這是確認「外部行為沒變」的依據。

### 第 3 步：新函式都要有測試
這次新增的 `normalizeStoredQuiz`、`normalizeDraftForWrite`、`canAcceptSubmission` 都要補 Vitest 測試，並標上對應的 AC 編號。之後各項新增的函式（例如 `evaluateSubmission`、`estimateMinutes`、`personaColorVar`）也一樣要補測試。
