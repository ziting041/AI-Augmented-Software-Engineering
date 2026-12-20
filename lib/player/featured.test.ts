import { describe, expect, it } from "vitest"

import { selectFeatured } from "./featured"
import { createSampleQuiz } from "@/lib/core/sample"
import type { Quiz } from "@/lib/core/types"

function quiz(id: string, overrides: Partial<Quiz> = {}): Quiz {
  return { ...createSampleQuiz(), id, featured: true, createdAt: 1, updatedAt: 1, ...overrides }
}

const ids = (quizzes: readonly Quiz[]) => quizzes.map((q) => q.id)

describe("selectFeatured", () => {
  it("[AC-7.3] 列出精選測驗，依更新時間由新到舊，且不改動傳入的清單", () => {
    const quizzes = [
      quiz("old", { updatedAt: 1 }),
      quiz("normal", { featured: false, updatedAt: 9 }),
      quiz("new", { updatedAt: 3 }),
    ]
    expect(ids(selectFeatured(quizzes))).toEqual(["new", "old"])
    expect(ids(quizzes)).toEqual(["old", "normal", "new"])
  })

  it("[AC-7.3] 尚無更新時間（剛建立）的測驗視為最新", () => {
    const quizzes = [quiz("old", { updatedAt: 5 }), quiz("new", { updatedAt: null })]
    expect(ids(selectFeatured(quizzes))).toEqual(["new", "old"])
  })

  it("[AC-7.4] 超過 3 份時只取更新時間最新的 3 份", () => {
    const quizzes = [1, 4, 2, 3].map((n) => quiz(`q${n}`, { updatedAt: n }))
    expect(ids(selectFeatured(quizzes))).toEqual(["q4", "q3", "q2"])
  })

  it("[AC-7.5] 沒有精選（含缺少欄位的舊資料）時回傳空清單", () => {
    const quizzes = [quiz("off", { featured: false }), quiz("missing", { featured: undefined })]
    expect(selectFeatured(quizzes)).toEqual([])
    expect(selectFeatured([])).toEqual([])
  })

  it("[AC-7.6] 排除未發布或內容無法作答的精選測驗", () => {
    const quizzes = [quiz("draft", { published: false }), quiz("broken", { questions: [] }), quiz("ok")]
    expect(ids(selectFeatured(quizzes))).toEqual(["ok"])
  })
})
