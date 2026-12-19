import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { LOCAL_DEMO_ADMIN } from "@/lib/admin/demo-account"
import { createSampleQuiz } from "@/lib/core/sample"
import { LOCAL_SESSION_TTL_MS, localAuth } from "./auth.local"
import { memoryStorage } from "./memory-storage"
import { localQuizzes } from "./quizzes.local"

const SESSION_KEY = "quiz-site:session"
const QUIZZES_KEY = "quiz-site:quizzes"

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const repos = { quizzes: localQuizzes, auth: localAuth }

describe("本機管理資料操作", () => {
  it("[AC-6.4] 登入逾期後管理資料操作立即被拒，且不變更資料", async () => {
    await repos.auth.signIn(LOCAL_DEMO_ADMIN.email, LOCAL_DEMO_ADMIN.password)
    await expect(repos.quizzes.listAll()).resolves.toHaveLength(1)
    const before = localStorage.getItem(QUIZZES_KEY)

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ email: LOCAL_DEMO_ADMIN.email, expiresAt: Date.now() - 1 }),
    )
    await expect(repos.quizzes.listAll()).rejects.toThrow("權限不足")
    await expect(repos.quizzes.remove("sample")).rejects.toThrow("權限不足")
    expect(localStorage.getItem(QUIZZES_KEY)).toBe(before)
  })

  it("[AC-6.5] 管理員登入後可使用管理資料操作，登入有效期限為 8 小時", async () => {
    const start = Date.now()
    await repos.auth.signIn(LOCAL_DEMO_ADMIN.email, LOCAL_DEMO_ADMIN.password)
    const session = JSON.parse(localStorage.getItem(SESSION_KEY)!)
    expect(session.expiresAt).toBeGreaterThanOrEqual(start + LOCAL_SESSION_TTL_MS)

    const id = await repos.quizzes.create(createSampleQuiz())
    const all = await repos.quizzes.listAll()
    expect(all.map((q) => q.id)).toContain(id)
  })
})
