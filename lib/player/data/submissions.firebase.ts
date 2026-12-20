// SubmissionRepository 的 Firestore 實作（submissions 集合）。
import {
  addDoc,
  collection,
  getCountFromServer,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore"

import type { SubmissionRepository } from "@/lib/core/contracts"
import { db } from "@/lib/data/firebase-client"
import { wrap } from "@/lib/data/firebase-errors"

const SUBMISSIONS = "submissions"

export const firebaseSubmissions: SubmissionRepository = {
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
