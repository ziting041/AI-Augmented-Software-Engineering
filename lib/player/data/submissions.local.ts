// SubmissionRepository 的 localStorage 實作：資料只存在目前的瀏覽器。
import { DataError, type SubmissionRepository } from "@/lib/core/contracts"
import { PERMISSION_DENIED } from "@/lib/core/messages"
import type { Quiz } from "@/lib/core/types"
import { readJson, writeJson } from "@/lib/data/local-storage"
import { canAcceptSubmission } from "./submission-rules"

const SUBMISSIONS_KEY = "quiz-site:submissions"

interface StoredSubmission {
  quizId: string
  resultId: string
  createdAt: number
}

/** 由組裝點注入，讓 submissions 不直接依賴管理端的內部實作 */
interface SubmissionDeps {
  findQuiz(id: string): Quiz | undefined
  isAdmin(): boolean
}

export function createLocalSubmissions({ findQuiz, isAdmin }: SubmissionDeps): SubmissionRepository {
  return {
    async submit(quizId, resultId) {
      // 與 firestore.rules 一致：只能記錄已發布測驗中存在的結果類型
      const quiz = findQuiz(quizId)
      if (!canAcceptSubmission(quiz, resultId)) throw new DataError(PERMISSION_DENIED)
      const list = readJson<StoredSubmission[]>(SUBMISSIONS_KEY, [])
      writeJson(SUBMISSIONS_KEY, [...list, { quizId, resultId, createdAt: Date.now() }])
    },
    async countByResult(quizId, resultIds) {
      if (!isAdmin()) throw new DataError(PERMISSION_DENIED)
      const counts: Record<string, number> = Object.fromEntries(
        resultIds.map((id) => [id, 0]),
      )
      for (const s of readJson<StoredSubmission[]>(SUBMISSIONS_KEY, [])) {
        if (s.quizId === quizId && s.resultId in counts) counts[s.resultId] += 1
      }
      return counts
    },
  }
}
