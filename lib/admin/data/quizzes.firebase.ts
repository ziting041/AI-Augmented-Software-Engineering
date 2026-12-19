// QuizRepository 的 Firestore 實作（quizzes 集合）。
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
} from "firebase/firestore"

import { normalizeDraftForWrite, normalizeStoredQuiz } from "@/lib/admin/normalize"
import { sortByUpdatedDesc } from "@/lib/admin/serialize"
import type { QuizRepository } from "@/lib/core/contracts"
import type { Quiz, QuizDraft } from "@/lib/core/types"
import { isPlayableQuiz } from "@/lib/core/validation"
import { db } from "@/lib/data/firebase-client"
import { isPermissionDenied, wrap } from "@/lib/data/firebase-errors"

const QUIZZES = "quizzes"

function toMillis(value: unknown): number | null {
  return value instanceof Timestamp ? value.toMillis() : null
}

function fromFirestore(id: string, data: DocumentData): Quiz {
  return normalizeStoredQuiz(id, {
    ...data,
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  })
}

/** 寫入 Firestore 的欄位；resultIds 供安全規則驗證作答結果是否合法 */
function toFirestore(draft: QuizDraft) {
  const normalized = normalizeDraftForWrite(draft)
  return {
    ...normalized,
    resultIds: normalized.results.map((r) => r.id),
    updatedAt: serverTimestamp(),
  }
}

export const firebaseQuizzes: QuizRepository = {
  async listPublished() {
    try {
      const snap = await getDocs(
        query(collection(db, QUIZZES), where("published", "==", true)),
      )
      return sortByUpdatedDesc(
        snap.docs.map((d) => fromFirestore(d.id, d.data())).filter(isPlayableQuiz),
      )
    } catch (error) {
      throw wrap(error, "無法載入測驗清單")
    }
  },

  async listAll() {
    try {
      const snap = await getDocs(collection(db, QUIZZES))
      return sortByUpdatedDesc(snap.docs.map((d) => fromFirestore(d.id, d.data())))
    } catch (error) {
      throw wrap(error, "無法載入測驗清單")
    }
  },

  async get(id) {
    try {
      const snap = await getDoc(doc(db, QUIZZES, id))
      return snap.exists() ? fromFirestore(snap.id, snap.data()) : null
    } catch (error) {
      // 未發布的測驗對一般使用者而言等同不存在
      if (isPermissionDenied(error)) return null
      throw wrap(error, "無法載入測驗")
    }
  },

  async create(draft) {
    try {
      const ref = doc(collection(db, QUIZZES))
      await setDoc(ref, { ...toFirestore(draft), createdAt: serverTimestamp() })
      return ref.id
    } catch (error) {
      throw wrap(error, "無法建立測驗")
    }
  },

  async update(id, draft) {
    try {
      await updateDoc(doc(db, QUIZZES, id), toFirestore(draft))
    } catch (error) {
      throw wrap(error, "無法儲存測驗")
    }
  },

  async remove(id) {
    try {
      await deleteDoc(doc(db, QUIZZES, id))
    } catch (error) {
      throw wrap(error, "無法刪除測驗")
    }
  },
}
