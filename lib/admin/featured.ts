// 精選測驗（US-7）的管理端規則。
import type { QuizDraft } from "@/lib/core/types"

export const FEATURED_UNPUBLISHED_HINT = "發布後才會出現在首頁精選"

/** 只有 featured 為 true 才算精選；缺少欄位或不是 boolean 都視為未精選 */
export function isFeatured(quiz: object): boolean {
  return (quiz as { featured?: unknown }).featured === true
}

/** 測驗未發布且開啟精選時，精選開關旁要顯示的提示；其他情況為 null */
export function featuredHint(draft: QuizDraft): string | null {
  return draft.published || !isFeatured(draft) ? null : FEATURED_UNPUBLISHED_HINT
}
