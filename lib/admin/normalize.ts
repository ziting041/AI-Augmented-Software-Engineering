// 讀寫資料時的正規化規則，local 與 firebase 兩個實作共用。
// 以 Firebase 版原本的行為為準（見 docs/refactor-assessment.md 項目 2），本身不依賴 Firebase SDK：
// 時間戳由各實作先轉成毫秒再傳入。
import type { Quiz } from "@/lib/core/types"
import { UNCATEGORIZED } from "@/lib/core/messages"
import type { FeaturedDraft } from "./featured"

/** 儲存層讀出的原始資料；createdAt／updatedAt 應已轉成毫秒（無法轉換時為 null） */
export type StoredQuizData = Record<string, unknown>

/** featured 是 boolean 才帶入；缺少或其他型別時不帶入，視為未精選 */
function featuredField(value: unknown): { featured?: boolean } {
  return typeof value === "boolean" ? { featured: value } : {}
}

function toMillisOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

/**
 * 把讀出的原始資料整理成 Quiz。
 * 分類：缺少欄位時為「未分類」；存在但不是字串時為 ""（isPlayableQuiz 不通過，目錄不顯示）。
 */
export function normalizeStoredQuiz(
  id: string,
  raw: StoredQuizData,
): Quiz & { featured?: boolean } {
  return {
    id,
    title: String(raw.title ?? ""),
    description: String(raw.description ?? ""),
    category:
      typeof raw.category === "string"
        ? raw.category
        : raw.category === undefined
          ? UNCATEGORIZED
          : "",
    published: raw.published === true,
    ...featuredField(raw.featured),
    results: Array.isArray(raw.results) ? raw.results : [],
    questions: Array.isArray(raw.questions) ? raw.questions : [],
    createdAt: toMillisOrNull(raw.createdAt),
    updatedAt: toMillisOrNull(raw.updatedAt),
  }
}

/** 寫入前整理草稿：標題、說明、分類去掉前後空白，其餘欄位不變，也不帶入草稿以外的欄位 */
export function normalizeDraftForWrite(draft: FeaturedDraft): FeaturedDraft {
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    category: draft.category.trim(),
    published: draft.published,
    ...featuredField(draft.featured),
    results: draft.results,
    questions: draft.questions,
  }
}
