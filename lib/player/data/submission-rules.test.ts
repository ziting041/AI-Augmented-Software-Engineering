import { describe, expect, it } from "vitest"

import { createSampleQuiz } from "@/lib/core/sample"
import type { Quiz } from "@/lib/core/types"
import { canAcceptSubmission } from "./submission-rules"

describe("canAcceptSubmission", () => {
  const quiz: Quiz = { ...createSampleQuiz(), id: "q", published: true, createdAt: 1, updatedAt: 1 }
  const validResultId = quiz.results[0].id

  it("[AC-4.7] 已發布測驗且結果類型存在時可以記錄", () => {
    expect(canAcceptSubmission(quiz, validResultId)).toBe(true)
  })

  it("[AC-1.1] 未發布的測驗不接受作答紀錄", () => {
    expect(canAcceptSubmission({ ...quiz, published: false }, validResultId)).toBe(false)
  })

  it("[AC-5.3] 測驗不存在或結果類型不存在時不接受作答紀錄", () => {
    expect(canAcceptSubmission(quiz, "no-such-result")).toBe(false)
    expect(canAcceptSubmission(null, validResultId)).toBe(false)
    expect(canAcceptSubmission(undefined, validResultId)).toBe(false)
  })
})
