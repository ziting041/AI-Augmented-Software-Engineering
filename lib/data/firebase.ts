// 組合各領域的 Firebase 實作。
import { firebaseAuth } from "@/lib/admin/data/auth.firebase"
import { firebaseQuizzes } from "@/lib/admin/data/quizzes.firebase"
import type { Repositories } from "@/lib/core/contracts"
import { firebaseSubmissions } from "@/lib/player/data/submissions.firebase"

export function createFirebaseRepositories(): Repositories {
  return {
    backend: "firebase",
    quizzes: firebaseQuizzes,
    submissions: firebaseSubmissions,
    auth: firebaseAuth,
  }
}
