import { describe, expect, it } from "vitest"

import { createSampleQuiz } from "@/lib/core/sample"
import type { Quiz } from "@/lib/core/types"
import { isPlayableQuiz } from "@/lib/core/validation"
import { PERMISSION_DENIED, UNCATEGORIZED } from "@/lib/core/messages"
import { canAcceptSubmission, normalizeDraftForWrite, normalizeStoredQuiz } from "./normalize"

function storedQuiz(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...createSampleQuiz(), createdAt: 1, updatedAt: 2, ...overrides }
}

describe("normalizeStoredQuiz", () => {
  it("[AC-1.1] 分類預設值與 Firebase 版一致：缺少為「未分類」、非字串為空字串且不出現在目錄", () => {
    const { category: _omit, ...withoutCategory } = storedQuiz()
    expect(normalizeStoredQuiz("a", withoutCategory).category).toBe(UNCATEGORIZED)
    expect(normalizeStoredQuiz("a", storedQuiz({ category: "個性探索" })).category).toBe("個性探索")

    const nonString = normalizeStoredQuiz("a", storedQuiz({ category: 42 }))
    expect(nonString.category).toBe("")
    expect(isPlayableQuiz(nonString)).toBe(false)
  })

  it("[AC-1.1] 只有 published 為 true 才視為已發布，缺漏欄位補上安全的預設值", () => {
    expect(normalizeStoredQuiz("a", storedQuiz({ published: "true" })).published).toBe(false)
    expect(normalizeStoredQuiz("a", {})).toEqual({
      id: "a",
      title: "",
      description: "",
      category: UNCATEGORIZED,
      published: false,
      results: [],
      questions: [],
      createdAt: null,
      updatedAt: null,
    })
  })

  it("[AC-1.1] 不帶入規格以外的欄位，時間戳只接受毫秒數字", () => {
    const quiz = normalizeStoredQuiz("a", storedQuiz({ extra: "x", updatedAt: "yesterday" }))
    expect(quiz).not.toHaveProperty("extra")
    expect(quiz.createdAt).toBe(1)
    expect(quiz.updatedAt).toBeNull()
  })
})

describe("normalizeDraftForWrite", () => {
  it("[AC-1.1] 去掉標題、說明、分類前後的空白，其餘欄位不變", () => {
    const draft = createSampleQuiz()
    const normalized = normalizeDraftForWrite({
      ...draft,
      title: "  標題  ",
      description: "\n說明\t",
      category: " 個性探索 ",
    })
    expect(normalized).toEqual({
      ...draft,
      title: "標題",
      description: "說明",
      category: "個性探索",
    })
  })

  it("[AC-1.1] 不帶入草稿以外的欄位", () => {
    const withExtra = { ...createSampleQuiz(), id: "x", createdAt: 1 }
    expect(Object.keys(normalizeDraftForWrite(withExtra)).sort()).toEqual(
      ["category", "description", "published", "questions", "results", "title"],
    )
  })
})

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

describe("messages", () => {
  it("[AC-6.1] 權限不足訊息與既有提示一致", () => {
    expect(PERMISSION_DENIED).toBe("權限不足：請確認你已用管理員帳號登入")
  })
})
