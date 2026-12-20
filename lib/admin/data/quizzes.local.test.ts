import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { LOCAL_DEMO_ADMIN } from "@/lib/admin/demo-account"
import { createSampleQuiz } from "@/lib/core/sample"
import { toDraft, updateQuizFields } from "@/lib/admin/editor"
import { isFeatured } from "@/lib/admin/featured"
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

describe("本機精選欄位", () => {
  it("[AC-7.1] 開啟精選並儲存後，重新讀取時精選維持開啟", async () => {
    await repos.auth.signIn(LOCAL_DEMO_ADMIN.email, LOCAL_DEMO_ADMIN.password)
    const id = await repos.quizzes.create(createSampleQuiz())
    const created = await repos.quizzes.get(id)
    expect(isFeatured(created!)).toBe(false)

    await repos.quizzes.update(id, updateQuizFields(toDraft(created!), { featured: true }))
    expect(isFeatured((await repos.quizzes.get(id))!)).toBe(true)

    await repos.quizzes.update(id, updateQuizFields(toDraft(created!), { featured: false }))
    expect(isFeatured((await repos.quizzes.get(id))!)).toBe(false)
  })

  it("[AC-7.2] 未發布的測驗開啟精選仍可儲存", async () => {
    await repos.auth.signIn(LOCAL_DEMO_ADMIN.email, LOCAL_DEMO_ADMIN.password)
    const draft = updateQuizFields(createSampleQuiz(), { published: false, featured: true })
    const id = await repos.quizzes.create(draft)
    const saved = (await repos.quizzes.get(id))!
    expect(saved.published).toBe(false)
    expect(isFeatured(saved)).toBe(true)
  })

  it("[AC-7.7] 既有資料沒有精選欄位時，讀取、編輯與儲存都正常", async () => {
    await repos.auth.signIn(LOCAL_DEMO_ADMIN.email, LOCAL_DEMO_ADMIN.password)
    const legacy = (await repos.quizzes.get("sample"))!
    expect(legacy).not.toHaveProperty("featured")
    expect(isFeatured(legacy)).toBe(false)

    const edited = updateQuizFields(toDraft(legacy), { title: "改過的標題" })
    await expect(repos.quizzes.update("sample", edited)).resolves.toBeUndefined()
    const saved = (await repos.quizzes.get("sample"))!
    expect(saved.title).toBe("改過的標題")
    expect(isFeatured(saved)).toBe(false)
  })
})
