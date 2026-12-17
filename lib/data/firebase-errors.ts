import { FirebaseError } from "firebase/app"

import { DataError } from "@/lib/core/contracts"
import { PERMISSION_DENIED } from "@/lib/core/messages"

export function isPermissionDenied(error: unknown): boolean {
  return error instanceof FirebaseError && error.code === "permission-denied"
}

export function wrap(error: unknown, message: string): DataError {
  if (isPermissionDenied(error)) {
    return new DataError(PERMISSION_DENIED, { cause: error })
  }
  return new DataError(message, { cause: error })
}
