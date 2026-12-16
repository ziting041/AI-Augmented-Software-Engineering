---
name: implement-issue
description: 處理一張指派給自己的 GitHub issue：開 branch、寫測試、實作、開 PR；也用於處理 PR 的審查意見與合併 PR。使用者說「處理 issue #N」、「做 #N」、「處理 PR #M 的審查意見」、「合併 PR #M」時使用。
---

# 處理一張票

依使用者的要求，從對應的階段開始：

| 使用者說 | 從哪裡開始 |
| -------- | ---------- |
| 處理 issue #N | 階段 1 |
| 處理 PR #M 的審查意見 | 階段 5 |
| 合併 PR #M | 階段 6 |

## 階段 1：確認可以開始

1. 讀票：`gh issue view <N> --comments`。
2. 確認目前使用者（`gh api user --jq .login`）是票上的負責人。不是的話，停下來問使用者。
3. 依 `docs/ACCEPTANCE.md` §2 檢查 Definition of Ready。用 `gh api repos/{owner}/{repo}/issues/<N>/dependencies/blocked_by --jq '.[] | "#\(.number) \(.state)"'` 確認 block 這張票的票都已關閉。**有任何一項不符合就停下來**，告訴使用者缺什麼，並草擬一則 @開票者 的留言給使用者確認。
4. 讀 `AGENTS.md`、`ARCHITECTURE.md`、`CONTRIBUTING.md`。
5. 向使用者摘要：要做什麼、會改哪些檔案、預計分成幾個 commit。

## 階段 2：開 branch

```bash
git switch main
git pull --ff-only
git switch -c <類型>/<N>-<英文簡述>
```

類型依 `CONTRIBUTING.md`。

## 階段 3：實作

1. **功能票**：把 issue 上的 AC 表格同步到 `docs/user-stories.md`。`## US-<編號> <名稱>` 段落不存在就新增；存在（同一個故事的其他票已經加過）就把這張票的 AC 加進去。在文件開頭故事表的 Issue 欄加上 `#N`。只加入這張票負責的 AC。
2. **先寫測試**：每條 AC 至少一個測試，名稱以 `[AC-x.y]` 開頭。單元測試放在程式旁邊（`*.test.ts`）；E2E 只有 5 號的票才寫。
3. **實作**，只改「影響範圍」內的檔案，並遵守 `ARCHITECTURE.md` §6 的依賴規則。
   - 需要改範圍外的檔案、需要新的合約欄位、需要新套件：**停下來**，告訴使用者，並草擬 @負責人 的 issue 留言。
   - 搬移檔案用 `git mv`，保留歷史。搬移和修改分成不同 commit。
4. 畫面有變更時，以 `NEXT_PUBLIC_DATA_BACKEND=local npm run dev` 啟動，依 issue 上的 AC 實際操作一次，並看 375px 與 1280px 版面。
5. 每完成一個獨立的部分就 commit，格式依 `CONTRIBUTING.md`。

## 階段 4：檢查並開 PR

1. 執行：

   ```bash
   npm run lint && npm run typecheck && npm run check:ac && npm run test:unit && npm run test:e2e && npm run build
   ```

   有 Java 21 時再執行 `npm run test:rules` 和 `npm run test:e2e:firebase`。失敗就修正，不可以修改或跳過既有測試來讓它通過；確定是既有測試本身有問題時，停下來問使用者。
2. `git diff main --stat` 確認沒有改到範圍外的檔案。
3. 依 `.github/PULL_REQUEST_TEMPLATE.md` 撰寫 PR 內文：
   - 完成整張票寫 `Closes #N`；一張票拆成多個 PR 時，前面的 PR 寫 `Part of #N`，最後一個寫 `Closes #N`。
   - 「AC 對應」逐條列出測試名稱；「審查」段落依 `docs/TEAM.md` §4 @審查者，動到 `lib/core/`、`firestore.rules`、`.github/` 時加上 @Cindyisdead。
4. 把 PR 標題與內文給使用者確認後：

   ```bash
   git push -u origin HEAD
   gh pr create --title "<標題>" --body-file <內文暫存檔>
   ```

5. 回報 PR 網址，提醒使用者 CI 結果可以用 `gh pr checks <M>` 查看。

## 階段 5：處理審查意見

1. 讀意見：

   ```bash
   gh pr view <M> --comments
   gh api repos/{owner}/{repo}/pulls/<M>/comments --jq '.[] | {id, path, line, body, user: .user.login}'
   gh pr checks <M>
   ```

2. 整理成清單給使用者：每則意見、是 `[必要]` 還是 `[建議]`、打算怎麼處理（修改／不修改並說明理由）。CI 失敗也列入。
3. 使用者同意後修改、commit、執行階段 4 的檢查，然後 `git push`。
4. 草擬每則意見的回覆（說明改了什麼，或為什麼不改），給使用者確認後送出：

   ```bash
   gh api repos/{owner}/{repo}/pulls/<M>/comments/<留言 id>/replies -f body="<回覆>"
   ```

5. 在 PR 留言 @審查者 請對方重新審查。

## 階段 6：合併

1. 確認 `gh pr view <M> --json reviewDecision,mergeStateStatus` 顯示已核准，且 `gh pr checks <M>` 全部通過。合併需要程式審查和 PM 驗收兩個核准。
2. 給使用者確認後：

   ```bash
   gh pr merge <M> --squash --delete-branch
   git switch main && git pull --ff-only
   ```

3. 如果這張票 block 了其他票（`gh api repos/{owner}/{repo}/issues/<N>/dependencies/blocking`，例如 `[DB]` 票合併後，同一個故事的 `[FE][BE]` 票才能開始），在那些票上留言 @負責人：「#N 已合併，可以開始」。
