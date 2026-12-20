import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { DataError, type QuizRepository } from "@/lib/core/contracts"
import { createSampleQuiz } from "@/lib/core/sample"
import type { Quiz, QuizDraft } from "@/lib/core/types"
import { LIMITS, validateQuiz } from "@/lib/core/validation"
import { LOCAL_DEMO_ADMIN } from "./demo-account"
import { COPY_SUFFIX, copyTitle, createQuizCopier, toCopyDraft } from "./copy"
import { localAuth } from "./data/auth.local"
import { memoryStorage } from "./data/memory-storage"
import { localQuizzes } from "./data/quizzes.local"

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubRepo(overrides: Partial<QuizRepository> = {}): QuizRepository {
  const original: Quiz = { ...createSampleQuiz(), id: "a", createdAt: 1, updatedAt: 2 }
  return {
    listPublished: vi.fn(),
    listAll: vi.fn(),
    get: vi.fn(async () => original),
    create: vi.fn(async () => "new-id"),
    update: vi.fn(),
    remove: vi.fn(),
    ...overrides,
  }
}

describe("複製測驗", () => {
  it("[AC-8.1] 副本標題為「原標題（副本）」，內容相同、未發布，原測驗不受影響", async () => {
    await localAuth.signIn(LOCAL_DEMO_ADMIN.email, LOCAL_DEMO_ADMIN.password)
    const before = await localQuizzes.get("sample")
    const copier = createQuizCopier(localQuizzes)

    const newId = await copier.copy("sample")
    expect(newId).toEqual(expect.any(String))
    expect(newId).not.toBe("sample")

    const copy = (await localQuizzes.get(newId!))!
    expect(copy.title).toBe(`${before!.title}（副本）`)
    expect(copy.published).toBe(false)
    expect(copy).not.toHaveProperty("featured")
    expect(copy.description).toBe(before!.description)
    expect(copy.category).toBe(before!.category)
    expect(copy.results).toEqual(before!.results)
    expect(copy.questions).toEqual(before!.questions)
    expect(await localQuizzes.get("sample")).toEqual(before)
  })

  it("[AC-8.1] 副本不帶入原測驗的 id、時間戳或草稿以外的欄位，也不共用陣列", () => {
    const original = { ...createSampleQuiz(), id: "a", createdAt: 1, updatedAt: 2, featured: true }
    const draft = toCopyDraft(original)
    expect(Object.keys(draft).sort()).toEqual(
      ["category", "description", "published", "questions", "results", "title"],
    )
    expect(draft.results).not.toBe(original.results)
    expect(draft.questions[0]).not.toBe(original.questions[0])
  })

  it("[AC-8.2] 標題太長時截短原標題，完整標題不超過上限且以「（副本）」結尾", () => {
    const long = "測".repeat(LIMITS.titleMax)
    const title = copyTitle(long)
    expect(title.length).toBe(LIMITS.titleMax)
    expect(title.endsWith(COPY_SUFFIX)).toBe(true)
    expect(COPY_SUFFIX).toBe("（副本）")

    const draft: QuizDraft = toCopyDraft({ ...createSampleQuiz(), title: long })
    expect(validateQuiz(draft)).toEqual([])
  })

  it("[AC-8.2] 標題剛好放得下時不截短，截短時不切開表情符號", () => {
    const fits = "測".repeat(LIMITS.titleMax - COPY_SUFFIX.length)
    expect(copyTitle(fits)).toBe(`${fits}（副本）`)

    const emoji = "😀".repeat(LIMITS.titleMax)
    const title = copyTitle(emoji)
    expect(title.length).toBeLessThanOrEqual(LIMITS.titleMax)
    expect(title.replace(COPY_SUFFIX, "")).toMatch(/^(😀)+$/)
  })

  it("[AC-8.3] 複製進行中再按一次，只建立一份副本", async () => {
    let finish!: (id: string) => void
    const repo = stubRepo({ create: vi.fn(() => new Promise<string>((r) => (finish = r))) })
    const copier = createQuizCopier(repo)

    const first = copier.copy("a")
    expect(copier.busy).toBe(true)
    await expect(copier.copy("a")).resolves.toBeNull()
    await vi.waitFor(() => expect(repo.create).toHaveBeenCalledTimes(1))
    finish("new-id")

    await expect(first).resolves.toBe("new-id")
    expect(copier.busy).toBe(false)
    expect(repo.create).toHaveBeenCalledTimes(1)
  })

  it("[AC-8.4] 權限不足時拋出錯誤、不建立副本，之後可以再試一次", async () => {
    await localQuizzes.listPublished() // 本機模式第一次讀取時才寫入範例測驗
    const before = localStorage.getItem("quiz-site:quizzes")
    const copier = createQuizCopier(localQuizzes)

    await expect(copier.copy("sample")).rejects.toThrow("權限不足")
    expect(copier.busy).toBe(false)
    expect(localStorage.getItem("quiz-site:quizzes")).toBe(before)

    await localAuth.signIn(LOCAL_DEMO_ADMIN.email, LOCAL_DEMO_ADMIN.password)
    await expect(copier.copy("sample")).resolves.toEqual(expect.any(String))
  })

  it("[AC-8.4] 連線錯誤或原測驗不存在時拋出錯誤，且可重試", async () => {
    const create = vi
      .fn<QuizRepository["create"]>()
      .mockRejectedValueOnce(new DataError("無法建立測驗"))
      .mockResolvedValueOnce("new-id")
    const copier = createQuizCopier(stubRepo({ create }))
    await expect(copier.copy("a")).rejects.toThrow("無法建立測驗")
    await expect(copier.copy("a")).resolves.toBe("new-id")

    const missing = createQuizCopier(stubRepo({ get: vi.fn(async () => null) }))
    await expect(missing.copy("a")).rejects.toThrow("找不到這份測驗，可能已被刪除，或你的登入已失效")
  })
})
