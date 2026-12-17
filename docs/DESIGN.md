# 設計系統

本文件整理 `app/globals.css`、`app/layout.tsx` 與 `components/ui/` 的實際寫法，作答端（A）與管理端（B）的畫面都依此實作。程式與本文件不一致時以程式為準，並修正本文件。

風格主題是「心理測驗室 · The Somnambulist（夢遊者月刊）」：紙張（paper）＋夜墨（ink）為基底，珊瑚（coral）是夢的溫度，霧紫（haze）是潛意識，檸檬（citron）只用在少量會動的小細節。

## 1. 色彩

所有顏色只在 `app/globals.css` 的 `:root` 定義，元件一律透過 Tailwind class 使用 token，不寫死色碼。

### 1.1 品牌色

| Token | Tailwind class | 用途 |
| ----- | -------------- | ---- |
| `--paper` | `bg-paper`、`text-paper` | 頁面底色；深色底上的文字 |
| `--paper-deep` | `bg-paper-deep` | 較深的紙色區塊 |
| `--ink` | `bg-ink`、`text-ink`、`border-ink` | 主要文字、深色區塊、選中狀態 |
| `--ink-soft` | `text-ink-soft` | 次要文字、說明、載入中文字 |
| `--night` | `bg-night` | 夜晚風格的深色區塊 |
| `--coral` | `bg-coral`、`text-coral` | 強調、hover、焦點外框（`--ring`） |
| `--haze` | `bg-haze` | 柔和的強調底色（如選項 hover 的 `bg-haze/25`） |
| `--citron` | `bg-citron` | 少量點綴；文字選取底色 |
| `--sea` | `bg-sea` | 輔助色 |

`--rose`、`--moss` 只透過人格配色使用，沒有對應的 Tailwind class。

需要透明度時用 Tailwind 的 `/` 寫法，例如 `border-ink/15`、`bg-paper/85`。

### 1.2 人格配色

結果類型依順序循環使用 6 個顏色。用 `emblem.ts` 的 `personaColorIndex()` 取得編號（S1-4 後位於 `lib/player/`），再以 `var(--persona-N)` 使用：

| Token | 對應顏色 |
| ----- | -------- |
| `--persona-1` | `--coral` |
| `--persona-2` | `--haze` |
| `--persona-3` | `--sea` |
| `--persona-4` | `--citron` |
| `--persona-5` | `--rose` |
| `--persona-6` | `--moss` |

圖表 token `--chart-1`～`--chart-5` 對應 `--persona-1`～`--persona-5`。

### 1.3 語意 token（shadcn/ui）

`components/ui/` 與管理端沿用 shadcn/ui 的語意 token，寫新元件時優先用語意 token，讓它跟著主題變化：

| Token | Tailwind class | 對應／用途 |
| ----- | -------------- | ---------- |
| `--background`、`--foreground` | `bg-background`、`text-foreground` | `--paper`、`--ink`；`body` 預設 |
| `--card`、`--card-foreground` | `bg-card`、`text-card-foreground` | 卡片 |
| `--popover`、`--popover-foreground` | `bg-popover`、`text-popover-foreground` | 浮層 |
| `--primary`、`--primary-foreground` | `bg-primary`、`text-primary-foreground` | `--ink`、`--paper`；主要按鈕 |
| `--secondary`、`--secondary-foreground` | `bg-secondary`、`text-secondary-foreground` | `--paper-deep`、`--ink`；次要按鈕 |
| `--muted`、`--muted-foreground` | `bg-muted`、`text-muted-foreground` | 不重要的區塊與文字 |
| `--accent`、`--accent-foreground` | `bg-accent`、`text-accent-foreground` | hover 等強調底色 |
| `--destructive` | `text-destructive`、`bg-destructive` | 錯誤訊息、刪除 |
| `--border` | `border-border` | 預設框線（全域已套用） |
| `--input` | `border-input` | 輸入框框線 |
| `--ring` | `ring-ring`、`outline-ring` | 焦點外框（`--coral`） |
| `--sidebar` 系列 | `bg-sidebar` 等 | 側邊欄（目前未使用） |

