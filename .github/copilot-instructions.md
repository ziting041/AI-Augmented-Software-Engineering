# Copilot Instructions

本專案的完整規範在根目錄的 `AGENTS.md`，開始工作前先讀它。以下是最重要的摘要：

- 技術規範以 `ARCHITECTURE.md` 為準；流程見 `docs/WORKFLOW.md`；格式見 `CONTRIBUTING.md`。
- 使用者要求開票、處理 issue、審查或驗收 PR 時，依照 `.agents/skills/<skill>/SKILL.md` 的步驟執行。
- 只改 issue「影響範圍」內的檔案；`lib/player/` 與 `lib/admin/` 互不 import；元件不直接使用 Firebase 或 `*/data/` 實作。
- `lib/core/`、`firestore.rules` 只能在 2 號負責的 `[DB]` 票中修改。
- 先寫測試再實作，測試名稱標註 `[AC-x.y]`。
- UI 文字使用繁體中文（台灣用語）；色彩只用 `app/globals.css` 的 token。
- 不新增 npm 套件；不提交 `.env*` 或金鑰。
- Conventional Commits：`<類型>(<範圍>): <繁體中文簡述>`。
