import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { LOCAL_DEMO_ADMIN } from "@/lib/admin/demo-account"
import { localAuth, parseLocalSession } from "./auth.local"
import { memoryStorage } from "./memory-storage"
import { localQuizzes } from "./quizzes.local"

const SESSION_KEY = "quiz-site:session"

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const repos = { quizzes: localQuizzes, auth: localAuth }

describe("parseLocalSession", () => {
  it("[AC-6.4] 登入逾期或格式不符時視為未登入", () => {
    const now = 1_000_000
    expect(parseLocalSession({ email: LOCAL_DEMO_ADMIN.email, expiresAt: now + 1 }, now)).not.toBeNull()
    expect(parseLocalSession({ email: LOCAL_DEMO_ADMIN.email, expiresAt: now }, now)).toBeNull()
    expect(parseLocalSession({ email: LOCAL_DEMO_ADMIN.email, expiresAt: now - 1 }, now)).toBeNull()
    expect(parseLocalSession({ email: "someone@example.com", expiresAt: now + 1 }, now)).toBeNull()
    // 舊版只存 email 字串的登入資料沒有期限，一律要求重新登入
    expect(parseLocalSession(LOCAL_DEMO_ADMIN.email, now)).toBeNull()
    expect(parseLocalSession(null, now)).toBeNull()
  })
})

describe("本機管理資料操作", () => {
  it("[AC-6.1] 帳號或密碼錯誤時不會登入", async () => {
    await expect(repos.auth.signIn(LOCAL_DEMO_ADMIN.email, "wrong")).rejects.toThrow("帳號或密碼錯誤")
    expect(localStorage.getItem(SESSION_KEY)).toBeNull()
    await expect(repos.quizzes.listAll()).rejects.toThrow("權限不足")
  })
})
