import { describe, expect, it } from "vitest"

import { createSampleQuiz } from "@/lib/core/sample"
import { isPlayableQuiz } from "@/lib/core/validation"
import { PERMISSION_DENIED, UNCATEGORIZED } from "@/lib/core/messages"
import { normalizeDraftForWrite, normalizeStoredQuiz } from "./normalize"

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

describe("精選欄位", () => {
  it("[AC-7.1] 讀取與寫入時保留 boolean 的精選值", () => {
    expect(normalizeStoredQuiz("a", storedQuiz({ featured: true })).featured).toBe(true)
    expect(normalizeStoredQuiz("a", storedQuiz({ featured: false })).featured).toBe(false)
    expect(normalizeDraftForWrite({ ...createSampleQuiz(), featured: true }).featured).toBe(true)
    expect(normalizeDraftForWrite({ ...createSampleQuiz(), featured: false }).featured).toBe(false)
  })

  it("[AC-7.7] 既有資料沒有精選欄位或不是 boolean 時視為未精選，其他欄位照常讀取", () => {
    const legacy = normalizeStoredQuiz("a", storedQuiz())
    expect(legacy).not.toHaveProperty("featured")
    expect(legacy.title).toBe(createSampleQuiz().title)
    expect(normalizeStoredQuiz("a", storedQuiz({ featured: "yes" }))).not.toHaveProperty("featured")
    expect(normalizeDraftForWrite(createSampleQuiz())).not.toHaveProperty("featured")
  })
})

describe("messages", () => {
  it("[AC-6.1] 權限不足訊息與既有提示一致", () => {
    expect(PERMISSION_DENIED).toBe("權限不足：請確認你已用管理員帳號登入")
  })
})
