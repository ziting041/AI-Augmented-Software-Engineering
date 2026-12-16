---
name: review-pr
description: 以程式審查者（5 號或 2 號）的身分審查一個 PR，檢查範圍、架構邊界、合約、資安、測試與體驗，並留下行內審查意見。使用者說「審查 PR #M」、「review #M」時使用。
---

# 審查 PR

## 1. 了解 PR

```bash
gh pr view <M> --json title,body,author,files,baseRefName,headRefName
gh pr diff <M>
gh pr checks <M>
```

從 PR 內文找到關聯的 issue（`Closes #N`、`Part of #N`），用 `gh issue view <N>` 讀 AC、影響範圍與不在範圍內。

讀 `docs/ACCEPTANCE.md` §4（審查清單）和 `ARCHITECTURE.md` §5、§6。

## 2. 在本機驗證

```bash
gh pr checkout <M>
npm install
npm run lint && npm run typecheck && npm run check:ac && npm run test:unit
```

CI 已經全部通過時，E2E 和 Emulator 測試可以不重跑。審查完回到原本的 branch：`git switch -`。

## 3. 逐項審查

依 `docs/ACCEPTANCE.md` §4 的七個項目逐一檢查，特別注意：

- **範圍**：`gh pr view <M> --json files --jq '.files[].path'` 和 issue「影響範圍」比對，列出範圍外的檔案。
- **邊界**：在變更的檔案中搜尋 `@/lib/player`、`@/lib/admin`、`/data/`、`firebase` 的 import，對照 `ARCHITECTURE.md` §6。
- **合約**：有改 `lib/core/` 或 `firestore.rules` 時，確認這是 2 號負責的 `[DB]` 票；新欄位要是選填、讀取時有預設值。
- **測試**：打開每個 `[AC-x.y]` 測試，確認它真的驗證 AC 的 Then；只確認「元件存在」不算。
- **體驗**：有畫面變更時，`NEXT_PUBLIC_DATA_BACKEND=local npm run dev` 實際操作，看 375px 與 1280px，並確認 AC 中的 🟡🔴 情況。

## 4. 草擬審查意見

每個問題一則行內留言，格式：

```
[必要] <問題>。<為什麼有問題>。建議：<怎麼改>。
```

不確定的問題用提問的方式寫，不要當成必要修改。沒有問題的部分不用留言。

整理成下表給使用者，**由使用者決定要保留、修改或刪除哪些意見**：

| 檔案:行號 | 等級 | 意見 |
| --------- | ---- | ---- |

## 5. 送出

使用者確認後，用一次 review 送出全部意見：

```bash
gh api repos/{owner}/{repo}/pulls/<M>/reviews --input <review.json>
```

`review.json` 格式：

```json
{
  "event": "REQUEST_CHANGES",
  "body": "<總結：整體評價、必要修改的數量>",
  "comments": [
    { "path": "lib/player/scoring.ts", "line": 42, "side": "RIGHT", "body": "[必要] ..." }
  ]
}
```

- 有任何 `[必要]`：`event` 為 `REQUEST_CHANGES`。
- 只有 `[建議]` 或沒有意見：`event` 為 `APPROVE`，總結最後加一行「@ziting041 請驗收」。

## 6. 回報規範問題

如果同一類問題在不同 PR 中出現兩次以上（例如 AI 一直寫死色碼、一直跨領域 import），代表規範沒寫清楚。依 `.agents/skills/write-issue/SKILL.md` 開一張任務票給 @Cindyisdead，寫明出現在哪些 PR、建議在哪份規範補充什麼。
