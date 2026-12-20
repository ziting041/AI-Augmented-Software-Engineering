import type { Quiz } from "@/lib/core/types"
import { isPlayableQuiz } from "@/lib/core/validation"

/** 挑出可作答的精選測驗，最近更新的排前面；尚無時間戳（剛建立）的視為最新 */
export function selectFeatured(quizzes: readonly Quiz[], limit = 3): Quiz[] {
  return quizzes
    .filter((quiz) => quiz.featured === true && isPlayableQuiz(quiz))
    .sort((a, b) => (b.updatedAt ?? Infinity) - (a.updatedAt ?? Infinity))
    .slice(0, limit)
}