圓角以 `--radius`（`0.5rem`）為基準，使用 `rounded-sm`～`rounded-4xl`。

## 2. 字體

字體在 `app/layout.tsx` 以 `next/font` 載入，在 `globals.css` 的 `@theme` 組成字族：

| Tailwind class | 字族 | 用途 |
| -------------- | ---- | ---- |
| `font-sans` | Geist → PingFang TC／Noto Sans TC／Microsoft JhengHei | 內文（`html` 預設） |
| `font-display`（＝`font-heading`） | Fraunces → Noto Serif TC | 拉丁展示字、標題、刊頭；可搭配 `italic` |
| `font-serif` | Noto Serif TC → Songti TC | 中文標題（如站名、空狀態標題） |
| `font-mono` | Geist Mono | 數字、程式碼 |

輔助 class（定義在 `globals.css` 的 `@layer utilities`）：

| Class | 用途 |
| ----- | ---- |
| `font-wonk` | Fraunces 的柔和＋俏皮字形，用在斜體展示字 |
| `font-soft` | Fraunces 的柔和字形，不俏皮 |
| `text-outline` | 空心字；描邊色用 `--outline-color` 調整 |
| `text-balance-cjk` | 中文標題平衡換行、不在詞中斷行 |
| `rule-dotted` | 點狀分隔線（顏色跟隨 `currentColor`） |

## 3. 元件（`components/ui/`）

底層使用 Base UI（`@base-ui/react`），鍵盤操作與無障礙行為由它提供。不要在 `components/ui/` 放業務邏輯。

| 元件 | 匯出 | 使用時機 |
| ---- | ---- | -------- |
| `button.tsx` | `Button`、`buttonVariants` | 所有按鈕。`variant`：`default`（主要）、`outline`（次要、重試）、`secondary`、`ghost`（工具列、圖示按鈕）、`destructive`（刪除）、`link`。`size`：`default`、`xs`、`sm`、`lg`、`icon`。連結要長得像按鈕時，對 `<Link>` 套用 `buttonVariants()` |
| `badge.tsx` | `Badge`、`badgeVariants` | 狀態標記（如「已發布」「草稿」）。`variant`：`default`、`secondary`、`outline` |
| `card.tsx` | `Card`、`CardHeader`、`CardTitle`、`CardDescription`、`CardAction`、`CardContent`、`CardFooter` | 管理端的區塊容器（登入表單、測驗清單、統計） |
| `input.tsx` | `Input` | 單行文字輸入 |
| `textarea.tsx` | `Textarea` | 多行文字輸入 |
| `label.tsx` | `Label` | 表單欄位標籤，搭配 `htmlFor` |
| `checkbox.tsx` | `Checkbox` | 表單中的勾選框（如「發布」開關） |
| `radio-group.tsx` | `RadioGroup`、`RadioGroupItem` | 表單中的單選；作答時作為 `ChoiceRadio` 的容器 |
| `choice.tsx` | `ChoiceRadio`、`ChoiceCheckbox` | 作答選項：整列可點的雜誌條目樣式，單選題用 `ChoiceRadio`、多選題用 `ChoiceCheckbox` |

## 4. 互動狀態

載入中、錯誤、空狀態一律使用 `components/shared/status-message.tsx`，不要自己寫：

| 元件 | 何時使用 | 寫法 |
| ---- | -------- | ---- |
| `LoadingState` | 資料讀取中 | `<LoadingState />`，可用 `label` 改文字（預設「載入中…」） |
| `ErrorState` | 讀取或操作失敗 | `<ErrorState message={toUserMessage(error)} onRetry={reload} />`；可重試時一定要給 `onRetry`，會顯示「重試」按鈕 |
| `EmptyState` | 沒有資料 | `<EmptyState title="還沒有任何測驗">{/* 說明或下一步按鈕 */}</EmptyState>` |

