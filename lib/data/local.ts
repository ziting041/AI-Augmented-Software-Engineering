// localStorage 實作：僅供 E2E 測試與離線展示（NEXT_PUBLIC_DATA_BACKEND=local）。
// 資料只存在目前的瀏覽器，示範管理員帳號也只在本機模式有效，不具任何安全性。
import { createId } from "@/lib/admin/editor"
import { createSampleQuiz } from "@/lib/core/sample"
import type { Quiz, QuizDraft } from "@/lib/core/types"
import { isPlayableQuiz } from "@/lib/core/validation"
import { PERMISSION_DENIED } from "@/lib/core/messages"
import { readJson, writeJson } from "./local-storage"
import { canAcceptSubmission, normalizeDraftForWrite, normalizeStoredQuiz } from "@/lib/admin/normalize"
import { sortByUpdatedDesc } from "@/lib/admin/serialize"
import {
  DataError,
  type AdminSession,
  type AuthService,
  type QuizRepository,
  type Repositories,
  type SubmissionRepository,
} from "@/lib/core/contracts"

export const LOCAL_DEMO_ADMIN = {
  email: "admin@example.com",
  password: "admin1234",
} as const

const KEYS = {
  quizzes: "quiz-site:quizzes",
  submissions: "quiz-site:submissions",
  session: "quiz-site:session",
} as const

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

interface StoredSubmission {
  quizId: string
  resultId: string
  createdAt: number
}

/** 第一次使用時放入範例測驗 */
function loadQuizzes(): Quiz[] {
  if (localStorage.getItem(KEYS.quizzes) === null) {
    const now = Date.now()
    writeJson(KEYS.quizzes, [
      { ...createSampleQuiz(), id: "sample", createdAt: now, updatedAt: now },
    ])
  }
  return readJson<Record<string, unknown>[]>(KEYS.quizzes, []).map((raw) =>
    normalizeStoredQuiz(String(raw.id ?? ""), raw),
  )
}

/** 每次操作都重新檢查，登入逾期後立即失效 */
function isSignedIn(): boolean {
  return parseLocalSession(readJson<unknown>(KEYS.session, null), Date.now()) !== null
}

function requireAdmin(): void {
  if (!isSignedIn()) throw new DataError(PERMISSION_DENIED)
}

const quizzes: QuizRepository = {
  async listPublished() {
    return sortByUpdatedDesc(loadQuizzes().filter(isPlayableQuiz))
  },
  async listAll() {
    requireAdmin()
    return sortByUpdatedDesc(loadQuizzes())
  },
  async get(id) {
    const quiz = loadQuizzes().find((q) => q.id === id)
    if (!quiz) return null
    return quiz.published || isSignedIn() ? quiz : null
  },
  async create(draft: QuizDraft) {
    requireAdmin()
    const now = Date.now()
    const id = createId()
    writeJson(KEYS.quizzes, [
      ...loadQuizzes(),
      { ...normalizeDraftForWrite(draft), id, createdAt: now, updatedAt: now },
    ])
    return id
  },
  async update(id, draft) {
    requireAdmin()
    const all = loadQuizzes()
    if (!all.some((q) => q.id === id)) throw new DataError("找不到這份測驗")
    writeJson(
      KEYS.quizzes,
      all.map((q) =>
        q.id === id
          ? { ...q, ...normalizeDraftForWrite(draft), updatedAt: Date.now() }
          : q,
      ),
    )
  },
  async remove(id) {
    requireAdmin()
    writeJson(KEYS.quizzes, loadQuizzes().filter((q) => q.id !== id))
  },
}

const submissions: SubmissionRepository = {
  async submit(quizId, resultId) {
    // 與 firestore.rules 一致：只能記錄已發布測驗中存在的結果類型
    const quiz = loadQuizzes().find((q) => q.id === quizId)
    if (!canAcceptSubmission(quiz, resultId)) throw new DataError(PERMISSION_DENIED)
    const list = readJson<StoredSubmission[]>(KEYS.submissions, [])
    writeJson(KEYS.submissions, [...list, { quizId, resultId, createdAt: Date.now() }])
  },
  async countByResult(quizId, resultIds) {
    requireAdmin()
    const counts: Record<string, number> = Object.fromEntries(
      resultIds.map((id) => [id, 0]),
    )
    for (const s of readJson<StoredSubmission[]>(KEYS.submissions, [])) {
      if (s.quizId === quizId && s.resultId in counts) counts[s.resultId] += 1
    }
    return counts
  },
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

const authService: AuthService = {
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
    writeJson(KEYS.session, session)
    notify()
  },
  async signOut() {
    localStorage.removeItem(KEYS.session)
    notify()
  },
}

export function createLocalRepositories(): Repositories {
  return { backend: "local", quizzes, submissions, auth: authService }
}
