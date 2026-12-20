// 作答紀錄的接受規則，本身不依賴 Firebase SDK。
import type { Quiz } from "@/lib/core/types"

/**
 * 是否可以記錄這筆作答，語意與 firestore.rules 的 submissions create 規則一致：
 * 測驗存在、已發布，且 resultId 是這份測驗的結果類型之一。
 */
export function canAcceptSubmission(quiz: Quiz | null | undefined, resultId: string): boolean {
  if (!quiz || quiz.published !== true) return false
  return quiz.results.some((result) => result.id === resultId)
}
