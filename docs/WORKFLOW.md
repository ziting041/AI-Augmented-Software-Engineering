# 協作流程（WORKFLOW）

本文件說明一張票從開立到關閉的完整流程。每個步驟都有對應的 skill，可以交給任何 AI agent 執行。角色與負責人見 [TEAM.md](TEAM.md)。

## 1. 流程總覽

```mermaid
flowchart LR
  A[開票<br/>PM／2 號／5 號] --> B[實作<br/>負責人]
  B --> C[開 PR]
  C --> D[程式審查<br/>5 號／2 號]
  D -- 要求修改 --> B
  D -- 核准 --> E[驗收<br/>PM]
  E -- 不符合 AC --> B
  E -- 核准 --> F[合併<br/>作者]
  F --> G[關票]
  D -. 同樣的錯一再出現 .-> H[開票給 2 號<br/>修改規範]
```

| 步驟 | 誰 | Skill | 在 GitHub 上留下的紀錄 |
| ---- | -- | ----- | ---------------------- |
| 1. 開票 | PM（功能票）、2 號（CI/CD 與規範任務）、5 號（測試任務、規範回報） | `write-issue` | Issue（含 AC、負責人、Milestone） |
| 2. 實作 | 票上指派的負責人 | `implement-issue` | Branch、Commits |
| 3. 開 PR | 負責人 | `implement-issue` | PR（連結 issue、@審查者） |
| 4. 程式審查 | 5 號；動到合約或規則時加上 2 號 | `review-pr` | PR Review、行內留言 |
| 5. 修改 | 負責人 | `implement-issue`（修改階段） | 新的 commit、回覆留言 |
| 6. 驗收 | PM | `accept-pr` | PR Review（逐條 AC 結果） |
| 7. 合併 | 負責人 | `implement-issue`（合併階段） | Squash merge |
| 8. 關票 | 自動（PR 寫 `Closes #N`） | — | Issue 關閉 |

## 2. 怎麼交給 agent

每個人用自己習慣的 agent（Claude Code、Copilot、Codex、Gemini、Cursor 等）都可以。agent 會先讀 `AGENTS.md`，再依照 skill 的步驟執行。直接對 agent 說：

| 要做的事 | 對 agent 說 |
| -------- | ----------- |
| 開票 | 「依照 `.agents/skills/write-issue/SKILL.md` 開一張票：<需求描述>」 |
| 做一張票 | 「依照 `.agents/skills/implement-issue/SKILL.md` 處理 issue #N」 |
| 處理審查意見 | 「依照 `.agents/skills/implement-issue/SKILL.md` 處理 PR #M 的審查意見」 |
| 審查 PR | 「依照 `.agents/skills/review-pr/SKILL.md` 審查 PR #M」 |
| 驗收 PR | 「依照 `.agents/skills/accept-pr/SKILL.md` 驗收 PR #M」 |

**前置需求：** 已安裝並登入 [GitHub CLI](https://cli.github.com/)（`gh auth status` 顯示已登入），已執行 `npm install`。

**人要做的事：** agent 準備好審查意見、驗收結論、issue 內容後，會先給你看。確認內容是你同意的，再讓它送出。你的帳號送出的內容由你負責。

## 3. 溝通方式

- 不使用 label，交接一律在 issue 或 PR 上留言 **@對方**。
- 需要對方動作時，在留言第一行寫明要對方做什麼，例如「@pinyunlin 請審查」、「@ziting041 請驗收」。
- 票的先後順序用 GitHub 的相依關係（Blocked by）表示，顯示在 issue 右側的 Relationships，不寫在內文中。
- 卡住時（block 這張票的票還沒完成、需要改合約、需求不清楚）在 issue 上留言 @相關的人，不要自己猜。

| 情況 | 留言給誰 |
| ---- | -------- |
| PR 準備好審查 | @pinyunlin（動到 `lib/core/`、`firestore.rules`、`.github/` 時加上 @Cindyisdead） |
| 程式審查通過 | @ziting041 驗收 |
| 需要改介面合約或資料結構 | @Cindyisdead |
| 需求不清楚、想加範圍外的功能 | @ziting041 |
| 審查發現規範沒寫到、AI 一直犯同樣的錯 | 開票給 @Cindyisdead |

## 4. 票的種類

| 種類 | 模板 | 開票者 | 關閉方式 |
| ---- | ---- | ------ | -------- |
| 功能（Feature） | `feature` | PM | PR 寫 `Closes #N`，合併後自動關閉 |
| 任務（Task） | `task` | PM、2 號、5 號 | PR 寫 `Closes #N` |
| 問題回報（Bug） | `bug` | 任何人 | 修正的 PR 寫 `Closes #N` |

標題前面加上層的標籤（`[FE]`、`[BE]`、`[DB]`、`[CI/CD]`、`[Docs]`、`[Test]`），規則見 `CONTRIBUTING.md` 的「Issue 標題」。

User Story 不單獨開票，寫在功能票的描述中。一個故事要改資料結構，或 A、B 兩個領域都要改時，PM 拆成多張功能票：

1. `[DB]` 票給 2 號，先改合約與安全規則（維持向下相容）。
2. A、B 各一張 `[FE][BE]` 票，設定為被 `[DB]` 票 block。

每張票都寫同一個 User Story，只列自己負責的 AC，並在「這張票負責的部分」列出同一個故事的其他票。

## 5. Sprint

以 GitHub Milestone 管理，每張票都要掛上 Milestone。

| Milestone | 目標 |
| --------- | ---- |
| Sprint 0：流程建立 | 規範、模板、CI、分工文件 |
| Sprint 1：架構拆分 | 依 ARCHITECTURE §4 把程式搬到 core／data／player／admin／shared，並以 ESLint 強制邊界 |
| Sprint 2：功能迭代 | 新功能走完整流程：PM 開功能票 → 2 號改合約（`[DB]`）→ A／B 實作（`[FE][BE]`）→ 5 號 E2E（`[Test]`）→ PM 驗收 → CD 部署 |

## 6. 合併規則

- `main` 受保護：不能直接 push，PR 需要 **CI 全部通過**和**兩個核准**（程式審查＋PM 驗收）。
- 由 PR 作者合併，一律使用 **Squash and merge**，合併後刪除 branch。
- 有新的 commit 時，先前的核准會失效，需要重新審查。

Branch、commit、PR 的格式見 [CONTRIBUTING.md](../CONTRIBUTING.md)；完成的定義與驗收方式見 [ACCEPTANCE.md](ACCEPTANCE.md)。
