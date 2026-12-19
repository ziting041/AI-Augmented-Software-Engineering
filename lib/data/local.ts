// 組合各領域的 localStorage 實作：僅供 E2E 測試與離線展示（NEXT_PUBLIC_DATA_BACKEND=local）。
// submissions 實作待作答端搬移時移到 lib/player/data/。
import { isSignedIn, localAuth } from "@/lib/admin/data/auth.local"
import { findLocalQuiz, localQuizzes } from "@/lib/admin/data/quizzes.local"
import { canAcceptSubmission } from "@/lib/admin/normalize"
import { DataError, type Repositories, type SubmissionRepository } from "@/lib/core/contracts"
import { PERMISSION_DENIED } from "@/lib/core/messages"
import type { Quiz } from "@/lib/core/types"
import { readJson, writeJson } from "./local-storage"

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

function createLocalSubmissions({ findQuiz, isAdmin }: SubmissionDeps): SubmissionRepository {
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

export function createLocalRepositories(): Repositories {
  return {
    backend: "local",
    quizzes: localQuizzes,
    submissions: createLocalSubmissions({ findQuiz: findLocalQuiz, isAdmin: isSignedIn }),
    auth: localAuth,
  }
}
