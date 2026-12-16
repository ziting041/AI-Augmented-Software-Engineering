---
name: accept-pr
description: 以 PM 的身分依照 issue 的驗收條件驗收一個 PR。使用者說「驗收 PR #M」、「驗收 #M」時使用。
---

# 驗收 PR

## 1. 確認可以驗收

```bash
gh pr view <M> --json title,body,reviewDecision,reviews,files
gh pr checks <M>
```

- 程式審查還沒核准時，告訴使用者先等審查，不進行驗收。
- CI 沒有全部通過時，告訴使用者是哪一項失敗，不進行驗收。

從 PR 內文找到關聯的 issue，用 `gh issue view <N>` 讀 AC 與不在範圍內（任務票讀「完成條件」）。

## 2. 逐條驗收

1. **AC**：對每一條 AC 找到 PR 中對應的 `[AC-x.y]` 測試，確認測試的步驟和預期結果符合 AC 的 Given／When／Then。
2. **畫面**：有畫面變更時，在本機啟動讓使用者實際操作：

   ```bash
   gh pr checkout <M>
   npm install
   NEXT_PUBLIC_DATA_BACKEND=local npm run dev
   ```

   依 AC 列出具體的操作步驟給使用者，請使用者回報每一步的結果。需要看版面時，請使用者用開發者工具切到 375px 再操作一次。完成後 `git switch -`。
3. **範圍**：確認沒有 issue 沒寫的功能。有的話記為 ❌，請作者移除或另外開票。
4. **任務票**：逐項確認「完成條件」。

## 3. 草擬驗收結論

依 `docs/ACCEPTANCE.md` §5 的格式草擬，給使用者確認。結果要依使用者實際操作的回報填寫，不可以自行假設畫面正常。

## 4. 送出

```bash
gh pr review <M> --approve --body-file <結論暫存檔>          # 全部通過
gh pr review <M> --request-changes --body-file <結論暫存檔>  # 有任何 ❌
```