錯誤訊息要給使用者看得懂的中文，從 `lib/core/contracts.ts` 的 `toUserMessage()` 取得，不要直接顯示錯誤物件。

其他狀態：

- **焦點**：全域已設定 `:focus-visible` 為 2px 珊瑚色外框，不要移除 outline。
- **hover**：用顏色變化表示（如 `hover:bg-ink hover:text-paper`、`hover:text-coral`），並加上 `transition-colors`。
- **停用**：`Button` 已處理 `disabled` 樣式，送出中要停用按鈕避免重複送出。

## 5. RWD

以手機為優先（mobile-first）：先寫 375px 的版面，再用 Tailwind 斷點往上加。

| 寬度 | 斷點 | 原則 |
| ---- | ---- | ---- |
| 375px | 無前綴 | 單欄；左右 `px-4`；按鈕與選項使用元件預設尺寸，不要再縮小；文字不可溢出 |
| 768px | `md:` | 主要的版面切換點：改為 `md:grid-cols-12` 多欄、加大上下間距（如 `md:py-24`） |
| 1280px | 已超過 `max-w-6xl` | 內容寬度固定在 `max-w-6xl`，置中（`mx-auto`），兩側留白 |

- 頁面區塊的標準容器：`mx-auto w-full max-w-6xl px-4 sm:px-6`。
- `sm:`（640px）用於小幅調整，例如加大左右間距、顯示次要文字。
- 表單、訊息等窄內容用 `max-w-md`、`max-w-xl` 等限制寬度。
- 每次畫面變更都要看 375px 與 1280px（見 `docs/ACCEPTANCE.md` §4）。

## 6. 動畫

動畫 token 定義在 `globals.css` 的 `@theme`，共用緩動曲線 `--ease-dream`：

| Class | 用途 |
| ----- | ---- |
| `animate-page-in`、`animate-page-in-back` | 作答時切換題目（往前／往後） |
| `animate-rise` | 元素淡入上升 |
| `stagger` | 套在父元素上，子元素依序 `rise` |
| `animate-float`、`animate-orbit`、`animate-twinkle`、`animate-marquee` | 首頁、測驗封面與人格徽章的裝飾性循環動畫 |
| `animate-stamp` | 作答選項選中時，標記的蓋章效果 |
| `animate-spin` | 載入圖示 |

**`prefers-reduced-motion`**：`globals.css` 已全域處理，使用者開啟「減少動態效果」時，所有動畫與轉場縮短為 1ms、只播一次。因此：

- 動畫只能是裝飾，不可用動畫傳達必要資訊。
- 新增動畫時請在 `@theme` 加 token，不要寫行內 `style={{ animation }}` 或用 JavaScript 計時，否則不受全域設定控制。

## 7. 禁止事項

- **寫死色碼**：不可在元件寫 `#hex`、`rgb()`、`oklch()` 或 Tailwind 內建色（如 `text-red-500`）。需要新顏色時，先在 `globals.css` 新增 token。
- **自訂 font-family**：不可寫 `style={{ fontFamily }}` 或 `font-['…']`，只用第 2 節的字族 class。
- **不經 `cn()` 合併 className**：元件接受 `className` 時，用 `cn()`（`@/lib/utils`）合併，不要用字串相加或樣板字串，否則 Tailwind class 衝突時結果不可預期。
- **自己寫載入、錯誤、空狀態**：一律用第 4 節的 `status-message` 元件。
- **在 `components/ui/`、`components/shared/` 放業務邏輯或 import 領域程式**：依 `ARCHITECTURE.md` §6，`components/ui/` 只能 import `lib/utils.ts` 與 `lib/core/`；`components/shared/` 另外可以 import `components/ui/`，但 `components/ui/` 不可反過來 import `components/shared/`。
