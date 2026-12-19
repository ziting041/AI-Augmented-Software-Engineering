// QuizRepository 的 localStorage 實作：資料只存在目前的瀏覽器。
import { createId } from "@/lib/admin/editor"
import { normalizeDraftForWrite, normalizeStoredQuiz } from "@/lib/admin/normalize"
import { sortByUpdatedDesc } from "@/lib/admin/serialize"
import { DataError, type QuizRepository } from "@/lib/core/contracts"
import { createSampleQuiz } from "@/lib/core/sample"
import type { Quiz, QuizDraft } from "@/lib/core/types"
import { isPlayableQuiz } from "@/lib/core/validation"
import { readJson, writeJson } from "@/lib/data/local-storage"
import { isSignedIn, requireAdmin } from "./auth.local"

const QUIZZES_KEY = "quiz-site:quizzes"

/** 第一次使用時放入範例測驗 */
function loadQuizzes(): Quiz[] {
  if (localStorage.getItem(QUIZZES_KEY) === null) {
    const now = Date.now()
    writeJson(QUIZZES_KEY, [
      { ...createSampleQuiz(), id: "sample", createdAt: now, updatedAt: now },
    ])
  }
  return readJson<Record<string, unknown>[]>(QUIZZES_KEY, []).map((raw) =>
    normalizeStoredQuiz(String(raw.id ?? ""), raw),
  )
}

/** 依 ID 取得測驗（含未發布），不檢查權限；供組裝點注入給 submissions 使用 */
export function findLocalQuiz(id: string): Quiz | undefined {
  return loadQuizzes().find((q) => q.id === id)
}

export const localQuizzes: QuizRepository = {
  async listPublished() {
    return sortByUpdatedDesc(loadQuizzes().filter(isPlayableQuiz))
  },
  async listAll() {
    requireAdmin()
    return sortByUpdatedDesc(loadQuizzes())
  },
  async get(id) {
    const quiz = findLocalQuiz(id)
    if (!quiz) return null
    return quiz.published || isSignedIn() ? quiz : null
  },
  async create(draft: QuizDraft) {
    requireAdmin()
    const now = Date.now()
    const id = createId()
    writeJson(QUIZZES_KEY, [
      ...loadQuizzes(),
      { ...normalizeDraftForWrite(draft), id, createdAt: now, updatedAt: now },
    ])
    return id
  },
  async update(id, draft) {
    requireAdmin()
    const all = loadQuizzes()
    if (!all.some((q) => q.id === id)) throw new DataError("找不到這份測驗")
    writeJson(
      QUIZZES_KEY,
      all.map((q) =>
        q.id === id
          ? { ...q, ...normalizeDraftForWrite(draft), updatedAt: Date.now() }
          : q,
      ),
    )
  },
  async remove(id) {
    requireAdmin()
    writeJson(QUIZZES_KEY, loadQuizzes().filter((q) => q.id !== id))
  },
}
