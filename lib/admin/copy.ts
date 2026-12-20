// 複製測驗為新草稿（US-8）。只使用既有的 QuizRepository.get 與 create，不需要修改合約。
import { DataError, type QuizRepository } from "@/lib/core/contracts"
import type { QuizDraft } from "@/lib/core/types"
import { LIMITS } from "@/lib/core/validation"
import { createSingleFlight } from "@/lib/data/single-flight"

export const COPY_SUFFIX = "（副本）"

/** 「原標題（副本）」；太長時截短原標題，使完整標題不超過上限（以字元為單位截短，不切開表情符號） */
export function copyTitle(title: string): string {
  const max = LIMITS.titleMax - COPY_SUFFIX.length
  const chars = Array.from(title.trim())
  while (chars.join("").length > max) chars.pop()
  return `${chars.join("")}${COPY_SUFFIX}`
}

/** 由原測驗產生副本草稿：標題加上「（副本）」、未發布，不帶入 id、時間戳與精選等其他欄位 */
export function toCopyDraft(quiz: QuizDraft): QuizDraft {
  return {
    title: copyTitle(quiz.title),
    description: quiz.description,
    category: quiz.category,
    published: false,
    results: structuredClone(quiz.results),
    questions: structuredClone(quiz.questions),
  }
}

export interface QuizCopier {
  /** 是否有複製正在進行 */
  readonly busy: boolean
  /** 複製測驗並回傳新測驗的 id；已有複製進行中時忽略這次操作並回傳 null */
  copy(id: string): Promise<string | null>
}

export function createQuizCopier(quizzes: Pick<QuizRepository, "get" | "create">): QuizCopier {
  const flight = createSingleFlight()
  return {
    get busy() {
      return flight.busy
    },
    async copy(id) {
      if (!flight.tryStart()) return null
      try {
        const original = await quizzes.get(id)
        if (!original) throw new DataError("找不到這份測驗，可能已被刪除，或你的登入已失效")
        return await quizzes.create(toCopyDraft(original))
      } finally {
        flight.finish()
      }
    },
  }
}
