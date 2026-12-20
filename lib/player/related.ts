import type { Quiz } from "@/lib/core/types"
import { isPlayableQuiz } from "@/lib/core/validation"
import type { AsyncState } from "@/lib/data/hooks"

/** 挑出與目前測驗同分類、可作答的其他測驗，最近更新的排前面；尚無時間戳（剛建立）的視為最新 */
export function selectRelated(quizzes: readonly Quiz[], current: Quiz, limit = 3): Quiz[] {
  const category = current.category.trim()
  return quizzes
    .filter(
      (quiz) => quiz.id !== current.id && quiz.category.trim() === category && isPlayableQuiz(quiz),
    )
    .sort((a, b) => (b.updatedAt ?? Infinity) - (a.updatedAt ?? Infinity))
    .slice(0, limit)
}

export type RelatedView =
  | { kind: "loading" }
  | { kind: "list"; quizzes: Quiz[] }
  | { kind: "browse-all" }

/** 決定推薦區要顯示什麼；載入失敗不影響結果頁，和沒有推薦一樣改顯示所有測驗連結 */
export function getRelatedView(state: AsyncState<Quiz[]>, current: Quiz): RelatedView {
  if (state.status === "loading") return { kind: "loading" }
  const quizzes = state.status === "success" ? selectRelated(state.data, current) : []
  return quizzes.length > 0 ? { kind: "list", quizzes } : { kind: "browse-all" }
}
