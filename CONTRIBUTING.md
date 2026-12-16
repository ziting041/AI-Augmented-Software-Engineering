# 貢獻規範（CONTRIBUTING）

所有變更都要先有票，再開 branch，最後以 PR 合併。完整流程見 [docs/WORKFLOW.md](docs/WORKFLOW.md)。

## Branch

格式：`<類型>/<issue 編號>-<英文簡述>`

| 類型 | 用途 | 例子 |
| ---- | ---- | ---- |
| `feat` | 新功能 | `feat/21-featured-section` |
| `fix` | 修正錯誤 | `fix/30-stats-empty-state` |
| `refactor` | 不改行為的重構、搬移 | `refactor/16-move-admin-domain` |
| `test` | 新增或修改測試 | `test/25-sprint2-e2e` |
| `docs` | 文件 | `docs/1-team-workflow` |
| `ci` | CI/CD 設定 | `ci/5-split-jobs` |
| `chore` | 其他雜務 | `chore/40-update-deps` |

- 一律從最新的 `main` 開 branch。
- 一個 branch 只處理一張票。

## Commit

採用 [Conventional Commits](https://www.conventionalcommits.org/zh-hant/)：

```
<類型>(<範圍>): <繁體中文簡述>
```

| 範圍 | 對應目錄 |
| ---- | -------- |
| `player` | 領域 A：`lib/player/`、`components/player/`、`app/page.tsx`、`app/quiz/` |
| `admin` | 領域 B：`lib/admin/`、`components/admin/`、`app/admin/` |
| `core` | `lib/core/` |
| `data` | `lib/data/` |
| `rules` | `firestore.rules` |
| `shared` | `components/ui/`、`components/shared/`、`app/globals.css`、`app/layout.tsx` |

範圍可以省略（例如 `docs:`、`ci:`、`test:`）。例子：

```
feat(admin): 編輯器新增精選測驗開關
refactor(player): 將計分邏輯搬到 lib/player
test: 新增精選測驗跨領域 E2E
```

- 每個 commit 只做一件事。
- 不提交 `.env*`、服務金鑰、`backups/`。
- 不執行 `git push --force`、`git reset --hard` 等破壞性指令。

## Issue 標題

格式：`<標籤> <簡述>`。標籤寫在最前面，說明這張票**實作哪一層**，讓人在列表上一眼看出要動到哪裡。同時動到多層就並列，例如 `[FE][BE] 管理端：複製測驗為新草稿`。

**程式的層：**

| 標籤 | 層 | 主要範圍 |
| ---- | -- | -------- |
| `[FE]` | 前端：畫面、元件、互動、樣式 | `app/`、`components/` |
| `[BE]` | 後端：商業邏輯與資料存取（計分、篩選、驗證、repository、呼叫 Firebase SDK） | `lib/player/`、`lib/admin/`、`lib/data/` |
| `[DB]` | 資料庫：資料結構、介面合約、Firestore 安全規則 | `lib/core/`、`firestore.rules` |

本專案沒有自己的伺服器，`[BE]` 指 `lib/` 中處理資料的程式，它在瀏覽器執行，透過 Firebase SDK 存取 Firestore；真正擋住不合法存取的是 `[DB]` 的安全規則。

**不是程式功能的工作：**

| 標籤 | 用在 | 主要範圍 |
| ---- | ---- | -------- |
| `[CI/CD]` | CI、lint、分支保護、部署 | `.github/workflows/`、`eslint.config.mjs` |
| `[Docs]` | 文件、模板、agent 規範與 skill | `docs/`、`.github/ISSUE_TEMPLATE/`、`.agents/` |
| `[Test]` | 只新增或修改測試（E2E、規則測試） | `tests/` |

- **User Story 不單獨開票**，寫在功能票的描述最上方（`> As a …，I want …，so that …`）。一個故事需要動到多個領域或資料結構時，拆成多張功能票，每張都寫同一個 User Story，只列自己負責的 AC。
- **Bug** 用問題所在的層當標籤，簡述以「修正：」開頭，例如 `[FE] 修正：375px 時結果頁按鈕重疊`。
- Issue 標題的標籤和 PR 標題是兩件事：PR 標題仍然用上面「Commit」一節的格式。

## Pull Request

- **標題**：和 commit 同樣的格式。CI 會檢查格式。
- **內文**：依照 PR 模板填寫，必須包含關聯的 issue：
  - `Closes #N`：這個 PR 完成整張票
  - `Part of #N`：這個 PR 只完成一部分（例如一張票拆成多個 PR，最後一個才寫 `Closes #N`）
- **範圍**：只修改票上「影響範圍」列出的檔案。需要改其他人負責的檔案時，先在票上留言 @負責人。
- **大小**：盡量在 400 行以內（不含搬移和自動產生的檔案）。太大時拆成多個 PR。
- **合併**：CI 全部通過、兩個核准（程式審查＋PM 驗收）後，由作者以 Squash and merge 合併，並刪除 branch。

## 開 PR 前的檢查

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

本機無法執行的項目，在 PR 的「測試」段落註明，由 CI 把關。

## 新增套件

未經 @Cindyisdead 核准不得新增 npm 套件。需要時在票上說明理由和替代方案。
