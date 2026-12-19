import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { memoryStorage } from "@/lib/admin/data/memory-storage"
import { LOCAL_DEMO_ADMIN } from "@/lib/admin/demo-account"
import { createSampleQuiz } from "@/lib/core/sample"
import { createLocalRepositories } from "./local"
import { runRepositoryContract } from "./repository.contract"

const QUIZZES_KEY = "quiz-site:quizzes"

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const repos = createLocalRepositories()

describe("本機管理資料操作", () => {
  // 同時涵蓋 quizzes 與 submissions，留在組裝點測試
  it("[AC-6.1] 未登入時呼叫管理資料操作被拒，且不回傳或變更資料", async () => {
    await repos.quizzes.listPublished() // 放入預設範例測驗
    const before = localStorage.getItem(QUIZZES_KEY)

    await expect(repos.quizzes.listAll()).rejects.toThrow("權限不足")
    await expect(repos.quizzes.create(createSampleQuiz())).rejects.toThrow("權限不足")
    await expect(repos.quizzes.update("sample", createSampleQuiz())).rejects.toThrow("權限不足")
    await expect(repos.quizzes.remove("sample")).rejects.toThrow("權限不足")
    await expect(repos.submissions.countByResult("sample", ["owl"])).rejects.toThrow("權限不足")
    expect(localStorage.getItem(QUIZZES_KEY)).toBe(before)
  })
})

runRepositoryContract("local（localStorage）", async () => ({
  repos,
  signInAdmin: () => repos.auth.signIn(LOCAL_DEMO_ADMIN.email, LOCAL_DEMO_ADMIN.password),
  async seedRawQuiz(id, raw) {
    const stored = JSON.parse(localStorage.getItem(QUIZZES_KEY) ?? "[]")
    localStorage.setItem(QUIZZES_KEY, JSON.stringify([...stored, { ...raw, id }]))
  },
}))
