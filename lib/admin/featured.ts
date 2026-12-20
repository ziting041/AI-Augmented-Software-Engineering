// 精選測驗（US-7）的管理端規則。
// TODO(#29)：lib/core/types.ts 的 QuizDraft 加上 `featured?: boolean` 後，
// 刪掉 FeaturedDraft、改用 QuizDraft。
import type { QuizDraft } from "@/lib/core/types"

/** #29 合併前的暫時型別：QuizDraft 加上選填的精選欄位 */
export type FeaturedDraft = QuizDraft & { featured?: boolean }

export const FEATURED_UNPUBLISHED_HINT = "發布後才會出現在首頁精選"

/** 只有 featured 為 true 才算精選；缺少欄位或不是 boolean 都視為未精選 */
export function isFeatured(quiz: object): boolean {
  return (quiz as { featured?: unknown }).featured === true
}

/** 測驗未發布時，精選開關旁要顯示的提示；已發布時為 null */
export function featuredHint(draft: QuizDraft): string | null {
  return draft.published ? null : FEATURED_UNPUBLISHED_HINT
}
