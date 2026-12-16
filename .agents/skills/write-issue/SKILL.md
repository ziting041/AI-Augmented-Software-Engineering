---
name: write-issue
description: 依照專案模板開一張 GitHub issue（功能、任務或問題回報）。使用者說「開票」、「開 issue」、「回報問題」、「拆票」時使用。
---

# 開票

## 0. 準備

- 確認 `gh auth status` 已登入，並取得目前使用者帳號：`gh api user --jq .login`。
- 讀 `docs/TEAM.md`（角色與負責人）、`docs/ACCEPTANCE.md`（AC 寫法）、`ARCHITECTURE.md` §1（產品範圍）。

## 1. 選擇模板

| 情況 | 模板 | 誰開 |
| ---- | ---- | ---- |
| 使用者看得到的新功能（User Story 寫在描述中） | `.github/ISSUE_TEMPLATE/feature.md` | PM |
| 規範、重構、測試、CI/CD | `.github/ISSUE_TEMPLATE/task.md` | PM、2 號、5 號 |
| 功能和預期不符 | `.github/ISSUE_TEMPLATE/bug.md` | 任何人 |

## 2. 撰寫內容

讀模板，**保留所有段落標題**，把 `<…>` 換成實際內容：

- **標題標籤**：依 `CONTRIBUTING.md` 的「Issue 標題」，在標題最前面加上這張票實作的層，例如 `[FE][BE] …`、`[DB] …`、`[CI/CD] …`、`[FE] 修正：…`。標籤要和「實作內容」的段落一致。

- **功能**
  - 故事編號：讀 `docs/user-stories.md`，取最大的 US 編號＋1，並用 `gh issue list --state all --search "US-<編號> in:body"` 確認沒有被其他開放中的票用掉。
  - 一個故事要改資料結構，或 A、B 兩個領域都要改時，拆成多張功能票（依 `docs/WORKFLOW.md` §4）：每張都寫同一個 User Story，只列自己負責的 AC，在「這張票負責的部分」列出其他票。先開 `[DB]` 票，其他票開好後再回頭補上票號。
  - 寫 AC 時逐項檢查 `docs/ACCEPTANCE.md` 的「常見的邊緣情況清單」，至少一條 🟡、一條 🔴。
  - 確認需求沒有落在 `ARCHITECTURE.md` §1 的「不在範圍內」。有的話，停下來告訴使用者。
  - User Story 用 `> As a <角色>，I want <想做的事>，so that <得到的價值>。` 格式。
  - 需要檢查的行為（重複點擊、載入中、失敗訊息、窄螢幕等）都寫成 AC，不另外列檢查清單。
- **任務**：「影響範圍」逐一列出檔案或目錄；「完成條件」每一項都要能被檢查。
- **Bug**：重現步驟要具體到別人照著做就能重現。
- 「負責人」依 `docs/TEAM.md` 填寫。

## 3. 給使用者確認

把標題、內文、負責人、Milestone 完整顯示給使用者。**取得同意後才建立。**

## 4. 建立

```bash
gh issue create \
  --title "<標題>" \
  --body-file <內文暫存檔> \
  --assignee <負責人帳號> \
  --milestone "<Sprint 名稱>"
```

有先後順序時，設定相依（Blocked by），不要寫在內文：

```bash
# 新票 #N 被 #D block
ID=$(gh api repos/{owner}/{repo}/issues/<D> --jq .id)
gh api -X POST repos/{owner}/{repo}/issues/<N>/dependencies/blocked_by -F issue_id=$ID
```

Milestone 名稱用 `gh api repos/{owner}/{repo}/milestones --jq '.[].title'` 查詢。建立後回報 issue 網址，並刪除暫存檔。
