import { DataError } from "@/lib/core/contracts"

export function readJson<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key)
  if (raw === null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new DataError("本機資料格式錯誤，請清除資料後重試", { cause: error })
    }
    throw error
  }
}

export function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}
