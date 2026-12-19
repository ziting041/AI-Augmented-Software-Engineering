// AuthService 的 Firebase Auth 實作；是否為管理員以 admins/{uid} 文件是否存在判斷。
import { FirebaseError } from "firebase/app"
import {
  onIdTokenChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth"
import { doc, onSnapshot } from "firebase/firestore"

import { DataError, type AdminSession, type AuthService } from "@/lib/core/contracts"
import { auth, db } from "@/lib/data/firebase-client"
import { isPermissionDenied } from "@/lib/data/firebase-errors"

const ADMINS = "admins"

export const firebaseAuth: AuthService = {
  subscribe(listener) {
    listener({ status: "loading" })
    let latest = 0
    let stopAdminWatch: (() => void) | undefined
    const stopAuthWatch = onIdTokenChanged(auth, (user) => {
      const ticket = ++latest
      stopAdminWatch?.()
      stopAdminWatch = undefined
      if (!user) {
        listener({ status: "signed-out" })
        return
      }
      listener({ status: "loading" })
      stopAdminWatch = onSnapshot(
        doc(db, ADMINS, user.uid),
        (snapshot) => {
          if (ticket !== latest) return
          const session: AdminSession = {
            status: "signed-in",
            email: user.email ?? "",
            isAdmin: snapshot.exists(),
          }
          listener(session)
        },
        (error: unknown) => {
          if (ticket !== latest) return
          listener({
            status: "error",
            message: isPermissionDenied(error)
              ? "無法確認管理員權限，請重新登入。"
              : "無法驗證登入狀態，請檢查網路後重試。",
          })
        },
      )
    })
    return () => {
      latest += 1
      stopAdminWatch?.()
      stopAuthWatch()
    }
  },

  async signIn(email, password) {
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (error) {
      const code = error instanceof FirebaseError ? error.code : ""
      if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found" ||
        code === "auth/invalid-email"
      ) {
        throw new DataError("帳號或密碼錯誤", { cause: error })
      }
      if (code === "auth/too-many-requests") {
        throw new DataError("嘗試次數過多，請稍後再試", { cause: error })
      }
      throw new DataError("登入失敗，請稍後再試", { cause: error })
    }
  },

  async signOut() {
    await signOut(auth)
  },
}
