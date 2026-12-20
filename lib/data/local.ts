// 組合各領域的 localStorage 實作：僅供 E2E 測試與離線展示（NEXT_PUBLIC_DATA_BACKEND=local）。
import { isSignedIn, localAuth } from "@/lib/admin/data/auth.local"
import { findLocalQuiz, localQuizzes } from "@/lib/admin/data/quizzes.local"
import type { Repositories } from "@/lib/core/contracts"
import { createLocalSubmissions } from "@/lib/player/data/submissions.local"

export function createLocalRepositories(): Repositories {
  return {
    backend: "local",
    quizzes: localQuizzes,
    submissions: createLocalSubmissions({ findQuiz: findLocalQuiz, isAdmin: isSignedIn }),
    auth: localAuth,
  }
}
