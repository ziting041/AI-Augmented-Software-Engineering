# AGENTS.md

給所有 AI agent（Claude Code、Copilot、Codex、Gemini、Cursor 等）的專案規範。開始任何工作前先讀完本文件。

## 專案

心理測驗網站：管理員出題，使用者作答並得到結果類型。Next.js（App Router）＋ TypeScript ＋ Tailwind CSS ＋ shadcn/ui ＋ Firebase（Auth、Firestore）。

## 必讀文件

| 文件 | 內容 | 什麼時候讀 |
| ---- | ---- | ---------- |
| `ARCHITECTURE.md` | 領域劃分、目錄結構、介面合約、依賴規則 | 每次寫程式前 |
| `CONTRIBUTING.md` | Branch、commit、PR 格式 | 每次 commit、開 PR 前 |
| `docs/WORKFLOW.md` | 開票到關票的流程、誰負責什麼 | 不確定下一步時 |
| `docs/ACCEPTANCE.md` | AC 寫法、完成的定義、審查清單 | 開票、審查、驗收時 |
| `docs/TEAM.md` | 角色、負責人、負責的檔案 | 要 @人或判斷檔案歸屬時 |
| `docs/user-stories.md` | 所有需求的 AC | 寫測試時 |

規則衝突時，以 `ARCHITECTURE.md` 為準。

## Skill

使用者要求以下工作時，讀對應的 skill 並**依照步驟執行**：

| 工作 | Skill |
| ---- | ----- |
| 開票 | `.agents/skills/write-issue/SKILL.md` |
| 處理一張票、處理 PR 審查意見、合併 PR | `.agents/skills/implement-issue/SKILL.md` |
| 審查 PR | `.agents/skills/review-pr/SKILL.md` |
| 驗收 PR | `.agents/skills/accept-pr/SKILL.md` |

`.agents/skills/` 中以 `firebase-`、`firestore-` 開頭的是 Firebase 官方參考資料，修改 Firestore 規則或 Firebase 設定時參考。

## 一定要遵守

1. **只改票上「影響範圍」列出的檔案。** 需要改範圍外的檔案時，停下來告訴使用者，並建議在 issue 上留言 @負責人（見 `docs/TEAM.md`）。
2. **不可跨領域 import。** `lib/player/` 和 `lib/admin/` 互不 import；元件不直接 import `*/data/` 實作或 Firebase SDK。見 `ARCHITECTURE.md` §6。
3. **不可私自修改合約。** `lib/core/`、`firestore.rules` 只能在 2 號負責的 `[DB]` 票中修改。
4. **先寫測試再實作。** 測試名稱標註 `[AC-x.y]`；新的 AC 先同步到 `docs/user-stories.md`。
5. **UI 文字使用繁體中文（台灣用語）**；色彩只用 `app/globals.css` 的 token；處理載入、錯誤、空狀態。
6. **不新增 npm 套件**，除非票上寫明已核准。
7. **不提交** `.env*`、金鑰、`backups/`；不執行 `git push --force`、`git reset --hard`。
8. **送出審查意見、驗收結論、issue 留言之前，先給使用者看內容並取得同意。** 使用者的帳號送出的內容由使用者負責。

## 常用指令

```bash
npm run dev                                   # 開發伺服器（Firebase）
NEXT_PUBLIC_DATA_BACKEND=local npm run dev    # 本機模式（不需 Firebase，管理員 admin@example.com／admin1234）
npm run lint && npm run typecheck && npm run check:ac && npm run test:unit && npm run test:e2e && npm run build
npm run test:rules && npm run test:e2e:firebase   # 需要 Java 21
```

GitHub 操作一律使用 `gh` CLI。

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
