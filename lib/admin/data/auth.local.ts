// AuthService 的 localStorage 實作：示範管理員帳號只在本機模式有效，不具任何安全性。
import { LOCAL_DEMO_ADMIN } from "@/lib/admin/demo-account"
import { DataError, type AdminSession, type AuthService } from "@/lib/core/contracts"
import { PERMISSION_DENIED } from "@/lib/core/messages"
import { readJson, writeJson } from "@/lib/data/local-storage"

const SESSION_KEY = "quiz-site:session"

/** 本機模式登入有效時間：逾期後需重新登入 */
export const LOCAL_SESSION_TTL_MS = 8 * 60 * 60 * 1000

export interface LocalSession {
  email: string
  expiresAt: number
}

/** 解析儲存的登入資料；格式不符、帳號不對或已逾期都視為未登入（回傳 null） */
export function parseLocalSession(value: unknown, now: number): LocalSession | null {
  if (!value || typeof value !== "object") return null
  const { email, expiresAt } = value as Record<string, unknown>
  if (email !== LOCAL_DEMO_ADMIN.email) return null
  if (typeof expiresAt !== "number" || !Number.isFinite(expiresAt) || expiresAt <= now) return null
  return { email, expiresAt }
}

/** 每次操作都重新檢查，登入逾期後立即失效 */
export function isSignedIn(): boolean {
  return parseLocalSession(readJson<unknown>(SESSION_KEY, null), Date.now()) !== null
}

export function requireAdmin(): void {
  if (!isSignedIn()) throw new DataError(PERMISSION_DENIED)
}

const listeners = new Set<(session: AdminSession) => void>()

function currentSession(): AdminSession {
  return isSignedIn()
    ? { status: "signed-in", email: LOCAL_DEMO_ADMIN.email, isAdmin: true }
    : { status: "signed-out" }
}

function notify(): void {
  const session = currentSession()
  listeners.forEach((l) => l(session))
}

export const localAuth: AuthService = {
  subscribe(listener) {
    listeners.add(listener)
    listener(currentSession())
    return () => listeners.delete(listener)
  },
  async signIn(email, password) {
    if (email !== LOCAL_DEMO_ADMIN.email || password !== LOCAL_DEMO_ADMIN.password) {
      throw new DataError("帳號或密碼錯誤")
    }
    const session: LocalSession = { email, expiresAt: Date.now() + LOCAL_SESSION_TTL_MS }
    writeJson(SESSION_KEY, session)
    notify()
  },
  async signOut() {
    localStorage.removeItem(SESSION_KEY)
    notify()
  },
}
