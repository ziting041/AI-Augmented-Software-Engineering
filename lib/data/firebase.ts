// 組合各領域的 Firebase 實作。submissions 實作待作答端搬移時移到 lib/player/data/。
import {
  addDoc,
  collection,
  getCountFromServer,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore"

import { firebaseAuth } from "@/lib/admin/data/auth.firebase"
import { firebaseQuizzes } from "@/lib/admin/data/quizzes.firebase"
import type { Repositories, SubmissionRepository } from "@/lib/core/contracts"
import { db } from "./firebase-client"
import { wrap } from "./firebase-errors"

const SUBMISSIONS = "submissions"

const submissions: SubmissionRepository = {
  async submit(quizId, resultId) {
    try {
      await addDoc(collection(db, SUBMISSIONS), {
        quizId,
        resultId,
        createdAt: serverTimestamp(),
      })
    } catch (error) {
      throw wrap(error, "無法記錄作答結果")
    }
  },

  async countByResult(quizId, resultIds) {
    try {
      // 等值條件組合可由單欄位索引處理，不需建立複合索引
      const entries = await Promise.all(
        resultIds.map(async (resultId) => {
          const snap = await getCountFromServer(
            query(
              collection(db, SUBMISSIONS),
              where("quizId", "==", quizId),
              where("resultId", "==", resultId),
            ),
          )
          return [resultId, snap.data().count] as const
        }),
      )
      return Object.fromEntries(entries)
    } catch (error) {
      throw wrap(error, "無法載入統計資料")
    }
  },
}

export function createFirebaseRepositories(): Repositories {
  return { backend: "firebase", quizzes: firebaseQuizzes, submissions, auth: firebaseAuth }
}
